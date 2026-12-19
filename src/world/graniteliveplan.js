// =============================================================================
// GRANITE VALLEY: THE LIFE'S PLAN (slice 2). Where everyone and everything stands, and the rules that keep the comedy kind, as pure data and pure functions (no THREE, no clock, no Math.random):
// Bramwell the bear, the three pikas (Nib, Wick, Tuft), two deer, two jays, the marmot, the raft's path, the four gadgets (the Latch Lifter, the Nap Puffer, the Pinecone Pitcher, the Pulley Pantry),
// the little parcel drone, and the glow. granitelive.js and its parts draw and drive from these; test/granite.contract.test.js reads them. North is -z, east is +x, metres, a heading h faces (sin h, cos h).
// THE RULES (the design, 2026-12-10, sections 3 and 9): the bear is always gentle (he strolls at most STROLL m/s, never moves toward the cat inside KEEP metres, is never loud and never in a hurry);
// the cat never touches the spread and the spread and the trout are never in one scene (the jar is out only during the latch gag, and the trout rest while it is out);
// real wildlife is never fed (the locker's plate says so). Our own names, looks and gags only. No save, no job, no story here (slice 3).
// =============================================================================

import * as P from './graniteplan.js';

export const STROLL = 0.7; // Bramwell's fastest pace, m/s: a slow stroll (the cat's own walk is several times that)
export const KEEP = 1.5; // he never moves toward the cat inside this many metres, and eases back from her if she comes closer
export const PIKA_NAMES = Object.freeze(['Nib', 'Wick', 'Tuft']);

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
export { dist };

// ---- Bramwell: where he sits, naps and strolls (all in the camp) ---------------------------------------------------------------------------------
export const BEAR_SPOTS = Object.freeze({
  nap: Object.freeze({ x: -25.4, z: 10.7, yaw: Math.PI / 2 }), // against his nap rock, on the Nap Puffer's pillow
  camp: Object.freeze({ x: -24, z: 13.6, yaw: 0 }), // the middle of the camp
  hay: Object.freeze({ x: -26.2, z: 15, yaw: 2.2 }), // looking at the pikas' hay
  tug: Object.freeze({ x: -22.3, z: 9.3, yaw: 1.46 }), // beside the locker's west side, tugging at it
});
/** His day, round and round: where, how long, and the pose he holds there. */
export const BEAR_DAY = Object.freeze([['nap', 26, 'nap'], ['camp', 9, 'sit'], ['hay', 8, 'sit'], ['tug', 9, 'tug'], ['camp', 7, 'sit']].map(([spot, dwell, pose]) => Object.freeze({ spot: /** @type {'nap' | 'camp' | 'hay' | 'tug'} */ (spot), dwell: /** @type {number} */ (dwell), pose: /** @type {string} */ (pose) })));

/** One step of his walk toward `goal`: never faster than STROLL, never toward the cat inside KEEP, and an easy step back (at most STROLL) when she is closer than KEEP. { x, z, speed } */
export function bearStep(/** @type {{ x: number, z: number }} */ b, /** @type {{ x: number, z: number }} */ goal, /** @type {{ x: number, z: number } | null} */ cat, /** @type {number} */ dt) {
  const max = STROLL * Math.max(0, dt);
  const gd = dist(b, goal);
  let nx = b.x, nz = b.z;
  if (gd > 1e-6) { const k = Math.min(1, max / gd); nx = b.x + (goal.x - b.x) * k; nz = b.z + (goal.z - b.z) * k; }
  if (cat) {
    const now = dist(b, cat), then = Math.hypot(nx - cat.x, nz - cat.z);
    if (now < KEEP || (then < KEEP && then < now)) { // too close, or the step would close in: ease away along the line from her instead
      const d = Math.max(now, 1e-6), ax = (b.x - cat.x) / d, az = (b.z - cat.z) / d;
      const back = now < KEEP ? max * 0.6 : 0;
      nx = b.x + ax * back; nz = b.z + az * back;
    }
  }
  return { x: nx, z: nz, speed: dt > 0 ? Math.hypot(nx - b.x, nz - b.z) / dt : 0 };
}

