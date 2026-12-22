// Rock Canyon: the big plants. A wadi (a dry canyon with a spring at its mouth) really grows two kinds of green: oleanders in the damp ground by the water, and a few old broadleaf evergreen
// trees (carob, terebinth and fig are the Levant's own) that root in the cracks at a cliff's foot and lean out into the light. The nature kit draws both (docs/nature-kit/plants.md): two trees
// (makeTreeCrown 'broadleaf', dusty olive, one old and wide at the spring's end, one younger further in), each rooted half a metre out into the wall's foot so no walkable ground is under its
// trunk, and four separate flowering oleanders (makeShrub, grey-green with pink blossom), one on each of the plan's four oleander spots, each a little wider than the plan's collider there, so the
// collider always has a bush on it. The kit drops about half its plants on LOW, so the shrubs' seed is chosen so that all four stay on LOW; on LITE the kit draws nothing, so four plain
// old-style bushes (a few lumps and blossoms in one small mesh) stand on the same spots. Two draw calls on HIGH and LOW (one on LITE), no new collider, off the paths, the water and the facades.
// Seeded (the plan is data here, the kit tints by hash01 of the place). Part of the lazy stage.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { makeTreeCrown } from './natureplantwoody.js'; // the exact kit modules, not the kit's door: a world that imports the door then never downloads the shrub
import { makeShrub } from './natureplantshrub.js';
import * as P from './canyonplan.js';

/** The plan, as data. Trees: the trunk stands half a metre past the floor edge, on the wall side. The oleanders are the plan's own four (canyonplan's oleanders()), drawn at `shrubScale` of their size. */
export const PLANTS = Object.freeze({
  trees: Object.freeze([
    Object.freeze({ x: -41.5, z: 6.15, scale: 1.75, yaw: 0.6 }), // old and wide, where the wall meets the spring's damp ground
    Object.freeze({ x: 25.15, z: 2.2, scale: 1.35, yaw: 2.4 }), // younger, on the end wall the walk faces, away from the paths and the facades
  ]),
  shrubScale: 0.85,
  seed: 0xb16,
  shrubSeed: 0xb34, // chosen so that hash01 of every oleander's place keeps it on LOW (the kit keeps a plant when hash01(x, z, seed + 91) < 0.5)
  maxTris: 3500,
});
const LEAF = Object.freeze([0x71903f, 0x87a350, 0x5f7f38]); // dusty olive: a dry place's evergreen
const OLEANDER = Object.freeze([0x6d8a58, 0x5b7a4a, 0x7c9561]);
const PINK = 0xe58aa6;

/** The plants as placements with their ground height (the floor's roll at the foot, sunk a hand's width). */
export function plantPlacements() {
  const at = (/** @type {{ x: number, z: number, scale: number, yaw: number }} */ p) => ({ x: p.x, z: p.z, scale: p.scale, yaw: p.yaw, y: P.relief(p.x, p.z) - 0.1 });
  const shrubs = P.oleanders().map((o, i) => ({ ...at({ x: o.x, z: o.z, scale: o.s * PLANTS.shrubScale, yaw: 1.3 + i * 1.7 }), colour: PINK }));
  return { trees: PLANTS.trees.map(at), shrubs };
}

/** The LITE stand-in: the plan's four bushes as a few lumps and blossoms in one mesh (what the canyon drew before the kit), so a collider never stands on nothing. */
function plainBushes(/** @type {{ x: number, z: number, scale: number }[]} */ spots) {
  const parts = [];
  const tint = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) => {
    const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g.toNonIndexed();
  };
  for (const [i, o] of spots.entries()) {
    const y = P.relief(o.x, o.z), s = o.scale / PLANTS.shrubScale;
    parts.push(tint(new THREE.IcosahedronGeometry(0.5 * s, 1).translate(o.x, y + 0.5 * s, o.z), P.LOOK.green));
    parts.push(tint(new THREE.IcosahedronGeometry(0.38 * s, 1).translate(o.x + 0.1 * s, y + 0.95 * s, o.z - 0.05 * s), P.LOOK.green));
    for (let k = 0; k < 4; k++) parts.push(tint(new THREE.IcosahedronGeometry(0.1 * s, 0).translate(o.x + (k - 1.5) * 0.28 * s, y + (0.95 + 0.08 * ((k + i) % 2)) * s, o.z + 0.1), 0xe79ab0));
  }
  return mergeGeometries(parts, false);
}

/**
 * Makes the plants into `scene`. On a LITE tier only the plain bushes (null if the scene is bare of them). `tier` is quality.js's (or a test's { name, rung, bare }); `reducedMotion` holds the kit's one still frame.
 */
export function createBigPlants(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ o) {
  const bare = !!o.tier && (o.tier.bare === true || (o.tier.rung ?? 0) >= 7);
  const low = !!o.tier && (o.tier.name === 'low' || (o.tier.rung ?? 0) >= 3);
  const tier = low ? 'low' : 'high', still = !!o.reducedMotion;
  const { trees, shrubs } = plantPlacements();
  if (bare) {
    const geo = plainBushes(shrubs), mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
    mesh.name = 'canyon:plain-bushes'; mesh.castShadow = false; mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    o.scene.add(mesh);
    return {
      parts: [], plain: mesh,
      triangles: () => geo.attributes.position.count / 3,
      update() {},
      dispose() { o.scene.remove(mesh); geo.dispose(); /** @type {import('three').Material} */ (mesh.material).dispose(); },
    };
  }
  const crowns = makeTreeCrown({ kind: 'broadleaf', placements: trees, colours: [...LEAF], trunk: 0x6e5b48, seed: PLANTS.seed, tier, reducedMotion: still });
  const oleanders = makeShrub({ blossom: true, placements: shrubs, colours: [...OLEANDER], twig: 0x5a4a38, seed: PLANTS.shrubSeed, tier, reducedMotion: still });
  crowns.object.name = 'canyon:trees'; oleanders.object.name = 'canyon:oleanders';
  o.scene.add(crowns.object, oleanders.object);
  const parts = [crowns, oleanders];
  return {
    parts, plain: null,
    triangles: () => parts.reduce((s, p) => s + p.stats.count * p.stats.trianglesEach, 0),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { o.scene.remove(p.object); p.dispose(); } },
  };
}
