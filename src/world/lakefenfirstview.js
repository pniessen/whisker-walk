// Lake and Fen at Dusk, FIRST VIEW (a beauty pass): what the cat sees at arrival, on the camp trail looking north over the camp lawn to the lake. The lawn either side of the trail was bare mown grass
// with nothing near the cat, so the eye had nothing to pass on the way to the water. Here: tussocks of the shared nature kit's grass (makeGrassClump: every blade fans from one root) stand in the
// lawn within a few strides of the trail, at the kit's own size (never blown up), in groups of two and three (one group inside the arrival view), in two draws (fresh green ones and ones gone straw-gold
// at the tips, as sedge tussocks do beside a lake at the end of summer), and the cat parts them as she passes.
// Nature: tussock grass (sedge, rush, tufted hair-grass) grows in clumps on damp lakeshore meadow, never in a straight row; it is left standing where the mower does not go: the trail's edge and the
// foot of the camp's posts. The spots are seeded (hash01), clear of the trails, the jetty, the water, every collider and the camp's own things, so nothing here is solid and nothing hides the path.
// No clock of its own, no random number; LITE draws none, LOW about half (the kit's own rule), reduced motion holds one still frame. Lazy: loaded with stage b (lakefenstageb.js), never at start-up.
import { makeGrassClump } from './natureplantflora.js';
import * as P from './lakefenplan.js';
import { hash01 } from './hashmath.js';

export const FIRSTVIEW_TRI_CAP = 1500;
export const FIRSTVIEW_SEED = Object.freeze({ green: 21, gold: 22 });
const GREEN = 0x6a9c4a, GOLD = 0x8aa04a;
/** The patch of lawn this pass dresses: the arrival, the trail's first stretch and the camp lawn's near half. */
export const FIRSTVIEW_ZONE = Object.freeze({ minX: -8, maxX: 14, minZ: 21.5, maxZ: 35.5 });

/** Seeded tussock spots in groups of three, three and two, each with its scale (1.0 to 1.5, the kit's own size) and set. The same every time. @returns {{ x: number, z: number, scale: number, set: 'green' | 'gold' }[]} */
export function tussockSpots() {
  const Z = FIRSTVIEW_ZONE, walls = P.lakefenColliders();
  const ok = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ near, /** @type {number} */ far) => {
    const gap = P.pathGap(x, z);
    if (gap < near || gap > far) return false; // beside the trail, never on it
    if (x < Z.minX || x > Z.maxX || z < Z.minZ || z > Z.maxZ) return false;
    if (walls.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.6)) return false;
    if (Math.hypot(x - P.FIRE.x, z - P.FIRE.z) < 4 || P.TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < 4)) return false;
    return !P.LAKEFEN_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 2.5);
  };
  /** @type {{ x: number, z: number, h: number }[]} */ const cand = [];
  for (let gx = Z.minX; gx < Z.maxX; gx += 1) {
    for (let gz = Z.minZ; gz < Z.maxZ; gz += 1) {
      const x = Math.round((gx + 0.1 + hash01(gx, gz, 61) * 0.8) * 100) / 100, z = Math.round((gz + 0.1 + hash01(gx, gz, 62) * 0.8) * 100) / 100;
      if (ok(x, z, 0.5, 4)) cand.push({ x, z, h: hash01(x, z, 63) });
    }
  }
  cand.sort((a, b) => a.h - b.h || a.x - b.x);
  // Anchors: one group on each side of the trail just past the first lamps (the arrival lamp stands at z 29; "past" is north of it, nearer the lake), the third spread further along.
  const near = (/** @type {(c: { x: number }) => boolean} */ side) => cand.filter((c) => side(c) && c.z >= 23 && c.z <= 27.5).sort((a, b) => P.pathGap(a.x, a.z) - P.pathGap(b.x, b.z) || a.h - b.h).slice(0, 1);
  const anchors = [...near((c) => c.x < 4), ...near((c) => c.x > 4)];
  for (const c of cand) if (anchors.length < 3 && anchors.every((p) => Math.hypot(p.x - c.x, p.z - c.z) > 6)) anchors.push(c);
  const sizes = [3, 3, 2];
  /** @type {{ x: number, z: number }[]} */ const pts = [];
  anchors.forEach((a, gi) => {
    pts.push({ x: a.x, z: a.z });
    for (let k = 1, tries = 0; k < sizes[gi] && tries < 16; tries++) {
      const ang = (hash01(a.x, a.z, 70 + tries) + k * 0.37) * Math.PI * 2, d = 0.8 + hash01(a.x, a.z, 90 + tries) * 0.5;
      const x = Math.round((a.x + Math.cos(ang) * d) * 100) / 100, z = Math.round((a.z + Math.sin(ang) * d) * 100) / 100;
      if (ok(x, z, 0.5, 5.5) && pts.every((p) => Math.hypot(p.x - x, p.z - z) > 0.7)) { pts.push({ x, z }); k++; }
    }
  });
  return pts.map((c, i) => ({ x: c.x, z: c.z, scale: Math.round((1 + hash01(c.x, c.z, 64) * 0.5) * 100) / 100, set: /** @type {'green' | 'gold'} */ (i % 2 ? 'gold' : 'green') }));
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
