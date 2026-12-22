// The landscape map's walk-around 3-D map (?landscape=1; docs/superpowers/plans/2026-12-22-landscape-3d.md): its own lazy chunk,
// fetched by the door (index.js createDoor) only with the switch on and today's look. install() hands its parts to the map's
// hooks (lsseam.js); without it, or if this chunk cannot load, the map is exactly today's.
import { addPhrases } from '../../clanphrases.js';
import { REGION_LINES, regionName } from '../../landscapewords.js';
import { regionOf } from '../../mapregions.js';
import { seam } from '../lsseam.js';
import { COAST, PAN, W, H, SEA_Y, groundH, slopeAt, landColor, drawLand, coastDist } from './land.js';
import { landscapeModel, everyPlaceModel } from './model.js';
import { landscapeTerrain } from './draw.js';

addPhrases(REGION_LINES);

/** The life chips' regions: one per landscape region with places shown, with its tallies (life/regions.js regionList's shape). */
function regionList(/** @type {{ id: string, open: boolean, x: number, z: number, h: number }[]} */ stops) {
  /** @type {Map<string, typeof stops>} */ const by = new Map();
  for (const s of stops) { const r = regionOf(s.id) ?? 'other'; by.set(r, [...(by.get(r) ?? []), s]); }
  return [...by].map(([id, mine]) => {
    const mean = (/** @type {'x' | 'z' | 'h'} */ k) => mine.reduce((n, s) => n + s[k], 0) / mine.length;
    return { id, open: mine.filter((s) => s.open).length, all: mine.length, x: mean('x'), z: mean('z'), h: mean('h') };
  });
}

const parts = {
  walkMapModel: landscapeModel,
  buildTerrain: landscapeTerrain,
  groundH, slopeAt, landColor, drawLand, coastDist,
  /** The scene's frame: the overview's middle, the area it pans over, the land's size, the sea's middle and its scale. */
  frame: { centre: { x: W / 2, z: H / 2 }, pan: PAN, size: [W * 1.04, H * 1.04], sea: [W / 2, SEA_Y, H / 2], seaScale: 5, far: 4000 }, // (far: the phone's tall overview stands about 1,600 back)
  coast: COAST,
  regionList,
  regionName,
  /** The balloon floats off the east coast, by the sea lane to the islands. */
  balloonSpot: () => ({ x: 430, z: 95, h: Math.max(groundH(430, 95), SEA_Y) + 5 }),
  starBox: [-20, W + 20, -20, H + 20],
};
/** @typedef {typeof parts} LandscapeParts */

/** Hand the parts to the map (the door calls this before it makes the map). */
export function install() { seam.parts = parts; return parts; }
/** Take them back (tests). */
export function uninstall() { seam.parts = null; }
export { everyPlaceModel };
/** What the World Tour's balloon view (src/tour/view/, ?balloonview=1) borrows: it fetches this chunk whole rather than its modules, so the map's own chunks stay as they are. */
export { landscapeModel, landscapeTerrain, groundH, W, H, SEA_Y }; export { Soup } from '../soup.js'; export { hash } from '../terrain.js'; export const balloonViewPlaces = () => import('../places.js');
