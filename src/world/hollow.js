// =============================================================================
// HARVEST HOLLOW (slice 1: the place). A sleepy hollow in full autumn, 60 x 60 m: a ring of red and gold trees round a green, the cart lane she arrives on, an apple orchard to
// the west, a pumpkin patch with its scarecrow to the east and Burdock's burrow under the great oak to the north, all on dry gold-green grass under a low orange sun. The landing
// (this file) holds the sky, the ground, the paths and the ring of trees; the orchard, the patch, the scarecrow and the burrow are the lazy stage (hollowstageb.js).
// On for everyone (?hollow=0 turns it off); no walk count, no save key. Always the low warm light (the walk's "evening" switch: no weather). Draws no random number
// and reads no clock; builds in withLocalUuids. Slice 2 adds ambient life only (leaves, Burdock, a squirrel: hollowlife.js, lazy); the story, the leap and the jobs are later slices (docs/research/2026-12-08-great-outdoors-stories-jobs.md section 3).
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './hollowplan.js';
import * as K from './hollowkit.js';
import { ST } from './hollowstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { HOLLOW_NAME, HOLLOW_BOUNDS, HOLLOW_SPAWN } from './hollowplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const HOLLOW_LIGHT = Object.freeze({
  sunColor: P.LOOK.sunColor, sunIntensity: P.LOOK.sunIntensity, hemiSky: P.LOOK.hemiSky, hemiIntensity: P.LOOK.hemiIntensity, groundDim: 0.92,
  envScale: P.LOOK.envScale, fogNear: P.LOOK.fogNear, fogFar: P.LOOK.fogFar,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
const SOIL = lin(P.LOOK.soil).map((v, i) => v / lin(P.LOOK.grass)[i]); // what the grass colour is multiplied by to read as the patch's earth
const LEAFY = [1.12, 0.78, 0.55]; // under the trees: a drift of fallen red-gold leaves
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a mottle of dry and green grass, the patch's soil, a drift of fallen leaves round the ring and the orchard. */
export function hollowGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.9 + 0.1 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 - x * 0.11) + 0.05 * Math.sin(x * 0.9 + z * 0.7);
  let c = [m, m, m * 0.96];
  const P_ = P.PATCH;
  const d = Math.hypot(Math.max(P_.minX - x, 0, x - P_.maxX), Math.max(P_.minZ - z, 0, z - P_.maxZ));
  const soil = 1 - smoothstep(0, 1.2, d);
  if (soil > 0) c = lerp3(c, [m * SOIL[0], m * SOIL[1], m * SOIL[2]], soil * 0.9);
  const edge = Math.max(Math.abs(x), Math.abs(z)); // under the ring
  const leaves = smoothstep(P.RING.half - 7, P.RING.half - 1, edge) * 0.55 + (1 - smoothstep(0, 5, Math.min(...P.orchardTrees().map((t) => Math.hypot(x - t.x, z - t.z))))) * 0.35;
  if (leaves > 0) c = lerp3(c, [m * LEAFY[0], m * LEAFY[1], m * LEAFY[2]], Math.min(0.7, leaves));
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('hollow-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(120, P.LOOK.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, hollowGroundTint);
    scene.add(lawn);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'hollow', { edge: P.HOLLOW_BOUNDS.maxZ, extend: 14 });
    const M = K.hollowMaterials();
    const kit = K.createKit('hollow'), spare = K.createKit('hollow'); // the spare (its meshes keep the old names for the light and wind passes; userData.spare marks them): the plain trees the nature kit's replace (hollowtrees.js hides them); LITE keeps them
    P.ringTrees().forEach((t) => K.autumnTree(spare, M, t.x, t.z, t.s, t.colour, t.hue)); // every ring tree: the kit (hollowtrees.js) draws all of them on every setting
    for (const m of kit.meshes()) scene.add(m);
    ST.b?.draw?.(scene, spare); // the stage adds the spare's meshes with its own
    const area = {
      name: P.HOLLOW_NAME,
      bounds: { ...P.HOLLOW_BOUNDS },
      spawn: { ...P.HOLLOW_SPAWN },
      colliders: P.hollowColliders(),
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.HOLLOW_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): no scenics, yarn spot, finds, boxes or villagers yet
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...HOLLOW_LIGHT },
      evening: true, // the walk's one switch for "no weather": the low warm sun is the place's own light
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.lively?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/hollow.js), drawn and added by its lazy stage (hollowstagelively.js)
  });
}
