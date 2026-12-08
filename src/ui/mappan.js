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
import { WORLD_VIEW } from './territorymap.js';
import { pagePoint } from '../touchinput.js';
import { MIN_TARGET_PX, floorScale, minScaleFor, clampView, startView, viewBoxAttr } from './mapframe.js';
export { MIN_TARGET_PX, minScaleFor, clampView, startView, viewBoxAttr };

// The page may be turned around (html.flipped, the Board console): fingers and the map's box are then read in the
// page's own frame (pagePoint), so a drag moves the map the way the finger goes for the child facing it.
const flipped = () => globalThis.document?.documentElement?.classList?.contains('flipped') === true;
const pp = (/** @type {{ clientX: number, clientY: number }} */ e) => pagePoint(e.clientX, e.clientY, globalThis.innerWidth ?? 0, globalThis.innerHeight ?? 0, flipped());

export const DRAG_PX = 8;
export const MAX_ZOOM = 4;
export const ZOOM_STEP = 1.25;

// A trackpad pinch (a wheel with ctrlKey): zoom by e^(-deltaY / 100).
const WHEEL_RATE = 0.01;

const ox = (/** @type {import('../types/ui-map.js').MapWorld} */ world) => world.x ?? 0;
const oy = (/** @type {import('../types/ui-map.js').MapWorld} */ world) => world.y ?? 0;
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(Math.max(v, lo), hi);
const finite = (/** @type {import('../types/ui-map.js').MapView | null} */ v) => v && [v.x, v.y, v.w, v.h].every(Number.isFinite) && v.w > 0 && v.h > 0;
const same = (/** @type {import('../types/ui-map.js').MapView} */ a, /** @type {import('../types/ui-map.js').MapView} */ b) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

// A finger moving right moves the view left.
export function panView(/** @type {import('../types/ui-map.js').MapView} */ view, /** @type {number} */ dxPx, /** @type {number} */ dyPx, /** @type {import('../types/ui-map.js').MapBox} */ box, /** @type {import('../types/ui-map.js').MapWorld} */ world) {
  const scale = box.w / view.w;
  return clampView({ x: view.x - dxPx / scale, y: view.y - dyPx / scale, w: view.w, h: view.h }, world);
}

