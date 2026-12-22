import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './hashmath.js';
import { dappleTrees } from './parkdapple.js';

// City Park beauty round (docs/beauty-backlog.md, PRK-5): a few leaves drift down from under the ten big crowns, sway as
// they fall, fade out near the grass and start again. ONE InstancedMesh of real leaf shapes (a folded pointed oval, 8 triangles, 0.16 to 0.24 m long: leaf-sized, not paddles; no light, no collider, no shadow,
// one draw), at most 24 falling leaves plus a loose uneven carpet of 28 lying under each big tree (12 and 14 on the low tier, none on lite or bare; under 2,500 triangles in all), in the tree's own greens mixed with gold, orange and russet.
// Each leaf's start is a fixed hash01 draw (no Math.random) inside the inner part of its crown's footprint, outside the
// trunk's ring and every collider, so every walk and both co-walkers see the same ones. Three.js names the mesh, its
// geometry and material with Math.random uuids, so they are made under withLocalUuids. A day look: render/dusk.js
// hides anything flagged dayOnly (and then the mesh is not drawn, so it does not update). Under reduced motion there is
// no clock: every leaf holds one fixed pleasant frame, mid-fall, fully visible.

export const LEAVES = Object.freeze({ max: 24, low: 12, size: 0.2, litter: 28, litterLow: 14, frozen: 0.45, y: 0.06, tris: 2500 });
const SALT = 0x1ea5;
// The tree's own greens first (its crown is green), then gold, orange and russet; the carpet draws from this list by weight.
const PALETTE = Object.freeze([[0.62, 0.72, 0.16], [0.92, 0.7, 0.1], [0.88, 0.42, 0.08], [0.72, 0.28, 0.07], [0.3, 0.52, 0.13], [0.42, 0.6, 0.15]]);
const WEIGHT = Object.freeze([1, 2, 2, 1, 2, 2]);
const pickCol = (/** @type {number} */ r) => { const tot = WEIGHT.reduce((a, b) => a + b, 0); let q = r * tot; for (let i = 0; i < WEIGHT.length; i++) { if (q < WEIGHT[i]) return i; q -= WEIGHT[i]; } return 0; };
const sizeOf = (/** @type {number} */ r) => 0.8 + 0.4 * r; // 0.16 to 0.24 m with LEAVES.size

/**
 * The loose carpet under each big tree: `per` resting leaves each, denser near the trunk, a few blown further out, no rows.
 * Fixed hash draws; clear of the trunk's ring and every collider.
 * @param {ReturnType<typeof dappleTrees>} trees @param {readonly { x: number, z: number, r: number }[]} colliders @param {number} per
 */
export function restingLeaves(trees, colliders, per) {
  /** @type {{ x: number, z: number, yaw: number, col: number, sz: number, tilt: number, roll: number }[]} */ const out = [];
  trees.forEach((t, i) => {
    const lo = 0.9 + 0.55 * t.s + 0.1, hi = t.R * 1.05;
    let made = 0;
    for (let j = 0; made < per && j < per * 6; j++) {
      const h = (/** @type {number} */ q) => hash01(t.x + j * 1.7, t.z - i * 0.3 - j * 0.11, SALT + 20 + q);
      const blown = h(5) < 0.12; // a few drift well past the crown's edge
      const d = blown ? hi + (0.5 + 2.2 * h(6)) : lo + (hi - lo) * h(2) * h(2) * h(2); // cubed: thick near the trunk, thinning out
      const a = h(1) * Math.PI * 2;
      const x = Math.round((t.x + Math.cos(a) * d) * 100) / 100, z = Math.round((t.z + Math.sin(a) * d) * 100) / 100;
      if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.15)) continue;
      out.push({ x, z, yaw: h(3) * Math.PI * 2, col: pickCol(h(4)), sz: sizeOf(h(7)), tilt: (h(8) - 0.5) * 0.7, roll: (h(9) - 0.5) * 0.7 }); made++; // a little curl, so they catch the eye from cat height
    }
  });
  return out;
}

/** @param {{ name?: string, rung?: number } | undefined} tier how many leaves the tier gets */
export function leafCount(tier) {
  if (tier && (tier.name === 'lite' || tier.name === 'bare' || (tier.rung ?? 0) >= 5)) return 0;
  return tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3) ? LEAVES.low : LEAVES.max;
}

/**
 * The leaves: slot k belongs to crown k mod (crown count); same on every call for the same trees.
 * @param {ReturnType<typeof dappleTrees>} trees @param {readonly { x: number, z: number, r: number }[]} colliders @param {number} n
 */
