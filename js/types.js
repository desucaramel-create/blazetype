/**
 * types.js — Pokémon type effectiveness data (Generation VI+ chart, 18 types).
 *
 * The chart is stored as three lists per attacking type:
 *   super   — defending types that take 2x damage
 *   notVery — defending types that take 0.5x damage
 *   none    — defending types that take 0x damage (immunity)
 * Anything not listed takes 1x damage.
 *
 * Every value was checked against the standard chart. See README.md for the
 * verification cases (Fire vs Grass = 2x, Electric vs Ground = 0x, and more).
 */

const TYPES = [
  'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice',
  'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug',
  'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy',
];

/** Official-style type colors, used for chips and chart headers. */
const TYPE_COLORS = {
  Normal: '#A8A77A',
  Fire: '#EE8130',
  Water: '#6390F0',
  Electric: '#F7D02C',
  Grass: '#7AC74C',
  Ice: '#96D9D6',
  Fighting: '#C22E28',
  Poison: '#A33EA1',
  Ground: '#E2BF65',
  Flying: '#A98FF3',
  Psychic: '#F95587',
  Bug: '#A6B91A',
  Rock: '#B6A136',
  Ghost: '#735797',
  Dragon: '#6F35FC',
  Dark: '#705746',
  Steel: '#B7B7CE',
  Fairy: '#D685AD',
};

/** Text color that stays readable on each type's chip color. */
const TYPE_TEXT_COLORS = {
  Normal: '#1c1c1c',
  Fire: '#ffffff',
  Water: '#ffffff',
  Electric: '#1c1c1c',
  Grass: '#1c1c1c',
  Ice: '#1c1c1c',
  Fighting: '#ffffff',
  Poison: '#ffffff',
  Ground: '#1c1c1c',
  Flying: '#ffffff',
  Psychic: '#ffffff',
  Bug: '#ffffff',
  Rock: '#ffffff',
  Ghost: '#ffffff',
  Dragon: '#ffffff',
  Dark: '#ffffff',
  Steel: '#1c1c1c',
  Fairy: '#1c1c1c',
};

const EFFECTIVENESS = {
  Normal: {
    super: [],
    notVery: ['Rock', 'Steel'],
    none: ['Ghost'],
  },
  Fire: {
    super: ['Grass', 'Ice', 'Bug', 'Steel'],
    notVery: ['Fire', 'Water', 'Rock', 'Dragon'],
    none: [],
  },
  Water: {
    super: ['Fire', 'Ground', 'Rock'],
    notVery: ['Water', 'Grass', 'Dragon'],
    none: [],
  },
  Electric: {
    super: ['Water', 'Flying'],
    notVery: ['Electric', 'Grass', 'Dragon'],
    none: ['Ground'],
  },
  Grass: {
    super: ['Water', 'Ground', 'Rock'],
    notVery: ['Fire', 'Grass', 'Poison', 'Flying', 'Bug', 'Dragon', 'Steel'],
    none: [],
  },
  Ice: {
    super: ['Grass', 'Ground', 'Flying', 'Dragon'],
    notVery: ['Fire', 'Water', 'Ice', 'Steel'],
    none: [],
  },
  Fighting: {
    super: ['Normal', 'Ice', 'Rock', 'Dark', 'Steel'],
    notVery: ['Poison', 'Flying', 'Psychic', 'Bug', 'Fairy'],
    none: ['Ghost'],
  },
  Poison: {
    super: ['Grass', 'Fairy'],
    notVery: ['Poison', 'Ground', 'Rock', 'Ghost'],
    none: ['Steel'],
  },
  Ground: {
    super: ['Fire', 'Electric', 'Poison', 'Rock', 'Steel'],
    notVery: ['Grass', 'Bug'],
    none: ['Flying'],
  },
  Flying: {
    super: ['Grass', 'Fighting', 'Bug'],
    notVery: ['Electric', 'Rock', 'Steel'],
    none: [],
  },
  Psychic: {
    super: ['Fighting', 'Poison'],
    notVery: ['Psychic', 'Steel'],
    none: ['Dark'],
  },
  Bug: {
    super: ['Grass', 'Psychic', 'Dark'],
    notVery: ['Fire', 'Fighting', 'Poison', 'Flying', 'Ghost', 'Steel', 'Fairy'],
    none: [],
  },
  Rock: {
    super: ['Fire', 'Ice', 'Flying', 'Bug'],
    notVery: ['Fighting', 'Ground', 'Steel'],
    none: [],
  },
  Ghost: {
    super: ['Psychic', 'Ghost'],
    notVery: ['Dark'],
    none: ['Normal'],
  },
  Dragon: {
    super: ['Dragon'],
    notVery: ['Steel'],
    none: ['Fairy'],
  },
  Dark: {
    super: ['Psychic', 'Ghost'],
    notVery: ['Fighting', 'Dark', 'Fairy'],
    none: [],
  },
  Steel: {
    super: ['Ice', 'Rock', 'Fairy'],
    notVery: ['Fire', 'Water', 'Electric', 'Steel'],
    none: [],
  },
  Fairy: {
    super: ['Fighting', 'Dragon', 'Dark'],
    notVery: ['Fire', 'Poison', 'Steel'],
    none: [],
  },
};

