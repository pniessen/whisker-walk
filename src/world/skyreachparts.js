// Skyreach's meshes that can move or change (slice 3): Wisp and her breeze ribbons, the sky-flowers, the bell, the rainbow, and the wind drawn as flat painted
// streaks (the rising column over each pad, and gusts through the grass). Only drawing: what they do is skyreachlife.js. Nothing casts a shadow.
// The still pieces the scenery needs from here (the bell's arch, the cushion) are plain geometry, so they merge in skyreach.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './skyreachplan.js';

export const FLOWER_COLOURS = Object.freeze([0xff9ec4, 0xffd166, 0x9ad7ff]);
export const STREAKS = Object.freeze({ column: 9, grass: 28 }); // per pad's column; across both islands (the lite rung draws half of each)
export const BOW = Object.freeze({ x: 22, y: -1.5, r: 9 }); // the rainbow stands across the glide, mid-gap: she flies under it

const matte = (/** @type {THREE.MeshBasicMaterialParameters} */ o) => new THREE.MeshBasicMaterial(o);

/** Paint a whole geometry one colour (so several merge into one mesh). @param {THREE.BufferGeometry} g @param {number} color */
function paint(g, color) {
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/** @param {THREE.Object3D} parent @param {THREE.BufferGeometry} geo @param {THREE.Material} mat @param {string} name */
function add(parent, geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.userData.noCast = true;
  parent.add(m);
  return m;
}

const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, seg = 7) => new THREE.SphereGeometry(r, seg, 5).translate(x, y, z);

/** The arch over the bell spot: two posts and a beam (merged; its posts are colliders in the plan). */
export function archGeometry() {
  const posts = P.BELL_POSTS.map((p) => new THREE.CylinderGeometry(0.09, 0.11, 2.3, 8).translate(p.x, 1.15, p.z));
  const beam = new THREE.BoxGeometry(0.16, 0.16, 2.3).translate(P.BELL_SPOT.x, 2.3, P.BELL_SPOT.z);
  return mergeGeometries([...posts, beam], false);
}

/** The cushion's puffs (merged by skyreach.js). */
export function cushionPuffs() {
  const { x, z } = P.CUSHION_SPOT;
  return [{ x, y: 0.04, z, r: 0.9, sy: 0.2 }, { x: x + 0.65, y: 0.1, z: z + 0.15, r: 0.42, sy: 0.5 }, { x: x - 0.6, y: 0.1, z: z + 0.3, r: 0.38, sy: 0.5 }, { x: x + 0.1, y: 0.12, z: z + 0.7, r: 0.45, sy: 0.5 }];
}

/** Wisp: a small cloud with two eyes, and three breeze ribbons that appear one by one. Her front is +z. @param {THREE.Object3D} scene */
export function createWisp(scene) {
  const group = new THREE.Group();
  group.name = 'skyreach:wisp';
  const body = mergeGeometries([
    paint(ball(0.55, 0, 0, 0, 9), 0xffffff), paint(ball(0.36, 0.5, -0.08, 0), 0xf4f7ff), paint(ball(0.34, -0.5, -0.06, 0), 0xf4f7ff), paint(ball(0.32, 0.12, 0.34, -0.1), 0xffffff),
    paint(ball(0.085, -0.18, 0.08, 0.52), 0x2f3550), paint(ball(0.085, 0.18, 0.08, 0.52), 0x2f3550), paint(ball(0.07, -0.34, -0.08, 0.45), 0xffb6c9), paint(ball(0.07, 0.34, -0.08, 0.45), 0xffb6c9),
  ], false);
  add(group, body, matte({ vertexColors: true }), 'skyreach:wisp-body');
  const ribbons = FLOWER_COLOURS.map((c, i) => {
    const m = add(group, new THREE.TorusGeometry(0.85 + i * 0.12, 0.035, 4, 24, Math.PI * 1.5), matte({ color: c }), `skyreach:ribbon-${i + 1}`);
    m.rotation.set(Math.PI / 2 + (i - 1) * 0.28, (i - 1) * 0.2, i * 2.1);
    m.visible = false;
    return m;
  });
  scene.add(group);
  return { group, ribbons };
}

/** One sky-flower per spot: a stem that stays, and a bloom (with a soft ring on the grass, so it is seen from far off) that she can gather. @param {THREE.Object3D} scene */
export function createFlowers(scene) {
  const stems = P.FLOWER_SPOTS.map((s) => new THREE.CylinderGeometry(0.035, 0.05, 0.55, 5, 1, true).translate(s.x, 0.27, s.z));
  add(scene, mergeGeometries(stems, false), matte({ color: 0x4f8a3c }), 'skyreach:stems');
  return P.FLOWER_SPOTS.map((s, i) => {
    const petals = [];
    for (let k = 0; k < 5; k++) petals.push(paint(ball(0.17, Math.cos(k * 1.2566) * 0.2, 0, Math.sin(k * 1.2566) * 0.2, 6), FLOWER_COLOURS[i]));
    petals.push(paint(ball(0.12, 0, 0.08, 0, 6), 0xfff6c9));
    petals.push(paint(new THREE.RingGeometry(0.55, 0.7, 20).rotateX(-Math.PI / 2).translate(0, -0.57, 0), FLOWER_COLOURS[i]));
    const bloom = add(scene, mergeGeometries(petals, false), matte({ vertexColors: true }), `skyreach:bloom-${i + 1}`);
    bloom.position.set(s.x, 0.62, s.z);
    return bloom;
  });
}

