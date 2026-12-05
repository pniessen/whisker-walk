// TIDE TRIAL, the rules (pure: no three.js, no DOM). Dev server only; see docs/trials/tide.md. One fork, three ways over sandbars, a post in each way's
// dip (weedy: floods early) and foam creeping in from one side (floods that side first). The safe way is the bare post farthest from the foam. The follower is the game's own lead mover (jobs/movers.js).
import { leadMover } from '../../jobs/movers.js';
import { waterClearance } from '../../world/builder.js';
import { mulberry32 } from '../../rng.js';

/** @typedef {{ minX?: number, maxX?: number, minZ?: number, maxZ?: number, x1?: number, z1?: number, x2?: number, z2?: number, halfW?: number }} Deck */
/** @typedef {{ id: string, x1: number, z1: number, x2: number, z2: number, halfW: number }} Bar */
/** @typedef {{ foamSide: number, foamWay: number, safe: number, weedy: number, posts: string[] }} Layout */
/** @typedef {{ x: number, z: number, running?: boolean }} CatAt */

export const Z0 = -26; // the lane's middle line; +z is the cat's right as she faces the sea
export const LANE = Object.freeze({ startX: 24.2, forkX: 28, bendX: 30.8, dipA: 32.4, dipB: 34.4, outX: 35.8, joinX: 38.6, rockX: 40.4, ways: Object.freeze([-2.1, 0, 2.1]), half: 0.55 });
export const BOUNDS_MAX_X = 43;
export const SHALLOW = 20; // the cat can always paddle: the whole lane is within this of the shore
export const SPEED = 0.28; // the tortoise, m/s
export const COMMIT_X = 29.8; // past here the ways are apart: the way he is on is her pick
export const EARLY = 1.4; // her chosen bad dip begins to sink when he is this far short of it
export const SINK = 1.8; // seconds a bar takes to go under (the warning)
export const LATE = 90; // seconds after the pick when the good dip closes
export const BACKSTOP = 25; // ...and a bad pick that he never reaches closes anyway

const seg = (/** @type {string} */ id, /** @type {number} */ x1, /** @type {number} */ v1, /** @type {number} */ x2, /** @type {number} */ v2, halfW = /** @type {number} */ (LANE.half)) => {
  // 0.3 m of overlap at each end, so a bend has no wet wedge in it
  const len = Math.hypot(x2 - x1, v2 - v1), ux = (x2 - x1) / len, uv = (v2 - v1) / len;
  return Object.freeze({ id, x1: x1 - ux * 0.3, z1: Z0 + v1 - uv * 0.3, x2: x2 + ux * 0.3, z2: Z0 + v2 + uv * 0.3, halfW });
};

/** @type {readonly Bar[]} */
export const BARS = Object.freeze([
  seg('stem', 24.4, 0, LANE.forkX, 0, 0.8),
  ...LANE.ways.flatMap((v, i) => [
    seg(`w${i}-fork`, LANE.forkX, 0, LANE.bendX, v),
    seg(`w${i}-near`, LANE.bendX, v, LANE.dipA, v),
    seg(`w${i}-dip`, LANE.dipA, v, LANE.dipB, v),
    seg(`w${i}-far`, LANE.dipB, v, LANE.outX, v),
    seg(`w${i}-join`, LANE.outX, v, LANE.joinX, 0),
  ]),
  seg('rock', LANE.joinX, 0, LANE.rockX + 1, 0, 1.4),
]);

// Round 2's rule: the weed may be on any post, and the safe way is the bare post FARTHEST from the foam. Six forks: two foam sides, three weedy posts.
// So left, middle and right are each safe in two of them; the middle only when the farthest post is the weedy one.
/** @type {readonly Layout[]} */
export const LAYOUTS = Object.freeze([-1, 1].flatMap((foamSide) => {
  const foamWay = foamSide < 0 ? 0 : 2, farthest = 2 - foamWay;
  return [0, 1, 2].map((weedy) => Object.freeze({ foamSide, foamWay, weedy, safe: weedy === farthest ? 1 : farthest, posts: [0, 1, 2].map((i) => (i === weedy ? 'weed' : 'bare')) }));
}));

// Two practice forks, then five scored. Scored: five different forks, both of those whose farthest post is weedy among them (or "farthest from the foam,
// never mind the posts" would pass); five different forks also hold any posts-only habit to 3 of 5. Practice: one of each kind. Never the same twice running.
export function makeDeck(seed = 1) {
  const r = mulberry32(seed);
  const shuffle = (/** @type {Layout[]} */ a) => {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const trap = LAYOUTS.filter((l) => l.safe === 1), plain = LAYOUTS.filter((l) => l.safe !== 1);
  for (;;) {
    const practice = shuffle([shuffle([...trap])[0], shuffle([...plain])[0]]);
    const scored = shuffle([...trap, ...shuffle([...plain]).slice(0, 3)]);
    const all = [...practice, ...scored];
    if (all.every((l, i) => i === 0 || l !== all[i - 1])) return all;
  }
}

// Ask for the phone sideways: upright, a phone sees under 4 m to each side at the fork and the foam is cut off at the edge. By width, not shape, so a short
// phone with Safari's bars is asked too (375 x 553); a tablet upright (744 wide and more) sees the foam and is not.
export const needsSideways = (/** @type {number} */ width, /** @type {number} */ height) => height > width && width < 600;

// The sea with the lane's dry bars in it, a new array each time a bar goes under (the water code caches by array).
/** @param {{ decks?: Deck[] }} sea @param {ReadonlySet<string>} gone */
export function watersFor(sea, gone) {
  return [{ ...sea, shallow: SHALLOW, decks: [...(sea.decks ?? []), ...BARS.filter((b) => !gone.has(b.id))] }];
}

// Which way is (x, z) on, past the fork and before the ways meet again; -1: none.
export function wayAt(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < COMMIT_X || x > LANE.joinX - 1) return -1;
  const v = z - Z0;
  return v < -0.65 ? 0 : v > 0.65 ? 2 : 1;
}

