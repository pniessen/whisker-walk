// THE GREAT WALL: UNDERGROWTH (a beauty pass). The shoulder's lawn was bare and smooth. Now three drifts of wild ground cover fill the banks beside the arrival and the main path, built from the shared nature kit
// (makeMeadow and makeFlowers, docs/nature-kit/plants.md): a bank north of the path (between the Gate and the first tower, and again between the first two towers), and a strip under the pines on the south side,
// each thicker toward the wall's foot and round the stones and thinner toward the path, so nothing grows on the worn path itself. True to the place: a dry hill pasture on a limestone ridge in northern China,
// where tussock grass carries a scatter of bellflower-violet, white and yellow composites, and wild pinks (Dianthus, a true plant of those slopes) stand in small clumps. No garden tulips, no fern or shrub (the
// kit's own are being redrawn), no creeper, nothing fallen about as loose shapes. Two draws (the meadow, the pinks), about 2,400 triangles at the high tier, no light, no collider, no shadow, nothing see-through.
// Seeded placement only (the kit's seeded stream and hash01), wind from the walk's own seconds; reduced motion holds the kit's one still frame; LOW draws about half, LITE (bare, rung 7 or more) none.
// Keeps clear of every collider, stair, tower platform, the court, the spawn, the magpies' and the hares' spots and the worn path. Part of the lazy life stage (greatwallstagelife.js).
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';
import * as L from './greatwalllifeplan.js';
import { stoneLevel } from './greatwallstone.js';
import { MAGPIE_SPOTS } from './greatwallwings.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The three drifts: ellipses on the shoulder (centre, half-widths), each a bank beside the path, none touching its worn strip (z 13.9 to 19.1). */
export const DRIFTS = Object.freeze([
  Object.freeze({ x: -39.5, z: 11.2, rx: 8, rz: 2.3 }), // the arrival's bank: north of the path beside the Gate, thick toward the wall
  Object.freeze({ x: -10, z: 11.0, rx: 6.5, rz: 2.4 }), // the bank between the first two towers
  Object.freeze({ x: -30, z: 21.3, rx: 10, rz: 1.3 }), // under the pines, south of the path
]);
const SEED = 41, COUNT = 56;
/** Wildflower colours: bellflower-violet, a white composite, a yellow one, a rose-pink. */
const FLOWER_COLOURS = Object.freeze([0x8f86d0, 0xf0eadf, 0xe8c040, 0xd9789e]);
const PINK = 0xdc6f9a, GRASS = 0x7a9a50;
const PATH_CLEAR = Object.freeze({ north: 13.2, south: 19.9 }); // beyond these z the ground is bank, between them the walk
const COLS = P.greatwallColliders();
const KEEP_OFF = [...L.HARE_SPOTS.flat().map((h) => ({ x: h.x, z: h.z, r: 1.6 })), ...MAGPIE_SPOTS.map((m) => ({ x: m.x, z: m.z, r: 1.4 }))];

/** Is (x, z) ground the undergrowth may take: inside a drift, off the path, and clear of colliders, stairs, tower platforms, the court and the animals' spots. */
export function free(/** @type {number} */ x, /** @type {number} */ z) {
  if (!DRIFTS.some((d) => ((x - d.x) / d.rx) ** 2 + ((z - d.z) / d.rz) ** 2 <= 1)) return false;
  if (z > PATH_CLEAR.north && z < PATH_CLEAR.south) return false;
  if (COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1)) return false;
  if (KEEP_OFF.some((k) => Math.hypot(x - k.x, z - k.z) < k.r)) return false;
  if (P.TOWER_XS.some((cx) => Math.abs(x - cx) < 4.6 && z < P.TOWER.platZ1 + 1.2)) return false; // each tower's stair and platform
  if (Math.abs(x - P.GATE.x) < 4.6 && z < P.GATE.zFoot + 1.5) return false; // the Gate's stair and its wings
  return !(x > P.COURT.minX - 1 && x < P.COURT.maxX + 1 && z > P.COURT.minZ - 1 && z < P.COURT.maxZ + 1);
}

const area = () => ({ minX: -46, maxX: -3, minZ: 8.5, maxZ: 23.2 });
/** Where the meadow's tufts stand (the kit's own seeded spots). */
export const meadowSpots = () => meadowPlacements({ area: area(), ok: free, count: COUNT, back: [0, -1], edge: 1.3, flowers: 0.6, colours: [...FLOWER_COLOURS], seed: SEED, y: P.terrainY });

/** Where the wild pinks stand: one small clump of four on the arrival bank, on free ground. */
export function pinkSpots() {
  const centres = [[-36.5, 11.9]];
  /** @type {{ x: number, z: number, scale: number }[]} */ const out = [];
  centres.forEach(([cx, cz]) => {
    for (let k = 0; k < 4; k++) {
      const a = hash01(cx, cz, 5 + k) * 6.283, r = 0.25 + hash01(cx, cz, 9 + k) * 0.55, x = Math.round((cx + Math.cos(a) * r) * 100) / 100, z = Math.round((cz + Math.sin(a) * r) * 100) / 100;
      if (free(x, z)) out.push({ x, z, scale: Math.round((0.95 + hash01(x, z, 3) * 0.3) * 100) / 100 });
    }
  });
  return out;
}

/**
 * Lays the undergrowth; returns `{ update(t, cat), dispose(), info }`, or null on LITE. @param {import('three').Scene} scene @param {Tier} tier @param {boolean} [reducedMotion]
 */
export function addUndergrowth(scene, tier, reducedMotion = false) {
  const level = stoneLevel(tier);
  if (level === 'lite') return null;
  const meadow = makeMeadow({ area: area(), ok: free, count: COUNT, back: [0, -1], edge: 1.3, flowers: 0.6, colours: [...FLOWER_COLOURS], grass: GRASS, seed: SEED, y: P.terrainY, tier: level, reducedMotion });
  const pinks = makeFlowers({ head: 'open', petals: 5, placements: pinkSpots().map((s) => ({ ...s, y: P.terrainY(s.x, s.z) })), colours: [PINK], seed: SEED + 1, tier: level, reducedMotion });
  meadow.object.name = 'greatwall:undergrowth:meadow';
  pinks.object.name = 'greatwall:undergrowth:pinks';
  scene.add(meadow.object, pinks.object);
  const parts = [meadow, pinks];
  return {
    meadow, pinks,
    info: Object.freeze({ triangles: parts.reduce((s, p) => s + p.stats.count * p.stats.trianglesEach, 0), drawCalls: parts.reduce((s, p) => s + p.stats.draws, 0) }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of parts) p.update(t, cat ?? undefined); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
