// How the world map is framed (Change place), apart from its pan: pure helpers, small enough for start-up so the map
// opens round today's place before the lazy kit (sheetseam.js) lands. mappan.js builds the pan on these.
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
export const MIN_TARGET_PX = 44;
export const floorScale = (world, box, minScale) => Math.max(Math.min(box.w / world.w, box.h / world.h), minScale);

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

// The view a map opens with: the zoom-out floor, centred on `focus` (today's place) as far as the world's edges allow.
export function startView(world, box, focus, minScale) {
  const scale = floorScale(world, box, minScale);
  const w = box.w / scale;
  const h = box.h / scale;
  return clampView({ x: focus[0] - w / 2, y: focus[1] - h / 2, w, h }, world);
}

const r1 = (v) => Math.round(v * 10) / 10 + 0; // + 0: no -0
export const viewBoxAttr = (v) => [v.x, v.y, v.w, v.h].map(r1).join(' ');

// The map's first framing, before the pan exists: reads the drawn svg's box, sets its viewBox round `focus` (or keeps `view`,
// the one she already has) and returns that view; null when there is no map or it has no size yet. attachMapPan, when the
// kit lands, is handed the same view and keeps it.
export function frameMap(frame, world, targets, focus, view) {
  const svg = frame?.querySelector('svg.world-map');
  const r = svg?.getBoundingClientRect();
  if (!(r?.width > 0 && r.height > 0)) return null;
  const v = view ?? startView(world, { w: r.width, h: r.height }, focus, minScaleFor(targets));
  svg.setAttribute('viewBox', viewBoxAttr(v));
  return v;
}
