// SAHAR AND THE CRACKED JAR: the beats, the sky's looks and the scratch-here patches, as pure functions (no THREE, no clock, no saved field: the arc lives for one walk). Nobody is chased,
// nothing is lost and every beat waits for ever (a nudge helps after NUDGE_S without progress).
//   0 CRACK   noon: the jar is cracked; paw prints lead from the camp to the first spring.
//   1 SHADOW  late afternoon: a tall stone's long shadow points at the second spring.   2 STAR  dusk: the guide star hangs over the third.
//   3 MEND    all three springs are found; the jar's three pieces (dug at the slides' feet) are carried to Sahar, who mends it.   4 DAWN  the caravan walks off; the pool stays.
// The jar's pieces come from the world's own dig (world/dunesboardlive.js) at any time: Sahar takes the ones she is handed. The sky follows the beats (never a clock), so nobody is stuck in noon.
export const BEAT = Object.freeze({ CRACK: 0, SHADOW: 1, STAR: 2, MEND: 3, DAWN: 4 });
export const FIND_R = 3.2; // she is this near the open step's spring: it is found
export const SAHAR_REACH = 3;
export const NUDGE_S = 40; // seconds without progress before a line and a beam over what is wanted
export const LOOK_S = 6; // seconds a change of the sky takes (at once under reduced motion)
export const DAWN_WALK_S = 4; // Sahar waits this long before she sets off; the camel follows DAWN_LAG_S behind
export const DAWN_LAG_S = 2.5;
export const CARAVAN_SPEED = 2; // m/s
export const PIECES = 3;

/** Which beat comes next, given the facts: pure, so a test can step the whole story. `springs` is how many are found; `mended` the jar is whole. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ springs: number, mended: boolean }} */ f) {
  if (beat === BEAT.CRACK && f.springs >= 1) return BEAT.SHADOW;
  if (beat === BEAT.SHADOW && f.springs >= 2) return BEAT.STAR;
  if (beat === BEAT.STAR && f.springs >= 3) return BEAT.MEND;
  if (beat === BEAT.MEND && f.mended) return BEAT.DAWN;
  return beat;
}
/** The spring she may find now (the open step's): springs are found in order, so a wanderer onto a later one finds nothing until its turn. -1 when all three are found. */
export const openSpring = (/** @type {number} */ springs) => (springs < 3 ? springs : -1);
/** The jar is mended when the third spring is found and the third piece is in. */
export const jarMended = (/** @type {number} */ springs, /** @type {number} */ given) => springs >= 3 && given >= PIECES;
export const nudgeDue = (/** @type {number} */ idle) => idle >= NUDGE_S;

// ---- the sky's looks: level 0 noon (the walk's own), 1 late afternoon, 2 dusk, 3 dawn --------------------------------------------------------------------
/** @typedef {{ dome: number, domeA: number, fog: number, fogK: number, fogMul: number, sun: number, sunMul: number, hemi: number, hemiMul: number, star: number }} Look */
/** @type {readonly Look[]} */
export const LOOKS = Object.freeze([
  { dome: 0xffffff, domeA: 0, fog: 0xffffff, fogK: 0, fogMul: 1, sun: 0xffffff, sunMul: 1, hemi: 0xffffff, hemiMul: 1, star: 0 },
  { dome: 0xf5a84c, domeA: 0.55, fog: 0xf0c27a, fogK: 0.4, fogMul: 0.95, sun: 0xffd9a0, sunMul: 0.95, hemi: 0xf4dcb0, hemiMul: 0.95, star: 0 },
  { dome: 0x7a4f9a, domeA: 0.8, fog: 0xc47a86, fogK: 0.6, fogMul: 0.75, sun: 0xff9a60, sunMul: 0.6, hemi: 0xa890c8, hemiMul: 0.72, star: 1 },
  { dome: 0xf79a80, domeA: 0.65, fog: 0xf7c8a8, fogK: 0.55, fogMul: 0.9, sun: 0xffcf9a, sunMul: 0.85, hemi: 0xffd6b8, hemiMul: 0.9, star: 0.25 },
]);
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
export const hexMix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => (Math.round(mix(a >> 16, b >> 16, k)) << 16) | (Math.round(mix((a >> 8) & 255, (b >> 8) & 255, k)) << 8) | Math.round(mix(a & 255, b & 255, k));
/** The look at a (continuous) level 0..3: the two looks either side of it, mixed. */
export function lookAt(/** @type {number} */ level) {
  const l = Math.max(0, Math.min(LOOKS.length - 1, level)), i = Math.min(LOOKS.length - 2, Math.floor(l)), k = l - i, a = LOOKS[i], b = LOOKS[i + 1];
  return { dome: hexMix(a.dome, b.dome, k), domeA: mix(a.domeA, b.domeA, k), fog: hexMix(a.fog, b.fog, k), fogK: mix(a.fogK, b.fogK, k), fogMul: mix(a.fogMul, b.fogMul, k), sun: hexMix(a.sun, b.sun, k), sunMul: mix(a.sunMul, b.sunMul, k), hemi: hexMix(a.hemi, b.hemi, k), hemiMul: mix(a.hemiMul, b.hemiMul, k), star: mix(a.star, b.star, k) };
}
/** The level the sky wants at a beat: noon, afternoon, dusk, dusk until the jar is whole, dawn. */
export const levelOf = (/** @type {number} */ beat) => (beat >= BEAT.DAWN ? 3 : Math.min(beat, 2));
/** One step of the sky towards its level: LOOK_S seconds a level; at once when `reduced`. */
export const easeLevel = (/** @type {number} */ now, /** @type {number} */ want, /** @type {number} */ dt, reduced = false) => (reduced ? want : now + Math.sign(want - now) * Math.min(Math.abs(want - now), dt / LOOK_S));

