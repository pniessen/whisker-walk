// =============================================================================
// THE LANTERN NIGHT MARKET (slice 2: life). THE LIFE'S PLAN: where Kumquat the stall cat, the pigeons, the stallholders and the strollers are at any moment, as pure functions of one clock T (and the
// cat's spot, for looking only); plus the steam's puffs and the two sound spots. Plain data and numbers: no THREE, no clock, no Math.random. nightmarketlife.js draws from these;
// test/nightmarket.contract.test.js reads them. Nothing here chases, startles or blocks the cat: every creature is non-solid, never in danger, and never runs from her (the pigeons only shuffle a step aside).
// Care (the spec's section 11, binding): the people are the game's generic figures (no portrait, no name, no costume, no real person); no animal-product food, no game of chance, no ritual (nobody is at the temple
// step); the sounds are the game's own existing peep and creak (no new sound file); no words at all. North is -z; a creature faces +z at yaw 0.
// =============================================================================

/** The clock the life holds at under reduced motion (a seeded still frame: the steam mid-rise, the tail at rest). */
export const STILL_T = 37.7;

const freeze = Object.freeze;
const pt = (/** @type {number} */ x, /** @type {number} */ z) => freeze({ x, z });
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const yawTo = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z);
/** Turns yaw `a` toward `b` by the fraction k along the short way. */
export function turn(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; }

// ---- routes: a creature walks its points to the end, waits, walks back, waits (a pure function of T) -----------------------------------------------
/** @typedef {{ pts: readonly { x: number, z: number }[], speed: number, pause: number, offset: number }} Route */
/** @typedef {{ x: number, z: number, yaw: number, walking: boolean, u: number }} RoutePose */
const route = (/** @type {number[][]} */ pts, /** @type {number} */ speed, /** @type {number} */ pause, /** @type {number} */ offset) => freeze({ pts: freeze(pts.map(([x, z]) => pt(x, z))), speed, pause, offset });
export const routeLength = (/** @type {Route} */ r) => r.pts.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - r.pts[i].x, p.z - r.pts[i].z), 0);
/** Where a route has its creature at T, written into `out` (and returned). `u` is the 0..1 way along. */
export function routePose(/** @type {Route} */ r, /** @type {number} */ T, /** @type {RoutePose} */ out) {
  const L = routeLength(r), tw = L / r.speed, cycle = 2 * (tw + r.pause);
  const c = (((T + r.offset) % cycle) + cycle) % cycle;
  const back = c >= tw + r.pause;
  const k = back ? c - tw - r.pause : c; // time into this leg (walk, then wait)
  const u = clamp01(k / tw), walking = k < tw;
  let d = (back ? 1 - u : u) * L, i = 0;
  while (i < r.pts.length - 2 && d > Math.hypot(r.pts[i + 1].x - r.pts[i].x, r.pts[i + 1].z - r.pts[i].z)) { d -= Math.hypot(r.pts[i + 1].x - r.pts[i].x, r.pts[i + 1].z - r.pts[i].z); i++; }
  const a = r.pts[i], b = r.pts[i + 1], seg = Math.hypot(b.x - a.x, b.z - a.z), f = seg > 0 ? d / seg : 0;
  out.x = a.x + (b.x - a.x) * f; out.z = a.z + (b.z - a.z) * f;
  out.yaw = back ? yawTo(b, a) : yawTo(a, b);
  out.walking = walking; out.u = back ? 1 - u : u;
  return out;
}

// ---- Kumquat: round, cream with orange patches, a red collar with an empty ring where the bell hung (the story's lead; here she only lives) --------------------------
// She sits by the lantern tree, strolls slowly to the square's other side and back, looks at the cat within 8 m, and flicks her tail the more the nearer the cat is. She never runs and is never solid.
export const KUMQUAT = freeze({ near: 8, route: route([[-15.2, 3.6], [-12.6, 4.1]], 0.35, 16, 0) });
/** @typedef {{ x: number, z: number, yaw: number, walking: boolean, u: number, look: number, head: number, tail: number, sit: boolean }} KumquatPose */
export function kumquatPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {KumquatPose} */ out) {
  routePose(KUMQUAT.route, T, out);
  const d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.look = 1 - ease(KUMQUAT.near - 1.5, KUMQUAT.near + 1.5, d); // 0 (looking along) to 1 (looking at the cat)
  const rel = cat ? turn(out.yaw, yawTo(out, cat), 1) - out.yaw : 0; // the head's turn from her body's way, held to a comfortable swing
  out.head = Math.max(-1.1, Math.min(1.1, rel)) * out.look;
  out.tail = Math.sin(T * (1.4 + out.look * 1.6)) * (0.18 + 0.3 * out.look); // a slow sway, livelier near
  out.sit = !out.walking;
  return out;
}

