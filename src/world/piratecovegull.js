// =============================================================================
// PIRATE COVE: the crew gull's shape. The kit's one herring gull (gullshape.js: one joined smooth body, about 0.4 m tall and 0.67 m long, a real gull beside
// the cat) with its wings folded along the back, and a folded newspaper hat on its head (the design's paper hats: cream, a boat-shaped peak side to side).
// Two geometries: the body (trunk, tail, folded wings, legs) and the head (neck, head, beak, eyes and the hat), whose origin is the neck joint so it turns there.
// Used by the life's three crew gulls (piratecovelife.js) and the story's gull on the rope rail (placestory/piratecove/props.js). No random number, no clock.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gullPieces, gullGeometry, GULL_JOINTS } from './gullshape.js';

/** Where the head turns, in the gull's frame (feet at y 0, facing +z). */
export const GULL_NECK = GULL_JOINTS.head;
const HAT = 0xefe6cc, HAT_FOLD = 0xd8ccab;
const PARTS = { BufferGeometry: THREE.BufferGeometry, BufferAttribute: THREE.BufferAttribute, Color: THREE.Color }; // (never the whole namespace: it keeps all of three.js in start-up)

/** Non-indexed with a blank uv, so kit pieces and plain shapes merge. */
function flat(/** @type {THREE.BufferGeometry} */ g) {
  const n = g.index ? g.toNonIndexed() : g;
  if (n !== g) g.dispose();
  if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  return n;
}
function tint(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return flat(g);
}

/** The paper hat over the head's crown: a four-sided peak, wide side to side and thin front to back, on a folded band. Origin: the crown. */
function paperHat() {
  const peak = new THREE.ConeGeometry(0.07, 0.085, 4, 1).rotateY(Math.PI / 4).scale(1.25, 1, 0.5).translate(0, 0.05, 0);
  const band = new THREE.CylinderGeometry(0.058, 0.062, 0.022, 8, 1).scale(1.05, 1, 0.85).translate(0, 0.01, 0);
  const g = mergeGeometries([tint(peak, HAT), tint(band, HAT_FOLD)]) ?? new THREE.BufferGeometry();
  peak.dispose(); band.dispose();
  return g;
}

/** @returns {{ body: THREE.BufferGeometry, head: THREE.BufferGeometry }} the crew gull's body and head (head about its neck joint) */
export function crewGull() {
  const pieces = gullPieces();
  for (const p of pieces) if (p.shut) { p.pos = p.shut.pos; p.nor = p.shut.nor; } // the wings folded along the back (a gull at its post)
  const body = flat(gullGeometry(PARTS, pieces.filter((p) => p.name !== 'head')));
  const headOnly = flat(gullGeometry(PARTS, pieces.filter((p) => p.name === 'head'), { origin: [...GULL_NECK] }));
  headOnly.computeBoundingBox();
  const bb = /** @type {THREE.Box3} */ (headOnly.boundingBox), crown = bb.max.y - 0.012, mid = (bb.min.z + bb.max.z) / 2 - 0.02;
  const hat = paperHat().translate(0, crown, mid);
  const head = mergeGeometries([headOnly, hat]) ?? new THREE.BufferGeometry();
  headOnly.dispose(); hat.dispose();
  return { body, head };
}
