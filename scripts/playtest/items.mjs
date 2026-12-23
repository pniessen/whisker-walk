// Every story, job and errand the play-test can watch: where the walk starts, what the planted save says, and how the judge
// reads progress. Built from the game's own tables where it has one. The player is told NONE of this.
// docs/reviews/playtest/inventory.md is written from this list: node scripts/playtest/inventory.mjs
import { JOB_SET } from '../../src/jobs/jobset.js';
import { ERRAND_SPOTS, errandsFor } from '../../src/errands/spots.js';
import { planMoonJob } from '../../src/world/moonjob.js';
import { planReefErrand } from '../../src/world/reeferrand.js';
import { planCaveErrand } from '../../src/world/crystalerrand.js';
import { planDeepErrand } from '../../src/world/crystaldeeperrand.js';
import { planJungleErrand } from '../../src/world/junglejob.js';
import { planSnowErrand } from '../../src/world/snowvillejob.js';
import { planTreeErrand } from '../../src/world/treehousejob.js';
import { ALL_PLACES } from '../soak/save.mjs';

import { WORLDS, WORLD_ITEMS } from './worlds.mjs';

/** @typedef {{ type: 'job', job: string } | { type: 'save', path: string[], unit: 'step' | 'bits' | 'record', done: number, flag?: number } | { type: 'award', key?: string, kind?: string, claim?: string } | { type: 'errand', kind: string } | { type: 'quest' } | { type: 'goals' } | { type: 'scent' } | { type: 'story' }} Watch */
/** @typedef {{ id: string, group: string, place: string, name: string, watch: Watch, only?: string, query?: Record<string, string>, seed?: (save: Record<string, any>) => void, released: boolean, note?: string, world?: string }} Item */

// Chapter stories: the step at which each is told (src/jobs/jobflag.js STORY_DONE_STEP; test/playtestitems.test.js holds them equal).
export const CHAPTERS = Object.freeze({ reef: 7, treehouse: 7, jungle: 7, moon: 8, crystal: 7, snowville: 7 });
const CARRIED = { reef: 'shells', treehouse: 'letters', jungle: 'fruit', moon: 'cells', crystal: 'sparks', snowville: 'candles' };
// A save in which every chapter is told, so a place's jobs and errands are dealt (jobs wait while a chapter does).
export function tellChapters(save, but = '') {
  for (const [place, step] of Object.entries(CHAPTERS)) {
    if (place !== but) save[place] = { ...(save[place] ?? {}), step, [CARRIED[/** @type {keyof typeof CARRIED} */ (place)]]: 7 };
  }
}
const STORY_PLACES = ['neighborhood', 'park', 'seaside', 'docks', 'farm', 'market', 'greenhouse', 'house', 'fair', 'lighthouse', 'roofs', 'snowville'];
// The other place stories are marked told, so a job or errand item is not shared with a story's trouble.
function quietStories(save, but = '') {
  save.placeStories = Object.fromEntries(STORY_PLACES.filter((p) => p !== but).map((p) => [p, { step: 9, done: 1 }]));
}
const calm = (save) => { tellChapters(save); quietStories(save); };
const NO_LONGDRY = { longdry: '0' };

/** @returns {Item[]} */
function chapterStories() {
  const names = { reef: "Marlo's story", treehouse: "Nutmeg's letter story", jungle: "Mossy's Rain Supper", moon: 'The Moon story (to the reply)', crystal: "Lumi's story", snowville: "Tilly's Lantern Night" };
  return Object.entries(CHAPTERS).map(([place, done]) => ({
    id: `story-${place}`, group: 'story', place, name: names[/** @type {keyof typeof names} */ (place)], released: true, only: 'none',
    watch: { type: 'save', path: [place, 'step'], unit: 'step', done }, seed: (save) => { tellChapters(save, place); quietStories(save); delete save[place]; },
  }));
}