/** The bell hanging in the arch, pivoting at the beam. @param {THREE.Object3D} scene */
export function createBell(scene) {
  const geo = mergeGeometries([
    new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5, 1, true).translate(0, -0.25, 0),
    new THREE.CylinderGeometry(0.14, 0.34, 0.46, 12, 1, true).translate(0, -0.72, 0),
    new THREE.SphereGeometry(0.14, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, -0.49, 0),
    new THREE.SphereGeometry(0.08, 6, 4).translate(0, -0.96, 0),
  ], false);
  const bell = add(scene, geo, matte({ color: 0xf2c14e, side: THREE.DoubleSide }), 'skyreach:bell');
  bell.position.set(P.BELL_SPOT.x, 2.25, P.BELL_SPOT.z);
  return bell;
}

/** The small rainbow across the gap: five flat bands standing across the glide line. Hidden until the bell. @param {THREE.Object3D} scene */
export function createRainbow(scene) {
  const bands = [0xf0284a, 0xff8a1e, 0xffd400, 0x2fb457, 0x2f6fe0].map((c, i) => paint(new THREE.TorusGeometry(BOW.r - i * 0.46, 0.23, 3, 40, Math.PI), c));
  const bow = add(scene, mergeGeometries(bands, false), matte({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }), 'skyreach:rainbow');
  bow.rotation.y = Math.PI / 2;
  bow.position.set(BOW.x, BOW.y, 0);
  bow.visible = false;
  return /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>} */ (bow);
}

/** The beam of light over what to do next: a tall, soft, open column and a ring on the grass (one mesh, moved by the life; hidden while nothing is next). @param {THREE.Object3D} scene */
export function createBeacon(scene) {
  const geo = mergeGeometries([new THREE.CylinderGeometry(0.28, 0.4, 7, 12, 1, true).translate(0, 3.5, 0), new THREE.RingGeometry(0.8, 1.0, 24).rotateX(-Math.PI / 2).translate(0, 0.06, 0)], false);
  const mesh = add(scene, geo, matte({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }), 'skyreach:beacon');
  mesh.visible = false;
  return /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>} */ (mesh);
}

const h = (/** @type {number} */ n) => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); }; // fixed scatter, no stream

/** The wind: flat painted streaks in one instanced mesh. `update(t)` moves them; with no motion allowed it is called once with 0. @param {THREE.Object3D} scene @param {boolean} lite */
export function createWind(scene, lite) {
  const columns = lite ? Math.ceil(STREAKS.column / 2) : STREAKS.column;
  const gusts = lite ? STREAKS.grass / 2 : STREAKS.grass;
  const count = columns * P.PADS.length + gusts;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), matte({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }), count);
  mesh.name = 'skyreach:wind';
  mesh.userData.noCast = true;
  mesh.frustumCulled = false;
  const leaf = new THREE.Color(0xc8e68a);
  const white = new THREE.Color(0xffffff);
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) mesh.setColorAt(i, i < columns * P.PADS.length && i % 3 === 2 ? leaf : white);
  scene.add(mesh);

  /** @param {number} t */
  function update(t) {
    let n = 0;
    for (const pad of P.PADS) {
      for (let i = 0; i < columns; i++) { // the rising column: a slow spiral (a quarter turn a second), each streak climbing and starting again
        const rise = (t * 0.22 + i / columns) % 1;
        const a = i * 2.4 + t * 1.5;
        const r = pad.r * (0.45 + 0.4 * h(i));
        const isLeaf = i % 3 === 2;
        o.position.set(pad.x + Math.cos(a) * r, 0.3 + rise * 4.2, pad.z + Math.sin(a) * r);
        o.rotation.set(isLeaf ? a : 0, -a, isLeaf ? 0.7 : 0.15);
        const fade = Math.sin(rise * Math.PI);
        o.scale.set(isLeaf ? 0.22 * fade : 0.09 * fade, isLeaf ? 0.13 * fade : 1.1 * fade, 1);
        o.updateMatrix();
        mesh.setMatrixAt(n++, o.matrix);
      }
    }
    for (let i = 0; i < gusts; i++) { // gusts through the grass, drifting east, thinning at each end
      const isl = P.ISLANDS[i % 4 === 3 ? 1 : 0];
      const drift = (t * (0.12 + 0.05 * h(i)) + h(i + 7)) % 1;
      const z = isl.z + (h(i + 3) - 0.5) * isl.rz * 1.4;
      const half = isl.rx * 0.82 * Math.sqrt(Math.max(0, 1 - ((z - isl.z) / isl.rz) ** 2));
      o.position.set(isl.x - half + drift * half * 2, 0.12 + 0.1 * h(i + 11), z);
      o.rotation.set(-Math.PI / 2, 0, 0);
      const fade = Math.sin(drift * Math.PI);
      o.scale.set(1.6 * fade, 0.06 * fade, 1);
      o.updateMatrix();
      mesh.setMatrixAt(n++, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(0.8);
  return { mesh, update };
}
