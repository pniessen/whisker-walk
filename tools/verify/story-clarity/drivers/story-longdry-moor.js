// The Long Dry, the Moor chapter as her prologue (src/placestory/longdry/moor.js; test/longdrymoor.test.js).
import { loadClan, pos, saga, listen, by, waitFor, obj } from './_f3.js';

const WAY = [[45.2, 36], [46, 22], [34, -8], [14, -8], [4, -8], [-30, -12], [-36, -9]].map(([x, z]) => ({ x, z }));
const BORDER = { x: -42, z: -11 };
const BANK = { x: -22, z: -4.8 };
const RINGS = { x: -22, z: -3.1 };

export default {
  id: 'story-longdry-moor', place: 'moor', title: 'The Long Dry: the Moor (prologue)',
  premise: 'Mentor: “Our water is failing… Help me stop a fight. Race! Up the sandy path, then west to the dark pines.”',
  async *run(h) {
    await loadClan(h, 'moor');
    yield await h.arrive();
    const runner = () => pos(h, 'longdry:runner');
    yield* h.step({
      title: 'go to the runner and see what is wrong', kind: 'meet', intent: 'A cat waits just up the sandy path (E — see what is wrong)',
      cue: runner(), go: async () => h.stand(by(h, runner(), 1.7), runner()), act: () => h.press('see what is wrong'),
      check: () => saga(h).slot?.[0] === 3,
    });
    yield* h.step({
      title: 'listen, and the race begins', kind: 'listen', intent: '“Race! Up the sandy path, then west to the dark pines.” The runner sets off',
      face: runner(), act: () => listen(h, 2, 'listen'), after: 1800,
    });
    yield* h.step({
      title: 'race after the runner to the border', kind: 'follow', intent: 'The runner leads and waits for her; two lines of cats face each other',
      cue: WAY[1], wait: 300,
      go: async () => {
        await h.travel([h.at, ...WAY.slice(1, 3)], 4);
        h.put(h.at, WAY[3]); await h.sleep(700);
        await h.travel([h.at, ...WAY.slice(3, 6)], 4);
        h.put(h.at, BORDER);
      },
      act: () => h.travel([h.at, { x: -37, z: -10 }], 3), after: 2500,
    });
    const leader = (side) => { const m = obj(h, `longdry:mark-${side}`).position; return { x: m.x, z: m.z }; };
    yield* h.step({
      title: 'meow to the first leader', kind: 'meow', intent: '“Meow to the leader of each side, to calm them down.” (gold arrow over each)',
      cue: leader('gale'), go: async () => h.stand(h.shortOf(leader('gale'), h.at, 1.5), leader('gale')),
      act: () => h.meow(), after: 1200, check: () => !obj(h, 'longdry:mark-gale').visible,
    });
    yield* h.step({
      title: 'meow to the other leader', kind: 'meow', intent: '“One side is calm. Now meow to the other side.” then “SLAP… SLAP!” along the river',
      cue: leader('dusk'), go: async () => h.stand(h.shortOf(leader('dusk'), h.at, 1.5), leader('dusk')),
      act: () => h.meow(), after: 3500, check: () => !obj(h, 'longdry:mark-dusk').visible,
    });
    yield* h.step({
      title: 'find what slapped the water', kind: 'find', intent: '“Big rings on the water, by a wall of sticks. Who slapped it?” (the clue)',
      cue: BANK, wait: 400,
      go: async () => { await h.sleep(2000); await h.travel([h.at, { x: -34, z: -11 }, { x: -29, z: -7 }], 3); h.put(h.at, RINGS); },
      act: () => h.travel([h.at, BANK], 2), check: () => saga(h).step === 1, last: true,
    });
    await h.sleep(5000);
    yield h.shot('finish', 'bottom', '5 s later: the chapter is told');
    await waitFor(h, () => true, 'nothing', 100);
  },
};
