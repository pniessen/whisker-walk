// The Long Dry, the Woods chapter as her prologue (src/placestory/longdry/woods.js; test/longdrywoods.test.js).
import { loadClan, pos, saga, listen, by, waitFor, obj } from './_f3.js';

const SPRING = { x: -6.2, z: 77.6 };

export default {
  id: 'story-longdry-woods', place: 'woods', title: 'The Long Dry: the Woods (prologue)',
  premise: 'Card: “The water is failing. Find out why.” Mentor: “Our brook is shrinking away. Our elders are very thirsty.”',
  async *run(h) {
    await loadClan(h, 'woods');
    yield await h.arrive();
    const elder = () => pos(h, 'longdry:old1');
    yield h.shot('near', 'top', (await h.stand(h.shortOf(elder(), h.at, 12), elder()), '12 m short of the old cats'));
    yield* h.step({
      title: 'go to the old cats and see what is wrong', kind: 'meet', intent: 'The old cats call from the dry brook: go to them (E — see what is wrong)',
      cue: elder(), go: async () => h.stand(by(h, elder(), 1.7), elder()), act: () => h.press('see what is wrong'),
      check: () => saga(h).slot?.[0] === 1,
    });
    yield* h.step({
      title: 'listen to the mentor', kind: 'listen', intent: '“I smell damp moss behind you. Follow the pale spots, and bring our elders.”',
      face: elder(), act: () => listen(h, 2, 'listen'), after: 1500,
    });
    yield* h.step({
      title: 'follow the pale spots to the spring, elders behind', kind: 'lead', intent: '“Follow the pale spots to water. The old cats come behind you.”',
      cue: { x: 2, z: 10 }, wait: 300,
      go: async () => {
        await h.sleep(2500);
        await h.travel([h.at, { x: 2, z: 10 }, { x: 0, z: 30 }], 2.8);
        h.put(h.at, { x: 0, z: 44 }); await h.sleep(1500);
        await h.travel([h.at, { x: 0, z: 44 }, { x: -2, z: 52 }, { x: -4, z: 64 }, { x: -5, z: 73 }], 2.8);
        h.put(h.at, SPRING);
      },
      act: () => waitFor(h, () => obj(h, 'longdry:stick').visible, 'the stick floating in the spring', 25000),
      check: () => obj(h, 'longdry:stick').visible,
    });
    const stick = () => pos(h, 'longdry:stick');
    yield* h.step({
      title: 'touch what floats in the spring', kind: 'touch', intent: '“Something is floating in the spring. Go and touch it.” (a tooth-marked stick: the clue)',
      cue: stick(), go: async () => h.stand(h.shortOf(stick(), h.at, 1.6), stick()),
      act: async () => h.travel([h.at, stick()], 1.2), check: () => saga(h).step === 1, last: true,
    });
    await h.sleep(5000);
    yield h.shot('finish', 'bottom', '5 s later: the chapter is told');
    await h.sleep(9000);
    yield h.shot('ceremony-a', 'bottom', 'about 15 s later: the apprentice ceremony, if it runs');
    await h.sleep(5000);
    yield h.shot('ceremony-b', 'bottom', '5 s further');
  },
};
