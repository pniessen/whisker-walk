// The Jungle Lodge: "The Rain Supper" (src/world/junglemission.js, junglelife.js, junglewinglive.js).
import { arrive, fetchStory, words, rec, by } from './_f4.js';

export default {
  id: 'story-jungle', place: 'jungle', title: 'The Rain Supper',
  premise: 'Card: “Mossy, an old tortoise, keeps the jungle lodge. Say hello to her on the veranda.” (ui/storycardwords.js)',
  async *run(h) {
    yield* arrive(h, { place: 'jungle' });
    const S = await h.mod('/src/world/junglestory.js');
    await h.until(() => S.allFruits().length === 3, 'the later fruits', 30000);
    const F = S.allFruits(), T = S.TABLE, deck = T.y, mossy = S.MOSSY.start;
    const P = {
      meet: await words(h, 'jungle.mossy.prompt'), take: await words(h, 'jungle.fruit.prompt'), give: await words(h, 'jungle.fruit.give'),
      set: await words(h, 'jungle.table.set.prompt'), supper: await words(h, 'jungle.supper.prompt'),
    };
    const names = ['mango', 'banana bunch', 'cacao pod'];
    const where = ['“The mango grows in the grove”', '“the bananas are across the log bridge”', '“the cacao pod is on a low branch”'];
    const step = () => rec(h, 'jungle').step;
    // under the veranda roof she is pictured as she comes up the front steps (from the south): from other sides the camera sits in the roof
    const atMossy = { x: mossy.x, z: mossy.z + 2.0, y: deck }, atTable = { x: T.x + 0.6, z: T.z + 1.8, y: deck };
    yield* fetchStory(h, {
      key: 'jungle',
      who: { x: mossy.x, z: mossy.z, y: deck, stand: atMossy, title: 'say hello to Mossy', intent: '“Say hello to her on the veranda.”', prompt: P.meet },
      trips: F.map((f, i) => ({
        item: f, itemY: f.minY ? f.minY + 0.4 : undefined, dest: T, destY: deck, destStand: atTable,
        take: `find the ${names[i]}`, takeIntent: `Mossy needs three fruits. ${where[i]}`, takePrompt: P.take,
        give: `put the ${names[i]} on the kitchen table`, giveIntent: '“Carry each one to the kitchen table on the veranda”', givePrompt: P.give,
      })),
      finals: [
        { title: 'set the table', kind: 'use', intent: '“All three fruits are on the table! Go to the kitchen table and set it for supper.”', cue: T, go: () => h.stand(atTable, T), act: () => h.press(P.set), check: () => step() >= 5, after: 1800 },
        { title: 'begin the Rain Supper', kind: 'use', intent: '“Begin the Rain Supper at the table and enjoy the show!”', cue: T, go: () => h.stand(atTable, T), act: () => h.press(P.supper), check: () => step() >= 6, after: 5000, last: true },
      ],
    });
    await h.sleep(8000);
    yield h.shot('show', 'bottom', 'about 15 s into the supper show');
    await h.until(() => step() >= 7, 'the pay moment', 30000).catch(() => h.note('the story never paid'));
    await h.sleep(2500);
    yield h.shot('finish', 'bottom', 'the pay moment: the story is told');
    // a check on the veranda views above: the same spot reached by really walking in from the lawn
    await h.stand({ x: mossy.x, z: 23 }, mossy);
    await h.key('KeyW', 1500);
    await h.sleep(1200);
    yield h.shot('walked-in', 'bottom', 'walked (not placed) from the lawn toward Mossy');
  },
};
