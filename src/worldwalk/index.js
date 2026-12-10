// Change place as a small world you walk (docs/research/walkable-world-map-2026-12.md, option B; the owner's decisions of
// 2026-12-06). A lazy chunk: it loads only when the sheet opens. The cat stands at the last place; a tap on a place or a path
// walks her there by herself (any input stops her); the arrow keys and the pad step along the roads; standing beside a
// place shows its picture card with Go. A place she cannot enter yet is visible behind a gate on its road. The LIST button is
// every place to tap straight in. "Go" is today's own button (data-dr-place), so a pick goes through the same code.
import { phrase } from '../clanphrases.js';
import { animateCat } from '../cat/animator.js';
import { walkMapModel, tripTo, tripToPoint } from './model.js';
import { stopHtml, barHtml, cardHtml, listHtml } from './views.js';
import { TAP_SNAP } from './graph.js';
import { createWalker } from './walker.js';
import { createGestures, wheelIntent, keyIntent, padCamera } from './gestures.js';
import { stickToMove } from '../gamepadinput.js';
import { createWorldScene } from './scene.js';
import { buildCat } from '../cat/model.js';
import { CATALOG } from '../progression.js';
import { buildDressingModel } from '../ui/dressingroom.js';
import { thumbUrl } from './thumbs.js';
import { themeCue } from '../music.js';
import './worldwalk.css';

/** @typedef {import('../types/save.js').State} State */

