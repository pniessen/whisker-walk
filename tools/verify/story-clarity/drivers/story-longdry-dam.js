// The Long Dry, the dam walk on the Moor (src/placestory/longdry/dam.js; test/longdrydam.test.js).
import { loadClan, pos, saga, listen, waitFor, obj } from './_f3.js';
import { FIND_WAY, EDGE, LEAD_WAY } from '../../../../src/placestory/longdry/dam.js';

const BY_DAM = { x: -24, z: -5.5 };
const DAM = { x: -24, z: -1.5 };

export default {
  id: 'story-longdry-dam', place: 'moor', title: 'The Long Dry: the beaver dam',
  premise: 'Card: “The Moor’s beavers need a new home.” “Follow the sandy path to the river, then go west to the wall of sticks.”',
  async *run(h) {
    await loadClan(h, 'moor', { mine: 'woods', record: { step: 2, flags: 1023, slot: [1, 0, 0, 0, 0, 0, 0, 0] } });
    yield await h.arrive();
    const beaver = () => pos(h, 'longdry:beaver1');
    await waitFor(h, () => obj(h, 'longdry:beaver1')?.children.length, 'the beavers');
    yield* h.step({
      title: 'find the beaver family by the dam', kind: 'meet', intent: 'A gold arrow over the beavers on the near bank (E)',
      cue: FIND_WAY[1], wait: 300,
      go: async () => {
        await h.travel([h.at, ...FIND_WAY.slice(0, 3)], 4); h.put(h.at, FIND_WAY[3]); await h.sleep(900);
        await h.travel([h.at, FIND_WAY[3], FIND_WAY[4], { x: -17, z: -7 }], 4); h.put(h.at, beaver()); await h.sleep(900);
        await h.stand({ x: beaver().x + 1, z: beaver().z - 1.6 }, beaver());
      },
      act: () => h.press(), after: 1000,
    });
    yield* h.step({
      title: 'hear the beavers out', kind: 'listen', intent: 'The beavers need a new home: lead them west to the swamp',
      face: beaver(), act: async () => { for (let i = 0; i < 4 && h.prompt()?.includes('listen'); i++) { await h.press(); await h.sleep(2600); } }, after: 1000,
    });
    yield* h.step({
      title: 'lead the beavers west to the swamp', kind: 'lead', intent: 'The family follows; at the edge clan cats carry sticks for a new lodge',
      cue: LEAD_WAY[0], wait: 300,
      go: async () => { await h.sleep(1500); await h.travel([h.at, ...LEAD_WAY.slice(0, 1), { x: -39, z: -11 }], 2.8); h.put(h.at, EDGE); },
      act: () => h.travel([h.at, EDGE], 2.5), after: 2500, check: () => saga(h).step === 3,
    });
    yield* h.step({
      title: 'go back and watch the dam give way', kind: 'watch', intent: 'A big arrow over the dam: go back to it; she is asked to drag to see it; it breaks and the water comes back',
      cue: BY_DAM, wait: 300,
      go: async () => { await h.sleep(5000); await h.travel([h.at, { x: -34, z: -11 }, { x: -28, z: -8 }], 3); h.put(h.at, DAM); },
      act: async () => { await h.travel([h.at, { x: -24, z: -9 }], 2); h.put(h.at, DAM); await h.sleep(3000); }, after: 1500, last: true,
    });
    await h.sleep(7000);
    yield h.shot('finish', 'bottom', '7 s later: the dam gone');
  },
};
