// The Crystal Cave: "Lumi's Glow" (src/crystalmission.js, world/crystallife.js, crystalwing.js). The Echo Deep (the second story) is not filmed here.
import { arrive, fetchStory, words, rec, by } from './_f4.js';

export default {
  id: 'story-crystal', place: 'crystal', title: 'Lumi’s Glow',
  premise: 'Card: “A baby glow-worm named Lumi has lost her glow. Say hello to her near the entrance.” (ui/storycardwords.js)',
  async *run(h) {
    yield* arrive(h, { place: 'crystal' });
    const S = await h.mod('/src/world/crystalstory.js');
    const lumi = S.LUMI.start;
    const P = {
      meet: await words(h, 'crystal.lumi.prompt'), take: await words(h, 'crystal.stone.prompt'), give: await words(h, 'crystal.stone.give'),
      heart: await words(h, 'crystal.heart.prompt'),
    };
    const hue = ['rose', 'sky blue', 'gold'];
    const where = ['“in the Rose hall”', '“across the Blue Pool”', '“in the Gold Gallery”'];
    const step = () => rec(h, 'crystal').step;
    yield* fetchStory(h, {
      key: 'crystal',
      who: { x: lumi.x, z: lumi.z, title: 'say hello to Lumi', intent: '“Say hello to her near the entrance.”', prompt: P.meet },
      trips: S.STONES.map((s, i) => ({
        item: s, dest: S.CRYSTALS[i],
        take: `find the ${hue[i]} spark stone`, takeIntent: `“Lumi needs three spark stones” ${where[i]}`, takePrompt: P.take,
        give: `carry it to the ${hue[i]} great crystal`, giveIntent: '“Carry each one to its great crystal”', givePrompt: P.give,
        destStand: undefined,
      })),
      finals: [
        { title: 'wake the Heart Crystal', kind: 'use', intent: '“All three crystals are lit and the passages glow! Last, wake the Heart Crystal, far to the east.”', cue: S.HEART, go: () => h.stand(by(h, S.HEART, 3.5), S.HEART), act: () => h.press(P.heart), check: () => step() >= 6, after: 5000, last: true },
      ],
    });
    await h.sleep(8000);
    yield h.shot('show', 'bottom', 'about 15 s into the light show');
    await h.until(() => step() >= 7, 'the pay moment', 30000).catch(() => h.note('the story never paid'));
    await h.sleep(2500);
    yield h.shot('finish', 'bottom', 'the pay moment: the story is told');
  },
};
