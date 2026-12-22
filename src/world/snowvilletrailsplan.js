// =============================================================================
// SNOWVILLE'S SKI HILL: THE TRAIL TABLE (cat ski area, slices 3 and 4; behind ?skihill=1). Three more ways down the hill beside today's Bunny Run (which keeps its own numbers, plan and rack in
// snowvilleskisplan.js and is not touched): the MEADOW WAY (green, a circle: wide west zigzags, the gentlest), the FIR TWIST (blue, a square: tight turns east of the lift) and HOP HILL (red, a diamond:
// three bumps and one tiny jump, far east). Each is a row of one table (path, speed limits, gates, bumps, the jump, the sign at its top); the live (snowvilletrailslive.js) skis whichever row she chose.
// Pure (no THREE, no clock, no random number, no ground: the drawing and the live add the snow's height). North is -z, metres. Nothing is saved. Nothing here can fail a run: a missed gate does
// nothing, a bump taken wide is a soft tumble that only slows her to the slowest speed, and every run ends at its foot (the slowest speed still gets there, see the test's end times).
// =============================================================================
import { SPECS, pathLength, posAt } from './pathride.js';

const f = Object.freeze;
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** Corner cutting: each round replaces every corner by two points a quarter of the way along its sides. @param {number[][]} pts @param {number} rounds */
function chaikin(pts, rounds) {
  let p = pts;
  for (let k = 0; k < rounds; k++) {
    const q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1]; q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]); }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

export const GATE_COUNT = 6;
export const GATE_TOL = 0.95; // a gate is two stakes 2 x TOL apart; she clears it gliding through, her lateral place within TOL of its middle
export const GATE_C = 1.1; // the gates alternate right and left of the line by this much (inside every lane, outside the line itself)
export const TRAIL_REACH = 3.4; // she may choose a trail this near its sign (generous, from any side)
export const FINISH = 0.05; // the run is over within this many metres of its end
export const TUMBLE_LAT = 1.45; // a bump or the jump taken this far off the middle is a soft tumble (Hop Hill only)
export const HOP_HEIGHT = 0.4; // the tiny jump: this much of her drawn height
export const HOP_LENGTH = 3.2; // metres of the run she is in the air for
export const SKIS = f({ lift: /** @type {number} */ (0.04) }); // her feet above the snow (as the Bunny Run's)
export const SIGN_BACK = 3.6; // the sign stands this far up the hill from the trail's first point

/** @typedef {{ readonly id: string, readonly vMin: number, readonly vMax: number, readonly laneHalf: number, readonly loop: boolean, readonly bumpers: boolean, readonly accel: number, readonly ease: number, readonly latSpeed: number, readonly stops?: readonly { readonly name?: string | null, readonly s: number, readonly dwell?: number }[] }} TrailSpec */
/** @param {{ id: string, vMin: number, vMax: number, laneHalf: number }} o @returns {TrailSpec} */
const spec = (o) => f({ ...SPECS.sled, loop: false, bumpers: false, accel: 2.0, ease: 0.6, latSpeed: 3.2, ...o });

/**
 * One trail's row. `bumpsAt` and `jumpAt` are fractions of its length.
 * @param {{ id: string, kind: 'green' | 'blue' | 'red', shape: 'circle' | 'square' | 'diamond', hex: number, ctrl: number[][], rounds: number, spec: TrailSpec, bumpsAt?: number[], jumpAt?: number }} o
 */
function makeTrail(o) {
  const path = f(chaikin(o.ctrl, o.rounds).map(([x, z]) => f({ x: r2(x), z: r2(z) })));
  const len = r2(pathLength(path, false));
  /** @param {number} s @param {number} [lat] */
  const at = (s, lat = 0) => posAt(path, s, lat, false);
  const gates = f(Array.from({ length: GATE_COUNT }, (_, i) => {
    const s = ((i + 1.2) / (GATE_COUNT + 1.6)) * len;
    const lat = (i % 2 ? -1 : 1) * GATE_C;
    const p = at(s, lat);
    return f({ i, s: r2(s), lat, x: r2(p.x), z: r2(p.z), heading: r2(p.heading) });
  }));
  const bumps = f((o.bumpsAt ?? []).map((fr) => f({ s: r2(fr * len), a: 1.2, b: o.spec.laneHalf, h: 0.38 })));
  const jumpS = o.jumpAt ? r2(o.jumpAt * len) : null;
  const ramp = jumpS === null ? null : f({ s: r2(jumpS - 1.2), a: 1.6, b: o.spec.laneHalf, h: 0.32 }); // the kicker she takes off from, a little before the hop's start
  const first = at(0);
  const sign = f({ x: r2(first.x), z: r2(first.z - SIGN_BACK) });
  return f({ id: o.id, kind: o.kind, shape: o.shape, hex: o.hex, path, len, spec: o.spec, gates, bumps, jumpS, ramp, sign, start: f({ x: path[0].x, z: path[0].z }), end: f({ x: path[path.length - 1].x, z: path[path.length - 1].z }), at });
}

