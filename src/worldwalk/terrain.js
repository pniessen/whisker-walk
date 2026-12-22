// The walkable world map's land: one height function, groundH(x, z), that the land, the roads, the plazas, the scenery and the cat
// all stand on, and the land's own triangles (smooth-shaded, coloured by height, slope and the place nearby). Pure: no THREE here
// (scene.js's Soup is passed in), so graph.js and the tests can ask the height of any point.
//
// The shape: low in the south (the Docks, the Seaside, the River's marshes), rising to the north (the Moor, the Pines and
// Snowville's peaks), with the Gorge's rock mesas, a river from the Moor down to the south shore, and the coast pulled in and out
// with coves. Every place stands on a flat terrace of its own (FLAT_IN), so its plaza sits on the ground; everything is seeded
// noise and fixed numbers, so it is the same picture every time.
import { LAYOUT, AFAR_IDS } from '../worldmap.js';
import { LAND_LAYOUT, LAND_GATEWAYS } from './landset.js';
import { COAST, RIVER, lineDist, polyDist, riverDist, lakeDist } from './geography.js';
import { auroraOn } from '../auroraflag.js';
import { fjordOn } from '../fjordflag.js';
import { kettleOn } from '../kettleflag.js';
import { sunreedOn } from '../sunreedflag.js';
import { nightmarketOn } from '../nightmarketflag.js';
import { cenoteOn } from '../cenoteflag.js';
import { kettlequayOn } from '../kettlequayflag.js';
import { chimneyvaleOn } from '../chimneyvaleflag.js';
import { windisleOn } from '../windisleflag.js';
import { lavenderOn } from '../lavenderflag.js';
import { tinytownOn } from '../tinytownflag.js';
import { templegardenOn } from '../templegardenflag.js';
import { railwayhaltOn } from '../railwayhaltflag.js';
import { piratecoveOn } from '../piratecoveflag.js';
import { parisOn } from '../parisflag.js';
import { BATCH_EXT, batchLand, withBatchSpurs } from './mapbatch.js';
import { hillpathOn } from '../hillpathflag.js';
import { seam } from './lsseam.js';

