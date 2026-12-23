// Lavender Valley, stage b (the drawn pieces): fills ST.b when it loads (lavenderstages.js). The plan's numbers are lavenderplan.js (lavendervalleyplan.js); the terraces, risers, ramps, bed, bridge, paths
// and rows are lavenderland.js; the farmhouse, barn, hive, bench, trees and village are lavenderparts.js.
import { ST } from './lavenderstages.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/lavender.js';
import { createKit } from './hollowkit.js';
import * as K from './lavenderland.js';
import * as S from './lavenderparts.js';
import * as P from './lavenderplan.js';
import { createLavenderLife } from './lavenderlife.js'; import { addCorners } from './lavendercorners.js'; import { addFarView } from './lavenderfar.js'; import { addLight } from './lavenderlight.js'; import { addFirstView } from './lavenderfirst.js'; import { addStream } from './lavenderstream.js'; import { addWild } from './lavenderwild.js'; // the far ridges, clouds and cloud shadows; the light and colour of the near world; the first view's verge
import { applyWalls } from './lavenderwalls.js'; // the beauty pass: the terrace walls in stone courses (laid with the life, by tier)
import { drawCrowns, crownTier } from './lavendertrees.js'; import { drawWind, swayRows } from './lavenderwind.js'; // the big plants: cypresses and the spreading trees; the wind: swaying rows, drifting leaves

import { paintLavenderGround, withLavenderGround } from './lavenderground.js';
/** @type {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintLavenderGround>>>} */ const painted = new WeakMap(); // each build's painted earth, tiered and dressed by that scene's life
/** The bucket a drawn part goes in (the others: 'flat' when it casts no shadow, else 'solid'). */
const BUCKET = /** @type {Record<string, string>} */ ({ top: 'earthflat', ramp: 'earthflat', bed: 'earthflat', path: 'earthflat', stone: 'earth', bloom: 'rows', leaf: 'rows' });

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {import('three').Scene} */ scene, /** @type {{ quality?: unknown, reducedMotion?: boolean } | undefined} */ water) {
    const M = K.lavenderMaterials();
    const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground)); // the outer lawn (lavender.js), painted with the terraces
    const base = createKit('lavender');
    // a handful of meshes only (the place's draw count is the scarce thing): the land (the ground, tagged for the dusk tint: no shadow), the stone (it casts one), the lavender (a soft, walk-through plant: its own name for test/solidprops.test.js), what casts a shadow and the flat painted detail that does not
    const kit = { put: (/** @type {string} */ part, /** @type {import('three').Material} */ mat, /** @type {import('three').BufferGeometry} */ geo, { noCast = false } = {}) => base.put(BUCKET[part] ?? (noCast ? 'flat' : 'solid'), mat, geo, { noCast }), meshes: () => base.meshes() };
    const ground = P.createLavenderGround(); // the same record the walk stands on (lavender.js builds its own, equal one)
    K.drawTerraces(kit, M);
    K.drawRamps(kit, M);
    K.drawBed(kit, M);
    K.drawBridge(kit, M);
    K.drawPaths(kit, M, ground);
    K.drawRows(kit, M, ground, P.lavenderColliders(), crownTier(water?.quality));
    S.drawFarmhouse(kit, M, ground);
    S.drawBarn(kit, M, ground);
    S.drawHive(kit, M, ground);
    S.drawBench(kit, M, ground);
    S.drawTrees(kit, M, ground, drawCrowns(scene, crownTier(water?.quality), !!water?.reducedMotion));
    S.drawVillage(kit, M); drawWind(scene, crownTier(water?.quality), !!water?.reducedMotion);
    for (const m of kit.meshes()) {
      if (m.name === 'lavender:earth' || m.name === 'lavender:earthflat') m.userData.ground = true; // the walk's ground: the dusk tint takes it, and it is a floor she stands on, not a prop
      swayRows(m, crownTier(water?.quality), !!water?.reducedMotion); scene.add(m);
      if (m.name === 'lavender:earthflat') { const p = paintLavenderGround(/** @type {import('three').Mesh} */ (m), lawn); if (p) painted.set(scene, p); } // the painted ground (lavenderground.js)
    }
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createLavenderLife>[0]} */ ctx) => { applyWalls(ctx.scene, ctx.tier); return addStream(withLavenderGround(addWild(addCorners(addFirstView(addLight(addFarView(/** @type {ReturnType<typeof createLavenderLife>} */ (createLavenderLife(ctx)), ctx), ctx), ctx), ctx), ctx), ctx, painted.get(ctx.scene) ?? null), ctx); },
});
