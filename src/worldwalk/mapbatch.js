// The 3-D map's islands for five map steps (Tidepool Cove, Mangrove Boardwalk, The Star Observatory, The Redwood Hollow, Long Shadow Flats):
// each exists only while its own switch is on, so with every switch off nothing here changes (the grid, the land and the pan outline are exactly as before).
// An island is a small raised blob (as every other map step's) plus a pan spur: a rectangle over the water out to it and along its causeway, which joins the
// pan outline by a zero-width slit from its nearest corner, so the spurs of other map steps (west, south and far north) are never edited.
import { LAYOUT } from '../worldmap.js';
import { tidepoolcoveOn } from '../tidepoolcoveflag.js';
import { mangroveboardwalkOn } from '../mangroveboardwalkflag.js';
import { starobservatoryOn } from '../starobservatoryflag.js';
import { redwoodfogOn } from '../redwoodfogflag.js';
import { redrockdesertOn } from '../redrockdesertflag.js';
import { hillpathOn } from '../hillpathflag.js';
import { tumblefordOn } from '../tumblefordflag.js';
import { steppeOn } from '../steppeflag.js';
import { scentmeadowOn } from '../scentmeadowflag.js';
import { scottishhighlandsOn } from '../scottishhighlandsflag.js';
import { himalayantrailOn } from '../himalayantrailflag.js';

const S = 0.1; // scene units per map unit (graph.js's SCALE)
/** @typedef {{ id: string, at: [number, number], spur: number[][] }} Isle */
/** @type {(id: string) => [number, number]} */
const where = (id) => { const p = /** @type {Record<string, number[]>} */ (LAYOUT)[id]; return [p[0] * S, p[1] * S]; };
/** @type {Isle[]} */
export const BATCH = [];
// The Star Observatory (?starobservatory=1): far out in the Sky, north of Bamboo Mist; its spur is the Cold North's kind, north of the coast's top edge (z 2), east of Geyser Basin's.
if (starobservatoryOn() && LAYOUT.starobservatory) BATCH.push({ id: 'starobservatory', at: where('starobservatory'), spur: [[164, 2], [164, -58], [184, -58], [184, 2]] });
// The Redwood Hollow (?redwoodfog=1): out in the Wilds' north-west sea; its spur is a rectangle north of The Long Hill's (which starts at z 6), and takes the strip down to z 9 when that is off (the Hollow's road starts at z 7).
if (redwoodfogOn() && LAYOUT.redwoodfog) BATCH.push({ id: 'redwoodfog', at: where('redwoodfog'), spur: [[12, hillpathOn() ? 6 : 9], [-48, hillpathOn() ? 6 : 9], [-48, -8], [12, -8]] });
// Long Shadow Flats (?redrockdesert=1): in the Sunlands' south-east, between Cenote Pueblo's and Chimney Valley's spurs (a corridor 11 wide down from the south shore, then a pocket round the island).
if (redrockdesertOn() && LAYOUT.redrockdesert) BATCH.push({ id: 'redrockdesert', at: where('redrockdesert'), spur: [[139, 93], [139, 172], [160, 172], [160, 150], [149, 150], [149, 93]] });
// Tidepool Cove (?tidepoolcove=1): the Sunlands' south-east corner, below Chimney Valley's spur (which ends at z 150).
if (tidepoolcoveOn() && LAYOUT.tidepoolcove) BATCH.push({ id: 'tidepoolcove', at: where('tidepoolcove'), spur: [[161, 150], [161, 176], [190, 176], [190, 150]] });
// Mangrove Boardwalk (?mangroveboardwalk=1): the Sunlands' south edge, below Kettle Quay's and Sunreed's spurs (which end at z 150).
if (mangroveboardwalkOn() && LAYOUT.mangroveboardwalk) BATCH.push({ id: 'mangroveboardwalk', at: where('mangroveboardwalk'), spur: [[60, 150], [60, 176], [101, 176], [101, 150]] });
// Tumbleford (?tumbleford=1): the Sunlands' south edge, south-west of Cenote Pueblo; its spur is a rectangle clear of its neighbours' (a hair apart, so the outline never crosses itself).
if (tumblefordOn() && LAYOUT.tumbleford) BATCH.push({ id: 'tumbleford', at: where('tumbleford'), spur: [[126, 152.01], [126, 170], [103, 170], [103, 152.01]] });
// The Steppe (?steppe=1): the Sunlands' south edge, south-east of Sunreed; its spur is a rectangle clear of its neighbours' (a hair apart, so the outline never crosses itself).
if (steppeOn() && LAYOUT.steppe) BATCH.push({ id: 'steppe', at: where('steppe'), spur: [[16, 150.01], [16, 172], [50, 172], [50, 150.01]] });
// Scent Meadow (?scentmeadow=1): the Sunlands' south edge, between Scottish Highlands and The Steppe; its spur is a rectangle clear of its neighbours' (a hair apart, so the outline never crosses itself).
if (scentmeadowOn() && LAYOUT.scentmeadow) BATCH.push({ id: 'scentmeadow', at: where('scentmeadow'), spur: [[-4, 150.01], [-4, 172], [14, 172], [14, 150.01]] });
// Scottish Highlands (?scottishhighlands=1): the Sunlands' south-west sea, south-west of Sunreed; its spur is a rectangle clear of its neighbours' (a hair apart, so the outline never crosses itself).
if (scottishhighlandsOn() && LAYOUT.scottishhighlands) BATCH.push({ id: 'scottishhighlands', at: where('scottishhighlands'), spur: [[-6.01, 140.01], [-6.01, 164], [-36, 164], [-36, 140.01]] });
// Himalayan Trail (?himalayantrail=1): the Cold North, west of Aurora Ice Bay; its spur is a rectangle clear of its neighbours' (a hair apart, so the outline never crosses itself).
if (himalayantrailOn() && LAYOUT.himalayantrail) BATCH.push({ id: 'himalayantrail', at: where('himalayantrail'), spur: [[18, 2], [18, -52], [47.99, -52], [47.99, -34], [36, -34], [36, 2]] });