const S = 0.1; // scene units per map unit (graph.js's SCALE)
// Far-north map steps (Aurora Ice Bay with ?aurora=1, Fjord Harbour with ?fjord=1, Geyser Basin with ?kettle=1, at load): their slots are out in the Cold North, beyond the north coast, so the land grid reaches north to them and a small island
// lifts each out of the sea (the road to it is a causeway, below). Switch off: no island, the grid and the pan outline are exactly as before.
/** @type {{ at: [number, number], snow: boolean, spur: number[][] }[]} */
const ISLANDS = [];
if (auroraOn() && LAYOUT.aurora) ISLANDS.push({ at: [LAYOUT.aurora[0] * S, LAYOUT.aurora[1] * S], snow: true, spur: [[48, 2], [48, -58], [98, -58], [98, 2]] });
if (fjordOn() && LAYOUT.fjord) ISLANDS.push({ at: [LAYOUT.fjord[0] * S, LAYOUT.fjord[1] * S], snow: false, spur: [[100, 2], [100, -58], [124, -58], [124, 2]] }); // (Fjord Harbour's island is grey rock and moss)
if (kettleOn() && LAYOUT.kettle) ISLANDS.push({ at: [LAYOUT.kettle[0] * S, LAYOUT.kettle[1] * S], snow: false, spur: [[138, 2], [138, -58], [162, -58], [162, 2]] }); // (Geyser Basin's island is pale plain)
const FAR_NORTH = ISLANDS.length > 0;
// Night Market's map step (?nightmarket=1 at load): its island slot is out in the East Sea, past the east coast, so the land grid reaches east to it and a small island lifts it out of the sea
// (the road to it from Lake and Fen is a causeway, below). Switch off: no island, the grid and the pan outline are exactly as before.
const NIGHT_AT = nightmarketOn() && LAYOUT.nightmarket ? /** @type {[number, number]} */ ([LAYOUT.nightmarket[0] * S, LAYOUT.nightmarket[1] * S]) : null;
// Gull Crater Isle's map step (?windisle=1 at load): its slot is the East Sea's second island slot, further east again, so the land grid reaches out to it and a small green island lifts it out of the sea (the road to it is a causeway too, round the north of Night Market's island).
const WINDISLE_AT = windisleOn() && LAYOUT.windisle ? /** @type {[number, number]} */ ([LAYOUT.windisle[0] * S, LAYOUT.windisle[1] * S]) : null;
/** The outline the camera's pan keeps over: the coast, and with a far-north switch on a spur north over the pass to each island. */
const PAN_BASE = FAR_NORTH ? [COAST[0], ...ISLANDS.flatMap((i) => i.spur), ...COAST.slice(1)] : COAST;
// Cenote Pueblo's map step (?cenote=1 at load): its own slot is out in the Sunlands, south across the water from the Seaside, so the land grid reaches south to it and a small ochre island lifts it out of the sea
// (the road to it is a causeway, as Aurora's). Switch off: no island, the grid and the pan outline are exactly as before.
const CENOTE_AT = cenoteOn() && LAYOUT.cenote ? /** @type {[number, number]} */ ([LAYOUT.cenote[0] * S, LAYOUT.cenote[1] * S]) : null;
// Sunreed's map step (?sunreed=1 at load): its own slot is out at sea in the Sunlands, south-west of the Docks, so the land grid reaches south and west to it (z 152, x -10) and a small sandy island lifts it out of the sea.
// Cenote Pueblo's island is 110 units east of it: the two islands, and their spurs below, never touch. Switch off: nothing changes.
const SUNREED_AT = sunreedOn() && LAYOUT.sunreed ? /** @type {[number, number]} */ ([LAYOUT.sunreed[0] * S, LAYOUT.sunreed[1] * S]) : null;
// The Long Hill's map step (?hillpath=1 at load): its slot is the Wilds' Hill Path slot, out west over the water past Harvest Hollow, so the land grid reaches west to it (x -84) and a small green island lifts it out of the sea (the road to it is a causeway too).
const HILLPATH_AT = hillpathOn() && LAYOUT.hillpath ? /** @type {[number, number]} */ ([LAYOUT.hillpath[0] * S, LAYOUT.hillpath[1] * S]) : null;
// Chimney Valley's map step (?chimneyvale=1 at load): its slot is at the Sunlands' east end, out in the sea south-east of the Seaside, so the land grid reaches south to it and a small sandy island lifts it out of the sea
// (the road to it from the Seaside is a causeway, as Aurora's). Switch off: no island, the grid and the pan outline are exactly as before.
const CHIMNEYVALE_AT = chimneyvaleOn() && LAYOUT.chimneyvale ? /** @type {[number, number]} */ ([LAYOUT.chimneyvale[0] * S, LAYOUT.chimneyvale[1] * S]) : null;
// Lavender Valley's map step (?lavender=1 at load): its slot is the Wilds' first spare slot, out west over the water past Granite Valley, so the land grid reaches west to it (x -50) and a small pale-green island lifts it out of the sea (the road to it is a causeway too).
// Stillwater Garden's (Temple Garden) map step (?templegarden=1 at load): its slot is a free position in the Wilds' west, south of The Long Hill, so Lavender Valley's spur is widened west to reach it (x -90) and a small mossy island lifts it out of the sea (the road to it is a causeway too). Switch off: nothing changes.
const TEMPLEGARDEN_AT = templegardenOn() && LAYOUT.templegarden ? /** @type {[number, number]} */ ([LAYOUT.templegarden[0] * S, LAYOUT.templegarden[1] * S]) : null;
const LAVENDER_AT = lavenderOn() && LAYOUT.lavender ? /** @type {[number, number]} */ ([LAYOUT.lavender[0] * S, LAYOUT.lavender[1] * S]) : null;
// Hazel Halt's map step (?railwayhalt=1 at load): its slot is a free position in the Wilds' south-west sea, past Dune Oasis, so the land grid reaches west to it (x -84) and a small green island lifts it out of the sea (the road to it is a causeway too). Switch off: nothing changes.
// Pirate Cove's map step (?piratecove=1 at load): its slot is a free position in the Sunlands' far-west sea (x -56, z 110), south-west of Hazel Halt's island, so the land grid reaches west to it (x -84) and south to z 152 and a small sandy island lifts it out of the sea (the road to it is a causeway too). Switch off: nothing changes.
const PIRATECOVE_AT = piratecoveOn() && LAYOUT.piratecove ? /** @type {[number, number]} */ ([LAYOUT.piratecove[0] * S, LAYOUT.piratecove[1] * S]) : null;
const RAILWAYHALT_AT = railwayhaltOn() && LAYOUT.railwayhalt ? /** @type {[number, number]} */ ([LAYOUT.railwayhalt[0] * S, LAYOUT.railwayhalt[1] * S]) : null;
// The Zinc Quays' map step (?paris=1 at load): its slot is a free East Sea position south-east of the Reef, so the land grid reaches east to it and a small island lifts it out of the sea. It has no road (Juniper's balloon is its way in); the graph's own join links it. Switch off: nothing changes.
const PARIS_AT = parisOn() && LAYOUT.paris ? /** @type {[number, number]} */ ([LAYOUT.paris[0] * S, LAYOUT.paris[1] * S]) : null;
// Tiny Town's map step (?tinytown=1 at load): its slot is a free East Sea position south-west of Gull Crater Isle's, so the land grid reaches east to it (x 250) and a small island lifts it out of the sea (a causeway from Lake and Fen is its road). Switch off: nothing changes.
const TINY_AT = tinytownOn() && LAYOUT.tinytown ? /** @type {[number, number]} */ ([LAYOUT.tinytown[0] * S, LAYOUT.tinytown[1] * S]) : null;
// Kettle Quay's map step (?kettlequay=1 at load): its slot is a free position out at sea in the middle of the Sunlands (x 78, z 134), between Sunreed's island and Cenote Pueblo's, so the grid reaches south to it (z 152) and a small sandy island lifts it out of the sea (a causeway is its road, east of Sunreed's).
const KETTLE_AT = kettlequayOn() && LAYOUT.kettlequay ? /** @type {[number, number]} */ ([LAYOUT.kettlequay[0] * S, LAYOUT.kettlequay[1] * S]) : null;
/** The pan outline: an East Sea spur over the causeways (Night Market's, ?nightmarket=1, replaces one coast point, COAST[4], with a loop out to its island and back; Gull Crater Isle's, ?windisle=1, reaches further east along the north of Night Market's island), and in the Sunlands Cenote Pueblo's (?cenote=1), Sunreed's (?sunreed=1) and Kettle Quay's (?kettlequay=1, x 58 to 96 where Sunreed's does not already cover it) south over the water. */
export const PAN_LAND = withBatchSpurs((() => {
  /** @type {number[][]} */ let out = NIGHT_AT || WINDISLE_AT || TINY_AT ? PAN_BASE.flatMap((p) => {
    if (p === COAST[3]) return [p, ...(WINDISLE_AT ? [[192, 8], [272, 8], [272, NIGHT_AT ? 62 : 52]] : TINY_AT ? [[226, 18], [226, 47], [252, 47], [252, 64], [226, 64]] : [[226, 18], [226, 62]]), ...(NIGHT_AT || TINY_AT ? [[178, 62]] : [[181, 40]])]; // (Tiny Town's rectangle runs out east from Night Market's spur, past its south-east corner, over Gull Crater Isle's when that is on too)
    return p === COAST[4] && NIGHT_AT ? [] : [p];
  }) : PAN_BASE;
  if (PARIS_AT) out = out.flatMap((p) => (p === COAST[12] ? [p, [238, 66], [238, 92], ...(CHIMNEYVALE_AT ? [[188, 92], [188, 150], [150, 150]] : []), [150, 92]] : COAST.slice(13, 17).includes(p) ? [] : [p])); // (The Zinc Quays' spur: a rectangle out east over the water, in place of the four shore points from (157, 70) to (148, 88), joining the south shore at (140, 91)) With Chimney Valley on too, its spur leaves the Quays' south edge instead (the shore point it starts from is one of the four).
  else if (CHIMNEYVALE_AT) { const k = out.findIndex((p) => p[0] === 140.328125); out = [...out.slice(0, k), [188, 91], [188, 150], [150, 150], [150, 92], ...out.slice(k)]; } // (Chimney Valley's spur south-east over the water, out of the south shore's east end and back, before the point at (140, 91))
  const west = [...(PIRATECOVE_AT ? [[11, 140], [-90, 140], [-90, 94], [11, 94]] : []), ...(RAILWAYHALT_AT ? [[12, 91], [-90, 91], [-90, 68], [12, 68]] : []), ...(LAVENDER_AT || TEMPLEGARDEN_AT ? [[12, 66], [TEMPLEGARDEN_AT ? -90 : -48, 66], [TEMPLEGARDEN_AT ? -90 : -48, 46], [12, 46]] : []), ...(HILLPATH_AT ? [[12, 44], [-90, 44], [-90, 6], [12, 6]] : [])]; // (the west spurs, north to south between the coast's last point and its first: Pirate Cove's and Hazel Halt's rectangles, Lavender Valley's, which reaches out to x -90 for Stillwater Garden's island, then The Long Hill's)
  if (!CENOTE_AT && !SUNREED_AT && !KETTLE_AT) return west.length ? [...out, ...west] : out;
  // The south shore's last three points are its east end [130, 92.5], its middle [71, 92.5] and the corner [12, 92.5]; each south switch swaps one of the first two for a rectangle out over the water (east to west: Cenote's x 102 to 138, Sunreed's x -6 to 96 on the west, or Kettle Quay's x 58 to 96 in its place; Sunreed's holds Kettle Quay's island too).
  out = [...out.slice(0, -3), ...(CENOTE_AT ? [[138, 92], [138, 152], [102, 152], [102, 92.5]] : [COAST[COAST.length - 3]]), ...(SUNREED_AT ? [[96, 92.5], [96, 150], [-6, 150], [-6, 92.5]] : KETTLE_AT ? [[96, 92.5], [96, 150], [58, 150], [58, 92.5]] : [COAST[COAST.length - 2]]), COAST[COAST.length - 1], ...west];
  return out;
})());
// The coast, her river and her lake are the paper map's own (geography.js): one geography for the two maps.
export { COAST, RIVER, lineDist };
export const FLAT_IN = 7.9; // a place's terrace is flat this far from its centre (the plaza is PLAZA_R = 5)
const FLAT_OUT = 11; // and blends into the land by here (the nearest two places are 19 apart, so terraces never meet)
export const SEA_Y = -0.6; // the water's surface (scene.js's sea)
export const STEP = 2; // the land's grid

