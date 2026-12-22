// =============================================================================
// HIMALAYAN TRAIL (slice 2: life). WHERE EVERY ANIMAL IS, as pure functions of one clock (no THREE, no random, no wall clock). The yak calf stands at its shed, strolls its short route toward the
// bridge's east end and back; its mother grazes in the pen, off the trail; the snow leopard cub sits on a far crag while she is at the lookout bench. The places come from himalayantraillifeplan.js.
// The calf follows nobody in this slice (leading it is the job, a later slice). Part of the lazy stage (himalayantrailstageb.js).
// =============================================================================

import * as L from './himalayantraillifeplan.js';
import * as P from './himalayantrailplan.js';

/** The clock's reading under reduced motion: the calf at its shed, its mother at her first spot. */
export const STILL_T = 0;

/** How near (metres) each animal notices the cat, and how near she is offered the hello. */
export const NOTICE = Object.freeze({ calf: 6, mother: 7 });
export const REACH = Object.freeze({ calf: 3, mother: 3 });
/** The calf's clock stops while the cat is this close, so it waits politely and never walks through her. */
export const CALF_WAITS_M = 1.6;

/** The calf's round: rests at the shed, walks its route, looks down the trail, walks back. Seconds and m/s. */
export const CALF_WALK = Object.freeze({ restS: 30, lookS: 12, speed: 0.5 });

const route = L.CALF_ROUTE;
const legs = route.slice(1).map((b, i) => Math.hypot(b.x - route[i].x, b.z - route[i].z));
export const ROUTE_LEN = legs.reduce((a, b) => a + b, 0);
const walkS = ROUTE_LEN / CALF_WALK.speed;
export const CALF_PERIOD = CALF_WALK.restS + walkS + CALF_WALK.lookS + walkS;

/** The yaw (the game's +z-facing convention) from (x, z) toward (tx, tz). */
export const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z);

/** @typedef {{ x: number, y: number, z: number, yaw: number, head: number, walking: boolean }} Pose head: -1 grazing, 0 level, 1 lifted */
export const newPose = () => /** @type {Pose} */ ({ x: 0, y: 0, z: 0, yaw: 0, head: 0, walking: false });

/** The point `d` metres along the calf's route, and the way it runs there. */
function along(/** @type {number} */ d, /** @type {Pose} */ o) {
  let left = Math.max(0, Math.min(ROUTE_LEN, d)), i = 0;
  while (i < legs.length - 1 && left > legs[i]) left -= legs[i++];
  const a = route[i], b = route[i + 1], f = left / legs[i];
  o.x = a.x + (b.x - a.x) * f;
  o.z = a.z + (b.z - a.z) * f;
  return yawTo(a.x, a.z, b.x, b.z);
}

/** The calf at time `t` of its own clock. It turns its head (and, standing, itself) to a cat within NOTICE.calf; `t` alone says where it is. */
export function calfPose(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {Pose} */ o) {
  const { restS, lookS, speed } = CALF_WALK;
  let u = ((t % CALF_PERIOD) + CALF_PERIOD) % CALF_PERIOD;
  o.walking = false;
  o.head = 0;
  if (u < restS) {
    along(0, o);
    o.yaw = yawTo(o.x, o.z, route[1].x, route[1].z);
  } else if ((u -= restS) < walkS) {
    o.yaw = along(u * speed, o);
    o.walking = true;
  } else if ((u -= walkS) < lookS) {
    along(ROUTE_LEN, o);
    o.yaw = yawTo(o.x, o.z, P.BRIDGE.fromX, P.BRIDGE.z); // it looks across the bridge
  } else {
    o.yaw = along(ROUTE_LEN - (u - lookS) * speed, o) + Math.PI;
    o.walking = true;
  }
  o.y = P.HIMALAYANTRAIL_GROUND.y(o.x, o.z);
  if (cat && Math.hypot(cat.x - o.x, cat.z - o.z) < NOTICE.calf) {
    o.head = 1;
    if (!o.walking) o.yaw = yawTo(o.x, o.z, cat.x, cat.z);
  }
  return o;
}

/** The mother's three grazing spots, all inside the pen and north of the trail that crosses it. */
export const GRAZE = Object.freeze([
  Object.freeze({ x: L.MOTHER_SPOT.x + 1.2, z: L.MOTHER_SPOT.z - 1.8 }),
  Object.freeze({ x: L.MOTHER_SPOT.x + 2.6, z: L.MOTHER_SPOT.z - 1.1 }),
  Object.freeze({ x: L.MOTHER_SPOT.x + 2.4, z: L.MOTHER_SPOT.z - 2.0 }),
]);
const GRAZE_S = 16, STEP_S = 5; // at each spot: graze, then a slow few steps to the next

export function motherPose(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {Pose} */ o) {
  const slot = GRAZE_S + STEP_S, n = GRAZE.length;
  const u = ((t % (slot * n)) + slot * n) % (slot * n), i = Math.floor(u / slot), v = u - i * slot;
  const a = GRAZE[i], b = GRAZE[(i + 1) % n];
  const f = v < GRAZE_S ? 0 : (v - GRAZE_S) / STEP_S;
  o.x = a.x + (b.x - a.x) * f;
  o.z = a.z + (b.z - a.z) * f;
  o.walking = f > 0;
  o.yaw = o.walking ? yawTo(a.x, a.z, b.x, b.z) : -0.9; // standing, she faces the trail side on
  o.head = o.walking ? 0 : -1;
  o.y = P.HIMALAYANTRAIL_GROUND.y(o.x, o.z);
  if (cat && Math.hypot(cat.x - o.x, cat.z - o.z) < NOTICE.mother) {
    o.head = 1;
    if (!o.walking) o.yaw = yawTo(o.x, o.z, cat.x, cat.z) * 0.6 - 0.36; // she turns part of the way
  }
  return o;
}

/** The far crag, north over the gorge: a rock no path goes near. `top` is where the cub sits. */
export const CRAG = Object.freeze({ x: -5.5, z: -27, r: 2.6, top: 5.8 });
/** How near the bench she must stand, and how long the cub stays. */
export const CUB = Object.freeze({ benchR: 3, stayS: 24, fadeS: 2 });
export const atBench = (/** @type {{ x: number, z: number } | undefined} */ cat) => !!cat && Math.hypot(cat.x - P.WEST_RIM.bench.x, cat.z - P.WEST_RIM.bench.z) <= CUB.benchR;
/** How much of the cub shows (0 to 1), `since` seconds after she came to the bench. */
export const cubShown = (/** @type {number} */ since) => Math.max(0, Math.min(1, since / CUB.fadeS, (CUB.stayS - since) / CUB.fadeS));

/** Each sound spot's existing sound, how often it sounds, how loud and how near she must be. */
export const SOUND_OF = Object.freeze(/** @type {Record<string, { call: string, period: number, volume: number, hear: number }>} */ ({
  stove: { call: 'tick', period: 1.7, volume: 0.9, hear: 6 },
  'bridge-creak': { call: 'creak', period: 5, volume: 0.6, hear: 9 },
  'calf-call': { call: 'moo', period: 17, volume: 0.3, hear: 9 },
  'wind-foot': { call: 'zoomWind', period: 6, volume: 1, hear: 9 },
}));
