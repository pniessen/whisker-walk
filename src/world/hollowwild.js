// =============================================================================
// HARVEST HOLLOW, BEAUTY PASS: WILD ANIMALS (the drawing). A wild rabbit (agouti brown, pale belly and muzzle, rust nape, white scut, long ears with dark tips), a wood mouse (sandy back,
// white belly, big black eyes, big round ears, a long pink tail) and a common toad (warty olive-brown, golden eyes, pale throat, dark glands) as rounded ellipsoids in vertex colours, each
// species ONE geometry drawn as ONE InstancedMesh: three draws for the lot, about 2,400 triangles. Where they are and what they do is hollowwildplan.js (pure, seeded, a function of one clock);
// here only the shapes and the per-frame matrices. No light, no collider, no shadow cast; LOW draws half the animals, LITE none; reduced motion holds the plan's still frame.
// Part of the lazy stage (hollowstageb.js wraps the life slot with addWild); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as W from './hollowwildplan.js';

/** One rounded part: an ellipsoid of radii (rx, ry, rz) at (x, y, z), painted one colour, `w` x `h` segments, with optional pitch, roll and yaw. */
const ell = (/** @type {number[]} */ r, /** @type {number[]} */ at, /** @type {number} */ hex, /** @type {number} */ w = 6, /** @type {number} */ h = 4, o = {}) =>
  K.paint(K.place(new THREE.SphereGeometry(1, w, h), at[0], at[1], at[2], { sx: r[0], sy: r[1], sz: r[2], ...o }), hex, 0);
/** Merges the parts into one geometry and shades it the way a thing sitting on the grass is lit: darker low down, a little lighter on top (a vertex-colour occlusion; no light). */
function body(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {number} */ height) {
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  const pos = g.attributes.position, col = g.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const k = 0.78 + 0.22 * Math.min(1, Math.max(0, pos.getY(i) / height));
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
  return g;
}

/** One long ear on side `s` (-1 left, 1 right): the ear, its pink inner face and its dark tip, tilted together (out in a V and back) about the ear's root on the head. */
function ear(/** @type {number} */ s, /** @type {number} */ hex, /** @type {number} */ inner, /** @type {number} */ tip) {
  const part = (/** @type {number[]} */ r, /** @type {number[]} */ at, /** @type {number} */ c, /** @type {number} */ w, /** @type {number} */ h) => {
    const g = K.paint(new THREE.SphereGeometry(1, w, h).scale(r[0], r[1], r[2]).translate(at[0], at[1], at[2]), c, 0);
    g.rotateZ(-s * 0.2); g.rotateX(-0.3); g.translate(s * 0.05, 0.3, 0.2);
    return g;
  };
  return [part([0.03, 0.14, 0.05], [0, 0.12, 0], hex, 5, 4), part([0.016, 0.1, 0.03], [0, 0.115, 0.036], inner, 4, 3), part([0.027, 0.04, 0.045], [0, 0.245, 0], tip, 4, 3)];
}

/** A wild rabbit crouched to graze, facing +z: round back and haunches, a small head low in front, long ears, a white scut. About 430 triangles. */
export function rabbitGeometry() {
  const B = 0x8a6c4c, BD = 0x7a5e42, PALE = 0xe2d3b4, DARK = 0x2a1c14;
  return body([
    ell([0.15, 0.15, 0.25], [0, 0.2, -0.03], B, 7, 5), // the round back
    ell([0.1, 0.14, 0.15], [-0.1, 0.17, -0.13], BD, 6, 3), ell([0.1, 0.14, 0.15], [0.1, 0.17, -0.13], BD, 6, 3), // the thighs
    ell([0.12, 0.07, 0.2], [0, 0.085, 0.02], PALE, 6, 3), // the pale belly
    ell([0.09, 0.09, 0.115], [0, 0.265, 0.27], 0x93754f, 7, 4), // the head
    ell([0.055, 0.045, 0.06], [0, 0.24, 0.355], PALE, 5, 3), ell([0.018, 0.016, 0.014], [0, 0.255, 0.41], 0xc88a84, 4, 3), // the muzzle and the pink nose
    ell([0.02, 0.024, 0.02], [-0.08, 0.295, 0.305], 0x1c1410, 4, 3), ell([0.02, 0.024, 0.02], [0.08, 0.295, 0.305], 0x1c1410, 4, 3), // the eyes
    ...ear(-1, B, 0xc99a8a, DARK), ...ear(1, B, 0xc99a8a, DARK), // the long ears (pink inside, dark at the tips)
    ell([0.055, 0.055, 0.055], [0, 0.2, -0.31], 0xf4efe6, 5, 4), // the white scut
    ell([0.032, 0.026, 0.06], [-0.055, 0.026, 0.255], 0xc8b08c, 4, 3), ell([0.032, 0.026, 0.06], [0.055, 0.026, 0.255], 0xc8b08c, 4, 3), // the forepaws
    ell([0.04, 0.03, 0.1], [-0.13, 0.03, -0.12], 0xb89c78, 4, 3), ell([0.04, 0.03, 0.1], [0.13, 0.03, -0.12], 0xb89c78, 4, 3), // the hind feet
  ], 0.5);
}

