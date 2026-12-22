// The climbing places the movement-skill trials run over (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md
// section 2.1): a chain of low boxes (bins, a crate, a shed, a stone seat wall) each one climb up from the last, and a high
// perch at the end that only the skill reaches. They are ordinary scenery and ordinary perches (src/climbing.js), always
// there; the trial course over them lives in src/trials/courses/. Each is a flat-topped box (builder.platform), so the perch
// is the box's top, and a box standing on the ground has a collider the size of its footprint.
// test/trials.slice1.test.js proves each chain one reachable climb at a time with the base budget, and the last one only
// with the skill.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as b from './builder.js';
import { litMaterial } from '../render/materials.js';

/** @typedef {{ x: number, z: number, top: number, bottom?: number, size: number, color: number, kind: string, requires?: string, label?: string, vantage?: boolean, surface?: string }} Step */

/**
 * @param {import('three').Object3D} scene
 * @param {readonly Step[]} steps in climbing order
 * @returns {{ perches: { x: number, z: number, y: number, kind: string, requires?: string, label?: string, vantage?: boolean }[], colliders: { x: number, z: number, r: number }[] }}
 */
export function addSteps(scene, steps) {
  const perches = [];
  const colliders = [];
  for (const s of steps) {
    scene.add(b.platform(s.x, s.z, s.top, s.bottom ?? 0, s.size, s.color, s.surface ? { surface: s.surface } : undefined));
    perches.push({ x: s.x, z: s.z, y: s.top, kind: s.kind, ...(s.requires && { requires: s.requires }), ...(s.label && { label: s.label, vantage: !!s.vantage }) });
    if (!s.bottom) colliders.push({ x: s.x, z: s.z, r: s.size / 2 });
  }
  return { perches, colliders };
}

/**
 * A nest on a post: a few twigs and a glint, the thing the high perch is for. Always there, so it is seen before it can be reached.
 * @param {import('three').Object3D} scene
 * @param {number} x @param {number} y the post's top @param {number} z
 */
export function addNest(scene, x, y, z) {
  const group = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), litMaterial(0x7a5a38, { side: THREE.DoubleSide }));
  bowl.rotation.x = Math.PI; bowl.position.y = 0.16; bowl.scale.set(1, 0.7, 1);
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), litMaterial(0xfff0a0, { emissive: 0xffd24a }));
  glint.position.y = 0.2;
  group.add(bowl, glint);
  group.position.set(x, y, z);
  scene.add(group);
  return group;
}

/**
 * A squirrels' drey on a high seat: a dome of twigs with a dark mouth and a glint beside it (the Sure Claws trial's want and its
 * keyed perch). Always there, so it is seen before it can be reached.
 * @param {import('three').Object3D} scene
 * @param {number} x @param {number} y the seat's top @param {number} z
 */
export function addDrey(scene, x, y, z) {
  // one mesh (the park's mesh budget is tight): the dome, its dark mouth and the glint, merged, coloured by vertex
  /** @param {import('three').BufferGeometry} g @param {number} hex */
  const tinted = (g, hex) => { const c = new THREE.Color(hex); const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); return g.index ? g.toNonIndexed() : g; };
  const dome = new THREE.SphereGeometry(0.38, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.8, 1);
  const mouth = new THREE.CircleGeometry(0.1, 5); mouth.rotateY(-Math.PI / 2); mouth.translate(-0.3, 0.12, 0);
  const glint = new THREE.OctahedronGeometry(0.07); glint.translate(0.1, 0.4, 0.1);
  const geo = /** @type {import('three').BufferGeometry} */ (mergeGeometries([tinted(dome, 0x6e5434), tinted(mouth, 0x1c140c), tinted(glint, 0xffe27a)]));
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}
