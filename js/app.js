/**
 * app.js — BlazeType UI logic.
 *
 * Plain script (no modules, no build step) so index.html opens directly from
 * disk or any static host. Depends on the globals from js/types.js.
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
    themeToggle.textContent = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
    themeToggle.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );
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
  /* State                                                                */
  /* ------------------------------------------------------------------ */

  var attackType = 'Water'; // default: Water vs Blaziken's Fire/Fighting = 2x
  var defendTypes = ['Fire', 'Fighting'];
  var calcCount = 0;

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
          renderDefendChips();
          updateResult();
        })
      );
    });
  }

  document
    .getElementById('clear-defenders')
    .addEventListener('click', function () {
      defendTypes = [];
      renderDefendChips();
      updateResult();
      showToast('Defending types cleared');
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
  /* Blaziken spotlight (computed from the chart, never hard-coded)      */
  /* ------------------------------------------------------------------ */

  function fillMiniList(id, entries) {
    var ul = document.getElementById(id);
    ul.innerHTML = '';
    if (!entries.length) {
      var none = document.createElement('li');
      none.className = 'muted';
      none.textContent = 'None';
      ul.appendChild(none);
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

  function buildSpotlight() {
    var profile = getDefensiveProfile(['Fire', 'Fighting']);
    fillMiniList('blaziken-weak', profile.weak);
    fillMiniList('blaziken-resist', profile.resist);
    fillMiniList('blaziken-immune', profile.immune);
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
    corner.textContent = 'ATK ↓ / DEF →';
    headRow.appendChild(corner);
    TYPES.forEach(function (def) {
      var th = document.createElement('th');
      th.className = 'def-head';
      th.textContent = def;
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
  /* Init                                                                 */
  /* ------------------------------------------------------------------ */

  initTheme();
  renderAttackChips();
  renderDefendChips();
  buildSpotlight();
  buildChart();
  updateResult();
})();
