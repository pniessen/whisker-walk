// Every hand on the world map: pointers, the wheel and the right button (through the gesture reader, gestures.js), the held
// arrow keys, the camera keys (zoom, tilt, back to the cat), Space to grab the map, the game pad, and a pad's or Tab's hop onto a place. What comes of it goes to the walker, the
// camera and the controller (index.js) through the callbacks here.
import { createGestures, wheelIntent, keyIntent } from './gestures.js';
import { stickToMove } from '../gamepadinput.js';
import { tripToPoint } from './model.js';
import { TAP_SNAP } from './graph.js';
import { createArrows } from './arrows.js';
/** @typedef {import('./gestures.js').Intent} Intent */

let lazy = /** @type {typeof import('./padmap.js') | null} */ (null), asked = false; // the pad's own map (padmap.js, padjoin.js), fetched when any pad is first seen: the map's own chunk stays small
const padsIn = () => { try { return [...(globalThis.navigator?.getGamepads?.() ?? [])].filter((p) => p?.connected); } catch { return []; } };
/** Every standard game pad plugged in, as one (padjoin.js), or null; `odd` when only a pad the map cannot read is. Until that file is here, the first standard pad. */
function standardPads() {
  if (lazy) return lazy.standardPads();
  const all = padsIn();
  if (all.length && !asked) { asked = true; import('./padmap.js').then((m) => { lazy = m; }, () => { asked = false; }); }
  return { pad: all.find((p) => p?.mapping === 'standard') ?? null, odd: false };
}

const FIRM = 0.6; // with a card up, the stick must mean it: a thumb letting go (the stick springs past its middle) does not walk her off and shut the card

/** The hand on the map this frame: held arrows, the pad's left stick, or a drag. The strongest wins. */
function handPush(/** @type {ReturnType<typeof createArrows>} */ arrows, /** @type {{ x: number, z: number, mag: number } | null} */ drag, /** @type {number} */ dt, /** @type {number} */ least, padOwns = false) {
  const { keys: held, secs: keySecs } = arrows.frame(dt);
  let secs = held.size ? keySecs : dt;
  let dx = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
  let dz = (held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0);
  let mag = dx || dz ? 1 : 0;
  if (mag) { const n = Math.hypot(dx, dz); dx /= n; dz /= n; }
  if (drag && drag.mag > mag) { ({ x: dx, z: dz, mag } = drag); secs = dt; }
  const pad = padOwns ? null : standardPads().pad; // (a pad that owns the map goes place to place: padmap.js)
  if (pad) { const s = stickToMove(pad.axes[0], pad.axes[1]); if (s.mag > mag && s.mag >= least) { ({ x: dx, z: dz, mag } = s); secs = dt; } }
  return { dx, dz, mag, secs };
}

/**
 * The map's own events: pointers, the wheel and the right button go through the gesture reader (gestures.js) to `apply`.
 * @param {HTMLElement} view @param {ReturnType<typeof createGestures>} gestures
 * @param {(list: Intent[]) => void} apply @param {() => boolean} canWheel @param {() => boolean} [grabbing] Space is held
 */
