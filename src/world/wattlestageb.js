// Wattle Creek, stage b (the drawn pieces): fills ST.b when it loads (wattlestages.js). The plan's numbers are wattleplan.js (australiaplan.js); the fences and the far windmill are
// wattleland.js; the bluff, the trees, the scatter and the Station are wattleparts.js.
import { ST } from './wattlestages.js';
import { createKit, hollowMaterials } from './hollowkit.js';
import { drawFences, drawFar } from './wattleland.js';
import { createWattleLife } from './wattlelife.js';
import { addBark } from './wattlebark.js'; import { addWalls } from './wattlewalls.js'; import { addLight } from './wattlelight.js';
import { addWind } from './wattlesway.js'; import { addUndergrowth } from './wattleundergrowth.js'; import { addWater } from './wattlewater.js';
import * as P from './wattleplan.js';
import { drawRock, drawTrees, drawScatter, drawStation } from './wattleparts.js';
import { paintWattleGround, withWattleGround } from './wattleground.js'; // the painted red earth (the nature kit's ground) and its ironstone stones
import { draw as drawGums, thin as thinGums } from './wattlegums.js'; // the big-plants beauty pass: the sixteen gums
import { draw as drawFirst, thin as thinFirst } from './wattlefirst.js'; import { draw as drawCorners, thin as thinCorners } from './wattlecorners.js'; // the first-view pass: tussocks, shrubs, pebbles, ruts (one mesh); the nature corners (one mesh)

import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/wattle.js';

/** @type {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintWattleGround>>>} */ const painted = new WeakMap(); // each build's painted plain, tiered and dressed by that scene's life
const SOFT = new Set(['tussock', 'shrub']); // the parts that go in the soft bucket

ST.b = Object.freeze({
  lively: livelyStage(LIVELY), // the small things, finds, animals and friendly strays (lively/plans/wattle.js), added to wattle.js's data
  draw(/** @type {import('three').Scene} */ scene) {
    const paint = paintWattleGround(scene);
    if (paint) painted.set(scene, paint);
    const M = hollowMaterials();
    const base = createKit('wattle');
    // three buckets only (the place's draw count is the scarce thing): what casts a shadow, the flat painted detail that does not, and the soft dry growth (tussocks and shrubs: drawn soft on purpose, test/solidprops.test.js)
    const kit = { put: (/** @type {string} */ part, /** @type {import('three').Material} */ mat, /** @type {import('three').BufferGeometry} */ geo, { noCast = false } = {}) => base.put(SOFT.has(part) ? 'soft' : noCast ? 'flat' : 'solid', mat, geo, { noCast }), meshes: () => base.meshes() };
    drawRock(kit, M);
    drawTrees(kit, M, false); // the gums are wattlegums.js's (the big-plants pass), the simple ones come back on LITE
    drawGums(scene);
    drawFirst(scene); drawCorners(scene);
    drawScatter(kit, M);
    drawStation(kit, M);
    drawFences(kit, M);
    drawFar(kit, M);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createWattleLife>[0] & { tier?: Parameters<typeof thinGums>[1] }} */ ctx) => { thinGums(ctx.scene, ctx.tier); thinFirst(ctx.scene, ctx.tier); thinCorners(ctx.scene, ctx.tier); return addWater(withWattleGround(addWind(addUndergrowth(addLight(addWalls(addBark(createWattleLife(ctx), ctx, [...P.ghostGums()], [...P.groveGums()]), ctx), ctx), ctx), ctx), ctx, painted.get(ctx.scene) ?? null), ctx); }, // the life, plus the bark that hangs off the gums (wattlebark.js; LOW half, LITE none), the stone and walls (wattlewalls.js), the light (wattlelight.js) the wind (wattlesway.js) and the water's edge and cobbles (wattlewater.js)
});
