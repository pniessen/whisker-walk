// The Long Dry, the River chapter as her prologue (src/placestory/longdry/river.js).
import { loadClan, pos, saga, listen, by, waitFor, obj } from './_f3.js';

const HERON = { x: 39, z: -33.3 };
const PRINT = { x: 39.2, z: -34.5 };
const NEAR_BANK = { x: 28, z: -6.5 };
const FAR_BANK = { x: 28, z: -17.5 };

export default {
  id: 'story-longdry-river', place: 'river', title: 'The Long Dry: the River (prologue)',
  premise: 'Mentor: “Our reeds are cracking dry, and a heron is eating our last fish.”',
  async *run(h) {
    await loadClan(h, 'river');
    yield await h.arrive();
    const elder = () => pos(h, 'longdry:old1');
    yield h.shot('near', 'top', (await h.stand(h.shortOf(elder(), h.at, 12), elder()), '12 m short of the old cats'));
    yield* h.step({
      title: 'go to the old cats and see what is wrong', kind: 'meet', intent: 'Old cats wait by the stepping stones (E — see what is wrong)',
      cue: elder(), go: async () => h.stand(by(h, elder(), 1.7), elder()), act: () => h.press('see what is wrong'),
      check: () => saga(h).slot?.[0] === 2,
    });
    yield* h.step({
      title: 'listen to the mentor', kind: 'listen', intent: '“It is over the deep water. Run right at it!” “Follow the pale blue spots.”',
      face: HERON, act: () => listen(h, 2, 'listen'), after: 1500,
    });
    yield* h.step({
      title: 'cross the stepping stones toward the heron', kind: 'cross', intent: '“The stepping stones keep your paws dry.”',
      cue: NEAR_BANK, wait: 300,
      go: async () => { await h.sleep(2500); await h.travel([h.at, NEAR_BANK], 2.5); h.put(h.at, FAR_BANK); await h.sleep(1200); },
      act: () => h.travel([h.at, FAR_BANK, { x: 36, z: -24 }], 2.5), after: 1200,
    });
    yield* h.step({
      title: 'run right at the heron', kind: 'chase', intent: '“The heron is at the last fish. Run right at it!” It flaps off',
      cue: HERON, face: HERON,
      act: () => h.travel([h.at, h.shortOf(HERON, h.at, 2)], 3.6), after: 700,
      check: () => obj(h, 'longdry:print')?.visible || !obj(h, 'longdry:heron')?.visible || saga(h).step === 1,
    });
    await h.sleep(2500);
    yield* h.step({
      title: 'touch the print in the mud', kind: 'touch', intent: '“It left something in the mud by the water. Go and touch it.” (a flat tail print: the clue)',
      cue: PRINT, go: async () => h.stand(h.shortOf(PRINT, h.at, 1.7), PRINT),
      act: () => h.travel([h.at, PRINT], 1.2), check: () => saga(h).step === 1, last: true,
    });
    await h.sleep(5000);
    yield h.shot('finish', 'bottom', '5 s later: the chapter is told');
    await waitFor(h, () => true, 'nothing', 100);
  },
};
