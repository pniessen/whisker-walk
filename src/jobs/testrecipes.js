// A tiny test job (place 'test'): never in RECIPES_BY_PLACE, only for tests. listen -> carry -> reach.
import { registerJobText } from './jobtext.js';

registerJobText({
  'jobtest.premise': () => 'Find the ball.',
  'jobtest.finish': () => 'You found it!',
});

const cue = (x, z, sound) => ({ sight: 'a small light', at: { x, z }, ...(sound ? { sound } : {}) });
const step = (kind, x, z, extra = {}) => ({
  kind, where: { x, z, r: 2 }, handoff: cue(x, z, 'chime'), beacon: cue(x, z, 'mew'), notice: { x, y: 0.5, z },
  state: 'the light goes out', stamp: '🐾', kidSays: 'I hear something over there', ...extra,
});

export const TEST_RECIPE = Object.freeze({
  id: 'test-ball', place: 'test', icon: 'ball', premise: 'jobtest.premise', finish: 'jobtest.finish', ending: 'test-ending',
  glimpse: [{ x: 0, y: 3, z: 0, lookX: 10, lookY: 0, lookZ: 0 }],
  steps: [
    step('listen', 10, 0),
    step('carry', 20, 0, { item: 'test-ball', autoDrop: true }),
    step('reach', 30, 0, { where: { x: 30, y: 2, z: 0, r: 2 }, retry: { x: 28, z: 0 } }),
  ],
});
