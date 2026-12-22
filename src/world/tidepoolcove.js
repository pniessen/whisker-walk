// =============================================================================
// TIDEPOOL COVE (slice 1: the place). Behind ?tidepoolcove=1 only: no catalog row, no map place, no gate, no walk count. Walkable and nothing alive. Draws no random number; builds in
// withLocalUuids. The one clock read is the TIDE, taken once when the walk starts (src/tide.js: the real tide, drifting about 50 minutes a day) and held for the walk; a test hands
// a level in with `build(scene, { tide: { level } })`. The plan's numbers are tidepoolcoveplan.js, what the tide does to them is tidepoolcovetide.js; the drawn pieces come from the
// lazy stage (tidepoolcovestageb.js). The landing here holds the sky, the sand and shingle ground (tinted by band, wet by the sea's edge), the paths and the sea.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lin } from './dressing.js';
import { createWater, WATER_TUNING } from '../render/water.js';
import { tideLevelAt, cleanLevel } from '../tide.js';
import * as P from './tidepoolcoveplan.js';
import { coveAtTide, SEA_X } from './tidepoolcovetide.js';
import { ST } from './tidepoolcovestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { TIDEPOOLCOVE_NAME, TIDEPOOLCOVE_BOUNDS, TIDEPOOLCOVE_SPAWN } from './tidepoolcoveplan.js';

const SKY = Object.freeze({ top: 0x8fc3e6, horizon: 0xe2ebe6 });
const PATH_COLOR = 0xe2d2a6;
const ROCKY = lin(P.LOOK.rock).map((v, i) => v / lin(P.LOOK.sand)[i]); // what the sand's colour is multiplied by to read as rock (the headlands and the shingle top)
const WET = lin(P.LOOK.wet).map((v, i) => v / lin(P.LOOK.sand)[i]); // ...and as wet sand at the sea's edge
const _g = [1, 1, 1];

/** The ground's tint at (x, z): shingle (grey, speckled) on the top band, warm sand on the shelf, rock past the headlands' feet, a wet band along the sea's edge `shore`. */
export function tidepoolcoveGroundTint(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ shore) {
  const m = 0.94 + 0.06 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 2) * Math.cos(z * 0.8 - x * 0.5) + 0.04 * Math.sin(x * 2.3 + z * 1.9);
  const shingle = 1 - smoothstep(-12, -8, z); // the top band is stones, greyer than sand
  const rock = Math.max(smoothstep(19.5, 23.5, Math.abs(x)), 1 - smoothstep(-23, -19, z)); // the headlands' feet
  const wet = smoothstep(-7, -0.4, z - shore) * (0.55 + 0.45 * smoothstep(-2.5, -0.4, z - shore)) + (z > shore ? 0.35 : 0); // the sand darkens as it nears the water, darkest at its edge (and the seabed under it)
  const k = Math.min(1, Math.max(shingle * 1.0, rock));
  for (let i = 0; i < 3; i++) _g[i] = m * (1 + (ROCKY[i] - 1) * k) * (1 + (WET[i] - 1) * Math.min(1, wet));
  return _g;
}

/** Everything a walk starts with. `opts.water` is the walk's quality and reduced-motion pair; `opts.tide.level` fixes the tide (tests, pictures), else it is the real clock's, read once. */
export function build(/** @type {import('three').Scene} */ scene, { water = {}, tide } = /** @type {{ water?: { quality?: string | { name?: string } | null, reducedMotion?: boolean }, tide?: { level?: number } }} */ ({})) {
  return withLocalUuids('tidepoolcove-build', () => {
    const level = cleanLevel(tide?.level) ?? tideLevelAt(Date.now());
    const cove = coveAtTide(level);
    b.applySky(scene, SKY.top, SKY.horizon);
    const sand = b.ground(120, P.LOOK.sand, { surface: 'sand' });
    sand.updateMatrix();
    tintGround(sand, (x, z) => tidepoolcoveGroundTint(x, z, cove.shore));
    scene.add(sand);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: PATH_COLOR }, 'tidepoolcove');
    // the sea: drawn from its record, straight into the scene (the Lighthouse's way); it ends at the headlands, so only its north edge is a shore. It is wadeable everywhere (shallow 90),
    // so it is drawn as what it is: clear shallow water over sand (a long shelf, the sand's colour seen through it, a soft glare), deepening only far out past the Skerry
    const sea = createWater(cove.waters[0], { y: 0.05, color: P.LOOK.water, style: 'sea', glare: WATER_TUNING.GLARE_SEA * 0.3, shelf: 16, foam: 1.1, colors: { shallow: [178, 190, 160], deep: [92, 138, 146] }, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, shores: ['minZ'] });
    scene.add(sea.mesh);
    ST.b?.draw?.(scene, cove, { quality: water.quality });
    return {
      name: P.TIDEPOOLCOVE_NAME,
      bounds: { ...P.TIDEPOOLCOVE_BOUNDS },
      spawn: { ...P.TIDEPOOLCOVE_SPAWN },
      colliders: P.tidepoolcoveColliders(),
      waters: cove.waters, // the sea: the whole of it is wadeable, nobody swims
      waterFx: [sea],
      tide: { level: cove.level, shore: cove.shore, x: [SEA_X.minX, SEA_X.maxX] }, // held for the walk (the Mangrove reads the same shape)
      perches: [],
      pois: cove.pois,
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
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, cove, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
  });
}
