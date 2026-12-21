// Dottie Finds Her Herd: the story's own small things, drawn plain (primitives and one lit or flat material each; the host frees them when the walk ends): the glint in the cliff, the heap of dust, the toe bone (carried, and fitted),
// the glow that runs along the frame, a lit footprint, the long shadow and the tree Dottie hides behind. Every part is marked so the world's merge and shadow passes leave it alone.
import * as THREE from 'three';

const mat = (/** @type {number} */ color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const glowMat = (/** @type {number} */ color, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false });
const mark = (/** @type {THREE.Object3D} */ o, /** @type {string} */ name) => { o.name = `bonebrook-story:${name}`; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); o.castShadow = false; o.receiveShadow = false; return o; };
const part = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ g) => {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mark(mesh, 'part');
  g.add(mesh);
  return mesh;
};

/** The glint in the cliff: a four-pointed star of light, flat against the rock (it faces +z). Its pulse is the caller's. */
export function glint() {
  const g = new THREE.Group();
  const m = glowMat(0xffd25a, 0.98);
  const a = part(new THREE.PlaneGeometry(1.1, 0.16), m, 0, 0, 0, g), b = part(new THREE.PlaneGeometry(0.16, 1.1), m, 0, 0, 0, g);
  part(new THREE.CircleGeometry(0.2, 10), glowMat(0xfff6d0, 1), 0, 0, 0.002, g);
  part(new THREE.CircleGeometry(0.55, 14), glowMat(0xffe08a, 0.28), 0, 0, -0.002, g);
  a.userData.glint = b.userData.glint = true;
  return mark(g, 'glint');
}

/** A low heap of dust and small stones at the foot of the cliff: the place to dig. About 0.9 m across. */
export function dustHeap() {
  const g = new THREE.Group();
  const soil = mat(0xb08d62);
  const heap = part(new THREE.SphereGeometry(0.55, 9, 5), soil, 0, 0.05, 0, g);
  heap.scale.set(1.2, 0.45, 1);
  for (const [x, z, r] of [[0.55, 0.2, 0.1], [-0.5, 0.3, 0.08], [0.1, 0.55, 0.07]]) part(new THREE.DodecahedronGeometry(r, 0), mat(0xd2b68a), x, r * 0.5, z, g);
  return mark(g, 'heap');
}

/** One bone: a shaft with a knob at each end, `len` metres long, lying along x. */
function bone(/** @type {number} */ len, /** @type {number} */ r, /** @type {THREE.Object3D} */ g, /** @type {number} */ x = 0, /** @type {number} */ y = 0, /** @type {number} */ z = 0, /** @type {number} */ yaw = 0) {
  const m = mat(0xfbf4e0, 0.7), one = new THREE.Group();
  part(new THREE.CylinderGeometry(r, r, len, 6), m, 0, 0, 0, one).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) part(new THREE.SphereGeometry(r * 1.6, 7, 5), m, (s * len) / 2, 0, 0, one);
  one.position.set(x, y, z);
  one.rotation.y = yaw;
  g.add(one);
  return one;
}

/** The toe bone she carries: a short bone, scaled up so a child sees it across the valley. */
export function toeBone() {
  const g = new THREE.Group();
  bone(0.3, 0.045, g, 0, 0.1, 0, 0.4);
  g.scale.setScalar(1.7);
  return mark(g, 'toe');
}

/** The toe bone when it is fitted in the frame: three short toes fanned forward (+z) from the foot. */
export function toeFitted() {
  const g = new THREE.Group();
  for (const [yaw, x] of [[-0.45, -0.12], [0, 0], [0.45, 0.12]]) bone(0.24, 0.04, g, x, 0, 0.12, Math.PI / 2 - yaw);
  return mark(g, 'toes');
}

/** The warm glow that rolls along the frame: a soft ball of light. Its place and size are the caller's. */
export function glowBall() {
  const g = new THREE.Group();
  part(new THREE.SphereGeometry(0.28, 10, 7), glowMat(0xffe6a0, 0.95), 0, 0, 0, g);
  part(new THREE.SphereGeometry(0.55, 10, 7), glowMat(0xffd070, 0.35), 0, 0, 0, g);
  return mark(g, 'glow');
}

/** A lit footprint: a flat gold ring round a print (it lies on the ground). */
export function printRing() {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 20).rotateX(-Math.PI / 2), glowMat(0xffe39a, 0.8));
  return mark(m, 'print');
}

/** The long shadow of a long neck: a soft dark oval on the ground with a rounder end (the head), about 5 m long, lying along +z. */
export function longShadow() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0x1a1a14, transparent: true, opacity: 0.5, depthWrite: false, fog: false });
  const neck = part(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), m, 0, 0.06, 0, g);
  neck.scale.set(0.5, 1, 2.2);
  const head = part(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), m, 0, 0.061, 2.3, g);
  head.scale.set(0.62, 1, 0.8);
  return mark(g, 'shadow');
}

/** The tree Dottie hides behind: a stout trunk, a bushy crown of broad fronds, and a skirt of drooping ones round it (a long-neck can stand behind it and not be seen); `trunk` metres tall. */
export function hidingTree(/** @type {number} */ trunk) {
  const g = new THREE.Group();
  const bark = mat(0x8c6a44), leaf = mat(0x3f8a48), leaf2 = mat(0x58a04c), dark = mat(0x2f7440);
  part(new THREE.CylinderGeometry(0.4, 0.68, trunk, 8), bark, 0, trunk / 2, 0, g);
  const frond = (/** @type {number} */ ang, /** @type {number} */ len, /** @type {number} */ wide, /** @type {number} */ rise, /** @type {number} */ y, /** @type {THREE.Material} */ m) => {
    const f = new THREE.ConeGeometry(wide, len, 4);
    f.scale(1, 1, 0.2);
    f.rotateX(Math.PI / 2);
    f.translate(0, 0, len / 2);
    f.rotateX(-rise);
    f.rotateY(ang);
    part(f, m, 0, y, 0, g);
  };
  for (let k = 0; k < 10; k++) frond(k * 0.628, 2.9, 0.42, k % 2 ? 0.35 : 0.65, trunk, k % 2 ? leaf : leaf2); // the crown
  for (let k = 0; k < 14; k++) frond(k * 0.449 + 0.2, 2.8, 0.6, -0.45 - (k % 2) * 0.3, trunk * 0.7, k % 2 ? dark : leaf); // the skirt, hanging down to a metre or so off the ground
  part(new THREE.SphereGeometry(0.8, 8, 5), leaf, 0, trunk + 0.15, 0, g).scale.set(1, 0.6, 1);
  return mark(g, 'tree');
}