// The heads stand on the summit flat a few strides apart: the Meadow Way west of the hut, the Fir Twist east of the lift's top cabin, Hop Hill beyond it. Each is cleared of the lift (x 4 to 9.9) and of every other.
export const MEADOW = makeTrail({
  id: 'meadow', kind: 'green', shape: 'circle', hex: 0x3f8a6a, rounds: 2,
  ctrl: [[-5.5, -89.5], [-31, -84], [-7, -77], [-31, -69.5], [-7, -62], [-31, -54.5], [-18, -47], [-20, -44.5]],
  spec: spec({ id: 'meadow', vMin: 1.5, vMax: 3.5, laneHalf: 2.6 }), // the gentlest: wide, slow
});
export const FIR = makeTrail({
  id: 'fir', kind: 'blue', shape: 'square', hex: 0x3f7fc0, rounds: 1,
  ctrl: [[14, -89.5], [26, -83], [14, -76.5], [26, -70], [14, -63.5], [26, -57], [14, -50.5], [19, -44]],
  spec: spec({ id: 'fir', vMin: 2.0, vMax: 4.5, laneHalf: 2.0 }), // tight turns: the corners are cut once only
});
export const HOP = makeTrail({
  id: 'hop', kind: 'red', shape: 'diamond', hex: 0xb8362a, rounds: 2,
  ctrl: [[31, -89.5], [38, -84], [30, -78.5], [38, -73], [30, -67.5], [38, -62], [30, -56.5], [38, -51], [33, -44.5]],
  spec: spec({ id: 'hop', vMin: 2.0, vMax: 5.0, laneHalf: 2.0 }), // nothing goes faster than the Bunny Run's 5.0
  bumpsAt: [0.22, 0.49, 0.75], jumpAt: 0.88,
});
/** The table, easiest first (the order of the board and of the signs). */
export const TRAILS = f([MEADOW, FIR, HOP]);
/** @param {string} id */
export const trailById = (id) => TRAILS.find((t) => t.id === id) ?? null;

// ---- gates, bumps, the jump and the tumble: pure functions of where she is on the run -----------------------------------------------------
/** The gates she clears between two places on the run: the indices whose `s` lies in (prevS, ride.s] and whose lateral place she glided through (checked at the end). @param {(typeof TRAILS)[number]} t @param {number} prevS @param {{ s: number, lat: number }} ride */
export function gatesCleared(t, prevS, ride) {
  const out = [];
  for (const g of t.gates) if (g.s > prevS && g.s <= ride.s && Math.abs(ride.lat - g.lat) <= GATE_TOL) out.push(g.i);
  return out;
}
/** How high a mound is above the snow at `d` metres along and `lat` across it (a soft paraboloid cap; 0 outside). @param {{ a: number, b: number, h: number }} m @param {number} d @param {number} lat */
export const moundAt = (m, d, lat) => m.h * Math.max(0, 1 - (d / m.a) ** 2 - (lat / m.b) ** 2);
/** The height of the bumps and the kicker under her, and the hop above them, at `s` and `lat` of the run. @param {(typeof TRAILS)[number]} t @param {number} s @param {number} lat */
export function liftAt(t, s, lat) {
  let y = 0;
  for (const m of t.bumps) y += moundAt(m, s - m.s, lat);
  if (t.ramp) y += moundAt(t.ramp, s - t.ramp.s, lat);
  if (t.jumpS !== null) y += HOP_HEIGHT * hopShape((s - (t.jumpS - 0.8)) / HOP_LENGTH);
  return y;
}
/** The hop's own arch: 0 before and after, one smooth arch between. @param {number} u */
const hopShape = (u) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));
/** Which obstacle (bump index, or `bumps.length` for the jump) she meets between two places and takes well off the middle: the soft tumble. null when none. @param {(typeof TRAILS)[number]} t @param {number} prevS @param {{ s: number, lat: number }} ride */
export function tumbleAt(t, prevS, ride) {
  if (Math.abs(ride.lat) <= TUMBLE_LAT) return null;
  for (let i = 0; i < t.bumps.length; i++) if (t.bumps[i].s > prevS && t.bumps[i].s <= ride.s) return i;
  if (t.jumpS !== null && t.jumpS > prevS && t.jumpS <= ride.s) return t.bumps.length;
  return null;
}

// ---- the signs and the colliders ----------------------------------------------------------------------------------------------------------
/** What the walk's colliders hold of the trails: the three signs' posts. */
export const trailColliders = () => TRAILS.map((t) => ({ x: t.sign.x, z: t.sign.z, r: 0.4 }));
/** The nearest trail's lane to (x, z): { d: metres past the lane's edge (negative inside it), t: that trail }. The ground tints its lanes by it and the firs keep off them. @param {number} x @param {number} z */
export function nearTrail(x, z) {
  let d = Infinity; /** @type {(typeof TRAILS)[number]} */ let best = TRAILS[0];
  for (const t of TRAILS) for (let i = 0; i + 1 < t.path.length; i++) {
    const a = t.path[i], b = t.path[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z; const L2 = dx * dx + dz * dz;
    const u = L2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)) : 0;
    const e = Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u)) - t.spec.laneHalf;
    if (e < d) { d = e; best = t; }
  }
  return { d, t: best };
}
/** Whether (x, z) is within `pad` of a trail's lane: the firs keep off them. @param {number} x @param {number} z @param {number} pad */
export const onTrail = (x, z, pad) => nearTrail(x, z).d < pad;
