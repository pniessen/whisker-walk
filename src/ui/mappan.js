// The world map's pan and pinch (Change place). The map is one SVG drawn once
// per render; panning and zooming only rewrite its viewBox, so an older iPad
// never redraws a place.
//
// A view is { x, y, w, h } in board units with the map box's own shape, so
// its scale (screen px per board unit) is box.w / view.w. The scale never
// drops below the floor at which the smallest tap target (the island's star,
// 92 units across) is still MIN_TARGET_PX across, nor below the scale that
// fits the whole world; it never rises above MAX_ZOOM times that floor. On a
// phone the floor shows about half the world's width, so the map opens zoomed
// in round today's place; an iPad or a desktop fits the whole world.
//
// The limits are WORLD_VIEW (0 -20 1500 900), the drawn box, not the bare
// 1500 x 880 world: her Moor's rough edge reaches above y 0 and is never cut
// off. A world without x/y starts at 0 0.
//
// Zooming is instant (no animation), so reduced motion needs nothing more.
import './wherenextring.css';
import './worldmap.css';
import { keepNamesIn } from './mapnames.js';
import { WORLD_VIEW } from './territorymap.js';
import { badgesHtml } from './mapbadges.js';
import { MAPLANDS } from '../maplands.js';
import { pagePoint } from '../touchinput.js';
import { tourSeam } from '../tourflag.js';
import { landscapePan, fillLandscape } from './landscapepan.js';
import { MIN_TARGET_PX, floorScale, minScaleFor, clampView, startView, viewBoxAttr, WORLD_TIER_SCALE, LAND_TIER_SCALE, worldTierScale, landTierScale, homeFloor } from './mapframe.js';
export { MIN_TARGET_PX, minScaleFor, clampView, startView, viewBoxAttr, WORLD_TIER_SCALE, LAND_TIER_SCALE, worldTierScale, landTierScale };

// The page may be turned around (html.flipped, the Board console): fingers and the map's box are then read in the
// page's own frame (pagePoint), so a drag moves the map the way the finger goes for the child facing it.
const flipped = () => globalThis.document?.documentElement?.classList?.contains('flipped') === true;
const pp = (e) => pagePoint(e.clientX, e.clientY, globalThis.innerWidth ?? 0, globalThis.innerHeight ?? 0, flipped());

export const DRAG_PX = 8;
export const MAX_ZOOM = 4;
export const ZOOM_STEP = 1.25;

// Tier calculation: determine which tier (world, land, place) we're at based on scale.
export const tierOf = (/** @type {number} */ scale, /** @type {number} */ worldScale, /** @type {number} */ landScale) => {
  if (scale <= worldScale * 1.1) return 'world';
  if (scale <= landScale * 1.1) return 'land';
  return 'place';
};

// A trackpad pinch (a wheel with ctrlKey): zoom by e^(-deltaY / 100).
const WHEEL_RATE = 0.01;

const ox = (world) => world.x ?? 0;
const oy = (world) => world.y ?? 0;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const finite = (v) => v && [v.x, v.y, v.w, v.h].every(Number.isFinite) && v.w > 0 && v.h > 0;
const same = (a, b) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

