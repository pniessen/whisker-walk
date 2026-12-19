// Burdock's story things, drawn plain (primitives and one lit material each; the host frees them when the walk ends): an apple, an acorn, the cart with its bell and three apple places, the pantry shelf with four acorn
// places and a place for the squirrel's nut, a red leaf, and the trail of acorns (one merged mesh). Lit and soft, nothing sharp: a young reader's place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ACORNS, APPLES } from './rules.js';
import { trailMarks } from './spots.js';

const mat = (/** @type {number} */ color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const part = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Group} */ g) => {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.noCast = true;
  g.add(m);
  return m;
};
const BELL_AT = Object.freeze({ y: 0.78, z: -1.45 }); // on the handle bar
const WOOD = 0x8a5a32, DARK_WOOD = 0x6b4326, APPLE_RED = 0xc8352a, ACORN_BROWN = 0x9a6a30;

/** A red apple with a stem and a leaf, about 0.3 m across (a little big: a child must see it across the orchard). */
export function apple() {
  const g = new THREE.Group();
  g.name = 'hollow-story:apple';
  part(new THREE.SphereGeometry(0.15, 10, 8), APPLE_RED, 0, 0.14, 0, g).scale.set(1, 0.92, 1);
  part(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 5), 0x4a321e, 0, 0.3, 0, g);
  part(new THREE.SphereGeometry(0.04, 6, 4), 0x6d8a33, 0.05, 0.31, 0, g).scale.set(1.6, 0.3, 0.8);
  return g;
}

/** An acorn (a brown nut in a pale cap), about 0.22 m long: the pantry's own. */
export function acorn() {
  const g = new THREE.Group();
  g.name = 'hollow-story:acorn';
  part(new THREE.SphereGeometry(0.075, 8, 6), ACORN_BROWN, 0, 0.09, 0, g).scale.set(1, 1.3, 1);
  part(new THREE.SphereGeometry(0.082, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x6b4a26, 0, 0.17, 0, g);
  part(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 4), 0x4a321e, 0, 0.26, 0, g);
  g.scale.setScalar(1.5);
  return g;
}

/** A big, pale nut: the one the squirrel brings. */
export function nut() {
  const g = new THREE.Group();
  g.name = 'hollow-story:nut';
  part(new THREE.SphereGeometry(0.1, 9, 7), 0xe0b878, 0, 0.1, 0, g).scale.set(1, 1.1, 0.9);
  part(new THREE.SphereGeometry(0.045, 6, 4), 0xc99a56, 0, 0.19, 0, g);
  return g;
}

/** A red leaf lying flat (its yaw and fall are the caller's). */
export function leaf() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.18, 5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc23c26, roughness: 0.9, side: THREE.DoubleSide }));
  m.name = 'hollow-story:leaf';
  m.userData.noCast = true;
  m.castShadow = false;
  return m;
}

/**
 * Burdock's cart: a wooden bed on two wheels with a handle, three places for apples and a bell on the handle that is hidden until the leaf comes down. Facing +z (its handle at the back).
 * `put(i)` shows apple i in the cart; `bell(on)` hangs the bell; `ring(t)` swings it (t seconds into its ringing).
 */
