// =============================================================================
// THE LONG HILL: THE WILD SMALL ANIMALS (beauty pass), the plan and the motion. PURE: no THREE, no clock, no Math.random; seeded (mulberry32).
// Three small animals that really live on a damp, wooded Japanese hillside: the Japanese toad (Bufo japonicus, by the damp foot of the climb), the Japanese five-lined skink
// (Plestiodon japonicus, sunning at the sunny edge of the packed earth; the young have the blue tail) and the large Japanese field mouse (Apodemus speciosus, at the edge of the bamboo).
// They sit on the grassy verge BESIDE the path (never on it, never on a collider, a story point or a sound spot), a step or two from each other, and are never solid.
// Each has two resting places a few steps apart and an idle of its own; a cat that comes near is met calmly (a look, a sit-up, a slow step away), never a dash.
// North is -z, east is +x, metres. Reduced motion: the caller never steps them, and `restPose` is the one pleasant still frame.
// =============================================================================
import { mulberry32 } from '../rng.js';
import * as P from './hillpathplan.js';
import { nearShape } from './hillpathground.js';
import { TEAHOUSE_CAT, OLD_CAT, FOX, SOUND_SPOTS } from './hillpathlifeplan.js';

export const KINDS = /** @type {readonly ('toad' | 'skink' | 'mouse')[]} */ (Object.freeze(['toad', 'skink', 'mouse']));
/** How many of each at full detail (LOW keeps half, rounded down; LITE none). */
export const WILD_COUNT = Object.freeze({ toad: 2, skink: 2, mouse: 3 });
/** The animals' own size on the hill (a touch larger than life, so a child sees them from the path). */
export const WILD_SCALE = Object.freeze({ toad: 1.9, skink: 1.9, mouse: 1.9 });

/** @typedef {{ id: string, kind: 'toad' | 'skink' | 'mouse', ax: number, az: number, bx: number, bz: number, yaw: number, phase: number }} Spot */
/** @typedef {{ x: number, z: number, yaw: number, pitch: number, roll: number, lift: number, sx: number, sy: number, sz: number }} Pose */

const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const segs = P.PATHS[0].segs;
const lens = segs.map(([ax, az, bx, bz]) => Math.hypot(bx - ax, bz - az));
const total = lens.reduce((a, b) => a + b, 0);

/** The point `s` metres along the climb, with the leg's unit direction (t) and its left normal (n). */
function along(/** @type {number} */ s) {
  let i = 0, used = 0;
  while (i < segs.length - 1 && used + lens[i] < s) { used += lens[i]; i++; }
  const [ax, az, bx, bz] = segs[i], u = Math.min(1, Math.max(0, (s - used) / lens[i]));
  const tx = (bx - ax) / lens[i], tz = (bz - az) / lens[i];
  return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, tx, tz, nx: -tz, nz: tx };
}

const SPOTS_AWAY = [...P.HILLPATH_POIS, ...SOUND_SPOTS, TEAHOUSE_CAT.spot, ...TEAHOUSE_CAT.route, OLD_CAT.spot, ...OLD_CAT.route, FOX.spot, ...FOX.route];
/** Whether an animal may rest at (x, z): inside the world, beside the path (not on it, not on the walkable verge's rim), clear of every collider, point and sound spot. */
export function wildRoom(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.HILLPATH_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (P.pathGap(x, z) < 0.45) return false; // beside the path, never on it (the gate feet stand at 0.0 to 0.3 past its edge)
  if (nearShape(x, z).gap > -0.3) return false; // on the level verge, never out on the bank
  for (const c of P.hillPathColliders()) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.65) return false;
  for (const p of SPOTS_AWAY) if (Math.hypot(x - p.x, z - p.z) < 2.6) return false;
  return true;
}

/** Where each kind likes to be: a stretch of the climb (metres from the foot), how far from its middle line, and how far apart the animals stay. */
const WHERE = Object.freeze({
  toad: { from: 4, to: 52, off: [2.0, 2.5], apart: 9 }, // the damp, shaded foot of the climb, by the tea house's cedars
  skink: { from: 70, to: 185, off: [2.0, 2.5], apart: 14 }, // the sunny upper legs, on the warm packed edge
  mouse: { from: 24.5, to: 38, off: [2.0, 2.5], apart: 3 }, // the second leg's start, where the bamboo grove meets the path
});
const SALT = Object.freeze({ toad: 0x70ad, skink: 0x5c1a, mouse: 0x3e0e });

