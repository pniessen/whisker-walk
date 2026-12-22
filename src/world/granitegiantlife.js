// GRANITE VALLEY, BIG PLANTS (life stage): the grove giants' crowns, the nature kit's conifer, placed by granitegiants.js and coloured for blue-green sequoia foliage. Wind moves the leaf tips; the trunks are drawn
// with the place (granitestageb.js). Seeded, no light, no collider. HIGH: one draw call, the kit's six crowns. LOW: the kit draws about half; the giants it leaves out, and all six on LITE, keep the old
// three-cone crown (one more draw call), so no trunk stands bare on any setting.
import * as THREE from 'three';
import { makeTreeCrown } from './natureplantwoody.js'; // the tree module itself, not the kit's door (which pulls every plant)
import { hollowMaterials } from './hollowkit.js';
import { giantPlacements, giantsWithoutKitCrown, oldCrownGeometry, KIT_SEED } from './granitegiants.js';

const CROWN = [0x2f5f3f, 0x3d7048, 0x356a4a];

/** The crowns. `tier` is 'high' | 'low' | 'lite'. Returns { object, update(t, cat), dispose(), stats }; the object holds the kit's instanced mesh and, off HIGH, the old crowns of the giants the kit leaves out. */
export function createGiantCrowns(/** @type {{ tier?: 'high' | 'low' | 'lite', reducedMotion?: boolean }} */ o) {
  const tier = o.tier ?? 'high';
  const kit = makeTreeCrown({ kind: 'conifer', placements: giantPlacements(), colours: CROWN, trunk: 0x8a4e32, seed: KIT_SEED, tier, reducedMotion: !!o.reducedMotion });
  const geo = oldCrownGeometry(giantsWithoutKitCrown(tier));
  if (!geo) return kit;
  const mat = hollowMaterials().paint, mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'granite:oldcrowns';
  kit.object.add(mesh);
  return { ...kit, dispose() { kit.dispose(); kit.object.remove(mesh); geo.dispose(); mat.dispose(); } };
}