/** The bear's own little state machine (pure: the caller feeds dt and the cat). `pose`: nap, sit, tug, walk, sigh, laugh. cue('latch') plays the latch gag's reaction (a sigh, then a laugh) where he stands. */
export function createBear() {
  let pinned = /** @type {{ x: number, z: number, yaw: number, pose: string } | null} */ (null);
  const s = { x: /** @type {number} */ (BEAR_SPOTS.nap.x), z: /** @type {number} */ (BEAR_SPOTS.nap.z), yaw: /** @type {number} */ (BEAR_SPOTS.nap.yaw), pose: /** @type {string} */ ('nap'), speed: 0, step: 0, left: /** @type {number} */ (BEAR_DAY[0].dwell), react: 0, hat: 0 };
  return {
    state: s,
    cue(/** @type {string} */ what) { if (what === 'latch') s.react = SIGH + LAUGH; if (what === 'hat') s.hat = 2.2; },
    /** The story sets him down at a spot in a pose (the picnic on the lookout); null lets his day go on from there. */
    pin(/** @type {{ x: number, z: number, yaw: number } | null} */ spot, pose = 'sit') { pinned = spot ? { x: spot.x, z: spot.z, yaw: spot.yaw, pose } : null; },
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null} */ cat) {
      if (pinned) { s.x = pinned.x; s.z = pinned.z; s.yaw = pinned.yaw; s.pose = pinned.pose; s.speed = 0; return s; }
      const day = BEAR_DAY[s.step], spot = BEAR_SPOTS[day.spot];
      const there = dist(s, spot) < 0.05;
      if (s.react > 0) s.react = Math.max(0, s.react - dt);
      if (s.hat > 0) s.hat = Math.max(0, s.hat - dt);
      if (!there) { const moved = bearStep(s, spot, cat, dt); s.x = moved.x; s.z = moved.z; s.speed = moved.speed; if (moved.speed > 0.01) s.yaw = Math.atan2(spot.x - s.x, spot.z - s.z); } else { s.speed = 0; s.left -= dt; s.yaw = spot.yaw; if (s.left <= 0) { s.step = (s.step + 1) % BEAR_DAY.length; s.left = BEAR_DAY[s.step].dwell; } }
      if (cat && there && !s.react && dist(s, cat) < 7 && s.pose !== 'nap') s.yaw = Math.atan2(cat.x - s.x, cat.z - s.z); // he turns, politely, to whoever comes by
      s.pose = s.react > LAUGH ? 'sigh' : s.react > 0 ? 'laugh' : s.hat > 0 ? 'hat' : !there ? 'walk' : day.pose;
      return s;
    },
  };
}
export const SIGH = 2.4; // seconds of sigh, then LAUGH seconds of laugh
export const LAUGH = 3.2;

