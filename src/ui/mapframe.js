// How the world map is framed (Change place), apart from its pan: pure helpers, small enough for start-up so the map
// opens round today's place before the lazy kit (sheetseam.js) lands. mappan.js builds the pan on these.
// Tiers: world (0.108 px/unit), land (0.478 px/unit), place (zoomed in up to MAX_ZOOM * land).
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
export const MIN_TARGET_PX = 44;
export const WORLD_TIER_SCALE = 0.108; // scale for the world tier (all 7 badges visible)
export const LAND_TIER_SCALE = 0.478; // today's floor scale (land tier with place pins)
// Today's map, the Home Land: the map OPENS framed to it (as before the frame grew), and zooming IN is capped from it; the wider frame shows only when she zooms out.
export const HOME_LAND = Object.freeze({ x: 0, y: -240, w: 1840, h: 1160 }); // (the old WORLD_VIEW: the land plus its sky)
export const floorScale = (world, box, minScale) => Math.max(Math.min(box.w / world.w, box.h / world.h), minScale);
export const worldTierScale = (/** @type {{ x?: number, y?: number, w: number, h: number }} */ world, /** @type {{ w: number, h: number }} */ box) => floorScale(world, box, WORLD_TIER_SCALE);
export const landTierScale = (/** @type {{ x?: number, y?: number, w: number, h: number }} */ _world, /** @type {{ w: number, h: number }} */ box) => floorScale(HOME_LAND, box, LAND_TIER_SCALE);
/** The zoom-out floor of the Home Land (the land tier) in this box. */
export const homeFloor = (/** @type {{ w: number, h: number }} */ box, /** @type {number} */ minScale) => floorScale(HOME_LAND, box, minScale);

// Screen px per board unit at which the smallest target (2 r across) is minPx.
export function minScaleFor(targets, minPx = MIN_TARGET_PX) {
  const k = minPx / Math.min(...targets.map((t) => 2 * t.r));
  return k > 0 && k < Infinity ? k : 0;
}

// One axis: a side no longer than the world stays inside it; a longer side is centred on it.
const clampAxis = (pos, len, start, size) => (len <= size ? clamp(pos, start, start + size - len) : start + (size - len) / 2);

export function clampView(view, world) {
  return { x: clampAxis(view.x, view.w, world.x ?? 0, world.w), y: clampAxis(view.y, view.h, world.y ?? 0, world.h), w: view.w, h: view.h };
}

const SKY_Y = -45; // the sky's lower edge (ui/territorymap.js)

/** @typedef {{ x: number, y: number, far?: boolean }} FrameTarget */
// A phone held upright: no empty sky, and her places (all but the far, unexplored ones) in the middle, today's always in view.
function phoneView(/** @type {{ x?: number, y?: number, w: number, h: number }} */ world, /** @type {{ w: number, h: number }} */ box, /** @type {number[]} */ focus, /** @type {number} */ minScale, /** @type {FrameTarget[]} */ targets) {
  const mine = targets.filter((/** @type {FrameTarget} */ t) => t.far === false && t.y > 0);
  if (!(box.w < 600 && box.h > box.w) || !mine.length || focus[1] <= 0) return null;
  const bottom = HOME_LAND.y + HOME_LAND.h; // 920, the land's south edge
  const scale = Math.max(homeFloor(box, minScale), box.h / (bottom - SKY_Y));
  const w = box.w / scale;
  const h = box.h / scale;
  const mid = (/** @type {'x' | 'y'} */ k) => (Math.min(...mine.map((/** @type {FrameTarget} */ t) => t[k])) + Math.max(...mine.map((/** @type {FrameTarget} */ t) => t[k]))) / 2;
  const reach = Math.max(0, w / 2 - 130); // half a name's width
  return clampView({ x: clamp(mid('x'), focus[0] - reach, focus[0] + reach) - w / 2, y: clamp(mid('y') - h / 2, SKY_Y, Math.max(SKY_Y, bottom - h)), w, h }, HOME_LAND);
}

// The view a map opens with: the zoom-out floor, centred on `focus` (today's place) as far as the world's edges allow
// (an upright phone frames her places instead).
export function startView(world, box, focus, minScale, targets = /** @type {FrameTarget[]} */ ([])) {
  const phone = phoneView(world, box, focus, minScale, targets);
  if (phone) return phone;
  const scale = homeFloor(box, minScale);
  const w = box.w / scale;
  const h = box.h / scale;
  return clampView({ x: focus[0] - w / 2, y: focus[1] - h / 2, w, h }, HOME_LAND);
}

const r1 = (v) => Math.round(v * 10) / 10 + 0; // + 0: no -0
export const viewBoxAttr = (v) => [v.x, v.y, v.w, v.h].map(r1).join(' ');

// The map's first framing, before the pan exists: reads the drawn svg's box, sets its viewBox round `focus` (or keeps `view`,
// the one she already has) and returns that view; null when there is no map or it has no size yet. attachMapPan, when the
// kit lands, is handed the same view and keeps it.
export function frameMap(frame, world, targets, focus, view) {
  const svg = frame?.querySelector('svg.world-map');
  if (svg?.hasAttribute?.('data-landscape')) return null; // (the landscape map frames itself when the kit fills it, ui/mappan.js)
  const r = svg?.getBoundingClientRect();
  if (!(r?.width > 0 && r.height > 0)) return null;
  const v = view ?? startView(world, { w: r.width, h: r.height }, focus, minScaleFor(targets), targets);
  svg.setAttribute('viewBox', viewBoxAttr(v));
  return v;
}
