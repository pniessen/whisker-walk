// What the Magpie's Stash draws besides the bird: the nest, the foil and its three places, the four things (a bell, an
// eyepiece, a weathercock; the foil), the telescope's brass ring, the tower's spike, the wheeling pigeons and the glints.
// Each thing is ONE vertex-coloured mesh, so the story costs few draws. (No BufferGeometryUtils: a story importing it
// splits the start-up scripts into many more files, as the Market's found.)
import * as THREE from 'three';

const BRASS = 0xd9a83c, TWIG = 0x6b4a2c, FOIL = 0xdfe6ee;
const SIZES = Object.freeze({ position: 3, normal: 3, uv: 2, color: 3 });
const tint = new THREE.Color();

/** A shape in its colour, turned then moved into place. */
export function shape(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  tint.setHex(color);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([tint.r, tint.g, tint.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}
function join(/** @type {THREE.BufferGeometry[]} */ shapes) {
  const g = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(SIZES)) {
    const out = new Float32Array(shapes.reduce((n, s) => n + s.attributes[name].count * size, 0));
    let at = 0;
    for (const s of shapes) { out.set(s.attributes[name].array, at); at += s.attributes[name].count * size; }
    g.setAttribute(name, new THREE.BufferAttribute(out, size));
  }
  const index = [];
  let base = 0;
  for (const s of shapes) {
    const n = s.attributes.position.count;
    for (const i of s.index ? /** @type {number[]} */ (/** @type {unknown} */ (s.index.array)) : Array.from({ length: n }, (_, k) => k)) index.push(base + i);
    base += n;
    s.dispose();
  }
  g.setIndex(index);
  return g;
}
/** One mesh of these shapes. `glow`: the light it gives of itself, so brass and foil read at dusk. */
export function mesh(/** @type {THREE.BufferGeometry[]} */ shapes, glow = 0) {
  const m = new THREE.Mesh(join(shapes), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: glow }));
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}
const plain = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m) => {
  const o = new THREE.Mesh(g, m);
  o.userData.noCast = true;
  return o;
};

const ball = (/** @type {number} */ r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h);
const rod = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => new THREE.BoxGeometry(x, y, z);

const bellShapes = () => [shape(rod(0.06, 0.12, 0.16, 9), BRASS), shape(ball(0.062), BRASS, 0, 0.08, 0), shape(new THREE.TorusGeometry(0.035, 0.012, 4, 8), BRASS, 0, 0.16, 0)];
const eyeShapes = () => [shape(rod(0.07, 0.07, 0.17, 10), BRASS), shape(rod(0.095, 0.095, 0.04, 10), BRASS, 0, 0.1, 0), shape(new THREE.CircleGeometry(0.06, 10), 0x1a2a44, 0, 0.121, 0, -Math.PI / 2)];
const cockShapes = () => [
  shape(ball(0.1).scale(1.35, 0.9, 0.45), BRASS, 0, 0.12, 0), shape(ball(0.055, 6, 4), BRASS, -0.13, 0.22, 0), shape(new THREE.ConeGeometry(0.02, 0.07, 4), BRASS, -0.2, 0.21, 0, 0, 0, Math.PI / 2),
  shape(box(0.05, 0.05, 0.015), 0xa8432e, -0.13, 0.29, 0), shape(new THREE.ConeGeometry(0.09, 0.2, 3), BRASS, 0.16, 0.21, 0, 0, 0, -Math.PI / 2.6), shape(rod(0.012, 0.012, 0.1, 5), BRASS, 0, 0.02, 0),
];
const WARM = 0x3a2a08;
export const bell = () => mesh(bellShapes(), WARM);
export const eyepiece = () => mesh(eyeShapes(), WARM);
export const weathercock = () => mesh(cockShapes(), WARM);
export const foil = () => mesh([shape(new THREE.IcosahedronGeometry(0.1, 0).scale(1.2, 0.45, 0.9), FOIL)], 0x555c66);

export function nest(/** @type {boolean} */ full) {
  const twigs = [shape(new THREE.TorusGeometry(0.34, 0.1, 4, 11), TWIG, 0, 0.09, 0, Math.PI / 2), shape(new THREE.CircleGeometry(0.34, 11), 0x4a321e, 0, 0.05, 0, -Math.PI / 2)];
  for (let i = 0; i < 7; i++) twigs.push(shape(box(0.42, 0.025, 0.025), TWIG, Math.cos(i * 0.9) * 0.34, 0.12 + (i % 3) * 0.04, Math.sin(i * 0.9) * 0.34, 0.2 * (i % 2), -i * 0.9 + 0.5, 0.25 - 0.1 * (i % 4)));
  const g = mesh(twigs);
  if (full) {
    // (what is in it shows over the rim)
    const stash = mesh([
      ...bellShapes().map((s) => s.translate(-0.1, 0.18, 0.06)), ...cockShapes().map((s) => s.translate(0.08, 0.1, -0.1)),
      ...eyeShapes().map((s) => s.rotateZ(1.2).translate(0.14, 0.14, 0.12)),
    ], WARM);
    g.add(stash);
  }
  return g;
}
// a place for the foil: a warm patch of sun, or a cool patch of shadow
export const patch = (/** @type {boolean} */ sun) => plain(new THREE.CircleGeometry(0.75, 20).rotateX(-Math.PI / 2).translate(0, 0.02, 0),
  new THREE.MeshBasicMaterial({ color: sun ? 0xffc766 : 0x0d0f22, transparent: true, opacity: sun ? 0.5 : 0.55, depthWrite: false }));
export function ring() {
  const g = new THREE.TorusGeometry(0.075, 0.018, 5, 14);
  const o = mesh([shape(g, BRASS)], WARM);
  o.lookAt(0.35, 0.62, -0.7); // round the tube's line (world/roofs.js draws the telescope)
  return o;
}
export const spike = () => mesh([shape(rod(0.02, 0.035, 0.42, 6), 0x34343c, 0, 0.21, 0), shape(ball(0.035, 6, 4), BRASS, 0, 0.42, 0)]);
export function pigeons(n = 6) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const bird = mesh([shape(ball(0.09, 6, 4).scale(0.85, 0.85, 1.7), 0x9aa0b0), shape(ball(0.05, 5, 4), 0x6d7386, 0, 0.06, -0.15)]);
    bird.add(mesh([shape(box(0.62, 0.015, 0.12), 0x6d7386, 0, 0.03, 0)]));
    g.add(bird);
  }
  return g;
}
export const glint = () => plain(new THREE.OctahedronGeometry(0.1, 0).scale(0.7, 1.4, 0.7), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.9, depthWrite: false }));
