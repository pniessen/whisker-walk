// The landscape map's scenery (?landscape=1): what grows and stands between the places, by region, so each region reads from far
// away: firs and snow firs in the north, deep forest in the west, cactus, rocks and red buttes in the drylands, palms and broad
// trees in the jungle, haystacks and orchards in farm country, a few trees round home and palms and rocks on the coast. Cheap
// on purpose (a handful of triangles each, no shadow patch): the land is five times today's under the same ceiling. Seeded, so
// it is the same picture every time; never on a way, the water or a plaza, never in front of a place (the camera looks from the south).
import { hash, noise } from '../terrain.js';
import { lineDist } from '../geography.js';
import { shade } from '../soup.js';
import { W, H, SEA_Y, groundH, slopeAt, regionWeights, riverDist, lakeIn } from './land.js';

/** @typedef {import('../soup.js').Soup} Soup */
/** @typedef {{ kind: string, x: number, z: number, s: number, v: number }} Thing */

const GRID = 4.4;
// per region (REGION_IDS order: home, farm, snow, mountains, drylands, jungle, coast, sky): [kind, chance] in turn
/** @type {[string, number][][]} */
const GROWS = [
  [['tree', 0.1], ['fir', 0.04]],
  [['orchard', 0.06], ['hay', 0.05]],
  [['snowfir', 0.24], ['ice', 0.06]],
  [['fir', 0.46], ['tree', 0.1], ['rock', 0.04]],
  [['cactus', 0.08], ['rock', 0.08], ['scrub', 0.07]],
  [['palm', 0.34], ['broad', 0.32]],
  [['palm', 0.06], ['rock', 0.04]],
  [],
];
const FOREST = [0.25, 0, 0.18, 0.4, 0, 0.35, 0, 0]; // how much more grows where the forest noise is high

/**
 * Where everything stands. `stops` and `sites` keep their plazas clear, `links` their ways.
 * @param {{ x: number, z: number }[]} spots @param {{ pts: number[][] }[]} links @returns {Thing[]}
 */
export function landscapeScenery(spots, links) {
  const ways = links.map((l) => { const xs = l.pts.map((p) => p[0]), zs = l.pts.map((p) => p[1]); return { pts: l.pts, box: [Math.min(...xs) - 6, Math.max(...xs) + 6, Math.min(...zs) - 6, Math.max(...zs) + 6] }; });
  /** @type {Thing[]} */ const out = [];
  for (let j = 0; j < H / GRID; j++) for (let i = 0; i < W / GRID; i++) {
    const x = (i + 0.15 + hash(i, j, 71) * 0.7) * GRID, z = (j + 0.15 + hash(i, j, 72) * 0.7) * GRID, h = groundH(x, z);
    if (h < SEA_Y + 0.7) continue;
    const w = regionWeights(x, z);
    let roll = hash(i, j, 73), r = 0; // (a region picked by its weight here: the edges mix)
    for (let k = 0, acc = 0; k < w.length; k++) { acc += w[k]; if (roll <= acc) { r = k; break; } }
    roll = hash(i, j, 74) / (1 + FOREST[r] * 2 * Math.max(0, noise(x / 16, z / 16, 11) - 0.45));
    let kind = '';
    for (const [k, p] of GROWS[r]) { if (roll < p) { kind = k; break; } roll -= p; }
    if (!kind || slopeAt(x, z).slope > (kind === 'rock' || kind === 'ice' ? 1.4 : 0.85)) continue;
    if (riverDist(x, z) < 2.2 || lakeIn(x, z) > -0.5) continue;
    if (spots.some((s) => { const dx = x - s.x, dz = z - s.z; return Math.hypot(dx, dz) < 8.5 || (dz > 0 && dz < 12 && Math.abs(dx) < 7.5); })) continue;
    if (ways.some((q) => x > q.box[0] && x < q.box[1] && z > q.box[2] && z < q.box[3] && lineDist(q.pts, x, z) < 3)) continue;
    out.push({ kind, x, z, s: 0.8 + hash(i, j, 75) * 0.5, v: hash(i, j, 76) });
  }
  return out;
}