/** @type {(a: number, b: number, v: number) => number} */
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A number in [0, 1) for a grid corner and a seed. */
/** @param {number} i @param {number} j */
export function hash(i, j, s = 0) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise in [0, 1]. */
/** @param {number} x @param {number} z */
export function noise(x, z, s = 0) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** How far inside the coast (x, z) is (negative: out at sea), with the coves' wobble. */
/** @param {number} x @param {number} z */
export function coastDist(x, z) {
  if (x > 22 && x < 145 && z > 12 && z < 82) return 20; // (far inland: over 10 from every edge, where nothing reads it)
  return polyDist(COAST, x, z) + (noise(x / 21, z / 21, 9) - 0.5) * 3 + (noise(x / 9, z / 9, 7) - 0.5) * 2 + (noise(x / 4, z / 4, 8) - 0.5) * 1.2; // (coves, headlands)
}

// Hills [x, z, height, radius]: soft domes. Mesas [x, z, height, radius]: flat tops and steep sides (the Gorge's rock walls).
const HILLS = [[22, 11, 3.6, 12], [60, 7, 2.2, 20], [87, 2, 6.8, 11], [77, 5, 3.6, 8], [98, 5, 4.2, 8], [120, 3, 1.6, 10], [176, 9, 2.2, 11], [153, 51, 1.4, 6], [26, 50, -0.35, 11], [150, 23, 1.1, 12]];
const MESAS = [[76, 28, 4.2, 6.5], [98.5, 27, 4.6, 7], [87, 21.5, 5.4, 6.5]];

