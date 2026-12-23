// =============================================================================
// SKYREACH: THE PARACHUTE (off with ?skychute=0). Pure rules: no THREE, no clock, no random number. One state per cat; world/skychutestage.js (cat one) and
// world/skychutesecond.js (cat two on the couch) carry her with it, the tests run it alone (test/skychute.test.js).
//   * UP: on pad C a press spirals her round and round up to the third cloud (CHUTE.upSec): where she is and how high is a closed form of the elapsed time.
//     DOWN: the cloud's down-draft spirals her back to pad C the same way, so nobody is ever stuck up there.
//   * THE JUMP: with a pack on (the rack), a press at the step: RUN to the edge, LEAP with her legs out (CHUTE.leapSec), the canopy POPS and she DRIFTS.
//     The drift is a function of its own progress `s` (0 to CHUTE.driftSec): a nominal line from the leap's end to the target cushion, front-loaded so she clears the
//     cloud at once, and a height that eases from the top to 0 on a half cosine, so she touches down with no speed at all. There is no fall state and no vertical velocity.
//   * THE STICK moves a sideways offset (CHUTE.steerRate m/s) inside a column that narrows from CHUTE.colWide to CHUTE.colNarrow; FOLD (cross or E) runs `s` faster for
//     CHUTE.swoopSec (a swoop), then the canopy opens again. Neither can change where she lands by more than the landing's own rule allows:
//   * THE LANDING is chosen when CHUTE.lockLeft seconds of drift remain: the target (shifted by a share of her offset, inside its own edge) or the nearest free safe spot
//     of the plan, never where the other cat stands. From there she is drawn onto it. Until then the target is the precomputed landing (a hitch places her there).
//   * A hitch, a hidden tab or a pause only RESUMES: the walk clamps a frame to 0.05 s. A frame of CHUTE.hitchSec or more PLACES her (a guard for other callers);
//     NaN or a negative frame counts as no time. Reduced motion places her at once: on the cloud, on the pad, or on the landing.
// =============================================================================

import { ARRIVE_C, PAD_C, STEP_EDGE, TARGET, TARGET_R, SAFE_SPOTS } from './skychuteplan.js';

