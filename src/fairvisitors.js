// =============================================================================
// The Fairground's visitors, as numbers (design:
// docs/superpowers/specs/2026-11-18-fairground-design.md, "People").
//
// A handful of people strolling the midway and the plaza (the area's
// `visitorLoop`), now and then stepping off to one of the `visitorWatch` spots
// to watch a ride, then strolling on. No THREE, no DOM: src/fairshow.js draws
// them as the lifelike people (the people kit, src/people/), as in town.
//
// THE RULES (the design's anti-goals; test/fairgames.test.js holds each):
//   * A visitor is never where the cat is. It never steps to within KEEP of
//     her middle, nor nearer her once she is there (ruling R41): it stops for
//     a cat crossing its way, walks round a cat who is sitting in it, and
//     steps aside for a cat who runs at it. Saying hello it holds still, and
//     walking round her it never comes nearer, so she can come within KEEP
//     of it by her own doing; then her soft bump (drawn by src/fairshow.js)
//     stops her, as in town. It never pushes her (it has no collider), never
//     shoos her, and never follows her.
//   * It only ever stands on free ground: inside the bounds, clear of every
//     collider, out of the water, and out of everything a ride sweeps over.
//   * It is not an animal: it is not in src/critters.js, so nothing can stalk
//     it, pounce on it or spot it, and it pays nothing.
//   * A meow near one gets a hello: a wave, or a kneel on one knee (an older
//     person bows; `helloKind` 'crouch', src/fairshow.js poses it).
//
// PAIRS (docs/superpowers/specs/2026-11-20-lifelike-people-design.md,
// "Pairs"): a visitor whose `look` spot is a child spot (src/people/look.js
// spotKind, computed here by the same hash) is a grown-up with a child, still
// one visitor: the grown-up walks as any visitor does (the same way, the same
// seeded dice). The child keeps the rules above on its own: free ground by
// its own radius, never in a ride, and KEEP as a child can: it never steps
// towards her within KEEP (nor within arm's length), and steps away at the
// grown-ups' pace. A cat who runs at it faster can reach it; then the child's
// soft bump (its body circle from the people kit, drawn by src/fairshow.js,
// Task 14) stops her, as in town. Side
// by side the pair is PAIR.R wide round its middle, so the child walks beside
// only where that is clear and the way PAIR.CLEAR wide (of two clear sides,
// the one further from a cat near), a step behind where it is not. It moves
// smoothly: never further in a step than the grown-up did and the grown-ups'
// own SIDE_SPEED, never a hop, and never a step towards a cat within arm's
// length. Where it stands comes from the grown-up's spot and the ground,
// never a roll.
//
// PER DEVICE and seeded, like the Farm's animals: nothing here is sent to a
// co-walker, and the same seed gives the same strollers.
// =============================================================================
import { mulberry32, seedFromCode } from './rng.js';
import { clearance, inRect, segClear } from './farmsim.js';
import { VISITOR, PAIR, isChildSpot, visitorCount, TAU, turn, closedLine } from './fairvisitorbase.js';
import { createVisitorWay } from './fairvisitorway.js';
import { createVisitorChild } from './fairvisitorchild.js';

// (VISITOR, PAIR, isChildSpot and visitorCount live in fairvisitorbase.js; this file is the one the rest of the game imports)
export { VISITOR, PAIR, isChildSpot, visitorCount };

