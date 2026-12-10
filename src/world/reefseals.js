// =============================================================================
// THE REEF: ITS FRIENDLY SEA LIFE, THE PLANS (seals, octopuses, a dolphin family). Pure data and pure functions, no THREE, no rng, no clock: every pose is a
// function of the time handed in, a hashed phase and (for the animals that keep her company) where she is. Drawing is world/reefsealsparts.js, the walk's
// life world/reefsealslive.js. All of it is decoration: none of it is a rule, a find or a danger, and none of it ever touches her or chases her.
//   * SEALS: two swim a slow loop round a point that lags her (3 to 6 m out, now and then drifting in to look at her and away again, a loop or a roll
//     now and then), a third sleeps on a rock by the Sandy Flats. They are pushed clear of the coral and the rocks, never of her path.
//   * OCTOPUSES: two, each in its own rock den (the Coral Garden's and the Kelp Garden's): eyes at the den's mouth, arms that undulate, a peek out now and
//     then with a wave and a slow change of colour (orange, red, purple); a shy step back if she comes within 1.5 m.
//   * DOLPHINS: a parent and two calves gliding a loop high in the water, above where she can float, arching in and out of a wave line.
// docs/superpowers/plans/2026-11-26-reef.md.
// =============================================================================

import { REEF_BOUNDS, reefY, reefColliders, KEEP_OUT, REEF_POIS, ARCH, LADDER, LADDER_FOOT } from './reefplan.js';
import { storyColliders, POCKETS, MARLO, LEDGE } from './reefstory.js';
import { WING_AVOID, STAGE, CAVE } from './reefwing.js';
import { REEF_COLLECTIBLES, REEF_GOLD, REEF_FIND_MARKS, REEF_SCENICS } from './reeffindsplan.js';
import { RINGS, GLOVE_SPOTS } from './reeferrand.js';

// One salt per stream, all different from the other creatures' (test/reefseals.test.js).
export const SALTS = Object.freeze({ seal: 0x7365616c, octo: 0x6f63746f, dolphin: 0x646f6c66, tone: 0x746f6e65 });

import { hash01 } from './reefhash.js';
export { hash01 };

export const TAU = Math.PI * 2;
/** @typedef {Record<string, number>} PoseOut */ /** @typedef {{ tone: number[], peek?: number, wave?: number, bz?: number, hide?: number, eyes?: number }} OctoPose */
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);
export const smooth = (/** @type {number} */ u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export const bump = (/** @type {number} */ u) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2); // 0 to 1 to 0 over u in (0, 1)
export const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
const wrap1 = (/** @type {number} */ v) => v - Math.floor(v);
const turnToward = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k) => { let d = (to - from) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return from + d * k; };

// 'high' | 'low' | 'lite' from the walk's quality tier (as world/reefcritters.js reads it).
export function lifeRung(/** @type {{ shadows?: boolean, name?: string, rung?: number } | null | undefined} */ tier) {
  if (tier && tier.shadows === false) return 'lite';
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return 'low';
  return 'high';
}
// How many of each a rung keeps: the low rungs have one swimming seal (no sleeper), one octopus, and a parent with one calf.
export const LIFE_COUNT = Object.freeze({
  high: Object.freeze({ swimmers: 2, sleeper: 1, octopuses: 2, dolphins: 3 }),
  low: Object.freeze({ swimmers: 1, sleeper: 0, octopuses: 1, dolphins: 2 }),
  lite: Object.freeze({ swimmers: 1, sleeper: 0, octopuses: 1, dolphins: 2 }),
});

