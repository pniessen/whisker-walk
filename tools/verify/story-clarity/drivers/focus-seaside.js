import { DIGS, PLANKS } from '../../../../src/placestory/seaside/layout.js';
import { arrival, twinkle, pillar, pillarWait } from './_focus.js';
export default {
  id: 'focus-seaside', place: 'seaside', title: 'cue marks: the Driftwood Raft', premise: 'a arrival, d beat, b Twinkle on a heap of sand, c Pillar',
  async *run(h) {
    await h.load({ place: 'seaside', url: '/?raft=1' }); await h.explore();
    const home = { ...h.at };
    yield* arrival(h);
    const D = DIGS[0];
    yield* twinkle(h, D, h.shortOf(D, home, 5));
    yield* pillar(h, D, h.shortOf(D, home, 16));
    yield* pillarWait(h, D, h.shortOf(D, home, 17));
  },
};