// ---- the caravan ------------------------------------------------------------------------------------------------------------------------------------------
/** The point `s` metres along a polyline, the way it faces (yaw: 0 is +z) and whether it is at the end. Pure. */
export function along(/** @type {readonly { x: number, z: number }[]} */ path, /** @type {number} */ s) {
  let left = Math.max(0, s);
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= len || i + 2 === path.length) { const k = len ? Math.min(1, left / len) : 1; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z), end: left >= len && i + 2 === path.length }; }
    left -= len;
  }
  return { x: path[0].x, z: path[0].z, yaw: 0, end: true };
}
export const pathLength = (/** @type {readonly { x: number, z: number }[]} */ path) => path.reduce((n, p, i) => (i ? n + Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : 0), 0);
export const GONE_BEFORE_END = 4; // the caravan is put away this many metres before the end of its way (over the far dunes)

// ---- the star ---------------------------------------------------------------------------------------------------------------------------------------------
/** The guide star's direction from the cat towards the third spring: a unit vector (x, y, z); it lifts overhead as she comes within `near` of the spring. */
export function starDir(/** @type {{ x: number, z: number }} */ cat, /** @type {{ x: number, z: number }} */ spring, /** @type {{ elev: number, near: number }} */ s) {
  const dx = spring.x - cat.x, dz = spring.z - cat.z, d = Math.hypot(dx, dz) || 1;
  const elev = s.elev + (1.1 - s.elev) * Math.max(0, Math.min(1, 1 - d / s.near));
  const c = Math.cos(elev);
  return { x: (dx / d) * c, y: Math.sin(elev), z: (dz / d) * c };
}

// ---- the scratch-here patches ------------------------------------------------------------------------------------------------------------------------------
/**
 * Where this walk's scratch-here patches lie: drawn from the story's own seeded stream `rng` (so the same walk has the same patches), each on open sand: inside the bounds, off every solid,
 * away from the dig mounds and from each other, and never on a steep slope. `ok(x, z)` is the place's own test (its solids and slope), given by the caller.
 */
export function patchSpots(/** @type {() => number} */ rng, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ b, /** @type {(x: number, z: number) => boolean} */ ok,
  /** @type {readonly { x: number, z: number }[]} */ keep, /** @type {{ count: number, margin: number, fromMound: number, fromEachOther: number }} */ rule) {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (let guard = 0; out.length < rule.count && guard < 400; guard++) {
    const x = Math.round((b.minX + rule.margin + rng() * (b.maxX - b.minX - 2 * rule.margin)) * 10) / 10;
    const z = Math.round((b.minZ + rule.margin + rng() * (b.maxZ - b.minZ - 2 * rule.margin)) * 10) / 10;
    if (!ok(x, z) || keep.some((m) => Math.hypot(x - m.x, z - m.z) < rule.fromMound) || out.some((o) => Math.hypot(x - o.x, z - o.z) < rule.fromEachOther)) continue;
    out.push({ x, z });
  }
  return out;
}