export function cart() {
  const g = new THREE.Group();
  g.name = 'hollow-story:cart';
  part(new THREE.BoxGeometry(1.0, 0.1, 1.5), WOOD, 0, 0.5, 0, g); // the bed
  for (const sx of [-1, 1]) part(new THREE.BoxGeometry(0.08, 0.32, 1.5), DARK_WOOD, sx * 0.5, 0.68, 0, g); // the sides
  part(new THREE.BoxGeometry(1.0, 0.32, 0.08), DARK_WOOD, 0, 0.68, 0.71, g); // the front board
  for (const sx of [-1, 1]) part(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 12), 0x5a3a20, sx * 0.58, 0.34, 0.1, g).rotation.z = Math.PI / 2; // the wheels
  for (const sx of [-1, 1]) part(new THREE.BoxGeometry(0.06, 0.06, 1.0), DARK_WOOD, sx * 0.3, 0.62, -1.0, g).rotation.x = -0.28; // the two handle poles
  part(new THREE.BoxGeometry(0.7, 0.07, 0.07), DARK_WOOD, 0, 0.82, -1.45, g); // the handle bar
  const apples = Array.from({ length: APPLES }, (_, i) => {
    const a = apple();
    a.position.set(-0.22 + i * 0.22, 0.52, 0.2 - (i % 2) * 0.3);
    a.visible = false;
    g.add(a);
    return a;
  });
  const bell = new THREE.Group();
  part(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.8), 0xe0b030, 0, -0.08, 0, bell);
  part(new THREE.SphereGeometry(0.03, 6, 4), 0x8a6a1a, 0, -0.17, 0, bell);
  part(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), 0x6b4a26, 0, 0.1, 0, bell);
  bell.position.set(0, BELL_AT.y, BELL_AT.z);
  bell.visible = false;
  g.add(bell);
  return {
    group: g,
    put(/** @type {number} */ i) { if (apples[i]) apples[i].visible = true; },
    bell(/** @type {boolean} */ on) { bell.visible = on; },
    ring(/** @type {number} */ t) { bell.rotation.z = t > 0 && t < 2.4 ? Math.sin(t * 18) * 0.5 * (1 - t / 2.4) : 0; },
  };
}

/**
 * Burdock's pantry shelf: two posts, three boards, four places for acorns and a place for the nut, in front of her door. Facing +z. `put(i)` shows acorn i; `nut(on)` shows the squirrel's nut on the top board.
 */
export function shelf() {
  const g = new THREE.Group();
  g.name = 'hollow-story:shelf';
  for (const sx of [-1, 1]) part(new THREE.BoxGeometry(0.1, 1.5, 0.45), DARK_WOOD, sx * 0.55, 0.75, 0, g);
  const boards = [0.4, 0.85, 1.3];
  for (const y of boards) part(new THREE.BoxGeometry(1.2, 0.07, 0.5), WOOD, 0, y, 0, g);
  part(new THREE.BoxGeometry(1.1, 1.5, 0.04), 0x5a3a20, 0, 0.75, -0.24, g); // the back of the store room
  part(new THREE.BoxGeometry(1.4, 0.05, 0.08), 0x7a5430, 0, 1.52, 0.02, g); // a lintel
  const acorns = Array.from({ length: ACORNS }, (_, i) => {
    const a = acorn();
    a.position.set(-0.36 + (i % 2) * 0.36 + (i > 1 ? 0.18 : 0), boards[i > 1 ? 1 : 0] + 0.04, 0.02);
    a.visible = false;
    g.add(a);
    return a;
  });
  const n = nut();
  n.position.set(-0.3, boards[2] + 0.04, 0.05); // (to one side: the squirrel sits on the other)
  n.visible = false;
  g.add(n);
  return {
    group: g,
    put(/** @type {number} */ i) { if (acorns[i]) acorns[i].visible = true; },
    nut(/** @type {boolean} */ on) { n.visible = on; },
  };
}

/** The trail of acorns on the ground, one merged mesh (a handful of triangles each, in the story's own colour). */
export function acornTrail() {
  const parts = trailMarks().map((p, i) => {
    const geo = new THREE.SphereGeometry(0.1, 6, 4).scale(1, 0.8, 1.35).rotateY(i * 1.7).translate(p.x, 0.06, p.z).toNonIndexed();
    geo.deleteAttribute('uv');
    const c = new THREE.Color(i % 3 ? ACORN_BROWN : 0x7a5224), arr = new Float32Array(geo.attributes.position.count * 3);
    for (let k = 0; k < arr.length; k += 3) c.toArray(arr, k);
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo;
  });
  const merged = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  const m = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  m.name = 'hollow-story:trail';
  m.userData.noCast = true;
  m.castShadow = false;
  return m;
}