// Every way a road could run: the gateways' curves, and a straight line between any two places near enough to be joined. The
// coves never bite into the land under one of these (a road along the shore stays on the sand, out of the water).
const PLACES = Object.entries(LAND_LAYOUT).filter(([id]) => !AFAR_IDS.includes(id)).map(([, [mx, my]]) => [mx * S, my * S]);
const WAYS = [
  ...LAND_GATEWAYS.map((g) => Array.from({ length: 13 }, (_, k) => { const t = k / 12, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((c) => w.reduce((n, wk, q) => n + wk * g.road[q][c], 0) * S); })),
  ...PLACES.flatMap((a, i) => PLACES.slice(i + 1).filter((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 36).map((b) => [a, b])),
];
const WAY_BOX = WAYS.map((w) => [Math.min(...w.map((p) => p[0])) - 7, Math.max(...w.map((p) => p[0])) + 7, Math.min(...w.map((p) => p[1])) - 7, Math.max(...w.map((p) => p[1])) + 7]);
/** @type {(x: number, z: number) => number} */
const nearWay = (x, z) => {
  let d = Infinity;
  WAYS.forEach((w, i) => { const b = WAY_BOX[i]; if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) d = Math.min(d, lineDist(w, x, z)); });
  return d;
};

/** The hills, mesas and bumps alone. */
/** @param {number} x @param {number} z */
function rolling(x, z) {
  let h = 0.6 + 2.6 * smooth(72, 8, z);
  for (const [hx, hz, a, r] of HILLS) { const q = ((x - hx) ** 2 + (z - hz) ** 2) / (r * r); if (q < 9) h += a * Math.exp(-q); }
  for (const [mx, mz, a, r] of MESAS) h += a * smooth(r, r * 0.62, Math.hypot(x - mx, z - mz));
  h += (noise(x / 17, z / 17, 1) - 0.5) * (0.9 + 1.2 * smooth(60, 10, z)) + (noise(x / 6, z / 6, 2) - 0.5) * 0.35;
  return h;
}

