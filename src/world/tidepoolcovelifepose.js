// Tidepool Cove (slice 2: life), WHERE each creature is, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). The plan's spots are
// tidepoolcovelifeplan.js and the pools are tidepoolcoveplan.js; this file adds how they move: Button waits and takes a short slow walk along the pool's rim, the crabs sidle along the bank
// and ease AWAY from the cat (never toward it, never chasing), the little fish dart in the open pools, the anemones breathe and close a little for a close paw, and two of the four gulls
// stand for most of a minute and then glide one slow loop over the shelf and the Skerry and land where they began. Under reduced motion T stays at STILL_T (every gull is standing there
// by construction) and everything holds still. Nothing here is caught, chased, frightened or hurt, and no one is shown. Sound spots ring EXISTING sounds only.
import * as L from './tidepoolcovelifeplan.js';
import * as P from './tidepoolcoveplan.js';
import { SKERRY } from './tidepoolcoveplan.js';
import { hash01 } from './hashmath.js';

export const STILL_T = 0;
/** How close (metres) the cat must be before each kind takes notice. The plan gives spots and counts, not radii; these are this slice's. */
export const NOTICE = Object.freeze({ button: 8, crab: 5, gull: 9, anemone: 1.6 });
export const SPEED = Object.freeze({ button: 0.4 });
export const SOUND_REACH = 8;
export const SOUND_PERIOD = 10; // seconds between one spot's sounds while the cat is near it
/** The existing sound each of the plan's SOUND_SPOTS rings, by index: [audio name, volume]. The sea, the wind and the pool's lapping are the place's ambience (null: no ring); Button squeaks softly, the crabs' shells click. */
export const SOUND_OF = Object.freeze(/** @type {readonly (readonly [string, number] | null)[]} */ ([null, null, null, ['peep', 0.25], ['tick', 0.45]]));

const TAU = Math.PI * 2;
const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return own + d * w; };

/** @typedef {{ x: number, z: number, yaw: number, go: boolean }} Pose */
/** There-and-back along `pts` at `speed`, standing 6 s at each end. Fills `out`. */
export function routePose(/** @type {readonly { x: number, z: number }[]} */ pts, /** @type {number} */ speed, /** @type {number} */ T, /** @type {Pose} */ out) {
  const segs = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); segs.push(d); len += d; }
  const hold = 6, walk = len / speed, cycle = 2 * (walk + hold);
  const t = ((T % cycle) + cycle) % cycle;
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

/** Button's route: his waiting spot, then the plan's short wander along the pool's rim. */
export const BUTTON_PATH = Object.freeze([L.BUTTON_SPOT, ...L.BUTTON_ROUTE]);

// ---- the pools' folk: seeded places inside each pool's disc (a sunflower spiral, so no two overlap) -------------------------------------------------------------------
const POOL = Object.freeze(Object.fromEntries(P.POOLS.map((p) => [p.id, p])));
/** The k-th of n places inside a pool, within `reach` of its radius. */
function inPool(/** @type {{ x: number, z: number, r: number }} */ pool, /** @type {number} */ k, /** @type {number} */ n, /** @type {number} */ reach, /** @type {number} */ salt) {
  const a = k * 2.399963 + hash01(pool.x, pool.z, salt) * TAU, d = Math.sqrt((k + 0.5) / n) * pool.r * reach;
  return { x: pool.x + Math.cos(a) * d, z: pool.z + Math.sin(a) * d };
}
/** Where the 24 anemones sit (all in the anemones pool, open at every tide) and the two starfish that share its outer edge: 26 places, the last two the starfish's. */
const ANEMONE_PLACES = Array.from({ length: L.LIFE_COUNTS.anemones + 2 }, (_, k) => inPool(POOL.anemones, k, L.LIFE_COUNTS.anemones + 2, 0.82, 1));
export const ANEMONES = Object.freeze(ANEMONE_PLACES.slice(0, L.LIFE_COUNTS.anemones).map((p, i) => Object.freeze({ ...p, s: 0.85 + hash01(p.x, p.z, 2) * 0.4, tone: hash01(p.x, p.z, 3), phase: i * 1.7 })));
/** The 14 starfish: some in the pools the tide covers, a few always in the open ones. { pool, x, z, yaw, tone } */
const STAR_SHARE = /** @type {const} */ ([['starfish', 5], ['big-star', 4], ['deep-garden', 3], ['anemones', 2]]);
export const STARFISH = Object.freeze(STAR_SHARE.flatMap(([id, n]) => Array.from({ length: n }, (_, k) => {
  const p = id === 'anemones' ? ANEMONE_PLACES[L.LIFE_COUNTS.anemones + k] : inPool(POOL[id], k, n, 0.75, 4);
  return Object.freeze({ pool: id, x: p.x, z: p.z, yaw: hash01(p.x, p.z, 5) * TAU, tone: hash01(p.x, p.z, 6) });
})));
/** The 12 crabs' homes: round the bank of the crabs pool on its north and east sides (the plan's CRAB_SPOTS lie in this arc), a step off the rim. { x, z, tan, phase, tone } where `tan` is the way along the bank. */
export const CRABS = Object.freeze(Array.from({ length: L.LIFE_COUNTS.crabs }, (_, k) => {
  const pool = POOL.crabs, a = -1.95 + ((k + 0.5) / L.LIFE_COUNTS.crabs) * 2.45, d = pool.r + 0.55 + hash01(k, 7, 8) * 0.7;
  return Object.freeze({ x: pool.x + Math.cos(a) * d, z: pool.z + Math.sin(a) * d, tan: a + Math.PI / 2, phase: k * 2.3, tone: hash01(k, 3, 9) });
}));

