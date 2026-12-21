// =============================================================================
// FJORD HARBOUR (slice 2: life). THE LIFE'S POSES: where the gulls, the dipper and the otter are at any moment, as pure functions of one clock T (and the cat's spot), read from
// fjordlifeplan.js alone (never copying its numbers). No THREE, no clock, no Math.random: a creature's pace and pauses come from its own index. Under reduced motion T stays at STILL_T.
// Nothing here chases, startles or blocks the cat; nobody is ever in danger and nobody is solid. North is -z; a creature faces +z at yaw 0. The spec's respect section binds: animals only, no words.
// =============================================================================
import * as L from './fjordlifeplan.js';

/** The clock the life holds at under reduced motion (everyone mid-pause on their spot). */
export const STILL_T = 0;
/** How near the cat must be for each creature to notice her (metres), and how they answer. All gentle: a look, a ruffle, a lifted paw. `sound` is the reach of a sound spot. */
export const NEAR = Object.freeze({ gull: 6, ruffle: 2.5, dipper: 4, otter: 6, sound: 14 });
const SPEED = Object.freeze({ gull: 0.3, dipper: 0.6, otter: 0.5 });
const PAUSE = Object.freeze({ gull: 3, dipper: 1.4, otter: 4 });
const NORTH = Math.PI; // yaw that faces -z: out over the water

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ x: number, z: number, yaw: number, moving: boolean, near: boolean, d: number }} Pose */
/** @typedef {Pose & { y: number, ruffle: number }} PerchPose */
/** @typedef {Pose & { bob: number }} DipperPose */
/** @typedef {Pose & { paw: number }} OtterPose */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const yawTo = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.atan2(b.x - a.x, b.z - a.z);
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

/** One creature on its loop (spot, then the route's points, then back along them, a pause at each end): a pure function of T, offset by `phase` seconds. Writes into `out`. */
export function walkLoop(/** @type {XZ} */ spot, /** @type {readonly XZ[]} */ route, /** @type {number} */ speed, /** @type {number} */ pause, /** @type {number} */ T, /** @type {number} */ phase, /** @type {Pose} */ out) {
  const pts = [spot, ...route, ...route.slice(0, -1).reverse()]; // a closed loop: spot, a, b, a, (spot)
  const legs = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return { p, q, len: Math.hypot(q.x - p.x, q.z - p.z) }; });
  const walkT = (/** @type {{ len: number }} */ g) => g.len / speed;
  const round = legs.reduce((s, g) => s + walkT(g) + pause, 0);
  let t = (((T + phase) % round) + round) % round;
  for (const g of legs) {
    const w = walkT(g);
    if (t < pause) { out.x = g.p.x; out.z = g.p.z; out.moving = false; out.yaw = g.len > 0 ? yawTo(g.p, g.q) : 0; return out; }
    t -= pause;
    if (t < w) { const k = w ? t / w : 0; out.x = g.p.x + (g.q.x - g.p.x) * k; out.z = g.p.z + (g.q.z - g.p.z) * k; out.moving = true; out.yaw = yawTo(g.p, g.q); return out; }
    t -= w;
  }
  out.x = spot.x; out.z = spot.z; out.moving = false;
  return out;
}
const fresh = () => /** @type {Pose} */ ({ x: 0, z: 0, yaw: 0, moving: false, near: false, d: Infinity });
function notice(/** @type {Pose} */ out, /** @type {XZ | undefined} */ cat, /** @type {number} */ r, /** @type {boolean} */ stopHere) {
  out.d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.near = out.d <= r;
  if (out.near && cat) { out.yaw = yawTo(out, cat); if (stopHere) out.moving = false; }
  return out;
}

/** The gull on rack i at T: she sits on the crossbar looking out over the water, turning her head a little now and then; within 6 m she looks at the cat, within 2.5 m she ruffles her wings (`ruffle` 0 to 1). She never flies off. */
export function rackGullPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {PerchPose} */ out = { ...fresh(), y: 0, ruffle: 0 }) {
  const G = L.RACK_GULLS[i];
  out.x = G.spot.x; out.z = G.spot.z; out.y = G.perch; out.moving = false;
  const rest = NORTH + Math.sin(T * 0.3 + i * 2.1) * 0.5;
  out.yaw = rest;
  notice(out, cat, NEAR.gull, false);
  if (out.near) out.yaw = turn(rest, out.yaw, 0.9);
  out.ruffle = out.d <= NEAR.ruffle ? 0.5 + 0.5 * Math.sin(T * 6 + i) : 0;
  return out;
}
/** Shore gull i at T: a slow stroll along the east shore path with a pause at each end; within 6 m she stops and faces the cat. */
export function shoreGullPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose} */ out = fresh()) {
  const G = L.SHORE_GULLS[i];
  walkLoop(G.spot, G.route, SPEED.gull, PAUSE.gull + i * 1.3, T, i * 7.1, out);
  return notice(out, cat, NEAR.gull, true);
}
/** The dipper at T: it hops between its stones and bobs where it stops (`bob` 0 to 1, a quick knee-bend); within 4 m it keeps bobbing, faster, and faces the cat. */
export function dipperPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {DipperPose} */ out = { ...fresh(), bob: 0 }) {
  walkLoop(L.DIPPER.spot, L.DIPPER.route, SPEED.dipper, PAUSE.dipper, T, 0, out);
  notice(out, cat, NEAR.dipper, true);
  out.bob = out.moving ? 0 : Math.abs(Math.sin(T * (out.near ? 7 : 4.5)));
  return out;
}
/** The otter at T: a short stroll from the boathouse door along the lane and back; within 6 m she stops, faces the cat and lifts a paw (`paw` 0 to 1, a slow raise). */
export function otterPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {OtterPose} */ out = { ...fresh(), paw: 0 }) {
  walkLoop(L.OTTER.spot, L.OTTER.route, SPEED.otter, PAUSE.otter, T, 0, out);
  notice(out, cat, NEAR.otter, true);
  out.paw = out.near ? 0.5 + 0.5 * Math.sin(T * 3) : 0;
  return out;
}
/** How loud each sound spot is for a cat at `cat` (0 to 1, a smooth fall to nothing at 14 m), in the plan's order. Existing sounds only: the ambient layers read this. */
export function soundMix(/** @type {XZ | undefined} */ cat) {
  return L.SOUND_SPOTS.map((s) => { if (!cat) return 0; const k = 1 - clamp01(Math.hypot(cat.x - s.x, cat.z - s.z) / NEAR.sound); return k * k * (3 - 2 * k); });
}
