// Skyreach, the WILD ANIMALS (beauty pass): three small meadow animals that really live together on a high, grassy shelf above the cloud line, as in the Alps and Tatras:
// an alpine marmot (grazes, then rears up like a sentry to look at the cat), a mountain hare (sits, ears up, hops off when the cat walks right up) and a pika (a round little
// grass-gatherer who stands tall and trots a few steps). Each is ONE merged, vertex-coloured mesh (one draw call apiece, shared lit material), facing +z, standing on y = 0.
// Seeded placement (hash01 round fixed anchors off the path), no collider, no light, clock-driven motion only; reduced motion holds each in a calm sitting still frame;
// LOW draws one of the three, LITE none. Made by skyreachlife.js once the place's life starts (its lazy stage). Our own looks: no real show's or brand's animals.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './skyreachplan.js';

/** Where each animal lives (home) and where it goes when the cat comes close (away), on island A's meadow, clear of the path (z = 0), the flowers and Wisp. */
export const ANIMALS = Object.freeze([
  { id: 'marmot', x: -5.4, z: 4.2, ax: -8.4, az: 6.4, scale: 2.3, reach: 7, shy: 0 },
  { id: 'hare', x: 4.6, z: 4.8, ax: 8.2, az: 7.4, scale: 2.2, reach: 5, shy: 3.2 },
  { id: 'pika', x: -1.4, z: -4.6, ax: -3.6, az: -7.2, scale: 2.7, reach: 5, shy: 2.4 },
]);
export const FAUNA_MAX_TRIANGLES = 2400;
const SEED = 41;

/** Home and away points: the anchors, nudged a little by the seed so no two walks of the code differ (the same every time), then pulled inside the meadow. */
export function animalSpots() {
  return ANIMALS.map((a, i) => {
    const jx = (hash01(a.x, a.z, SEED + i) - 0.5) * 0.8;
    const jz = (hash01(a.z, a.x, SEED + i * 7) - 0.5) * 0.8;
    return { ...a, x: a.x + jx, z: a.z + jz, ax: a.ax + jx, az: a.az + jz };
  });
}

const INK = 0x241a14;
const ell = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {{ yaw?: number, pitch?: number, roll?: number }} */ o = {}, w = 8, h = 5) =>
  K.paint(K.place(new THREE.SphereGeometry(1, Math.max(5, w - 2), Math.max(3, h - 1)), x, y, z, { sx: rx, sy: ry, sz: rz, ...o }), hex, (x * 7 + z * 3) % 2 - 0.5);
/** Both sides of a pair: the piece at x and its mirror at -x. */
const pair = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {{ yaw?: number, pitch?: number, roll?: number }} */ o = {}, w = 8, h = 5) =>
  [ell(rx, ry, rz, -x, y, z, hex, { ...o, roll: -(o.roll ?? 0), yaw: -(o.yaw ?? 0) }, w, h), ell(rx, ry, rz, x, y, z, hex, o, w, h)];

let _mat = /** @type {THREE.Material | null} */ (null);
const material = () => (_mat ??= litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }));

