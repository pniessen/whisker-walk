import { loadClan, pos, by, listen, waitFor, obj } from './_f3.js';
import { arrival, twinkle, pillar, pillarWait } from './_focus.js';
const SPRING = { x: -6.2, z: 77.6 };
export default {
  id: 'focus-woods', place: 'woods', title: 'cue marks: the Woods', premise: 'a rings at the old cats, d beat, c Pillar, b Twinkle on the stick',
  async *run(h) {
    await loadClan(h, 'woods');
    yield* arrival(h);
    const elder = () => pos(h, 'longdry:old1');
    yield* pillar(h, elder(), h.shortOf(elder(), h.at, 14));
    yield* pillarWait(h, elder(), h.shortOf(elder(), h.at, 15));
    await h.stand(by(h, elder(), 1.7), elder()); await h.press('see what is wrong'); await listen(h, 2, 'listen');
    await h.sleep(2500);
    await h.travel([h.at, { x: 2, z: 10 }, { x: 0, z: 30 }], 2.8);
    h.put(h.at, { x: 0, z: 44 }); await h.sleep(1500);
    await h.travel([h.at, { x: 0, z: 44 }, { x: -2, z: 52 }, { x: -4, z: 64 }, { x: -5, z: 73 }], 2.8);
    h.put(h.at, SPRING);
    await waitFor(h, () => obj(h, 'longdry:stick').visible, 'the stick', 25000);
    const stick = pos(h, 'longdry:stick');
    yield* twinkle(h, stick, h.shortOf(stick, h.at, 4));
  },
};