const stopOfNode = (/** @type {string | null} */ node) => (node ? node.replace(/#gate$/, '') : null);

/** The first standard game pad, or null. */
function standardPad() {
  try { return [...(globalThis.navigator?.getGamepads?.() ?? [])].find((p) => p?.connected && p.mapping === 'standard') ?? null; } catch { return null; }
}

/** The hand on the map this frame: held arrows, the pad's left stick, or a drag. The strongest wins. */
function handPush(/** @type {Set<string>} */ held, /** @type {{ x: number, z: number, mag: number } | null} */ drag) {
  let dx = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
  let dz = (held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0);
  let mag = dx || dz ? 1 : 0;
  if (mag) { const n = Math.hypot(dx, dz); dx /= n; dz /= n; }
  if (drag && drag.mag > mag) ({ x: dx, z: dz, mag } = drag);
  const pad = standardPad();
  if (pad) { const s = stickToMove(pad.axes[0], pad.axes[1]); if (s.mag > mag) ({ x: dx, z: dz, mag } = s); }
  return { dx, dz, mag };
}

/** Each place's name over the picture, where the scene shows it (its plaza, or the style's anchor); crowded ones sorted out. */
function placeStops(/** @type {ReturnType<typeof createWorldScene>} */ scene, /** @type {ReturnType<typeof walkMapModel>['stops']} */ stops, /** @type {HTMLElement} */ stopsEl) {
  const crowd = []; // (a style that sorts out crowded names: style.declutter, the board's)
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (stopsEl.querySelectorAll('[data-wwm-stop]'))) {
    const s = stops.find((x) => x.id === b.getAttribute('data-wwm-stop'));
    if (!s) continue;
    const a = scene.anchor(s) ?? { x: s.x, z: s.z, h: s.h + 1.5 }, p = scene.project(a.x, a.z, a.h);
    if (!p) { b.style.visibility = 'hidden'; continue; }
    b.style.visibility = 'visible';
    b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    if (scene.style?.declutter) crowd.push({ el: b, s, x: p.x, y: p.y });
  }
  if (crowd.length) scene.style?.declutter?.(crowd);
}

/**
 * The map's own events: pointers, the wheel and the right button go through the gesture reader (gestures.js) to `apply`.
 * @param {HTMLElement} view @param {ReturnType<typeof createGestures>} gestures
 * @param {(list: import('./gestures.js').Intent[]) => void} apply @param {() => boolean} canWheel
 */
function listenView(view, gestures, apply, canWheel) {
  const point = (/** @type {PointerEvent} */ ev) => { const r = view.getBoundingClientRect(); return { id: ev.pointerId, x: ev.clientX - r.left, y: ev.clientY - r.top, type: ev.pointerType, button: ev.button }; };
  const onStop = (/** @type {Event} */ ev) => !!(/** @type {Element | null} */ (ev.target))?.closest?.('[data-wwm-stop]');
  const capture = (/** @type {PointerEvent} */ ev) => { try { view.setPointerCapture?.(ev.pointerId); } catch { /* a nicety */ } };
  view.addEventListener('pointerdown', (ev) => {
    if (onStop(ev) && gestures.mode === 'none') return; // a place's own button
    const p = point(ev);
    if (p.type === 'mouse' && p.button > 0) capture(ev);
    apply(gestures.down(p));
  });
  view.addEventListener('pointermove', (ev) => { const out = gestures.move(point(ev)); if (out.some((i) => i.walk)) capture(ev); apply(out); });
  view.addEventListener('pointerup', (ev) => { const out = gestures.up(point(ev)); apply(onStop(ev) ? out.filter((i) => !i.tap) : out); });
  view.addEventListener('pointercancel', (ev) => apply(gestures.cancel(ev.pointerId)));
  view.addEventListener('wheel', (ev) => { const it = canWheel() ? wheelIntent(ev) : null; if (it) { ev.preventDefault(); apply([it]); } }, { passive: false });
  view.addEventListener('contextmenu', (ev) => ev.preventDefault()); // the right button looks around
}

/**
 * @param {{ state: any, catalog: any, getIsTouch?: () => boolean, reduced?: () => boolean, makeCat?: () => any, picture?: (id: string) => string,
 *   createScene?: typeof createWorldScene, raf?: (cb: (t: number) => void) => number, caf?: (id: number) => void, doc?: Document }} deps
 */
export function createWalkMap(deps) {
  const doc = deps.doc ?? document;
  const raf = deps.raf ?? ((cb) => requestAnimationFrame(cb));
  const caf = deps.caf ?? ((id) => cancelAnimationFrame(id));
  const isTouch = () => !!deps.getIsTouch?.();
  const reducedNow = () => !!deps.reduced?.();
  const picture = deps.picture ?? (() => '');
  let state = deps.state;
  const catalog = deps.catalog;
  let model = walkMapModel(state, catalog, { touch: isTouch() });
  let reduced = reducedNow();
  let layers = /** @type {('card' | 'list')[]} */ ([]);
  let cardId = /** @type {string | null} */ (null);
  let listOpen = false;
  let focusedStop = /** @type {string | null} */ (null);
  let quietFocus = false; // focus put back on a place by the code (not a Tab or the pad's hop): it must not walk her there
  let wanted = /** @type {string | null} */ (null); // the place she was sent to, which the card shows when the roads end short of it
  let attached = false;
  let rafId = 0;
  let last = 0;
  let lastRender = 0;
  let dirty = true;
  let scene = /** @type {ReturnType<typeof createWorldScene> | null} */ (null);
  let sceneFailed = false;
  let ro = /** @type {ResizeObserver | null} */ (null);
  const gestures = createGestures();
  let looking = false; // a hand is moving the view this frame, so her walking does not pull it back yet
  let barSig = '';
  const held = new Set(); // arrow keys held now
  let drag = /** @type {{ x: number, z: number, mag: number } | null} */ (null); // a finger or a mouse dragging on the map: a stick

  const walker = createWalker({ model, reduced, onArrive: (node) => { dirty = true; const id = wanted ?? stopOfNode(node); wanted = null; if (id) showCard(id); } });

  const { root, view, stopsEl, barEl, hintEl, cardSlot, listSlot } = buildRoot(doc);

  // ---- the page's pieces (views.js draws them) ---------------------------------------------------------------------
  function drawStops() { stopsEl.innerHTML = model.stops.map((s) => stopHtml(s)).join(''); dirty = true; positionStops(); }
  function drawBar() { barSig = `${!!scene?.overview}|${!!scene?.cam.panned}`; barEl.innerHTML = barHtml({ listOpen, whole: !!scene?.overview, hasScene: !!scene, back: !!scene?.cam.panned }); }
  function drawHint() { hintEl.textContent = sceneFailed ? phrase('wwm.nopicture') : phrase(isTouch() ? 'wwm.hint.touch' : 'wwm.hint.keys'); }
  function paintLayers() {
    cardSlot.innerHTML = cardId ? cardHtml(model, state, cardId, picture) : '';
    listSlot.innerHTML = listOpen ? listHtml(model) : '';
    root.classList.toggle('has-card', !!cardId);
    root.classList.toggle('has-list', listOpen);
    drawBar();
  }
  function showCard(/** @type {string} */ id) {
    if (!model.stops.some((s) => s.id === id)) return;
    const keyboard = !doc.activeElement || doc.activeElement === doc.body || root.contains(doc.activeElement); // not stolen from another page
    cardId = id;
    layers = layers.filter((l) => l !== 'card');
    layers.push('card');
    paintLayers();
    if (keyboard) focusEl(cardSlot.querySelector('.wwm-go, .wwm-x'));
  }
  function closeCard() {
    if (!cardId) return false;
    const was = cardId, inside = cardSlot.contains(doc.activeElement);
    cardId = null; layers = layers.filter((l) => l !== 'card'); paintLayers();
    if (inside) { // focus does not fall to the page; the place's own button takes it back without sending her there again
      quietFocus = true;
      focusEl(stopsEl.querySelector('[data-wwm-stop="' + CSS.escape(was) + '"]') ?? barEl.querySelector('button'));
      quietFocus = false;
    }
    return true;
  }
  function focusEl(/** @type {Element | null} */ el) { try { /** @type {HTMLElement | null} */ (el)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ } }
  function setList(/** @type {boolean} */ on) {
    if (on === listOpen) return;
    listOpen = on;
    if (on) { cardId = null; layers = layers.filter((l) => l !== 'card'); }
    layers = layers.filter((l) => l !== 'list');
    if (on) layers.push('list');
    paintLayers();
    const target = on ? listSlot.querySelector('.wwm-row.here, .wwm-row') : barEl.querySelector('[data-wwm-list]');
    focusEl(target);
  }

  // ---- walking -----------------------------------------------------------------------------------------------------
  function go(/** @type {ReturnType<typeof tripTo> | ReturnType<typeof tripToPoint>} */ trip, place = /** @type {string | null} */ (null)) {
    if (!trip) return false;
    wanted = place;
    closeCard();
    walker.walk(trip);
    dirty = true;
    return true;
  }
  /** Walk to a place; already standing there, show its card. */
  function visit(/** @type {string} */ id) {
    walker.cancel();
    if (!go(tripTo(model, walker.pos, id), id)) showCard(id); // (no walk: she is there, or no road goes nearer)
  }

  // ---- the picture --------------------------------------------------------------------------------------------------
  function positionStops() { if (scene) placeStops(scene, model.stops, stopsEl); }
  function applyCat() {
    scene?.putCat(walker.x, walker.z, walker.h, walker.yaw);
    scene?.follow(walker.x, walker.z, walker.h);
  }
  function steer(/** @type {number} */ dt) {
    if (listOpen) { walker.drive(0, 0, 0, dt); return; }
    const { dx, dz, mag } = handPush(held, drag);
    if (mag > 0 && walker.cancel()) wanted = null; // a hand on the map ends a walk she was sent on
    const [mx, mz] = scene?.steer?.(dx, dz) ?? [dx, dz]; // (the screen's directions on the map)
    if (walker.drive(mx, mz, mag, dt)) { if (cardId && !walker.pos.node) closeCard(); dirty = true; }
  }
  function frame(/** @type {number} */ ts) {
    rafId = 0;
    if (!attached) return;
    const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
    last = ts;
    if (scene) {
      steer(dt);
      lookAround(dt);
      walker.tick(dt);
      applyCat();
      const cat = scene.catObject;
      if (cat?.userData?.parts) {
        try { animateCat(cat, walker.moving ? 'follow' : 'requestPet', ts / 1000, walker.moving ? 4 : 0, reduced); } catch { /* a cat that cannot pose still stands */ }
      }
      const moved = scene.step(dt);
      if (`${scene.overview}|${scene.cam.panned}` !== barSig) drawBar(); // the whole-map and back-to-cat buttons follow the camera
      if (moved || walker.moving || dirty) positionStops();
      const idle = !walker.moving && !moved && !dirty;
      if (!idle || ts - lastRender > (reduced ? 1000 : 66)) { scene.render(ts / 1000); lastRender = ts; }
      dirty = false;
    }
    rafId = raf(frame);
  }
  function startLoop() { if (!rafId && attached) { last = 0; rafId = raf(frame); } }
  function stopLoop() { if (rafId) caf(rafId); rafId = 0; }

  function makeScene() {
    if (scene || sceneFailed) return;
    try {
      scene = (deps.createScene ?? createWorldScene)({ reduced });
      view.prepend(scene.canvas);
      scene.canvas.className = 'wwm-canvas';
      scene.canvas.setAttribute('aria-hidden', 'true'); // the place buttons and the list are the map for a screen reader
      if (scene.style?.className) root.classList.add(scene.style.className);
      scene.canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault?.(); loseScene(); });
      scene.setModel(model);
      const cat = deps.makeCat?.() ?? null;
      if (cat) scene.setCat(cat);
      resize();
      applyCat();
      scene.camera.updateMatrixWorld();
    } catch (err) {
      console.warn('Whisker Walk: the world map picture could not start', err);
      loseScene();
    }
  }
  function loseScene() {
    sceneFailed = true;
    try { scene?.dispose(); } catch { /* gone */ }
    scene?.canvas?.remove?.();
    scene = null;
    root.classList.add('no-picture');
    drawHint(); drawBar();
    setList(true); // the list is the whole map then
  }
  function resize() {
    if (!scene) return;
    const r = view.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    scene.resize(r.width, r.height);
    applyCat();
    dirty = true;
    positionStops();
  }

  // ---- input --------------------------------------------------------------------------------------------------------
  /** Carry out what a hand means (gestures.js): walk her, tap to travel, or move the camera. */
  function apply(/** @type {import('./gestures.js').Intent[]} */ list) {
    for (const it of list) {
      if (it.stop) walker.cancel(); // any input stops her
      if ('walk' in it) drag = it.walk ?? null;
      if (it.tap && scene) {
        const hit = scene.tap?.(it.tap.x, it.tap.y); // the style's own (a die rolls; a token is its place)
        if (hit) { if (hit !== 'dice') visit(hit); dirty = true; continue; }
        const g = scene.pick(it.tap.x, it.tap.y);
        if (g) go(tripToPoint(model, walker.pos, g.x, g.z, TAP_SNAP));
      }
      if (!scene || listOpen) continue;
      if (it.pan) scene.cam.panPx(it.pan.dx, it.pan.dy, view.clientHeight || 1);
      if (it.zoom) scene.cam.zoomBy(it.zoom, !it.smooth);
      if (it.tilt) scene.cam.tiltBy(it.tilt, !it.smooth);
      dirty = true;
    }
  }
  /** The pad's camera (right stick, triggers, shoulders), and her walking pulling the view back to her. */
  function lookAround(/** @type {number} */ dt) {
    const cam = listOpen || !scene ? null : padCamera(standardPad(), dt);
    if (cam) apply([{ ...(cam.pan ? { pan: cam.pan } : {}), zoom: cam.zoom, tilt: cam.tilt }]);
    looking = !!cam?.pan || ['mouse', 'pinch', 'tilt'].includes(gestures.mode);
    if (scene && walker.moving && !looking && (scene.cam.pan.x || scene.cam.pan.z)) scene.cam.backToCat();
  }
  listenView(view, gestures, apply, () => !!scene && !listOpen);
  root.addEventListener('click', (ev) => {
    const t = /** @type {Element | null} */ (ev.target)?.closest?.('button');
    if (!t) return;
    if (t.hasAttribute('data-wwm-stop')) { visit(/** @type {string} */ (t.getAttribute('data-wwm-stop'))); return; }
    if (t.hasAttribute('data-wwm-close')) { closeCard(); return; }
    if (t.hasAttribute('data-wwm-list')) { setList(!listOpen); return; }
    if (t.hasAttribute('data-wwm-list-close')) { setList(false); return; }
    if (t.hasAttribute('data-wwm-back')) { scene?.cam.backToCat(); dirty = true; return; }
    if (t.hasAttribute('data-wwm-whole')) { closeCard(); scene?.setOverview(!scene.overview); scene?.follow(walker.x, walker.z, walker.h); drawBar(); dirty = true; return; }
    if (t.hasAttribute('data-wwm-show')) { const id = /** @type {string} */ (t.getAttribute('data-wwm-show')); setList(false); visit(id); showCard(id); }
  });
  // the pad's hop (or a keyboard Tab) to a place walks her there
  root.addEventListener('focusin', (ev) => {
    const t = /** @type {Element | null} */ (ev.target)?.closest?.('[data-wwm-stop]');
    if (!t) return;
    focusedStop = t.getAttribute('data-wwm-stop');
    if (quietFocus) return;
    const padded = doc.body?.classList?.contains('pad-focus');
    let visible = false;
    try { visible = !!t.matches(':focus-visible'); } catch { /* old engine */ }
    if (padded || visible) visit(/** @type {string} */ (focusedStop));
  });
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const keyOk = (/** @type {KeyboardEvent} */ ev, any = false) => {
    if (!attached || !scene || ev.altKey || ev.ctrlKey || ev.metaKey || !(any || Object.hasOwn(ARROWS, ev.key))) return false;
    const tag = /** @type {Element | null} */ (ev.target)?.tagName?.toLowerCase();
    return !(tag === 'input' || tag === 'textarea' || tag === 'select' || listOpen);
  };
  // the arrows are held: she walks while they are down (the frame reads the set), and stops where she is when they are let go
  const onKey = (/** @type {KeyboardEvent} */ ev) => {
    const zoom = keyIntent(ev.key); // + or = in, - out
    if (zoom && keyOk(ev, true)) { ev.preventDefault(); apply([zoom]); return; }
    if (!keyOk(ev)) return;
    ev.preventDefault();
    if (!held.has(ev.key)) { walker.cancel(); wanted = null; }
    held.add(ev.key);
  };
  const onKeyUp = (/** @type {KeyboardEvent} */ ev) => { held.delete(ev.key); };
  const onBlur = () => { held.clear(); drag = null; gestures.reset(); };
  doc.addEventListener('keydown', onKey);
  doc.addEventListener('keyup', onKeyUp);
  globalThis.addEventListener?.('blur', onBlur);

  // ---- the controller ----------------------------------------------------------------------------------------------
  const api = {
    root,
    get model() { return model; },
    get walker() { return walker; },
    get card() { return cardId; },
    get listOpen() { return listOpen; },
    /** Put the map into a fresh frame (the sheet is drawn again each time something changes). */
    attach(/** @type {Element} */ host) {
      host.replaceChildren(root);
      attached = true;
      reduced = reducedNow(); scene?.cam.setReduced(reduced);
      drawHint();
      if (!stopsEl.childElementCount) drawStops();
      makeScene();
      if (!scene && !sceneFailed) { /* no size yet */ }
      paintLayers();
      resize();
      if (!ro && typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => resize()); ro.observe(view); }
      if (focusedStop) {
        try { /** @type {HTMLElement | null} */ (stopsEl.querySelector(`[data-wwm-stop="${CSS.escape(focusedStop)}"]`))?.focus?.({ preventScroll: true }); } catch { /* nicety */ }
      }
      startLoop();
    },
    /** The sheet was drawn over: stop drawing, keep everything. */
    detach() { attached = false; held.clear(); drag = null; gestures.reset(); stopLoop(); },
    /** The save changed (a gate opened, paws were spent): draw it again, the cat where she was. */
    update(/** @type {State} */ next) {
      state = next;
      model = walkMapModel(state, catalog, { touch: isTouch() });
      walker.setModel(model);
      scene?.setModel(model);
      drawStops();
      if (cardId && !model.stops.some((s) => s.id === cardId)) cardId = null;
      paintLayers();
      dirty = true;
    },
    /** Layers over the map (a card, the list), for the sheet's back button. */
    depth() { return layers.length; },
    back() {
      const top = layers[layers.length - 1];
      if (top === 'list') { setList(false); return true; }
      if (top === 'card') return closeCard();
      return false;
    },
    visit,
    dispose() {
      attached = false; stopLoop();
      doc.removeEventListener('keydown', onKey);
      doc.removeEventListener('keyup', onKeyUp);
      globalThis.removeEventListener?.('blur', onBlur);
      ro?.disconnect(); ro = null;
      try { scene?.dispose(); } catch { /* gone */ }
      scene = null;
      root.remove();
    },
  };
  return api;
}