/** An alpine marmot, grazing pose: a tawny, barrel-bodied ground squirrel with a dark cap, pale muzzle, short ears and a bushy dark tail. Origin at the haunches (so rearing pivots there). */
function marmotParts() {
  const FUR = 0xa08966, BACK = 0x786244, BELLY = 0xd2bf94, CAP = 0x6c4e2c, CREAM = 0xe6d6b0, CHEEK = 0xb49c72, PAW = 0x4e3a24;
  return [
    ell(0.2, 0.17, 0.34, 0, 0.2, 0.2, FUR, {}, 10, 7), // the barrel
    ell(0.19, 0.09, 0.3, 0, 0.3, 0.2, BACK, {}, 10, 5), // the darker saddle
    ell(0.17, 0.09, 0.26, 0, 0.1, 0.22, BELLY, {}, 8, 5), // pale belly
    ...pair(0.095, 0.15, 0.2, 0.15, 0.17, 0, FUR, {}, 8, 6), // haunches
    ...pair(0.05, 0.03, 0.1, 0.14, 0.03, 0.08, PAW), // hind feet
    ...pair(0.045, 0.12, 0.05, 0.1, 0.1, 0.42, FUR, {}, 6, 4), // front legs
    ...pair(0.05, 0.03, 0.075, 0.1, 0.03, 0.46, PAW), // front paws
    ell(0.15, 0.13, 0.17, 0, 0.24, 0.62, CAP, {}, 10, 7), // the head
    ell(0.065, 0.055, 0.08, 0, 0.19, 0.77, CREAM, {}, 8, 5), // pale muzzle
    ...pair(0.05, 0.06, 0.07, 0.085, 0.2, 0.7, CHEEK, {}, 6, 4), // cheeks
    ell(0.028, 0.022, 0.02, 0, 0.215, 0.85, INK, {}, 5, 3), // nose
    ...pair(0.022, 0.028, 0.016, 0.105, 0.29, 0.7, INK, {}, 5, 3), // eyes
    ...pair(0.03, 0.04, 0.02, 0.095, 0.37, 0.58, CAP, {}, 5, 3), // short round ears
    ell(0.085, 0.075, 0.2, 0, 0.17, -0.3, PAW, { pitch: 0.18 }, 8, 5), // the bushy tail
  ].map((g) => g.translate(0, 0, -0.2));
}

/** A mountain hare in its summer coat: grey-brown, white belly and scut, long black-tipped ears, big dark eyes, long hind feet. Origin at the haunches. */
function hareParts() {
  const FUR = 0x94826a, BACK = 0x766650, WHITE = 0xf0eadc, EAR = 0xb59a78, TIP = 0x2a2018, PINK = 0xd89a8c;
  return [
    ell(0.15, 0.17, 0.3, 0, 0.22, 0.12, FUR, { pitch: -0.12 }, 10, 7), // the body, a little uphill
    ell(0.14, 0.08, 0.26, 0, 0.32, 0.12, BACK, { pitch: -0.12 }, 8, 5), // darker back
    ell(0.12, 0.09, 0.22, 0, 0.1, 0.14, WHITE, {}, 8, 5), // white belly
    ...pair(0.075, 0.16, 0.2, 0.13, 0.19, 0, FUR, {}, 8, 6), // big haunches
    ...pair(0.04, 0.025, 0.15, 0.13, 0.025, 0.1, WHITE), // long hind feet
    ...pair(0.035, 0.13, 0.04, 0.07, 0.12, 0.34, FUR, {}, 6, 4), // front legs
    ...pair(0.04, 0.025, 0.06, 0.07, 0.025, 0.37, WHITE), // front paws
    ell(0.095, 0.1, 0.13, 0, 0.36, 0.44, FUR, {}, 10, 7), // the head
    ell(0.06, 0.055, 0.08, 0, 0.32, 0.54, WHITE, {}, 8, 5), // pale muzzle
    ell(0.022, 0.018, 0.016, 0, 0.345, 0.62, PINK, {}, 5, 3), // pink nose
    ...pair(0.032, 0.04, 0.02, 0.085, 0.4, 0.5, 0xd8a64a, {}, 6, 4), // amber eye ring
    ...pair(0.022, 0.028, 0.016, 0.09, 0.4, 0.51, INK, {}, 5, 3), // big dark eyes
    ...pair(0.032, 0.17, 0.018, 0.055, 0.6, 0.38, EAR, { roll: 0.14 }, 6, 5), // the long ears
    ...pair(0.022, 0.1, 0.012, 0.055, 0.6, 0.386, PINK, { roll: 0.14 }, 5, 4), // their pink insides
    ...pair(0.03, 0.05, 0.016, 0.09, 0.75, 0.38, TIP, { roll: 0.22 }, 5, 4), // black ear tips
    ell(0.06, 0.06, 0.06, 0, 0.22, -0.2, WHITE, {}, 8, 5), // the white scut
  ].map((g) => g.translate(0, 0, -0.12));
}