export function leafSpots(trees, colliders, n = LEAVES.max) {
  /** @type {{ x: number, z: number, top: number, sway: number, period: number, phase: number, sp: number, col: number, sz: number }[]} */ const out = [];
  if (!trees.length) return out;
  for (let k = 0; out.length < n && k < n * 8; k++) {
    const t = trees[k % trees.length];
    const h = (/** @type {number} */ s) => hash01(k * 0.73 + t.x, t.z - k * 0.41, SALT + s);
    const lo = 0.9 + 0.55 * t.s + 0.2, hi = t.R * 0.95; // from just past the mulch ring round the trunk to just inside the crown's edge
    if (hi < lo + 0.15) continue; // a crown too small to leave a band
    const a = h(1) * Math.PI * 2, d = lo + (hi - lo) * h(2);
    const x = Math.round((t.x + Math.cos(a) * d) * 100) / 100, z = Math.round((t.z + Math.sin(a) * d) * 100) / 100;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6)) continue;
    out.push({ x, z, top: Math.max(2.2, t.h - 0.2 * t.R), sway: 0.25 + 0.3 * h(3), period: 9 + 5 * h(4), phase: h(5), sp: h(6) * Math.PI * 2, col: pickCol(h(7)), sz: sizeOf(h(8)) });
  }
  return out;
}

/** One leaf at fall fraction u (0 at the crown, 1 at the grass): position and a brightness factor that fades in and out. */
export function leafAt(/** @type {ReturnType<typeof leafSpots>[number]} */ s, /** @type {number} */ u) {
  const th = u * 5.5 + s.sp;
  return { x: s.x + s.sway * Math.sin(th), y: s.top + (LEAVES.y - s.top) * u, z: s.z + s.sway * 0.6 * Math.cos(th * 0.8), k: Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.2) };
}

/** A real leaf: a pointed oval of 8 triangles, folded along its midrib so it catches light (1 unit long, along +x). */
export function leafGeometry() {
  const st = 3, pos = [], idx = [];
  for (let i = 0; i < st; i++) {
    const t = i / (st - 1), x = (t - 0.5), w = Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.24;
    pos.push(x, 0, -w, x, 0.035 * Math.sin(Math.PI * t) + 0.01, 0, x, 0, w); // left edge, midrib (lifted), right edge
  }
  for (let i = 0; i < st - 1; i++) { const a = i * 3, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat;
}

// Called once from build(), after the trees are planted. `tier` is the walk's quality record (undefined: high look).
export function addParkLeaves(/** @type {THREE.Scene} */ scene, /** @type {{ name?: string, rung?: number } | undefined} */ tier, /** @type {boolean} */ reducedMotion = false, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders = []) {
  const n = leafCount(tier);
  if (!n) return null;
  const spots = leafSpots(dappleTrees(scene), colliders, n);
  if (!spots.length) return null;
  const litter = restingLeaves(dappleTrees(scene), colliders, n === LEAVES.low ? LEAVES.litterLow : LEAVES.litter);
  const total = spots.length + litter.length;
  return withLocalUuids('park-leaves', () => {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, flatShading: true });
    const mesh = new THREE.InstancedMesh(leafGeometry(), mat, total);
    const o = new THREE.Object3D();
    const tint = new THREE.Color();
    const put = (/** @type {number} */ i, /** @type {number} */ col, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ pitch, /** @type {number} */ roll, /** @type {number} */ sc) => {
      o.position.set(x, y, z); o.rotation.set(roll, yaw, pitch, 'YZX'); o.scale.setScalar(Math.max(1e-4, sc * LEAVES.size));
      o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      const c = PALETTE[col]; tint.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); mesh.setColorAt(i, tint);
    };
    litter.forEach((l, j) => put(spots.length + j, l.col, l.x, LEAVES.y * 0.6 + 0.03, l.z, l.yaw, l.tilt, l.roll, l.sz));
    const update = (/** @type {number} */ t) => {
      spots.forEach((s, i) => {
        const u = reducedMotion ? LEAVES.frozen : (t / s.period + s.phase) % 1;
        const p = leafAt(s, u), land = Math.min(1, Math.max(0, (u - 0.8) / 0.2)); // the last fifth of the fall: it settles flat
        const spin = s.sp + u * 9, flutter = (1 - land) * 0.9 * Math.sin(u * 23 + s.sp);
        put(i, s.col, p.x, p.y, p.z, spin, flutter, (1 - land) * 0.7 * Math.cos(u * 17 + s.sp), Math.min(1, p.k * 3) * s.sz);
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    update(0);
    mesh.name = 'parkLeaves'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true, dressing: true, dayOnly: true });
    if (!reducedMotion) mesh.onBeforeRender = () => update(performance.now() / 1000);
    Object.assign(mesh.userData, { leaves: { spots, litter, update } });
    scene.add(mesh);
    return mesh;
  });
}
