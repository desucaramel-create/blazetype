/**
 * app.js — BlazeType UI logic.
 *
 * Plain script (no modules, no build step) so index.html opens directly from
 * disk or any static host. Depends on the globals from js/types.js.
 * Type data and math live in js/types.js and are never modified here.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Theme (dark by default, toggle persisted in localStorage)          */
  /* ------------------------------------------------------------------ */

  var THEME_KEY = 'blazetype-theme';
  var themeToggle = document.getElementById('theme-toggle');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.textContent = theme === 'dark' ? 'Light' : 'Dark';
    themeToggle.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );
    // The 3D arena adapts its scene lighting to the theme.
    if (window.BlazeTypeArena && window.BlazeTypeArena.setTheme) {
      window.BlazeTypeArena.setTheme(theme);
    }
  }

  function initTheme() {
    var saved = null;
    try {
      saved = window.localStorage.getItem(THEME_KEY);
    } catch (e) {
      saved = null; // private mode / storage unavailable: just use dark
    }
    applyTheme(saved === 'light' || saved === 'dark' ? saved : 'dark');
  }

  themeToggle.addEventListener('click', function () {
    var next =
      document.documentElement.getAttribute('data-theme') === 'dark'
        ? 'light'
        : 'dark';
    applyTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch (e) {
      /* storage unavailable — theme still applies for this visit */
    }
    showToast(next === 'light' ? 'Light mode on' : 'Dark mode on');
  });

  /* ------------------------------------------------------------------ */
  /* Sound FX toggle (Web Audio procedural synths, default OFF)          */
  /* ------------------------------------------------------------------ */

  var sfxToggle = document.getElementById('sfx-toggle');
  var sfx = window.BlazeTypeSfx || null;

  function renderSfxToggle() {
    var on = !!(sfx && sfx.isEnabled());
    sfxToggle.textContent = on ? 'Sound: On' : 'Sound: Off';
    sfxToggle.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  sfxToggle.addEventListener('click', function () {
    if (!sfx) return;
    sfx.setEnabled(!sfx.isEnabled());
    renderSfxToggle();
    showToast(sfx.isEnabled() ? 'Sound effects on' : 'Sound effects off');
    if (sfx.isEnabled()) sfx.playSelect();
  });

  /* ------------------------------------------------------------------ */
  /* 3D tilt cards (spotlight art + searched Pokemon card)               */
  /* ------------------------------------------------------------------ */

  var reducedMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function makeTilt(el) {
    if (!el || reducedMotion) return;
    var raf = null;
    el.addEventListener('pointermove', function (ev) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var px = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      var py = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        var rx = ((0.5 - py) * 10).toFixed(2) + 'deg';
        var ry = ((px - 0.5) * 12).toFixed(2) + 'deg';
        el.style.setProperty('--rx', rx);
        el.style.setProperty('--ry', ry);
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        el.classList.add('tilt-active');
      });
    });
    function resetTilt() {
      el.classList.remove('tilt-active');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    }
    el.addEventListener('pointerleave', resetTilt);
    el.addEventListener('pointercancel', resetTilt);
  }

  makeTilt(document.getElementById('spotlight-art'));
  makeTilt(document.getElementById('pokemon-result'));

  /* ------------------------------------------------------------------ */
  /* Toast notifications                                                  */
  /* ------------------------------------------------------------------ */

  var toast = document.getElementById('toast');
  var toastTimer = null;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('show');
    }, 2600);
  }

  /* ------------------------------------------------------------------ */
  /* Image fallback: if a CDN image fails, try its data-fallback once,  */
  /* then hide it so a broken-image icon never shows.                   */
  /* ------------------------------------------------------------------ */

  document.addEventListener(
    'error',
    function (ev) {
      var img = ev.target;
      if (!img || img.tagName !== 'IMG') return;
      var fallback = img.getAttribute('data-fallback');
      if (fallback && img.src !== fallback && !img.dataset.fallbackTried) {
        img.dataset.fallbackTried = '1';
        img.src = fallback;
      } else {
        img.style.visibility = 'hidden';
      }
    },
    true
  );

  /* ------------------------------------------------------------------ */
  /* State                                                                */
  /* ------------------------------------------------------------------ */

  var attackType = 'Water'; // default: Water vs Blaziken's Fire/Fighting = 2x
  var defendTypes = ['Fire', 'Fighting'];
  var calcCount = 0;
  var prevDefendTypes = null; // defender selection before a Pokemon search

  var attackChipsEl = document.getElementById('attack-chips');
  var defendChipsEl = document.getElementById('defend-chips');
  var attackHintEl = document.getElementById('attack-hint');
  var defendNoteEl = document.getElementById('defend-note');
  var resultMultEl = document.getElementById('result-mult');
  var resultLabelEl = document.getElementById('result-label');
  var breakdownEl = document.getElementById('result-breakdown');
  var bestListEl = document.getElementById('best-list');
  var bestVsEl = document.getElementById('best-vs');
  var calcCountEl = document.getElementById('calc-count');

  /* ------------------------------------------------------------------ */
  /* Type chips                                                           */
  /* ------------------------------------------------------------------ */

  function makeChip(type, selected, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (selected ? ' selected' : '');
    b.textContent = type;
    b.style.backgroundColor = TYPE_COLORS[type];
    b.style.color = TYPE_TEXT_COLORS[type];
    b.setAttribute('aria-pressed', selected ? 'true' : 'false');
    b.addEventListener('click', onClick);
    return b;
  }

  function renderAttackChips() {
    attackChipsEl.innerHTML = '';
    TYPES.forEach(function (type) {
      attackChipsEl.appendChild(
        makeChip(type, type === attackType, function () {
          if (type === attackType) return; // already selected: no new calculation
          attackType = type;
          renderAttackChips();
          updateResult();
        })
      );
    });
  }

  function renderDefendChips() {
    defendChipsEl.innerHTML = '';
    TYPES.forEach(function (type) {
      var selected = defendTypes.indexOf(type) !== -1;
      defendChipsEl.appendChild(
        makeChip(type, selected, function () {
          var i = defendTypes.indexOf(type);
          if (i !== -1) {
            defendTypes.splice(i, 1);
          } else if (defendTypes.length >= 2) {
            showToast('You can pick at most 2 defending types');
            return;
          } else {
            defendTypes.push(type);
          }
          clearPokemonResult();
          renderDefendChips();
          updateResult();
        })
      );
    });
  }

  document
    .getElementById('clear-defenders')
    .addEventListener('click', function () {
      if (!defendTypes.length && searchResultEl.hidden) return; // nothing to clear
      defendTypes = [];
      clearPokemonResult();
      renderDefendChips();
      updateResult();
      showToast('Defending types cleared');
    });

  /* ------------------------------------------------------------------ */
  /* Search by Pokemon (live PokeAPI data)                               */
  /* ------------------------------------------------------------------ */

  var ARTWORK_BASE =
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';
  var searchForm = document.getElementById('pokemon-search-form');
  var searchInput = document.getElementById('pokemon-search-input');
  var searchResultEl = document.getElementById('pokemon-result');
  var searchArtEl = document.getElementById('pokemon-result-art');
  var searchNameEl = document.getElementById('pokemon-result-name');
  var searchTypesEl = document.getElementById('pokemon-result-types');

  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // "charizard-mega-x" -> "Charizard Mega X"; plain names are unchanged.
  function formatPokemonName(name) {
    return (name || '')
      .split('-')
      .map(function (part) {
        return capitalize(part);
      })
      .join(' ');
  }

  function showPokemonResult(data) {
    var types = data.types.map(function (t) {
      return capitalize(t.type.name);
    });
    var art =
      (data.sprites &&
        data.sprites.other &&
        data.sprites.other['official-artwork'] &&
        data.sprites.other['official-artwork'].front_default) ||
      data.sprites.front_default ||
      ARTWORK_BASE + data.id + '.png';

    searchArtEl.src = art;
    searchArtEl.alt = data.name + ' official artwork';
    searchArtEl.style.visibility = 'visible';
    delete searchArtEl.dataset.fallbackTried;
    searchArtEl.setAttribute(
      'data-fallback',
      data.sprites.front_default || ''
    );

    searchNameEl.innerHTML = '';
    searchNameEl.textContent = formatPokemonName(data.name);
    var no = document.createElement('span');
    no.className = 'poke-no';
    no.textContent = '#' + String(data.id).padStart(4, '0');
    searchNameEl.appendChild(no);

    searchTypesEl.innerHTML = '';
    types.forEach(function (type) {
      var chip = document.createElement('span');
      chip.className = 'mini-chip';
      chip.textContent = type;
      chip.style.backgroundColor = TYPE_COLORS[type];
      chip.style.color = TYPE_TEXT_COLORS[type];
      searchTypesEl.appendChild(chip);
    });

    searchResultEl.hidden = false;
  }

  function clearPokemonResult() {
    if (!searchResultEl.hidden) {
      searchResultEl.hidden = true;
      searchArtEl.removeAttribute('src');
      searchNameEl.textContent = '';
      searchTypesEl.innerHTML = '';
    }
    prevDefendTypes = null;
  }

  function searchPokemon(query) {
    var q = (query || '').trim().toLowerCase();
    if (!q) return;
    var url = 'https://pokeapi.co/api/v2/pokemon/' + encodeURIComponent(q);
    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('not found');
        return res.json();
      })
      .then(function (data) {
        var types = data.types.map(function (t) {
          return capitalize(t.type.name);
        });
        // Keep only types the chart knows (all 18 PokeAPI types are known).
        types = types.filter(function (t) {
          return TYPES.indexOf(t) !== -1;
        });
        if (!types.length) throw new Error('no types');
        // Remember the manual selection once, so consecutive searches
        // still restore it when the loaded Pokemon is cleared.
        if (!prevDefendTypes) {
          prevDefendTypes = defendTypes.slice();
        }
        defendTypes = types.slice(0, 2);
        showPokemonResult(data);
        renderDefendChips();
        updateResult();
        showToast(
          formatPokemonName(data.name) +
            ' loaded — ' +
            defendTypes.join(' + ')
        );
      })
      .catch(function () {
        showToast('Pokémon not found — check the name or ID');
      });
  }

  searchForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    hideSuggestions();
    searchPokemon(searchInput.value);
  });

  document
    .getElementById('pokemon-search-clear')
    .addEventListener('click', function () {
      var restore = prevDefendTypes;
      clearPokemonResult();
      hideSuggestions();
      if (restore) {
        defendTypes = restore;
        renderDefendChips();
        updateResult();
      }
      searchInput.value = '';
    });

  /* ------------------------------------------------------------------ */
  /* Pokemon autocomplete (species index, fetched once, cached)         */
  /* ------------------------------------------------------------------ */

  var POKEMON_INDEX_KEY = 'blazetype-pokemon-index-v1';
  var POKEMON_INDEX_URL = 'https://pokeapi.co/api/v2/pokemon?limit=1025';
  var SUGGEST_LIMIT = 8;
  var pokemonIndex = null; // [{ name, id }] — null until loaded
  var suggestionsEl = document.getElementById('pokemon-suggestions');

  function parseIdFromUrl(url) {
    var m = /\/pokemon\/(\d+)\/?$/.exec(url || '');
    return m ? parseInt(m[1], 10) : null;
  }

  function indexFromResults(results) {
    return results
      .map(function (r) {
        return { name: r.name, id: parseIdFromUrl(r.url) };
      })
      .filter(function (e) {
        return e.id !== null;
      })
      .sort(function (a, b) {
        return a.id - b.id;
      });
  }

  function saveIndexToCache(list) {
    try {
      window.localStorage.setItem(POKEMON_INDEX_KEY, JSON.stringify(list));
    } catch (e) {
      /* storage unavailable — memory cache still works for this visit */
    }
  }

  function loadIndexFromCache() {
    try {
      var raw = window.localStorage.getItem(POKEMON_INDEX_KEY);
      if (!raw) return null;
      var list = JSON.parse(raw);
      if (!Array.isArray(list) || !list.length) return null;
      return list;
    } catch (e) {
      return null;
    }
  }

  function fetchPokemonIndex() {
    return fetch(POKEMON_INDEX_URL)
      .then(function (res) {
        if (!res.ok) throw new Error('index fetch failed');
        return res.json();
      })
      .then(function (data) {
        var list = indexFromResults(data.results || []);
        if (!list.length) throw new Error('empty index');
        pokemonIndex = list;
        saveIndexToCache(list);
        // If the user already typed while the index was loading, show
        // the suggestions now that the data is here.
        if (
          document.activeElement === searchInput &&
          searchInput.value.trim()
        ) {
          renderSuggestions(searchInput.value);
        }
        return list;
      });
  }

  function initPokemonIndex() {
    var cached = loadIndexFromCache();
    if (cached) {
      // Use the cached copy immediately; refresh it in the background.
      pokemonIndex = cached;
      fetchPokemonIndex().catch(function () {
        /* offline — keep the cached copy */
      });
    } else {
      fetchPokemonIndex().catch(function () {
        // No cache and no network: search still works by direct name/ID.
        pokemonIndex = null;
      });
    }
  }

  function hideSuggestions() {
    suggestionsEl.innerHTML = '';
    suggestionsEl.hidden = true;
    searchInput.setAttribute('aria-expanded', 'false');
  }

  function renderSuggestions(query) {
    var q = (query || '').trim().toLowerCase();
    if (!q || !pokemonIndex) {
      hideSuggestions();
      return;
    }
    var matches = pokemonIndex
      .filter(function (entry) {
        return entry.name.indexOf(q) === 0;
      })
      .slice(0, SUGGEST_LIMIT);
    if (!matches.length) {
      hideSuggestions();
      return;
    }
    suggestionsEl.innerHTML = '';
    matches.forEach(function (entry) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'suggestion-item';
      var nameSpan = document.createElement('span');
      nameSpan.className = 'suggestion-name';
      nameSpan.textContent = formatPokemonName(entry.name);
      var noSpan = document.createElement('span');
      noSpan.className = 'suggestion-no';
      noSpan.textContent =
        '#' + String(entry.id).padStart(4, '0');
      btn.appendChild(nameSpan);
      btn.appendChild(noSpan);
      // mousedown fires before the input's blur, so the pick lands.
      btn.addEventListener('mousedown', function (ev) {
        ev.preventDefault();
        searchInput.value = entry.name;
        hideSuggestions();
        searchPokemon(entry.name);
      });
      li.appendChild(btn);
      suggestionsEl.appendChild(li);
    });
    suggestionsEl.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
  }

  searchInput.addEventListener('input', function () {
    renderSuggestions(searchInput.value);
  });

  searchInput.addEventListener('focus', function () {
    if (searchInput.value.trim()) renderSuggestions(searchInput.value);
  });

  searchInput.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      hideSuggestions();
      searchInput.blur();
    }
  });

  searchInput.addEventListener('blur', function () {
    // Short delay so a mousedown on a suggestion lands first.
    window.setTimeout(hideSuggestions, 120);
  });

  /* ------------------------------------------------------------------ */
  /* Interactive spotlight: Torchic / Blaziken / Mega Blaziken          */
  /* (Weak / Resists / Immune are computed from the chart, never        */
  /* hard-coded.)                                                       */
  /* ------------------------------------------------------------------ */

  var SPOTLIGHT_POKEMON = [
    {
      key: 'torchic',
      name: 'Torchic',
      id: 255,
      types: ['Fire'],
      text: "The Chick Pokémon. Torchic's belly holds a flame sac — a hug from it burns at 1,000 degrees.",
      ability: 'Ability: Blaze · Hidden Ability: Speed Boost',
      megaStone: null,
    },
    {
      key: 'blaziken',
      name: 'Blaziken',
      id: 257,
      types: ['Fire', 'Fighting'],
      text: "The Blaze Pokémon. Blaziken's fiery kicks hit hard — and it's Carmel's favorite Pokémon.",
      ability: 'Ability: Blaze · Hidden Ability: Speed Boost',
      megaStone: null,
    },
    {
      key: 'mega-blaziken',
      name: 'Mega Blaziken',
      id: 10050,
      types: ['Fire', 'Fighting'],
      text: 'The Blaze Pokémon. Mega Blaziken burns hotter than a blast furnace — every kick sets the air alight.',
      ability: 'Ability: Speed Boost',
      megaStone: 'Blazikenite',
    },
  ];

  var spotlightKey = 'blaziken'; // default selection
  var spotlightShiny = false;

  var spotlightKickerEl = document.getElementById('spotlight-kicker');
  var spotlightNameEl = document.getElementById('spotlight-name');
  var spotlightTypesEl = document.getElementById('spotlight-types');
  var spotlightTextEl = document.getElementById('spotlight-text');
  var spotlightMegaEl = document.getElementById('spotlight-mega');
  var spotlightFootEl = document.getElementById('spotlight-foot');
  var shinyToggle = document.getElementById('shiny-toggle');
  var evoSteps = Array.prototype.slice.call(
    document.querySelectorAll('.evo-step')
  );

  function spotlightArtUrl(entry, shiny) {
    return ARTWORK_BASE + (shiny ? 'shiny/' + entry.id : entry.id) + '.png';
  }

  function getSpotlightEntry(key) {
    for (var i = 0; i < SPOTLIGHT_POKEMON.length; i++) {
      if (SPOTLIGHT_POKEMON[i].key === key) return SPOTLIGHT_POKEMON[i];
    }
    return SPOTLIGHT_POKEMON[1]; // Blaziken
  }

  function fillMiniList(id, entries, emptyText) {
    var ul = document.getElementById(id);
    ul.innerHTML = '';
    if (!entries.length) {
      var li = document.createElement('li');
      var badge = document.createElement('span');
      badge.className = 'none-badge';
      badge.textContent = emptyText || 'None';
      li.appendChild(badge);
      ul.appendChild(li);
      return;
    }
    entries.forEach(function (entry) {
      var li = document.createElement('li');
      var chip = document.createElement('span');
      chip.className = 'mini-chip';
      chip.textContent = entry.type;
      chip.style.backgroundColor = TYPE_COLORS[entry.type];
      chip.style.color = TYPE_TEXT_COLORS[entry.type];
      var val = document.createElement('strong');
      val.textContent = formatMultiplier(entry.multiplier);
      li.appendChild(chip);
      li.appendChild(val);
      ul.appendChild(li);
    });
  }

  function renderSpotlightTypes(types) {
    spotlightTypesEl.innerHTML = '';
    types.forEach(function (type) {
      var chip = document.createElement('span');
      chip.className = 'mini-chip';
      chip.textContent = type;
      chip.style.backgroundColor = TYPE_COLORS[type];
      chip.style.color = TYPE_TEXT_COLORS[type];
      spotlightTypesEl.appendChild(chip);
    });
  }

  function selectSpotlight(key, announce) {
    var entry = getSpotlightEntry(key);
    spotlightKey = entry.key;

    // Stage buttons: highlight the selected one, grow its artwork,
    // and show shiny artwork only on the selected stage.
    evoSteps.forEach(function (step) {
      var stepEntry = getSpotlightEntry(step.getAttribute('data-spotlight'));
      var isSelected = stepEntry.key === entry.key;
      step.classList.toggle('is-selected', isSelected);
      step.classList.toggle('evo-main', isSelected);
      step.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      var img = step.querySelector('img');
      if (img) {
        img.src = spotlightArtUrl(stepEntry, isSelected && spotlightShiny);
        img.style.visibility = 'visible';
        delete img.dataset.fallbackTried;
      }
    });

    // Spotlight body: name, number, types, text, Mega Stone, abilities.
    spotlightKickerEl.textContent =
      'Spotlight · #' + String(entry.id).padStart(4, '0');
    spotlightNameEl.textContent = entry.name;
    renderSpotlightTypes(entry.types);
    spotlightTextEl.textContent = entry.text;
    if (entry.megaStone) {
      spotlightMegaEl.innerHTML = '';
      spotlightMegaEl.textContent = 'Mega Stone: ';
      var strong = document.createElement('strong');
      strong.textContent = entry.megaStone;
      spotlightMegaEl.appendChild(strong);
      spotlightMegaEl.hidden = false;
    } else {
      spotlightMegaEl.hidden = true;
    }
    spotlightFootEl.textContent = entry.ability;

    // Weak / Resists / Immune, computed from the chart.
    var profile = getDefensiveProfile(entry.types);
    fillMiniList('spotlight-weak', profile.weak, 'None (0 weaknesses)');
    fillMiniList('spotlight-resist', profile.resist, 'None (0 resistances)');
    fillMiniList('spotlight-immune', profile.immune, 'None (0 immunities)');

    if (announce) showToast(entry.name + ' in the spotlight');
  }

  evoSteps.forEach(function (step) {
    step.addEventListener('click', function () {
      if (step.getAttribute('data-spotlight') === spotlightKey) return;
      selectSpotlight(step.getAttribute('data-spotlight'), true);
      if (sfx) sfx.playSelect();
    });
  });

  // Shiny toggle applies to whichever Pokémon is in the spotlight.
  shinyToggle.addEventListener('click', function () {
    spotlightShiny = !spotlightShiny;
    var entry = getSpotlightEntry(spotlightKey);
    evoSteps.forEach(function (step) {
      if (step.getAttribute('data-spotlight') !== entry.key) return;
      var img = step.querySelector('img');
      if (img) {
        img.src = spotlightArtUrl(entry, spotlightShiny);
        img.style.visibility = 'visible';
        delete img.dataset.fallbackTried;
      }
    });
    shinyToggle.setAttribute('aria-pressed', spotlightShiny ? 'true' : 'false');
    var opts = shinyToggle.querySelectorAll('.toggle-opt');
    opts.forEach(function (opt) {
      var isActive =
        (opt.getAttribute('data-variant') === 'shiny') === spotlightShiny;
      opt.classList.toggle('is-active', isActive);
    });
    showToast((spotlightShiny ? 'Shiny ' : 'Normal ') + entry.name);
  });

  /* ------------------------------------------------------------------ */
  /* Result panel                                                         */
  /* ------------------------------------------------------------------ */

  function multClass(multiplier) {
    if (multiplier === 0) return 'm0';
    if (multiplier < 1) return 'm-low';
    if (multiplier === 1) return 'm1';
    return 'm-high';
  }

  function updateResult() {
    var mult = getCombinedMultiplier(attackType, defendTypes);

    resultMultEl.textContent = formatMultiplier(mult);
    resultMultEl.className = 'result-mult ' + multClass(mult);
    resultLabelEl.textContent = defendTypes.length
      ? getEffectivenessLabel(mult)
      : 'Pick a defending type';

    breakdownEl.innerHTML = '';
    if (!defendTypes.length) {
      var empty = document.createElement('li');
      empty.className = 'breakdown-empty';
      empty.textContent = 'Choose one or two defending types to see the math.';
      breakdownEl.appendChild(empty);
    } else {
      defendTypes.forEach(function (def) {
        var m = getMultiplier(attackType, def);
        var li = document.createElement('li');
        var left = document.createElement('span');
        left.textContent = attackType + ' → ' + def;
        var right = document.createElement('strong');
        right.textContent = formatMultiplier(m);
        right.className = multClass(m);
        li.appendChild(left);
        li.appendChild(right);
        breakdownEl.appendChild(li);
      });
      var total = document.createElement('li');
      total.className = 'breakdown-total';
      var totalLeft = document.createElement('span');
      totalLeft.textContent =
        defendTypes.length > 1
          ? defendTypes
              .map(function (d) {
                return formatMultiplier(getMultiplier(attackType, d));
              })
              .join(' × ') + ' combined'
          : 'Combined';
      var totalRight = document.createElement('strong');
      totalRight.textContent = formatMultiplier(mult);
      totalRight.className = multClass(mult);
      total.appendChild(totalLeft);
      total.appendChild(totalRight);
      breakdownEl.appendChild(total);
    }

    attackHintEl.textContent = attackType;
    defendNoteEl.textContent = defendTypes.length
      ? 'Defending: ' + defendTypes.join(' + ')
      : 'No defending type picked yet';
    bestVsEl.textContent = defendTypes.length
      ? 'vs ' + defendTypes.join(' + ')
      : 'pick a defender first';

    updateBestAttackers();

    // Keep the 3D arena reactive to the attacking type.
    if (window.BlazeTypeArena && window.BlazeTypeArena.setElement) {
      window.BlazeTypeArena.setElement(attackType);
    }

    // Sound: a bright chime for 2x/4x Super Effective, a soft tick
    // otherwise. Silent on load (no gesture yet) and when sound is off.
    if (sfx && defendTypes.length) {
      if (mult >= 2) sfx.playSuper();
      else sfx.playSelect();
    }

    calcCount += 1;
    calcCountEl.textContent = String(calcCount);
  }

  /* ------------------------------------------------------------------ */
  /* Best attackers                                                       */
  /* ------------------------------------------------------------------ */

  function updateBestAttackers() {
    bestListEl.innerHTML = '';
    if (!defendTypes.length) {
      var empty = document.createElement('li');
      empty.className = 'best-empty';
      empty.textContent = 'Pick a defending type to rank the attackers.';
      bestListEl.appendChild(empty);
      return;
    }
    var ranked = TYPES.map(function (atk) {
      return { type: atk, mult: getCombinedMultiplier(atk, defendTypes) };
    }).sort(function (a, b) {
      return b.mult - a.mult || a.type.localeCompare(b.type);
    });
    ranked.forEach(function (item, i) {
      var li = document.createElement('li');
      li.className = 'best-row';
      var rank = document.createElement('span');
      rank.className = 'best-rank';
      rank.textContent = String(i + 1);
      var chip = document.createElement('span');
      chip.className = 'mini-chip';
      chip.textContent = item.type;
      chip.style.backgroundColor = TYPE_COLORS[item.type];
      chip.style.color = TYPE_TEXT_COLORS[item.type];
      var bar = document.createElement('span');
      bar.className = 'best-bar';
      var fill = document.createElement('i');
      fill.style.width = (item.mult / 4) * 100 + '%';
      fill.className = multClass(item.mult);
      bar.appendChild(fill);
      var val = document.createElement('strong');
      val.className = 'best-mult ' + multClass(item.mult);
      val.textContent = formatMultiplier(item.mult);
      li.appendChild(rank);
      li.appendChild(chip);
      li.appendChild(bar);
      li.appendChild(val);
      bestListEl.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Copy result                                                          */
  /* ------------------------------------------------------------------ */

  function resultText() {
    var mult = getCombinedMultiplier(attackType, defendTypes);
    var def = defendTypes.length ? defendTypes.join(' + ') : '(no defender)';
    return (
      attackType +
      ' vs ' +
      def +
      ' = ' +
      formatMultiplier(mult) +
      ' (' +
      getEffectivenessLabel(mult) +
      ') — via BlazeType'
    );
  }

  document
    .getElementById('copy-result')
    .addEventListener('click', function () {
      var text = resultText();
      function done() {
        showToast('Result copied to clipboard');
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          done();
        } catch (e) {
          showToast('Copy failed — select the result text manually');
        }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });

  /* ------------------------------------------------------------------ */
  /* Pokedex gallery (tap a Pokemon to load it as the defender)         */
  /* ------------------------------------------------------------------ */

  var GALLERY = [
    { name: 'Pikachu', id: 25 },
    { name: 'Charizard', id: 6 },
    { name: 'Blastoise', id: 9 },
    { name: 'Venusaur', id: 3 },
    { name: 'Gengar', id: 94 },
    { name: 'Eevee', id: 133 },
    { name: 'Lucario', id: 448 },
    { name: 'Garchomp', id: 445 },
    { name: 'Greninja', id: 658 },
    { name: 'Mimikyu', id: 778 },
    { name: 'Umbreon', id: 197 },
    { name: 'Dragonite', id: 149 },
  ];

  function buildGallery() {
    var grid = document.getElementById('gallery-grid');
    if (!grid) return;
    grid.innerHTML = '';
    GALLERY.forEach(function (entry) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'gallery-card';
      card.setAttribute(
        'aria-label',
        'Load ' + entry.name + ' as the defending Pokémon'
      );
      var img = document.createElement('img');
      img.src = ARTWORK_BASE + entry.id + '.png';
      img.alt = entry.name + ' official artwork';
      img.width = 96;
      img.height = 96;
      img.loading = 'lazy';
      img.setAttribute(
        'data-fallback',
        'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/' +
          entry.id +
          '.gif'
      );
      var name = document.createElement('span');
      name.className = 'gallery-name';
      name.textContent = entry.name;
      var no = document.createElement('span');
      no.className = 'gallery-no';
      no.textContent = '#' + String(entry.id).padStart(4, '0');
      card.appendChild(img);
      card.appendChild(name);
      card.appendChild(no);
      card.addEventListener('click', function () {
        searchInput.value = entry.name.toLowerCase();
        hideSuggestions();
        searchPokemon(entry.name);
      });
      grid.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Mega X / Mega Y (Charizard — Blaziken has only one Mega form)      */
  /* ------------------------------------------------------------------ */

  // Blaziken has a single Mega form (Blazikenite). The famous X / Y
  // Mega pair is Charizard's: Charizardite X makes it Fire/Dragon,
  // Charizardite Y keeps it Fire/Flying.
  var MEGA_XY = [
    {
      name: 'Mega Charizard X',
      id: 10034,
      query: '10034',
      types: ['Fire', 'Dragon'],
      stone: 'Charizardite X',
    },
    {
      name: 'Mega Charizard Y',
      id: 10035,
      query: '10035',
      types: ['Fire', 'Flying'],
      stone: 'Charizardite Y',
    },
  ];

  function buildMegaXY() {
    var grid = document.getElementById('mega-grid');
    if (!grid) return;
    grid.innerHTML = '';
    MEGA_XY.forEach(function (entry) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'mega-card';
      card.setAttribute(
        'aria-label',
        'Load ' + entry.name + ' as the defending Pokémon'
      );
      var img = document.createElement('img');
      img.src = ARTWORK_BASE + entry.id + '.png';
      img.alt = entry.name + ' official artwork';
      img.width = 120;
      img.height = 120;
      img.loading = 'lazy';
      img.setAttribute(
        'data-fallback',
        'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/' +
          entry.id +
          '.gif'
      );
      var name = document.createElement('span');
      name.className = 'mega-name';
      name.textContent = entry.name;
      var no = document.createElement('span');
      no.className = 'mega-no';
      no.textContent = '#' + String(entry.id).padStart(4, '0');
      var types = document.createElement('span');
      types.className = 'mega-types';
      entry.types.forEach(function (type) {
        var chip = document.createElement('span');
        chip.className = 'mini-chip';
        chip.textContent = type;
        chip.style.backgroundColor = TYPE_COLORS[type];
        chip.style.color = TYPE_TEXT_COLORS[type];
        types.appendChild(chip);
      });
      var stone = document.createElement('span');
      stone.className = 'mega-stone';
      stone.textContent = 'Mega Stone: ' + entry.stone;
      card.appendChild(img);
      card.appendChild(name);
      card.appendChild(no);
      card.appendChild(types);
      card.appendChild(stone);
      card.addEventListener('click', function () {
        searchInput.value = entry.query;
        hideSuggestions();
        searchPokemon(entry.query);
      });
      grid.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Full 18 x 18 type chart                                              */
  /* ------------------------------------------------------------------ */

  function cellClass(mult) {
    if (mult === 0) return 'm0';
    if (mult === 0.5) return 'm0_5';
    if (mult === 1) return 'm1';
    return 'm2';
  }

  function buildChart() {
    var table = document.getElementById('type-chart');

    var thead = document.createElement('thead');
    var headRow = document.createElement('tr');
    var corner = document.createElement('th');
    corner.className = 'corner';
    corner.textContent = 'Attack ↓';
    headRow.appendChild(corner);
    TYPES.forEach(function (def) {
      var th = document.createElement('th');
      th.className = 'def-head';
      th.textContent = def.slice(0, 3).toUpperCase();
      th.title = def;
      th.style.setProperty('--type-color', TYPE_COLORS[def]);
      th.style.color = TYPE_TEXT_COLORS[def];
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    TYPES.forEach(function (atk) {
      var tr = document.createElement('tr');
      var th = document.createElement('th');
      th.className = 'atk-head';
      th.textContent = atk;
      th.style.setProperty('--type-color', TYPE_COLORS[atk]);
      th.style.color = TYPE_TEXT_COLORS[atk];
      tr.appendChild(th);
      TYPES.forEach(function (def) {
        var m = getMultiplier(atk, def);
        var td = document.createElement('td');
        td.className = 'cell ' + cellClass(m);
        td.textContent =
          m === 1 ? '' : m === 0.5 ? '½' : String(m);
        td.title = atk + ' → ' + def + ': ' + formatMultiplier(m);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    // Hover: highlight the hovered cell's row and column.
    var hovered = [];
    function clearHover() {
      hovered.forEach(function (el) {
        el.classList.remove('hl-row', 'hl-col', 'hl-cell');
      });
      hovered = [];
    }
    table.addEventListener('mouseover', function (ev) {
      var td = ev.target.closest ? ev.target.closest('td.cell') : null;
      if (!td) {
        clearHover();
        return;
      }
      clearHover();
      var tr = td.parentElement;
      var colIndex = td.cellIndex;
      Array.prototype.forEach.call(tr.children, function (cell) {
        cell.classList.add('hl-row');
        hovered.push(cell);
      });
      Array.prototype.forEach.call(table.rows, function (row) {
        var cell = row.children[colIndex];
        if (cell) {
          cell.classList.add('hl-col');
          hovered.push(cell);
        }
      });
      td.classList.add('hl-cell');
      hovered.push(td);
    });
    table.addEventListener('mouseleave', clearHover);
  }

  /* ------------------------------------------------------------------ */
  /* Chart scroll indicator (fade + hint, only when it overflows)       */
  /* ------------------------------------------------------------------ */

  var chartScrollEl = document.getElementById('chart-scroll');
  var chartWrapEl = document.getElementById('chart-scroll-wrap');
  var chartHintEl = document.getElementById('chart-scroll-hint');

  function updateChartScrollState() {
    if (!chartScrollEl || !chartWrapEl || !chartHintEl) return;
    var overflowing =
      chartScrollEl.scrollWidth > chartScrollEl.clientWidth + 1;
    var atEnd =
      chartScrollEl.scrollLeft + chartScrollEl.clientWidth >=
      chartScrollEl.scrollWidth - 2;
    chartWrapEl.classList.toggle('has-overflow', overflowing);
    chartWrapEl.classList.toggle('at-end', atEnd);
    chartHintEl.hidden = !(overflowing && !atEnd);
  }

  chartScrollEl.addEventListener('scroll', updateChartScrollState, {
    passive: true,
  });
  window.addEventListener('resize', updateChartScrollState);

  /* ------------------------------------------------------------------ */
  /* Init                                                                 */
  /* ------------------------------------------------------------------ */

  initTheme();
  renderSfxToggle();
  renderAttackChips();
  renderDefendChips();
  selectSpotlight('blaziken');
  buildGallery();
  buildMegaXY();
  buildChart();
  initPokemonIndex();
  updateResult();
  updateChartScrollState();
})();
