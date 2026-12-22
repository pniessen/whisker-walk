// Gull Crater Isle, the big plants (beauty pass): the island's 22 trees as the nature kit's windswept sea-pines (makeTreeCrown, conifer) and blossoming thorn scrub (makeShrub), in two instanced draws.
// They stand exactly where the plan's trees() are (the colliders in islandColliders() are those same spots), so nothing new is solid. Real company: salt-wind pines and blackthorn/hawthorn scrub are what
// grows on a cool, gull-nested island. Seeded only (hash01 of the place). Made with the life (which knows the quality tier and reduced motion); every tree is drawn on every setting (kit keep: all; LOW in the kit's cheap shape), crowns shade through the kit's stand-in (shadow), LITE draws the old plain trees
// (merged, one mesh) so no trunk's collider is left bare. Part of the lazy stage (windislestageb.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeTreeCrown, makeShrub } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { trees } from './easterislandplan.js';

const PINES = [0x3f6a48, 0x4b7a50, 0x597f55, 0x35603f]; // cool sea-greens, darker than the lawn
const SCRUB = [0x4c7842, 0x5a8847, 0x436b3c]; // deep olive, so the bush reads against the pale lawn
const BLOSSOM = [0xf6f0e2, 0xf7e4e8, 0xfff8ec];
const BARK = 0x5e4a3a;

/** Which of the plan's trees are pines (about 2 in 3; the rest are thorn scrub), and the placement each gets. */
export function plantPlan() {
  /** @type {{ pines: import('./natureplantbase.js').Placement[], scrub: import('./natureplantbase.js').Placement[] }} */
  const out = { pines: [], scrub: [] };
  for (const t of trees()) {
    const k = hash01(t.x, t.z, 77), yaw = hash01(t.x, t.z, 78) * Math.PI * 2;
    if (k < 0.68) out.pines.push({ x: t.x, z: t.z, yaw, scale: 0.36 + hash01(t.x, t.z, 80) * 0.5 + (t.s - 0.9) * 0.3 });
    else out.scrub.push({ x: t.x, z: t.z, yaw, scale: 1.5 + (t.s - 0.9) * 1.2, colour: BLOSSOM[Math.floor(hash01(t.x, t.z, 79) * BLOSSOM.length)] });
  }
  return out;
}

/** The old plain trees, merged into one mesh: what the lowest rung draws. */
function plainTrees() {
  const geos = trees().flatMap((t) => [
    K.paint(K.place(new THREE.CylinderGeometry(0.13 * t.s, 0.22 * t.s, 1.7 * t.s, 6, 1), t.x, 0.85 * t.s, t.z), BARK, 0),
    K.paint(K.blob(t.x, 1.9 * t.s, t.z, 1.1 * t.s, 41, { detail: 0 }), t.colour, 0),
  ]);
  const g = mergeGeometries(geos) ?? new THREE.BufferGeometry();
  const m = new THREE.Mesh(g, K.hollowMaterials().paint);
  m.name = 'windisle:plain-trees';
  m.userData.noCast = true;
  return m;
}
/** The island's big plants. `object` goes in the life's group; `update(t, cat)` every frame; `dispose()` on teardown. */
export function createWindislePlants(/** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} */ ctx) {
  const tier = ctx.tier, reducedMotion = !!ctx.reducedMotion, group = new THREE.Group();
  group.name = 'windisle:plants';
  if (tierName(tier) === 'lite') {
    const plain = plainTrees();
    group.add(plain);
    return { object: group, update() {}, dispose() { plain.geometry.dispose(); }, stats: { draws: 1, triangles: 0 } };
  }
  const plan = plantPlan();
  const pines = makeTreeCrown({ kind: 'conifer', placements: plan.pines, colours: PINES, trunk: BARK, seed: 5, tier, reducedMotion, keep: 'all', shadow: true });
  const scrub = makeShrub({ blossom: true, placements: plan.scrub, colours: SCRUB, seed: 6, tier, reducedMotion, keep: 'all', shadow: true });
  group.add(pines.object, scrub.object);
  return {
    object: group,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { pines.update(t, cat); scrub.update(t, cat); },
    dispose() { pines.dispose(); scrub.dispose(); },
    stats: { draws: pines.stats.draws + scrub.stats.draws, triangles: pines.stats.count * pines.stats.trianglesEach + scrub.stats.count * scrub.stats.trianglesEach },
  };
}