/** A pika: a round, tailless, big-eared grey-brown little mountain hay-maker, with a tuft of grass in its mouth. Origin at the haunches. */
function pikaParts() {
  const FUR = 0x8f8068, BACK = 0x6f604a, BELLY = 0xcdbfa0, PAW = 0x5a4c3a, GREEN = 0x7fae4e;
  return [
    ell(0.115, 0.115, 0.15, 0, 0.12, 0.05, FUR, {}, 10, 7), // the ball of a body
    ell(0.1, 0.06, 0.13, 0, 0.18, 0.05, BACK, {}, 8, 5), // a darker back
    ell(0.08, 0.05, 0.1, 0, 0.05, 0.08, BELLY, {}, 6, 4), // belly
    ...pair(0.04, 0.05, 0.08, 0.075, 0.07, -0.02, FUR, {}, 6, 4), // haunches
    ...pair(0.025, 0.018, 0.05, 0.075, 0.018, 0.04, PAW, {}, 5, 3), // hind feet
    ...pair(0.022, 0.06, 0.025, 0.055, 0.06, 0.17, FUR, {}, 5, 4), // front legs
    ell(0.09, 0.085, 0.1, 0, 0.17, 0.2, FUR, {}, 10, 7), // the round head
    ell(0.05, 0.045, 0.055, 0, 0.145, 0.28, BELLY, {}, 7, 5), // muzzle
    ell(0.016, 0.013, 0.012, 0, 0.16, 0.332, INK, {}, 5, 3), // nose
    ...pair(0.014, 0.018, 0.011, 0.068, 0.2, 0.25, INK, {}, 5, 3), // beady eyes
    ...pair(0.04, 0.05, 0.014, 0.06, 0.26, 0.15, FUR, { roll: 0.2 }, 7, 5), // big round ears
    ...pair(0.026, 0.034, 0.01, 0.06, 0.26, 0.16, 0xd9a99a, { roll: 0.2 }, 5, 4), // pink inside
    ell(0.04, 0.012, 0.02, 0.03, 0.12, 0.33, GREEN, { yaw: 0.4 }, 5, 3), // the grass blade in its mouth
  ].map((g) => g.translate(0, 0, -0.05));
}

const BUILDERS = { marmot: marmotParts, hare: hareParts, pika: pikaParts };

