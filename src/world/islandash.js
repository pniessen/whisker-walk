// THE ISLAND beauty pass "big plants": the Old Ash. The tree drew as a bare, evenly tapered post under one smooth faceted ball. Here the whole tree is replaced (nothing old is left on it): a fat furrowed bole with
// root flare and a few buttress roots (its foot no wider than its collider, r 1.0), dividing at about three metres into three thick limbs, and on each limb a crown from the nature kit (makeTreeCrown, 'broadleaf':
// forks, each with leaf clusters and sky between), at 1.15 to 1.3 times its natural size. The kit's own trunk is sunk inside the limb it stands on, so every crown rises from wood that is already there.
// The limb the golden mouse sits on (island.js) still leaves the bole at 2 m. One bark mesh (the bole and limbs, one draw) and one instanced kit mesh (the three crowns, one draw), no light, no collider (the
// old one is the bole's), no random number and no clock of its own (the walk's time comes in through update). The crowns keep every tier (`keep: 'all'`): HIGH the full shape, LOW the cheap one, LITE the far
// post-and-lump, so the Ash is never a bare post; reduced motion holds the kit's still frame.
import * as THREE from 'three';
import { makeTreeCrown } from './natureplant.js';
import { hash01 } from './hashmath.js';
import { litMaterial, surfaceProps } from '../render/materials.js';

export const ASH_SEED = 17;
const GREENS = [0x5d8c3d, 0x6e9d47, 0x4f7e36, 0x7aa84f];
const BARK = 0x857868, BARK_DARK = 0x4f463a, MOSS = 0x5f7040;
const BOLE_TOP = 3.0;

/** The three limbs, pure: where each leaves the bole (angle) and where it ends, with the crown that stands on its end. @param {number} cx @param {number} cz */
export function ashLimbs(cx, cz) {
  const spec = [
    { a: 0.5, reach: 1.7, rise: 4.3, scale: 1.3 },
    { a: 0.5 + 2.2, reach: 1.5, rise: 4.0, scale: 1.15 },
    { a: 0.5 + 4.3, reach: 1.6, rise: 4.15, scale: 1.25 },
  ];
  return spec.map((s, i) => {
    const dx = Math.cos(s.a), dz = Math.sin(s.a);
    return { ...s, dx, dz, x: cx + dx * s.reach, z: cz + dz * s.reach, endY: s.rise, yaw: hash01(cx + i, cz, 71) * 6.283 };
  });
}
/** The crowns' placements (the kit trunk foot 1.2 m under the limb end). @param {number} cx @param {number} cz */
export function ashCrowns(cx, cz) {
  return ashLimbs(cx, cz).map((l) => ({ x: l.x, z: l.z, y: l.endY - 0.7, scale: l.scale, yaw: l.yaw }));
}

/** The bole's radius at height y: a shaft that eases in, a flare over the last half metre and five buttress roots (at most 1.0 m, the collider's own). @param {number} y @param {number} a */
const boleRadius = (y, a) => (0.8 - 0.1 * (y / BOLE_TOP) + 0.12 * Math.exp(-y / 0.45) + 0.1 * Math.exp(-y / 0.7) * Math.max(0, Math.cos(5 * a + 0.8)) ** 2) * (y < 2.7 ? 1 : Math.max(0.04, 1 - (((y - 2.7) / 0.8) ** 1.6)));

/** Ring i of a tube around a curve: sides points, ridged by a hash so the bark is furrowed, not a smooth cone. */
function tube(/** @type {THREE.Vector3[]} */ pts, /** @type {number} */ segs, /** @type {number} */ sides, /** @type {(t: number, a: number, p: THREE.Vector3) => number} */ radius, /** @type {(t: number, ridge: number, p: THREE.Vector3) => THREE.Color} */ colour, /** @type {number} */ salt) {
  const curve = new THREE.CatmullRomCurve3(pts), frames = curve.computeFrenetFrames(segs, false);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, c = curve.getPoint(t), n = frames.normals[i], bi = frames.binormals[i];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2, ridge = hash01(k * 1.3 + salt, Math.floor(i / 2) * 1.7, 83) - 0.5, furrow = (k % 2) * 0.05;
      const r = radius(t, a, c) * (1 + ridge * 0.16 - furrow);
      const p = new THREE.Vector3().copy(c).addScaledVector(n, Math.cos(a) * r).addScaledVector(bi, Math.sin(a) * r);
      pos.push(p.x, p.y, p.z);
      const k2 = colour(t, ridge - furrow * 2, c);
      col.push(k2.r, k2.g, k2.b);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let k = 0; k < sides; k++) {
      const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = a + sides, d = b + sides;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  // wind the triangles outward whichever way the curve's frame turned: the first one's face must look away from the axis
  const P = g.attributes.position, A = new THREE.Vector3().fromBufferAttribute(P, idx[0]), B = new THREE.Vector3().fromBufferAttribute(P, idx[1]), C = new THREE.Vector3().fromBufferAttribute(P, idx[2]);
  const nrm = new THREE.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A)), out = A.clone().sub(curve.getPoint(0));
  out.y = 0;
  if (nrm.dot(out) < 0) { for (let j = 0; j < idx.length; j += 3) { [idx[j + 1], idx[j + 2]] = [idx[j + 2], idx[j + 1]]; } g.setIndex(idx); }
  g.computeVertexNormals();
  return g;
}

