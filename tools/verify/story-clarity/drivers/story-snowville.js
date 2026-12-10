// Snowville: "Lantern Night" (src/world/snowvillemission.js, snowvillelife.js, snowvillewinglive.js).
import { arrive, fetchStory, words, rec, by } from './_f4.js';

export default {
  id: 'story-snowville', place: 'snowville', title: 'Lantern Night',
  premise: 'Card: “A little snow hare named Tilly wants the village lanterns lit before Lantern Night. Say hello to her.” (ui/storycardwords.js)',
  async *run(h) {
    yield* arrive(h, { place: 'snowville' });
    const S = await h.mod('/src/world/snowvillestory.js');
    const W = await h.mod('/src/world/snowvillewingplan.js');
    const P0 = await h.mod('/src/world/snowvilleplan.js');
    await h.until(() => S.allCandles().length === 3, 'the later candles', 30000);
    const C = S.allCandles(), L = S.allLanterns(), tilly = S.TILLY.start, fir = P0.SQUARE_FIR;
    const P = {
      meet: await words(h, 'snowville.tilly.prompt'), take: await words(h, 'snowville.candle.prompt'), give: await words(h, 'snowville.candle.give'),
      show: await words(h, 'snowville.show.prompt'),
    };
    const where = ['the glint near the court', 'the pond’s stump', 'the sled hill’s summit rock'];
    const lamp = ['the Square lantern by the big fir', 'the Pond lantern', 'the Hill lantern'];
    const step = () => rec(h, 'snowville').step;
    yield* fetchStory(h, {
      key: 'snowville',
      who: { x: tilly.x, z: tilly.z, title: 'say hello to Tilly', intent: '“Say hello to her.”', prompt: P.meet },
      trips: C.map((c, i) => ({
        item: c, dest: L[i],
        take: `find candle ${i + 1}`, takeIntent: `“Find a glint of candle” (${where[i]})`, takePrompt: P.take,
        give: `light ${lamp[i]}`, giveIntent: '“carry it to a lantern and light it”', givePrompt: P.give,
      })),
      finals: [
        { title: 'warm up by the hearth', kind: 'go', intent: '“All three lanterns are lit! Now warm up by the village hearth.”', cue: W.HEARTH, go: () => h.stand(by(h, W.HEARTH, 6), W.HEARTH, 100), act: () => h.stand(by(h, W.HEARTH, 1.4), W.HEARTH, 2500), check: () => step() >= 5, after: 600 },
        { title: 'begin Lantern Night at the fir', kind: 'use', intent: '“Begin Lantern Night at the decorated fir in the square, and watch the village glow!”', cue: fir, go: () => h.stand(by(h, fir, 3.4), fir), act: () => h.press(P.show), check: () => step() >= 6, after: 5000, last: true },
      ],
    });
    await h.sleep(8000);
    yield h.shot('show', 'bottom', 'about 15 s into Lantern Night');
    await h.until(() => step() >= 7, 'the pay moment', 30000).catch(() => h.note('the story never paid'));
    await h.sleep(2500);
    yield h.shot('finish', 'bottom', 'the pay moment: the story is told');
  },
};
