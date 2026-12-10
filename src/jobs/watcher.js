// A sneak step's watcher (pure): a slow, seeded rhythm of facing directions, a
// chin-lift "tell" before each turn, and a fair sight rule (a cone, hides, height,
// stalking, and a short grace). No THREE, no DOM, no Math.random, no Date.now.
import { mulberry32 } from './tools.js';
/** @typedef {import('../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../types/jobs.js').JobCat} JobCat */
/** @typedef {import('../types/jobs.js').XZ} XZ */

export const WATCHER = Object.freeze({
  DEPTH: 7, HALF: 0.7, STALK_SHARE: 0.6, HOLD: Object.freeze([3, 5]), TELL: 0.8, TURN_S: 0.6, GRACE_S: 0.25,
});

const TAU = Math.PI * 2;
const ease = (/** @type {number} */ k) => k * k * (3 - 2 * k);
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

// distance from point (px,pz) to segment (ax,az)-(bx,bz)
function segCircleDist(/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz, /** @type {number} */ px, /** @type {number} */ pz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const k = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(px - (ax + k * dx), pz - (az + k * dz));
}

export function createWatcher(/** @type {{ at: XZ, yaws?: number[], hold?: readonly number[], tell?: number, depth?: number, half?: number, stalkShare?: number, hides?: (XZ & { r: number })[], seed?: number, turn?: number, grace?: number, actor?: undefined }} */ { at, yaws, hold = WATCHER.HOLD, tell = WATCHER.TELL, depth = WATCHER.DEPTH,
  half = WATCHER.HALF, stalkShare = WATCHER.STALK_SHARE, hides = [], seed = 1, turn = WATCHER.TURN_S, grace = WATCHER.GRACE_S }) {
  const list = yaws && yaws.length ? yaws : [0];
  let /** @type {() => number} */ rng, /** @type {number} */ idx, /** @type {number} */ phaseT, /** @type {number} */ holdLen, /** @type {number} */ clock, /** @type {number | null} */ inSince;
  const st = { yaw: 0, telling: false }; // one shared state object, refreshed once per tick

  const draw = () => hold[0] + rng() * (hold[1] - hold[0]);
  function reset() {
    rng = mulberry32(seed >>> 0);
    idx = 0; phaseT = 0; clock = 0; inSince = null;
    holdLen = draw();
    refresh();
  }

  function refresh() {
    const holding = phaseT < holdLen;
    const from = list[idx], to = list[(idx + 1) % list.length];
    let yaw = from;
    if (!holding) yaw = from + wrap(to - from) * ease(Math.min(1, (phaseT - holdLen) / turn));
    st.yaw = yaw;
    st.telling = holding && list.length > 1 && holdLen - phaseT <= tell;
    return st;
  }
  const state = () => st;
  reset();

  function tick(/** @type {number} */ dt) {
    if (dt > 0) {
      clock += dt;
      phaseT += dt;
      while (phaseT >= holdLen + turn) {
        phaseT -= holdLen + turn;
        idx = (idx + 1) % list.length;
        holdLen = draw();
      }
    }
    return refresh();
  }

  // is the cat out of sight for any reason other than the cone
  function hidden(/** @type {JobCat} */ cat) {
    if (cat.high) return true;
    for (const h of hides) {
      if (Math.hypot(cat.x - h.x, cat.z - h.z) < h.r) return true;
      if (segCircleDist(at.x, at.z, cat.x, cat.z, h.x, h.z) < h.r) return true;
    }
    return false;
  }

  const reach = (/** @type {JobCat} */ cat) => (cat.stalking ? depth * stalkShare : depth);

  // geometry only: in the cone now and not hidden
  function visible(/** @type {JobCat} */ cat) {
    if (hidden(cat)) return false;
    const dx = cat.x - at.x, dz = cat.z - at.z, d = Math.hypot(dx, dz);
    if (d > reach(cat)) return false;
    if (d < 1e-6) return true;
    return Math.abs(wrap(Math.atan2(dx, dz) - st.yaw)) <= half;
  }

  // seen only once the cat has stayed in view for `grace` seconds, unbroken
  function sees(/** @type {JobCat} */ cat) {
    if (!visible(cat)) { inSince = null; return false; }
    if (inSince === null) inSince = clock;
    return clock - inSince >= grace - 1e-9;
  }

  return { tick, sees, visible, hidden, reach, reset, state, at, depth, half, tell, hides };
}