export const CHUTE = Object.freeze({
  upSec: 6, upTurns: 2.5, upR: 2.2, // the spiral up: seconds, turns, widest radius
  downSec: 5, downTurns: 2, // the spiral back down
  cloudY: 30, // m: the third cloud's top over the islands' grass
  runSec: 0.35, runSpeed: 5, // the run to the edge: a little time plus her distance at this speed
  leapSec: 1, leapOut: 2.4, leapRise: 0.7, leapDrop: 1.6, // the leap: forward, up and then down (m)
  popSec: 0.6, // the canopy's pop, drawn over the drift's first moment
  driftSec: 17, // s of drift progress (a swoop runs it faster)
  lockLeft: 4, // s of drift left when the landing is chosen
  steerRate: 2.5, colWide: 6, colNarrow: 2.5, // m/s and m: the stick's offset and the column it stays in
  swoopSec: 1.2, swoopRate: 2.2, // a folded canopy: seconds, and how much faster the drift runs
  landSec: 0.5, wriggleSec: 1.6, // the canopy settles over her, she wriggles out
  hitchSec: 0.5, // a frame this long or longer places her
  ringR: 1.6, // m: a ring counts within this of its middle
  targetShare: 0.4, // the share of her offset the target landing keeps
  free: 1.4, // m: a spot this near the other cat is taken
  pitchMax: 0.45, // rad: the camera never looks more than about 26 degrees down (the glide's cap)
  camFollow: 1, // the camera rises with her whole height (30 m: anything less and she leaves the frame)
});

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);
const num = (/** @type {unknown} */ v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
export const smoother = (/** @type {number} */ u) => { const x = clamp(u, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const D = CHUTE.driftSec;
const LOCK = D - CHUTE.lockLeft;

// The leap's end, the drift's start: fixed, so the rings sit on a known line.
export const DRIFT_FROM = Object.freeze({ x: STEP_EDGE.x + CHUTE.leapOut, z: STEP_EDGE.z, y: CHUTE.cloudY - CHUTE.leapDrop });
const LX = TARGET.x - DRIFT_FROM.x, LZ = TARGET.z - DRIFT_FROM.z, LL = Math.hypot(LX, LZ);
const SX = -LZ / LL, SZ = LX / LL; // across the line (to her right, heading for B)

/** How far along the line at drift progress s (front-loaded). @param {number} s */
export const lineAt = (s) => { const q = clamp(s / D, 0, 1); return 1 - (1 - q) * (1 - q); };
/** Her height at drift progress s. @param {number} s */
export const driftY = (s) => DRIFT_FROM.y * 0.5 * (1 + Math.cos(Math.PI * clamp(s / D, 0, 1)));
/** The column's half width at drift progress s. @param {number} s */
export const columnAt = (s) => CHUTE.colWide - (CHUTE.colWide - CHUTE.colNarrow) * smoother((s / D - 0.35) / 0.45);
/** The nominal spot at drift progress s. @param {number} s */
export const nominalAt = (s) => { const p = lineAt(s); return { x: DRIFT_FROM.x + LX * p, z: DRIFT_FROM.z + LZ * p, y: driftY(s) }; };

// Six cloud rings on the way down: the first and the last on the line, the others a stick's nudge to one side or the other.
const RING_S = [1.4, 3.2, 5, 6.8, 8.7, 10.8];
const RING_SIDE = [0, 1.7, -1.7, 1.7, -1.5, 0];
export const RINGS = Object.freeze(RING_S.map((s, i) => { const n = nominalAt(s); return Object.freeze({ i, s, x: n.x + SX * RING_SIDE[i], z: n.z + SZ * RING_SIDE[i], y: n.y }); }));

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {'up' | 'down' | 'jump'} Kind */
/** @typedef {'up' | 'down' | 'run' | 'leap' | 'drift' | 'land' | 'wriggle' | 'done'} Phase */
/** @typedef {{ kind: Kind, phase: Phase, t: number, s: number, x: number, y: number, z: number, hx: number, hz: number, x0: number, z0: number, ox: number, oz: number, vx: number, vz: number, swoop: number, swoops: number, open: number, spot: XZ, locked: boolean, rings: boolean[], reduced: boolean, chute: string, placed: boolean, a0: number }} Chute */

/** A new state. @param {Kind} kind @param {number} x @param {number} z @param {{ reduced?: boolean, chute?: string }} [o] @returns {Chute} */
function fresh(kind, x, z, o = {}) {
  const y = kind === 'down' ? CHUTE.cloudY : 0;
  const end = kind === 'up' ? ARRIVE_C : kind === 'down' ? padLanding() : TARGET;
  return { kind, phase: kind === 'jump' ? 'run' : kind, t: 0, s: 0, x: num(x), y: kind === 'jump' ? CHUTE.cloudY : y, z: num(z), hx: 1, hz: 0, x0: num(x), z0: num(z), ox: 0, oz: 0, vx: 0, vz: 0, swoop: 0, swoops: 0, open: 0, spot: { x: end.x, z: end.z }, locked: kind !== 'jump', rings: RINGS.map(() => false), reduced: !!o.reduced, chute: o.chute ?? 'paw', placed: false, a0: Math.atan2(num(z) - (kind === 'up' ? PAD_C.z : ARRIVE_C.z), num(x) - (kind === 'up' ? PAD_C.x : ARRIVE_C.x)) || 0 };
}
/** Where the down-draft sets her: the pad's west edge, off its middle. */
export const padLanding = () => ({ x: PAD_C.x - 1.9, z: PAD_C.z + 0.6 });

/** The spiral up from pad C. @param {number} x @param {number} z @param {{ reduced?: boolean }} [o] */
export const startUp = (x, z, o) => fresh('up', x, z, o);
/** The spiral down from the cloud. @param {number} x @param {number} z @param {{ reduced?: boolean }} [o] */
export const startDown = (x, z, o) => fresh('down', x, z, o);
/** The jump from the step, wearing `chute`. @param {number} x @param {number} z @param {{ reduced?: boolean, chute?: string }} [o] */
export const startJump = (x, z, o) => fresh('jump', x, z, o);

/** Fold the canopy for a swoop, if there is room before the landing is chosen. @param {Chute | null} st */
export function foldChute(st) {
  if (!st || st.phase !== 'drift' || st.swoop > 0 || st.s < CHUTE.popSec || st.s + CHUTE.swoopSec * CHUTE.swoopRate > LOCK - 0.5) return false;
  st.swoop = CHUTE.swoopSec;
  st.swoops++;
  return true;
}

/** The landing: the target (keeping a share of her offset) or the nearest free safe spot to where she is. @param {Chute} st @param {XZ[]} taken */
export function chooseSpot(st, taken = []) {
  const k = CHUTE.targetShare, len = Math.hypot(st.ox, st.oz) * k, lim = TARGET_R - 0.4;
  const f = len > lim ? lim / len : 1;
  const onTarget = { x: TARGET.x + st.ox * k * f, z: TARGET.z + st.oz * k * f };
  const n = nominalAt(st.s);
  const here = { x: n.x + st.ox, z: n.z + st.oz };
  const free = (/** @type {XZ} */ p) => taken.every((o) => !o || !Number.isFinite(o.x) || Math.hypot(p.x - o.x, p.z - o.z) >= CHUTE.free);
  const list = [onTarget, ...SAFE_SPOTS.slice(1), { x: TARGET.x, z: TARGET.z - 1.3 }, { x: TARGET.x, z: TARGET.z + 1.3 }, { x: TARGET.x + 1.3, z: TARGET.z }];
  // the target is where a drift is aimed: it wins unless another spot is clearly nearer
  const cost = (/** @type {XZ} */ p, /** @type {number} */ i) => Math.hypot(p.x - here.x, p.z - here.z) - (i === 0 ? 2.5 : 0);
  /** @type {XZ | null} */ let best = null; let bestC = Infinity;
  list.forEach((p, i) => { const c = cost(p, i); if (free(p) && c < bestC) { best = p; bestC = c; } });
  return best ?? onTarget;
}

/** Point-to-segment distance in 3D. @param {{ x: number, y: number, z: number }} p @param {number[]} a @param {number[]} b */
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const l2 = dx * dx + dy * dy + dz * dz;
  const u = l2 > 0 ? clamp(((p.x - a[0]) * dx + (p.y - a[1]) * dy + (p.z - a[2]) * dz) / l2, 0, 1) : 0;
  return Math.hypot(a[0] + dx * u - p.x, a[1] + dy * u - p.y, a[2] + dz * u - p.z);
}

/** Set the heading from a move, if it moved. @param {Chute} st @param {number} dx @param {number} dz */
function head(st, dx, dz) { const l = Math.hypot(dx, dz); if (l > 1e-5) { st.hx = dx / l; st.hz = dz / l; } }

/** The spiral (up or down) at time t. @param {Chute} st */
function spiral(st) {
  const up = st.kind === 'up', T = up ? CHUTE.upSec : CHUTE.downSec;
  const u = clamp(st.t / T, 0, 1), e = smoother(u);
  const to = up ? ARRIVE_C : padLanding();
  const cx = st.x0 + (to.x - st.x0) * e, cz = st.z0 + (to.z - st.z0) * e;
  const r = CHUTE.upR * Math.sin(Math.PI * u), a = st.a0 + Math.PI * 2 * (up ? CHUTE.upTurns : CHUTE.downTurns) * u;
  const px = st.x, pz = st.z;
  st.x = cx + Math.cos(a) * r; st.z = cz + Math.sin(a) * r;
  st.y = CHUTE.cloudY * (up ? smoother(u / 0.8) : 1 - smoother((u - 0.2) / 0.8)); // she is up at the cloud's height before she is over it, and leaves it before she sinks
  head(st, st.x - px, st.z - pz);
  if (u >= 1) { st.x = to.x; st.z = to.z; st.y = up ? CHUTE.cloudY : 0; st.phase = 'done'; }
}

/** The drift's spot at its progress. @param {Chute} st */
function driftPlace(st) {
  const n = nominalAt(st.s);
  if (!st.locked) { st.x = n.x + st.ox; st.z = n.z + st.oz; }
  else {
    const k = smoother((st.s - LOCK) / (D - LOCK));
    st.x = n.x + st.ox * (1 - k) + (st.spot.x - TARGET.x) * k;
    st.z = n.z + st.oz * (1 - k) + (st.spot.z - TARGET.z) * k;
  }
  st.y = n.y;
}

/** Put her straight on the end of what she was doing. @param {Chute} st @param {XZ[]} taken @param {string[]} ev */
function place(st, taken, ev) {
  if (st.kind !== 'jump') { const to = st.kind === 'up' ? ARRIVE_C : padLanding(); st.x = to.x; st.z = to.z; st.y = st.kind === 'up' ? CHUTE.cloudY : 0; st.phase = 'done'; st.placed = true; ev.push('arrive'); return ev; }
  if (st.phase === 'done') return ev;
  if (!st.locked) { st.spot = chooseSpot(st, taken); st.locked = true; }
  if (st.phase === 'run' || st.phase === 'leap' || st.phase === 'drift') ev.push('land');
  st.x = st.spot.x; st.z = st.spot.z; st.y = 0; st.s = D; st.open = 0; st.phase = 'done'; st.placed = true;
  ev.push('out');
  return ev;
}

/** One frame. `aim` is the stick (world x, z; null when untouched); `taken` the other cat's spot and landing. Returns this frame's events:
 * 'pop', 'ring:N', 'open', 'land', 'out', 'arrive'. @param {Chute} st @param {unknown} dt @param {XZ | null} [aim] @param {XZ[]} [taken] @returns {string[]} */
export function stepChute(st, dt, aim = null, taken = []) {
  /** @type {string[]} */ const ev = [];
  if (st.phase === 'done') return ev;
  let d = Math.max(0, num(dt));
  if (st.reduced || d >= CHUTE.hitchSec) return place(st, taken, ev);
  if (st.kind !== 'jump') { st.t += d; spiral(st); if (/** @type {Phase} */ (st.phase) === 'done') ev.push('arrive'); return ev; }
  if (st.phase === 'run') {
    const dist = Math.hypot(STEP_EDGE.x - st.x0, STEP_EDGE.z - st.z0), T = CHUTE.runSec + dist / CHUTE.runSpeed;
    st.t += d;
    const u = clamp(st.t / T, 0, 1);
    const px = st.x, pz = st.z;
    st.x = st.x0 + (STEP_EDGE.x - st.x0) * u; st.z = st.z0 + (STEP_EDGE.z - st.z0) * u;
    head(st, st.x - px, st.z - pz);
    if (u < 1) return ev;
    d = st.t - T; st.t = 0; st.phase = 'leap'; st.hx = 1; st.hz = 0;
  }
  if (st.phase === 'leap') {
    st.t += d;
    const u = clamp(st.t / CHUTE.leapSec, 0, 1);
    st.x = STEP_EDGE.x + CHUTE.leapOut * u; st.z = STEP_EDGE.z;
    st.y = CHUTE.cloudY + CHUTE.leapRise * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (u < 0.625 ? 1 : 1 - (u - 0.625) / 0.375) - CHUTE.leapDrop * u * u;
    if (u < 1) return ev;
    d = st.t - CHUTE.leapSec; st.t = 0; st.phase = 'drift'; ev.push('pop');
  }
  if (st.phase === 'drift') {
    const prev = [st.x, st.y, st.z];
    // the stick: the offset follows it, rate-limited, inside the column; it freezes once the landing is chosen
    if (!st.locked) {
      const a = aim && Number.isFinite(aim.x) && Number.isFinite(aim.z) ? aim : null;
      const al = a ? Math.min(1, Math.hypot(a.x, a.z)) : 0;
      const ax = a && al > 0 ? (a.x / Math.hypot(a.x, a.z)) * al : 0, az = a && al > 0 ? (a.z / Math.hypot(a.x, a.z)) * al : 0;
      st.vx = ax * CHUTE.steerRate; st.vz = az * CHUTE.steerRate;
      st.ox += st.vx * d; st.oz += st.vz * d;
    } else { st.vx = 0; st.vz = 0; }
    const rate = st.swoop > 0 ? CHUTE.swoopRate : 1;
    const wasSwoop = st.swoop > 0;
    st.swoop = Math.max(0, st.swoop - d);
    if (wasSwoop && st.swoop === 0) ev.push('open');
    const s0 = st.s;
    st.s = Math.min(D, st.s + d * rate);
    if (!st.locked) {
      const w = columnAt(st.s), l = Math.hypot(st.ox, st.oz);
      if (l > w) { st.ox *= w / l; st.oz *= w / l; }
      if (st.s >= LOCK) { st.spot = chooseSpot(st, taken); st.locked = true; }
    }
    driftPlace(st);
    head(st, st.x - prev[0], st.z - prev[2]);
    st.open = st.swoop > 0 ? 0.3 : clamp(st.s / CHUTE.popSec, 0, 1);
    RINGS.forEach((r, i) => { if (!st.rings[i] && segDist(r, prev, [st.x, st.y, st.z]) < CHUTE.ringR) { st.rings[i] = true; ev.push(`ring:${i}`); } });
    if (s0 < D && st.s >= D) { st.x = st.spot.x; st.z = st.spot.z; st.y = 0; st.phase = 'land'; st.t = 0; ev.push('land'); }
    return ev;
  }
  if (st.phase === 'land') {
    st.t += d; st.open = 1 - clamp(st.t / CHUTE.landSec, 0, 1);
    if (st.t >= CHUTE.landSec) { st.t = 0; st.phase = 'wriggle'; }
    return ev;
  }
  if (st.phase === 'wriggle') {
    st.t += d; st.open = 0;
    if (st.t >= CHUTE.wriggleSec) { st.phase = 'done'; ev.push('out'); }
  }
  return ev;
}

/** Which circle of the target a landing spot is in (0 the middle, 1, 2), or -1 off it. @param {XZ} p */
export function circleOf(p) {
  const r = Math.hypot(p.x - TARGET.x, p.z - TARGET.z);
  return r <= 0.6 ? 0 : r <= 1.2 ? 1 : r <= 1.8 ? 2 : -1;
}

/** The facing for a cat's rotation.y (the walk's own: atan2(ux, uz) + PI). @param {Chute} st */
export const yawOf = (st) => Math.atan2(st.hx, st.hz) + Math.PI;