/**
 * Damage multiplier for one attacking type against one defending type.
 * Returns 0, 0.5, 1, or 2. Unknown types default to 1.
 */
function getMultiplier(attacking, defending) {
  const row = EFFECTIVENESS[attacking];
  if (!row) return 1;
  if (row.none.indexOf(defending) !== -1) return 0;
  if (row.super.indexOf(defending) !== -1) return 2;
  if (row.notVery.indexOf(defending) !== -1) return 0.5;
  return 1;
}

/**
 * Combined multiplier for one attacking type against one or two defending
 * types. Multiplies the single-type values, so the result is always one of
 * 0, 0.25, 0.5, 1, 2, or 4.
 */
function getCombinedMultiplier(attacking, defenders) {
  return defenders.reduce(function (total, def) {
    return total * getMultiplier(attacking, def);
  }, 1);
}

/** Human-readable label for a multiplier. */
function getEffectivenessLabel(multiplier) {
  if (multiplier === 0) return 'No effect';
  if (multiplier === 0.25) return 'Barely effective';
  if (multiplier === 0.5) return 'Not very effective';
  if (multiplier === 1) return 'Normal damage';
  if (multiplier === 2) return 'Super effective';
  if (multiplier === 4) return 'Extremely effective';
  return 'Normal damage';
}

/** Display form of a multiplier: 0x, 1/4x, 1/2x, 1x, 2x, 4x. */
function formatMultiplier(multiplier) {
  if (multiplier === 0.25) return '¼×';
  if (multiplier === 0.5) return '½×';
  return multiplier + '×';
}

/**
 * Full defensive profile for a Pokémon with the given defending type(s).
 * Returns { weak, resist, immune, neutral }, each an array of
 * { type, multiplier } entries. Weaknesses are sorted most severe first,
 * resistances least severe (0.25x) first.
 */
function getDefensiveProfile(defenders) {
  const profile = { weak: [], resist: [], immune: [], neutral: [] };
  TYPES.forEach(function (atk) {
    const m = getCombinedMultiplier(atk, defenders);
    const entry = { type: atk, multiplier: m };
    if (m === 0) profile.immune.push(entry);
    else if (m > 1) profile.weak.push(entry);
    else if (m < 1) profile.resist.push(entry);
    else profile.neutral.push(entry);
  });
  profile.weak.sort(function (a, b) {
    return b.multiplier - a.multiplier || a.type.localeCompare(b.type);
  });
  profile.resist.sort(function (a, b) {
    return a.multiplier - b.multiplier || a.type.localeCompare(b.type);
  });
  return profile;
}

// Expose for Node-based verification (harmless in the browser).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TYPES: TYPES,
    TYPE_COLORS: TYPE_COLORS,
    TYPE_TEXT_COLORS: TYPE_TEXT_COLORS,
    EFFECTIVENESS: EFFECTIVENESS,
    getMultiplier: getMultiplier,
    getCombinedMultiplier: getCombinedMultiplier,
    getEffectivenessLabel: getEffectivenessLabel,
    formatMultiplier: formatMultiplier,
    getDefensiveProfile: getDefensiveProfile,
  };
}