// ---- the plans --------------------------------------------------------------------------------------------------------
export const SEALS = Object.freeze([
  Object.freeze({ id: 0, kind: 'swim', tone: 'spotted', r0: 4.4, w: 0.27, dir: 1, size: 1 }),
  Object.freeze({ id: 1, kind: 'swim', tone: 'pale', r0: 5.1, w: 0.2, dir: -1, size: 0.88 }),
  Object.freeze({ id: 2, kind: 'sleep', tone: 'spotted', x: -6, z: -8.5, yaw: 0.9, size: 0.95 }),
]);
// The sleeper's rock (flat topped, a little under half a metre high) and each octopus's den: a pile of rocks round a dark mouth that faces `yaw`.
export const SEAL_ROCK = Object.freeze({ x: -6, z: -8.5, r: 1.05, h: 0.46 });
export const OCTOPI = Object.freeze([
  Object.freeze({ id: 0, x: 10.5, z: -7, yaw: 0.67, r: 1.05, name: 'coral' }), // by the Coral Garden
  Object.freeze({ id: 1, x: -27.5, z: 10.5, yaw: 0.57, r: 1.05, name: 'kelp' }), // in the Kelp Garden
]);
export const DOLPHINS = Object.freeze([
  Object.freeze({ id: 0, role: 'parent', size: 1 }),
  Object.freeze({ id: 1, role: 'calf', size: 0.58, side: 1, back: 0.09 }),
  Object.freeze({ id: 2, role: 'calf', size: 0.52, side: -1, back: 0.14 }),
]);
// Two rock cracks for the moray eels (world/reefmore.js): one by the Coral Garden's rocks, one by the Sunken Boat. Drawn like a den, solid like one.
export const EEL_DENS = Object.freeze([
  Object.freeze({ id: 0, x: 7, z: -10, yaw: 0.45, r: 1.05, name: 'coral' }),
  Object.freeze({ id: 1, x: -36.3, z: -24.5, yaw: 0.3, r: 1.05, name: 'boat' }),
]);
export const SHY_RANGE = 1.5; // an octopus steps back when she is this near its den's mouth
export const SEAL_KEEP = 2.1; // a swimming seal never comes nearer to her than this (horizontally)
export const DOLPHIN_LEVEL = 4.35; // metres over the seabed: above the float ceiling (2.2) and under the shimmer

// What a hole in the plan's rocks and den circles looks like to everything else (the walk's colliders): the three rocks, each a small round collider.
export const lifeColliders = () => [
  { x: SEAL_ROCK.x, z: SEAL_ROCK.z, r: SEAL_ROCK.r },
  ...OCTOPI.map((o) => ({ x: o.x, z: o.z, r: o.r })),
  ...EEL_DENS.map((o) => ({ x: o.x, z: o.z, r: o.r })),
];

// ---- what the animals keep clear of --------------------------------------------------------------------------------------
// The swimmers keep out of every collider (the coral, the rocks, the boat, the cave's boulders, the ledge) and of the few scenery pieces that are not colliders
// but are solid to look at: the arch's lintel, the ladder, the ledge, Marlo's start, the parade's stage, the cave's mouth.
export function swimAvoid() {
  const out = [...reefColliders(), ...storyColliders(), ...lifeColliders()].map((c) => [c.x, c.z, c.r]);
  out.push([ARCH.x, ARCH.z, ARCH.w * 0.5 + 0.3], [LADDER.x, LADDER.z, 1.1], [LEDGE.x, LEDGE.z, LEDGE.r + 0.6], [MARLO.start.x, MARLO.start.z, 1.2],
    [STAGE.x, STAGE.z, 2.6], [CAVE.mouth.x, CAVE.mouth.z, 2.4], [LADDER_FOOT.x, LADDER_FOOT.z, 1.2]);
  return out;
}
// The den sites and the sleeper's rock keep clear of everything else too: finds, shells, sea-glass, gold mice, the story points, the rings, the pockets of air,
// the spawn court, the scenic spots and the wing's reserved places. Every entry is [x, z, radius].
export function placeAvoid() {
  const out = swimAvoid();
  for (const [x, z, r] of KEEP_OUT) out.push([x, z, r]);
  for (const p of REEF_POIS) out.push([p.x, p.z, 1.5]);
  for (const c of REEF_COLLECTIBLES) out.push([c.x, c.z, 1.6]);
  for (const c of REEF_GOLD) out.push([c.x, c.z, 1.8]);
  for (const c of POCKETS) out.push([c.x, c.z, 1.8]);
  for (const c of Object.values(REEF_FIND_MARKS)) out.push([c.x, c.z, 2]);
  for (const c of REEF_SCENICS) out.push([c.x, c.z, 2]);
  for (const c of RINGS) out.push([c.x, c.z, 2]);
  for (const c of GLOVE_SPOTS) out.push([c.x, c.z, 1.6]);
  for (const [x, z, r] of WING_AVOID) out.push([x, z, r]);
  return out;
}

