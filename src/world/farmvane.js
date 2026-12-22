// The barn's weathervane (docs/beauty-backlog.md FRM-4, second half): a small cock
// and arrow on a rod on the ridge, swinging slowly to point down the world's wind
// (render/grass.js WIND_DIR, which the grass, clouds and smoke use) and resting
// with small wobbles. One Mesh (farmVane, vertex-coloured, no shadow, no
// collider, no perch), made by the Farm's life. Its wobble phases come from its
// own hash (farmparts.js hash01), never the walk's random stream. Under reduced
// motion it holds the one still angle, straight downwind; a low or lite tier
// draws it at that angle too.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01, BARN } from './farmparts.js';
import { WIND_DIR } from '../render/winddir.js';

/** @typedef {{ name?: string, rung?: number, shadows?: boolean }} Tier */
const [WX, WZ] = WIND_DIR;
const IRON = 0x2f2d2b;
const GOLD = 0xc9a23c;
const COMB = 0xb8352c;

// The angle the vane rests at: its arrow (local +z) down the wind.
export const VANE_REST = Math.atan2(WX, WZ);

// Three phases for the slow swings and the quick small wobble, from the hash.
const PH = Object.freeze([hash01(3, 7, 61), hash01(5, 2, 62), hash01(9, 4, 63)].map((u) => u * Math.PI * 2));

// The vane's yaw at walk second `t`. Pure; wanders at most 0.45 rad off downwind.
export function vaneAngle(/** @type {number} */ t) {
  const gust = 0.6 + 0.4 * Math.sin(0.037 * t + PH[1]);
  return VANE_REST + 0.36 * gust * Math.sin(0.11 * t + PH[0]) + 0.06 * Math.sin(0.9 * t + PH[2]);
}

// How the tier draws it: 'turns' or 'still'.
export function vaneMode(/** @type {Tier | null | undefined} */ tier, reducedMotion = false) {
  if (reducedMotion) return 'still';
  if (tier && (tier.name === 'lite' || tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3)) return 'still';
  return 'turns';
}

function part(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, x = 0, y = 0, z = 0) {
  g.translate(x, y, z);
  const n = g.attributes.position.count;
  const c = new THREE.Color(hex);
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
}

// The vane's shape, base at the origin, arrow along +z, a little over a metre tall.
export function vaneGeometry() {
  const P = [
    part(new THREE.BoxGeometry(0.06, 0.8, 0.06), IRON, 0, 0.4, 0), // rod
    part(new THREE.BoxGeometry(0.03, 0.04, 1.1), IRON, 0, 0.8, 0), // the arrow's shaft
    part(new THREE.ConeGeometry(0.1, 0.28, 4).rotateX(Math.PI / 2), IRON, 0, 0.8, 0.68), // its head
    part(new THREE.BoxGeometry(0.025, 0.26, 0.2), IRON, 0, 0.8, -0.5), // its fletching
    part(new THREE.BoxGeometry(0.03, 0.17, 0.3), GOLD, 0, 0.99, 0.02), // the cock: body
    part(new THREE.BoxGeometry(0.03, 0.2, 0.12), GOLD, 0, 1.1, 0.16), // neck and head
    part(new THREE.BoxGeometry(0.03, 0.26, 0.1).rotateX(0.5), GOLD, 0, 1.06, -0.2), // tail
    part(new THREE.BoxGeometry(0.03, 0.06, 0.08), COMB, 0, 1.22, 0.17), // comb
  ];
  const g = mergeGeometries(P, false);
  P.forEach((p) => p.dispose());
  return g;
}

// The ridge top of a barn standing at `at` (the barn is not turned: yaw 0).
export function ridgeTop(/** @type {{ x: number, z: number }} */ at) {
  return { x: at.x, y: BARN.wall + BARN.rise, z: at.z };
}

// The weathervane on the barn at `at`. update(t) takes walk seconds and
// allocates nothing.
/** @param {THREE.Scene} scene @param {{ x: number, z: number }} at @param {{ reducedMotion?: boolean, tier?: Tier | null }} [opts] */
export function createFarmVane(scene, at, { reducedMotion = false, tier = null } = {}) {
  const geometry = vaneGeometry();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'farmVane';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const top = ridgeTop(at);
  mesh.position.set(top.x, top.y, top.z);
  mesh.rotation.y = VANE_REST;
  scene.add(mesh);
  const turns = vaneMode(tier, reducedMotion) === 'turns';
  return {
    mesh,
    update(/** @type {number} */ t) { if (turns) mesh.rotation.y = vaneAngle(t); },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