const tint = new THREE.Color();
/** Bark colour: pale grey-brown ridges, dark furrows, moss on the north side of the foot. @param {number} t @param {number} ridge @param {number} mossy */
function barkColour(t, ridge, mossy) {
  tint.setHex(BARK).lerp(new THREE.Color(BARK_DARK), Math.min(1, Math.max(0, 0.5 - ridge * 2.4)) * 0.8).multiplyScalar(0.85 + t * 0.2);
  if (mossy > 0) tint.lerp(new THREE.Color(MOSS), mossy);
  return tint.clone();
}

/** The bole and the three limbs, one mesh in the old tree's own frame (the ash group is scaled by `s`, so every length here is divided by it). */
export function ashWood(/** @type {number} */ s) {
  const bole = tube([new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(0.03, 1.2, 0.02), new THREE.Vector3(0, 2.4, 0.04), new THREE.Vector3(0, BOLE_TOP + 0.5, 0)], 12, 14,
    (t, a, p) => boleRadius(Math.max(0, p.y), a), (t, ridge, p) => barkColour(t, ridge, Math.max(0, 0.7 - p.y) * 0.5), 3);
  const parts = [bole];
  for (const [i, l] of ashLimbs(0, 0).entries()) {
    const d = new THREE.Vector3(l.dx, 0, l.dz);
    const at = (/** @type {number} */ f, /** @type {number} */ y) => d.clone().multiplyScalar(l.reach * f).setY(y);
    parts.push(tube([at(0.05, 2.6), at(0.45, 2.95), at(0.9, l.endY - 1.0), at(1, l.endY - 0.7), at(1, l.endY - 0.2), at(1, l.endY + 0.9)], 10, 6,
      (t, a, p) => (p.y < l.endY - 0.7 ? 0.48 - 0.04 * Math.max(0, (p.y - 3) / 1.2) : p.y < l.endY ? 0.44 - 0.2 * ((p.y - (l.endY - 0.7)) / 0.7) : 0.24 - 0.18 * Math.min(1, (p.y - l.endY) / 0.9)), (t, ridge) => barkColour(0.6 + t * 0.3, ridge, 0), 30 + i * 7));
  }
  const merged = mergeParts(parts);
  merged.scale(1 / s, 1 / s, 1 / s);
  return merged;
}
function mergeParts(/** @type {THREE.BufferGeometry[]} */ geos) {
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  let base = 0;
  for (const g of geos) {
    const P = g.attributes.position, C = g.attributes.color, I = /** @type {THREE.BufferAttribute} */ (g.index);
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); col.push(C.getX(i), C.getY(i), C.getZ(i)); }
    for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + base);
    base += P.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  return out;
}

/**
 * Replaces everything b.tree drew of the Old Ash (its post and its ball) with the bole, the limbs and the kit's three crowns; the group stays (the mouse's limb, the fade box, the canopy record).
 * Returns the kit's plant for the life to move and dispose.
 * @param {THREE.Group} ash @param {THREE.Scene} scene @param {{ x: number, z: number, scale: number }} at @param {{ quality?: unknown, reducedMotion?: boolean }} [water]
 */
export function dressAsh(ash, scene, at, water = {}) {
  for (const c of [...ash.children]) { ash.remove(c); /** @type {THREE.Mesh} */ (c).geometry?.dispose(); } // the post and the ball (call this before the limb is added)
  const wood = new THREE.Mesh(ashWood(at.scale), litMaterial(0xffffff, { ...surfaceProps('bark'), vertexColors: true }));
  wood.name = 'oldAshWood';
  ash.add(wood);
  const crowns = makeTreeCrown({ kind: 'broadleaf', placements: ashCrowns(at.x, at.z), colours: GREENS, trunk: BARK, seed: ASH_SEED, tier: /** @type {import('./natureplantbase.js').TierLike} */ (water.quality), reducedMotion: !!water.reducedMotion, keep: 'all' });
  crowns.object.name = 'oldAshCrowns';
  scene.add(crowns.object);
  // where falling leaves start: under the crowns (the group's own frame is scaled by 1 / scale)
  ash.userData.canopy = { y: 6.2 / at.scale, r: 3.2 / at.scale };
  return crowns;
}
