// Juniper's balloon as ONE mesh (one draw, one material, no shadow pass): a patched envelope, ropes, an open basket and Juniper, a
// post cat with a satchel. Juniper is the game's own cat rig (cat/model.js buildCat), baked into the balloon's geometry in its
// resting pose. About 4.6 m tall, its foot at y = 0. Draws no random number; builds in withLocalUuids.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildCat } from '../cat/model.js';
import { withLocalUuids } from '../world/localuuids.js';

const GORES = [0xd9534f, 0xf4d58d, 0x5b8fb9, 0xf4d58d, 0x7fae6e, 0xf4d58d]; // the envelope's panels, round and round
// patches: [azimuth, height (-1 foot .. 1 crown), colour]
const PATCHES = [[0.5, 0.2, 0xb07cc6], [2.4, -0.25, 0xf2994a], [4.1, 0.45, 0xffffff], [5.4, -0.05, 0x6fc3b2], [1.5, 0.6, 0xf2994a]];
const WICKER = 0xa9743f, RIM = 0x7b4f28, ROPE = 0x5f4a33, LEATHER = 0x8a4b2a;
const R = 1.45, MID = 3.15;

/** One colour over a whole geometry, ready to merge. */
function paint(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) {
  const out = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex), n = out.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(a, 3));
  out.deleteAttribute('uv');
  return out;
}
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);

function envelope() {
  const g = new THREE.SphereGeometry(R, 18, 14).toNonIndexed();
  const p = g.getAttribute('position'), colours = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) { // one colour a face, so the panels and patches have crisp edges
    const x = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3 / R, z = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3;
    const az = (Math.atan2(z, x) + Math.PI * 2) % (Math.PI * 2);
    const patch = PATCHES.find(([a, h]) => Math.abs(az - a) < 0.3 && Math.abs(y - h) < 0.17);
    c.setHex(patch ? patch[2] : GORES[Math.floor((az / (Math.PI * 2)) * 12) % GORES.length]);
    for (let k = 0; k < 3; k++) colours.set([c.r, c.g, c.b], (f + k) * 3);
  }
  for (let i = 0; i < p.count; i++) { // a drop shape: the foot draws in to the mouth
    const y = p.getY(i), k = y < 0 ? 1 - 0.55 * (-y / R) ** 1.6 : 1;
    p.setXYZ(i, p.getX(i) * k, y * (y < 0 ? 1.15 : 1), p.getZ(i) * k);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g.translate(0, MID, 0);
}

/** Juniper: the cat rig's meshes, baked where they stand, each keeping its own colours. */
function bakeCat(/** @type {THREE.Object3D} */ cat) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  cat.updateMatrixWorld(true);
  cat.traverseVisible((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (!m.isMesh) return;
    const mat = /** @type {THREE.MeshStandardMaterial} */ (Array.isArray(m.material) ? m.material[0] : m.material);
    if (!mat.visible || (mat.transparent && mat.opacity < 0.5)) return;
    const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    if (!src.getAttribute('normal')) src.computeVertexNormals();
    const n = src.getAttribute('position').count, own = mat.vertexColors ? src.getAttribute('color') : null, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([mat.color.r * (own ? own.getX(i) : 1), mat.color.g * (own ? own.getY(i) : 1), mat.color.b * (own ? own.getZ(i) : 1)], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', src.getAttribute('position').clone());
    g.setAttribute('normal', src.getAttribute('normal').clone());
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g.applyMatrix4(m.matrixWorld));
    src.dispose();
  });
  return parts;
}

/** The balloon, Juniper looking toward +z. `dispose` frees its one geometry and material. */
export function buildBalloon() {
  return withLocalUuids('tour-balloon', () => {
    const parts = [envelope(), paint(new THREE.CylinderGeometry(0.34, 0.28, 0.22, 10, 1, true).translate(0, 1.42, 0), RIM)];
    parts.push(box(1.3, 0.08, 1.3, 0, 0.04, 0, RIM)); // the floor
    for (const s of [-1, 1]) {
      parts.push(box(1.3, 0.55, 0.08, 0, 0.35, s * 0.62, WICKER), box(0.08, 0.55, 1.16, s * 0.62, 0.35, 0, WICKER));
      parts.push(box(1.4, 0.09, 0.14, 0, 0.66, s * 0.63, RIM), box(0.14, 0.09, 1.12, s * 0.63, 0.66, 0, RIM));
      for (const t of [-1, 1]) {
        const rope = new THREE.BoxGeometry(0.035, 0.9, 0.035).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, -s * 0.4, -t * 0.4, 0, 0));
        parts.push(paint(rope.translate(s * 0.42, 1.12, t * 0.42), ROPE));
      }
    }
    const cat = buildCat('calico', {}, { simple: true }); // the rig's light build: the map has a triangle ceiling
    cat.rotation.y = Math.PI; // the rig looks toward -z
    parts.push(...bakeCat(cat).map((g) => g.translate(0, 0.34, 0.12))); // up into the basket
    // the satchel on one side, its flap, a letter peeping out, and the strap over the back
    parts.push(box(0.1, 0.24, 0.3, 0.24, 0.66, 0.06, LEATHER), box(0.12, 0.09, 0.32, 0.245, 0.76, 0.06, RIM), box(0.02, 0.1, 0.18, 0.25, 0.83, 0.06, 0xfdfaf0), box(0.46, 0.035, 0.07, 0, 0.86, 0.06, LEATHER));
    const geometry = /** @type {THREE.BufferGeometry} */ (mergeGeometries(parts));
    for (const g of parts) g.dispose();
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'tour-balloon';
    return { mesh, dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); } };
  });
}
