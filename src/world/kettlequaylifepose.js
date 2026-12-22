// Kettle Quay (slice 2: life), WHERE each creature and boat is, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). Every spot comes from
// istanbulcatslifeplan.js (imported as L); this file adds only how they move: a short there-and-back stroll with a long rest at each end (a few strays), staying put and turning the head
// (the rest), a slow there-and-back drift (the boats far out on the strait) and a wide circle high up (the swifts). Under reduced motion T stays at STILL_T, so everything holds still.
// GATE (spec section 12, D1): the six people and the plates are NOT here and the plan's PEOPLE_SPOTS stay unused until a reader from the city's culture has seen them. Animals and boats only: nothing
// chases, hunts, frightens or is hurt; no place of worship, no costume, no word. The sound spots map to EXISTING sounds only (no call to prayer, no worship sound: C5).
import * as L from './istanbulcatslifeplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before each kind turns to look at her. The plan gives the spots, not the radii; these are this slice's. */
export const NOTICE = Object.freeze({ cat: 6, gull: 5, pigeon: 5 });
export const SOUND_REACH = 9;
export const SOUND_PERIOD = 14; // seconds between one spot's sounds while the cat is near it
/** The existing sound each of the plan's SOUND_SPOTS rings, by index: [audio name, volume]. The lane's footsteps, the garden's kettle (a soft tick) and the ferry's deck (the soft two-note chime). No bell, no horn, no worship sound. */
export const SOUND_OF = Object.freeze(/** @type {readonly (readonly [string, number] | null)[]} */ ([['step', 1], ['tick', 0.5], ['chime', 0.4]]));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

/** @typedef {{ x: number, z: number, yaw: number, go: boolean }} Pose */
/** There-and-back along `pts` at `speed`, resting `hold` s at each end; `which` offsets the start so a group is not in step. Fills `out`. */
export function routePose(/** @type {readonly { x: number, z: number }[]} */ pts, /** @type {number} */ speed, /** @type {number} */ T, /** @type {number} */ which, /** @type {Pose} */ out, hold = 9) {
  const segs = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); segs.push(d); len += d; }
  if (!(len > 0)) { out.x = pts[0].x; out.z = pts[0].z; out.yaw = 0; out.go = false; return out; }
  const walk = len / speed, cycle = 2 * (walk + hold);
  const t = (((T + which * 7.3) % cycle) + cycle) % cycle;
  const back = t >= walk + hold, local = back ? t - walk - hold : t;
  const u = smooth(Math.min(1, local / walk)), d = (back ? 1 - u : u) * len;
  let run = d, i = 0;
  while (i < segs.length - 1 && run > segs[i]) { run -= segs[i]; i++; }
  const a = pts[i], b = pts[i + 1] ?? pts[i], f = segs[i] > 0 ? Math.min(1, run / segs[i]) : 0;
  out.x = a.x + (b.x - a.x) * f; out.z = a.z + (b.z - a.z) * f;
  const dx = (back ? -1 : 1) * (b.x - a.x), dz = (back ? -1 : 1) * (b.z - a.z);
  out.yaw = dx || dz ? Math.atan2(dx, dz) : 0;
  out.go = local > 0.01 && local < walk - 0.01;
  return out;
}

