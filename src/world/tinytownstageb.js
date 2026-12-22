// Tiny Town, stage b: the drawn table. The rim and its picket, the four stations, the loop's rails, the two hills with the windmill, fourteen houses, the toy forest and its log, the pond with its bridge,
// the ceiling lamp and the dim room far below. Fills ST.b when it loads (tinytownstages.js); tinytown.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket: a dozen meshes.
import * as THREE from 'three';
import { ST } from './tinytownstages.js';
import * as P from './tinytownplan.js';
import { createKit, toyMaterial } from './tinytownkit.js';
import * as D from './tinytownparts.js';
import { createWater, PARK_POND_LOOK } from '../render/water.js';
import { createTinytownLife } from './tinytownlife.js';
import { paintTinytownTurf, withTurf, drawTurfDressing } from './tinytownturf.js';

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintTinytownTurf>>>} */ const turfs = new WeakMap(); // each build's flock turf, tiered and disposed by that scene's life

/** The ceiling's lamp (one bright disc far above the north-east, the sun) and the room's floor far below the table (a dim plane the fog fades into the wall). */
function drawRoom(/** @type {THREE.Scene} */ scene) {
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(9, 28), new THREE.MeshBasicMaterial({ color: P.LOOK.lamp, fog: false }));
  lamp.rotation.x = Math.PI / 2; // faces down
  lamp.position.set(P.LAMP.x, 70, P.LAMP.z);
  lamp.name = 'tinytown:lamp';
  lamp.userData.noMerge = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ color: 0x8a7866 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -9;
  floor.name = 'tinytown:room';
  floor.userData.noMerge = true;
  scene.add(lamp, floor);
}

ST.b = Object.freeze({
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
    drawRoom(scene);
    const w = P.WATERS[0];
    const pond = createWater({ ...w }, { y: 0.03, ...PARK_POND_LOOK, color: P.LOOK.water, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, foamStrength: 0.2 });
    scene.add(pond.mesh);
    return pond;
  },
  life: (/** @type {Parameters<typeof createTinytownLife>[0]} */ ctx) => withTurf(createTinytownLife(ctx), ctx, turfs.get(ctx.scene) ?? null), // the life, plus the painted turf's tier
});
