// Lake and Fen at Dusk, undergrowth (a beauty pass): the plain lawn banks beside the arrival trail become two drifts of the nature kit's meadow (broad arching grass with white, harebell-blue and
// buttercup-yellow flowers through it, thick in the middle and thinning to the lawn), and buttercups stand in small clumps of three where the ground is damp: in the two arrival drifts and by the lake's
// rim and the fen's pools. Nature: a boreal lake shore is a damp meadow, grass with white clover and ox-eye, blue harebell on the drier knolls and buttercups where the water is near.
// Nothing stands on a trail, the jetty, the boardwalk, in the water, or by a collider, the fire, the logs, the tents or the dark lantern. Two kit draws (a meadow, a flower set), no collider, no light.
// Seeded only (hash01 and mulberry32), no clock of its own: the kit's wind rides on the life's update. LOW draws about half (the kit's own rule), LITE none, reduced motion holds a still frame.
// Lazy: loaded with stage b (lakefenstageb.js), never at start-up.
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { mulberry32 } from '../rng.js';
import { waterClearance } from './water.js';
import * as P from './lakefenplan.js';

const waters = P.lakefenWaters();
const colliders = P.lakefenColliders();
export const MEADOW_SEED = 11, FLOWER_SEED = 12;
export const MEADOW_COUNT = 50;
export const MEADOW_COLOURS = [0xf4f1e6, 0x8f92dc, 0xf4f1e6, 0xf2c93c];
export const BUTTERCUP = [0xf2c93c];
const GRASS = 0x5f9448;
const AREA = Object.freeze({ minX: -3, maxX: 10, minZ: 24, maxZ: 35 });
/** The two arrival drifts: centre and half-axes (x, z) of a soft oval each, one on each bank of the camp trail. */
export const DRIFTS = Object.freeze([{ x: -0.4, z: 28.9, ax: 1.9, az: 4.4 }, { x: 7.9, z: 30.4, ax: 1.6, az: 3.7 }]);
const TRI = Object.freeze({ meadow: [38, 30], flower: [90, 82] });

/** True where a plant of radius r may stand: in the zone, off every trail, out of the water and clear of every solid and the camp's things. */
export function clear(/** @type {number} */ x, /** @type {number} */ z, r = 0.3) {
  if (Math.abs(x) > 36 || Math.abs(z) > 37.6) return false;
  if (P.pathGap(x, z) < 0.8 + r) return false;
  if (waterClearance(waters, x, z) < 0.3 + r) return false;
  if (Math.hypot(x - P.FIRE.x, z - P.FIRE.z) < P.FIRE.r + 3 + r) return false;
  if (P.LOGS.some((l) => Math.hypot(x - l.x, z - l.z) < 1.8 + r)) return false;
  if (P.TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < 3 + r)) return false;
  if (Math.hypot(x - P.DARK_LANTERN.x, z - P.DARK_LANTERN.z) < 2 + r) return false;
  return !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3);
}

/** Inside one of the two arrival drifts (a slightly wobbling oval) and clear. */
export function inDrift(/** @type {number} */ x, /** @type {number} */ z) {
  return DRIFTS.some((d, i) => {
    const u = (x - d.x) / d.ax, v = (z - d.z) / d.az, wob = 1 + 0.16 * Math.sin(z * 1.3 + i * 2 + x * 0.7);
    return u * u + v * v < wob * wob && clear(x, z, 0.3);
  });
}

/** The meadow's options (the kit's own scatter does the placing). */
export function meadowOptions() {
  return { area: { ...AREA }, ok: inDrift, count: MEADOW_COUNT, edge: 1.2, flowers: 0.6, colours: MEADOW_COLOURS, grass: GRASS, back: /** @type {[number, number]} */ ([0, 1]), height: 1, seed: MEADOW_SEED };
}

/** The tufts' places, as the kit puts them. */
export const meadowSpots = () => meadowPlacements(meadowOptions());

/** The buttercup clumps (three plants a clump), found by a seeded search where the ground is damp: by the lake's east rim and by the fen's pools. */
export function buttercupSpots() {
  const rnd = mulberry32(0x6b17);
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ const out = [];
  const clump = (/** @type {number} */ cx, /** @type {number} */ cz) => {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + rnd(), d = k ? 0.22 + rnd() * 0.2 : 0, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: Math.round((0.95 + rnd() * 0.2) * 100) / 100, yaw: Math.round(rnd() * 628) / 100 });
    }
  };
  const regions = [[22, 26.6, -12, 8], [-9, 7, -31, -21.5]];
  for (const [x0, x1, z0, z1] of regions) {
    for (let i = 0; i < 300; i++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), g = waterClearance(waters, x, z);
      if (g > 0.6 && g < 3 && clear(x, z, 0.5) && P.pathGap(x, z) > 1.3) { clump(x, z); break; }
    }
  }
  return out;
}

/** Triangles the plan draws on HIGH or LOW (the kit's own counts per plant; LOW keeps about half of the plants). */
export function planTriangles(/** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return 0;
  const i = tier === 'low' ? 1 : 0, sp = meadowSpots().length, bc = buttercupSpots().length;
  return Math.ceil(sp * (tier === 'low' ? 0.5 : 1)) * TRI.meadow[i] + Math.ceil(bc * (tier === 'low' ? 0.5 : 1)) * TRI.flower[i];
}

/** The two kit meshes in the scene; `update(t, cat)` and `dispose()` for the life. LITE draws none. */
export function drawUndergrowth(/** @type {import('three').Scene} */ scene, { quality = /** @type {Parameters<typeof P.kitTier>[0]} */ ('high'), reducedMotion = false } = {}) {
  const tier = P.kitTier(quality);
  const parts = tier === 'lite' ? [] : [
    makeMeadow({ ...meadowOptions(), tier, reducedMotion }),
    makeFlowers({ head: 'open', petals: 5, eye: 0xc88a12, placements: buttercupSpots(), colours: BUTTERCUP, seed: FLOWER_SEED, tier, reducedMotion }),
  ];
  for (const p of parts) { p.object.name = 'lakefen:undergrowth'; scene.add(p.object); }
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