// ---- the pigeons: a pair on the roof pecking, a pair strolling the gate lane ----------------------------------------------------------------------------------
// A roof pigeon stays home and, when the cat comes within `shy` m, shuffles one short step to its `alt` spot (two steps, never a flight, never away off the roof) and comes back when she leaves.
export const PIGEONS = freeze({ shy: 2.6, peck: 1.3 });
/** @typedef {{ home: { x: number, z: number }, alt: { x: number, z: number }, yaw: number, phase: number }} RoofPigeon */
export const ROOF_PIGEONS = /** @type {readonly RoofPigeon[]} */ (freeze([
  freeze({ home: pt(-24.8, -16.4), alt: pt(-24.6, -15.4), yaw: 2.2, phase: 0.3 }),
  freeze({ home: pt(-24.2, -17.3), alt: pt(-24.3, -18.3), yaw: 4.0, phase: 2.1 }),
]));
/** The gate lane's pair: they stroll, side by side, from the arch toward the main lane's junction and back (the lane is 3.2 m wide: x -0.9 and 0.9 keep clear of the stalls' counters). */
export const LANE_PIGEONS = freeze([
  freeze({ route: route([[-0.9, 23], [-0.9, 17.5]], 0.25, 9, 0), phase: 0.9 }),
  freeze({ route: route([[0.9, 22.4], [0.9, 17]], 0.25, 9, 3.5), phase: 1.7 }),
]);
/** @typedef {{ x: number, z: number, yaw: number, peck: number, step: number }} PigeonPose */
export function roofPigeonPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {PigeonPose} */ out) {
  const p = ROOF_PIGEONS[i], d = cat ? Math.hypot(cat.x - p.home.x, cat.z - p.home.z) : Infinity;
  const k = 1 - ease(PIGEONS.shy - 0.6, PIGEONS.shy + 0.6, d); // 0 at home .. 1 at the alt spot
  out.x = p.home.x + (p.alt.x - p.home.x) * k; out.z = p.home.z + (p.alt.z - p.home.z) * k;
  out.yaw = p.yaw;
  out.peck = Math.max(0, Math.sin((T + p.phase * 5) * 2.2)) ** 6 * (1 - k); // a quick peck now and then
  out.step = k;
  return out;
}
/** @type {RoutePose} */ const _rp = { x: 0, z: 0, yaw: 0, walking: false, u: 0 };
export function lanePigeonPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {PigeonPose} */ out) {
  const p = LANE_PIGEONS[i];
  routePose(p.route, T, _rp);
  out.x = _rp.x; out.z = _rp.z; out.yaw = _rp.yaw;
  out.peck = _rp.walking ? 0 : Math.max(0, Math.sin((T + p.phase * 5) * 2.4)) ** 6;
  out.step = 0;
  return out;
}
export const PIGEON_COUNT = ROOF_PIGEONS.length + LANE_PIGEONS.length;

// ---- the people: the game's generic figures (no portrait, no name, no costume) -------------------------------------------------------------------------------
// Stallholders stand just in front of a stall's counter and stir, sort and wipe (a slow sway), turning to look at the cat within `look` m; strollers walk a lane, pause and walk back. None is solid.
export const PEOPLE = freeze({ look: 5.5 });
/** @typedef {{ id: string, at: { x: number, z: number }, face: { x: number, z: number }, tone: number, cloth: number, stall: string }} Stallholder */
export const STALLHOLDERS = /** @type {readonly Stallholder[]} */ (freeze([
  freeze({ id: 'noodles', at: pt(6, 3.6), face: pt(4, 3.3), tone: 0, cloth: 0, stall: 'noodle-n' }), // between the noodle and the bean stalls, turned to the noodle counter
  freeze({ id: 'buns', at: pt(10, 8.4), face: pt(8, 8.7), tone: 2, cloth: 1, stall: 'bean-s' }),
  freeze({ id: 'steam', at: pt(-12.2, -5.6), face: pt(-11.4, -8), tone: 1, cloth: 2, stall: 'steam-e' }), // on the steam lane, at its noodle counter
  freeze({ id: 'tea', at: pt(15, -20), face: pt(16, -21.6), tone: 3, cloth: 3, stall: 'tea-corner' }), // the quiet tea stall at the alley's corner
]));
/** @typedef {{ id: string, route: Route, tone: number, cloth: number }} Stroller */
export const STROLLERS = /** @type {readonly Stroller[]} */ (freeze([
  freeze({ id: 'main', route: route([[30, 6], [20, 6], [3, 6]], 0.7, 7, 4), tone: 2, cloth: 4 }), // along the main lane's east half, to the first stalls
  freeze({ id: 'steam', route: route([[-13.2, -5], [-13.2, 3.5]], 0.6, 9, 11), tone: 0, cloth: 1 }), // up and down the steam lane's south stretch
]));
export const PERSON_COUNT = STALLHOLDERS.length + STROLLERS.length;
export const CLOTHES = freeze([0x3a7a8a, 0xc46a3a, 0x7a9a4a, 0xd0a040, 0xb85a7a]); // the same plain dyes the stalls' cloth uses
export const TONES = freeze([0xf0c8a0, 0xd9a273, 0xb87e52, 0x8a5a3a]); // a range of skin tones for the generic figures
/** @typedef {{ x: number, z: number, yaw: number, sway: number, walking: boolean, look: number }} PersonPose */
export function stallholderPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {PersonPose} */ out) {
  const s = STALLHOLDERS[i], d = cat ? Math.hypot(cat.x - s.at.x, cat.z - s.at.z) : Infinity;
  out.look = 1 - ease(PEOPLE.look - 1, PEOPLE.look + 1, d);
  out.x = s.at.x; out.z = s.at.z; out.walking = false;
  out.yaw = turn(yawTo(s.at, s.face), cat ? yawTo(s.at, cat) : yawTo(s.at, s.face), out.look * 0.8);
  out.sway = Math.sin(T * 1.7 + i * 1.9) * 0.05; // stirring, sorting: a slow lean
  return out;
}
export function strollerPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {PersonPose} */ out) {
  const s = STROLLERS[i];
  routePose(s.route, T, _rp);
  const d = cat ? Math.hypot(cat.x - _rp.x, cat.z - _rp.z) : Infinity;
  out.look = 1 - ease(PEOPLE.look - 1, PEOPLE.look + 1, d);
  out.x = _rp.x; out.z = _rp.z; out.walking = _rp.walking;
  out.yaw = _rp.walking ? _rp.yaw : turn(_rp.yaw, cat ? yawTo(_rp, cat) : _rp.yaw, out.look * 0.8); // waiting, they glance at her; walking, they mind their way
  out.sway = _rp.walking ? Math.sin(T * 7) * 0.04 : Math.sin(T * 1.3 + i) * 0.03;
  return out;
}

