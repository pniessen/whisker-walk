// =============================================================================
// FLOATING MARKET (slice 2: life). THE LIFE'S POSES: where the four sellers, the three cats, the two egrets, the kingfisher and the duck family are at any moment, as pure functions of one clock T (and
// the cat's spot), read from floatingmarketlifeplan.js alone (never copying its numbers). No THREE, no clock, no random number: a creature's pace and pauses come from its own index. Under reduced motion
// T stays at STILL_T, so everyone holds still. Nothing here chases, startles or blocks the cat; nobody is solid and nobody is ever in danger. North is -z; a creature faces +z at yaw 0. The spec's respect
// section binds: no words, no flags, no costume beyond everyday shirts, nothing for sale but what the plan names. The one sound spot (the wind chime) answers with soundMix(): existing layers only.
// =============================================================================
import * as L from './floatingmarketlifeplan.js';
import * as P from './floatingmarketplan.js';

/** The clock the life holds at under reduced motion (everyone mid-pause on their spot, the kingfisher on its post). */
export const STILL_T = 0;
/** How near the cat must be for each one to notice her (metres). All gentle: a wave, a lifted head, a lift and settle, a turned head. */
export const NEAR = Object.freeze({ seller: 7, cat: 5, egret: 4, kingfisher: 5, duck: 5, sound: 14 });
const SPEED = Object.freeze({ farCat: 0.45, duck: 0.3 });
const PAUSE = Object.freeze({ farCat: 5, duck: 3 });
/** The kingfisher's rhythm: it sits on its post, and now and then crosses the canal and comes back (seconds). */
export const KINGFISHER_FLIGHT = Object.freeze({ round: 48, wait: 30, leg: 5.5, rest: 3, arc: 1.3, farZ: P.CANAL.minZ + 0.4 });
/** The duck family: a parent and three ducklings in a line along a lane of water beside the far bank, between the scenery boats. */
export const DUCK_LANE = Object.freeze({ z: P.CANAL.minZ + 0.45, y: 0.06, followGap: 1.4, ducklings: 3 });
const DUCK_SPOT = Object.freeze({ x: L.DUCK_FAMILY.x, z: DUCK_LANE.z });
const DUCK_ROUTE = Object.freeze([Object.freeze({ x: L.DUCK_FAMILY.x + 2, z: DUCK_LANE.z }), Object.freeze({ x: L.DUCK_FAMILY.x + 4, z: DUCK_LANE.z })]);
/** The four sellers' spots and which way each faces her boat (the near bank looks north over the water, the far bank south). */
export const SELLERS = Object.freeze([
  Object.freeze({ id: 'fruit', ...L.FRUIT_SELLER, yaw: Math.PI, shirt: 0x3f8c7a }),
  Object.freeze({ id: 'noodles', ...L.NOODLE_SELLER, yaw: Math.PI, shirt: 0xd9a441 }),
  Object.freeze({ id: 'flowers', ...L.FLOWER_SELLER, yaw: 0, shirt: 0x7fae8c }),
  Object.freeze({ id: 'gran', ...L.GRAN, yaw: 0, shirt: 0xc9694a }),
]);

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ x: number, z: number, yaw: number, moving: boolean, near: boolean, d: number }} Pose */
/** @typedef {Pose & { wave: number, sway: number }} SellerPose */
/** @typedef {Pose & { tail: number, breath: number, head: number }} CatPose */
/** @typedef {Pose & { lift: number }} EgretPose */
/** @typedef {Pose & { y: number, flying: boolean }} KingfisherPose */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const yawTo = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.atan2(b.x - a.x, b.z - a.z);
const fresh = () => /** @type {Pose} */ ({ x: 0, z: 0, yaw: 0, moving: false, near: false, d: Infinity });

/** One creature on its loop (spot, then the route's points, then back along them, a pause at each end): a pure function of T, offset by `phase` seconds. Writes into `out`. */
export function walkLoop(/** @type {XZ} */ spot, /** @type {readonly XZ[]} */ route, /** @type {number} */ speed, /** @type {number} */ pause, /** @type {number} */ T, /** @type {number} */ phase, /** @type {Pose} */ out) {
  const pts = [spot, ...route, ...route.slice(0, -1).reverse()];
  const legs = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return { p, q, len: Math.hypot(q.x - p.x, q.z - p.z) }; });
  const round = legs.reduce((s, g) => s + g.len / speed + pause, 0);
  let t = (((T + phase) % round) + round) % round;
  for (const g of legs) {
    const w = g.len / speed;
    if (t < pause) { out.x = g.p.x; out.z = g.p.z; out.moving = false; out.yaw = g.len > 0 ? yawTo(g.p, g.q) : 0; return out; }
    t -= pause;
    if (t < w) { const k = w ? t / w : 0; out.x = g.p.x + (g.q.x - g.p.x) * k; out.z = g.p.z + (g.q.z - g.p.z) * k; out.moving = true; out.yaw = yawTo(g.p, g.q); return out; }
    t -= w;
  }
  out.x = spot.x; out.z = spot.z; out.moving = false;
  return out;
}
function notice(/** @type {Pose} */ out, /** @type {XZ | undefined} */ cat, /** @type {number} */ r, /** @type {boolean} */ turnToCat, /** @type {boolean} */ stopHere) {
  out.d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.near = out.d <= r;
  if (out.near && cat) { if (turnToCat) out.yaw = yawTo(out, cat); if (stopHere) out.moving = false; }
  return out;
}

