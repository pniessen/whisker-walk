// The beaver family and their lodge: a chunk of its own, fetched by the dam walk (dam.js) and by a Pines walk after it
// (pines.js). A beaver's nose is at -z, as a cat's, so the story's walkers turn it the same way (actors.js).
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';

const wobble = (/** @type {number} */ i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };

/** A grown beaver about 0.8 m nose to tail; a kit is the same, scaled by whoever holds it. */
export function buildBeaver() {
  const body = new THREE.Group();
  const fur = litMaterial(0x7a4f2e, { emissive: 0x140a04 });
  const pale = litMaterial(0xb8895c, { emissive: 0x1c1208 });
  const dark = litMaterial(0x2c1e16);
  const tooth = litMaterial(0xffb23c, { emissive: 0x402400 });
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const part = (/** @type {THREE.Material} */ material, /** @type {number[]} */ at, /** @type {number[]} */ size, geometry = /** @type {THREE.BufferGeometry} */ (ball)) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(at[0], at[1], at[2]);
    m.scale.set(size[0], size[1], size[2]);
    body.add(m);
    return m;
  };
  part(fur, [0, 0.2, 0.04], [0.19, 0.18, 0.27]); // body
  part(fur, [0, 0.31, -0.24], [0.13, 0.12, 0.13]); // head
  part(pale, [0, 0.27, -0.34], [0.085, 0.065, 0.06]); // muzzle
  part(dark, [0, 0.3, -0.395], [0.032, 0.026, 0.022]); // nose
  const box = new THREE.BoxGeometry(1, 1, 1);
  part(tooth, [0, 0.215, -0.375], [0.05, 0.06, 0.015], box);
  for (const side of [-1, 1]) {
    part(dark, [side * 0.062, 0.355, -0.34], [0.017, 0.019, 0.015]); // eye
    part(fur, [side * 0.09, 0.42, -0.2], [0.035, 0.04, 0.025]); // ear
    part(dark, [side * 0.12, 0.04, -0.12], [0.055, 0.035, 0.08]); // front paw
    part(dark, [side * 0.14, 0.04, 0.17], [0.065, 0.035, 0.11]); // back paw
  }
  const tail = part(dark, [0, 0.07, 0.43], [0.12, 0.025, 0.2]); // the flat tail
  tail.name = 'tail';
  body.traverse((o) => { o.userData.noCast = true; });
  return body;
}

/** A waddle when it moves; the tail pats the ground now and then. `still` (reduced motion): neither, the walker alone moves it. @param {THREE.Object3D} holder @param {number} clock @param {number} speed */
export function animateBeaver(holder, clock, speed, still = false) {
  const body = holder.children[0];
  if (!body) return;
  body.rotation.z = !still && speed > 0 ? Math.sin(clock * 11) * 0.12 : 0;
  body.position.y = still ? 0 : speed > 0 ? Math.abs(Math.sin(clock * 11)) * 0.035 : Math.sin(clock * 2) * 0.006;
  const tail = body.getObjectByName('tail');
  if (tail) tail.rotation.x = still || speed > 0 ? 0 : -Math.max(0, Math.sin(clock * 1.7) - 0.8) * 2;
}

/** A dome of sticks and mud, `r` at its foot. @param {number} r */
export function buildLodge(r) {
  const lodge = new THREE.Group();
  const mud = new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), litMaterial(0x4e3a26, { emissive: 0x0c0804 }));
  mud.scale.y = 0.85;
  lodge.add(mud);
  const stick = new THREE.CylinderGeometry(0.03, 0.055, 0.8, 5);
  for (const [material, from] of /** @type {[THREE.Material, number][]} */ ([[litMaterial(0x6a4a2c, { emissive: 0x140c04 }), 0], [litMaterial(0xa8865a, { emissive: 0x201608 }), 200]])) {
    const mesh = new THREE.InstancedMesh(stick, material, 40);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), e = new THREE.Euler();
    for (let i = 0; i < mesh.count; i++) {
      const n = from + i;
      const a = wobble(n) * Math.PI * 2, up = wobble(n + 1) * 1.35;
      p.set(Math.cos(a) * Math.cos(up) * r * 0.86, Math.sin(up) * r * 0.74, Math.sin(a) * Math.cos(up) * r * 0.86);
      e.set((wobble(n + 2) - 0.5) * 0.9, -a, Math.PI / 2 * (wobble(n + 3) < 0.5 ? 1 : 0.35));
      mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), one));
    }
    lodge.add(mesh);
  }
  // the dark doorway, toward the path
  const door = new THREE.Mesh(new THREE.CircleGeometry(r * 0.24, 12, 0, Math.PI).translate(0, 0.02, 0), litMaterial(0x120c08));
  door.position.x = r * 0.88;
  door.rotation.y = Math.PI / 2;
  lodge.add(door);
  lodge.traverse((o) => { o.userData.noCast = true; });
  return lodge;
}