export function listenView(view, gestures, apply, canWheel, grabbing = () => false) {
  const point = (/** @type {PointerEvent} */ ev) => { const r = view.getBoundingClientRect(); return { id: ev.pointerId, x: ev.clientX - r.left, y: ev.clientY - r.top, type: ev.pointerType, button: ev.button, grab: grabbing() }; };
  let scrolledAt = -Infinity; // the last trackpad scroll (the events' own clock)
  const onStop = (/** @type {Event} */ ev) => !!(/** @type {Element | null} */ (ev.target))?.closest?.('[data-wwm-stop], [data-wwm-region]');
  const capture = (/** @type {PointerEvent} */ ev) => { try { view.setPointerCapture?.(ev.pointerId); } catch { /* a nicety */ } };
  view.addEventListener('pointerdown', (ev) => {
    const p = point(ev);
    if (onStop(ev) && gestures.mode === 'none' && !p.grab) return; // a place's own button
    if (p.type === 'mouse' && (p.button > 0 || p.grab)) capture(ev);
    apply(gestures.down(p));
  });
  view.addEventListener('pointermove', (ev) => { const out = gestures.move(point(ev)); if (out.some((i) => i.walk)) capture(ev); apply(out); });
  view.addEventListener('pointerup', (ev) => { const out = gestures.up(point(ev)); apply(onStop(ev) ? out.filter((i) => !i.tap) : out); });
  view.addEventListener('pointercancel', (ev) => apply(gestures.cancel(ev.pointerId)));
  view.addEventListener('wheel', (ev) => {
    const it = canWheel() ? wheelIntent(ev, ev.timeStamp - scrolledAt < 150) : null;
    if (!it) return;
    if (it.pan) scrolledAt = ev.timeStamp;
    ev.preventDefault();
    apply([it]);
  }, { passive: false });
  view.addEventListener('scroll', () => { if (view.scrollTop || view.scrollLeft) view.scrollTop = view.scrollLeft = 0; }); // the map's frame never scrolls: a focused name past its edge would drag the map away (older browsers, without overflow: clip)
  view.addEventListener('contextmenu', (ev) => ev.preventDefault()); // the right button looks around
}

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * @param {{
 *   root: HTMLElement, view: HTMLElement, doc: Document,
 *   getScene: () => ReturnType<typeof import('./scene.js').createWorldScene> | null,
 *   getModel: () => ReturnType<typeof import('./model.js').walkMapModel>,
 *   walker: ReturnType<typeof import('./walker.js').createWalker>,
 *   attached: () => boolean, listOpen: () => boolean, cardOpen: () => boolean, closeCard: () => unknown,
 *   forget: () => void,
 *   go: (trip: ReturnType<typeof tripToPoint>, place?: string) => unknown, visit: (id: string, hop?: boolean) => void,
 *   intents: (list: Intent[]) => void,
 *   redraw: () => void }} o `forget`: the place she was sent to no longer counts (a hand took over)
 */
