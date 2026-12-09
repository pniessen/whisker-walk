// The Treehouse village: "Nutmeg's Letters" (src/world/treehousemission.js, treehouselife.js, treehousewinglive.js).
import { arrive, fetchStory, words, rec, by } from './_f4.js';

export default {
  id: 'story-treehouse', place: 'treehouse', title: 'Nutmeg’s Letters',
  premise: 'Card: “Nutmeg, a red squirrel, is the postmistress of the treehouse village. Say hello to her by the post box at the roots.” (ui/storycardwords.js)',
  async *run(h) {
    yield* arrive(h, { place: 'treehouse' });
    const S = await h.mod('/src/world/treehousestory.js');
    const W = await h.mod('/src/world/treehousewingplan.js');
    await h.until(() => S.allLetters().length === 3, 'the later letters', 30000);
    const L = S.allLetters(), H = S.allHouses(), nutmeg = S.NUTMEG.start;
    const P = {
      meet: await words(h, 'treehouse.nutmeg.prompt'), take: await words(h, 'treehouse.letter.prompt'), give: await words(h, 'treehouse.letter.give'),
      ring: await words(h, 'treehouse.bell.prompt'), supper: await words(h, 'treehouse.supper.prompt'),
    };
    const house = ['the Bakery on the low deck', 'the Bookshop across the rope bridge', 'the Bell Tower at the top'];
    const step = () => rec(h, 'treehouse').step;
    yield* fetchStory(h, {
      key: 'treehouse',
      who: { x: nutmeg.x, z: nutmeg.z, title: 'say hello to Nutmeg', intent: '“Say hello to her by the post box at the roots.”', prompt: P.meet },
      trips: L.map((l, i) => ({
        item: l, itemY: l.minY > 0.5 ? l.minY + 0.5 : undefined, dest: H[i], destY: H[i].y,
        take: `take letter ${i + 1}`, takeIntent: '“Nutmeg has three letters to deliver” (the post box)', takePrompt: P.take,
        give: `deliver it to ${house[i]}`, giveIntent: `“Carry each one up the tree” (${house[i]})`, givePrompt: P.give,
      })),
      finals: [
        { title: 'ring the bell', kind: 'use', intent: '“All three letters are delivered! Climb to the Bell Tower and ring the bell.”', cue: W.RING_AT, go: () => h.stand(by(h, W.RING_AT, 1.2, W.RING_AT.y), W.RING_AT), act: () => h.press(P.ring), check: () => step() >= 5, after: 1800 },
        { title: 'begin the firefly supper', kind: 'use', intent: '“Begin the firefly supper and watch the lanterns light up.”', cue: W.TABLE, go: () => h.stand(by(h, W.TABLE, 2.0, W.TABLE.y), W.TABLE), act: () => h.press(P.supper), check: () => step() >= 6, after: 5000, last: true },
      ],
    });
    await h.sleep(8000);
    yield h.shot('show', 'bottom', 'about 15 s into the supper');
    await h.until(() => step() >= 7, 'the pay moment', 30000).catch(() => h.note('the story never paid'));
    await h.sleep(2500);
    yield h.shot('finish', 'bottom', 'the pay moment: the story is told');
  },
};
