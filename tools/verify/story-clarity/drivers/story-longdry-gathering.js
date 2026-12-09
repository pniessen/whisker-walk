// The Long Dry, the Gathering on the Pines' island (src/placestory/longdry/gathering.js; test/longdrygathering.test.js).
import { loadClan, saga, waitFor, obj } from './_f3.js';
import { WAY, ROCK } from '../../../../src/placestory/longdry/gathering.js';

export default {
  id: 'story-longdry-gathering', place: 'pines', title: 'The Long Dry: the Gathering',
  premise: 'Card: “The clans are waiting on the island.” “Take the sandy path to the lake and plank bridge. Walk right up to the tall rock.”',
  async *run(h) {
    await loadClan(h, 'pines', { mine: 'woods', record: { step: 1, flags: 1023, slot: [1, 0, 0, 0, 0, 0, 0, 0] } });
    yield await h.arrive();
    yield* h.step({
      title: 'find the way to the island rock', kind: 'go', intent: 'Cats of all five clans sit round the Watch Rock on the island; pale spots lead there after 12 s',
      cue: WAY[1], wait: 300,
      go: async () => {
        await h.travel([h.at, ...WAY.slice(0, 3)], 4); h.put(h.at, WAY[3]); await h.sleep(900);
        await h.travel([h.at, ...WAY.slice(3, 8)], 4); h.put(h.at, ROCK); await h.sleep(900);
      },
      act: () => h.travel([h.at, WAY.at(-2), WAY.at(-1)], 2.5), after: 3000,
    });
    yield* h.step({
      title: 'lay the first clue', kind: 'lay', intent: 'Each press or meow lays one clue picture: “tell them what you found”',
      face: ROCK, act: () => h.press(), after: 1000, check: () => obj(h, 'longdry:clue1')?.visible,
    });
    yield* h.step({
      title: 'lay the other four clues', kind: 'lay', intent: 'The fifth says “beavers”; next, the Moor (“Follow the sandy path to the river…”)',
      face: ROCK, act: async () => { for (let i = 0; i < 4; i++) { await h.sleep(2900); await h.press(); } }, after: 2000,
      check: () => saga(h).step === 2, last: true,
    });
    await h.sleep(6000);
    yield h.shot('finish', 'bottom', '6 s later');
    await waitFor(h, () => true, 'nothing', 100);
  },
};
