// =============================================================================
// DUNE OASIS: THE CAMELS' WAYS (pure: no THREE, no clock, no random number). Each camel lives on ONE short line between its HOME (the sun) and its SHADE (under a palm or a tent's lee) that the
// plan keeps clear of every solid thing and every run: it never wanders, so it is never in a path (design section 5, rule 6). It is decoration that moves: it never comes at her, blocks her or needs
// her. THE SHADE TASK (design idea d): when she walks near, the camel ambles to its shade and lies down; when she is far away it gets up and goes back to the sun. No press, no timeout, no
// score. If she walks up close it steps away along its line; it never steps to within KEEP of her. Held still in reduced motion (see duneslife.js: nothing here is stepped).
// =============================================================================

export const CAMEL = Object.freeze({
  speed: 1.1, // m/s along its line
  near: 10, // she is this close: it goes to its shade
  far: 22, // she is this far: it goes back to the sun
  yieldR: 2.2, // she is this close: it steps away from her
  keep: 2.5, // it never moves to within this of her
  settle: 1.5, // seconds standing in the shade before it lies down
  lieRate: 0.8, // lying down or getting up, per second
  turn: 3, // yaw ease, per second
  gait: 2.6, // leg swing cycles per metre walked (radians per metre)
});

/** @param {number} x @param {number} z @param {number} sx @param {number} sz @param {number} yaw @param {number} tint */
const C = (x, z, sx, sz, yaw, tint) => Object.freeze({ home: Object.freeze({ x, z }), shade: Object.freeze({ x: sx, z: sz }), yaw, tint, len: Math.hypot(sx - x, sz - z) });
/** The camels (the first is the camp's; fewer on the lower rungs): home, shade, the way it faces at home (yaw), its blanket's colour. */
export const CAMELS = Object.freeze([
  C(-11, 17.8, -16, 8, -Math.PI / 2, 0xc2563a), // at the trough, the camp's; shade in the lee of the camp's northern tents
  C(21, 26, 26, 29, Math.PI, 0x2f4f86), // on the pool's south beach; shade under the palms there
  C(26, -15, 21, -18, -Math.PI / 2, 0xd9a13a), // by the ruined gate; shade under its palm
]);
export const CAMEL_COUNTS = Object.freeze({ high: 3, low: 2, lite: 1 });

/** @typedef {typeof CAMELS[number]} CamelDef */
/** @typedef {{ u: number, want: number, lie: number, still: number, gait: number, amp: number, yaw: number, moving: boolean }} CamelState */
const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);

export function camelState(/** @type {CamelDef} */ d) { return { u: 0, want: 0, lie: 0, still: 0, gait: 0, amp: 0, yaw: d.yaw, moving: false }; }
/** Where it stands: `u` is 0 at home and 1 at the shade. */
export function camelAt(/** @type {CamelDef} */ d, /** @type {number} */ u, out = { x: 0, z: 0 }) { out.x = d.home.x + (d.shade.x - d.home.x) * u; out.z = d.home.z + (d.shade.z - d.home.z) * u; return out; }

/** One step of a camel's day: `cat` is where she stands ({x, z}) or null. Mutates and returns the state. */
export function stepCamel(/** @type {CamelDef} */ d, /** @type {CamelState} */ s, /** @type {number} */ dt, /** @type {{ x: number, z: number } | null} */ cat) {
  const here = camelAt(d, s.u);
  const dc = cat ? Math.hypot(cat.x - here.x, cat.z - here.z) : Infinity;
  if (cat && dc < CAMEL.yieldR) { // she is close: it goes to whichever end is farther from her
    const dh = Math.hypot(cat.x - d.home.x, cat.z - d.home.z); const ds = Math.hypot(cat.x - d.shade.x, cat.z - d.shade.z);
    s.want = ds > dh ? 1 : 0;
  } else if (dc < CAMEL.near) s.want = 1;
  else if (dc > CAMEL.far) s.want = 0;
  const atEnd = Math.abs(s.u - s.want) < 1e-6;
  s.still = atEnd ? s.still + dt : 0;
  const lieTo = atEnd && s.want === 1 && s.still > CAMEL.settle ? 1 : 0;
  s.lie += clamp(lieTo - s.lie, -CAMEL.lieRate * dt, CAMEL.lieRate * dt);
  s.moving = false;
  /** @type {number | null} */ let heading = null;
  if (!atEnd && s.lie < 0.02) { // up on its feet: a step along its line, unless the step would bring it within KEEP of her
    const du = (s.want > s.u ? 1 : -1) * Math.min(Math.abs(s.want - s.u), (CAMEL.speed * dt) / d.len);
    const next = camelAt(d, s.u + du);
    const nd = cat ? Math.hypot(cat.x - next.x, cat.z - next.z) : Infinity;
    if (!(nd < CAMEL.keep && nd < dc)) { s.u += du; s.gait += CAMEL.speed * dt * CAMEL.gait; s.moving = true; heading = Math.atan2(du * (d.shade.x - d.home.x), du * (d.shade.z - d.home.z)); }
  }
  s.amp += ((s.moving ? 1 : 0) - s.amp) * Math.min(1, dt * 5);
  const face = heading ?? (s.u === 0 ? d.yaw : s.yaw);
  s.yaw = wrap(s.yaw + wrap(face - s.yaw) * Math.min(1, dt * CAMEL.turn));
  return s;
}

/** The trough drink: 0 (head up) .. 1 (head down at the trough), a slow pulse in the walk's seconds; only a camel standing at home does it. Pure. */
export function drinkDip(/** @type {number} */ t, /** @type {number} */ k) {
  const period = 21 + 3 * k;
  const u = (((t / period) + k * 0.37) % 1 + 1) % 1;
  const rise = clamp(u / 0.08, 0, 1); const fall = clamp((u - 0.2) / 0.08, 0, 1);
  const a = rise * rise * (3 - 2 * rise) * (1 - fall * fall * (3 - 2 * fall));
  return a;
}

/** What the rig does for a state at walk second t: lowering when lying, the legs' swing, the neck's pitch (positive is down) and a breath. `k` is the camel's number. Pure. */
export function camelPose(/** @type {CamelDef} */ d, /** @type {CamelState} */ s, /** @type {number} */ t, /** @type {number} */ k, /** @type {boolean} */ still = false) {
  const standing = 1 - s.lie;
  const atHome = s.u === 0 && !s.moving;
  const dip = !still && atHome && standing > 0.95 && k === 0 ? drinkDip(t, k) : 0; // the camp's camel drinks at the trough; the others graze the air
  const swing = still ? 0 : Math.sin(s.gait) * 0.5 * s.amp;
  return {
    swing,
    neck: 0.9 * dip - 0.35 * s.lie + (still ? 0 : 0.04 * Math.sin(t * 0.8 + k) + 0.1 * s.amp * Math.sin(s.gait * 2)),
    lie: s.lie,
    breath: still ? 0 : 0.012 * Math.sin(t * 1.3 + k * 2),
    bob: still ? 0 : 0.03 * s.amp * Math.abs(Math.sin(s.gait)),
  };
}