/** @param {THREE.Object3D} o */
export function triangles(o) {
  let n = 0;
  o.traverse((c) => { const m = /** @type {THREE.Mesh} */ (c); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  return n;
}

/** How many of the three a tier draws: all on a high one, one on a low one, none at all on the lite rung. @param {{ name?: string, shadows?: boolean, bare?: boolean, rung?: number } | null | undefined} tier */
export function faunaCount(tier) {
  if (!tier) return ANIMALS.length;
  if (tier.bare === true || tier.shadows === false || tier.name === 'lite') return 0;
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 1 : ANIMALS.length;
}

const ease = (/** @type {number} */ u) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };

/**
 * The animals, made and posed. `update(dt, clock, cat)` moves them by the walk's clock only; with reduced motion nothing ever moves.
 * @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, shadows?: boolean, bare?: boolean, rung?: number } | null }} ctx
 */
export function createSkyFauna(ctx) {
  const still = !!ctx.reducedMotion;
  const n = faunaCount(ctx.tier);
  const spots = animalSpots().slice(0, n);
  const root = new THREE.Group();
  root.name = 'skyreach:fauna';
  const actors = spots.map((s, i) => {
    const g = mergeGeometries(BUILDERS[/** @type {'marmot' | 'hare' | 'pika'} */ (s.id)]());
    const mesh = new THREE.Mesh(g, material());
    mesh.name = `skyreach:${s.id}`;
    mesh.userData.noCast = true;
    mesh.userData.noMerge = true;
    mesh.userData.noContactShadow = true;
    mesh.receiveShadow = true;
    const body = new THREE.Group(); // the pivot at the haunches: rears up, crouches
    body.add(mesh);
    const holder = new THREE.Group();
    holder.add(body);
    holder.scale.setScalar(s.scale);
    holder.position.set(s.x, 0.02, s.z);
    holder.rotation.y = still ? 0.6 + i * 0.9 : Math.atan2(0 - s.x, 0 - s.z);
    root.add(holder);
    return { s, holder, body, x: s.x, z: s.z, yaw: holder.rotation.y, rear: 0, hop: 0, moving: false, spooked: false };
  });
  ctx.scene.add(root);
  if (still) actors.forEach((a) => { a.body.rotation.x = a.s.id === 'marmot' ? -0.4 : a.s.id === 'pika' ? -0.18 : -0.12; }); // a pleasant sitting, alert still frame

  return {
    root,
    actors,
    /** @param {number} dt @param {number} clock @param {{ x: number, z: number } | null | undefined} cat */
    update(dt, clock, cat) {
      if (still || !(dt > 0)) return;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const s = a.s;
        const dist = cat ? Math.hypot(cat.x - a.x, cat.z - a.z) : 99;
        const near = dist < s.reach;
        a.spooked = s.shy > 0 && (dist < s.shy || (a.spooked && dist < s.shy * 2.2)); const spook = a.spooked; // the shy ones go to their away spot while the cat is close, and come back after
        const goal = spook ? { x: s.ax, z: s.az } : { x: s.x, z: s.z };
        const gx = goal.x - a.x, gz = goal.z - a.z;
        const gd = Math.hypot(gx, gz);
        const speed = spook ? 1.5 : 0.45;
        a.moving = gd > 0.12;
        let face = a.yaw;
        if (a.moving) {
          const step = Math.min(gd, speed * dt);
          a.x += (gx / gd) * step;
          a.z += (gz / gd) * step;
          face = Math.atan2(gx, gz);
          a.hop += dt * (spook ? 9 : 5);
        } else if (near && cat) face = Math.atan2(cat.x - a.x, cat.z - a.z); // she is looked at, calmly
        else face = s.id === 'hare' ? a.yaw + Math.sin(clock * 0.3 + i * 2.1) * 0.0015 : a.yaw + Math.sin(clock * 0.45 + i * 1.7) * 0.004; // a slow look about
        let dy = face - a.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        a.yaw += dy * Math.min(1, dt * (a.moving ? 6 : 2.2));
        const wantRear = s.id === 'marmot' ? (near ? 1 : 0.18 + 0.1 * Math.sin(clock * 0.37)) : s.id === 'hare' ? (near && !a.moving ? 0.7 : 0.2) : (near ? 0.8 : 0.1);
        a.rear += (wantRear - a.rear) * Math.min(1, dt * 2.4);
        const hopY = a.moving ? Math.abs(Math.sin(a.hop)) * (spook ? 0.22 : 0.07) : 0;
        const breath = 1 + Math.sin(clock * (s.id === 'pika' ? 5.5 : 2.2) + i) * 0.012;
        const graze = s.id === 'marmot' && !near ? Math.max(0, Math.sin(clock * 0.5)) * 0.12 : 0; // dips the head to the grass now and then
        a.body.rotation.x = -a.rear * (s.id === 'marmot' ? 0.7 : s.id === 'hare' ? 0.35 : 0.5) + graze;
        a.body.scale.set(1, breath, 1);
        a.holder.position.set(a.x, 0.02 + hopY, a.z);
        a.holder.rotation.y = a.yaw;
      }
    },
    dispose() {
      ctx.scene.remove(root);
      actors.forEach((a) => a.body.children.forEach((m) => /** @type {THREE.Mesh} */ (m).geometry.dispose()));
    },
  };
}

/** True when a point lies well inside island A's meadow (the rim's puffs are about 1.3 m wide). @param {number} x @param {number} z */
export const inMeadow = (x, z) => ((x - P.ISLAND_A.x) / (P.ISLAND_A.rx - 3)) ** 2 + ((z - P.ISLAND_A.z) / (P.ISLAND_A.rz - 3)) ** 2 <= 1;