export function createMapInput({ root, view, doc, getScene, getModel, walker, attached, listOpen, cardOpen, closeCard, forget, go, visit, intents, redraw }) {
  const gestures = createGestures();
  const arrows = createArrows(); // arrow keys held now
  let drag = /** @type {{ x: number, z: number, mag: number } | null} */ (null); // a mouse's left button dragging on the map: a stick (a finger looks around)
  let focused = /** @type {string | null} */ (null); // the place's name that had the focus last
  let grab = false, over = false; // Space is held (a left drag looks around); the mouse is over the map
  const setGrab = (/** @type {boolean} */ on) => { grab = on; view.classList?.toggle('grab', on); };
  let padmap = /** @type {ReturnType<typeof import('./padmap.js').createPadMap> | null} */ (null); // the pad's own map, made when a standard pad is first seen
  const padOwns = () => !!padmap && root.hasAttribute('data-pad-own');

  /** Carry out what a hand means (gestures.js): walk her, tap to travel, or move the camera. */
  function apply(/** @type {Intent[]} */ list) {
    if (list.length) intents(list);
    for (const it of list) {
      if (it.stop) walker.cancel(); // any input stops her
      if ('walk' in it) drag = it.walk ?? null;
      const scene = getScene();
      if (it.tap && scene) {
        const hit = scene.tap?.(it.tap.x, it.tap.y); // the style's own (a die rolls; a token is its place)
        if (hit) { if (hit !== 'dice') visit(hit); redraw(); continue; }
        const g = scene.pick(it.tap.x, it.tap.y);
        if (g) go(tripToPoint(getModel(), walker.pos, g.x, g.z, TAP_SNAP));
      }
      const now = getScene();
      if (!now || listOpen()) continue;
      if (it.pan) now.cam.panPx(it.pan.dx, it.pan.dy, view.clientHeight || 1);
      if (it.zoom) now.cam.zoomBy(it.zoom, !it.smooth);
      if (it.tilt) now.cam.tiltBy(it.tilt, !it.smooth);
      if (it.home) now.cam.backToCat();
      redraw();
    }
  }
  /** Her walking by hand, this frame. */
  function steer(/** @type {number} */ dt) {
    if (listOpen()) { walker.drive(0, 0, 0, dt); return; }
    const { dx, dz, mag, secs } = handPush(arrows, drag, dt, cardOpen() ? FIRM : 0, padOwns());
    if (mag > 0 && walker.cancel()) forget(); // a hand on the map ends a walk she was sent on
    const [mx, mz] = getScene()?.steer?.(dx, dz) ?? [dx, dz]; // (the screen's directions on the map)
    if (walker.drive(mx, mz, mag, secs)) { if (cardOpen() && !walker.pos.node) closeCard(); redraw(); }
  }
  /** The pad's camera (right stick, triggers, shoulders), and her walking pulling the view back to her. */
  function lookAround(/** @type {number} */ dt) {
    const { pad, odd } = standardPads();
    lazy?.oddHint(root, odd); // (a pad the browser cannot read: one friendly line, not silence)
    if (pad && lazy && !padmap) try { padmap = lazy.createPadMap({ root, doc, getScene, getModel, walker, listOpen, cardOpen, closeCard, go, visit, apply }); } catch { lazy = null; } // (a map without a page to draw on keeps the pad as before)
    const looking = (pad && padmap?.frame(pad, dt)) || ['mouse', 'pan', 'pinch', 'tilt'].includes(gestures.mode); // a hand is moving the view, so her walking does not pull it back yet
    const scene = getScene();
    if (scene && walker.moving && !looking && (scene.cam.pan.x || scene.cam.pan.z)) scene.cam.backToCat();
  }

  listenView(view, gestures, apply, () => !!getScene() && !listOpen(), () => grab);
  view.addEventListener('pointerenter', (ev) => { over = ev.pointerType === 'mouse'; });
  view.addEventListener('pointerleave', () => { over = false; });
  // the pad's hop (or a keyboard Tab) to a place walks her there; the focus stays on the place, so the next hop works
  root.addEventListener('focusin', (ev) => {
    const t = /** @type {Element | null} */ (ev.target)?.closest?.('[data-wwm-stop]');
    if (!t) return;
    focused = t.getAttribute('data-wwm-stop');
    if (t.hasAttribute('data-quiet')) return; // focus put back by the code (card.js), not a Tab or a hop
    const padded = doc.body?.classList?.contains('pad-focus');
    let visible = false;
    try { visible = !!t.matches(':focus-visible'); } catch { /* old engine */ }
    if (padded || visible) visit(/** @type {string} */ (focused), true);
  });
  const keyOk = (/** @type {KeyboardEvent} */ ev, any = false) => {
    if (!attached() || !getScene() || ev.altKey || ev.ctrlKey || ev.metaKey || !(any || Object.hasOwn(ARROWS, ev.key))) return false;
    const tag = /** @type {Element | null} */ (ev.target)?.tagName?.toLowerCase();
    return !(tag === 'input' || tag === 'textarea' || tag === 'select' || listOpen());
  };
  // the arrows are held: she walks while they are down (the frame reads the set), and stops where she is when they are let go
  const onKey = (/** @type {KeyboardEvent} */ ev) => {
    const cam = keyIntent(ev.key); // zoom, tilt, back to the cat
    if (cam && keyOk(ev, true)) { ev.preventDefault(); apply([cam]); return; }
    if (ev.key === ' ' && keyOk(ev, true)) { // a button keeps its own Space unless the mouse is on the map
      if (!over && /** @type {Element | null} */ (ev.target)?.tagName?.toLowerCase() === 'button') return;
      ev.preventDefault(); setGrab(true); return;
    }
    if (!keyOk(ev)) return;
    ev.preventDefault();
    if (!arrows.has(ev.key)) { walker.cancel(); forget(); }
    arrows.press(ev.key, !!walker.pos.node);
  };
  const onKeyUp = (/** @type {KeyboardEvent} */ ev) => {
    if (ev.key === ' ' && grab) { ev.preventDefault?.(); setGrab(false); }
    arrows.release(ev.key);
  };
  /** Every hand let go. */
  const release = () => { arrows.clear(); drag = null; setGrab(false); gestures.reset(); if (padmap) root.removeAttribute('data-pad-own'); }; // (the map put away hands the pad back: gamepad.js)
  const onShow = () => redraw(); // (a page put away may come back with its picture gone: draw it again)
  doc.addEventListener('keydown', onKey);
  doc.addEventListener('keyup', onKeyUp);
  doc.addEventListener('visibilitychange', onShow);
  globalThis.addEventListener?.('blur', release);

  return {
    release,
    /** An on-screen button's intent, carried out as a key's is. */
    act(/** @type {Intent} */ it) { if (attached() && getScene() && !listOpen()) apply([it]); },
    get focused() { return focused; },
    /** The hand's part of a frame. */
    frame(/** @type {number} */ dt) { steer(dt); lookAround(dt); },
    dispose() {
      padmap?.dispose();
      doc.removeEventListener('keydown', onKey);
      doc.removeEventListener('keyup', onKeyUp);
      doc.removeEventListener('visibilitychange', onShow);
      globalThis.removeEventListener?.('blur', release);
    },
  };
}