/** The cat on the map: the one she is walking as, built as the dressing room builds her. */
export function heroCat(/** @type {State} */ state, /** @type {typeof CATALOG} */ catalog) {
  const m = buildDressingModel(state, catalog, {});
  return buildCat(m.hero.breed, Object.fromEntries(m.slots.map((x) => [x.slot, x.itemId])), m.hero.look ? { look: m.hero.look } : undefined);
}

/**
 * The keeper for the life of the Change place sheet: the home screen draws its page again on every change, which drops the
 * frame the map stands in. The map is kept and put into the fresh frame (mount), and let go when the sheet is left (drop).
 * @param {{ root: ParentNode, getState: () => unknown, getIsTouch: () => boolean, reduced: () => boolean, live: () => boolean,
 *   style?: () => string, sound?: (kind: string) => void }} o the map's style ('board': board-game, else today's) and a sound to play
 */
export function createDoor({ root, getState, getIsTouch, reduced, live, style, sound }) {
  /** @type {ReturnType<typeof createWalkMap> | null} */
  let map = null;
  let loading = false;
  const host = () => root.querySelector('[data-wwm-host]');
  return {
    mount() {
      const h = host();
      if (!h) return;
      themeCue('quiet'); if (map) { map.update(/** @type {State} */ (getState())); map.attach(h); return; }
      if (loading) return;
      const make = (/** @type {typeof createWorldScene | undefined} */ createScene) => {
        loading = false; const at = host();
        if (map || !at) return;
        map = createWalkMap({ state: getState(), catalog: CATALOG, getIsTouch, reduced, makeCat: () => heroCat(/** @type {State} */ (getState()), CATALOG), picture: thumbUrl, createScene });
        map.attach(at);
      };
      // the board-game style is its own lazy chunk, fetched only when it is chosen (a failed fetch: today's look)
      if (style?.() === 'board') { loading = true; import('./boardstyle.js').then((m) => make(m.boardScene(sound)), () => make(undefined)); } else make(undefined);
    },
    /** The page is being drawn over: keep the map for the new frame, or (the sheet was left) let it go. */
    drop(/** @type {boolean} */ keep) { if (!map) return; if (!keep) themeCue('menu'); if (keep) map.detach(); else { map.dispose(); map = null; } },
    depth: () => map?.depth() ?? 0,
    back: () => map?.back() ?? false,
  };
}
/** The map's frame: the region, the picture's box with the place names over it, the bar, the hint and the two layer slots. */
function buildRoot(/** @type {Document} */ doc) {
  const root = doc.createElement('div');
  root.className = 'wwm';
  root.setAttribute('data-wwm', '');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', phrase('wwm.title'));
  root.innerHTML = '<div class="wwm-view"><div class="wwm-stops"></div></div>'
    + '<div class="wwm-bar"></div><p class="wwm-hint"></p><div class="wwm-card-slot"></div><div class="wwm-list-slot"></div>';
  const part = (/** @type {string} */ sel) => /** @type {HTMLElement} */ (root.querySelector(sel));
  return { root, view: part('.wwm-view'), stopsEl: part('.wwm-stops'), barEl: part('.wwm-bar'), hintEl: part('.wwm-hint'), cardSlot: part('.wwm-card-slot'), listSlot: part('.wwm-list-slot') };
}