// createFairVisitors(area, opts) → the visitors of one walk.
//   opts.count    how many (visitorCount(tier.strays))
//   opts.seed     their own dice
//   opts.swept    (x, z) => true where a ride sweeps (src/fairsim.js `swept`)
// A visitor saying hello (the lifelike people; ruling R41) holds still, it
// and its child, for the hello and HELLO_RISE after it (the kneel's way up);
// it turns to face her while the hello lasts, and takes no step aside: her
// soft bump (drawn by the show, src/fairshow.js) keeps her off it, as in
// town. If she is still within KEEP of it when the hold ends, it walks round
// her calmly (SIDE_SPEED at most, never the step aside's jump, never nearer
// her) and back onto its way; her bump stops her if she follows. And every
// step it takes is a calm one (stepCareful): never a jump to catch up with
// its way.
// step(dt, cat): cat { x, z, y, speed }.
// meow(pos) → how many said hello.
export function createFairVisitors(/** @type {import('./types/fairvisitors').FairVisitorArea} */ area, { count = VISITOR.MAX, seed = 'fair-visitors', swept = () => false } = /** @type {any} */ ({})) {
  const rng = mulberry32(seedFromCode(String(seed)));
  const A = area.anchors;
  const colliders = area.colliders ?? [];
  const bounds = area.bounds;
  const waters = area.waters ?? [];
  const loop = closedLine(A.visitorLoop);
  const wet = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => waters.some((w) => w.kind === 'circle' && Math.hypot(x - w.x, z - w.z) < w.r + m);
  // Whether someone of radius r may stand at (x, z).
  const freeFor = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => inRect(bounds, x, z, 0.5) && clearance(colliders, x, z) >= r + VISITOR.MARGIN && !wet(x, z, r + 0.2) && !swept(x, z);
  // Whether a visitor may stand at (x, z).
  const free = (/** @type {number} */ x, /** @type {number} */ z) => freeFor(x, z, VISITOR.R);
  /** @type {import('./types/fairvisitors').FairVisitorEvent[]} */ const events = [];
  const P = { x: 0, z: 0, hx: 0, hz: 1 };
  const Q = { x: 0, z: 0, hx: 0, hz: 1 };

  // What each watch spot looks at: the nearest of the things worth watching.
  const sights = [A.merryGoRound, A.wheel, A.teacups, A.helterSkelter, A.coasterPlatform, A.duckPool, A.bandstand].filter((g) => !!g);
  // Each watch spot's way off the loop: the nearest place on the loop from
  // which a straight walk to the spot is clear all the way.
  const spots = (A.visitorWatch ?? []).map((spot, id) => {
    /** @type {{ s: number; d: number; x: number; z: number; } | null} */ let best = null;
    for (let s = 0; s < loop.length; s += 0.5) {
      loop.at(s, P);
      const d = Math.hypot(P.x - spot.x, P.z - spot.z);
      if (best && d >= best.d) continue;
      if (!segClear(colliders, P.x, P.z, spot.x, spot.z, VISITOR.R + VISITOR.MARGIN)) continue;
      let ok = true;
      for (let k = 0; k <= 1 && ok; k += 0.05) ok = free(P.x + (spot.x - P.x) * k, P.z + (spot.z - P.z) * k);
      if (ok) best = { s, d, x: P.x, z: P.z };
    }
    let look = sights[0];
    for (const g of sights) if (Math.hypot(g.x - spot.x, g.z - spot.z) < Math.hypot(look.x - spot.x, look.z - spot.z)) look = g;
    return { id, x: spot.x, z: spot.z, exit: best, look, taken: false };
  }).filter((s) => s.exit && free(s.x, s.z));

  const n = Math.max(0, Math.min(VISITOR.MAX, Math.floor(count)));
  const list = Array.from({ length: n }, (_, i) => {
    const s = ((i + 0.15 + rng() * 0.5) / n) * loop.length;
    loop.at(s, P);
    const look = { x: 100 + i * 7.3, z: 200 + i * 3.1 }; // the spot the person is dressed from (src/people/look.js)
    const pair = isChildSpot(look.x, look.z);
    return {
      id: `fair-visitor-${i + 1}`,
      index: i,
      look,
      pair,              // a grown-up with a child (the child is drawn beside it)
      // the child's spot and facing (null for one alone), moved in place each step
      childX: pair ? P.x : null, childZ: pair ? P.z : null, childYaw: pair ? Math.atan2(P.hx, P.hz) : null,
      childSide: pair ? (i % 2 ? -1 : 1) : null, // 1: on the grown-up's right
      childAt: pair ? 'beside' : null,           // 'beside' | 'behind' | 'back' (further back along the grown-up's back line)
      pace: VISITOR.WALK * (0.85 + rng() * 0.3),
      // 'stroll' on the loop | 'out' to a watch spot | 'watch' there | 'back' to the loop
      mode: 'stroll',
      s,                 // metres along the loop
      u: 0,              // 0..1 along the way to its watch spot
      spot: null,
      until: 0,          // seconds left watching
      next: VISITOR.STROLL_MIN + rng() * (VISITOR.STROLL_MAX - VISITOR.STROLL_MIN), // metres until it next goes to watch
      side: 0,           // metres it stands to one side of its way (signed)
      x: P.x, z: P.z, yaw: Math.atan2(P.hx, P.hz),
      moving: false, waiting: false, walked: 0,
      hello: 0, helloKind: i % 2 ? 'crouch' : 'wave',
      holdT: 0, led: false, // seconds it still holds still for its hello; led: a story is walking it
      away: false,       // walking round her (stepRound)
      roundWay: 0,       // which way round her (0: not yet chosen)
    };
  });

  const { wayOf, advance, wayAhead, anchor, stepCareful, stepRound } = createVisitorWay({ loop, list, spots: /** @type {import('./types/fairvisitor.js').VisitorSpot[]} */ (spots), free, rng, P, Q });
  const { C, childSpot, stepChild } = createVisitorChild({ colliders, freeFor, wet, swept });

  // A free spot at least KEEP from the cat, as near (x, z) as can be: the
  // step aside. Straight away from her first, then round either way.
  function aside(/** @type {(typeof list)[number]} */ v, /** @type {import('./types/fairvisitors').FairVisitorCat} */ cat) {
    let ax = v.x - cat.x;
    let az = v.z - cat.z;
    let d = Math.hypot(ax, az);
    if (d < 1e-4) { ax = Math.sin(v.yaw + Math.PI / 2); az = Math.cos(v.yaw + Math.PI / 2); d = 1; }
    const base = Math.atan2(ax, az);
    const reach = VISITOR.KEEP + 0.02;
    for (let k = 0; k <= 12; k++) {
      for (const sgn of k === 0 ? [1] : [1, -1]) {
        const a = base + sgn * k * (Math.PI / 12);
        const x = cat.x + Math.sin(a) * reach;
        const z = cat.z + Math.cos(a) * reach;
        if (free(x, z)) { v.x = x; v.z = z; return true; }
      }
    }
    // (nowhere free within a step: further out, the same way round)
    for (let r = reach + 0.4; r < reach + 3; r += 0.4) {
      for (let k = 0; k < 16; k++) {
        const a = base + k * (TAU / 16);
        const x = cat.x + Math.sin(a) * r;
        const z = cat.z + Math.cos(a) * r;
        if (free(x, z)) { v.x = x; v.z = z; return true; }
      }
    }
    return false;
  }

  // A visitor saying hello (and its child) holds still: it turns to face her
  // while the hello lasts, and stays where it is for the hello and HELLO_RISE
  // (no step aside: her soft bump keeps her off it). When the hold ends with
  // her still within KEEP of it, it steps away from her calmly (stepRound
  // below; its child steps away by its own rules). Returns whether it held.
  function holdStill(/** @type {(typeof list)[number]} */ v, /** @type {number} */ dt, /** @type {import('./types/fairvisitors').FairVisitorCat} */ cat, /** @type {boolean} */ catNear) {
    if (v.holdT <= 0) return false;
    v.moving = false;
    v.waiting = false;
    const saying = v.hello > 0;
    if (saying) v.hello = Math.max(0, v.hello - dt);
    v.holdT = Math.max(0, v.holdT - dt);
    if (v.holdT <= 0 && catNear && Math.hypot(v.x - cat.x, v.z - cat.z) < VISITOR.KEEP) { v.away = true; v.roundWay = 0; }
    if (saying) {
      v.yaw = turn(v.yaw, Math.atan2(cat.x - v.x, cat.z - v.z), 4 * dt);
      if (v.pair) v.childYaw = turn(v.childYaw, Math.atan2(cat.x - /** @type {number} */ (v.childX), cat.z - /** @type {number} */ (v.childZ)), 4 * dt);
    }
    return true;
  }

  function stepOne(/** @type {(typeof list)[number]} */ v, /** @type {number} */ dt, /** @type {import('./types/fairvisitors').FairVisitorCat} */ cat, /** @type {boolean} */ catNear) {
    if (v.led || holdStill(v, dt, cat, catNear)) return; // (led: a story is walking it, src/placestory/fair/crowd.js)
    if (v.away && !catNear) { anchor(v, null); v.away = false; }
    const ax0 = v.x;
    const az0 = v.z;
    if (v.away) {
      // walking round her (stepRound), it and its child
      if (v.hello > 0) v.hello = Math.max(0, v.hello - dt);
      if (v.mode === 'watch') {
        v.until -= dt;
        if (v.until <= 0) v.mode = 'back';
      }
      const face = stepRound(v, dt, cat);
      v.walked += Math.hypot(v.x - ax0, v.z - az0);
      v.yaw = turn(v.yaw, face, 4 * dt);
      if (v.pair) stepChild(v, dt, cat, ax0, az0, v.yaw, cat);
      return;
    }
    v.moving = false;
    v.waiting = false;
    if (v.hello > 0) v.hello = Math.max(0, v.hello - dt);
    wayOf(v, P);
    const nx = P.hz;   // the way's right-hand side
    const nz = -P.hx;
    let want = /** @type {number | null} */ (0);      // how far to the side it would like to be
    let go = v.mode !== 'watch' && v.hello <= 0;
    if (catNear) {
      // the cat, as its own way sees her: `along` ahead of it, `across` to its right
      const cx = cat.x - P.x;
      const cz = cat.z - P.z;
      const along = cx * P.hx + cz * P.hz;
      const across = cx * nx + cz * nz;
      const inTheWay = along > -0.6 && along < VISITOR.LOOK_AHEAD && Math.abs(across) < VISITOR.GIVE_WAY;
      if (inTheWay) {
        if ((cat.speed ?? 0) > 0.6) {
          // she is on the move: it stops and lets her by
          go = false;
          v.waiting = true;
        } else {
          // she is sitting in its way: round her, on the side she is not
          const sgn = across >= 0 ? -1 : 1;
          const need = VISITOR.KEEP + 0.25 - Math.abs(across);
          for (const side of [sgn, -sgn]) {
            const off = side === sgn ? side * Math.min(VISITOR.ROUND, Math.max(0, need)) : side * Math.min(VISITOR.ROUND, VISITOR.KEEP + 0.25 + Math.abs(across));
            // free there, and for the next couple of metres of its way
            let ok = true;
            for (let a = 0; a <= VISITOR.LOOK_AHEAD && ok; a += 0.5) ok = free(P.x + P.hx * a + nx * off, P.z + P.hz * a + nz * off);
            if (ok) { want = off; break; }
            want = null;
          }
          if (want === null) { want = v.side; go = false; v.waiting = true; }
        }
      }
    }
    // step to the side, or back onto its way
    const side0 = v.side;
    if (want !== v.side) {
      const d = /** @type {number} */ (want) - v.side;
      v.side += Math.sign(d) * Math.min(Math.abs(d), VISITOR.SIDE_SPEED * dt);
    }
    const px = v.x;
    const pz = v.z;
    if (v.mode === 'watch') {
      v.until -= dt;
      if (v.until <= 0) v.mode = 'back';
    }
    stepCareful(v, dt, catNear ? cat : null, go && v.mode !== 'watch', side0);
    // NEVER where the cat is: if that is nearer her than KEEP, a step aside
    if (catNear && Math.hypot(v.x - cat.x, v.z - cat.z) < VISITOR.KEEP) {
      v.x = px; v.z = pz;
      if (Math.hypot(v.x - cat.x, v.z - cat.z) < VISITOR.KEEP) aside(v, cat);
      v.waiting = true;
      v.moving = false;
      // its way goes on from beside where it now stands
      const ox = v.x - Q.x;
      const oz = v.z - Q.z;
      v.side = Math.max(-VISITOR.ROUND * 2, Math.min(VISITOR.ROUND * 2, ox * Q.hz - oz * Q.hx));
    }
    v.walked += Math.hypot(v.x - px, v.z - pz);
    // which way it faces: the cat while it says hello, the ride while it watches, else the way it goes
    let face = Math.atan2(Q.hx, Q.hz);
    if (v.hello > 0) face = Math.atan2(cat.x - v.x, cat.z - v.z);
    else if (v.mode === 'watch' && v.spot) { const look = /** @type {typeof spots[number]} */ (v.spot).look; face = Math.atan2(look.x - v.x, look.z - v.z); }
    v.yaw = turn(v.yaw, face, 4 * dt);
    if (v.pair) stepChild(v, dt, catNear ? cat : null, ax0, az0, face, cat);
  }

  for (const v of list) if (v.pair && childSpot(v, null)) { v.childX = C.x; v.childZ = C.z; }

  return {
    list,
    spots,
    loop,
    events,
    free,
    takeEvents() { return events.splice(0, events.length); },

    step(/** @type {number} */ dt, /** @type {import('./types/fairvisitors').FairVisitorCat} */ cat) {
      if (!(dt > 0)) return;
      const step = Math.min(dt, 0.1);
      const high = (cat.y ?? 0) >= VISITOR.CAT_HIGH;
      for (const v of list) stepOne(v, step, cat, !high);
    },

    // A meow: everyone near enough says hello, a wave or a kneel (a bow, if older).
    meow(/** @type {import('./types/fairvisitors').XZ} */ pos) {
      let said = 0;
      for (const v of list) {
        if (Math.hypot(v.x - pos.x, v.z - pos.z) > VISITOR.HELLO_R) continue;
        v.hello = VISITOR.HELLO_TIME;
        v.holdT = VISITOR.HELLO_TIME + VISITOR.HELLO_RISE;
        said++;
      }
      if (said > 0) events.push({ type: 'visitor-hello', n: said });
      return said;
    },
  };
}
