// The balloon view's flight plan (?balloonview=1): where the basket is, which way the cat looks and how white the cloud is, at
// each moment of a trip. Pure numbers: no THREE, no DOM, so the tests can drive it. Two kinds of place: the landscape map's land
// (scene units, src/worldwalk/landscape/land.js) and the stop's own world (its metres, round the balloon's landing spot).
//
// Out: lift-off beside the Fairground (LIFT), a drift west over her home lands, the Gorge, the Moor, the river and the Pines (DRIFT),
// into a bank of cloud over the forest (CLOUD_MIN, longer while the world still loads), then out above the stop's own world (LAND).
// Home, the same way and shorter: up out of the world (RISE), the cloud (HOME_CLOUD), down over the land to the Fairground (GLIDE).

export const LIFT = 4, DRIFT = 14, CLOUD_MIN = 2, LAND = 6; // seconds
export const RISE = 3, HOME_CLOUD = 1.2, GLIDE = 6.5;
export const OUT_SECS = LIFT + DRIFT + CLOUD_MIN + LAND; // 26 s, when the world is ready in time
export const HOME_SECS = RISE + HOME_CLOUD + GLIDE; // 10.7 s
export const CRUISE = 18; // the drift's height over the sea, scene units (the ranges' tops stand about 14)
export const CLEAR = 8; // and never nearer the land than this
export const EYE = 1.5; // the cat's eye over the basket's floor (the cat rig is about 0.95 tall)
const SPEED = 8; // scene units a second while drifting
const LOOK = 20; // how far along the way the cat looks
const TO_CLOUD = 1.8; // seconds of thickening before the drift ends

/** The way, scene units: from the Fairground's south side north-west past the Rooftops and the Gorge, west over the Moor, the Pines
 * and the river to the hills of the west, where the cloud bank stands. (src/mapregions.js: the places are its PLACES / 10.) */
export const ROUTE = Object.freeze([[266, 136], [258, 120], [240, 108], [212, 102], [184, 106], [158, 104], [132, 100], [108, 102], [84, 100], [60, 98]]);
/** Where the cloud bank stands (over the forest beyond the Pines) and where the home glide comes out of the cloud. */
export const BANK = Object.freeze({ x: 142, z: 98 });
export const HOME_FROM = 74; // along the way: over the Moor, west of the Gorge
export const FAIR = Object.freeze({ x: 262, z: 123 }); // the Fairground's plaza (home: she comes down looking at it)

const LENGTHS = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
export const ROUTE_LEN = LENGTHS.reduce((a, b) => a + b, 0);

