// The Seaside: "The Driftwood Raft", slice 1 (src/placestory/seaside/, only with ?raft=1). The way through follows
// test/raftstory.test.js.
import { RAFT, DIGS, PLANKS, SLOTS, SANDBAR } from '../../../../src/placestory/seaside/layout.js';
import { rec, xz, holds } from './_f2.js';

export default {
  id: 'story-seaside', place: 'seaside', title: 'The Driftwood Raft (slice 1)',
  premise: 'An old raft lies half buried on the south beach; a glint and a circling gull show a sandbar past the pier. (?raft=1 only: not yet on for players)',
  async *run(h) {
    const r = () => rec(h, 'seaside');
    await h.load({ place: 'seaside', url: '/?raft=1' });
    h.note('filmed with ?raft=1: the story is switched off for players');
    await h.explore();
    yield await h.arrive();
    h.put(h.at, RAFT);
    await h.sleep(900);
    yield h.shot('toward-raft', 'top', 'turned toward the raft from where she arrives');
    h.put(h.at, SANDBAR);
    await h.sleep(900);
    yield h.shot('toward-sandbar', 'top', 'turned toward the sandbar (the far glint and gull)');

    const dig = (i, title) => h.step({
      title, kind: 'dig', intent: 'A sparkle over each of three heaps of sand on the old frame: dig it away',
      cue: DIGS[i], go: () => h.stand(h.shortOf(DIGS[i], h.at, 0.7), DIGS[i], 1200), act: () => h.press('dig'), after: 600,
      check: () => (i === 2 ? r().step >= 1 : true),
    });
    yield* dig(0, 'dig the first heap');
    yield* dig(1, 'dig the second heap');
    yield* dig(2, 'dig the third heap: the raft is free');
    await h.sleep(3500);
    yield h.shot('after-glimpse', 'extra', 'after the look out to the sandbar');
    for (let i = 0; i < 3; i++) {
      yield* h.step({
        title: `take driftwood plank ${i + 1}`, kind: 'take', intent: 'Three planks along the tide line, each with a sparkle',
        cue: PLANKS[i], go: () => h.stand(h.shortOf(PLANKS[i], h.at, 0.8), PLANKS[i], 1200), act: () => h.press('plank'), check: () => holds(h, `plank${i}`),
      });
      yield* h.step({
        title: `lay plank ${i + 1} on its glowing mark`, kind: 'place', intent: 'A glowing mark on the frame shows where it goes',
        cue: RAFT, go: () => h.stand({ x: SLOTS[i].x, z: SLOTS[i].z + 1.1 }, SLOTS[i], 1500), act: () => h.press('lay the plank'),
        check: () => !holds(h, `plank${i}`), last: i === 2,
      });
    }
    await h.sleep(3000);
    h.put(xz(h.cat.position), SANDBAR);
    await h.sleep(900);
    yield h.shot('finish', 'bottom', 'the planks on: looking out to the sandbar (slice 1 ends here)');
  },
};
