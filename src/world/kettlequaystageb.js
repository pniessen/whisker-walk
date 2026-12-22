// Kettle Quay, stage b (the drawn pieces): fills ST.b when it loads (kettlequaystages.js). The plan's numbers are kettlequayplan.js (istanbulcatsplan.js); the paving, levels, parapets and
// railing are kettlequayland.js; the ferry, blocks, doors, lane, garden, terrace props and quay props are kettlequayparts.js.
import { ST } from './kettlequaystages.js';
import { createKit } from './hollowkit.js';
import * as K from './kettlequayland.js';
import * as S from './kettlequayparts.js';
import * as P from './kettlequayplan.js';
import { createKettlequayLife } from './kettlequaylife.js'; import { drawCrowns } from './kettlequaytrees.js';

/** The buckets of their own: the ground's pieces (paving, paths, the tops and walls of every raised level: tagged `ground`, as the dusk tint and the solid-prop test read it) and the leaves. The rest are `solid` (casts a shadow), `flat` (painted detail) and `glow` (the lamps). */
const BUCKETS = new Set(['ground', 'levels', 'leaves']);

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {{ quality?: unknown, reducedMotion?: boolean } | undefined} */ water) {
    const M = K.kettlequayMaterials();
    const base = createKit('kettlequay');
    // a few buckets only (the place's draw count is the scarce thing)
    const kit = { put: (/** @type {string} */ part, /** @type {import('three').Material} */ mat, /** @type {import('three').BufferGeometry} */ geo, { noCast = false } = {}) => base.put(mat === M.glow ? 'glow' : BUCKETS.has(part) ? part : noCast ? 'flat' : 'solid', mat, geo, { noCast: noCast || mat === M.glow }), meshes: () => base.meshes() };
    const ground = P.createKettlequayGround(); // the same record the walk stands on (kettlequay.js builds its own, equal one)
    K.drawQuay(kit, M);
    K.drawLevels(kit, M);
    K.drawSteps(kit, M, ground);
    K.drawPaths(kit, M, ground);
    K.drawParapets(kit, M);
    K.drawRail(kit, M);
    S.drawFerry(kit, M);
    S.drawBlocks(kit, M);
    S.drawDoors(kit, M, ground);
    S.drawLane(kit, M);
    S.drawGarden(kit, M, drawCrowns(scene, water?.quality, !!water?.reducedMotion)); // the plane trees: the new drawing where there is one, the old stump and lumps where not (LITE)
    S.drawTerraces(kit, M, ground);
    S.drawQuayProps(kit, M);
    for (const m of kit.meshes()) {
      if (m.name === 'kettlequay:ground' || m.name === 'kettlequay:levels') m.userData.ground = true;
      scene.add(m);
    }
  },
  life: createKettlequayLife,
  colliders: () => [],
});
