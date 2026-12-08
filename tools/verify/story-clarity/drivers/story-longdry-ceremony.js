// The Long Dry, the ceremony at her clan's camp (src/placestory/longdry/ceremony.js; test/longdryceremony.test.js).
import { loadClan, saga, waitFor, obj } from './_f3.js';
import { STAND } from '../../../../src/placestory/longdry/campring.js';
import { CAMP_WAYS } from '../../../../src/placestory/longdry/ceremony.js';

const stand = { x: STAND.woods.x, z: STAND.woods.z };

export default {
  id: 'story-longdry-ceremony', place: 'woods', title: 'The Long Dry: the ceremony',
  premise: 'Card: “Your clan is waiting for you at camp.” “Go up, cross the stepping stones to the left, and find the tall rock.”',
  async *run(h) {
    await loadClan(h, 'woods', { mine: 'woods', record: { step: 3, flags: 1023, slot: [1, 0, 0, 0, 0, 0, 0, 0] } });
    yield await h.arrive();
    const way = CAMP_WAYS.woods.map((p) => ({ x: p.x, z: p.z }));
    yield* h.step({
      title: 'find the way to the camp', kind: 'go', intent: 'The clan sits round the tall rock; pale spots lead there after 12 s',
      cue: way[0], wait: 300,
      go: async () => {
        await h.travel([h.at, ...way.slice(0, 3)], 4); h.put(h.at, way[3]); await h.sleep(900);
        await h.travel([h.at, ...way.slice(3, 6)], 4); h.put(h.at, stand); await h.sleep(900);
      },
      act: () => h.travel([h.at, way.at(-1), stand], 2.5), after: 3500,
    });
    const rock = () => { const p = obj(h, 'longdry:onrock').position; return { x: p.x, z: p.z }; };
    yield* h.step({ title: 'step up before the leader', kind: 'press', intent: 'The leader begins (E — step forward)', face: rock(), act: () => h.press(), after: 2000 });
    yield* h.step({
      title: 'hear her new name', kind: 'press', intent: 'She is named Riverbringer, made a warrior and given the beaver stick',
      face: rock(), wait: 2500, act: () => h.press(), after: 1200, check: () => saga(h).done === 1, last: true,
    });
    await h.sleep(6000);
    yield h.shot('finish', 'bottom', '6 s later');
    await waitFor(h, () => true, 'nothing', 100);
  },
};
