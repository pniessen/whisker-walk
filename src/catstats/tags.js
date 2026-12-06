// The tag table (spec 6): every award type (log.award / awardOnce in src/discoveries.js AWARDS), the traversal tally
// types (src/progression.js EXTRA_FEAT_TYPES) and a passed trial, with the stats it leans on and how much it grows
// them. src/catstats/grow.js reads it through the one award hook.
// test/catstats/tags.test.js fails when an award type has no entry, so a new type has to be given a decision.

// Growth sizes, as points on the star curve (a first star costs 1): spec 6's starting values, for the builder to tune.
export const GROWTH = Object.freeze({ moment: 0.02, errand: 0.1, job: 0.25, story: 0.5, trial: 0.5 });

/** @typedef {{ stats: readonly string[], size: keyof typeof GROWTH | null }} Tag */
/** @param {string[]} stats @param {keyof typeof GROWTH | null} size @returns {Readonly<Tag>} */
const t = (stats, size) => Object.freeze({ stats: Object.freeze(stats), size });
const NONE = t([], null);

/** @type {Readonly<Record<string, Readonly<Tag>>>} */
export const TAGS = Object.freeze({
  // everyday moments
  critter: t(['senses'], 'moment'), collectible: t(['senses'], 'moment'), scenic: t(['senses'], 'moment'),
  photo: t(['senses'], 'moment'), secret: t(['senses'], 'moment'), treasure: t(['senses'], 'moment'),
  pet: t(['heart'], 'moment'), moment: t(['heart'], 'moment'), gift: t(['heart'], 'moment'), nappile: t(['heart'], 'moment'),
  duet: t(['heart'], 'moment'), boop: t(['heart'], 'moment'), groom: t(['heart'], 'moment'),
  mischief: t(['stealth'], 'moment'), sits: t(['stealth'], 'moment'),
  play: t(['speed', 'agility'], 'moment'), rally: t(['speed'], 'moment'),
  boatride: t(['courage'], 'moment'),
  perk: NONE, rainbow: NONE, pouch: NONE, jackpot: NONE, goal: NONE, placejobfirst: NONE,
  // errands: a stalk, a chase, a greeting, a patrol, a duty
  hunt: t(['stealth', 'agility'], 'errand'), tag: t(['speed'], 'errand'), friend: t(['heart'], 'errand'),
  quest: t(['heart'], 'errand'), legend: t(['senses'], 'errand'), duogoal: t(['heart'], 'errand'),
  patrol: t(['courage'], 'errand'), intruder: t(['courage'], 'errand'), border: t(['courage'], 'errand'),
  fairgame: t(['agility'], 'errand'),
  treat: t(['stealth'], 'moment'), teamtreat: t(['stealth', 'heart'], 'moment'),
  // a place's finds are moments of noticing
  farmfind: t(['senses'], 'moment'), housefind: t(['senses'], 'moment'), housewing: t(['senses'], 'moment'),
  fairfind: t(['senses'], 'moment'), roofsfind: t(['senses'], 'moment'), marketfind: t(['senses'], 'moment'),
  lighthousefind: t(['senses'], 'moment'), moonfind: t(['senses'], 'moment'), reeffind: t(['senses'], 'moment'),
  cavefind: t(['senses'], 'moment'), greenhousefind: t(['senses'], 'moment'), snowfind: t(['senses'], 'moment'),
  treefind: t(['senses'], 'moment'), junglefind: t(['senses'], 'moment'), reefchest: t(['senses'], 'moment'),
  // place jobs (spec 6: +0.25), each leaning on what its place leans on (spec 2)
  placejob: t(['agility', 'courage'], 'job'), farmjob: t(['heart'], 'job'), marketjob: t(['stealth'], 'job'),
  lighthousejob: t(['agility'], 'job'), moonjob: t(['senses'], 'job'), reefjob: t(['courage'], 'job'),
  deepjob: t(['senses'], 'job'), cavejob: t(['senses'], 'job'), greenhousejob: t(['heart'], 'job'),
  snowjob: t(['heart'], 'job'), treejob: t(['agility'], 'job'), junglejob: t(['senses'], 'job'),
  // story chapters (+0.5, split across their stats)
  moonstory: t(['senses', 'agility'], 'story'), moonrelay: t(['senses'], 'story'), reefstory: t(['courage', 'heart'], 'story'),
  reeflab: t(['senses'], 'story'), reefwreck: t(['courage'], 'story'), crystalstory: t(['senses', 'heart'], 'story'),
  crystalforge: t(['senses'], 'story'), crystaldeep: t(['heart'], 'story'), junglestory: t(['heart', 'senses'], 'story'),
  treestory: t(['heart', 'agility'], 'story'), snowstory: t(['heart'], 'story'),
  // the traversal tally (EXTRA_FEAT_TYPES) and the daily race
  perch: t(['agility'], 'moment'), cross: t(['agility'], 'moment'), leap: t(['agility'], 'errand'), race: t(['speed'], 'errand'),
  // a passed skill trial: +0.5 on the stat of the skill it opens (src/catstats/milestones.js)
  trial: t([], 'trial'),
  // an errand (the errands design): its stat is its kind's, ERRAND_STATS below
  errand: t([], 'errand'),
});

// The errand kinds and the stat each leans on. An `errand` award names its kind in its key (src/catstats/grow.js).
/** @type {Readonly<Record<string, string>>} */
export const ERRAND_STATS = Object.freeze({ race: 'speed', hop: 'agility', stalk: 'stealth', sniff: 'senses', brave: 'courage', lend: 'heart' });

// The growth a type gives each stat it leans on: the size, split across its stats.
/** @param {string} type @returns {Record<string, number>} */
export function growthFor(type) {
  const tag = Object.hasOwn(TAGS, type) ? TAGS[type] : null;
  if (!tag || !tag.size || tag.stats.length === 0) return {};
  const each = GROWTH[tag.size] / tag.stats.length;
  return Object.fromEntries(tag.stats.map((s) => [s, each]));
}
