// =============================================================================
// TEMPLE GARDEN (in the game: Stillwater Garden), slice 1: the place. Behind ?templegarden=1 only: no catalog row, no map place, no gate, no walk count. A calm walled garden in a still
// afternoon: this landing holds the sky, the ground (gravel court, raked sand and moss painted into it), the paths, the koi pond with its stone crossing, the veranda's raised ground and the
// painted hills; the wall, the bamboo, the lanterns, the tea house, the moss garden, the sand and the trees are the lazy stage (templegardenstageb.js). Every number is templegardenplan.js's.
// Draws no random number and reads no clock; builds in withLocalUuids. Slice 2 adds the ambient life (templegardenlife.js, lazy); the story, jobs and map step are later slices.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { createWater, PARK_POND_LOOK } from '../render/water.js';
import { tread } from './water.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin, rectDist } from './dressing.js';
import * as P from './templegardenplan.js';
import { ST } from './templegardenstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { TEMPLEGARDEN_NAME, TEMPLEGARDEN_BOUNDS, TEMPLEGARDEN_SPAWN } from './templegardenplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const dim = (/** @type {number} */ hex, /** @type {number} */ k) => ((Math.round(((hex >> 16) & 255) * k) << 16) | (Math.round(((hex >> 8) & 255) * k) << 8) | Math.round((hex & 255) * k)); // a colour a little darker: the sun washes pale gravel and sand to white
const rel = (/** @type {number} */ hex) => lin(dim(hex, 0.84)).map((v, i) => v / lin(P.LOOK.ground)[i]); // what the ground colour is multiplied by to read as `hex` (a little darker)
const GRAVEL = rel(P.LOOK.gravel), SAND = rel(P.LOOK.sand), MOSS = rel(P.LOOK.moss);
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a soft mottle of lawn, the gravel court, the raked sand's pale rect and the moss garden's deeper green. */
export function templegardenGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.95 + 0.05 * Math.sin(x * 0.27 + Math.sin(z * 0.21) * 2) * Math.cos(z * 0.25 - x * 0.1);
  let c = [m, m, m];
  const court = 1 - smoothstep(3.5, 5.5, Math.hypot(x - P.ZONES[0].x, (z - P.ZONES[0].z) * 0.7)); // the gate court's gravel, wider east-west
  if (court > 0) c = lerp3(c, GRAVEL, court * 0.9);
  const sand = 1 - smoothstep(0, 0.6, rectDist(P.SAND, x, z));
  if (sand > 0) c = lerp3(c, SAND, sand);
  const moss = 1 - smoothstep(0, 1.8, rectDist(P.MOSS, x, z));
  if (moss > 0) c = lerp3(c, [MOSS[0] * m, MOSS[1] * m, MOSS[2] * m], moss * 0.85);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

/** A path group's colour: gravel under the court and the grove, pale stone on the lantern path, the plain path colour elsewhere. */
const PATH_COLOURS = [P.LOOK.gravel, P.LOOK.gravel, P.LOOK.gravel, P.LOOK.path, P.LOOK.stone, P.LOOK.stone, P.LOOK.path].map((c) => dim(c, 0.8));

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('templegarden-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(120, P.LOOK.ground, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, templegardenGroundTint);
    scene.add(lawn);
    scene.add(b.horizonBand({ kind: 'hills', inner: 56, outer: 116, height: 9, wavelength: 44, color: P.LOOK.hill, salt: 23, nearColor: P.LOOK.ground }));
    P.PATHS.forEach((g, i) => {
      if (i === 4) return; // the stone path is the crossing: the stage lays its stones, not a ribbon over the water
      addTrails(scene, [{ w: g.w, segs: g.segs.map((q) => [...q]) }], { surface: 'sand', color: PATH_COLOURS[i] }, 'templegarden' + i, { edge: 90, extend: 0 });
    });
    for (const d of P.WATERS[0].decks) tread(d, P.STONE_TOP);
    const pond = createWater(P.WATERS[0], { y: 0.02, ...PARK_POND_LOOK, color: P.LOOK.water, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, foamStrength: 0.2, waters: P.WATERS });
    scene.add(pond.mesh);
    ST.b?.draw?.(scene);
    return {
      name: P.TEMPLEGARDEN_NAME,
      bounds: { ...P.TEMPLEGARDEN_BOUNDS },
      spawn: { ...P.TEMPLEGARDEN_SPAWN },
      colliders: P.templegardenColliders(),
      waters: P.WATERS.map((w) => ({ ...w })),
      waterFx: [pond],
      ground: P.TEMPLEGARDEN_GROUND, // the veranda, one step up by a ramp along its front (raised, walkable)
      perches: [],
      pois: P.TEMPLEGARDEN_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.ground,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, audio: ctx?.audio, player: ctx?.player }) ?? { update() {}, dispose() {} },
    };
  });
}