/** The chapters' follow-ons, each a set of saved bits that fills as she plays. @returns {Item[]} */
function followOns() {
  const one = (id, place, name, key, done, extra = {}) => ({
    id, group: 'story', place, name, released: true, watch: /** @type {Watch} */ ({ type: 'save', path: [place, key], unit: 'bits', done }), seed: calm, only: 'none', ...extra,
  });
  return [
    one('story-reef-lab', 'reef', 'The Sealab (three fuses and the dome show)', 'lab', 15),
    one('story-reef-wreck', 'reef', 'The wreck treasure hunt', 'wreck', 31),
    one('story-moon-relay', 'moon', 'The Relay Station', 'relay', 31),
    one('story-crystal-forge', 'crystal', 'The forge circlet', 'forge', 15),
    one('story-crystal-songs', 'crystal', 'The three cave songs', 'songs', 7),
    one('story-crystal-deep', 'crystal', 'Second story: the Echo Deep (Tink)', 'deep', 15),
  ];
}

const record = (id, place, name, done, extra = {}) => ({
  id, group: 'story', place, name, released: true, only: 'none',
  watch: /** @type {Watch} */ ({ type: 'save', path: ['placeStories', place], unit: 'record', done }),
  seed: (save) => { tellChapters(save); quietStories(save, place); }, ...extra,
});

// The Long Dry: one record, five territories; each part is seeded as if the parts before it were played.
const longDry = (id, place, name, rec, flag, done = 0) => ({
  id: `story-longdry-${id}`, group: 'story', place, name: `The Long Dry: ${name}`, released: true, only: 'none',
  watch: /** @type {Watch} */ ({ type: 'save', path: ['placeStories', 'longdry'], unit: 'record', done, flag }),
  seed: (save) => { calm(save); if (rec) save.placeStories.longdry = { ...rec }; },
});

/** @returns {Item[]} */
function placeStories() {
  const woods = { slot: [0, 1, 0, 0, 0, 0, 0, 0] };
  return [
    record('story-neighborhood', 'neighborhood', 'The Odd Sock Mystery', 0),
    record('story-park', 'park', "The Blackbirds' Tree (day 1 and what follows it the same day)", 0, { note: 'a story told over several days: one walk can only reach as far as one day allows' }),
    record('story-docks', 'docks', 'Where Does the Supper Go?', 0),
    record('story-market', 'market', 'A Button for a Key', 0),
    record('story-house', 'house', 'Drawings from Strange Corners', 0),
    record('story-fair', 'fair', 'The Ginger Show-off', 0),
    record('story-lighthouse', 'lighthouse', 'Gull Rock', 0),
    record('story-roofs', 'roofs', "The Magpie's Stash", 0, { seed: (save) => { tellChapters(save); quietStories(save, 'roofs'); save.placeStories.roofs = { step: 1 }; }, note: 'seeded as already due (it waits for the Long Leap otherwise)' }),
    longDry('prologue', 'woods', 'prologue (Woods)', null, 1),
    longDry('river', 'river', 'the River clan', { ...woods, step: 1, flags: 1 }, 2),
    longDry('moor', 'moor', 'the Moor clan', { ...woods, step: 1, flags: 1 }, 4),
    longDry('pines', 'pines', 'the Pines clan', { ...woods, step: 1, flags: 1 }, 8),
    longDry('gorge', 'gorge', 'the Gorge clan', { ...woods, step: 1, flags: 1 }, 16),
    { ...longDry('gathering', 'pines', 'the Gathering', { ...woods, step: 1, flags: 31 }, 0), watch: { type: 'save', path: ['placeStories', 'longdry', 'step'], unit: 'step', done: 2 } },
    { ...longDry('dam', 'moor', 'the dam', { ...woods, step: 2, flags: 31 }, 0), watch: { type: 'save', path: ['placeStories', 'longdry', 'step'], unit: 'step', done: 3 } },
    { ...longDry('ceremony', 'woods', 'the ceremony', { ...woods, step: 3, flags: 31 }, 0), watch: { type: 'save', path: ['placeStories', 'longdry', 'done'], unit: 'step', done: 1 } },
    { id: 'story-kitten', group: 'story', place: 'neighborhood', name: 'The lost kitten Mochi (trail, then bring her home)', released: true, only: 'none', watch: { type: 'save', path: ['kitten', 'stage'], unit: 'step', done: 2 }, seed: calm },
    ...[['up', 'neighborhood', 'Mochi learns Up', 1], ['hush', 'park', 'Mochi learns Hush', 2], ['hayloft', 'farm', 'The Hayloft', 1 << 12]].map(([id, place, name, flag]) => (/** @type {Item} */ ({
      id: `story-mochi-${id}`, group: 'story', place: String(place), name: `Mochi Grows Up: ${name}`, released: true, only: 'none',
      watch: { type: 'save', path: ['placeStories', 'mochi'], unit: 'record', done: 0, flag: Number(flag) },
      seed: (save) => { calm(save); save.kitten = { stage: 2 }; if (id === 'hayloft') save.placeStories.mochi = { flags: 1, step: 2 }; },
    }))),
    record('story-raft', 'seaside', 'The Driftwood Raft', 0, { released: false, query: { raft: '1' }, watch: { type: 'save', path: ['placeStories', 'seaside'], unit: 'record', done: 0, step: 2 } }),
    record('story-moonflower', 'greenhouse', 'Bonus: The Moonflower (first day)', 0, { released: false, query: { teasel: '1', moonday: '1' }, watch: { type: 'save', path: ['placeStories', 'greenhouse'], unit: 'record', done: 0, step: 1 }, note: 'one day per walk: only the first day is watched' }),
    record('story-roundup', 'farm', "Bonus: Gaffer's Round-up (first day)", 0, { released: false, query: { roundup: '1', roundupday: '1' }, watch: { type: 'save', path: ['placeStories', 'farm'], unit: 'record', done: 0, step: 1 }, note: 'one day per walk: only the first day is watched' }),
    record('story-pocket', 'snowville', 'Bonus: Pocket and the Snow (first day)', 0, { released: false, query: { pocket: '1', pocketday: '1' }, watch: { type: 'save', path: ['placeStories', 'snowville'], unit: 'record', done: 0, step: 1 }, note: 'one day per walk: only the first day is watched' }),
  ];
}

