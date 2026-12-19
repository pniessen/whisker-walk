// Rock Canyon, stage b (the drawn pieces): fills ST.b when it loads (canyonstages.js). The plan's numbers are canyonplan.js; the ground, the channel and the scatter are
// canyonparts.js; the carved pieces are canyonfacades.js.
import { ST } from './canyonstages.js';
import { createKit } from './hollowkit.js';
import * as K from './canyonparts.js';
import * as F from './canyonfacades.js';
import * as P from './canyonplan.js';

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene) {
    const M = K.canyonMaterials();
    const kit = createKit('canyon');
    const ground = P.createCanyonGround(); // the same record the walk stands on (canyon.js builds its own, equal one)
    K.drawRock(kit, M);
    K.drawStair(kit, M);
    K.drawPaths(kit, M, ground);
    K.drawChannel(kit, M, ground);
    K.drawSpring(kit, M);
    K.drawScatter(kit, M);
    F.drawFacades(kit, M);
    F.drawLampWall(kit, M);
    F.drawCistern(kit, M);
    F.drawHall(kit, M);
    F.drawEchoStones(kit, M);
    for (const m of kit.meshes()) {
      if (m.name === 'canyon:rock' || m.name === 'canyon:rim') m.userData.ground = true; // the rock is the ground (the rain's darker clone finds it by this tag; the solid-prop scan skips it)
      scene.add(m);
    }
  },
  colliders: () => [],
});