const R = 18; // an island's land reaches this far from its centre
/** How far the land grid must reach for these islands (infinities when none is on, so the grid's own edges win). */
export const BATCH_EXT = {
  x0: BATCH.length ? 2 * Math.floor(Math.min(...BATCH.map((b) => b.at[0] - R - 2)) / 2) : Infinity, // (rounded out to the grid's step of 2)
  x1: BATCH.length ? 2 * Math.ceil(Math.max(...BATCH.map((b) => b.at[0] + R)) / 2) : -Infinity,
  z0: BATCH.length ? 2 * Math.floor(Math.min(...BATCH.map((b) => b.at[1] - R - 2)) / 2) : Infinity,
  z1: BATCH.length ? 2 * Math.ceil(Math.max(...BATCH.map((b) => b.at[1] + R)) / 2) : -Infinity,
};

/** @type {(a: number, b: number, v: number) => number} */
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The land these islands lift out of the sea at (x, z): the same blob as every map step's (below the sea where none is near). */
export function batchLand(/** @type {number} */ x, /** @type {number} */ z) {
  let land = -Infinity;
  for (const b of BATCH) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - b.at[0], z - b.at[1]))));
  return land;
}

/** The pan outline with each island's spur joined to it by a slit (its nearest vertex to the spur's first corner and back). With none on, the outline itself. */
export function withBatchSpurs(/** @type {number[][]} */ poly) {
  if (!BATCH.length) return poly;
  let out = poly;
  for (const b of BATCH) {
    const c = b.spur[0];
    let k = 0, best = Infinity;
    out.forEach((p, i) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < best) { best = d; k = i; } });
    out = [...out.slice(0, k + 1), ...b.spur, c, out[k], ...out.slice(k + 1)];
  }
  return out;
}