// Move (x, z) out of every disc (plus `margin`), a few passes (the coral is thick in places), then back inside the walk's bounds. Returns the pair in `out`.
export function settle(/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly (readonly number[])[]} */ discs, /** @type {number} */ margin, out = /** @type {PoseOut} */ ({}), passes = 6, extra = /** @type {number[] | null} */ (null)) {
  const lox = REEF_BOUNDS.minX + 1.5; const hix = REEF_BOUNDS.maxX - 1.5; const loz = REEF_BOUNDS.minZ + 1.5; const hiz = REEF_BOUNDS.maxZ - 1.5;
  for (let p = 0; p < passes; p++) {
    let moved = false;
    for (let i = 0; i < discs.length; i++) {
      const d = discs[i];
      const dx = x - d[0]; const dz = z - d[1];
      const need = d[2] + margin;
      const dist = Math.hypot(dx, dz);
      if (dist < need) {
        const ux = dist > 1e-6 ? dx / dist : 1; const uz = dist > 1e-6 ? dz / dist : 0;
        x = d[0] + ux * need; z = d[1] + uz * need; moved = true;
      }
    }
    if (extra) { // one more disc, with no margin (her keep)
      const dx = x - extra[0]; const dz = z - extra[1]; const dist = Math.hypot(dx, dz);
      if (dist < extra[2]) { const ux = dist > 1e-6 ? dx / dist : 1; const uz = dist > 1e-6 ? dz / dist : 0; x = extra[0] + ux * extra[2]; z = extra[1] + uz * extra[2]; moved = true; }
    }
    x = clamp(x, lox, hix); z = clamp(z, loz, hiz);
    if (!moved) break;
  }
  out.x = x; out.z = z;
  return out;
}
const SWIM_DISCS = swimAvoid();

// ---- the swimming seals -------------------------------------------------------------------------------------------------
// sealPose(seal, t, anchor, cat, out): where a swimming seal is at time t and how it holds itself. `anchor` is the point it circles (the walk's life lags it
// behind her), `cat` her real place (a seal is never nearer than SEAL_KEEP). { x, y, z, yaw, pitch (nose up), roll, paddle, beat, look }.
// `calm` (a seal with a rider): no drifting in to look, no loop and no roll, so her seat stays level.
export function sealPose(/** @type {{ id: number, dir: number, w: number, r0: number }} */ s, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ anchor, cat = /** @type {{ x: number, z: number } | null} */ (null), out = /** @type {PoseOut} */ ({}), calm = false) {
  const T = Math.max(0, t);
  const id = s.id;
  const ph = hash01(id, SALTS.seal) * TAU;
  const ph2 = hash01(id + 10, SALTS.seal);
  const a = s.dir * s.w * T + ph;
  const per = 26 + 8 * hash01(id + 20, SALTS.seal);
  const look = calm ? 0 : bump((wrap1(T / per + ph2) - 0.6) / 0.24); // now and then it drifts in to look at her, and away again
  const r = (s.r0 + 0.7 * Math.sin(T * 0.31 + ph)) * (1 - 0.42 * look);
  const tx = -Math.sin(a) * s.dir; const tz = Math.cos(a) * s.dir;
  const px = anchor.x + Math.cos(a) * r; const pz = anchor.z + Math.sin(a) * r;
  let yaw = Math.atan2(tx, tz);
  yaw = turnToward(yaw, Math.atan2(anchor.x - px, anchor.z - pz), 0.7 * look);
  settle(px, pz, SWIM_DISCS, 0.7, out, 8, cat ? [cat.x, cat.z, SEAL_KEEP] : null); // out of the coral and rocks, and never nearer to her than its keep
  const x = out.x; const z = out.z;
  const bob = T * 0.42 + ph;
  let h = 1.25 + 0.8 * Math.sin(bob);
  let pitch = 0.28 * Math.cos(bob);
  const loopU = calm ? 0 : smooth((wrap1(T / (17 + 3 * id) + ph2) - 0.82) / 0.16); // a loop, nose up and over, once in a while
  const rollU = calm ? 0 : smooth((wrap1(T / (23 + 2 * id) + ph2 * 0.7) - 0.84) / 0.12); // and a roll
  if (loopU > 0 && loopU < 1) { pitch += TAU * loopU; h += 0.85 * Math.sin(Math.PI * loopU); }
  out.x = x; out.z = z;
  out.y = reefY(x, z) + Math.max(0.5, h);
  out.yaw = yaw; out.pitch = pitch;
  out.roll = TAU * rollU + 0.14 * s.dir * Math.sin(bob * 0.5);
  out.paddle = T * 3.6 + ph;
  out.beat = T * 3.1 + ph;
  out.look = look;
  return out;
}
// How far a free swimming seal must rise so it does not pass between the camera and her (it swims up and over). 0 away from that line, beyond her, and when
// the camera is at her own eyes (a photo). Continuous in every input: it fades in between `outer` and `inner` metres from the line on the ground.
export const VIEW = Object.freeze({ inner: 1.4, outer: 2.8, over: 1.15, past: 1.5 });
export function viewLift(/** @type {PoseOut} */ seal, /** @type {{ x: number, y?: number, z: number } | null | undefined} */ cat, /** @type {{ x: number, y: number, z: number } | null | undefined} */ cam) {
  if (!cat || !cam) return 0;
  const dx = cam.x - cat.x; const dz = cam.z - cat.z; const len = Math.hypot(dx, dz);
  const far = smooth(len - 1);
  if (far <= 0) return 0;
  const raw = ((seal.x - cat.x) * dx + (seal.z - cat.z) * dz) / (len * len);
  const u = clamp(raw, 0, 1 + VIEW.past / len);
  const off = Math.hypot(seal.x - cat.x - dx * u, seal.z - cat.z - dz * u);
  const w = far * smooth(raw * len + 0.5) * smooth((VIEW.outer - off) / (VIEW.outer - VIEW.inner));
  if (w <= 0) return 0;
  const eye = (cat.y ?? 0) + 0.3;
  return w * Math.max(0, eye + Math.min(1, u) * (cam.y - eye) + VIEW.over - seal.y);
}
// The sleeper: lying on its rock, breathing slowly. { x, y, z, yaw, breathe (-1 to 1) }.
export function sleeperPose(/** @type {{ yaw: number }} */ s, /** @type {number} */ t, out = /** @type {PoseOut} */ ({})) {
  out.x = SEAL_ROCK.x; out.z = SEAL_ROCK.z;
  out.y = reefY(SEAL_ROCK.x, SEAL_ROCK.z) + SEAL_ROCK.h + 0.2;
  out.yaw = s.yaw;
  out.breathe = Math.sin(Math.max(0, t) * 0.9);
  return out;
}