/** Her lake's floor: flat, at the Rooftops' own height (their terrace reaches its shore). */
export const LAKE_Y = rolling(LAYOUT.roofs[0] * S, LAYOUT.roofs[1] * S);

/** The land before the places' terraces: the hills, the river's valley, the lake's floor and the coast. */
/** @param {number} x @param {number} z */
function shaped(x, z) {
  let h = rolling(x, z);
  const rd = riverDist(x, z);
  if (rd < 9) h -= 1.25 * Math.exp(-(rd * rd) / 10);
  if (h < 0.3) h = 0.3 + (h - 0.3) * 0.25; // (the land's low places stay just above the water)
  h += (LAKE_Y - h) * smooth(-7, -2.9, lakeDist(x, z)); // (flat a grid cell past the shore, so the water lies on it)
  let land = -2.4 + (h + 2.4) * smooth(-4.5, 4, coastDist(x, z)); // (the shore comes out at the paper map's line)
  for (const i of ISLANDS) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - i.at[0], z - i.at[1])))); // (the far-north islands)
  if (NIGHT_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - NIGHT_AT[0], z - NIGHT_AT[1])))); // (Night Market's island)
  if (CHIMNEYVALE_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - CHIMNEYVALE_AT[0], z - CHIMNEYVALE_AT[1])))); // (Chimney Valley's island)
  if (CENOTE_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - CENOTE_AT[0], z - CENOTE_AT[1])))); // (Cenote Pueblo's island)
  if (KETTLE_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - KETTLE_AT[0], z - KETTLE_AT[1])))); // (Kettle Quay's island)
  if (TINY_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - TINY_AT[0], z - TINY_AT[1])))); // (Tiny Town's island)
  if (PARIS_AT) land = Math.max(land, -2.4 + 3.1 * (1 - smooth(9, 17, Math.hypot(x - PARIS_AT[0], z - PARIS_AT[1])))); // (The Zinc Quays' island)
  if (WINDISLE_AT) land = Math.max(land, -2.4 + 3.1 * (1 - smooth(9, 17, Math.hypot(x - WINDISLE_AT[0], z - WINDISLE_AT[1])))); // (Gull Crater Isle's island)
  if (TEMPLEGARDEN_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - TEMPLEGARDEN_AT[0], z - TEMPLEGARDEN_AT[1])))); // (Stillwater Garden's island)
  if (LAVENDER_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - LAVENDER_AT[0], z - LAVENDER_AT[1])))); // (Lavender Valley's island)
  if (PIRATECOVE_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - PIRATECOVE_AT[0], z - PIRATECOVE_AT[1])))); // (Pirate Cove's island)
  if (RAILWAYHALT_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - RAILWAYHALT_AT[0], z - RAILWAYHALT_AT[1])))); // (Hazel Halt's island)
  if (HILLPATH_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - HILLPATH_AT[0], z - HILLPATH_AT[1])))); // (The Long Hill's island)
  land = Math.max(land, batchLand(x, z)); // (the islands of src/worldwalk/mapbatch.js: Tidepool Cove, Mangrove Boardwalk, The Star Observatory, The Redwood Hollow, Long Shadow Flats)
  if (SUNREED_AT) land = Math.max(land, -2.4 + 3.3 * (1 - smooth(10, 18, Math.hypot(x - SUNREED_AT[0], z - SUNREED_AT[1])))); // (Sunreed's island)
  return land < 0.4 ? Math.max(land, 0.4 - 3.2 * smooth(3, 7, nearWay(x, z))) : land;
}