/** The strays, in the spec's order (section 6): ten, under the cap of twelve. `pose`: how the body sits (sit, lie, loaf); `route`: a short stroll (the first point is the plan's spot) or null (stays); `k`: scale; `coat`: its colours. */
export const CATS = Object.freeze(/** @type {readonly { name: string, spot: { x: number, z: number }, route: readonly { x: number, z: number }[] | null, pose: 'sit' | 'lie' | 'loaf', k: number, coat: readonly [number, number] }[]} */ ([
  { name: 'garden-west', spot: L.GARDEN_PAIR[0], route: null, pose: 'loaf', k: 1, coat: [0xc98a4a, 0xf0dcb8] },
  { name: 'garden-east', spot: L.GARDEN_PAIR[1], route: null, pose: 'sit', k: 1, coat: [0x6e6a72, 0xe8e4ea] },
  { name: 'crate', spot: L.CRATE_STRAY, route: [L.CRATE_STRAY, { x: L.CRATE_STRAY.x - 2, z: L.CRATE_STRAY.z }], pose: 'sit', k: 1, coat: [0x2a2630, 0xf2ead8] },
  { name: 'bench', spot: L.BENCH_STRAY, route: null, pose: 'loaf', k: 1, coat: [0xd8b078, 0xf6ead2] },
  { name: 'terrace-west', spot: L.TERRACE_STRAYS[0], route: [L.TERRACE_STRAYS[0], { x: L.TERRACE_STRAYS[0].x + 3, z: L.TERRACE_STRAYS[0].z }], pose: 'sit', k: 1, coat: [0x8a6a4a, 0xe6d4b4] },
  { name: 'terrace-east', spot: L.TERRACE_STRAYS[1], route: [L.TERRACE_STRAYS[1], { x: L.TERRACE_STRAYS[1].x + 3, z: L.TERRACE_STRAYS[1].z }], pose: 'sit', k: 1, coat: [0xb8b0a8, 0xf4f0ea] },
  { name: 'mother', spot: L.KITTEN_MOTHER.spot, route: null, pose: 'lie', k: 1, coat: [0xc07a3c, 0xf0dcb8] },
  { name: 'kitten', spot: { x: L.KITTEN_MOTHER.spot.x + 0.8, z: L.KITTEN_MOTHER.spot.z + 0.3 }, route: [{ x: L.KITTEN_MOTHER.spot.x + 0.8, z: L.KITTEN_MOTHER.spot.z + 0.3 }, { x: L.KITTEN_MOTHER.spot.x + 1.4, z: L.KITTEN_MOTHER.spot.z + 0.9 }], pose: 'sit', k: 0.55, coat: [0xc07a3c, 0xf0dcb8] },
  { name: 'old', spot: L.OLD_CAT, route: null, pose: 'loaf', k: 1, coat: [0x9a9288, 0xdcd4c8] },
  { name: 'ferry', spot: L.FERRY_RAIL_CAT, route: null, pose: 'sit', k: 1, coat: [0x5a4a42, 0xeee2cc] },
]));

/** The birds' perches: the gulls on the quay, the pigeons on the terraces' parapets. */
export const BIRDS = Object.freeze([
  ...L.GULLS.map((s, i) => Object.freeze({ name: 'gull' + i, kind: /** @type {'gull' | 'pigeon'} */ ('gull'), spot: s })),
  ...L.PIGEONS.map((s, i) => Object.freeze({ name: 'pigeon' + i, kind: /** @type {'gull' | 'pigeon'} */ ('pigeon'), spot: s })),
]);
/** A bird's head: a slow turn from side to side with a short bob, and toward the cat when she is near (`w`). Returns the head's yaw offset; `bob` is the dip (metres). */
export const birdHead = (/** @type {number} */ i, /** @type {number} */ T) => ({ yaw: Math.sin(T * 0.5 + i * 2.3) * 0.7 * (Math.sin(T * 0.17 + i) > -0.2 ? 1 : 0.2), bob: Math.max(0, Math.sin(T * 1.7 + i * 1.3)) ** 6 * 0.04 });

/** The boats far out on the strait: two small ones and the far ferry, each a slow there-and-back drift along a line of water (z behind the railing, x inside the drawn sea); `len`: metres. */
export const BOATS = Object.freeze([
  Object.freeze({ name: 'boat0', kind: /** @type {'small' | 'ferry'} */ ('small'), cx: -20, amp: 60, z: 58, w: 0.016, phase: 0.4, len: 5 }),
  Object.freeze({ name: 'boat1', kind: /** @type {'small' | 'ferry'} */ ('small'), cx: 30, amp: 50, z: 72, w: 0.02, phase: 2.6, len: 4 }),
  Object.freeze({ name: 'farferry', kind: /** @type {'small' | 'ferry'} */ ('ferry'), cx: 0, amp: 80, z: 96, w: 0.011, phase: 1.2, len: 20 }),
]);
/** Boat i at T: fills { x, z, yaw }; it faces the way it moves. */
export function boatPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  const b = BOATS[i], a = T * b.w + b.phase;
  out.x = b.cx + Math.sin(a) * b.amp; out.z = b.z;
  out.yaw = Math.cos(a) >= 0 ? Math.PI / 2 : -Math.PI / 2;
  return out;
}
/** Swift i at T: a wide circle high over the terraces at dusk. Fills { x, y, z, yaw }. */
export function swiftPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const w = 0.55 + i * 0.07, a = T * w + i * 2.1, R = 16 + i * 4;
  out.x = -10 + i * 14 + Math.cos(a) * R; out.z = -10 + Math.sin(a) * R * 0.6; out.y = 14 + i * 1.5 + Math.sin(T * 0.4 + i) * 0.8;
  out.yaw = Math.atan2(-Math.sin(a) * R * w, Math.cos(a) * R * 0.6 * w);
  return out;
}
export const SWIFTS = 3;
/** The sound spots within SOUND_REACH of the cat (indexes into the plan's SOUND_SPOTS that ring a sound). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, i) => (SOUND_OF[i] && Math.hypot(cat.x - s.x, cat.z - s.z) < SOUND_REACH ? i : -1)).filter((i) => i >= 0);
}
