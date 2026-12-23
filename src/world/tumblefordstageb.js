// Tumbleford, stage b: the drawn town and land (the three false-front buildings, the Depot and water tank, the corral, the cacti, the windmill, the scrub, the flags, the edges and the far mesa cards).
// Fills ST.b when it loads (tumblefordstages.js); tumbleford.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by colour into a handful of meshes. The walk's life comes with it
// (tumblefordlife.js); the story is src/placestory/tumbleford/ and the jobs src/jobs/places/tumbleford.js.
import { ST } from './tumblefordstages.js';
import { createTumblefordLife } from './tumblefordlife.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/tumbleford.js';
import * as K from './tumblefordkit.js';
import { drawTown, propColliders } from './tumblefordtown.js';
import { drawLand, WHEEL_HUB } from './tumblefordland.js';
import { paintTumblefordGround, withTumblefordGround } from './tumblefordpaint.js';

const painted = /** @type {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintTumblefordGround>>>} */ (new WeakMap()); // the painted ground, by scene, for the life to tier and dispose

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {import('three').Scene} */ scene) {
    const paint = paintTumblefordGround(scene); // the look pass: the sand plane gets the nature kit's painted sand (tumblefordpaint.js; no new draw)
    if (paint) painted.set(scene, paint);
    const c = { kit: K.createKit('tumbleford'), M: K.materials() };
    c.kit.bucket = 'town'; // two merged meshes (and one for the far cards): every piece shares one material
    drawTown(c);
    c.kit.bucket = 'land';
    drawLand(c);
    for (const m of c.kit.meshes()) {
      if (m.name === 'tumbleford:wheel') { m.geometry.translate(-WHEEL_HUB.x, -WHEEL_HUB.y, -WHEEL_HUB.z); m.position.set(WHEEL_HUB.x, WHEEL_HUB.y, WHEEL_HUB.z); }
      scene.add(m);
    }
  },
  colliders: () => propColliders(), // the barrels and the buffer stop (the plan's own colliders are tumbleford.js's)
  life: withTumblefordGround(createTumblefordLife, painted), // slice 2: the animals (tumblefordlife.js); none is solid. The look pass adds the ground's tier, stones and tufts
});
