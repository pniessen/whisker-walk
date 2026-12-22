// Lake and Fen at Dusk, FIRST VIEW (a beauty pass): what the cat sees at arrival, on the camp trail looking north over the camp lawn to the lake. The lawn either side of the trail was bare mown grass
// with nothing near the cat, so the eye had nothing to pass on the way to the water. Here: big tussocks of the shared nature kit's grass (makeGrassClump: every blade fans from one root) stand in the
// lawn within a few strides of the trail, in two draws (fresh green ones and ones gone straw-gold at the tips, as sedge tussocks do beside a lake at the end of summer), and the cat parts them as she passes.
// Nature: tussock grass (sedge, rush, tufted hair-grass) grows in clumps on damp lakeshore meadow, never in a straight row; it is left standing where the mower does not go: the trail's edge and the
// foot of the camp's posts. The spots are seeded (hash01), clear of the trails, the jetty, the water, every collider and the camp's own things, so nothing here is solid and nothing hides the path.
// No clock of its own, no random number; LITE draws none, LOW about half (the kit's own rule), reduced motion holds one still frame. Lazy: loaded with stage b (lakefenstageb.js), never at start-up.
import { makeGrassClump } from './natureplant.js';
import * as P from './lakefenplan.js';
import { hash01 } from './hashmath.js';

export const FIRSTVIEW_TRI_CAP = 1500;
export const FIRSTVIEW_SEED = Object.freeze({ green: 21, gold: 22 });
const GREEN = 0x6a9c4a, GOLD = 0x8aa04a, COUNT = 8;
/** The patch of lawn this pass dresses: the arrival, the trail's first stretch and the camp lawn's near half. */
export const FIRSTVIEW_ZONE = Object.freeze({ minX: -8, maxX: 14, minZ: 21.5, maxZ: 35.5 });

/** Seeded tussock spots, each with its scale and set. The same every time. @returns {{ x: number, z: number, scale: number, set: 'green' | 'gold' }[]} */
export function tussockSpots() {
  const Z = FIRSTVIEW_ZONE, walls = P.lakefenColliders();
  /** @type {{ x: number, z: number, h: number }[]} */ const cand = [];
  for (let gx = Z.minX; gx < Z.maxX; gx += 2) {
    for (let gz = Z.minZ; gz < Z.maxZ; gz += 2) {
      const x = Math.round((gx + 0.2 + hash01(gx, gz, 61) * 1.6) * 100) / 100, z = Math.round((gz + 0.2 + hash01(gx, gz, 62) * 1.6) * 100) / 100;
      const gap = P.pathGap(x, z);
      if (gap < 1.2 || gap > 5.5) continue; // beside the trail, near enough to be seen from it, never on it
      if (x < Z.minX || x > Z.maxX || z < Z.minZ || z > Z.maxZ) continue;
      if (walls.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.6)) continue;
      if (Math.hypot(x - P.FIRE.x, z - P.FIRE.z) < 4 || P.TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < 4)) continue;
      if (P.LAKEFEN_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 2.5)) continue;
      cand.push({ x, z, h: hash01(x, z, 63) });
    }
  }
  const picked = /** @type {typeof cand} */ ([]);
  for (const c of cand.sort((a, b) => a.h - b.h || a.x - b.x)) { // never two close together: a clump is a clump
    if (picked.length < COUNT && picked.every((p) => Math.hypot(p.x - c.x, p.z - c.z) > 3.2)) picked.push(c);
  }
  return picked.map((c, i) => ({ x: c.x, z: c.z, scale: Math.round((3.1 + hash01(c.x, c.z, 64) * 0.8) * 100) / 100, set: /** @type {'green' | 'gold'} */ (i % 2 ? 'gold' : 'green') }));
}

/** The two kit meshes (green and gold tussocks) in the scene; `update(t, cat)` and `dispose()` for the life. */
export function drawFirstView(/** @type {import('three').Scene} */ scene, { quality = /** @type {Parameters<typeof P.kitTier>[0]} */ ('high'), reducedMotion = false } = {}) {
  const tier = P.kitTier(quality), spots = tussockSpots();
  const make = (/** @type {'green' | 'gold'} */ set) => makeGrassClump({
    placements: spots.filter((s) => s.set === set).map((s) => ({ x: s.x, z: s.z, scale: s.scale })),
    blade: set === 'gold' ? GOLD : GREEN, dry: set === 'gold' ? 0.9 : 0.12, tier, seed: FIRSTVIEW_SEED[set], reducedMotion,
  });
  const parts = [make('green'), make('gold')];
  for (const p of parts) { p.object.name = 'lakefen:firstview'; scene.add(p.object); }
  return {
    parts,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
