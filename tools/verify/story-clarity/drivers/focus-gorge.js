import { loadClan, pos } from './_f3.js';
import { arrival, pillar, pillarWait } from './_focus.js';
export default {
  id: 'focus-gorge', place: 'gorge', title: 'cue marks: the Gorge', premise: 'a rings at the guards, d beat, c Pillar (no take step in this chapter)',
  async *run(h) {
    await loadClan(h, 'gorge', { mine: 'woods', record: { step: 1, flags: 1, slot: [1, 0, 0, 0, 0, 0, 0, 0] } });
    yield* arrival(h);
    const guard = () => pos(h, 'longdry:cliff1');
    yield* pillar(h, guard(), h.shortOf(guard(), h.at, 14));
    yield* pillarWait(h, guard(), h.shortOf(guard(), h.at, 15));
  },
};