/** Each place's terrace: its centre and its height (the reef is at sea and the Moon in the sky: neither has one). */
export const TERRACES = Object.entries(LAND_LAYOUT).filter(([id]) => !AFAR_IDS.includes(id)).map(([id, [mx, my]]) => ({ id, x: mx * S, z: my * S, h: shaped(mx * S, my * S) }));

/** The shaped land with its terraces, before it is cut into the grid's triangles. */
/** @param {number} x @param {number} z */
function fieldH(x, z) {
  const h = shaped(x, z);
  for (const t of TERRACES) {
    const d = Math.hypot(x - t.x, z - t.z);
    if (d < FLAT_OUT) return h + (t.h - h) * (1 - smooth(FLAT_IN, FLAT_OUT, d));
  }
  return h;
}

// The land's grid: its corners' heights, worked out once. Every height on the map is read from these triangles, so the roads,
// the plazas, the scenery and the cat stand exactly on the land that is drawn.
const X0 = Math.min(BATCH_EXT.x0, HILLPATH_AT || TEMPLEGARDEN_AT || RAILWAYHALT_AT || PIRATECOVE_AT ? -84 : LAVENDER_AT ? -50 : SUNREED_AT ? -10 : 2), Z0 = Math.min(BATCH_EXT.z0, FAR_NORTH ? -64 : -8), NX = (Math.max(BATCH_EXT.x1, 2 + 2 * (WINDISLE_AT ? 138 : TINY_AT ? 126 : PARIS_AT ? 118 : NIGHT_AT ? 112 : 97)) - X0) / STEP, NZ = (Math.max(BATCH_EXT.z1, (CENOTE_AT || SUNREED_AT || CHIMNEYVALE_AT || KETTLE_AT || PIRATECOVE_AT) ? 152 : 106) - Z0) / STEP; // (the far edges: z 106, or 152 with a Sunlands island; x 226 with Night Market's island, x 238 with the Zinc Quays', x 278 with Gull Crater Isle's; Sunreed's island also reaches west to x -10, Kettle Quay's needs z 152 too, Lavender Valley's to x -50, The Long Hill's to x -84)
/** @type {Float64Array | null} */ let grid = null;
/** @type {Float64Array | null} */ let normals = null; // (each corner's smooth normal, from the shaped land)
/** @type {(x: number, z: number, e: number) => number[]} */
const fieldNormal = (x, z, e) => {
  const gx = (fieldH(x + e, z) - fieldH(x - e, z)) / (2 * e), gz = (fieldH(x, z + e) - fieldH(x, z - e)) / (2 * e), n = Math.hypot(gx, 1, gz);
  return [-gx / n, 1 / n, -gz / n];
};
/** @type {(i: number, j: number) => number} */
const corner = (i, j) => {
  if (!grid) {
    grid = new Float64Array((NX + 1) * (NZ + 1)); normals = new Float64Array(grid.length * 3);
    for (let jj = 0; jj <= NZ; jj++) for (let ii = 0; ii <= NX; ii++) {
      const k = jj * (NX + 1) + ii, x = X0 + ii * STEP, z = Z0 + jj * STEP;
      grid[k] = fieldH(x, z);
      normals.set(fieldNormal(x, z, 1), k * 3);
    }
  }
  return grid[Math.min(NZ, Math.max(0, j)) * (NX + 1) + Math.min(NX, Math.max(0, i))];
};