const HAND_KEYS = {
  'farm-chicks': 'farm-job-chicks', 'farm-cow': 'farm-job-cow', 'farm-goat': 'farm-job-goat', 'farm-mice': 'farm-job-mice',
  'lighthouse-kitten': 'lighthouse-job-kitten', 'lighthouse-lamp': 'lighthouse-job-lamp', 'greenhouse-seeds': 'greenhouse-job-seeds', 'greenhouse-water': 'greenhouse-job-water',
};

/** @returns {Item[]} */
function jobs() {
  return JOB_SET.filter((r) => r.source !== 'errand-of-day').map((r) => {
    const base = { id: r.id, group: 'job', place: r.place, name: r.id.slice(r.place.length + 1), released: true, query: NO_LONGDRY };
    if (r.source === 'recipe') return { ...base, watch: /** @type {Watch} */ ({ type: 'job', job: r.id }), only: r.id, seed: calm };
    const key = r.source === 'market' ? `market-errand-${r.id.slice('market-'.length)}` : HAND_KEYS[/** @type {keyof typeof HAND_KEYS} */ (r.id)];
    return { ...base, watch: /** @type {Watch} */ ({ type: 'award', key, claim: r.id }), only: 'none', seed: calm };
  });
}

const PLANS = [
  ['moon', planMoonJob, 'moon-job', ['pebbles', 'rounds', 'guest', 'bound', 'rocket', 'glove']],
  ['reef', planReefErrand, 'reef-errand', ['glass', 'school', 'shell', 'rings', 'snail', 'glove']],
  ['crystal', planCaveErrand, 'cave-errand', ['glints', 'relight', 'follow', 'change', 'bug', 'glove']],
  ['crystal', planDeepErrand, 'deep-errand', ['tune', 'prisms', 'moss', 'hide']],
  ['jungle', planJungleErrand, 'jungle-errand', ['umbrella', 'frog', 'boat', 'vines', 'rain', 'slipper']],
  ['snowville', planSnowErrand, 'snowville-errand', ['cones', 'otter', 'button', 'cup', 'lights']],
  ['treehouse', planTreeErrand, 'treehouse-errand', ['parcel', 'stamp', 'lanterns', 'postcard', 'acorns']],
];
/** The walk count at which a place's errand of the day is `kind` (each planner picks by the count of walks there). */
export function visitsFor(plan, kind) {
  for (let n = 1; n < 500; n++) if (plan(undefined, n).kind === kind) return n;
  throw new Error(`no walk count gives the errand "${kind}"`);
}