// ---- the octopuses ----------------------------------------------------------------------------------------------------
export const OCTO_TONES = Object.freeze([[232, 134, 64], [196, 62, 48], [140, 92, 170]].map((c) => Object.freeze(c))); // orange, red, purple (sRGB)
// octopusPose(o, t, hide, out): `hide` (0 to 1) is how far it has stepped back from her. { peek, wave, bz, tone [r,g,b], eyes (0 to 1 open) }. The body sits
// in the den's mouth; bz is the head's forward place in the den's own frame (+z out of the mouth).
export function octopusPose(/** @type {{ id: number }} */ o, /** @type {number} */ t, hide = 0, out = /** @type {OctoPose} */ ({})) {
  const T = Math.max(0, t);
  const ph = hash01(o.id + 1, SALTS.octo);
  const per = 21 + 5 * ph;
  const u = wrap1(T / per + ph);
  const calm = 1 - clamp(hide, 0, 1);
  out.peek = bump((u - 0.18) / 0.5) * calm;
  out.wave = bump((u - 0.36) / 0.22) * calm;
  out.bz = 0.05 + 0.55 * out.peek - 0.4 * (1 - calm);
  out.hide = 1 - calm;
  out.eyes = 1 - 0.85 * out.hide;
  const q = T / 8 + ph * 3;
  const i = Math.floor(q) % 3;
  const f = smooth((q - Math.floor(q) - 0.55) / 0.45); // a slow cycle: an eight second hold on each, a gentle turn to the next
  const A = OCTO_TONES[i]; const B = OCTO_TONES[(i + 1) % 3];
  out.tone = out.tone || [0, 0, 0];
  for (let c = 0; c < 3; c++) out.tone[c] = lerp(A[c], B[c], f) + 14 * out.wave;
  return out;
}
export const ARM_COUNT = 8;
export const WAVER = 3; // the arm that waves
// armSpine(o, pose, i, s, t, out): arm i at fraction s (0 base, 1 tip) of its length, in the den's frame. A pure function: the undulation is its own phase.
export function armSpine(/** @type {{ x: number, z: number, id?: number }} */ o, /** @type {object} */ pose, /** @type {number} */ i, /** @type {number} */ s, /** @type {number} */ t, out = /** @type {PoseOut} */ ({})) {
  const T = Math.max(0, t);
  const oid = o.id ?? 0;
  const P = /** @type {{ peek: number, hide: number, wave: number, bz: number }} */ (pose);
  const th = ((i - 3.5) / 3.5) * 1.25;
  const L = (0.5 + 0.42 * P.peek + 0.12 * hash01(oid * 8 + i, SALTS.octo)) * (1 - 0.35 * P.hide);
  const ph = i * 0.9 + oid * 1.7;
  const dist = L * s;
  const amp = (0.1 + 0.05 * P.peek) * s ** 1.3 * Math.sin(2.4 * s * 3 - 1.5 * T + ph);
  const bx = 0.17 * Math.sin(th); const bz = P.bz - 0.05 + 0.1 * Math.cos(th);
  let y = 0.06 + 0.22 * (1 - smooth(s / 0.35)) + 0.04 * s * Math.sin(1.2 * T + ph) + 0.2 * s ** 3 * (0.6 + 0.4 * Math.sin(0.7 * T + ph * 1.3));
  let x = bx + Math.sin(th) * dist + Math.cos(th) * amp;
  const z = bz + Math.cos(th) * dist - Math.sin(th) * amp;
  if (i === WAVER) { y += P.wave * 0.62 * s ** 1.2; x += P.wave * 0.14 * s * Math.sin(T * 5 + oid); }
  out.x = x; out.y = y; out.z = z;
  out.r = 0.065 * (1 - s) ** 0.9 + 0.012;
  return out;
}
// How far she is from an octopus's mouth (the place to measure shyness from): a metre out along the den's facing.
export const denMouth = (/** @type {{ x: number, z: number, yaw: number }} */ o) => ({ x: o.x + Math.sin(o.yaw) * 0.9, z: o.z + Math.cos(o.yaw) * 0.9 });