// ---- the locker, the jar and the gag --------------------------------------------------------------------------------------------------------------
export const LATCH = Object.freeze({ x: P.LOCKER.x + 0.13, z: P.LOCKER.z + 0.62, reach: 1.9 }); // where the cat stands to lift it (the locker's front faces south)
/** The latch gag's timeline, seconds from the lift: the latch rises, the door swings open, Nib hops out with the jar, runs a lap of the camp, comes back and the door shuts. */
/** Where Nib stands at the locker's front (the doorway), and where the jar sits inside. */
export const LOCKER_FRONT = Object.freeze({ x: P.LOCKER.x - 0.1, z: P.LOCKER.z + 0.75 });
export const LATCH_GAG = Object.freeze({ lift: 0.8, open: 1.8, out: 2.6, lap: 8.6, back: 11.0, shut: 12.4, done: 13.4 });
/** Is the jar out of the locker (so the trout must rest) at `t` seconds into the gag (null: no gag)? */
export const jarOut = (/** @type {number | null} */ t) => t !== null && t >= LATCH_GAG.open && t < LATCH_GAG.shut;
/** The door's angle (0 shut, about 1.7 open) and the latch's lift (0 down, 1 up) at `t`. */
export function lockerPose(/** @type {number | null} */ t) {
  if (t === null) return { door: 0, latch: 0 };
  const g = LATCH_GAG, k = (/** @type {number} */ a, /** @type {number} */ b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  return { door: 1.7 * (k(g.lift + 0.2, g.open) - k(g.back + 0.4, g.shut)), latch: k(0, g.lift) * (1 - k(g.shut - 0.4, g.shut)) };
}
/** Nib's lap of the camp during the gag: a loop round the camp's middle, as a few corners [x, z]. */
export const NIB_LAP = Object.freeze([[-19.6, 11.4], [-20.4, 14.4], [-24.2, 14.6], [-25.7, 13.3], [-23.6, 10.2], [-22.6, 7.8], [-19.4, 7.6]].map(([x, z]) => pt(x, z)));
/** Where Nib is, 0..1 along the lap (a smooth corner-to-corner walk), and how far above the ground (a hop between corners). */
export function nibAlong(/** @type {number} */ u) {
  const n = NIB_LAP.length, f = Math.min(Math.max(u, 0), 0.9999) * n, i = Math.floor(f), k = f - i, a = NIB_LAP[i], b = NIB_LAP[(i + 1) % n];
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, hop: Math.abs(Math.sin(f * Math.PI * 4)) * 0.16, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
export const PLATE_LINE = 'Food stays in the locker. Never feed wild animals.'; // the locker's plate, said plainly (the postcard says it again in slice 3)

// ---- the pikas: three, each with a few free spots to hop between -------------------------------------------------------------------------------------
export const PIKAS = Object.freeze([
  Object.freeze({ id: 'nib', name: 'Nib', look: 'acorn cap', spots: Object.freeze([[-23.2, 8.2], [-22, 7.4], [-24.6, 7.6], [-23.8, 9.6]].map(([x, z]) => pt(x, z))) }),
  Object.freeze({ id: 'wick', name: 'Wick', look: 'red collar', spots: Object.freeze([[-22.3, 15.1], [-20.9, 13.7], [-22.3, 13.7], [-23.7, 13]].map(([x, z]) => pt(x, z))) }),
  Object.freeze({ id: 'tuft', name: 'Tuft', look: 'hay whiskers', spots: Object.freeze([[-27.9, 13.8], [-29.3, 13.8], [-31.4, 15.9], [-25.8, 13.8]].map(([x, z]) => pt(x, z))) }),
]);
export const PIKA_ALARM = 2.6; // she comes this close and a pika stands tall and squeaks "eep!"
/** The spot (index) a startled pika hops to: the one farthest from the cat. */
export function pikaFlee(/** @type {number} */ id, /** @type {{ x: number, z: number }} */ cat) {
  let best = 0, bd = -1;
  PIKAS[id].spots.forEach((s, i) => { const d = dist(s, cat); if (d > bd) { bd = d; best = i; } });
  return best;
}

// ---- the deer, the jays and the marmot ----------------------------------------------------------------------------------------------------------------
export const DEER = Object.freeze([
  Object.freeze({ id: 'doe', spots: Object.freeze([[12, 9], [14, 11], [10, 12], [14, 9], [16, 9]].map(([x, z]) => pt(x, z))) }),
  Object.freeze({ id: 'buck', spots: Object.freeze([[20, 3], [22, 6], [18, 5], [21, 9], [17, 2]].map(([x, z]) => pt(x, z))) }),
]);
export const DEER_GRAZE = 0.45; // m/s while grazing from spot to spot
export const DEER_AWAY = 1.2; // m/s when she comes close: a calm walk away, never a bolt
export const DEER_ALERT = 9; // head up
export const DEER_SHY = 4; // walks off
export const JAY_PERCHES = Object.freeze([[-20.5, 9.5, 1.5], [-28.2, 10.3, 1.4], [-21, 17.6, 0.85], [-17.2, 15.2, 0.6], [-24.4, 18.8, 0.1]].map(([x, z, y]) => Object.freeze({ x, z, y })));
export const JAYS = Object.freeze([Object.freeze({ id: 'jay1', order: Object.freeze([0, 2, 1, 3]) }), Object.freeze({ id: 'jay2', order: Object.freeze([1, 3, 4, 2]) })]);
export const MARMOT = Object.freeze({ x: 14, z: -6, y: 0.5, whistleEvery: 22 }); // lies on the warm rock; now and then sits up and whistles

// ---- the raft: the meadow float (the Crystal boat's path ride, 0.6 to 2.0 m/s, about 1.2 mid) -------------------------------------------------------------
const rv = P.RIVER.points;
export const RAFT_PATH = Object.freeze([[17, -26.5], [rv[1][0], rv[1][1]], [rv[2][0], rv[2][1]], [rv[3][0], rv[3][1]], [-15, -5.3]].map(([x, z]) => pt(x, z)));
/** Where "Hop off" may put her down (the plan's free spots, flooded by a contract row). */
export const RAFT_HOPS = P.HOP_OFF;
export const RAFT_HOP_REST = Object.freeze([pt(22, -22), pt(-16, 0)]); // a walk that ends while she rides: set down at the pool bank or the camp's end
export const RAFT = Object.freeze({ seatY: 0.16, back: 0.1, reach: 2.6, lift: 0.06 });

// ---- the four gadgets (the firm's coiled-spring ring in blue; our own firm) + the drone ------------------------------------------------------------------
export const GADGETS = Object.freeze({
  lifter: Object.freeze({ id: 'lifter', name: 'Latch Lifter', x: -19, z: 12.6, prompt: 'Pull the cord', reach: 2.0, dur: 9, auto: 52 }),
  puffer: Object.freeze({ id: 'puffer', name: 'Nap Puffer', x: BEAR_SPOTS.nap.x, z: BEAR_SPOTS.nap.z, prompt: 'Squeeze the pump', reach: 2.4, dur: 6, auto: 38, pump: pt(-24.2, 9.2) }),
  pitcher: Object.freeze({ id: 'pitcher', name: 'Pinecone Pitcher', x: 25, z: -27, prompt: 'Pull the lever', reach: 2.2, dur: 6, basket: pt(28.5, -24.5) }),
  pulley: Object.freeze({ id: 'pulley', name: 'Pulley Pantry', x: -6, z: -29.5, prompt: 'Turn the crank', reach: 2.2, dur: 16, top: Object.freeze({ x: -4.6, z: -34.2, y: 7.4 }) }),
});
export const HAY_BOX = Object.freeze({ x: -17.2, z: 15.2 });
/** The story's picnic on the lookout (slice 3): the cloth and the jar, where Bramwell lies down and where the three pikas sit; at the end they gather on and by his tummy (`nap`). The life's `gather(mode)` pins them there. */
export const PICNIC = Object.freeze({
  cloth: pt(-3.6, -33.4), jar: pt(-3.4, -33.2),
  bear: Object.freeze({ x: -1.3, z: -34.3, yaw: -1.9 }),
  pikas: Object.freeze([pt(-3.2, -35.3), pt(-2.3, -33.1), pt(-4.5, -35.0)]),
  nap: Object.freeze([pt(-1.45, -34.2), pt(-1.2, -34.45), pt(-1.1, -34.1)]),
});
export const DRONE = Object.freeze({ x: -21.6, z: 16.2, y: 2.4, r: 1.6 }); // the parcel drone, the Flapper, circles over the parcels
export const PINECONES = 8; // five in the basket by the end of a lob, three on the wing

/** The Latch Lifter's pose at `t` into its show: { yaw, reach (0 folded .. 1 out), lid (0 shut .. 1 open), pop (a pika's head up) }. Locker, then the hay box. */
export function lifterPose(/** @type {number | null} */ t) {
  if (t === null || t < 0) return { yaw: 0.2, reach: 0, lid: 0, pop: 0 };
  const k = (/** @type {number} */ a, /** @type {number} */ b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const toLocker = Math.atan2(P.LOCKER.x - GADGETS.lifter.x, P.LOCKER.z - GADGETS.lifter.z), toBox = Math.atan2(HAY_BOX.x - GADGETS.lifter.x, HAY_BOX.z - GADGETS.lifter.z);
  const tapping = Math.sin(Math.max(0, t - 1.6) * 9) * 0.08 * k(1.6, 1.7) * (1 - k(3.2, 3.3)); // it tries the locker's latch and cannot
  const yaw = 0.2 + (toLocker - 0.2) * k(0, 1) + (toBox - toLocker) * k(3.4, 4.6) + (0.2 - toBox) * k(8, 9);
  const reach = k(0, 1.4) * (1 - k(3.2, 3.6)) + k(4.2, 5) * (1 - k(8, 8.8)) + tapping;
  return { yaw, reach: Math.max(0, Math.min(1.05, reach)), lid: k(5, 5.8) * (1 - k(7.4, 8)), pop: k(5.6, 6.2) * (1 - k(7, 7.5)) };
}
/** The Nap Puffer: how puffed the pillow is (0..1) and the bear's lift (a paw's width, 0.09 m) at `t` into its show. Pass `out` to reuse one scratch pose per frame (no allocation); without it a new pose is returned. */
export function pufferPose(/** @type {number | null} */ t, /** @type {{ puff: number, lift: number } | undefined} */ out) {
  const o = out ?? { puff: 0, lift: 0 };
  if (t === null || t < 0) { o.puff = 0; o.lift = 0; return o; }
  const k = (/** @type {number} */ a, /** @type {number} */ b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const puff = k(0, 3.2) * (1 - k(4.2, 5.6));
  o.puff = puff; o.lift = 0.09 * puff;
  return o;
}
/** The Pinecone Pitcher at `t`: the arm's swing (0..1), and for each cone [x, y, z, shown] (lobbed one every 1.1 s into the basket; the basket fills with pinecones, never a fish). */
export function pitcherShow(/** @type {number | null} */ t) {
  const G = GADGETS.pitcher, a = pt(G.x, G.z), b = G.basket;
  /** @type {number[][]} */ const cones = [];
  for (let i = 0; i < PINECONES; i++) {
    if (i < 5) { // those in the basket at rest: stacked
      const stacked = t !== null && t >= 0 ? 1 : 0.0; // all five stay (they only show the gag was played)
      cones.push([b.x + ((i % 3) - 1) * 0.12, 0.45 + Math.floor(i / 3) * 0.1, b.z + (i % 2 ? 0.08 : -0.08), stacked]);
    } else if (t === null || t < 0) cones.push([a.x, 0.5, a.z, 0]);
    else { // the three on the wing: lob j leaves at 0.8 + 1.1 j and lands 0.9 s later
      const j = i - 5, t0 = 0.8 + 1.1 * j, u = (t - t0) / 0.9;
      if (u < 0 || u > 1) cones.push([b.x, 0.5, b.z, 0]);
      else cones.push([a.x + (b.x - a.x) * u, 0.6 + 2.2 * 4 * u * (1 - u), a.z + (b.z - a.z) * u, 1]);
    }
  }
  const swing = t === null || t < 0 ? 0 : [0, 1, 2].reduce((m, j) => Math.max(m, 1 - Math.min(1, Math.abs(t - (0.8 + 1.1 * j)) / 0.4)), 0);
  return { swing, cones };
}
/** The Pulley Pantry's basket at `t`: its height up the rope (0 ground .. 1 top), whether it sticks once on the way (it does, at 0.55, for 2 s), and whether it carries the spare hat. */
export function pulleyPose(/** @type {number | null} */ t) {
  if (t === null || t < 0) return { u: 0, hat: false, shake: 0 };
  const climb = Math.min(1, Math.max(0, t < 4.2 ? t / 7.6 : t < 6.2 ? 0.55 : 0.55 + (t - 6.2) / 6)), down = t > 12.2 ? Math.min(1, (t - 12.2) / 3.5) : 0;
  const u = Math.max(0, Math.min(1, climb)) * (1 - down);
  return { u, hat: t < 12.2 + 1.7, shake: t >= 4.2 && t < 6.2 ? Math.sin(t * 22) * 0.06 : 0 };
}

// ---- mist, the glow and the drone -----------------------------------------------------------------------------------------------------------------------
export const GLOW = Object.freeze({ falls: 0xff7a3a, mist: 0xffb08a, streaks: 18, tintAt: 1 });
/** How strongly the falls glow: all the way at dusk, nothing by day; reduced motion keeps the same value (held still, never pulsing). */
export const glowLevel = (/** @type {boolean} */ dusk) => (dusk ? 1 : 0);
/** The glow's gentle pulse (0.9 .. 1.0), held at 1 under reduced motion. */
export const glowPulse = (/** @type {number} */ t, /** @type {boolean} */ reduced) => (reduced ? 1 : 0.95 + 0.05 * Math.sin(t * 0.9));
/** The drone's place at `t`: a slow circle over the parcels with a small bob; held at its hover spot under reduced motion. */
export function dronePose(/** @type {number} */ t, /** @type {boolean} */ reduced) {
  const D = DRONE;
  if (reduced) return { x: D.x + D.r, y: D.y, z: D.z, yaw: Math.PI / 2, spin: 0 };
  const a = t * 0.35;
  return { x: D.x + Math.cos(a) * D.r, y: D.y + Math.sin(t * 1.3) * 0.08, z: D.z + Math.sin(a) * D.r, yaw: -a, spin: t * 38 };
}
/** The trout leaps: one near the pool and one by the raft's river, a short arc each, with a ripple after, resting (nothing shown) while `rest` (the latch gag is on: no spread and trout in one scene) and under reduced motion.
 *  [{ x, z, y (arc height), phase (0..1 in the air, -1 not), ripple (0..1 as it widens, -1 none) }] */
export function troutLeaps(/** @type {number} */ t, /** @type {boolean} */ rest) {
  const spots = [[16.2, -29.4], [10.2, -17.2]];
  return spots.map(([x, z], i) => {
    const per = 7 + i * 2.4, u = (((t + i * 3.1) % per) + per) % per / 1.1;
    if (rest) return { x, z, y: 0, phase: -1, ripple: -1 };
    return { x, z, y: u <= 1 ? 0.7 * 4 * u * (1 - u) : 0, phase: u <= 1 ? u : -1, ripple: u <= 1.8 ? u / 1.8 : -1 };
  });
}