/** Seller i at T: she stands at her boat (a slow weight-shift, `sway`); within 7 m she turns to the cat and lifts a hand (`wave` 0 to 1, a slow raise). */
export function sellerPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {SellerPose} */ out = { ...fresh(), wave: 0, sway: 0 }) {
  const S = SELLERS[i];
  out.x = S.x; out.z = S.z; out.yaw = S.yaw; out.moving = false;
  notice(out, cat, NEAR.seller, true, true);
  out.sway = Math.sin(T * 0.7 + i * 1.9) * 0.03;
  out.wave = out.near ? 0.5 + 0.5 * Math.sin(T * 3 + i) : 0;
  return out;
}
/** The steps cat (the teacher) at T: she sits on the near walkway facing the platform; within 5 m she turns to the cat with her tail up. (Her one hop ahead needs the boat hop, a later slice.) */
export function stepsCatPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {CatPose} */ out = { ...fresh(), tail: 0, breath: 0, head: 0 }) {
  out.x = L.STEPS_CAT.x; out.z = L.STEPS_CAT.z; out.yaw = Math.PI; out.moving = false;
  notice(out, cat, NEAR.cat, true, true);
  out.tail = out.near ? 1 : 0.3 + 0.15 * Math.sin(T * 0.9);
  out.breath = Math.sin(T * 1.6) * 0.5 + 0.5; out.head = out.near ? 1 : 0;
  return out;
}
/** The bridge cat at T: asleep on the rail post, breathing slowly; the cat coming within 5 m only lifts her head a little (`head` 0 to 1), she does not wake and leave. */
export function bridgeCatPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {CatPose} */ out = { ...fresh(), tail: 0, breath: 0, head: 0 }) {
  out.x = L.BRIDGE_CAT.x; out.z = L.BRIDGE_CAT.z; out.yaw = Math.PI / 2; out.moving = false;
  notice(out, cat, NEAR.cat, false, true);
  out.breath = Math.sin(T * 1.2) * 0.5 + 0.5; out.head = out.near ? 0.6 : 0; out.tail = 0.1;
  return out;
}
/** The far-walk cat at T: a slow stroll along the back walk, a long rest at each end; within 5 m she stops and turns to the cat with her tail up. */
export function farCatPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {CatPose} */ out = { ...fresh(), tail: 0, breath: 0, head: 0 }) {
  walkLoop(L.FARWALK_CAT.spot, L.FARWALK_CAT.route, SPEED.farCat, PAUSE.farCat, T, 0, out);
  notice(out, cat, NEAR.cat, true, true);
  out.tail = out.near ? 1 : out.moving ? 0.5 : 0.25;
  out.breath = Math.sin(T * 1.6) * 0.5 + 0.5; out.head = out.near ? 1 : 0;
  return out;
}
/** Egret i at T: on its rail post; as the cat comes within 4 m it lifts a little with its wings half open and settles again when she is farther (`lift` 0 to 1). It never flies away. */
export function egretPose(/** @type {number} */ i, /** @type {number} */ _T, /** @type {XZ | undefined} */ cat, /** @type {EgretPose} */ out = { ...fresh(), lift: 0 }) {
  const E = L.EGRETS[i];
  out.x = E.x; out.z = E.z; out.yaw = Math.PI * (i ? 0.85 : 1.1); out.moving = false;
  notice(out, cat, NEAR.egret, false, false);
  out.lift = out.near ? 1 - clamp01((out.d - 1.5) / (NEAR.egret - 1.5)) * 0.4 : 0;
  return out;
}
/** The kingfisher at T: it sits on the near walkway's edge post; every 48 s it crosses the canal to the far rail and comes back (a low arc over the water), resting a moment at each end. Under STILL_T it sits. */
export function kingfisherPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {KingfisherPose} */ out = { ...fresh(), y: 0, flying: false }) {
  const F = KINGFISHER_FLIGHT, home = L.KINGFISHER;
  const t = ((T % F.round) + F.round) % F.round - F.wait;
  out.flying = false; out.y = 0; out.x = home.x; out.z = home.z; out.yaw = Math.PI;
  if (t >= 0 && t < F.leg * 2 + F.rest) {
    const goes = t < F.leg, back = t >= F.leg + F.rest;
    if (goes || back) {
      const k = goes ? t / F.leg : 1 - (t - F.leg - F.rest) / F.leg, e = k * k * (3 - 2 * k);
      out.z = home.z + (F.farZ - home.z) * e; out.y = Math.sin(Math.PI * k) * F.arc + 0.3 * k;
      out.yaw = goes ? 0 : Math.PI; out.flying = true;
    } else { out.z = F.farZ; out.y = 0.3; out.yaw = 0; } // resting on the far rail
  }
  out.moving = out.flying;
  out.d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.near = out.d <= NEAR.kingfisher;
  if (out.near && cat && !out.flying) out.yaw = yawTo(out, cat);
  return out;
}
/** Member k of the duck family at T (0 the parent, then the ducklings in her wake): a slow paddle along its lane of water; within 5 m it turns its head to the cat but keeps paddling on its way. */
export function duckPose(/** @type {number} */ k, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose} */ out = fresh()) {
  walkLoop(DUCK_SPOT, DUCK_ROUTE, SPEED.duck, PAUSE.duck, T, -k * DUCK_LANE.followGap / SPEED.duck, out);
  return notice(out, cat, NEAR.duck, false, false);
}
/** How loud each sound spot is for a cat at `cat` (0 to 1, a smooth fall to nothing at 14 m), in the plan's order (the wind chime). Existing sounds only: the ambient layer reads this. */
export function soundMix(/** @type {XZ | undefined} */ cat) {
  return L.SOUND_SPOTS.map((s) => { if (!cat) return 0; const k = 1 - clamp01(Math.hypot(cat.x - s.x, cat.z - s.z) / NEAR.sound); return k * k * (3 - 2 * k); });
}
