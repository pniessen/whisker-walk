// =============================================================================
// CENOTE PUEBLO, BEAUTY PASS "UNDERGROWTH" (2026-12-22): the lawn of the village was bare, mown-looking green from the lane to the walls. Now big drifts of two plants that truly grow together on lowland karst:
//   a rosette fern in the damp and the shade (ferns really crowd the lip of a sinkhole and the shaded foot of a wall, where the soil stays moist), and tall, sun-dried, golden-green bunch grass (the dry
//   lowland forest edge's own grass) beside it along the lane, where the sun bakes. Two species, mixed in each drift, thicker beside the water and the houses. No flower is drawn: the budget is two draw
//   calls, and the biggest bare area (the ground) wants leaf mass, not dots.
// HOW: the nature kit's makeFern and makeGrassClump (natureplantflora.js, docs/nature-kit/plants.md), one instanced draw each (two in all). The stage draws them with the village (addUndergrowth); the life's
// update moves them with the walk's clock (they sway in the wind and part for the cat). No collider, no light, no shadow. Only seeded numbers (a fixed plan plus hash01 jitter). LOW draws about half (the kit's
// own rule), LITE none. Reduced motion holds the kit's still frame. Lives in the lazy stage; nothing here is in the start-up chunk.
// =============================================================================
import { makeFern, makeGrassClump } from './natureplantflora.js';
import { createCenoteLife } from './cenotelife.js';
import { hash01 } from './hashmath.js';
import { hillY } from './cenoteplan.js';

export const UNDERGROWTH = Object.freeze({ maxTriangles: 2500, drawCalls: 2, fernScale: 2.8, grassScale: 4.4 });

/** Drift anchors [x, z, kind]: 'f' a fern, 'g' a tuft of dry grass. The water's lip first, then the lane's two edges and the houses' feet. All clear of the paths, the colliders and the apron. */
const SPOTS = /** @type {const} */ ([
  [-6.5, 32.8, 'f'], [6.5, 32.8, 'f'], // the damp lip of the water: a fern each side of the arrival
  [4.9, 24.4, 'f'], [5.6, 22.4, 'g'], [-4.7, 14.6, 'f'], [-5.2, 12.6, 'g'], [4.7, 2.4, 'f'], [5.5, 0.6, 'g'], [-4.7, -6.8, 'f'], [-5.4, -8.6, 'g'], // four mixed drifts, a fern with a grass tuft beside it
  [4.8, -12.6, 'f'], [-4.8, 4.4, 'f'], // two more ferns where the walls shade the ground
]);

/** The plan: every plant { x, y, z, scale } of a kind, jittered a little by a fixed hash so no two drifts are alike. @param {'f' | 'g'} kind */
export function undergrowthPlacements(kind) {
  return SPOTS.filter((s) => s[2] === kind).map(([x, z]) => {
    const px = Math.round((x + (hash01(x, z, 3) - 0.5) * 0.5) * 100) / 100, pz = Math.round((z + (hash01(z, x, 4) - 0.5) * 0.5) * 100) / 100;
    const base = kind === 'f' ? UNDERGROWTH.fernScale : UNDERGROWTH.grassScale;
    return { x: px, y: hillY(pz), z: pz, scale: Math.round(base * (0.85 + hash01(x, z, 5) * 0.3) * 100) / 100 };
  });
}

/** The two plants for a tier. @param {{ tier?: unknown, reducedMotion?: boolean }} ctx */
export function createUndergrowth(ctx) {
  const o = { tier: /** @type {import('./natureplantbase.js').PlantOptions['tier']} */ (ctx.tier), reducedMotion: !!ctx.reducedMotion };
  const ferns = makeFern({ ...o, placements: undergrowthPlacements('f'), frond: 0x3f7f38, seed: 11 });
  const grass = makeGrassClump({ ...o, placements: undergrowthPlacements('g'), blade: 0x8c9f48, dry: 0.85, seed: 12 });
  return { ferns, grass };
}

/** @type {ReturnType<typeof createUndergrowth> | null} */
let current = null;

/** Draws the undergrowth into the scene (the stage's draw calls this beside the weathering). `water` is the walk's quality words. @param {import('three').Scene} scene @param {{ quality?: string, reducedMotion?: boolean }} water */
export function addUndergrowth(scene, water) {
  const u = createUndergrowth({ tier: water.quality, reducedMotion: !!water.reducedMotion });
  for (const p of [u.ferns, u.grass]) { p.object.name = `cenote:undergrowth:${p.object.name}`; scene.add(p.object); }
  current = u;
  return u;
}

/** The village's life, with the undergrowth moved by its update and let go by its dispose. @param {Parameters<typeof createCenoteLife>[0]} ctx */
export function createCenoteLifeAndUndergrowth(ctx) {
  const life = createCenoteLife(ctx), mine = current;
  let done = false;
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (mine && !done) { mine.ferns.update(t, cat); mine.grass.update(t, cat); }
    },
    dispose() {
      if (mine && !done) { done = true; for (const p of [mine.ferns, mine.grass]) p.dispose(); } // the kit empties its own group; the (now empty) groups stay in the scene, as the weathering's meshes do, until the walk drops the scene
      if (current === mine) current = null;
      life.dispose();
    },
  };
}