/** Where crab `i` is at T with the cat at `cat`: it sidles along the bank and eases AWAY from the cat (a step along the line from the cat through the crab, at most 1.4 m): never toward her. Fills `out`. */
export function crabPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {{ x: number, z: number, yaw: number, w: number }} */ out) {
  const c = CRABS[i], sid = Math.sin(T * 0.35 + c.phase) * 0.45;
  let x = c.x + Math.cos(c.tan) * sid, z = c.z + Math.sin(c.tan) * sid;
  const w = notice(x, z, cat, NOTICE.crab);
  if (cat && w > 0) {
    const dx = x - cat.x, dz = z - cat.z, m = Math.hypot(dx, dz) || 1;
    x += (dx / m) * 1.4 * w; z += (dz / m) * 1.4 * w;
  }
  const B = P.TIDEPOOLCOVE_BOUNDS;
  out.x = Math.min(B.maxX - 0.5, Math.max(B.minX + 0.5, x)); out.z = Math.min(B.maxZ - 0.5, Math.max(B.minZ + 0.5, z));
  out.yaw = c.tan + Math.PI / 2; // a crab walks sideways: its face looks out across the way it sidles
  out.w = w;
  return out;
}

/** The 30 shrimps and little fish: round-robin over the pools that are OPEN at this tide (`openIds`), so there are always thirty. { pool, phase, tone, lap } */
export function fishPlan(/** @type {readonly string[]} */ openIds) {
  const ids = openIds.length ? openIds : ['button'];
  return Object.freeze(Array.from({ length: L.LIFE_COUNTS.shrimpsAndFish }, (_, i) => Object.freeze({ pool: ids[i % ids.length], phase: hash01(i, 11, 12) * TAU, tone: hash01(i, 13, 14), lap: 0.5 + hash01(i, 15, 16) * 0.7 })));
}
/** Where fish `f` is at T: a loop round its pool with sudden quick darts across. Fills { x, z }. */
export function fishPose(/** @type {{ pool: string, phase: number, lap: number }} */ f, /** @type {number} */ T, /** @type {{ x: number, z: number }} */ out) {
  const pool = POOL[f.pool], a = T * 0.35 * f.lap + f.phase, dart = 0.5 + 0.5 * Math.sin(T * 0.8 * f.lap + f.phase * 3), rr = pool.r * (0.25 + 0.5 * dart * dart);
  out.x = pool.x + Math.cos(a) * rr; out.z = pool.z + Math.sin(a) * rr;
  return out;
}

// ---- the gulls ---------------------------------------------------------------------------------------------------------------------------------------------------
/** Gulls 1 and 3 (the east ones) glide a loop; 0 and 2 only stand. */
export const GLIDERS = Object.freeze([false, true, false, true]);
const GLIDE = 30; // seconds in the air
/** Where gull `i` is at T: standing at its plan spot (looking out to sea, its head slowly turning) and, for a glider, now and then one slow loop over the shelf and the Skerry (an 8 m circle through its spot, leaning toward the Skerry), landing where it began. Fills { x, y, z, yaw, air, flap }; every gull is standing at STILL_T. */
export function gullPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number, air: number, flap: number }} */ out) {
  const s = L.GULL_SPOTS[i], stand = 0.35 * Math.sin(i * 1.3); // the stand yaw: south, to the sea
  out.x = s.x; out.y = 0; out.z = s.z; out.yaw = stand; out.air = 0; out.flap = 0;
  if (!GLIDERS[i]) return out;
  const cycle = 80 + i * 10, phase = (T + i * 7) % cycle, u = (phase - (cycle - GLIDE)) / GLIDE;
  if (u <= 0 || u >= 1) return out;
  const dx = SKERRY.x - s.x, dz = SKERRY.z - s.z, m = Math.hypot(dx, dz), r = Math.min(8, m / 2), cx = s.x + (dx / m) * r, cz = s.z + (dz / m) * r, a0 = Math.atan2(s.z - cz, s.x - cx);
  const k = smooth(u), a = a0 + TAU * k, rise = Math.sin(Math.PI * u);
  out.x = cx + Math.cos(a) * r; out.z = cz + Math.sin(a) * r; out.y = 4.2 * rise;
  const tangent = Math.atan2(-Math.sin(a), Math.cos(a)), air = smooth(rise * 3);
  out.yaw = turnToward(stand, tangent, air); out.air = air; out.flap = Math.sin(T * 6 + i) * 0.5 * (Math.sin(T * 0.7 + i) > 0.3 ? 1 : 0.15) * air;
  return out;
}

/** The sound spots within SOUND_REACH of the cat that ring a sound (indexes into the plan's SOUND_SPOTS). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, i) => (SOUND_OF[i] && Math.hypot(cat.x - s.x, cat.z - s.z) < SOUND_REACH ? i : -1)).filter((i) => i >= 0);
}