// ---- the steam: three soft puffs rise from every stall's counter (the plan's steamPuffs places the stalls) -------------------------------------------------------------------
export const STEAM = freeze({ perStall: 3, rise: 1.5, period: 5.5, base: 1.25 });
const fract = (/** @type {number} */ v) => v - Math.floor(v);
/** Puff k of a stall at (x, z) at T: it rises, drifts a little and fades; `fade` runs 0..1..0. Writes into `out`. */
export function steamPose(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, fade: number }} */ out) {
  const f = fract(T / STEAM.period + k / STEAM.perStall + ((x * 7.3 + z * 3.1) % 1 + 1) % 1);
  out.x = x + Math.sin(T * 0.5 + k * 2 + x) * 0.12 * f; out.z = z; out.y = STEAM.base + STEAM.rise * f;
  out.fade = Math.sin(f * Math.PI);
  return out;
}

// ---- the sound spots: the game's own peep and creak, quietly, only when the cat is within earshot (no new sound file; the clue is never the sound) ------------------------
/** @typedef {{ id: string, call: 'peep' | 'creak', x: number, z: number, ear: number, every: number, volume: number }} SoundSpot */
export const SOUND_SPOTS = /** @type {readonly SoundSpot[]} */ (freeze([
  freeze({ id: 'roof-pigeons', call: 'peep', x: -24.5, z: -16.8, ear: 9, every: 11, volume: 0.35 }), // the roof pigeons' small peep
  freeze({ id: 'washing-pulley', call: 'creak', x: -26.4, z: -13.5, ear: 8, every: 17, volume: 0.35 }), // the washing line's pulley, creaking in the breeze
  freeze({ id: 'lane-pigeons', call: 'peep', x: 0, z: 20, ear: 6, every: 13, volume: 0.3 }), // the gate lane's pair
]));
/** Which beat of a spot's rhythm T is in (a new number means the sound is due). */
export const soundIndex = (/** @type {number} */ i, /** @type {number} */ T) => Math.floor((T + i * 3.7) / SOUND_SPOTS[i].every);
/** True when the cat is within earshot of the spot. */
export const soundOk = (/** @type {number} */ i, /** @type {{ x: number, z: number } | undefined} */ cat) => !!cat && Math.hypot(cat.x - SOUND_SPOTS[i].x, cat.z - SOUND_SPOTS[i].z) <= SOUND_SPOTS[i].ear;

/** Every point the life puts a creature or person at (a test checks them all against the bounds, the colliders and the walk). */
export function lifePoints() {
  /** @type {{ id: string, x: number, z: number }[]} */
  const out = [];
  for (const [id, r] of [['kumquat', KUMQUAT.route], ...LANE_PIGEONS.map((p, i) => [`lane-pigeon${i}`, p.route]), ...STROLLERS.map((s) => [`stroller-${s.id}`, s.route])]) {
    const rr = /** @type {Route} */ (r);
    for (const p of rr.pts) out.push({ id: /** @type {string} */ (id), x: p.x, z: p.z });
    for (let k = 1; k < 8; k++) { const q = routePose(rr, (k / 8) * 2 * (routeLength(rr) / rr.speed + rr.pause) - rr.offset, { x: 0, z: 0, yaw: 0, walking: false, u: 0 }); out.push({ id: /** @type {string} */ (id), x: q.x, z: q.z }); }
  }
  ROOF_PIGEONS.forEach((p, i) => { out.push({ id: `roof-pigeon${i}`, ...p.home }); out.push({ id: `roof-pigeon${i}-alt`, ...p.alt }); });
  for (const s of STALLHOLDERS) out.push({ id: `holder-${s.id}`, ...s.at });
  return out;
}
