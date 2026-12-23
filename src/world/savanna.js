// =============================================================================
// SUNSET SAVANNA (slice 1: layout + trail). Golden grass to the horizon, a watering hole at the centre with a pale mud ring, a kopje
// (a rock outcrop of three hops) to climb, flat-topped acacias, the tall-grass patch, the gazelle ribbon line, the safari trail loop and
// Zuri's den at the kopje's foot, all under a low orange sun. On for everyone (?savanna=0 turns it off): its catalog row, map place, gate and walk
// count, no save key. Always the low warm light (the walk's "evening" switch: no weather). Draws no random number and reads no clock;
// builds in withLocalUuids. Slice 2a adds the herds (stage b, savannaherd.js and savannalife.js) and three place jobs (src/jobs/places/savanna.js);
// the story, the dust storm and the safari's animals (slice 2b) are later slices (design 2026-12-09, sections 10 and 13.8).
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround } from './dressing.js';
import { createWater } from '../render/water.js';
import { hash01 } from './hashmath.js';
import * as P from './savannaplan.js';
import * as K from './savannakit.js';
import { addDecor, decorColliders } from './savannadecor.js';
import { addKopje, kopjeRung } from './savannakopje.js';
import { drawAcacias } from './savannatrees.js';
import { ST } from './savannastages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { SAVANNA_NAME, SAVANNA_BOUNDS, SAVANNA_SPAWN } from './savannaplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const SAVANNA_LIGHT = Object.freeze({
  sunColor: P.LOOK.sunColor, sunIntensity: P.LOOK.sunIntensity, hemiSky: P.LOOK.hemiSky, hemiIntensity: P.LOOK.hemiIntensity, groundDim: 0.95,
  envScale: P.LOOK.envScale, fogNear: P.LOOK.fogNear, fogFar: P.LOOK.fogFar,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
/** The watering hole's footprint: one round pool (the water code draws it from this record), shallow all round. */
export const HOLE_WATER = Object.freeze({ id: 'hole', kind: 'circle', x: P.HOLE.cx, z: P.HOLE.cz, r: P.HOLE.r, shallow: P.HOLE.shallow });
const WATER_COLOR = 0xa8cbc4;
const HORIZON = Object.freeze({
  kind: 'hills', inner: 58, outer: 140, height: 5, wavelength: 70, color: 0xa88a66, salt: 53, flat: 14, ramp: 30,
  nearColor: 0xc9ab58, sideTints: Object.freeze({ north: 0x9a8268, east: 0xa88a66, south: 0xb89a6a, west: 0x8f7a64 }),
});

/** Grass tufts over the plains: dense round the hole and in the tall patch, thin elsewhere, never on the trail, the rocks or the pool. */
function addTufts(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const near = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ c, /** @type {number} */ r) => Math.hypot(x - c.x, z - c.z) < r;
  const T = P.TALL_GRASS_PATCH;
  for (let gx = -52; gx <= 52; gx += 1.9) {
    for (let gz = -52; gz <= 52; gz += 1.9) {
      const x = gx + (hash01(gx, gz, 1) - 0.5) * 1.7, z = gz + (hash01(gx, gz, 2) - 0.5) * 1.7;
      const dHole = Math.hypot(x - P.HOLE.cx, z - P.HOLE.cz);
      const inTall = x > T.minX && x < T.maxX && z > T.minZ && z < T.maxZ;
      if (dHole < P.HOLE.mudR - 0.5 || P.trailDistance(x, z) < 1.9 || near(x, z, { x: P.KOPJE.baseX, z: P.KOPJE.baseZ }, 8) || hash01(gx, gz, 3) > (inTall ? 0.95 : 0.7)) continue;
      const h = (inTall ? 0.9 : 0.4) + hash01(gx, gz, 4) * (inTall ? 0.5 : 0.35);
      K.tuft(kit, M, x, z, h, hash01(gx, gz, 5) > 0.5 ? P.LOOK.tuft : P.LOOK.tuftDry, hash01(gx, gz, 6) * 2 - 1);
    }
  }
}

export function build(/** @type {import('three').Scene} */ scene, /** @type {{ quality?: string, reducedMotion?: boolean }} */ water = {}) {
  const opts = /** @type {{ quality?: unknown, water?: { quality?: unknown } }} */ (water); // (a walk passes { water: { quality } }; the picture pages pass { quality })
  return withLocalUuids('savanna-build', () => {
    const tier = kopjeRung(opts.water?.quality ?? opts.quality); // 'high' | 'low' | 'lite', the same rule as the kopje's
    b.applySky(scene, SKY.top, SKY.horizon);
    const M = K.savannaMaterials();
    const lawn = b.ground(120, P.LOOK.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, P.savannaGroundTint);
    scene.add(lawn);
    scene.add(b.horizonBand(HORIZON));

    // The mud ring: pale dry earth, then a wet dark rim, under the water's own disc.
    scene.add(K.mudRing(M, P.HOLE.cx, P.HOLE.cz, P.HOLE.r - 1, P.HOLE.mudR));
    const hole = createWater(HOLE_WATER, { y: 0.03, color: WATER_COLOR, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, foamStrength: 0.2 });
    scene.add(hole.mesh);

    addTrails(scene, P.TRAIL_PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: 0xe4c99c }, 'savanna', { edge: P.SAVANNA_BOUNDS.maxX, extend: 14 });

    const kit = K.createKit('savanna');
    drawAcacias(kit, M, water.quality ?? 'high', (a) => K.acacia(kit, M, a.x, a.z, a.s)); // big plants: whole trees (LITE keeps the old ones)
    // the kopje (savannakopje.js: sheeted granite tors up to the lookout, the boulder, the two big stones, Zuri's den and its frame); the loose flat stones stay plain
    addKopje(kit, M, kopjeRung(opts.water?.quality ?? opts.quality));
    P.STONES.forEach((s, i) => { if (i > 1) K.boulder(kit, M, s.x, s.z, s.r, s.h, 33 + i, s.dark ? P.LOOK.rockDark : P.LOOK.rock); });
    // the gazelle ribbon line: two painted poles and the ribbon between them
    const R = P.RIBBON_LINE;
    K.pole(kit, M, R.x1, R.z1, 2.2);
    K.pole(kit, M, R.x2, R.z2, 2.2);
    K.ribbon(kit, M, R.x1, R.x2, R.z1, 1.7);
    const FV = tier === 'lite' ? undefined : ST.b?.first; // first-view pass (savannafirst.js): rebuilt logs; LITE keeps main's tufts and logs
    addTufts(kit, M);
    addDecor(kit, M, FV?.skipDecor);
    FV?.drawFirstView(kit, M, tier);
    for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); } // (the budget test leaves non-casting meshes out of its caster count)
    ST.b?.draw?.(scene, kopjeRung(opts.water?.quality ?? opts.quality), !!water.reducedMotion); // (the stage: sway on the meshes above, the soft ground shade (savannalight.js) and the nature corners)

    const area = {
      name: P.SAVANNA_NAME,
      bounds: { ...P.SAVANNA_BOUNDS },
      spawn: { ...P.SAVANNA_SPAWN },
      colliders: [...P.savannaColliders(), ...decorColliders(), ...(ST.b?.cornerColliders?.(tier) ?? [])],
      waters: [HOLE_WATER],
      waterFx: [hole],
      perches: P.savannaPerches(),
      pois: P.SAVANNA_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo']), // only the errands that can be finished here (goals.js): no scenics, yarn spot, finds, boxes or villagers yet
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...SAVANNA_LIGHT },
      evening: true, // the walk's one switch for "no weather": the low warm sun is the place's own light
      strayCap: 0,
      // the herds (stage b: three species in three levels of detail, the drinkers, the butterflies); a walk with no stage loaded (a test of the landing) is quiet
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, nature: ctx?.nature }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (stage b): its finds, animals, perches, friendly cats and small things
  });
}
