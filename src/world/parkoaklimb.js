// The City Park's oak: the low limb the golden mouse (gm-park-2) sits out on. One tapered branch that grows out of ONE side of the trunk (it starts inside the trunk and leaves it on the side away from the bench),
// rises a little as it goes, and ends in a rounded tip just under the mouse's belly. In the oak Group's own (scaled) frame, so it sways with the oak. Built by hand as a few rings: outward-facing triangles,
// closed at the tip, open only inside the trunk. Pure geometry: nothing is built when this file is imported.
import * as THREE from 'three';

/** Rings of the limb: [metres out along the bearing, axis height, radius]: thick where it leaves the trunk, thin and a little higher at the tip. */
export const LIMB_RINGS = /** @type {[number, number, number][]} */ ([[0.02, 0.98, 0.1], [0.2, 1.04, 0.085], [0.42, 1.13, 0.065], [0.6, 1.2, 0.05], [0.72, 1.255, 0.04]]);
const SIDES = 6;

/** The limb's geometry in the oak's own frame. @param {{ x: number, z: number }} dir unit bearing out from the trunk @param {number} s the oak's scale */
export function oakLimbShape(dir, s) {
  const side = new THREE.Vector3(-dir.z, 0, dir.x), pos = /** @type {number[]} */ ([]);
  /** @type {THREE.Vector3[]} */ const axis = LIMB_RINGS.map(([a, y]) => new THREE.Vector3(dir.x * a, y, dir.z * a));
  LIMB_RINGS.forEach(([, , r], i) => {
    const t = axis[Math.min(i + 1, axis.length - 1)].clone().sub(axis[Math.max(i - 1, 0)]).normalize();
    const up = new THREE.Vector3().crossVectors(side, t).normalize(), sd = new THREE.Vector3().crossVectors(up, t).normalize();
    for (let j = 0; j < SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2, c = Math.cos(a) * r, n = Math.sin(a) * r;
      pos.push((axis[i].x + sd.x * c + up.x * n) / s, (axis[i].y + sd.y * c + up.y * n) / s, (axis[i].z + sd.z * c + up.z * n) / s);
    }
  });
  const tip = axis[axis.length - 1], tl = tip.clone().sub(axis[axis.length - 2]).normalize().multiplyScalar(0.05);
  pos.push((tip.x + tl.x) / s, (tip.y + tl.y) / s, (tip.z + tl.z) / s);
  const tipIdx = LIMB_RINGS.length * SIDES, idx = /** @type {number[]} */ ([]);
  for (let i = 0; i < LIMB_RINGS.length - 1; i++) {
    for (let j = 0; j < SIDES; j++) {
      const a = i * SIDES + j, b = i * SIDES + ((j + 1) % SIDES), c = a + SIDES, d = b + SIDES;
      idx.push(a, b, c, b, d, c);
    }
  }
  const last = (LIMB_RINGS.length - 1) * SIDES;
  for (let j = 0; j < SIDES; j++) idx.push(last + j, last + ((j + 1) % SIDES), tipIdx);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
