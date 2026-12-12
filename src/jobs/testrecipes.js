// A tiny test job (place 'test'): never in RECIPES_BY_PLACE, only for tests. listen -> carry -> reach.
import { registerJobText } from './jobtext.js';

registerJobText({
  'jobtest.premise': () => 'Find the ball.',
  'jobtest.finish': () => 'You found it!',
});

const cue = (/** @type {number} */ x, /** @type {number} */ z, /** @type {string | undefined} */ sound) => ({ sight: 'a small light', at: { x, z }, ...(sound ? { sound } : {}) });
const step = (/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ z, extra = {}) => ({
  kind, where: { x, z, r: 2 }, handoff: cue(x, z, 'chime'), beacon: cue(x, z, 'mew'), notice: { x, y: 0.5, z },
  state: 'the light goes out', stamp: '🐾', kidSays: 'I hear something over there', ...extra,
});

export const TEST_RECIPE = Object.freeze({
  id: 'test-ball', place: 'test', icon: 'ball', premise: 'jobtest.premise', finish: 'jobtest.finish', ending: 'test-ending',
  glimpse: [{ x: 0, y: 3, z: 0, lookX: 10, lookY: 0, lookZ: 0 }],
  steps: [
    step('listen', 10, 0),
    step('carry', 20, 0, { item: 'test-ball', itemAt: { x: 16, z: 0 }, itemKind: 'fish', autoDrop: true }),
    step('reach', 30, 0, { where: { x: 30, y: 2, z: 0, r: 2 }, retry: { x: 28, z: 0 } }),
  ],
});

// One test job per kind (place 'test', ids test-<kind>): never in RECIPES_BY_PLACE, only for tests. Each is listen -> the kind -> listen, so
// every recipe is three steps and its middle step is the kind under test. The same premise and finish lines serve all of them.
const wrap = (/** @type {string} */ kind, /** @type {string} */ id, /** @type {Record<string, unknown> & { where: { x: number, y?: number, z: number, r?: number } }} */ mid) => Object.freeze({
  id, place: 'test', icon: 'ball', premise: 'jobtest.premise', finish: 'jobtest.finish', ending: 'test-ending',
  glimpse: [{ x: 0, y: 3, z: 0, lookX: 10, lookY: 0, lookZ: 0 }],
  steps: [step('listen', 6, 0), step(kind, mid.where.x, mid.where.z, mid), step('listen', 30, 0)],
});
const at = (/** @type {number} */ x, /** @type {number} */ z, r = 2) => ({ x, z, r });
export const TEST_RECIPES = Object.freeze({
  listen: wrap('listen', 'test-listen', { where: at(14, 0) }),
  reach: wrap('reach', 'test-reach', { where: { x: 14, y: 2, z: 0, r: 2 }, retry: { x: 12, z: 0 } }),
  wade: wrap('wade', 'test-wade', { where: at(14, 0) }),
  sneak: wrap('sneak', 'test-sneak', { where: at(14, 0), retry: { x: 8, z: 0 }, watcher: { at: { x: 14, z: 7 }, yaws: [0] } }),
  carry: wrap('carry', 'test-carry', { where: at(14, 0), item: 'test-ball', itemAt: { x: 14, z: 0 }, itemKind: 'fish', autoDrop: true }),
  search: wrap('search', 'test-search', { where: at(14, 0, 6), items: [{ x: 14, z: 4 }, { x: 14, z: -4 }, { x: 18, z: 0 }] }),
  repeat: wrap('repeat', 'test-repeat', { where: at(14, 0, 6), points: [{ x: 12, z: 4 }, { x: 12, z: -4 }, { x: 16, z: 0 }], order: [0, 2, 1] }),
  follow: wrap('follow', 'test-follow', {
    where: at(20, 0), retry: { x: 8, z: 0 },
    mover: { type: 'follow', path: [{ x: 14, z: 0 }, { x: 20, z: 0 }], hides: [], actor: { type: 'critter', who: 'pup', at: { x: 14, z: 0 } } },
  }),
  lead: wrap('lead', 'test-lead', { where: at(20, 0), mover: { type: 'lead', start: { x: 12, z: 0 }, home: { x: 20, z: 0 }, actor: { type: 'cat', who: 'pal', at: { x: 12, z: 0 } } } }),
  hunt: wrap('hunt', 'test-hunt', {
    where: at(16, 0, 4), retry: { x: 8, z: 0 },
    mover: { type: 'flee', spots: [{ x: 14, z: 0 }, { x: 18, z: 3 }], actor: { type: 'critter', who: 'mouse', at: { x: 14, z: 0 } } },
  }),
});
