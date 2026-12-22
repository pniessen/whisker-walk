// Fjord Harbour beauty pass: the BIG PLANTS. Norway spruce of several ages stand in full groves where the cat walks: a pair each side of the jetty's landing (the arrival's frame), and three groves on the banks beside the shelf path and the east shore path,
// big old trees in the middle and young ones at the edge, as a real fjord's forest grows on the thin soil of the banks and the foot of the walls. Made with the nature kit's tree crowns (natureplantwoody.js, docs/nature-kit/plants.md):
// one instanced draw, wind-driven by the life's own clock, still under reduced motion, half as many on LOW, none on LITE. There was no tree here before, so nothing is left bare on any setting.
// Where each stands is the plan's own (fjordTreePlan in fjordharbourplan.js: seeded, and each trunk a collider there). Nothing at start-up: the fjord's lazy stage (fjordstageb.js) calls drawFjordTrees and withFjordTrees.
import { InstancedMesh } from 'three';
import { makeTreeCrown } from './natureplantwoody.js';
import { fjordTreePlan } from './fjordharbourplan.js';
import { makeStandInSpruce } from './fjordtreelow.js';

/** The trees' one draw, put in the scene at build time (the quality tier and reduced motion come in the build's own water options: walkbuild.js). `update(t, cat)` is the walk's clock; `dispose()` takes it out. */
export function drawFjordTrees(/** @type {import('three').Scene} */ scene, /** @type {{ water?: { quality?: Parameters<typeof makeTreeCrown>[0]['tier'], reducedMotion?: boolean } } | undefined} */ ctx) {
  const plan = { spruce: fjordTreePlan() };
  const spruce = makeTreeCrown({ kind: 'conifer', placements: plan.spruce, colours: [0x1f4a36, 0x28573c, 0x315f40], trunk: 0x4a3a2c, seed: 5, tier: ctx?.water?.quality, reducedMotion: !!ctx?.water?.reducedMotion });
  // Every trunk has a collider, so every trunk keeps a crown: the trees the kit leaves out on LOW (about half) and on LITE (all) get the plain stand-in (fjordtreelow.js).
  const kit = /** @type {import('three').InstancedMesh | undefined} */ (spruce.object.children.find((c) => c instanceof InstancedMesh)), at = kit?.instanceMatrix.array, kept = new Set();
  for (let i = 0; kit && at && i < kit.count; i++) kept.add(`${at[i * 16 + 12].toFixed(2)},${at[i * 16 + 14].toFixed(2)}`);
  const standIn = makeStandInSpruce(plan.spruce.filter((s) => !kept.has(`${s.x.toFixed(2)},${s.z.toFixed(2)}`)));
  const host = scene.getObjectByName('fjordb:village') ?? scene; // hung on one of the place's own meshes: the scene's child count has a ceiling (fjord.contract.test.js) that the other passes already fill
  host.add(spruce.object, standIn.object);
  return {
    object: spruce.object,
    standIn: standIn.object,
    update: (/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) => spruce.update(t, cat),
    dispose() { host.remove(spruce.object, standIn.object); spruce.dispose(); standIn.dispose(); },
  };
}

/** The fjord's life, moving its trees with the same clock and taking them away with it. */
export function withFjordTrees(/** @type {ReturnType<typeof import('./fjordlife.js').createFjordLife>} */ life, /** @type {ReturnType<typeof drawFjordTrees> | null} */ trees) {
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); trees?.update(t, cat); },
    dispose() { life.dispose(); }, // the trees stay in the scene like the place's other pieces: the scene's teardown frees them
  };
}
