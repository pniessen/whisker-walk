// =============================================================================
// PIRATE COVE (slice 1: the place). A sheltered, sandy cove, 80 x 64 m: the beach she arrives on, the shallow sea to the north (a soft wall), a wrecked ship tilted bow-up with a plank deck
// and a hatch, two sea stacks joined by a rope bridge, three tide pools, the old sailor's bench and the dinghy dock, walled by cliffs west and south-east. The landing (this file) holds the
// sky, the sand and the beach path; the ship, stacks, bridge, rocks, sea and props are the lazy stage (piratecovestageb.js, drawn by piratecovedraw.js).
// Behind ?piratecove=1 only: no catalog row, no map place, no gate, no save key. Walkable and nothing alive: no life, no story, no jobs (later slices). Draws no random number and
// reads no clock; builds in withLocalUuids. Every number is piratecoveplan.js's.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3 } from './dressing.js';
import * as P from './piratecoveplan.js';
import { ST } from './piratecovestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { PIRATECOVE_NAME, PIRATECOVE_BOUNDS, PIRATECOVE_SPAWN } from './piratecoveplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const _g = [1, 1, 1];

/** The sand's tint at (x, z): a soft mottle, wet and darker by the waterline, and a damp ring round each tide pool. */
export function piratecoveGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.9 + 0.07 * Math.sin(x * 0.27 + Math.sin(z * 0.21) * 2) * Math.cos(z * 0.23 - x * 0.1) + 0.04 * Math.sin(x * 0.8 + z * 0.65);
  let c = [m, m * 0.96, m * 0.88]; // warm golden sand, mottled, so it does not wash out to cream in the sun
  const d = z - P.WATERS[0].maxZ, wet = 1 - smoothstep(0, 12, d); // the strip of wet sand just south of the waterline: darker and cooler, glossy by the foam
  if (wet > 0) c = lerp3(c, [m * 0.56, m * 0.6, m * 0.64], wet * wet * 0.9 + wet * 0.1);
  const tide = Math.exp(-((d - 10) ** 2) / 1.2) * (0.6 + 0.4 * Math.sin(x * 0.9 + Math.sin(x * 0.31) * 3)); // the last high tide's line: a thin darker wrack band
  if (tide > 0.05) c = lerp3(c, [m * 0.78, m * 0.76, m * 0.7], tide * 0.55);
  for (const t of P.TIDE_POOLS) {
    const d = Math.hypot((x - t.x) / (t.w / 2 + 1.2), (z - t.z) / (t.d / 2 + 1.2));
    if (d < 1) c = lerp3(c, [m * 0.82, m * 0.83, m * 0.84], 0.7 * (1 - d));
  }
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('piratecove-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const sand = b.ground(120, P.LOOK.sand, { surface: 'sand' });
    sand.updateMatrix();
    tintGround(sand, piratecoveGroundTint);
    scene.add(sand);
    addTrails(scene, [{ w: P.PATHS[0].w, segs: P.PATHS[0].segs }], { surface: 'sand', color: 0xc9ad7f }, 'piratecove', { edge: P.PIRATECOVE_BOUNDS.maxZ }); // the beach spine; the ramp, deck, boardwalk and bridge are drawn as planks
    ST.b?.draw?.(scene);
    const area = {
      name: P.PIRATECOVE_NAME,
      bounds: { ...P.PIRATECOVE_BOUNDS },
      spawn: { ...P.PIRATECOVE_SPAWN },
      colliders: P.pirateCoveColliders(),
      ground: P.PIRATECOVE_GROUND, // the ship's ramp and tilted deck, the gull stack's boardwalk, the two tops and the bridge: raised, walkable (no ceiling)
      waters: [], // no swimming in slice 1: the shore chain (colliders) turns her back at the waterline; the sea is drawn
      waterFx: [],
      perches: [],
      pois: P.PIRATECOVE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.sand,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} }, // slice 2: the gulls, crabs, pool props, sound spots and tide (piratecovelife.js, lazy)
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/piratecove.js), added by the stage that draws it
  });
}