/** @returns {Item[]} */
function errandsOfDay() {
  return PLANS.flatMap(([place, plan, key, kinds]) => /** @type {string[]} */ (kinds).map((kind) => ({
    id: `${place}-day-${kind}`, group: 'errand of the day', place: String(place), name: `errand of the day: ${kind}`, released: true, only: 'none',
    watch: /** @type {Watch} */ ({ type: 'award', key: String(key), claim: `${place}-${kind}` }),
    seed: (save) => { calm(save); save.walks[String(place)] = visitsFor(plan, kind); if (key === 'deep-errand') save.crystal.deep = 15; },
  })));
}

/** @returns {Item[]} */
function worldErrands() {
  return ALL_PLACES.filter((p) => Object.hasOwn(ERRAND_SPOTS, p)).flatMap((place) => errandsFor(place).map((kind) => ({
    id: `${place}-errand-${kind}`, group: 'errand', place, name: `errand: ${kind}`, released: true, only: `errand-${place}-${kind}`, query: NO_LONGDRY,
    watch: /** @type {Watch} */ ({ type: 'errand', kind }), seed: calm,
  })));
}

const FINDS = { farm: 'farmfind', roofs: 'roofsfind', market: 'marketfind', house: 'housefind', lighthouse: 'lighthousefind', treehouse: 'treefind', greenhouse: 'greenhousefind', reef: 'reeffind', moon: 'moonfind', crystal: 'cavefind', snowville: 'snowfind', jungle: 'junglefind' };

/** @returns {Item[]} */
function others() {
  return [
    ...Object.entries(FINDS).map(([place, kind]) => (/** @type {Item} */ ({ id: `${place}-finds`, group: 'finds', place, name: "the place's hidden finds (one found counts)", released: true, only: 'none', query: NO_LONGDRY, watch: { type: 'award', kind }, seed: calm }))),
    ...['neighborhood', 'park', 'seaside', 'docks'].map((place) => (/** @type {Item} */ ({ id: `${place}-quest`, group: 'neighbour quest', place, name: "a neighbour's quest (kitten, letter or glasses, as dealt)", released: true, only: 'none', watch: { type: 'quest' }, seed: calm }))),
    { id: 'neighborhood-tallies', group: 'daily tallies', place: 'neighborhood', name: "today's tallies (one finished counts)", released: true, only: 'none', watch: { type: 'goals' }, seed: calm, note: 'the same three-tally list in every place: run once' },
  ];
}

const RANK = ['story', 'job', 'errand of the day', 'neighbour quest', 'errand', 'finds', 'daily tallies'];
// The new worlds (worlds.mjs, one word a world) come with their own story, jobs and errands; they are not counted twice here.
const OLD = (/** @type {Item} */ i) => !WORLDS.includes(i.place);
export const ITEMS = Object.freeze([...[...chapterStories(), ...followOns(), ...placeStories(), ...jobs(), ...errandsOfDay(), ...others(), ...worldErrands()].filter(OLD), ...WORLD_ITEMS]);
/** Run order: released first, then by kind (stories, jobs, errands). */
export const runOrder = () => [...ITEMS].sort((a, b) => Number(b.released) - Number(a.released) || RANK.indexOf(a.group) - RANK.indexOf(b.group));
export const itemById = (id) => ITEMS.find((i) => i.id === id);

// What the brief asks about and this list cannot watch: said in the inventory and the summary, never dropped.
export const NOT_JUDGED = Object.freeze([
  ['Role quests (?rolequests=1)', 'off by default; they need a made cat with a clan role earned over several walks'],
  ['"Needs two" moments (?needstwo=1)', 'off by default; need a second player'],
  ['Co-walk, couch and patrol events', 'need a partner or the live backend'],
  ['Colony strays, clan fights, intruders, border patrol', 'built over many walks and days; no job card or errand'],
  ['Den wishes, the Secret Garden, furniture shop', 'the den has no walk job; wishes and plants span days'],
  ['Skill trials', 'movement courses that unlock skills, not a story, job or errand'],
  ['Monthly find errand (?monthly=1)', 'off by default and tied to the calendar month'],
  ['Fair games and rides, Market treats, rainbow and golden mice', 'activities with no goal to finish (their finds are covered where a place has a find set)'],
  ['The other new worlds (not yet in scripts/playtest/worlds.mjs)', 'add the world\'s id to WORLDS there: its story, jobs and errands are read from its own files'],
  ['The private family place', 'only in the private build'],
]);
