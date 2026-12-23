// =============================================================================
// LAKE AND FEN AT DUSK (slice 1: the place). A still lake with grassy capes and Reed Island, a camp on its south shore, a jetty with a moored canoe, and on the far shore the fen:
// shallow pools, reeds, lily pads and a boardwalk out to a dark paper lantern, under a violet dusk. This landing holds the sky, the ground, the water, the paths, the jetty and
// the ring of trees; the camp, the fen's things and the canoe are the lazy stage (lakefenstageb.js). On for everyone; ?lakefen=0 turns it off (src/lakefenflag.js). Always dusk
// (the walk's "evening" switch: no weather). Draws no random number and reads no clock; builds in withLocalUuids. Slice 2 adds the life (stage b: lakefenlife.js,
// lakefenlifeplan.js): fireflies, Glim, the frogs and Marn at the fire. Slice 3 is the story (src/placestory/lakefen/, stages 1-2); paddling and the jobs are later (docs/research/2026-12-08-great-outdoors-stories-jobs.md sections 4 and 5).
// =============================================================================

import * as b from './builder.js';
import { createWater } from '../render/water.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './lakefenplan.js';
import * as K from './lakefenkit.js';
import { tread, waterClearance } from './water.js';
import { ST } from './lakefenstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { LAKEFEN_NAME, LAKEFEN_BOUNDS, LAKEFEN_SPAWN } from './lakefenplan.js';

tread(P.JETTY, 0.105); // its planks' tops: she walks on them

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const LIGHT = Object.freeze({
  sunColor: P.LOOK.sunColor, sunIntensity: P.LOOK.sunIntensity, hemiSky: P.LOOK.hemiSky, hemiIntensity: P.LOOK.hemiIntensity, groundDim: P.LOOK.groundDim,
  envScale: P.LOOK.envScale, fogNear: P.LOOK.fogNear, fogFar: P.LOOK.fogFar,
  lawnTint: Object.freeze({ desat: 0.08, dark: 0.9, cool: Object.freeze([0.96, 1, 1.08]) }),
});
const HORIZON = Object.freeze({ kind: 'hills', inner: 46, outer: 106, height: 6, wavelength: 34, color: 0x3d5a56, salt: 83, nearColor: P.LOOK.grass });
const ratio = (/** @type {number} */ hex) => lin(hex).map((v, i) => v / lin(P.LOOK.grass)[i]); // what the grass colour is multiplied by to read as `hex`
const SHORE = ratio(P.LOOK.shore), FEN = ratio(P.LOOK.fen);
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a mottle of grass, a sandy rim round the lake, the fen's darker, bluer damp. */
export function lakefenGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.9 + 0.1 * Math.sin(x * 0.29 + Math.sin(z * 0.21) * 2) * Math.cos(z * 0.25 - x * 0.13) + 0.05 * Math.sin(x * 0.8 + z * 0.7);
  let c = [m, m, m];
  const fen = smoothstep(17, 23, -z);
  if (fen > 0) c = lerp3(c, [m * FEN[0], m * FEN[1], m * FEN[2]], fen);
  const L = P.LAKE;
  const d = Math.max(0, waterClearance([L], x, z)); // to the real shore (capes and island included), never to the lake's bounding box
  const sand = 1 - smoothstep(0.1, 1.2, d);
  if (sand > 0) c = lerp3(c, [m * SHORE[0], m * SHORE[1], m * SHORE[2]], sand * 0.55);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('lakefen-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(150, P.LOOK.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, lakefenGroundTint);
    scene.add(lawn);
    scene.add(b.horizonBand(HORIZON));
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'lakefen',
      { edge: P.LAKEFEN_BOUNDS.maxZ, extend: 14, decks: P.LAKE.decks, waters: [P.LAKE] });
    const waters = P.lakefenWaters();
    const opts = { quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, waters };
    const waterFx = waters.map((w) => createWater(w, w.kind === 'rect' ? { ...opts, y: 0.03, color: P.LOOK.water, foamStrength: 0.18 } : { ...opts, y: 0.025, color: P.LOOK.pool, foamStrength: 0.15 }));
    for (const f of waterFx) scene.add(f.mesh);
    const M = K.lakefenMaterials(water.quality);
    const kit = K.createKit('lakefen');
    const kitTrees = new Set(ST.b ? P.kitSpruces(water.quality).map((k) => `${k.t.x},${k.t.z}`) : []); // the spruces the nature kit draws (stage b); the others, and every one on LITE, stay cone-and-ball
    for (const t of P.ringTrees()) if (!kitTrees.has(`${t.x},${t.z}`)) (t.kind === 'pine' ? K.pine : K.willow)(kit, M, t.x, t.z, t.s, t.hue);
    K.jetty(kit, M, P.JETTY);
    K.boardwalk(kit, M, P.BOARDWALK);
    for (const m of kit.meshes()) scene.add(m);
    ST.b?.draw?.(scene, water.quality, water.reducedMotion ?? false);
    const area = {
      name: P.LAKEFEN_NAME,
      bounds: { ...P.LAKEFEN_BOUNDS },
      spawn: { ...P.LAKEFEN_SPAWN },
      colliders: P.lakefenColliders(),
      waters,
      waterFx,
      perches: [],
      pois: P.LAKEFEN_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...LIGHT },
      evening: true, // the walk's one switch for "no weather": dusk is the place's own light
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, nature: ctx?.nature }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively layer (stage b): finds, animals, perches, tips, playthings
  });
}
