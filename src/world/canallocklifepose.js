// =============================================================================
// CANAL LOCK (slice 2: life). THE LIFE'S POSES: where the ducks, the heron, Tansy and the keeper are at any moment, as pure functions of one clock T (and the cat's spot), read from
// canallocklifeplan.js alone (never copying its numbers). No THREE, no clock, no Math.random: a creature's pace and pauses come from its own index. Under reduced motion T stays at STILL_T.
// Nothing here chases, startles or blocks the cat; nobody is ever in danger and nobody is solid. North is -z; a creature faces +z at yaw 0. The spec's respect section binds: our own invention, no words.
// =============================================================================
import * as L from './canallocklifeplan.js';

/** The clock the life holds at under reduced motion (a seeded still frame: everyone mid-pause on their spot). */
export const STILL_T = 0;
/** How near the cat must be for each creature to notice her (metres), and how they answer. All gentle: a look, a freeze, a wave. */
export const NEAR = Object.freeze({ duck: 5, heron: 7, tansy: 6, keeper: 8, sound: 14 });
const SPEED = Object.freeze({ duck: 0.35, tansy: 0.5, keeper: 0.7 });
const PAUSE = Object.freeze({ duck: 2.5, tansy: 4, keeper: 3 });

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ x: number, z: number, yaw: number, moving: boolean, near: boolean, d: number }} Pose */
/** @typedef {Pose & { sway: number, freeze: number }} HeronPose */
/** @typedef {Pose & { tail: number }} TansyPose */
/** @typedef {Pose & { wave: number }} KeeperPose */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const yawTo = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.atan2(b.x - a.x, b.z - a.z);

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
/** Duck i at T: a short paddle about her bank, each on her own rhythm; within 5 m she turns her head to the cat and stays on her spot. */
export function duckPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose} */ out = fresh()) {
  const D = L.DUCKS[i];
  walkLoop(D.spot, D.route, SPEED.duck, PAUSE.duck + (i % 3) * 0.7, T, i * 5.3, out);
  return notice(out, cat, NEAR.duck, false);
}
/** The heron at T: she stands on her bank (a slow weight-shift, `sway`), and freezes still, head low, as the cat passes within 7 m (`freeze` 0 to 1). */
export function heronPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {HeronPose} */ out = { ...fresh(), sway: 0, freeze: 0 }) {
  out.x = L.HERON.x; out.z = L.HERON.z; out.moving = false;
  out.d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.near = out.d <= NEAR.heron;
  out.freeze = out.near ? 1 - clamp01((out.d - 2) / (NEAR.heron - 2)) * 0.5 : 0;
  out.sway = out.near ? 0 : Math.sin(T * 0.35) * 0.04;
  out.yaw = cat && out.near ? yawTo(out, cat) + Math.PI / 2 : -Math.PI / 2; // she stands side-on to the water, looking along it
  return out;
}
/** Tansy at T: a short wander about the cottage's garden gate; within 6 m she turns to the cat and stands with her tail up (`tail` 0 to 1). */
export function tansyPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {TansyPose} */ out = { ...fresh(), tail: 0 }) {
  walkLoop(L.TANSY.spot, L.TANSY.route, SPEED.tansy, PAUSE.tansy, T, 0, out);
  notice(out, cat, NEAR.tansy, true);
  out.tail = out.near ? 1 : out.moving ? 0.5 : 0.25;
  return out;
}
/** The keeper at T: a short walk from the cottage door toward the lock and back; within 8 m she stops, faces the cat and lifts a hand (`wave` 0 to 1, a slow raise). */
export function keeperPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {KeeperPose} */ out = { ...fresh(), wave: 0 }) {
  walkLoop(L.KEEPER.spot, L.KEEPER.route, SPEED.keeper, PAUSE.keeper, T, 0, out);
  notice(out, cat, NEAR.keeper, true);
  out.wave = out.near ? 0.5 + 0.5 * Math.sin(T * 3) : 0;
  return out;
}
/** How loud each sound spot is for a cat at `cat` (0 to 1, a smooth fall to nothing at 14 m), in the plan's order: the weir, the lock, the cottage garden, the boatyard, the swing bridge. Existing sounds only: the ambient layers read this. */
export function soundMix(/** @type {XZ | undefined} */ cat) {
  return L.SOUND_SPOTS.map((s) => { if (!cat) return 0; const k = 1 - clamp01(Math.hypot(cat.x - s.x, cat.z - s.z) / NEAR.sound); return k * k * (3 - 2 * k); });
}