export const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
export const smooth = (/** @type {number} */ v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const easeOut = (/** @type {number} */ v) => 1 - (1 - clamp01(v)) ** 3;
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
const RAD = Math.PI / 180;

/** The point `s` along the way (held at its ends). @returns {[number, number]} */
export function along(/** @type {number} */ s) {
  let d = Math.min(ROUTE_LEN, Math.max(0, s));
  for (let i = 0; i < LENGTHS.length; i++) {
    if (d <= LENGTHS[i] || i === LENGTHS.length - 1) {
      const k = LENGTHS[i] ? Math.min(1, d / LENGTHS[i]) : 0, a = ROUTE[i], b = ROUTE[i + 1];
      return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    }
    d -= LENGTHS[i];
  }
  return [ROUTE[ROUTE.length - 1][0], ROUTE[ROUTE.length - 1][1]];
}
/** The yaw (three.js: 0 looks toward -z) of a look from (x, z) toward (tx, tz). */
export const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(-(tx - x), -(tz - z));

/** @typedef {{ x: number, y: number, z: number, yaw: number, pitch: number, white: number, s: number }} LandPose a pose over the land (scene units) */
/** @typedef {{ dx: number, dy: number, dz: number, yaw: number, pitch: number, white: number }} WorldPose a pose in the stop's world, round the landing spot */

/** The basket's height over the land at `s`: CRUISE, and never nearer the land (or a peak just ahead) than CLEAR. */
function cruiseAt(/** @type {number} */ s, /** @type {(x: number, z: number) => number} */ ground) {
  let top = -9;
  for (const ds of [0, 6, 12]) { const [x, z] = along(s + ds); top = Math.max(top, ground(x, z)); }
  return Math.max(CRUISE, top + CLEAR);
}

/**
 * Out, over the land: t seconds since lift-off (lift, drift, and on into the cloud, where it holds at the way's end).
 * @param {number} t @param {(x: number, z: number) => number} ground the land's height
 * @returns {LandPose}
 */
export function outPose(t, ground) {
  const lift = clamp01(t / LIFT);
  const s = t < LIFT ? 4 * lift * lift : 4 + (t - LIFT) * SPEED; // (a slow start: the basket leaves the ground before it drifts)
  const [x, z] = along(s), [lx, lz] = along(s + LOOK);
  const floor = ground(ROUTE[0][0], ROUTE[0][1]) + EYE;
  const y = lerp(floor, cruiseAt(s, ground), smooth(lift * 1.05)) + (t > LIFT ? 0.6 * Math.sin((t - LIFT) * 0.7) : 0);
  const cloud = t - (LIFT + DRIFT - TO_CLOUD);
  const pitch = (t < LIFT ? lerp(-3, -27, smooth(lift)) : -27 + 3 * Math.sin((t - LIFT) * 0.45)) * (1 - 0.6 * smooth(cloud / TO_CLOUD)) * RAD;
  return { x, y, z, yaw: yawTo(x, z, lx, lz), pitch, white: smooth(cloud / (TO_CLOUD + 0.6)), s };
}

/** Out, the landing in the stop's world: k from 0 (just out of the cloud, high and a little behind) to 1 (down by the spot). @returns {WorldPose} */
export function landingPose(/** @type {number} */ k) {
  const e = smooth(k), down = 1 - (0.35 * e + 0.65 * (1 - (1 - clamp01(k)) ** 2)); // (an even sink, slowing for the touch)
  return { dx: 0, dy: EYE + 27 * down, dz: -20 * down, yaw: Math.PI, pitch: lerp(-42, -9, e) * RAD, white: 1 - smooth(k / 0.17) };
}

/** Home, up out of the stop's world: k from 0 (in the basket on the ground) to 1 (high, into the cloud). @returns {WorldPose} */
export function risePose(/** @type {number} */ k) {
  const e = smooth(k);
  return { dx: 0, dy: EYE + 22 * e * e, dz: 9 * e, yaw: Math.PI, pitch: lerp(-8, -30, e) * RAD, white: smooth((k - 0.55) / 0.45) };
}

/** Home, down over the land: g seconds since the cloud thinned, from HOME_FROM along the way back to the Fairground. @returns {LandPose} */
export function homePose(/** @type {number} */ g, /** @type {(x: number, z: number) => number} */ ground) {
  const k = clamp01(g / GLIDE), e = 0.6 * smooth(k) + 0.4 * easeOut(k); // (gets going out of the cloud, slows for the touch)
  const s = HOME_FROM * (1 - e), [x, z] = along(s), [lx, lz] = along(s - LOOK);
  const floor = ground(ROUTE[0][0], ROUTE[0][1]) + EYE + 1.2;
  const y = lerp(cruiseAt(s, ground), floor, smooth((k - 0.15) / 0.85));
  const ahead = yawTo(x, z, lx, lz), fair = yawTo(x, z, FAIR.x, FAIR.z), turn = smooth((k - 0.55) / 0.45);
  const yaw = ahead + Math.atan2(Math.sin(fair - ahead), Math.cos(fair - ahead)) * turn; // (the last of the way: she looks at the Fairground)
  return { x, y, z, yaw, pitch: lerp(-27, -7, smooth((k - 0.3) / 0.7)) * RAD, white: 1 - smooth(g / 1.3), s };
}

/**
 * The phase of a trip out at t, with the world ready at `readyAt` (seconds; Infinity while it loads): the cloud lasts until it is.
 * @returns {{ phase: 'lift' | 'drift' | 'cloud' | 'land' | 'done', k: number }}
 */
export function outPhase(/** @type {number} */ t, /** @type {number} */ readyAt) {
  if (t < LIFT) return { phase: 'lift', k: t / LIFT };
  if (t < LIFT + DRIFT) return { phase: 'drift', k: (t - LIFT) / DRIFT };
  const landAt = Math.max(LIFT + DRIFT + CLOUD_MIN, readyAt);
  if (t < landAt) return { phase: 'cloud', k: 0 };
  if (t < landAt + LAND) return { phase: 'land', k: (t - landAt) / LAND };
  return { phase: 'done', k: 1 };
}

/** The phase of a trip home at t. @returns {{ phase: 'rise' | 'cloud' | 'glide' | 'done', k: number }} */
export function homePhase(/** @type {number} */ t) {
  if (t < RISE) return { phase: 'rise', k: t / RISE };
  if (t < RISE + HOME_CLOUD) return { phase: 'cloud', k: (t - RISE) / HOME_CLOUD };
  if (t < HOME_SECS) return { phase: 'glide', k: (t - RISE - HOME_CLOUD) / GLIDE };
  return { phase: 'done', k: 1 };
}
