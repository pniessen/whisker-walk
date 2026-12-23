// The City Park's big plants. The park drew every tree as a trunk with one faceted ball on it; here each is the nature kit's own tree (natureplantwoody.js, imported from its own module, not the barrel):
// broadleaf trees (a trunk forking into branches that each carry a leaf cluster, with sky between) beside the paths and the lawn where the cat arrives, tall slim poplars along the far edges and
// firs in the four corners. Seeded only (hash01 of the place), no random number, no clock of its own (the crowns' wind runs off the render clock, as parkglint.js does; reduced motion holds the kit's still frame).
// The trees keep exactly their places, so the colliders, the Sure Claws forks, the oak's branch perch and the drey in park.js stay where they were. Each is replaced WHOLE: the old trunk and ball are taken off a tree
// the kit draws (park.js calls `dress`), and kept on one it drops (LOW draws about half, LITE none), so no tree is ever bare. Plants are never drawn larger than the kit's natural size.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { makeTreeCrown } from './natureplantwoody.js';

/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Spot */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

export const BROAD_SEED = 11, POPLAR_SEED = 12, CONIFER_SEED = 13;
const SEEDS = /** @type {Record<string, number>} */ ({ broadleaf: BROAD_SEED, poplar: POPLAR_SEED, conifer: CONIFER_SEED });
const GREENS = /** @type {Record<string, number[]>} */ ({ broadleaf: [0x4a8c3c, 0x5a9a44, 0x6aa64a, 0x4e9440], poplar: [0x5a9640, 0x6aa64a, 0x4c8a3a], conifer: [0x2f6a3e, 0x3b7a47] });
const BARK = /** @type {Record<string, number>} */ ({ broadleaf: 0x7a5230, poplar: 0x8a7a62, conifer: 0x5e4128 });

/** Where each kind stands: the broadleaf trees by the arrival lawn and the paths, poplars on the far ring, firs in the corners (all the park's own tree places). */
export const BROADLEAF = [[12, 36], [-6, 34], [4.5, 27.3], [24, 24], [6, -8], [16, -6]];
export const POPLARS = [[-24, 30], [-30, 10], [-26, -14], [-16, -34], [8, -38], [22, -22], [28, 0]];
export const CONIFERS = [[-40, -40], [40, 40], [-40, 40], [40, -40]];

/** The plan, pure: every crown's place, scale (never over the kit's natural 1) and turn, by kind. */
export function plan() {
  /** @param {number[][]} list */ const spots = (list) => list.map(([x, z]) => /** @type {Spot} */ ({ x, z, scale: 0.88 + 0.12 * hash01(x, z, 7), yaw: hash01(x, z, 31) * 6.283 }));
  return { broadleaf: spots(BROADLEAF), poplar: spots(POPLARS), conifer: spots(CONIFERS) };
}

/** 'high' | 'low' | 'lite' from the walk's tier record (the ladder castlehilltrees.js uses). */
export function levelOf(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | undefined} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** Whether the kit keeps this place on LOW (natureplantbase.js's own rule, checked against its count when built). */
const keptOnLow = (/** @type {Spot} */ c, /** @type {string} */ kind) => hash01(c.x, c.z, SEEDS[kind] + 91) < 0.5;

/** Builds the crowns into `scene`; returns the "x,z" keys of the places that now have a kit crown (the old tree is taken off exactly those). */
export function drawParkTrees(/** @type {import('three').Object3D} */ scene, /** @type {'high' | 'low' | 'lite'} */ level, reducedMotion = false) {
  const done = new Set(/** @type {string[]} */ ([]));
  if (level === 'lite') return done;
  const p = plan();
  for (const kind of /** @type {('broadleaf' | 'poplar' | 'conifer')[]} */ (['broadleaf', 'poplar', 'conifer'])) {
    const list = p[kind];
    const plant = /** @type {Plant} */ (makeTreeCrown({ kind, placements: list, colours: GREENS[kind], trunk: BARK[kind], seed: SEEDS[kind], tier: level,reducedMotion, shadow: true }));
    const want = level === 'high' ? list.length : list.filter((c) => keptOnLow(c, kind)).length;
    if (plant.stats.count !== want) { plant.dispose(); continue; } // the kit's rule moved: keep the old trees rather than leave one bare
    scene.add(plant.object);
    const mesh = /** @type {import('three').Mesh | undefined} */ (plant.object.children[0]);
    if (mesh && !reducedMotion) mesh.onBeforeRender = () => plant.update(performance.now() / 1000);
    for (const c of list) if (level === 'high' || keptOnLow(c, kind)) { done.add(`${c.x},${c.z}`); scene.add(footprintAnchor(c.x, c.z)); }
  }
  return done;
}

/** Takes the old trunk and ball off a tree Group whose place has a kit crown (the Group stays: its wind, its leaf-drop canopy record and its place are what other code reads). */
export function dress(/** @type {import('three').Group} */ g, /** @type {Set<string>} */ done) {
  if (!done.has(`${g.position.x},${g.position.z}`)) return g;
  for (const m of g.children.splice(0)) { const mm = /** @type {import('three').Mesh} */ (m); mm.geometry?.dispose(); /** @type {import('three').Material} */ (mm.material)?.dispose(); mm.parent = null; }
  return g;
}

const ANCHOR = new THREE.CylinderGeometry(0.3, 0.35, 2, 6);
const ANCHOR_MAT = new THREE.MeshBasicMaterial({ visible: false });
/** An unseen trunk-sized post at a crown's foot: the contact-shadow scan makes one blob per top-level child, and the emptied tree Group (see `dress`) no longer gives it one. */
function footprintAnchor(/** @type {number} */ x, /** @type {number} */ z) {
  const m = new THREE.Mesh(ANCHOR, ANCHOR_MAT);
  m.position.set(x, 1, z);
  m.visible = false;
  m.name = 'parkTreeFoot';
  return m;
}
