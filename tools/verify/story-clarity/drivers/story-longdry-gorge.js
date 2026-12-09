// The Long Dry, the Gorge chapter as a visit from another clan (src/placestory/longdry/gorge.js; test/longdrygorge.test.js).
import { loadClan, pos, saga, listen, by, waitFor } from './_f3.js';

export default {
  id: 'story-longdry-gorge', place: 'gorge', title: 'The Long Dry: the Gorge (a visit)',
  premise: 'Guard: “Stop… Climb to the Lookout Ledge. Then we will listen. Follow me.”',
  async *run(h) {
    await loadClan(h, 'gorge', { mine: 'woods', record: { step: 1, flags: 1, slot: [1, 0, 0, 0, 0, 0, 0, 0] } });
    yield await h.arrive();
    const guard = () => pos(h, 'longdry:cliff1');
    yield h.shot('near', 'top', (await h.stand({ x: -1, z: 36.5 }, guard()), 'a few metres short of the foot of the climb'));
    yield* h.step({
      title: 'ask the guards to pass', kind: 'meet', intent: 'Three cats sit across the foot of the climb (E — ask to pass)',
      cue: guard(), go: async () => h.stand({ x: 3.9, z: 35.2 }, guard()), act: () => h.press('ask to pass'),
    });
    yield* h.step({
      title: 'hear them out: they let her by', kind: 'listen', intent: '“Climb to the Lookout Ledge. Then we will listen. Follow me.” The guards step aside',
      face: guard(), act: () => listen(h, 1, 'listen'), after: 1800,
    });
    const elder = () => pos(h, 'longdry:oldcat');
    yield* h.step({
      title: 'follow the guide up the climb to the old cat', kind: 'climb', intent: '“This way! Up the path.” The guide goes ahead and waits',
      cue: { x: 3.9, z: 25 }, wait: 300,
      go: async () => {
        await h.sleep(1500); await h.travel([h.at, { x: 3.9, z: 32 }, { x: 3.9, z: 18 }], 2.2);
        h.put(h.at, { x: 3.9, z: 0 }); await h.sleep(1500);
        await h.travel([h.at, { x: 3.9, z: 0 }, { x: 4.2, z: -4 }], 2.2); await h.sleep(4000);
        await h.travel([h.at, { x: elder().x - 1.4, z: elder().z }], 1.5); h.put(h.at, elder());
      },
      act: () => h.sleep(500),
    });
    yield* h.step({
      title: 'tell the old cat about the water', kind: 'tell', intent: '“The water is going? Come to the edge and look west.” The old cat walks to the edge',
      face: elder(), act: () => h.press('tell about the water'), after: 2000,
    });
    yield* h.step({
      title: 'look out west from the edge', kind: 'look', intent: '“A new pond on the Moor! It was not there before.” (the clue is the view)',
      cue: { x: 3, z: -6 }, go: async () => { await h.sleep(2000); await h.travel([h.at, { x: 3, z: -6.6 }], 1.5); h.put(h.at, { x: -20, z: -11 }); await h.sleep(900); },
      act: () => h.press('look out west'), check: () => saga(h).flags !== 1, after: 1200, last: true,
    });
    await h.sleep(5000);
    yield h.shot('finish', 'bottom', '5 s later');
    await waitFor(h, () => true, 'nothing', 100);
  },
};
