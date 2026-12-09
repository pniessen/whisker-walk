// The Park: "The Blackbirds' Tree" (src/placestory/park/): six stages, one a calendar day; ?nestday=1 makes every walk a new
// day. The way through follows test/blackbirds.test.js.
import { OAK, LIES, FAMILY, BUSHES, FLEDGE } from '../../../../src/placestory/park/spots.js';
import { rec, xz, waitFor, walkAgain, holds } from './_f2.js';

const URL = '/?nestday=1';
const SIT = { x: OAK.x, z: OAK.z + 5 };
const FOOT = { x: OAK.x, z: OAK.z + 2 };
const step_ = (h) => rec(h, 'park').step;

export default {
  id: 'story-park', place: 'park', title: 'The Blackbirds’ Tree',
  premise: 'Card: “Two blackbirds are building in the oak. The wind keeps undoing it.” One stage a day.',
  async *run(h) {
    h.note('filmed with ?nestday=1: in the real game each of the six stages waits for the next calendar day');
    const live = async () => (await h.mod('/src/placestory/park/index.js')).running.now;
    await h.load({ place: 'park', url: URL });
    await h.explore();
    await h.sleep(1200);
    yield h.shot('glimpse-d1', 'top', 'the first seconds: the day’s glimpse');
    yield await h.arrive();

    // day 1: the pair
    yield* h.step({
      title: 'day 1: sit still near the pair', kind: 'wait', intent: 'Hint (third meow): “Sit very still near the oak, and watch the pair.”',
      cue: OAK, at: SIT, face: OAK, wait: 800,
      act: () => waitFor(h, () => step_(h) >= 1, 'the pair taking no notice', 15000),
      check: () => step_(h) >= 1,
    });

    // day 2: the nest
    yield* walkAgain(h, 'd2', { place: 'park', url: URL });
    for (const [i, id] of ['wool', 'moss', 'feather'].entries()) {
      const lie = LIES[id];
      yield* h.step({
        title: `day 2: pick up the ${id}`, kind: 'take', intent: 'Three soft things lie about the Park for the nest (pale glint over each)',
        cue: lie, go: async () => h.stand(h.shortOf(lie, h.at, 1.0), lie), act: () => h.press('pick up'), check: () => holds(h, id),
      });
      yield* h.step({
        title: `day 2: carry the ${id} to the oak, softly`, kind: 'carry', intent: '“Carry the soft things to the oak, slowly and softly.”',
        cue: OAK, at: FOOT, face: OAK, wait: 400, act: () => h.sleep(1200), after: 400,
        check: () => (i === 2 ? step_(h) >= 2 : (rec(h, 'park').flags & (1 << i)) !== 0),
      });
    }

    // day 3: the magpie
    yield* walkAgain(h, 'd3', { place: 'park', url: URL });
    let s = await live();
    const bird = () => s.scene.magpie.group;
    const hunting = () => bird().visible && s.scene.rest.get(s.scene.magpie) !== 'chatter';
    const WAIT_AT = { x: OAK.x - 7, z: OAK.z + 2 };
    const BELOW = { x: OAK.x - 5, z: OAK.z + 1 };
    const charge = async () => {
      const before = s.stage?.chased ?? 3;
      for (let tries = 0; tries < 4 && (s.stage?.chased ?? 3) === before; tries++) {
        await waitFor(h, () => !s.stage || hunting(), 'the magpie hopping', 45000);
        if (!s.stage) return;
        const m = bird().position;
        h.put({ x: m.x - 5, z: m.z + 1 }, xz(m));
        await h.key('KeyW', 1100);
        h.at = xz(h.cat.position);
        await h.sleep(300);
      }
    };
    yield* h.step({
      title: 'day 3: rush at the magpie', kind: 'chase', intent: 'It chatters on the lamp post, then hops toward the eggs. “When the magpie hops toward the nest, rush at it.”',
      cue: OAK, at: WAIT_AT, face: OAK, wait: 800,
      go: async () => { await h.stand(WAIT_AT, OAK, 800); await waitFor(h, () => hunting(), 'the magpie', 40000); h.put(WAIT_AT, xz(bird().position)); await h.sleep(500); },
      act: charge, after: 600, check: () => (s.stage?.chased ?? 3) >= 1,
    });
    yield* h.step({
      title: 'day 3: sit still so the hen goes back', kind: 'wait', intent: 'The hen waits above until the cat has sat still below the oak',
      cue: OAK, at: BELOW, face: OAK, wait: 500, act: () => h.sleep(5000),
    });
    yield* h.step({
      title: 'day 3: chase it twice more', kind: 'chase', intent: 'Three chases and the eggs are safe; the cock lands by her and sings',
      cue: OAK, at: WAIT_AT, face: OAK, wait: 500,
      act: async () => { for (let n = 0; n < 4 && step_(h) < 3; n++) { await charge(); await h.stand(BELOW, OAK, 4500); await h.sleep(1000); } await waitFor(h, () => step_(h) >= 3, 'day 3 done', 8000); },
      after: 500, check: () => step_(h) >= 3,
    });

    // day 4: the chicks
    yield* walkAgain(h, 'd4', { place: 'park', url: URL });
    s = await live();
    const onBranch = () => h.cat.position.y > 1.8 && h.dist(h.cat.position, OAK) < 2.6;
    yield* h.step({
      title: 'day 4: climb the branch and look in', kind: 'climb', intent: '“Climb to the branch to see in, while both parents are away.”',
      cue: OAK, at: { x: OAK.x, z: OAK.z + 1.7 }, face: OAK, wait: 900,
      act: async () => {
        for (let i = 0; i < 3 && !onBranch(); i++) { await h.jump(); await h.sleep(1200); }
        if (!onBranch()) { h.note('day 4: the jump button did not put her on the branch from this spot; she was placed on it'); h.put({ x: OAK.x, z: OAK.z + 0.6, y: 2.1 }, { x: OAK.x, z: OAK.z - 2 }); }
        await h.sleep(1800);
      },
      after: 200, check: () => step_(h) >= 3 && onBranch(),
    });
    await waitFor(h, () => step_(h) >= 4, 'the close view done', 40000);
    yield h.shot('d4-seen', 'extra', 'day 4: the close view ended, the day counted');
    h.at = xz(h.cat.position);

    // day 5: the fledglings
    yield* walkAgain(h, 'd5', { place: 'park', url: URL });
    s = await live();
    for (let n = 0; n < 2; n++) {
      const bush = BUSHES[FLEDGE[n].bush];
      const behind = (d) => { const f = s.stage.position; const dx = f.x - bush.x, dz = f.z - bush.z, L = Math.hypot(dx, dz) || 1; return { x: f.x + (dx / L) * d, z: f.z + (dz / L) * d }; };
      yield* h.step({
        title: `day 5: herd fledgling ${n + 1} to the bush`, kind: 'herd', intent: '“Walk softly up to the fledgling, from the open side.”',
        cue: FLEDGE[n].from,
        go: async () => { await waitFor(h, () => s.stage?.index === n, 'the fledgling', 10000); await h.stand(behind(4), bush, 1000); },
        act: async () => {
          const end = Date.now() + 60000;
          while (s.stage && s.stage.index === n && s.stageNo === 4 && Date.now() < end) { h.put(behind(2.5), bush); h.at = behind(2.5); await h.sleep(120); }
          await h.sleep(1200);
        },
        after: 200, check: () => (n === 1 ? step_(h) >= 5 : !s.stage || s.stage.index > 0),
      });
    }

    // day 6: the first flight
    yield* walkAgain(h, 'd6', { place: 'park', url: URL });
    const NEAR = { x: FAMILY[0].x - 2.5, z: FAMILY[0].z };
    yield* h.step({
      title: 'day 6: sit near the family', kind: 'wait', intent: '“Sit near the family and wait.” They fly, circle her, and drop a feather',
      cue: FAMILY[0], at: NEAR, face: FAMILY[0], wait: 700, act: () => h.sleep(7000), after: 200, last: true,
    });
    await h.sleep(3000);
    yield h.shot('d6-feather', 'bottom', 'the flight: the feather drops');
    await waitFor(h, () => step_(h) >= 6, 'the season done', 15000);
    await h.sleep(1500);
    yield h.shot('finish', 'bottom', 'the season done');
  },
};