// She doubled back: drop the loop from her trail, or he walks every scouting trip she made (and a look down the wrong way becomes his way).
/** @param {{ x: number, z: number }[]} c */
export function pruneLoop(c) {
  const last = c[c.length - 1];
  for (let i = 0; i < c.length - 3; i++) {
    if (Math.hypot(c[i].x - last.x, c[i].z - last.z) < 0.55) return [...c.slice(0, i + 1), last];
  }
  return c;
}

/** @param {Layout} layout @param {{ decks?: Deck[] }} sea */
export function createRun(layout, sea, { prune = true } = {}) {
  /** @type {Map<string, number>} */ const sinkAt = new Map(); // bar id -> when it begins to sink
  /** @type {Set<string>} */ const gone = new Set();
  let waters = watersFor(sea, gone);
  const mover = leadMover({
    start: { x: LANE.startX + 0.4, z: Z0 }, home: { x: LANE.rockX, z: Z0 }, near: 0.9, far: 6, call: 10, speed: SPEED, trail: true,
    wet: (x, z) => waterClearance(waters, x, z) < 0,
  });
  let m = mover.init();
  const run = {
    layout, t: 0, pick: -1, pickAt: 0,
    /** @type {'lead' | 'splash' | 'home'} */ phase: 'lead',
    /** @type {'' | 'weed' | 'foam' | 'closed'} */ why: '',
    splashWay: -1, yaw: Math.PI / 2,
    get turtle() { return m; },
    get waters() { return waters; },
    sinkAt, gone,
    // 0 dry .. 1 under, for the drawing
    sunk(/** @type {string} */ id) {
      const at = sinkAt.get(id);
      return at === undefined ? 0 : Math.min(1, Math.max(0, (run.t - at) / SINK));
    },
    /** @param {number} dt @param {CatAt} cat */
    step(dt, cat) {
      if (run.phase !== 'lead') { run.t += dt; return; } // the water goes on moving for the picture
      run.t += dt;
      const sink = (/** @type {string} */ id, /** @type {number} */ at) => { if (!sinkAt.has(id) || /** @type {number} */ (sinkAt.get(id)) > at) sinkAt.set(id, at); };
      const way = wayAt(m.x, m.z);
      if (run.pick < 0 && way >= 0) {
        run.pick = way;
        run.pickAt = run.t;
        // the ways she did not take go under in their own time, as the clues say (weedy first, then from the foam's side); the good dip stays a long while
        const early = (/** @type {number} */ i) => (i === layout.weedy ? -1 : Math.abs(i - layout.foamWay));
        sink(`w${layout.safe}-dip`, run.t + LATE);
        if (way !== layout.safe) sink(`w${way}-dip`, run.t + BACKSTOP);
        [0, 1, 2].filter((i) => i !== layout.safe && i !== way).sort((a, b) => early(a) - early(b)).forEach((i, k) => sink(`w${i}-dip`, run.t + 6 + 6 * k));
      }
      if (way >= 0 && way !== layout.safe && m.x >= LANE.dipA - EARLY && m.x < LANE.dipB) sink(`w${way}-dip`, run.t);
      if (way === layout.safe && m.x > LANE.dipB + 1.2) sink('stem', run.t + 1); // water rising behind him, over their own pawsteps
      let changed = false;
      for (const [id, at] of sinkAt) if (!gone.has(id) && run.t >= at + SINK) { gone.add(id); changed = true; }
      if (changed) waters = watersFor(sea, gone);

      // The run ends when the water takes the ground under him, the dip ahead of him on his way, or (before he has chosen) the only good dip.
      const ahead = (/** @type {number} */ i) => i >= 0 && gone.has(`w${i}-dip`) && m.x < LANE.dipB;
      const under = waterClearance(waters, m.x, m.z) < 0;
      if (under || ahead(way) || (gone.has(`w${layout.safe}-dip`) && m.x < LANE.dipB)) {
        run.phase = 'splash';
        run.splashWay = way >= 0 && gone.has(`w${way}-dip`) ? way : layout.safe;
        run.why = way < 0 || way === layout.safe ? 'closed' : way === layout.weedy ? 'weed' : 'foam';
        run.yaw = Math.atan2(LANE.dipA + 1 - m.x, Z0 + LANE.ways[run.splashWay] - m.z); // he turns to look
        return;
      }
      const before = m;
      const n = mover.step(m, { x: cat.x, z: cat.z, running: !!cat.running }, dt);
      if (prune && n.crumbs && n.crumbs !== before.crumbs && n.crumbs.length > 3) n.crumbs = pruneLoop(n.crumbs);
      m = n;
      if (Math.hypot(m.x - before.x, m.z - before.z) > 1e-5) run.yaw = Math.atan2(m.x - before.x, m.z - before.z);
      if (m.done) run.phase = 'home';
    },
  };
  return run;
}
