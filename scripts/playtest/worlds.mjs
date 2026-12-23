// The new worlds the play-test plays: ONE WORD A WORLD. Adding a world is adding its id to WORLDS (docs/playtest.md).
// For each world the items are read from the game's own files: its story (src/placestory/<id>/index.js), its jobs (the recipe ids in
// src/jobs/places/<id>.js) and its errands (src/errands/spots.js). Every item is played by three players (players.mjs).
// The players are told NONE of this.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ERRAND_SPOTS, errandsFor } from '../../src/errands/spots.js';

export const WORLDS = Object.freeze(['kettlequay', 'castlehill', 'granite', 'venice', 'silverleaf', 'sunreed', 'savanna', 'greatwall', 'bamboo', 'bonebrook', 'canallock', 'cenote', 'kettle', 'windisle', 'hollow', 'lakefen', 'alpine', 'terraces', 'arches', 'aurora', 'lavender', 'souk', 'nightmarket', 'canyon', 'piratecove', 'tumbleford', 'steppe', 'redrockdesert', 'scentmeadow', 'fjord', 'redwoodfog', 'himalayantrail', 'scottishhighlands']);

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const read = (/** @type {string} */ p) => (existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), 'utf8') : '');

/** The recipe ids a world's job file deals, in their order there. */
export function jobIdsOf(/** @type {string} */ world) {
  const src = read(`src/jobs/places/${world}.js`); // (a light-kit job is written `place: '<world>', short: '<short>'`: docs/light-jobs.md)
  return [...[...src.matchAll(/\bid: '([a-z0-9-]+)', place: '([a-z0-9]+)'/g)].filter((m) => m[2] === world).map((m) => m[1]), ...[...src.matchAll(/\bplace: '([a-z0-9]+)', short: '([a-z0-9-]+)'/g)].filter((m) => m[1] === world).map((m) => `${world}-${m[2]}`)];
}
export const hasStory = (/** @type {string} */ world) => existsSync(join(ROOT, `src/placestory/${world}/index.js`));

// A story that saves (Venice, Granite Valley) is told in this save, so a job or an errand item is not held back by it.
// (Granite Valley's Hay Day waits for its story: src/placestory/list.js `quiet`.) A walk-scoped story (Castle Hill) saves nothing.
const told = (/** @type {string} */ world) => (/** @type {Record<string, any>} */ save) => {
  save.placeStories = { ...(save.placeStories ?? {}), [world]: { step: 9, done: 1, flags: 255 } };
};
const fresh = (/** @type {string} */ world) => (/** @type {Record<string, any>} */ save) => { if (save.placeStories) delete save.placeStories[world]; };

/** @returns {import('./items.mjs').Item[]} */
export function worldItems(/** @type {string} */ world) {
  const base = { place: world, released: world !== 'scottishhighlands', query: ['canyon','clockbend','dunes','fjord'].includes(world) ? { [world]: '1' } : world === 'redrockdesert' ? { redrockdesert: '1' } : world === 'steppe' ? { steppe: '1' } : world === 'scottishhighlands' ? { scottishhighlands: '1' } : {}, world };
  /** @type {import('./items.mjs').Item[]} */ const out = [];
  // Scent Meadow has no story, job or errand: its three smell trails and the shared picnic are the walk (a solo walk there: ?scentmeadow=1)
  if (world === 'scentmeadow') out.push({ ...base, id: 'scentmeadow-trails', group: 'story', name: 'the three trails and the picnic', query: { scentmeadow: '1' }, watch: { type: 'scent' } });
  // the story is played with everything laid out as on a real walk there (its jobs and errands too: no `only`)
  if (hasStory(world)) out.push({ ...base, id: `${world}-story`, group: 'story', name: 'the story, from arrival', watch: { type: 'story' }, seed: fresh(world) });
  for (const id of jobIdsOf(world)) out.push({ ...base, id, group: 'job', name: `job: ${id.slice(world.length + 1)}`, watch: { type: 'job', job: id }, only: id, seed: told(world) });
  if (Object.hasOwn(ERRAND_SPOTS, world)) {
    for (const kind of errandsFor(world)) out.push({ ...base, id: `${world}-errand-${kind}`, group: 'errand', name: `errand: ${kind}`, watch: { type: 'errand', kind }, only: `errand-${world}-${kind}`, seed: told(world) });
  }
  return out;
}

export const WORLD_ITEMS = Object.freeze(WORLDS.flatMap(worldItems));
