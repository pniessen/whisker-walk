import { BOY, HOMES } from '../../../../src/placestory/market/layout.js';
import { arrival, twinkle, pillar, pillarWait } from './_focus.js';
export default {
  id: 'focus-market', place: 'market', title: 'cue marks: the Market', premise: 'a arrival + rings, d beat, b Twinkle on the red button, c Pillar',
  async *run(h) {
    await h.load({ place: 'market' }); await h.explore();
    const home = { ...h.at };
    yield* arrival(h);
    const B = HOMES.button;
    yield* twinkle(h, B, h.shortOf(B, home, 5));
    yield* pillar(h, B, h.shortOf(B, home, 16));
    yield* pillarWait(h, B, h.shortOf(B, home, 17));
  },
};
