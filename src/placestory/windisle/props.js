// Four Floats' things, drawn plain (primitives and one lit material each; the host frees them when the walk ends): a cork float (a tan ball with a red band and a rope loop), the net basket (a low wicker bowl with four float places)
// and the net out on the water (a flat mesh of rope with the four floats on it). Lit and soft, nothing sharp: a young reader's place.
import * as THREE from 'three';
import { FLOAT_COUNT, FLOAT_LIFT } from './rules.js';

const mat = (/** @type {number} */ color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const part = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ g) => {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.noCast = true;
  g.add(m);
  return m;
};
const NET_Y = 0.06; // the net lies just over the cove's surface
const REST_Y = 0.12; // a float lying in the basket
const CORK = 0xd9a869, RED = 0xd8432f, ROPE = 0xe6d9b8, WICKER = 0xb98a4e;

/** A cork float about 0.4 m across (big enough to see across the hill), lifted a little so water and grass never hide it. */
export function floatMesh() {
  const g = new THREE.Group();
  g.name = 'windisle-story:float';
  const inner = new THREE.Group();
  inner.position.y = FLOAT_LIFT;
  g.add(inner);
  part(new THREE.SphereGeometry(0.2, 12, 9), CORK, 0, 0.2, 0, inner);
  part(new THREE.TorusGeometry(0.2, 0.045, 6, 14), RED, 0, 0.2, 0, inner).rotation.x = Math.PI / 2;
  part(new THREE.TorusGeometry(0.09, 0.02, 5, 10), ROPE, 0, 0.42, 0, inner);
  return g;
}

/** The net basket: a low bowl on the shore; `put(n)` shows its first n float places filled. */
export function basket() {
  const group = new THREE.Group();
  group.name = 'windisle-story:basket';
  const wall = part(new THREE.CylinderGeometry(0.62, 0.48, 0.42, 14, 1, true), WICKER, 0, 0.21, 0, group);
  /** @type {THREE.MeshStandardMaterial} */ (wall.material).side = THREE.DoubleSide;
  part(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 14), 0x8a6232, 0, 0.04, 0, group);
  part(new THREE.TorusGeometry(0.62, 0.04, 5, 16), 0x8a6232, 0, 0.42, 0, group).rotation.x = Math.PI / 2;
  part(new THREE.TorusGeometry(0.5, 0.025, 5, 14), ROPE, 0, 0.5, 0, group).rotation.x = Math.PI / 2; // the folded net's rope on the rim
  const spots = [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.22], [0.22, 0.22]].map(([x, z]) => { const f = floatMesh(); f.position.set(x, REST_Y, z); f.scale.setScalar(0.8); f.visible = false; group.add(f); return f; });
  return { group, put: (/** @type {number} */ n) => { for (let i = 0; i < FLOAT_COUNT; i++) spots[i].visible = i < n; } };
}

/** The net spread on the water: a square of rope lines with the four floats at its corners. `slide(k)` draws it out, 0 (folded at the jetty) to 1 (spread). */
export function netOnWater() {
  const group = new THREE.Group();
  group.name = 'windisle-story:net';
  const lines = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    part(new THREE.BoxGeometry(0.04, 0.02, 3), ROPE, i * 0.5, 0, 0, lines);
    part(new THREE.BoxGeometry(3, 0.02, 0.04), ROPE, 0, 0, i * 0.5, lines);
  }
  group.add(lines);
  for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) { const f = floatMesh(); f.position.x = x; f.position.z = z; lines.add(f); }
  group.position.setY(NET_Y);
  group.visible = false;
  return { group, slide: (/** @type {number} */ k) => { lines.scale.set(0.15 + 0.85 * k, 1, 0.15 + 0.85 * k); lines.rotation.y = (1 - k) * 0.6; group.visible = k > 0; } };
}