/** @returns {Spot[]} every animal's two resting places; the same list every time. */
export function wildSpots() {
  /** @type {Spot[]} */
  const out = [];
  for (const kind of KINDS) {
    const rnd = mulberry32(SALT[kind]), w = WHERE[kind], mine = /** @type {Spot[]} */ ([]);
    for (let tries = 0; tries < 900 && mine.length < WILD_COUNT[kind]; tries++) {
      const s = w.from + rnd() * (w.to - w.from), side = rnd() < 0.5 ? -1 : 1, d = w.off[0] + rnd() * (w.off[1] - w.off[0]);
      const c = along(s), ax = c.x + c.nx * side * d, az = c.z + c.nz * side * d;
      if (!wildRoom(ax, az) || mine.some((o) => Math.hypot(o.ax - ax, o.az - az) < w.apart)) continue;
      // the second place: a few steps along the verge (the skink farther than the toad)
      const run = (kind === 'skink' ? 0.9 : kind === 'mouse' ? 0.7 : 0.45) * (rnd() < 0.5 ? -1 : 1);
      let bx = ax, bz = az;
      for (const k of [1, -1, 0.5, -0.5]) {
        const x = ax + c.tx * run * k, z = az + c.tz * run * k;
        if (wildRoom(x, z)) { bx = x; bz = z; break; }
      }
      // face the path and the camera's side (the walk comes up from the south, +z): a three-quarter view of the face
      const px = -c.nx * side, pz = -c.nz * side, fx = px * 0.55, fz = pz * 0.55 + 0.85;
      mine.push({ id: `${kind}${mine.length}`, kind, ax: round2(ax), az: round2(az), bx: round2(bx), bz: round2(bz), yaw: round2(Math.atan2(fx, fz)), phase: round2(rnd() * 20) });
    }
    out.push(...mine);
  }
  return out;
}
export const wildTotal = () => wildSpots().length;

/** How many of a kind a rung keeps: LITE (shadows off, bare or rung 7 and down) none, LOW (name 'low' or rung 3 and down) half rounded down, otherwise all. */
export function wildKeep(/** @type {'toad' | 'skink' | 'mouse'} */ kind, /** @type {{ shadows?: boolean, bare?: boolean, name?: string, rung?: number } | null | undefined} */ tier) {
  if (tier && (tier.shadows === false || tier.bare === true || (tier.rung ?? 0) >= 7)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return Math.floor(WILD_COUNT[kind] / 2);
  return WILD_COUNT[kind];
}

// ---- motion ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const TAU = Math.PI * 2;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const turnTo = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ maxStep) => {
  let d = b - a;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return a + Math.max(-maxStep, Math.min(maxStep, d));
};
/** The notice distance of each kind: it only looks (the toad stays put, the skink lifts its head, the mouse sits up) inside it. */
export const NOTICE = Object.freeze({ toad: 3.2, skink: 3.4, mouse: 4 });
/** Inside this the animal slowly takes a few steps to its far resting place, away from her. Never faster than a walk. */
export const SHY = Object.freeze({ toad: 0, skink: 1.5, mouse: 1.3 });

/** One animal's live state: a copy of its place plus the walk between its two places. */
export function wildState(/** @type {Spot} */ s) {
  return { s, x: s.ax, z: s.az, yaw: s.yaw, at: 0, goal: 0, hop: 0, pose: /** @type {Pose} */ ({ x: s.ax, z: s.az, yaw: s.yaw, pitch: 0, roll: 0, lift: 0, sx: 1, sy: 1, sz: 1 }) };
}
/** @typedef {ReturnType<typeof wildState>} WildState */

/** The one pleasant still frame (reduced motion): each animal at its first place, head up, nothing mid-hop. */
export function restPose(/** @type {WildState} */ a) {
  const p = a.pose;
  Object.assign(p, { x: a.s.ax, z: a.s.az, yaw: a.s.yaw, pitch: a.s.kind === 'mouse' ? -0.42 : a.s.kind === 'skink' ? -0.1 : 0, roll: 0, lift: 0, sx: 1, sy: 1, sz: 1 });
  a.x = a.s.ax; a.z = a.s.az; a.yaw = a.s.yaw; a.at = 0; a.goal = 0; a.hop = 0;
  return p;
}

