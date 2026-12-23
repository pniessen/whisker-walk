// Tumbleford, stage b: the drawn town and land (the three false-front buildings, the Depot and water tank, the corral, the cacti, the windmill, the scrub, the flags, the edges and the far mesa cards).
// Fills ST.b when it loads (tumblefordstages.js); tumbleford.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by colour into a handful of meshes. The walk's life comes with it
// (tumblefordlife.js); the story is src/placestory/tumbleford/ and the jobs src/jobs/places/tumbleford.js.
import { ST } from './tumblefordstages.js';
import { createTumblefordLife } from './tumblefordlife.js';
import * as K from './tumblefordkit.js';
import { drawTown, propColliders } from './tumblefordtown.js';
import { drawLand, WHEEL_HUB } from './tumblefordland.js';

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene) {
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
  life: createTumblefordLife, // slice 2: the animals (tumblefordlife.js); none is solid
});