// A finger moving right moves the view left.
// The six land badges, built on the first look from afar so today's map text is unchanged (the strings come from maplands.js, escaped).
function drawBadges(/** @type {SVGElement} */ svg) {
  const doc = svg.ownerDocument;
  if (typeof globalThis.DOMParser !== 'function') return; // (a page without DOMParser, such as the test page, draws no badges)
  const parsed = new globalThis.DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${badgesHtml()}</svg>`, 'image/svg+xml');
  for (const g of [...parsed.documentElement.children]) svg.appendChild(doc.importNode(g, true));
}

export function panView(view, dxPx, dyPx, box, world) {
  const scale = box.w / view.w;
  return clampView({ x: view.x - dxPx / scale, y: view.y - dyPx / scale, w: view.w, h: view.h }, world);
}

// Zoom by `factor` about the box point [px, py]: the board point under it
// stays under it, within the scale limits.
/** @typedef {{ world: (box: { w: number, h: number }) => number, land: (box: { w: number, h: number }) => number }} Scales the tiers of a map other than today's (the landscape map) */
export function zoomView(view, factor, [px, py], box, world, minScale, /** @type {Scales | undefined} */ scales = undefined) {
  const scale = box.w / view.w;
  const landFloor = scales ? scales.land(box) : homeFloor(box, minScale);
  const worldFloor = scales ? scales.world(box) : worldTierScale(world, box);
  const lo = Math.min(landFloor, worldFloor);
  const next = clamp(scale * factor, lo, MAX_ZOOM * landFloor);
  const bx = view.x + px / scale;
  const by = view.y + py / scale;
  return clampView({ x: bx - px / next, y: by - py / next, w: box.w / next, h: box.h / next }, world);
}

// A view kept from an earlier render, made to fit this box: kept as it is
// when it already has the box's shape and a scale within the limits, else
// refitted round its centre. `from` is the box the view was shaped for, when
// known (a turned phone or iPad): then her zoom is kept, how far in from the
// floor she was, so a map at its floor (an iPad's whole world) stays at the
// new box's floor. Without it the scale is the view's width in this box.
const shapedFor = (view, box) => Math.abs(view.w * box.h - view.h * box.w) <= 1e-6 * view.w * box.h;
function refit(view, box, world, minScale, from = /** @type {{ w: number, h: number } | null} */ (null), /** @type {Scales | undefined} */ scales = undefined) {
  const floor = (/** @type {{ w: number, h: number }} */ b) => (scales ? scales.land(b) : homeFloor(b, minScale));
  const home = floor(box);
  const lo = Math.min(home, scales ? scales.world(box) : worldTierScale(world, box));
  let scale = box.w / view.w;
  if (shapedFor(view, box) && scale >= lo - 1e-9 && scale <= MAX_ZOOM * home + 1e-9) return clampView(view, world);
  if (from && from.w > 0 && from.h > 0 && shapedFor(view, from)) {
    scale = home * ((from.w / view.w) / floor(from));
  }
  const s = clamp(scale, lo, MAX_ZOOM * home);
  const w = box.w / s;
  const h = box.h / s;
  return clampView({ x: view.x + view.w / 2 - w / 2, y: view.y + view.h / 2 - h / 2, w, h }, world);
}

// Wires the map in `frame` (.wm-frame, holding svg.world-map and the
// [data-wm-zoom] buttons). Null when there is no map, or it has no size yet.
export function attachMapPan(frame, { world = WORLD_VIEW, targets = [], focus = null, view = null, onView = () => {} } = /** @type {any} */ ({})) {
  const found = frame?.querySelector?.('svg.world-map') ?? frame?.querySelector?.('[data-landscape]');
  const svg = found?.hasAttribute?.('data-landscape') ? fillLandscape(found) : found; // (the landscape map's start-up shell is swapped for its drawing)
  if (!svg) return null;
  const readBox = () => {
    const r = svg.getBoundingClientRect?.();
    if (!(r && r.width > 0 && r.height > 0)) return null;
    const f = flipped();
    return { left: f ? (globalThis.innerWidth ?? 0) - (r.left ?? 0) - r.width : r.left ?? 0, top: f ? (globalThis.innerHeight ?? 0) - (r.top ?? 0) - r.height : r.top ?? 0, w: r.width, h: r.height };
  };
  const box0 = readBox();
  if (!box0) return null;
  // the landscape map (?landscape=1, ui/landscapepan.js): its own drawing, spots, frame and tiers
  const ls = landscapePan(svg, targets);
  if (ls) ({ world, targets, focus } = ls);
  // the "where next" ring (src/nextplace.js), drawn here so the start-up download does not carry it
  const next = targets.find((t) => t.next);
  if (next && svg.ownerDocument?.createElementNS) {
    const ring = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'circle');
    ring.setAttribute('class', 'wm-next');
    ring.setAttribute('cx', String(next.x)); ring.setAttribute('cy', String(next.y)); ring.setAttribute('r', String(Math.min(next.r, 110) * 0.92));
    svg.appendChild(ring);
  }
  const minScale = minScaleFor(targets);
  /** @type {Scales | undefined} */
  const scales = ls ? { world: ls.world_, land: (b) => ls.land(b, minScale) } : undefined;
  const wScale = (/** @type {{ w: number, h: number }} */ b) => (scales ? scales.world(b) : worldTierScale(world, b));
  const lScale = (/** @type {{ w: number, h: number }} */ b) => (scales ? scales.land(b) : landTierScale(world, b));

  const api = { view: /** @type {{ x: number, y: number, w: number, h: number } | null} */ (null), tier: 'land', detach };
  const names = ls ? (/** @type {{ x: number, y: number, w: number, h: number }} */ v) => ls.words(v, box, minScale) : keepNamesIn(svg, minScale);
  let boxPx = box0.w; // the map's width on screen
  let box = box0; // initialize before show() uses it

  const show = (v) => {
    api.view = v;
    const scale = box.w / v.w;
    const newTier = tierOf(scale, wScale(box), lScale(box));
    if (newTier !== api.tier) {
      api.tier = newTier;
      svg.setAttribute?.('data-tier', newTier);
      if (newTier === 'world' && !svg.querySelector?.('.wm-badges')) drawBadges(svg); // drawn on the first look from afar, so today's map text is unchanged
    }
    svg.setAttribute?.('viewBox', viewBoxAttr(v));
    names(v, boxPx);
  };
  const change = (v) => {
    if (same(v, api.view)) return;
    show(v);
    onView(v);
  };
  const at = focus ?? [ox(world) + world.w / 2, oy(world) + world.h / 2];
  show(finite(view) ? refit(view, box0, world, minScale, null, scales) : ls ? ls.start(box0, minScale) : startView(world, box0, at, minScale, targets));

  // Pointers down on the map, by id; the box is read once per gesture.
  const pointers = new Map();
  let start = /** @type {{ x: number, y: number } | null} */ (null); // where the first pointer went down
  let dragging = false; // moved past DRAG_PX, or a second finger: not a tap
  let swallow = false; // stop the click that ends a drag
  let pinch = /** @type {{ dist: number, mid: number[] } | null} */ (null); // { dist, mid } of the two fingers at the last move

  const capture = (id) => {
    try { svg.setPointerCapture?.(id); } catch { /* the pointer has gone */ }
  };
  const beginDrag = () => {
    dragging = true;
    swallow = true;
    for (const id of pointers.keys()) capture(id);
  };
  const twoFingers = () => {
    const [a, b] = [...pointers.values()];
    return { dist: Math.hypot(b.x - a.x, b.y - a.y), mid: [(a.x + b.x) / 2, (a.y + b.y) / 2] };
  };

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button != null && e.button !== 0) return;
    if (pointers.size === 0) {
      dragging = false;
      swallow = false;
      const was = box;
      box = readBox() ?? box;
      boxPx = box.w;
      // the box may have changed shape since the last gesture (rotation); tier scales recalculated in show()
      change(refit(api.view, box, world, minScale, was, scales));
    }
    pointers.set(e.pointerId, pp(e));
    if (pointers.size === 1) start = pp(e);
    if (pointers.size >= 2) {
      pinch = twoFingers();
      beginDrag();
    }
  }

  function onMove(e) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const p = pp(e);
    pointers.set(e.pointerId, p);
    if (pointers.size >= 2) {
      const now = twoFingers();
      if (pinch && pinch.dist > 0 && now.dist > 0) {
        // the board point under the old midpoint follows it to the new one,
        // then the zoom is about the new midpoint
        let v = panView(api.view, now.mid[0] - pinch.mid[0], now.mid[1] - pinch.mid[1], box, world);
        v = zoomView(v, now.dist / pinch.dist, [now.mid[0] - box.left, now.mid[1] - box.top], box, world, minScale, scales);
        change(v);
      }
      pinch = now;
      return;
    }
    let from = prev;
    if (!dragging) {
      if (!start || Math.hypot(p.x - start.x, p.y - start.y) <= DRAG_PX) return;
      beginDrag();
      from = start;
    }
    change(panView(api.view, p.x - from.x, p.y - from.y, box, world));
  }

  function onUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
  }

  function onCancel(e) {
    onUp(e);
    swallow = false; // a cancelled pointer gets no click
  }

  function onClick(e) {
    if (!swallow) return;
    swallow = false;
    e.preventDefault?.();
    e.stopPropagation?.();
  }

  function onWheel(e) {
    if (!e.ctrlKey) return;
    e.preventDefault?.();
    const b = readBox();
    const dy = Number(e.deltaY);
    if (!b || !Number.isFinite(dy) || dy === 0) return;
    change(zoomView(api.view, Math.exp(-dy * WHEEL_RATE), [pp(e).x - b.left, pp(e).y - b.top], b, world, minScale, scales));
  }

  // One zoom step about the box centre: step one tier (world -> land -> place or vice versa).
  function zoomStep(/** @type {string | undefined} */ dir) {
    if (dir !== 'in' && dir !== 'out') return;
    const b = readBox();
    if (!b || !api.view) return;
    const scale = b.w / api.view.w;
    const worldScale = wScale(b);
    const landScale = lScale(b);
    const curTier = tierOf(scale, worldScale, landScale);

    let targetScale;
    if (dir === 'in') {
      // world -> land -> place
      if (curTier === 'world') targetScale = landScale;
      else if (curTier === 'land') targetScale = MAX_ZOOM * landScale;
      else targetScale = scale * ZOOM_STEP; // place tier: zoom further in
    } else {
      // place -> land -> world
      if (curTier === 'place' && scale > landScale * 1.1) targetScale = landScale;
      else if (curTier === 'land' || (curTier === 'place' && scale <= landScale * 1.1)) targetScale = worldScale;
      else targetScale = scale / ZOOM_STEP; // already at world: zoom out more
    }

    const factor = targetScale / scale;
    change(zoomView(api.view, factor, [b.w / 2, b.h / 2], b, world, minScale, scales));
  }

  // A tap on a land's badge (world tier): the view comes in to that land at the land tier, centred on it.
  function flyToLand(/** @type {string | null | undefined} */ key) {
    if (ls) { const b = readBox(); if (key && b) change(ls.fly(key, b, minScale)); return; }
    const land = key ? /** @type {Record<string, { bounds: { x: number, y: number, w: number, h: number } }>} */ (MAPLANDS)[key] : null;
    const b = readBox();
    if (!land || !b) return;
    const s = homeFloor(b, minScale);
    const w = b.w / s;
    const h = b.h / s;
    change(clampView({ x: land.bounds.x + land.bounds.w / 2 - w / 2, y: land.bounds.y + land.bounds.h / 2 - h / 2, w, h }, world));
  }

  function onFrameClick(e) {
    if (e.target?.closest?.('[data-ls-tour]')) { tourSeam.open?.(); return; }
    const badge = e.target?.closest?.('.wm-badge');
    if (badge) { flyToLand(badge.getAttribute?.('data-land')); return; }
    const btn = e.target?.closest?.('[data-wm-zoom]');
    if (!btn) return;
    zoomStep(btn.dataset?.wmZoom ?? btn.getAttribute?.('data-wm-zoom'));
  }

  // The pad: scrollBy-like (a positive dx moves the view right), clamped to
  // the world; scale() is screen px per board unit, for callers that think in
  // board units.
  /** @type {typeof api & { pan: (dxPx: number, dyPx: number) => void }} */ (api).pan = (dxPx, dyPx) => {
    const b = readBox() ?? box;
    const scale = b.w / /** @type {NonNullable<typeof api.view>} */ (api.view).w;
    change(clampView({ x: /** @type {NonNullable<typeof api.view>} */ (api.view).x + dxPx / scale, y: /** @type {NonNullable<typeof api.view>} */ (api.view).y + dyPx / scale, w: /** @type {NonNullable<typeof api.view>} */ (api.view).w, h: /** @type {NonNullable<typeof api.view>} */ (api.view).h }, world));
  };
  api.zoom = zoomStep;
  api.scale = () => (readBox() ?? box).w / /** @type {NonNullable<typeof api.view>} */ (api.view).w;

  // :focus-visible where the browser knows it; an older one that throws on
  // it counts every focus as visible.
  const focusVisible = (el) => {
    if (typeof el.matches !== 'function') return true;
    try { return el.matches(':focus-visible'); } catch { return true; }
  };

  // A place reached by keyboard but off-screen: centre the view on it. Not
  // for a press: a mouse focuses the place mid-press, and moving the view
  // then would slide the place from under the pointer and lose the click.
  function onFocusIn(e) {
    if (pointers.size > 0) return;
    const el = e.target?.closest?.('[data-dr-map-place]') ?? e.target?.closest?.('[data-map-spot]'); // (a place, or the tour balloon)
    if (!el || !focusVisible(el)) return;
    const x = Number(el.dataset?.x ?? el.getAttribute?.('data-x'));
    const y = Number(el.dataset?.y ?? el.getAttribute?.('data-y'));
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const v = api.view;
    if (x >= /** @type {NonNullable<typeof v>} */ (v).x && x <= /** @type {NonNullable<typeof v>} */ (v).x + /** @type {NonNullable<typeof v>} */ (v).w && y >= /** @type {NonNullable<typeof v>} */ (v).y && y <= /** @type {NonNullable<typeof v>} */ (v).y + /** @type {NonNullable<typeof v>} */ (v).h) return;
    change(clampView({ x: x - /** @type {NonNullable<typeof v>} */ (v).w / 2, y: y - /** @type {NonNullable<typeof v>} */ (v).h / 2, w: /** @type {NonNullable<typeof v>} */ (v).w, h: /** @type {NonNullable<typeof v>} */ (v).h }, world));
  }

  // Enter or Space on a landscape badge does what a tap does (a place's own keys are the dressing room's).
  function onBadgeKey(/** @type {KeyboardEvent} */ e) {
    const t = /** @type {Element | null} */ (e.target);
    if ((e.key !== 'Enter' && e.key !== ' ') || !t?.closest?.('.wm-badge')) return;
    e.preventDefault?.();
    onFrameClick(e);
  }

  const WHEEL_OPTS = { passive: false };
  const CAPTURE = { capture: true };
  const listeners = [
    [svg, 'pointerdown', onDown, undefined],
    [svg, 'pointermove', onMove, undefined],
    [svg, 'pointerup', onUp, undefined],
    [svg, 'pointercancel', onCancel, undefined],
    [svg, 'click', onClick, CAPTURE],
    [svg, 'wheel', onWheel, WHEEL_OPTS],
    [frame, 'click', onFrameClick, undefined],
    [frame, 'focusin', onFocusIn, undefined],
    ...(ls ? [[frame, 'keydown', onBadgeKey, undefined]] : []),
  ];
  for (const [el, type, fn, opts] of listeners) el.addEventListener?.(type, fn, opts);

  // A rotated phone or iPad: refit the view to the new box, so the floor
  // (44 px targets) and the pan math hold before the next render, at the
  // zoom she had.
  function onResize() {
    const b = readBox();
    if (!b || (b.w === box.w && b.h === box.h)) return;
    const was = box;
    box = { ...b };
    boxPx = b.w;
    change(refit(api.view, b, world, minScale, was, scales));
  }
  let observer = /** @type {ResizeObserver | null} */ (null);
  let win = /** @type {Window | null} */ (null);
  if (typeof globalThis.ResizeObserver === 'function') {
    try {
      observer = new globalThis.ResizeObserver(onResize);
      /** @type {NonNullable<typeof observer>} */ (observer).observe?.(svg);
    } catch { observer = null; }
  }
  if (!observer) {
    win = globalThis.window ?? null;
    win?.addEventListener?.('resize', onResize);
  }

  let attached = true;
  function detach() {
    if (!attached) return;
    attached = false;
    for (const [el, type, fn, opts] of listeners) el.removeEventListener?.(type, fn, opts);
    observer?.disconnect?.();
    win?.removeEventListener?.('resize', onResize);
    pointers.clear();
  }

  return api;
}