/** @type {(hex: number) => number[]} */
const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const FIRS = [0x2f6b4c, 0x3a7a55, 0x285e44].map(rgb), LEAVES = [0x4e9a46, 0x5eae52, 0x3f8a3e].map(rgb), JUNGLE = [0x2d8a42, 0x23753a, 0x3f9a48].map(rgb);
const TRUNK = rgb(0x7a5230), SNOW = rgb(0xf4f8fb), STONE = rgb(0x9a98a0), SAND_STONE = rgb(0xc98a5a), CACTUS = rgb(0x5f9a4a), HAY = rgb(0xe3c25a), APPLE = rgb(0xd9483b);

/** Pours the scenery into the soup. @param {Soup} soup @param {Thing[]} things */
export function drawLandscapeScenery(soup, things) {
  for (const t of things) {
    const { x, z, s, v } = t, y = groundH(x, z) - 0.1;
    switch (t.kind) {
      case 'fir': case 'snowfir': {
        const c = FIRS[Math.floor(v * 3)];
        soup.cone(x, y, z, 1.2 * s, 2.2 * s, c, 5);
        if (t.kind === 'snowfir' || v > 0.5) soup.cone(x, y + 1.4 * s, z, 0.85 * s, 1.9 * s, t.kind === 'snowfir' ? SNOW : shade(c, 1.12), 5); // (half the firs have a second tier)
        break;
      }
      case 'tree': case 'broad': case 'orchard': {
        const c = (t.kind === 'broad' ? JUNGLE : LEAVES)[Math.floor(v * 3)], r = (t.kind === 'broad' ? 1.5 : 1.05) * s, top = y + 1.1 * s;
        soup.cone(x, y, z, 0.22 * s, 1.3 * s, TRUNK, 3);
        soup.cone(x, top, z, r, r * 1.5, c, 5);
        if (t.kind === 'orchard') soup.cone(x + 0.4 * s, top + 0.6 * s, z - r * 0.7, 0.22, 0.3, APPLE, 3);
        break;
      }
      case 'palm': {
        const lean = (v - 0.5) * 0.8, tx = x + lean, ty = y + 2.6 * s, c = JUNGLE[Math.floor(v * 3)];
        soup.tri([x - 0.18, y, z], [x + 0.18, y, z], [tx, ty, z], TRUNK); soup.tri([x, y, z - 0.18], [x, y, z + 0.18], [tx, ty, z], TRUNK);
        for (let k = 0; k < 4; k++) { const a = k * 1.57 + v * 3, ex = tx + Math.sin(a) * 1.5 * s, ez = z + Math.cos(a) * 1.5 * s, o = [tx, ty + 0.15, z], p = [ex + Math.cos(a) * 0.4, ty - 0.5, ez - Math.sin(a) * 0.4], q = [ex - Math.cos(a) * 0.4, ty - 0.5, ez + Math.sin(a) * 0.4]; soup.tri(o, q, p, c); soup.tri(o, p, q, c); } // (a frond both ways round: one side only showed from below, and from above the palm was a bare spike)
        break;
      }
      case 'cactus': soup.cone(x, y, z, 0.32 * s, 2 * s, CACTUS, 4); soup.cone(x + 0.45 * s, y + 0.7 * s, z, 0.18 * s, 0.9 * s, CACTUS, 3); break;
      case 'scrub': soup.cone(x, y, z, 0.7 * s, 0.6 * s, rgb(0x9aa060), 4); break;
      case 'rock': case 'ice': soup.cone(x, y, z, 0.9 * s, 0.9 * s, t.kind === 'ice' ? rgb(0xdbe8f2) : (v > 0.5 ? SAND_STONE : STONE), 4); break;
      case 'hay': soup.cone(x, y, z, 0.8 * s, 1.1 * s, HAY, 5); break;
      default: break;
    }
  }
}
