// Change place as a small world you walk (docs/research/walkable-world-map-2026-12.md, option B; the owner's decisions of
// 2026-12-06). A lazy chunk: it loads only when the sheet opens. The cat stands at the last place; a tap on a place or a path
// walks her there by herself (any input stops her); the arrow keys and the pad step along the roads; standing beside a
// place shows its picture card with Go. A place she cannot enter yet is visible behind a gate on its road. The LIST button is
// every place to tap straight in. "Go" is today's own button (data-dr-place), so a pick goes through the same code.
import { phrase } from '../clanphrases.js';
import { animateCat } from '../cat/animator.js';
import { walkMapModel, tripTo, tripToPoint } from './model.js';
import { stopHtml, barHtml, cardHtml, listHtml } from './views.js';
import { stepFrom, route, atNode, TAP_SNAP } from './graph.js';
import { createWalker } from './walker.js';
import { createWorldScene } from './scene.js';
import { buildCat } from '../cat/model.js';
import { CATALOG } from '../progression.js';
import { buildDressingModel, PLACE_PICTURE } from '../ui/dressingroom.js';
import './worldwalk.css';

const TAP_PX = 10;
const TAP_MS = 700;
const stopOfNode = (node) => (node ? node.replace(/#gate$/, '') : null);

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
  let wanted = /** @type {string | null} */ (null); // the place she was sent to, which the card shows when the roads end short of it
  let attached = false;
  let rafId = 0;
  let last = 0;
  let lastRender = 0;
  let dirty = true;
  let scene = /** @type {ReturnType<typeof createWorldScene> | null} */ (null);
  let sceneFailed = false;
  let ro = /** @type {ResizeObserver | null} */ (null);
  let down = /** @type {{ x: number, y: number, t: number, id: number } | null} */ (null);

  const walker = createWalker({ model, reduced, onArrive: (node) => { dirty = true; const id = wanted ?? stopOfNode(node); wanted = null; if (id) showCard(id); } });

  const root = doc.createElement('div');
  root.className = 'wwm';
  root.setAttribute('data-wwm', '');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', phrase('wwm.title'));
  root.innerHTML = '<div class="wwm-view"><div class="wwm-stops"></div></div>'
    + '<div class="wwm-bar"></div><p class="wwm-hint"></p><div class="wwm-card-slot"></div><div class="wwm-list-slot"></div>';
  const view = /** @type {HTMLElement} */ (root.querySelector('.wwm-view'));
  const stopsEl = /** @type {HTMLElement} */ (root.querySelector('.wwm-stops'));
  const barEl = /** @type {HTMLElement} */ (root.querySelector('.wwm-bar'));
  const hintEl = /** @type {HTMLElement} */ (root.querySelector('.wwm-hint'));
  const cardSlot = /** @type {HTMLElement} */ (root.querySelector('.wwm-card-slot'));
  const listSlot = /** @type {HTMLElement} */ (root.querySelector('.wwm-list-slot'));

  // ---- the page's pieces (views.js draws them) ---------------------------------------------------------------------
  function drawStops() { stopsEl.innerHTML = model.stops.map((s) => stopHtml(s)).join(''); dirty = true; positionStops(); }
  function drawBar() { barEl.innerHTML = barHtml({ listOpen, whole: !!scene?.overview, hasScene: !!scene }); }
  function drawHint() { hintEl.textContent = sceneFailed ? phrase('wwm.nopicture') : phrase(isTouch() ? 'wwm.hint.touch' : 'wwm.hint.keys'); }
  function paintLayers() {
    cardSlot.innerHTML = cardId ? cardHtml(model, state, cardId, picture) : '';
    listSlot.innerHTML = listOpen ? listHtml(model) : '';
    root.classList.toggle('has-card', !!cardId);
    root.classList.toggle('has-list', listOpen);
    drawBar();
  }
  function showCard(id) {
    if (!model.stops.some((s) => s.id === id)) return;
    cardId = id;
    layers = layers.filter((l) => l !== 'card');
    layers.push('card');
    paintLayers();
  }
  function closeCard() { if (!cardId) return false; cardId = null; layers = layers.filter((l) => l !== 'card'); paintLayers(); return true; }
  function setList(on) {
    if (on === listOpen) return;
    listOpen = on;
    if (on) { cardId = null; layers = layers.filter((l) => l !== 'card'); }
    layers = layers.filter((l) => l !== 'list');
    if (on) layers.push('list');
    paintLayers();
    const target = on ? listSlot.querySelector('.wwm-row.here, .wwm-row') : barEl.querySelector('[data-wwm-list]');
    try { /** @type {HTMLElement | null} */ (target)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
  }

  // ---- walking -----------------------------------------------------------------------------------------------------
  function go(trip, place = null) {
    if (!trip) return false;
    wanted = place;
    closeCard();
    walker.walk(trip);
    dirty = true;
    return true;
  }
  /** Walk to a place; already standing there, show its card. */
  function visit(id) {
    walker.cancel();
    if (!go(tripTo(model, walker.pos, id), id)) showCard(id); // (no walk: she is there, or no road goes nearer)
  }
  function stepKey(dx, dz) {
    walker.cancel();
    const at = walker.pos;
    let from = at.node;
    if (!from) {
      // on a road: the end of it that lies the way she pressed
      const ed = model.graph.edges[/** @type {number} */ (at.edge)];
      const ends = [ed.a, ed.b].map((id) => /** @type {NonNullable<ReturnType<typeof model.graph.nodes.get>>} */ (model.graph.nodes.get(id)));
      const best = ends.map((n) => ({ n, c: (n.x - at.x) * dx + (n.z - at.z) * dz })).sort((p, q) => q.c - p.c)[0];
      if (best && best.c > 0) go({ ...(route(model.graph, at, atNode(model.graph, best.n.id)) ?? { pts: [], len: 0 }), to: best.n.id });
      return;
    }
    const to = stepFrom(model.graph, from, dx, dz);
    if (!to) return;
    const r = route(model.graph, at, atNode(model.graph, to));
    if (r) go({ ...r, to });
  }

  // ---- the picture --------------------------------------------------------------------------------------------------
  function positionStops() {
    if (!scene) return;
    for (const b of /** @type {NodeListOf<HTMLElement>} */ (stopsEl.querySelectorAll('[data-wwm-stop]'))) {
      const s = model.stops.find((x) => x.id === b.getAttribute('data-wwm-stop'));
      if (!s) continue;
      const p = scene.project(s.x, s.z, s.h + 1.5);
      if (!p) { b.style.visibility = 'hidden'; continue; }
      b.style.visibility = 'visible';
      b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    }
  }
  function applyCat() {
    scene?.putCat(walker.x, walker.z, walker.h, walker.yaw);
    scene?.follow(walker.x, walker.z, walker.h);
  }
  function frame(ts) {
    rafId = 0;
    if (!attached) return;
    const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
    last = ts;
    if (scene) {
      walker.tick(dt);
      applyCat();
      const cat = scene.catObject;
      if (cat?.userData?.parts) {
        try { animateCat(cat, walker.moving ? 'follow' : 'requestPet', ts / 1000, walker.moving ? 4 : 0, reduced); } catch { /* a cat that cannot pose still stands */ }
      }
      const moved = scene.step(dt);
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
    scene.setOverview(scene.overview);
    applyCat();
    dirty = true;
    positionStops();
  }

  // ---- input --------------------------------------------------------------------------------------------------------
  const point = (ev) => { const r = view.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  view.addEventListener('pointerdown', (ev) => {
    if (ev.target?.closest?.('[data-wwm-stop]') || (ev.button !== undefined && ev.button > 0)) return;
    walker.cancel(); // any input stops her
    down = { ...point(ev), t: Date.now(), id: ev.pointerId };
  });
  view.addEventListener('pointerup', (ev) => {
    const d = down; down = null;
    if (!d || !scene || ev.target?.closest?.('[data-wwm-stop]')) return;
    const p = point(ev);
    if (Math.hypot(p.x - d.x, p.y - d.y) > TAP_PX || Date.now() - d.t > TAP_MS) return;
    const g = scene.pick(p.x, p.y);
    if (!g) return;
    go(tripToPoint(model, walker.pos, g.x, g.z, TAP_SNAP));
  });
  view.addEventListener('pointercancel', () => { down = null; });
  root.addEventListener('click', (ev) => {
    const t = /** @type {Element | null} */ (ev.target)?.closest?.('button');
    if (!t) return;
    if (t.hasAttribute('data-wwm-stop')) { visit(/** @type {string} */ (t.getAttribute('data-wwm-stop'))); return; }
    if (t.hasAttribute('data-wwm-close')) { closeCard(); return; }
    if (t.hasAttribute('data-wwm-list')) { setList(!listOpen); return; }
    if (t.hasAttribute('data-wwm-list-close')) { setList(false); return; }
    if (t.hasAttribute('data-wwm-whole')) { closeCard(); scene?.setOverview(!scene.overview); scene?.follow(walker.x, walker.z, walker.h); drawBar(); dirty = true; return; }
    if (t.hasAttribute('data-wwm-show')) { const id = /** @type {string} */ (t.getAttribute('data-wwm-show')); setList(false); visit(id); showCard(id); }
  });
  // the pad's hop (or a keyboard Tab) to a place walks her there
  root.addEventListener('focusin', (ev) => {
    const t = /** @type {Element | null} */ (ev.target)?.closest?.('[data-wwm-stop]');
    if (!t) return;
    focusedStop = t.getAttribute('data-wwm-stop');
    const padded = doc.body?.classList?.contains('pad-focus');
    let visible = false;
    try { visible = !!t.matches(':focus-visible'); } catch { /* old engine */ }
    if (padded || visible) visit(/** @type {string} */ (focusedStop));
  });
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const onKey = (/** @type {KeyboardEvent} */ ev) => {
    if (!attached || !scene || ev.altKey || ev.ctrlKey || ev.metaKey || !Object.hasOwn(ARROWS, ev.key)) return;
    const tag = /** @type {Element | null} */ (ev.target)?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || listOpen) return;
    ev.preventDefault();
    const [dx, dz] = ARROWS[/** @type {keyof typeof ARROWS} */ (ev.key)];
    stepKey(dx, dz);
  };
  doc.addEventListener('keydown', onKey);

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
      reduced = reducedNow();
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
      if (!cardId && !layers.length && !walker.moving && !sceneFailed) { const id = stopOfNode(walker.pos.node); if (id) showCard(id); }
    },
    /** The sheet was drawn over: stop drawing, keep everything. */
    detach() { attached = false; stopLoop(); },
    /** The save changed (a gate opened, paws were spent): draw it again, the cat where she was. */
    update(next) {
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
    visit, stepKey,
    dispose() {
      attached = false; stopLoop();
      doc.removeEventListener('keydown', onKey);
      ro?.disconnect(); ro = null;
      try { scene?.dispose(); } catch { /* gone */ }
      scene = null;
      root.remove();
    },
  };
  return api;
}

/** The cat on the map: the one she is walking as, built as the dressing room builds her. */
export function heroCat(state, catalog) {
  const m = buildDressingModel(state, catalog, {});
  return buildCat(m.hero.breed, Object.fromEntries(m.slots.map((x) => [x.slot, x.itemId])), m.hero.look ? { look: m.hero.look } : undefined);
}

/**
 * The keeper for the life of the Change place sheet: the home screen draws its page again on every change, which drops the
 * frame the map stands in. The map is kept and put into the fresh frame (mount), and let go when the sheet is left (drop).
 * @param {{ root: ParentNode, getState: () => unknown, getIsTouch: () => boolean, reduced: () => boolean, live: () => boolean }} o
 */
export function createDoor({ root, getState, getIsTouch, reduced, live }) {
  /** @type {ReturnType<typeof createWalkMap> | null} */
  let map = null;
  const host = () => root.querySelector('[data-wwm-host]');
  return {
    mount() {
      const h = host();
      if (!h) return;
      if (map) { map.update(getState()); map.attach(h); return; }
      const state = getState();
      map = createWalkMap({ state, catalog: CATALOG, getIsTouch, reduced, makeCat: () => heroCat(getState(), CATALOG), picture: PLACE_PICTURE });
      map.attach(h);
    },
    /** The page is being drawn over: keep the map for the new frame, or (the sheet was left) let it go. */
    drop(/** @type {boolean} */ keep) { if (!map) return; if (keep) map.detach(); else { map.dispose(); map = null; } },
    depth: () => map?.depth() ?? 0,
    back: () => map?.back() ?? false,
  };
}
