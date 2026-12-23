// Tiny Town, stage b: the drawn table. The rim and its picket, the four stations, the loop's rails, the two hills with the windmill, fourteen houses, the toy forest and its log, the pond with its bridge,
// the ceiling lamp and the dim room far below. Fills ST.b when it loads (tinytownstages.js); tinytown.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket: a dozen meshes.
import * as THREE from 'three';
import { ST } from './tinytownstages.js';
import * as P from './tinytownplan.js';
import { createKit, toyMaterial } from './tinytownkit.js';
import * as D from './tinytownparts.js';
import { createWater, PARK_POND_LOOK } from '../render/water.js';
import { createTinytownLife } from './tinytownlife.js';
import { paintTinytownTurf, withTurf, drawTurfDressing, drawStaticGrass } from './tinytownturf.js';

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintTinytownTurf>>>} */ const turfs = new WeakMap(); // each build's flock turf, tiered and disposed by that scene's life

import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/tinytown.js';
import { drawRoom } from './tinytownroom.js'; // the ceiling lamp and the soft child's room round the table

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  /** Draws the table and returns the pond's water (the walk updates it as a waterFx). */
  draw(/** @type {THREE.Scene} */ scene, /** @type {{ quality?: string, reducedMotion?: boolean }} */ water = {}) {
    const turf = paintTinytownTurf(scene);
    if (turf) turfs.set(scene, turf);
    const m = toyMaterial();
    const kit = createKit('tinytown');
    D.drawRim(kit, m);
    D.drawStations(kit, m);
    D.drawTrack(kit, m);
    D.drawHills(kit, m);
    D.drawWindmill(kit, m);
    D.drawHouses(kit, m);
    D.drawForest(kit, m);
    D.drawBridge(kit, m);
    D.drawPondEdge(kit, m);
    drawTurfDressing(kit, m);
    for (const mesh of kit.meshes()) scene.add(mesh);
    drawStaticGrass(scene); // static-grass tufts and pebbles (the nature kit's dressing): one mesh, no shadow
    drawRoom(scene);
    const w = P.WATERS[0];
    const pond = createWater({ ...w }, { y: 0.03, ...PARK_POND_LOOK, color: P.LOOK.water, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, foamStrength: 0.2 });
    scene.add(pond.mesh);
    return pond;
  },
  life: (/** @type {Parameters<typeof createTinytownLife>[0]} */ ctx) => withTurf(createTinytownLife(ctx), ctx, turfs.get(ctx.scene) ?? null), // the life, plus the painted turf's tier
});