/** The ground's height at (x, z), on the land's triangles as drawn: the one function the land, the roads, the plazas, the scenery and the cat all use. */
/** @param {number} x @param {number} z */
export function groundH(x, z) {
  if (seam.parts) return seam.parts.groundH(x, z); // (the landscape map's land, ?landscape=1)
  const gx = (x - X0) / STEP, gz = (z - Z0) / STEP;
  if (gx < 0 || gz < 0 || gx >= NX || gz >= NZ) return fieldH(x, z); // (off the grid: out at sea)
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const a = corner(i, j), b = corner(i + 1, j), d = corner(i, j + 1), e = corner(i + 1, j + 1);
  if ((i + j) % 2) return fz >= fx ? a + (e - d) * fx + (d - a) * fz : a + (b - a) * fx + (e - b) * fz; // (cut a to e)
  return fx + fz <= 1 ? a + (b - a) * fx + (d - a) * fz : e + (d - e) * (1 - fx) + (b - e) * (1 - fz); // (cut b to d)
}

/** The ground's slope (rise per unit) at (x, z), and its smooth normal (from the shaped land, not its triangles' facets). */
/** @param {number} x @param {number} z */
export function slopeAt(x, z) {
  if (seam.parts) return seam.parts.slopeAt(x, z);
  const gx = (x - X0) / STEP, gz = (z - Z0) / STEP;
  let n;
  if (gx < 0 || gz < 0 || gx >= NX || gz >= NZ) n = fieldNormal(x, z, 1);
  else {
    corner(0, 0);
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, N = /** @type {Float64Array} */ (normals);
    /** @type {(ii: number, jj: number, c: number) => number} */
    const at = (ii, jj, c) => N[(jj * (NX + 1) + ii) * 3 + c];
    const v = [0, 1, 2].map((c) => (at(i, j, c) * (1 - fx) + at(i + 1, j, c) * fx) * (1 - fz) + (at(i, j + 1, c) * (1 - fx) + at(i + 1, j + 1, c) * fx) * fz);
    const l = Math.hypot(v[0], v[1], v[2]);
    n = [v[0] / l, v[1] / l, v[2] / l];
  }
  return { slope: Math.hypot(n[0], n[2]) / n[1], n };
}

const GRASS = [0.58, 0.82, 0.46], GRASS2 = [0.5, 0.76, 0.42], UPLAND = [0.64, 0.74, 0.45];
const ROCK = [0.74, 0.6, 0.45], SAND = [0.93, 0.86, 0.65], WET = [0.76, 0.7, 0.54], SNOW = [0.95, 0.97, 1], OCHRE = [0.88, 0.72, 0.46], LILAC = [0.7, 0.66, 0.82], MOSS = [0.55, 0.72, 0.5];
/** @type {(a: number[], b: number[], t: number) => number[]} */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** @type {(hex: string) => number[]} */
const hexRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/**
 * The land's colour at (x, z): grass (drier higher up), sand on the beaches, rock on the steep sides, snow on the peaks, and
 * each place's own colour around its plaza. `tints` is { x, z, rgb }[] (the places' land colours).
 */