// Zoom by `factor` about the box point [px, py]: the board point under it
// stays under it, within the scale limits.
export function zoomView(/** @type {import('../types/ui-map.js').MapView} */ view, /** @type {number} */ factor, /** @type {number[]} */ [px, py], /** @type {import('../types/ui-map.js').MapBox} */ box, /** @type {import('../types/ui-map.js').MapWorld} */ world, /** @type {number} */ minScale) {
  const scale = box.w / view.w;
  const lo = floorScale(world, box, minScale);
  const next = clamp(scale * factor, lo, MAX_ZOOM * lo);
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
const shapedFor = (/** @type {import('../types/ui-map.js').MapView} */ view, /** @type {import('../types/ui-map.js').MapBox} */ box) => Math.abs(view.w * box.h - view.h * box.w) <= 1e-6 * view.w * box.h;
function refit(/** @type {import('../types/ui-map.js').MapView} */ view, /** @type {import('../types/ui-map.js').MapBox} */ box, /** @type {import('../types/ui-map.js').MapWorld} */ world, /** @type {number} */ minScale, from = /** @type {{ w: number, h: number } | null} */ (null)) {
  const lo = floorScale(world, box, minScale);
  let scale = box.w / view.w;
  if (shapedFor(view, box) && scale >= lo - 1e-9 && scale <= MAX_ZOOM * lo + 1e-9) return clampView(view, world);
  if (from && from.w > 0 && from.h > 0 && shapedFor(view, from)) {
    scale = lo * ((from.w / view.w) / floorScale(world, from, minScale));
  }
  const s = clamp(scale, lo, MAX_ZOOM * lo);
  const w = box.w / s;
  const h = box.h / s;
  return clampView({ x: view.x + view.w / 2 - w / 2, y: view.y + view.h / 2 - h / 2, w, h }, world);
}

// Wires the map in `frame` (.wm-frame, holding svg.world-map and the
// [data-wm-zoom] buttons). Null when there is no map, or it has no size yet.
export function attachMapPan(/** @type {Element | null | undefined} */ frame, { world = WORLD_VIEW, targets = [], focus = null, view = null, onView = () => {} } = /** @type {import('../types/ui-map.js').MapPanOpts} */ ({})) {
  const svg = frame?.querySelector?.('svg.world-map');
  if (!svg) return null;
  const readBox = () => {
    const r = svg.getBoundingClientRect?.();
    if (!(r && r.width > 0 && r.height > 0)) return null;
    const f = flipped();
    return { left: f ? (globalThis.innerWidth ?? 0) - (r.left ?? 0) - r.width : r.left ?? 0, top: f ? (globalThis.innerHeight ?? 0) - (r.top ?? 0) - r.height : r.top ?? 0, w: r.width, h: r.height };
  };
  const box0 = readBox();
  if (!box0) return null;
  // the "where next" ring (src/nextplace.js), drawn here so the start-up download does not carry it
  const next = targets.find((t) => t.next);
  if (next && svg.ownerDocument?.createElementNS) {
    const ring = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'circle');
    ring.setAttribute('class', 'wm-next');
    ring.setAttribute('cx', String(next.x)); ring.setAttribute('cy', String(next.y)); ring.setAttribute('r', String(Math.min(next.r, 110) * 0.92));
    svg.appendChild(ring);
  }
  const minScale = minScaleFor(targets);

  const api = /** @type {import('../types/ui-map.js').MapPanApi} */ ({ view: null, detach });
  const show = (/** @type {import('../types/ui-map.js').MapView} */ v) => {
    api.view = v;
    svg.setAttribute?.('viewBox', viewBoxAttr(v));
  };
  const change = (/** @type {import('../types/ui-map.js').MapView} */ v) => {
    if (same(v, /** @type {NonNullable<typeof api.view>} */ (api.view))) return;
    show(v);
    onView(v);
  };
  const at = focus ?? [ox(world) + world.w / 2, oy(world) + world.h / 2];
  show(finite(view) ? refit(/** @type {import('../types/ui-map.js').MapView} */ (view), box0, world, minScale) : startView(world, box0, at, minScale));

  // Pointers down on the map, by id; the box is read once per gesture.
  const pointers = /** @type {Map<number, { x: number, y: number }>} */ (new Map());
  let box = box0;
  let start = /** @type {{ x: number, y: number } | null} */ (null); // where the first pointer went down
  let dragging = false; // moved past DRAG_PX, or a second finger: not a tap
  let swallow = false; // stop the click that ends a drag
  let pinch = /** @type {{ dist: number, mid: number[] } | null} */ (null); // { dist, mid } of the two fingers at the last move

  const capture = (/** @type {number} */ id) => {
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

  function onDown(/** @type {PointerEvent} */ e) {
    if (e.pointerType === 'mouse' && e.button != null && e.button !== 0) return;
    if (pointers.size === 0) {
      dragging = false;
      swallow = false;
      const was = box;
      box = readBox() ?? box;
      // the box may have changed shape since the last gesture (rotation)
      change(refit(/** @type {NonNullable<typeof api.view>} */ (api.view), box, world, minScale, was));
    }
    pointers.set(e.pointerId, pp(e));
    if (pointers.size === 1) start = pp(e);
    if (pointers.size >= 2) {
      pinch = twoFingers();
      beginDrag();
    }
  }

  function onMove(/** @type {PointerEvent} */ e) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const p = pp(e);
    pointers.set(e.pointerId, p);
    if (pointers.size >= 2) {
      const now = twoFingers();
      if (pinch && pinch.dist > 0 && now.dist > 0) {
        // the board point under the old midpoint follows it to the new one,
        // then the zoom is about the new midpoint
        let v = panView(/** @type {NonNullable<typeof api.view>} */ (api.view), now.mid[0] - pinch.mid[0], now.mid[1] - pinch.mid[1], box, world);
        v = zoomView(v, now.dist / pinch.dist, [now.mid[0] - box.left, now.mid[1] - box.top], box, world, minScale);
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
    change(panView(/** @type {NonNullable<typeof api.view>} */ (api.view), p.x - from.x, p.y - from.y, box, world));
  }

  function onUp(/** @type {PointerEvent} */ e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
  }

  function onCancel(/** @type {PointerEvent} */ e) {
    onUp(e);
    swallow = false; // a cancelled pointer gets no click
  }

  function onClick(/** @type {Event} */ e) {
    if (!swallow) return;
    swallow = false;
    e.preventDefault?.();
    e.stopPropagation?.();
  }

  function onWheel(/** @type {WheelEvent} */ e) {
    if (!e.ctrlKey) return;
    e.preventDefault?.();
    const b = readBox();
    const dy = Number(e.deltaY);
    if (!b || !Number.isFinite(dy) || dy === 0) return;
    change(zoomView(/** @type {NonNullable<typeof api.view>} */ (api.view), Math.exp(-dy * WHEEL_RATE), [pp(e).x - b.left, pp(e).y - b.top], b, world, minScale));
  }

  // One zoom step about the box centre: the zoom buttons and the pad's L1/R1.
  function zoomStep(/** @type {string} */ dir) {
    if (dir !== 'in' && dir !== 'out') return;
    const b = readBox();
    if (!b) return;
    change(zoomView(/** @type {NonNullable<typeof api.view>} */ (api.view), dir === 'in' ? ZOOM_STEP : 1 / ZOOM_STEP, [b.w / 2, b.h / 2], b, world, minScale));
  }

  function onFrameClick(/** @type {import('../types/domevent.js').TargetEvent} */ e) {
    const btn = /** @type {HTMLElement | null | undefined} */ (e.target?.closest?.('[data-wm-zoom]'));
    if (!btn) return;
    zoomStep(/** @type {string} */ (btn.dataset?.wmZoom ?? btn.getAttribute?.('data-wm-zoom')));
  }

  // The pad: scrollBy-like (a positive dx moves the view right), clamped to
  // the world; scale() is screen px per board unit, for callers that think in
  // board units.
  api.pan = (/** @type {number} */ dxPx, /** @type {number} */ dyPx) => {
    const b = readBox() ?? box;
    const scale = b.w / /** @type {NonNullable<typeof api.view>} */ (api.view).w;
    change(clampView({ x: /** @type {NonNullable<typeof api.view>} */ (api.view).x + dxPx / scale, y: /** @type {NonNullable<typeof api.view>} */ (api.view).y + dyPx / scale, w: /** @type {NonNullable<typeof api.view>} */ (api.view).w, h: /** @type {NonNullable<typeof api.view>} */ (api.view).h }, world));
  };
  api.zoom = zoomStep;
  api.scale = () => (readBox() ?? box).w / /** @type {NonNullable<typeof api.view>} */ (api.view).w;

  // :focus-visible where the browser knows it; an older one that throws on
  // it counts every focus as visible.
  const focusVisible = (/** @type {Element} */ el) => {
    if (typeof el.matches !== 'function') return true;
    try { return el.matches(':focus-visible'); } catch { return true; }
  };

  // A place reached by keyboard but off-screen: centre the view on it. Not
  // for a press: a mouse focuses the place mid-press, and moving the view
  // then would slide the place from under the pointer and lose the click.
  function onFocusIn(/** @type {import('../types/domevent.js').TargetEvent} */ e) {
    if (pointers.size > 0) return;
    const el = /** @type {HTMLElement | null | undefined} */ (e.target?.closest?.('[data-dr-map-place]'));
    if (!el || !focusVisible(el)) return;
    const x = Number(el.dataset?.x ?? el.getAttribute?.('data-x'));
    const y = Number(el.dataset?.y ?? el.getAttribute?.('data-y'));
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const v = api.view;
    if (x >= /** @type {NonNullable<typeof v>} */ (v).x && x <= /** @type {NonNullable<typeof v>} */ (v).x + /** @type {NonNullable<typeof v>} */ (v).w && y >= /** @type {NonNullable<typeof v>} */ (v).y && y <= /** @type {NonNullable<typeof v>} */ (v).y + /** @type {NonNullable<typeof v>} */ (v).h) return;
    change(clampView({ x: x - /** @type {NonNullable<typeof v>} */ (v).w / 2, y: y - /** @type {NonNullable<typeof v>} */ (v).h / 2, w: /** @type {NonNullable<typeof v>} */ (v).w, h: /** @type {NonNullable<typeof v>} */ (v).h }, world));
  }

  const WHEEL_OPTS = { passive: false };
  const CAPTURE = { capture: true };
  const listeners = /** @type {[Element, string, EventListener, AddEventListenerOptions | undefined][]} */ ([
    [svg, 'pointerdown', onDown, undefined],
    [svg, 'pointermove', onMove, undefined],
    [svg, 'pointerup', onUp, undefined],
    [svg, 'pointercancel', onCancel, undefined],
    [svg, 'click', onClick, CAPTURE],
    [svg, 'wheel', onWheel, WHEEL_OPTS],
    [frame, 'click', onFrameClick, undefined],
    [frame, 'focusin', onFocusIn, undefined],
  ]);
  for (const [el, type, fn, opts] of listeners) el.addEventListener?.(type, fn, opts);

  // A rotated phone or iPad: refit the view to the new box, so the floor
  // (44 px targets) and the pan math hold before the next render, at the
  // zoom she had.
  function onResize() {
    const b = readBox();
    if (!b || (b.w === box.w && b.h === box.h)) return;
    const was = box;
    box = { ...b };
    change(refit(/** @type {NonNullable<typeof api.view>} */ (api.view), b, world, minScale, was));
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