/** A wood mouse, facing +z: a sandy back, white belly, big black eyes, big round ears, a long thin pink tail. About 230 triangles. */
export function mouseGeometry() {
  const SAND = 0xa87a4c, EAR = 0xc89a82;
  return body([
    ell([0.07, 0.065, 0.11], [0, 0.07, 0], SAND, 6, 4),
    ell([0.06, 0.035, 0.09], [0, 0.04, 0.01], 0xf0e4cc, 5, 3), // the white belly
    ell([0.05, 0.047, 0.065], [0, 0.095, 0.105], 0xb08052, 6, 4), // the head
    ell([0.022, 0.02, 0.03], [0, 0.085, 0.165], 0xe8d4b8, 4, 3), // the snout
    ell([0.016, 0.019, 0.016], [-0.036, 0.11, 0.14], 0x14100c, 4, 3), ell([0.016, 0.019, 0.016], [0.036, 0.11, 0.14], 0x14100c, 4, 3), // the big black eyes
    ell([0.03, 0.036, 0.008], [-0.04, 0.14, 0.085], EAR, 5, 3, { yaw: 0.5 }), ell([0.03, 0.036, 0.008], [0.04, 0.14, 0.085], EAR, 5, 3, { yaw: -0.5 }), // the big round ears
    K.paint(K.place(new THREE.ConeGeometry(0.011, 0.2, 5, 1), 0, 0.05, -0.2, { pitch: -Math.PI / 2 - 0.12 }), 0xd4a79a, 0), // the long tail
    ell([0.016, 0.012, 0.03], [-0.045, 0.012, -0.05], 0xf0e4cc, 4, 3), ell([0.016, 0.012, 0.03], [0.045, 0.012, -0.05], 0xf0e4cc, 4, 3), // the hind feet
  ], 0.16);
}

/** A common toad, squat, facing +z: a warty olive-brown back with dark blotches, a pale throat, golden eyes with a dark slit, a gland behind each eye, folded hind legs. About 300 triangles. */
export function toadGeometry() {
  const OL = 0xa08a52, DK = 0x6c5a38;
  return body([
    ell([0.13, 0.095, 0.15], [0, 0.09, -0.01], OL, 7, 4),
    ell([0.045, 0.02, 0.05], [-0.04, 0.178, -0.04], DK, 4, 3), ell([0.04, 0.02, 0.045], [0.05, 0.172, -0.07], DK, 4, 3), // the blotches on the back
    ell([0.1, 0.04, 0.12], [0, 0.04, 0.03], 0xe0d2a2, 6, 3), // the pale belly and throat
    ell([0.09, 0.058, 0.07], [0, 0.1, 0.115], 0xb09a5c, 6, 4), // the head
    ell([0.03, 0.03, 0.03], [-0.055, 0.15, 0.115], 0xd8a02a, 5, 3), ell([0.03, 0.03, 0.03], [0.055, 0.15, 0.115], 0xd8a02a, 5, 3), // the golden eyes
    ell([0.018, 0.009, 0.012], [-0.058, 0.158, 0.143], 0x14100c, 4, 2), ell([0.018, 0.009, 0.012], [0.058, 0.158, 0.143], 0x14100c, 4, 2), // their dark slits
    ell([0.032, 0.02, 0.05], [-0.075, 0.13, -0.005], 0x5a4a30, 4, 3), ell([0.032, 0.02, 0.05], [0.075, 0.13, -0.005], 0x5a4a30, 4, 3), // the glands
    ell([0.04, 0.05, 0.08], [-0.12, 0.055, -0.08], 0x8a7444, 5, 3), ell([0.04, 0.05, 0.08], [0.12, 0.055, -0.08], 0x8a7444, 5, 3), // the folded hind legs
    ell([0.028, 0.04, 0.03], [-0.07, 0.04, 0.13], 0xa08a52, 4, 3), ell([0.028, 0.04, 0.03], [0.07, 0.04, 0.13], 0xa08a52, 4, 3), // the forelegs
  ], 0.2);
}

const GEOS = { rabbit: rabbitGeometry, mouse: mouseGeometry, toad: toadGeometry };

/** Adds the wild animals to a life object (hollowlife.js's) by wrapping update and dispose and keeping every other member. LITE adds nothing. */
export function addWild(/** @type {ReturnType<typeof import('./hollowlife.js').createHollowLife>} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null } | undefined} */ ctx) {
  const plan = W.wildFor(W.wildPlan(), ctx?.tier);
  if (!plan.length || !life.group) return life;
  const still = !!ctx?.reducedMotion;
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const sets = /** @type {const} */ (['rabbit', 'mouse', 'toad']).map((kind) => {
    const list = plan.filter((w) => w.kind === kind);
    if (!list.length) return null;
    const geo = GEOS[kind](), mesh = new THREE.InstancedMesh(geo, mat, list.length);
    mesh.name = `hollow:wild:${kind}`;
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    life.group.add(mesh);
    return { list, geo, mesh };
  }).filter((s) => s !== null);
  const dummy = new THREE.Object3D(), pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, sx: 1, sy: 1, sz: 1, alert: 0 };
  dummy.rotation.order = 'YXZ';
  let T = W.WILD_STILL_T, disposed = false;
  function draw(/** @type {number} */ dt, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (!still) T += Math.min(dt, 0.1);
    for (const s of sets) {
      s.list.forEach((w, i) => {
        W.wildPose(w, T, cat, pose);
        dummy.position.set(pose.x, pose.y, pose.z);
        dummy.rotation.set(pose.pitch, pose.yaw, 0);
        dummy.scale.set(pose.sx, pose.sy, pose.sz);
        dummy.updateMatrix();
        s.mesh.setMatrixAt(i, dummy.matrix);
      });
      s.mesh.instanceMatrix.needsUpdate = true;
    }
  }
  draw(0, undefined);
  return {
    ...life,
    wild: { count: plan.length, meshes: sets.map((s) => s.mesh) },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (!disposed) draw(dt, cat);
    },
    dispose() {
      life.dispose();
      if (disposed) return;
      disposed = true;
      for (const s of sets) { life.group.remove(s.mesh); s.mesh.dispose(); s.geo.dispose(); }
      mat.dispose();
    },
  };
}