/** @param {number} x @param {number} z */
export function landColor(x, z, tints = /** @type {{ x: number, z: number, rgb: number[] }[]} */ ([]), at = /** @type {{ h: number, slope: number, hollow: number } | null} */ (null)) {
  if (seam.parts) return seam.parts.landColor(x, z, tints, at);
  const h = at ? at.h : groundH(x, z), slope = at ? at.slope : slopeAt(x, z).slope, c = coastDist(x, z);
  let col = mix(mix(GRASS, GRASS2, noise(x / 7, z / 7, 3)), UPLAND, smooth(2.5, 6, h));
  for (const t of tints) { const d = Math.hypot(x - t.x, z - t.z); if (d < 13) col = mix(col, t.rgb, 0.4 * (1 - smooth(6, 13, d))); }
  if (slope > 0.75) col = mix(col, ROCK, smooth(0.75, 1.3, slope));
  if (h > 5.2 && z < 24 && x > 66 && x < 110) col = mix(col, SNOW, smooth(5.2, 6.6, h)); // (Snowville's peaks only)
  if (KETTLE_AT) col = mix(col, SAND, 0.85 * (1 - smooth(7, 14, Math.hypot(x - KETTLE_AT[0], z - KETTLE_AT[1])))); // (Kettle Quay's island is pale sand)
  if (CHIMNEYVALE_AT) col = mix(col, SAND, 0.85 * (1 - smooth(7, 14, Math.hypot(x - CHIMNEYVALE_AT[0], z - CHIMNEYVALE_AT[1])))); // (Chimney Valley's island is pale sand)
  if (CENOTE_AT) col = mix(col, OCHRE, 0.8 * (1 - smooth(7, 14, Math.hypot(x - CENOTE_AT[0], z - CENOTE_AT[1])))); // (Cenote Pueblo's island is warm ochre earth)
  if (TEMPLEGARDEN_AT) col = mix(col, MOSS, 0.5 * (1 - smooth(6, 13, Math.hypot(x - TEMPLEGARDEN_AT[0], z - TEMPLEGARDEN_AT[1])))); // (Stillwater Garden's island is mossy green)
  if (LAVENDER_AT) col = mix(col, LILAC, 0.5 * (1 - smooth(6, 13, Math.hypot(x - LAVENDER_AT[0], z - LAVENDER_AT[1])))); // (Lavender Valley's island is dusted with lavender)
  for (const i of ISLANDS) if (i.snow) col = mix(col, SNOW, 0.85 * (1 - smooth(7, 14, Math.hypot(x - i.at[0], z - i.at[1])))); // (Aurora Ice Bay's island is snow)
  if (SUNREED_AT) col = mix(col, SAND, 0.85 * (1 - smooth(7, 14, Math.hypot(x - SUNREED_AT[0], z - SUNREED_AT[1])))); // (Sunreed's island is sand)
  if (c < 8) col = mix(col, SAND, smooth(1.2, 0.5, h) * smooth(8, 4, c));
  if (h < SEA_Y + 0.3) col = mix(col, WET, smooth(SEA_Y + 0.3, SEA_Y - 0.3, h));
  // baked shade: the hollows are a little darker (the light has no shadow map)
  const k = 1 - Math.min(0.16, Math.max(0, at ? at.hollow : 0) * 0.12);
  return col.map((v) => v * k);
}

/** The places' land colours, for landColor (from LAYOUT and their colour table). @param {Record<string, string>} colors */
export function placeTints(colors) {
  return TERRACES.filter((t) => colors[t.id]).map((t) => ({ x: t.x, z: t.z, rgb: hexRgb(colors[t.id]) }));
}

/** @type {{ key: string, p: number[], c: number[], n: number[] } | null} */
let cache = null;
/**
 * The land's triangles, pushed into `soup` (positions, colours, smooth normals). The grid is the same every time, so it is
 * worked out once per set of tints and kept. Cells all under the deep sea are left out.
 * @param {{ p: number[], c: number[], n: number[] }} soup
 */
export function drawLand(soup, tints = /** @type {{ x: number, z: number, rgb: number[] }[]} */ ([])) {
  const key = JSON.stringify(tints);
  if (!cache || cache.key !== key) {
    /** @typedef {{ x: number, y: number, z: number, col: number[], n: number[] }} LandV */
    /** @type {LandV[]} */ const V = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = X0 + i * STEP, z = Z0 + j * STEP, y = corner(i, j), { slope, n } = slopeAt(x, z);
      const hollow = (corner(i + 1, j) + corner(i - 1, j) + corner(i, j + 1) + corner(i, j - 1)) / 4 - y;
      V.push({ x, y, z, col: landColor(x, z, tints, { h: y, slope, hollow: hollow * 1.6 }), n });
    }
    /** @type {number[]} */ const p = [];
    /** @type {number[]} */ const c = [];
    /** @type {number[]} */ const n = [];
    /** @type {(v: LandV) => void} */
    const put = (v) => { p.push(v.x, v.y, v.z); c.push(...v.col); n.push(...v.n); };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = V[j * (NX + 1) + i], b = V[j * (NX + 1) + i + 1], d = V[(j + 1) * (NX + 1) + i], e = V[(j + 1) * (NX + 1) + i + 1];
      if (Math.max(a.y, b.y, d.y, e.y) < SEA_Y - 0.9) continue;
      if ((i + j) % 2) { put(a); put(d); put(e); put(a); put(e); put(b); } else { put(a); put(d); put(b); put(b); put(d); put(e); }
    }
    cache = { key, p, c, n };
  }
  for (let i = 0; i < cache.p.length; i++) { soup.p.push(cache.p[i]); soup.c.push(cache.c[i]); soup.n.push(cache.n[i]); }
}
