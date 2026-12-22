// Cenote Pueblo, big plants: the fig and tamarind crowns. The village's trees come from the shared plant kit (docs/nature-kit/plants.md: makeTreeCrown, a trunk that forks into branches that each carry a leaf cluster),
// not from hand-made blobs. The kit's own geometry (trunk and crown in one) is copied into the stage's merged 'cenoteb:leaves' mesh, so the wind pass (cenotewind.js) still sways it by that name and the crowns still
// cast shade. A whole tree is replaced (old trunk and old blobs both go). Every tree is drawn on every setting: HIGH near the lane in the kit's full shape, farther ones and LOW in the kit's 'keep all' shape, LITE in
// its far shape of about 40 triangles. No new draw call, no new collider (the plan's circles stay). Lazy: only the stage that draws the village imports this.
import * as THREE from 'three';
import { makeTreeCrown } from './natureplantwoody.js';
import { hash01 } from './hashmath.js';

/** How far (metres, from the arrival spot) a tree is drawn in the kit's full shape on HIGH. */
export const NEAR_FULL = 34;
/** @type {Map<string, THREE.BufferGeometry>} */
const cache = new Map();

/** The kit's crown (trunk included) at scale 1 for a colour, a seed and a rung ('full' | 'keep' | 'far'), as a plain geometry (position, normal, colour, uv). */
function kitCrown(/** @type {number} */ hex, /** @type {number} */ variant, /** @type {'full' | 'keep' | 'far'} */ shape) {
  const key = `${shape}:${hex}:${variant}`, hit = cache.get(key);
  if (hit) return hit;
  const c = new THREE.Color(hex), lo = c.clone().offsetHSL(0, 0, -0.06), hi = c.clone().offsetHSL(0.01, 0.02, 0.05);
  const crown = makeTreeCrown({ placements: [{ x: 0, z: 0, scale: 1, yaw: 0 }], colours: [hi.getHex(), c.getHex(), lo.getHex()], seed: 3 + variant, tier: shape === 'full' ? 'high' : shape === 'keep' ? 'low' : 'lite', keep: 'all', kind: 'broadleaf', trunk: 0x7a5a42 });
  const src = /** @type {THREE.Mesh} */ (crown.object.children[0]).geometry;
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) g.setAttribute(k, src.attributes[k].clone());
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
  crown.dispose();
  cache.set(key, g);
  return g;
}

/** Metres the crown sits higher on a longer trunk: the lowest leaf is then about 3 m up, above the walk camera near a path (a low crown filled the picture and hid the cat). */
export const CROWN_LIFT = 1.6;

/** Stretches the trunk between 0.9 and 2.4 m (kit height at scale 1) so everything above it, the whole crown, rises by CROWN_LIFT; the trunk keeps its width, the branches keep their shape. */
function liftCrown(/** @type {THREE.BufferGeometry} */ g) {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, (p.getY(i) - 0.9) / 1.5));
    p.setY(i, p.getY(i) + CROWN_LIFT * t * t * (3 - 2 * t));
  }
  p.needsUpdate = true;
}

/**
 * One tree's geometry at (x, y, z): the kit's size (a little under it for the young ones, never above), a seeded turn, in `hex`. `near` is the metres to the arrival spot, `rung` the quality rung.
 * @param {number} x @param {number} y @param {number} z @param {number} hex @param {string} rung @param {number} near
 */
export function villageCrown(x, y, z, hex, rung, near) {
  const shape = rung === 'lite' ? 'far' : rung === 'high' && near < NEAR_FULL ? 'full' : 'keep';
  const g = kitCrown(hex, Math.floor(hash01(x, z, 8) * 3), shape).clone();
  liftCrown(g);
  const sc = 0.85 + 0.15 * hash01(x, z, 9);
  g.scale(sc, sc, sc);
  g.rotateY(hash01(x, z, 10) * Math.PI * 2);
  g.translate(x, y, z);
  return g;
}

/** Frees the cached shapes (a test or a teardown). */
export function clearCrownCache() { for (const g of cache.values()) g.dispose(); cache.clear(); }
