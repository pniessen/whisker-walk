// The Long Dry, the Pines chapter as her prologue (src/placestory/longdry/pines.js, pinesground.js; test/longdrypines.test.js).
import { loadClan, pos, saga, listen, waitFor, obj } from './_f3.js';
import { LOGS, DRY_END, GATE, INLET } from '../../../../src/placestory/longdry/pinesground.js';

export default {
  id: 'story-longdry-pines', place: 'pines', title: 'The Long Dry: the Pines (prologue)',
  premise: 'Mentor: “The swamp is rising. It has flooded our kits’ nests!”',
  async *run(h) {
    await loadClan(h, 'pines');
    yield await h.arrive();
    const mother = () => pos(h, 'longdry:mother');
    const held = () => h.S().carry?.mouth.held?.id ?? '';
    const logs = LOGS.map((p) => ({ x: p.x, z: p.z }));
    const toRock = async () => { await h.travel([h.at, DRY_END, ...[...logs].reverse()], 2); };
    const toDry = async () => { await h.travel([h.at, ...logs, DRY_END], 1.6); };
    yield h.shot('near', 'top', (await h.stand({ x: GATE.x, z: GATE.z + 6 }, GATE), 'outside the camp gap'));
    yield* h.step({
      title: 'go to the mother and see what is wrong', kind: 'meet', intent: 'A gold arrow over the mother cat (E — see what is wrong)',
      cue: mother(), go: async () => h.stand({ x: mother().x, z: mother().z - 1.5 }, mother()), act: () => h.press('see what is wrong'),
      check: () => saga(h).slot?.[0] === 4,
    });
    yield* h.step({
      title: 'listen to the mentor', kind: 'listen', intent: '“Carry each kit along the logs to dry ground. Don’t step off!”',
      face: mother(), act: () => listen(h, 2, 'listen'), after: 1500,
    });
    yield* h.step({
      title: 'walk the logs to the rock and pick up a kit', kind: 'take', intent: '“Walk along the logs to the rock, and pick up a kit.”',
      cue: DRY_END, go: async () => { await toRock(); h.put(h.at, mother(), true); h.put(h.at, { x: -38.3, z: 40.75 }); await h.sleep(900); },
      act: () => h.press('pick up'), check: () => held().includes('kit'),
    });
    yield* h.step({
      title: 'carry the kit along the logs to its mother', kind: 'carry', intent: '“Carry each kit along the logs to its mother.” then “One kit is safe! Two to go.”',
      cue: logs[0], wait: 300,
      go: async () => { await h.travel([h.at, ...logs.slice(0, -1)], 1.4); h.put(h.at, DRY_END); await h.sleep(700); },
      act: async () => { await h.travel([h.at, logs.at(-1), DRY_END, { x: DRY_END.x + 0.6, z: DRY_END.z - 1 }], 1.4); },
      check: () => !held().includes('kit'),
    });
    yield* h.step({
      title: 'fetch the other two kits', kind: 'carry', intent: '“Two kits are safe! One to go.” … “All safe! But where is this water coming from? Follow the pale spots.”',
      cue: DRY_END, wait: 300,
      go: async () => {
        await toRock(); await h.sleep(600); await h.press('pick up'); await h.sleep(700); await toDry(); await h.sleep(1500);
        await toRock(); await h.sleep(600); await h.press('pick up'); await h.sleep(700);
        await h.travel([h.at, ...logs.slice(0, -1)], 1.4); h.put(h.at, DRY_END);
      },
      act: () => h.travel([h.at, logs.at(-1), DRY_END, { x: DRY_END.x + 0.6, z: DRY_END.z - 1 }], 1.4), after: 2500,
    });
    yield* h.step({
      title: 'follow the pale spots to where the water runs in', kind: 'follow', intent: '“Water is pouring in here! So this is where the missing water is going.” (the clue)',
      cue: GATE, wait: 300,
      go: async () => { await h.sleep(2500); await h.travel([h.at, GATE, h.shortOf(INLET.at, GATE, 5)], 3); h.put(h.at, INLET.at); },
      act: () => h.travel([h.at, INLET.at], 2.5), check: () => saga(h).step === 1, last: true,
    });
    await h.sleep(5000);
    yield h.shot('finish', 'bottom', '5 s later: the chapter is told');
    await waitFor(h, () => !!obj(h, 'longdry:mother'), 'nothing', 100);
  },
};