// ---- the dolphins -------------------------------------------------------------------------------------------------------
const LOOP = Object.freeze({ a: 10.5, b: 6.8, rot: 0.5, w: 0.29, archW: 0.95, arch: 0.8 });
// The loop's middle: her lagging point, kept so the whole loop stays inside the bounds.
export const dolphinCentre = (/** @type {{ x: number, z: number }} */ anchor, out = /** @type {PoseOut} */ ({})) => {
  out.x = clamp(anchor.x, REEF_BOUNDS.minX + 14, REEF_BOUNDS.maxX - 14);
  out.z = clamp(anchor.z, REEF_BOUNDS.minZ + 12, REEF_BOUNDS.maxZ - 12);
  return out;
};
const loopAt = (/** @type {PoseOut} */ c, /** @type {number} */ th, /** @type {PoseOut} */ out) => {
  const ex = LOOP.a * Math.cos(th); const ez = LOOP.b * Math.sin(th);
  const dx = -LOOP.a * Math.sin(th); const dz = LOOP.b * Math.cos(th);
  const cs = Math.cos(LOOP.rot); const sn = Math.sin(LOOP.rot);
  out.x = c.x + ex * cs - ez * sn; out.z = c.z + ex * sn + ez * cs;
  out.tx = dx * cs - dz * sn; out.tz = dx * sn + dz * cs;
  return out;
};
// dolphinPose(d, t, anchor, out): { x, y, z, yaw, pitch, roll, beat, size }. The parent glides the loop and arches in and out of a wave line (a sine, 0.8 m
// either side of DOLPHIN_LEVEL over the seabed); a calf rides beside it, a little behind, arching a little after.
export function dolphinPose(/** @type {{ id: number, role: string, size: number, side?: number, back?: number }} */ d, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ anchor, out = /** @type {PoseOut} */ ({})) {
  const T = Math.max(0, t);
  const c = dolphinCentre(anchor, {});
  const th = LOOP.w * T + hash01(7, SALTS.dolphin) * TAU - (d.back ?? 0);
  const p = loopAt(c, th, {});
  const sp = Math.hypot(p.tx, p.tz) || 1;
  const side = d.side ?? 0;
  const off = side * 1.25; // a calf beside, along the path's normal
  const x = p.x + (p.tz / sp) * off; const z = p.z - (p.tx / sp) * off;
  const arc = T * LOOP.archW + (d.role === 'calf' ? 0.55 + 0.35 * d.id : 0);
  const lift = 0.8 * smooth((14 - Math.hypot(x - 20, z + 20)) / 4); // over the wing's spires and the stage a little higher
  out.x = x; out.z = z;
  out.y = reefY(x, z) + DOLPHIN_LEVEL + LOOP.arch * Math.sin(arc) + lift;
  out.yaw = Math.atan2(p.tx, p.tz);
  out.pitch = Math.atan2(LOOP.arch * LOOP.archW * Math.cos(arc), LOOP.w * sp);
  out.roll = 0.07 * Math.sin(arc * 0.5 + d.id);
  out.beat = T * 5.4 + d.id * 1.3;
  out.size = d.size;
  return out;
}
