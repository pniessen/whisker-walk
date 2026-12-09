// The Old House: "Drawings from Strange Corners" (src/placestory/house/), the way through of the bot in test/housestory.test.js.
import * as S from '../../../../src/placestory/house/spots.js';
import { rec } from './_f1.js';

const C = { x: S.CAT_AT.x, z: S.CAT_AT.z };
const BY_CAT = { x: S.CAT_AT.x - 1.1, z: S.CAT_AT.z + 0.4 };
const WHERE = { chair: 'the library: an armchair', table: 'the kitchen: under the table', high: 'up on the library bookcase', barrels: 'the cellar barrels', mirror: 'the attic mirror' };
const ahead = (s, face, d = 3) => ({ x: s.x + face[0] * d, z: s.z + face[1] * d });

export default {
  id: 'story-house', place: 'house', title: 'Drawings from Strange Corners',
  premise: 'Card: “The old house cat has found a drawing of this house. Walk up to her in the hall.” (placestory/cards.js)',
  async *run(h) {
    const R = () => rec(h, 'house');
    // put her on a floor of the house (its ground is level-aware: y is the floor's own, never perchY)
    async function go(at, face, wait = 2000) {
      const set = () => {
        h.put({ x: at.x, z: at.z }, face);
        h.cat.position.y = at.y ?? 0;
      };
      set();
      h.S().areaLife?.settle?.(h.cat.position, h.S().story?.host.walk.camera);
      await h.sleep(Math.min(wait, 2500));
      set();
      await h.sleep(500);
      h.at = { x: h.cat.position.x, z: h.cat.position.z };
    }
    const nearCat = () => ({ x: BY_CAT.x, z: BY_CAT.z });
    const takeDrawing = async () => { await go(nearCat(), C); await h.press('look'); await h.sleep(900); };

    await h.load({ place: 'house' });
    await h.explore();
    yield await h.arrive();
    h.closeCards();
    h.keepCards = true; // the drawing itself is a card with an OK: it must stay up to be seen
    yield h.shot('near', 'top', (h.put(h.at, C), 'turned toward the old cat from where she starts'));
    await h.sleep(900);
    yield h.shot('near-2', 'top', 'facing the old cat');

    yield* h.step({
      title: 'walk up to Old Thimble and look at her drawing', kind: 'meet', intent: '“The old house cat has found a drawing of this house. Walk up to her in the hall.”',
      cue: C, at: nearCat(), face: C, act: () => h.press('look'), after: 1200, check: () => R().slot[0] === 1,
    });
    for (let i = 0; i < S.CORNERS.length; i++) {
      const c = S.CORNERS[i];
      if (i === 1) {
        yield* h.step({
          title: 'go back to her for the next drawing', kind: 'return', intent: 'One drawing at a time, from the old cat in the hall',
          cue: C, go: () => go(nearCat(), C), act: () => h.press('look'), after: 1200, check: () => R().slot[0] === 2,
        });
      } else if (i > 1) await takeDrawing();
      await h.sleep(500);
      yield h.shot(`drawing-${c.id}`, 'mid', `the drawing in hand: ${WHERE[c.id]}`);
      await h.press('put');
      const spot = c.spot;
      yield* h.step({
        title: `find the corner (${WHERE[c.id]}), face the same way and meow`, kind: 'find+meow', intent: '“Find where the artist sat, face the same way and meow.”',
        cue: spot, go: () => go(spot, ahead(spot, spot.face)), act: async () => { h.note(`meow for ${c.id}: cat ${h.cat.position.x.toFixed(1)},${h.cat.position.y.toFixed(2)},${h.cat.position.z.toFixed(1)} want y ${spot.y}; in hand ${R().slot[0]}`); await h.meow(); }, after: 1000, check: () => !!(R().flags & S.BIT.corner(i)),
      });
    }
    yield* h.step({
      title: 'back to her for the torn drawing', kind: 'return', intent: 'The last, torn drawing: two little doors',
      cue: C, go: () => go(nearCat(), C), act: () => h.press('look'), after: 1200, check: () => R().slot[0] === S.TORN,
    });
    await h.press('put');
    const K = S.DOORS.kitchen, A = S.DOORS.attic;
    const atDoor = (d) => ({ ...d.step, y: d.y });
    const into = (d) => ({ x: d.wall.x - d.out[0], z: d.wall.z - d.out[1] });
    yield* h.step({
      title: 'try the little door in the kitchen', kind: 'try', intent: 'It is latched from the other side (it rattles; she says it is stuck)',
      cue: K.wall, go: () => go(atDoor(K), into(K)), act: () => h.press('door'), after: 300,
    });
    yield* h.step({
      title: 'meow at the little door in the attic', kind: 'meow', intent: 'A meow comes back from below: this door leads to the kitchen',
      cue: A.wall, go: () => go(atDoor(A), into(A)), act: () => h.meow(), after: 2000,
    });
    yield* h.step({
      title: 'lift the latch', kind: 'open', intent: 'The little doors in the kitchen and the attic are open now',
      act: () => h.press('latch'), after: 1200, check: () => !!(R().flags & S.BIT.passage),
    });
    yield* h.step({
      title: 'walk through the little door', kind: 'go', intent: 'A short cut between attic and kitchen',
      go: () => go({ x: A.step.x + A.out[0] * 1.1, z: A.step.z + A.out[1] * 1.1, y: A.y }, A.wall, 1200),
      act: async () => {
        // she really walks into it: the up key held, facing the door
        const w = h.win();
        const send = (type) => w.document.body.dispatchEvent(new w.KeyboardEvent(type, { code: 'KeyW', key: 'w', bubbles: true }));
        send('keydown');
        const end = Date.now() + 6000;
        while (h.cat.position.y > 1 && Date.now() < end) await h.sleep(40);
        send('keyup');
        h.note(`after walking in: cat ${h.cat.position.x.toFixed(1)},${h.cat.position.y.toFixed(1)},${h.cat.position.z.toFixed(1)}; job running ${!!h.S().job?.active}`);
        await h.sleep(600);
        h.at = { x: h.cat.position.x, z: h.cat.position.z };
      },
      after: 800, check: () => h.cat.position.y < 1, last: true,
    });
    await h.sleep(3000);
    yield h.shot('finish', 'bottom', 'the end');
  },
};