/** Moves one animal on by dt seconds at clock T with the cat at `cat` (or none). Fills and returns its pose. Calm: no dash, no flight, no turn faster than a head's. */
export function stepWild(/** @type {WildState} */ a, /** @type {number} */ dt, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) {
  const { s, pose: p } = a, ph = s.phase, kind = s.kind;
  const other = a.at === 0 ? [s.bx, s.bz] : [s.ax, s.az];
  const dCat = cat ? Math.hypot(cat.x - a.x, cat.z - a.z) : Infinity, near = dCat < NOTICE[kind], shy = dCat < SHY[kind];
  const lookYaw = cat ? Math.atan2(cat.x - a.x, cat.z - a.z) : a.yaw;
  p.pitch = 0; p.roll = 0; p.lift = 0; p.sx = p.sy = p.sz = 1;
  const moving = a.goal !== 0; // 0: resting, 1: on its way to the other place
  if (moving) {
    const dx = other[0] - a.x, dz = other[1] - a.z, dist = Math.hypot(dx, dz);
    const speed = kind === 'toad' ? 0.55 : kind === 'skink' ? (shy ? 0.34 : 0.5) : (shy ? 0.4 : 0.6); // metres a second: a toad's hops, a skink's glide, a mouse's trot
    const step = Math.min(dist, speed * dt);
    if (dist > 1e-4) { a.x += (dx / dist) * step; a.z += (dz / dist) * step; a.yaw = turnTo(a.yaw, Math.atan2(dx, dz), 5 * dt); }
    a.hop += dt;
    if (kind === 'toad') { p.lift = Math.abs(Math.sin(a.hop * 5.5)) * 0.07; p.pitch = -Math.abs(Math.sin(a.hop * 5.5)) * 0.35; p.sy = 1 + Math.abs(Math.sin(a.hop * 5.5)) * 0.1; }
    else if (kind === 'skink') { a.yaw += Math.sin(a.hop * 11) * 0.5 * dt * 3; p.roll = Math.sin(a.hop * 11) * 0.08; p.pitch = 0.03; }
    else { p.lift = Math.abs(Math.sin(a.hop * 13)) * 0.025; p.pitch = Math.sin(a.hop * 13) * 0.1; }
    if (dist - step < 1e-3) { a.at = a.at === 0 ? 1 : 0; a.goal = 0; a.hop = 0; a.x = other[0]; a.z = other[1]; }
  } else {
    // resting: a look at her when she is near, otherwise the animal's own idle
    if (near && cat) a.yaw = turnTo(a.yaw, lookYaw, 0.9 * dt);
    else a.yaw = turnTo(a.yaw, s.yaw, 0.4 * dt);
    const tick = T + ph;
    if (kind === 'toad') { // breathes in the throat and flanks; a slow gulp now and then
      const gulp = Math.max(0, Math.sin(tick * 0.9)) ** 8;
      p.sy = 1 + 0.045 * Math.sin(tick * 2.4) + 0.05 * gulp; p.sx = 1 - 0.02 * Math.sin(tick * 2.4); p.sz = 1 + 0.02 * Math.sin(tick * 2.4 + 1);
      p.pitch = near ? -0.12 : 0; // lifts its head a little for a visitor and stays
    } else if (kind === 'skink') { // still in the sun, the head lifted; a push-up, a flick of the head
      const bob = Math.max(0, Math.sin(tick * 0.55)) ** 10;
      p.pitch = -0.1 - (near ? 0.12 : 0) - 0.14 * bob; p.lift = 0.012 * bob; p.roll = Math.sin(tick * 3.1) * 0.015 * (1 + bob * 3);
    } else { // sits up on its haunches, the nose busy; down on all fours between
      const up = near ? 1 : clamp01(0.5 + 0.9 * Math.sin(tick * 0.5));
      p.pitch = -0.1 - 0.32 * up + Math.sin(tick * 6.5) * 0.035 * up; p.lift = 0.01 * up; p.sy = 1 + 0.025 * Math.sin(tick * 2.6);
    }
    // time to go to the other place? the toad only when she is not near (it stays still for a visitor); the others now and then, or at once, slowly, to be away from a close cat
    const period = kind === 'toad' ? 17 : kind === 'skink' ? 11 : 9;
    const due = Math.floor((tick + 0.5) / period) !== Math.floor((tick + 0.5 - dt) / period);
    if (kind === 'toad' ? due && !near : shy ? Math.hypot(cat ? cat.x - other[0] : 99, cat ? cat.z - other[1] : 99) > dCat + 0.4 : due && !near) { a.goal = 1; a.hop = 0; }
  }
  p.x = a.x; p.z = a.z; p.yaw = a.yaw;
  return p;
}

