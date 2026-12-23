// Change place as a small world you walk (docs/research/walkable-world-map-2026-12.md, option B; the owner's decisions of
// 2026-12-06). A lazy chunk: it loads only when the sheet opens. The cat stands at the last place; a tap on a place or a path
// walks her there by herself (any input stops her); the arrow keys and the pad step along the roads; standing beside a
// place shows its picture card with Go. A place she cannot enter yet is visible behind a gate on its road. The LIST button is
// every place to tap straight in. "Go" is today's own button (data-dr-place), so a pick goes through the same code.
import { phrase } from '../clanphrases.js';
import { walkMapModel, tripTo } from './model.js';
import { stopHtml, barHtml, listHtml, useGroupedList } from './views.js';
import { landscapeOn } from '../landscapeflag.js';
import { createWalker } from './walker.js';
import { createMapInput } from './input.js';
import { createMapLoop } from './loop.js';
import { createFeatureHost, tableWanted } from './features.js';
import { createSway } from './sway.js';
import { createWorldScene } from './scene.js';
import { buildCat } from '../cat/model.js';
import { CATALOG } from '../progression.js';
import { buildDressingModel } from '../ui/dressingroom.js';
import { thumbUrl } from './thumbs.js';
import { themeCue } from '../music.js';
import { note } from '../diagnostics.js';
import { tourSeam } from '../tourflag.js';
import './worldwalk.css';

/** @typedef {import('../types/save.js').State} State */

const stopOfNode = (/** @type {string | null} */ node) => (node ? node.replace(/#gate$/, '') : null);

/** Each place's name over the picture, where the scene shows it (its plaza, or the style's anchor); crowded ones sorted out. */
function placeStops(/** @type {ReturnType<typeof createWorldScene>} */ scene, /** @type {ReturnType<typeof walkMapModel>['stops']} */ stops, /** @type {HTMLElement} */ stopsEl, /** @type {(flags: import('./names.js').Flag[]) => void} */ arrange) {
  const flags = [];
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (stopsEl.querySelectorAll('[data-wwm-stop]'))) {
    const s = stops.find((x) => x.id === b.getAttribute('data-wwm-stop'));
    if (!s) continue;
    const a = scene.anchor(s) ?? { x: s.x, z: s.z, h: s.h + 1.5 }, p = scene.project(a.x, a.z, a.h);
    if (!p) { b.style.visibility = 'hidden'; continue; }
    b.style.visibility = 'visible';
    b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    flags.push({ el: b, s, x: p.x, y: p.y });
  }
  arrange(flags);
  scene.style?.declutter?.(flags); // (a style that sorts out crowded names: the board's)
}

/**
 * @param {{ state: any, catalog: any, getIsTouch?: () => boolean, reduced?: () => boolean, makeCat?: () => any, picture?: (id: string) => string, cards?: () => Promise<typeof import('./card.js')>,
 *   buttons?: () => Promise<typeof import('./controls.js')>, createScene?: typeof createWorldScene, landmarks?: import('./scene.js').Landmarks | null, listFirst?: boolean, raf?: (cb: (t: number) => void) => number, caf?: (id: number) => void, doc?: Document,
 *   now?: () => Date, locks?: () => string, storage?: Storage, lite?: boolean, features?: Parameters<typeof createFeatureHost>[0], sound?: (kind: string) => void }} deps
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
  const listFirst = !!deps.listFirst; // the list-first trial (?maplist=first): the sheet opens on the list
  let firstShown = false;
  let wanted = /** @type {string | null} */ (null); // the place she was sent to, which the card shows when the roads end short of it
  let attached = false;
  let scene = /** @type {ReturnType<typeof createWorldScene> | null} */ (null);
  let sceneFailed = false;
  let ro = /** @type {ResizeObserver | null} */ (null);
  let barSig = '';
  const lockMode = deps.locks?.(); // the ?maplocks= trial, read once for this map's life (card.js does the work)
  let cards = /** @type {typeof import('./card.js') | null} */ (null); // the picture card and what the flags learn (card.js)
  let fetching = false;
  let controls = /** @type {ReturnType<typeof import('./controls.js').createMapControls> | null} */ (null); // the round buttons (controls.js)
  let askedControls = false;
  let disposed = false;

  const walker = createWalker({ model, reduced, onArrive: (node) => { loop.invalidate(); const id = wanted ? null : stopOfNode(node); wanted = null; if (id) showCard(id); } }); // (a place she was sent to has its card up already)
  /** ?maplocks=hidden: a shut place comes into view as she nears it (asked every frame, like every extra). */
  const nearLocks = { tick: () => lockMode === 'hidden' && !!cards?.locksMoved(stopsEl, model, walker, doc) &&(drawStops(), true) };
  const features = createFeatureHost({ own: [createSway({ scene: () => scene, reduced: () => reduced, paced: () => !!root.hasAttribute?.('data-wwm-paced') }), nearLocks], ...deps.features });

  const root = doc.createElement('div');
  root.className = 'wwm';
  root.setAttribute('data-wwm', '');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', phrase('wwm.title'));
  root.innerHTML = '<div class="wwm-view"><div class="wwm-stops"></div><div class="wwm-ctl" role="group"></div></div>'
    + '<div class="wwm-bar"></div><p class="wwm-hint"></p><p class="wwm-status" role="status" aria-live="polite" aria-atomic="true"></p><div class="wwm-card-slot"></div><div class="wwm-list-slot"></div>';
  const view = /** @type {HTMLElement} */ (root.querySelector('.wwm-view'));
  const stopsEl = /** @type {HTMLElement} */ (root.querySelector('.wwm-stops'));
  const barEl = /** @type {HTMLElement} */ (root.querySelector('.wwm-bar'));
  const hintEl = /** @type {HTMLElement} */ (root.querySelector('.wwm-hint'));
  const statusEl = /** @type {HTMLElement} */ (root.querySelector('.wwm-status'));
  const cardSlot = /** @type {HTMLElement} */ (root.querySelector('.wwm-card-slot'));
  const listSlot = /** @type {HTMLElement} */ (root.querySelector('.wwm-list-slot'));

  // ---- the page's pieces (views.js draws them) ---------------------------------------------------------------------
  function dressStops() { cards?.dressStops(stopsEl, model, state, catalog, lockMode, walker, scene); }
  function drawStops() { const draw = () => { stopsEl.innerHTML = model.stops.map((s) => stopHtml(s)).join(''); dressStops(); }; if (cards) cards.keepFocus(stopsEl, doc, draw); else draw(); loop.invalidate(); positionStops(); }
  function paintCard() { cardSlot.innerHTML = cardId && cards ? cards.cardHtml(model, state, cardId, picture) : ''; }
  /** Announce the status of a place (open, locked, or can open) to a screen reader. */
  function announcePlace(/** @type {string} */ id) {
    const s = model.stops.find((x) => x.id === id);
    if (!s) return;
    let text = '';
    if (!s.open && s.canOpen) text = phrase('wwm.announce.canopen', s.name, s.price ?? 0);
    else if (!s.open) text = phrase('wwm.announce.locked', s.name);
    else text = phrase('wwm.announce.open', s.name);
    statusEl.textContent = text;
  }
  /** Fetch the card's chunk. Without it the list stands in for a card (it starts any open place). */
  function fetchCards() {
    if (cards || fetching) return;
    fetching = true;
    (deps.cards ?? (() => import('./card.js').then((m) => m.rowsReady.then(() => m))))().then(
      (m) => { cards = m; m.keepFocus(stopsEl, doc, dressStops); paintCard(); loop.invalidate(); },
      (err) => { console.warn('Whisker Walk: the map cards could not load', err); if (cardId) setList(true); },
    ).finally(() => { fetching = false; });
  }
  /** Fetch the round buttons' chunk. Without it the map still works by hand and by key. */
  function fetchControls() {
    if (askedControls) return;
    askedControls = true;
    (deps.buttons ?? (() => import('./controls.js')))().then(
      (m) => {
        if (disposed) return;
        controls = m.createMapControls({ el: /** @type {HTMLElement} */ (root.querySelector('.wwm-ctl')), getCam: () => (listOpen ? null : scene?.cam ?? null), act: (it) => input.act(it), sound: tableWanted() ? deps.sound ?? null : null }); // (a click on the Board's table only: the web map stays as it was)
        controls.sync();
      },
      (err) => { askedControls = false; note('ui', err); },
    );
  }
  function drawBar() { barSig = `${!!scene?.overview}`; barEl.innerHTML = barHtml({ listOpen, whole: !!scene?.overview, hasScene: !!scene, listFirst }); controls?.sync(); }
  function drawHint() { hintEl.textContent = sceneFailed ? phrase('wwm.nopicture') : phrase(isTouch() ? 'wwm.hint.touch' : 'wwm.hint.keys'); }
  let askedGrouped = false;
  function wantGrouped() {
    if (askedGrouped || !landscapeOn()) return;
    askedGrouped = true;
    import('./regionlist.js').then((m) => { useGroupedList(m.groupedListHtml); if (listOpen) { const had = listSlot.contains(doc.activeElement); paintLayers(); if (had) /** @type {HTMLElement | null} */ (listSlot.querySelector('.wwm-row.here, .wwm-row'))?.focus?.({ preventScroll: true }); } }, (err) => note('ui', err)); // (the row that had focus is painted anew: it keeps the ring)
  }
  function paintLayers() {
    wantGrouped();
    paintCard();
    listSlot.innerHTML = listOpen ? listHtml(model, { first: listFirst }) : '';
    root.classList.toggle('has-card', !!cardId);
    root.classList.toggle('has-list', listOpen);
    drawBar();
    loop.invalidate(); // (the place with a card is named on the whole map)
  }
  function showCard(/** @type {string} */ id, hop = false) {
    if (!model.stops.some((s) => s.id === id)) return;
    cardId = id;
    layers = layers.filter((l) => l !== 'card');
    layers.push('card');
    paintLayers();
    fetchCards();
    announcePlace(id);
    hop || cards?.focusCardIn(root); // (the chunk is asked for as the map is first shown)
  }
  function closeCard() {
    if (!cardId) return false;
    const back = cards?.returnFocus(root, cardId);
    cardId = null; layers = layers.filter((l) => l !== 'card'); paintLayers();
    back?.(); // focus does not fall to the page
    return true;
  }
  function setList(/** @type {boolean} */ on) {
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
  function go(/** @type {ReturnType<typeof tripTo> | ReturnType<typeof import('./model.js').tripToPoint>} */ trip, place = /** @type {string | null} */ (null)) {
    if (!trip) return false;
    wanted = place;
    closeCard();
    walker.walk(trip);
    loop.invalidate();
    return true;
  }
  /** Walk to a place; its card is up at once, while she goes. `hop`: a Tab or pad hop, so the focus stays on the place. */
  function visit(/** @type {string} */ id, hop = false) {
    walker.cancel();
    go(tripTo(model, walker.pos, id), id); // (no walk: she is there, or no road goes nearer)
    showCard(id, hop);
  }

  // ---- the picture --------------------------------------------------------------------------------------------------
  function positionStops() { if (scene) { const at = scene; placeStops(at, model.stops, stopsEl, (flags) => cards?.arrange(flags, at, walker, stopsEl)); features.placed(at.project); } }
  function makeScene() {
    if (scene || sceneFailed) return;
    try {
      scene = (deps.createScene ?? createWorldScene)({ reduced, landmarks: deps.landmarks });
      view.prepend(scene.canvas);
      scene.canvas.className = 'wwm-canvas';
      if (scene.style?.className) root.classList.add(scene.style.className);
      scene.canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault?.(); loseScene(); });
      scene.setModel(model);
      const cat = deps.makeCat?.() ?? null;
      if (cat) scene.setCat(cat);
      cat?.userData?.markReady?.then(() => loop.invalidate(), () => {}); // (a scar mark arrives later)
      resize();
      loop.applyCat();
      scene.camera.updateMatrixWorld();
    } catch (err) {
      console.warn('Whisker Walk: the world map picture could not start', err);
      loseScene();
    }
  }
  function loseScene() {
    sceneFailed = true;
    features.dispose(); // (they stand on the picture)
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
    loop.applyCat();
    loop.invalidate();
    positionStops();
  }
  /** What the map's extras are given (features.js), once the first picture is up. */
  function startFeatures() {
    if (!scene?.api) return;
    const storage = /** @type {Storage} */ (deps.storage ?? localStorage);
    features.start({ scene: scene.api, root, view, stopsEl, getModel: () => model, getState: () => state, reduced: () => reduced, now: deps.now ?? (() => new Date()), lite: !!deps.lite, storage, visit, showCard, redraw: () => loop.invalidate(), sound: deps.sound });
  }

  // ---- the frame and the hands (loop.js, input.js) ------------------------------------------------------------------
  const input = createMapInput({
    root, view, doc, walker, getScene: () => scene, getModel: () => model, attached: () => attached, listOpen: () => listOpen,
    cardOpen: () => !!cardId, closeCard, forget: () => { wanted = null; }, go, visit, intents: (list) => features.intents(list), redraw: () => loop.invalidate(),
  });
  const loop = createMapLoop({
    raf, caf, walker, features, getScene: () => scene, reduced: () => reduced, hand: input.frame, positionStops,
    drawBar, barStale: () => `${!!scene?.overview}` !== barSig, sync: () => controls?.sync(),onFirstRender: startFeatures,
  });
  root.addEventListener('click', (ev) => {
    const t = /** @type {Element | null} */ (ev.target)?.closest?.('button');
    if (!t) return;
    if (t.hasAttribute('data-wwm-stop')) { const id = /** @type {string} */ (t.getAttribute('data-wwm-stop')); if (id !== cardId || !cards?.padGo(root)) visit(id); return; }
    if (t.hasAttribute('data-wwm-close')) { closeCard(); return; }
    if (t.hasAttribute('data-wwm-lands') || t.hasAttribute('data-wwm-land') || t.hasAttribute('data-wwm-lands-close') || t.hasAttribute('data-wwm-land-close')) { landsClick(t); return; }
    if (t.hasAttribute('data-wwm-list')) { setList(!listOpen); return; }
    if (t.hasAttribute('data-wwm-list-close')) { setList(false); return; }
    if (t.hasAttribute('data-wwm-whole')) { closeCard(); scene?.setOverview(!scene.overview); scene?.follow(walker.x, walker.z, walker.h); drawBar(); loop.invalidate(); return; }
    if (t.hasAttribute('data-wwm-tour')) { setList(false); tourSeam.open?.(); return; }
    if (t.hasAttribute('data-wwm-show')) { const id = /** @type {string} */ (t.getAttribute('data-wwm-show')); setList(false); visit(id); }
  });
  /** The Lands list and a land's card (lands.js, a lazy chunk; src/landsflag.js): drawn into the list and card slots. */
  function landsClick(/** @type {Element} */ t) {
    const key = t.getAttribute('data-wwm-land');
    if (t.hasAttribute('data-wwm-lands-close') || t.hasAttribute('data-wwm-land-close')) { cardSlot.innerHTML = ''; listSlot.innerHTML = ''; paintLayers(); return; }
    import('./lands.js').then((m) => { if (disposed) return; if (key) { listSlot.innerHTML = ''; cardSlot.innerHTML = m.landCardHtml(key); } else { cardSlot.innerHTML = ''; listSlot.innerHTML = m.landsListHtml(); } }, (err) => note('ui', err));
  }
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
      fetchCards();
      fetchControls();
      if (!stopsEl.childElementCount) drawStops();
      makeScene();
      paintLayers();
      if (listFirst && !firstShown) { firstShown = true; setList(true); }
      resize();
      if (!ro && typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => resize()); ro.observe(view); }
      if (input.focused) {
        try { /** @type {HTMLElement | null} */ (stopsEl.querySelector(`[data-wwm-stop="${CSS.escape(input.focused)}"]`))?.focus?.({ preventScroll: true }); } catch { /* nicety */ }
      }
      features.attach();
      loop.start();
    },
    /** The sheet was drawn over: stop drawing, keep everything. */
    detach() { attached = false; controls?.release();input.release(); loop.stop(); features.detach(); },
    /** The save changed (a gate opened, paws were spent): draw it again, the cat where she was. */
    update(/** @type {State} */ next) {
      state = next;
      model = walkMapModel(state, catalog, { touch: isTouch() });
      walker.setModel(model);
      scene?.setModel(model);
      drawStops();
      if (cardId && !model.stops.some((s) => s.id === cardId)) cardId = null;
      paintLayers();
      features.update(model, state);
      loop.invalidate();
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
      attached = false; loop.stop();
      disposed = true;
      controls?.dispose();
      input.dispose();
      ro?.disconnect(); ro = null;
      features.dispose();
      try { scene?.dispose(); } catch { /* gone */ }
      scene = null;
      root.remove();
    },
  };
  return api;
}

/** The World Tour's balloon view (src/tour/view/, ?balloonview=1) takes the landscape from here (and the miniatures through it), so they stay this chunk's. */
export const balloonViewParts = () => import('./landscape/index.js');

/** The cat on the map: the one she is walking as, built as the dressing room builds her. */
export function heroCat(/** @type {State} */ state, /** @type {typeof CATALOG} */ catalog) {
  const m = buildDressingModel(state, catalog, {});
  return buildCat(m.hero.breed, Object.fromEntries(m.slots.map((x) => [x.slot, x.itemId])), m.hero.look ? { look: m.hero.look } : undefined);
}

/**
 * The keeper for the life of the Change place sheet: the home screen draws its page again on every change, which drops the
 * frame the map stands in. The map is kept and put into the fresh frame (mount), and let go when the sheet is left (drop).
 * @param {{ root: ParentNode, getState: () => unknown, getIsTouch: () => boolean, reduced: () => boolean, live: () => boolean,
 *   style?: () => string, locks?: () => string, listFirst?: () => boolean, sound?: (kind: string) => void, storage?: Storage, lite?: boolean }} o the map's style ('board': board-game, else today's), how it shows shut places (?maplocks=) and a sound to play
 */
export function createDoor({ root, getState, getIsTouch, reduced, live, style, locks, listFirst, sound, storage, lite }) {
  /** @type {ReturnType<typeof createWalkMap> | null} */
  let map = null;
  let loading = false;
  let madeBoard = false; // the Settings choice the kept map was made for (a failed Board download keeps its plain map)
  const host = () => root.querySelector('[data-wwm-host]');
  return {
    mount() {
      const h = host();
      if (!h) return;
      const want = style?.() === 'board';
      themeCue('quiet');
      if (map && madeBoard !== want) { map.dispose(); map = null; } // the Settings choice changed while the map was kept: make it again
      if (map) { map.update(/** @type {State} */ (getState())); map.attach(h); return; }
      if (loading) return;
      const make = (/** @type {import('./scene.js').Landmarks | null} */ landmarks, /** @type {typeof createWorldScene | undefined} */ createScene) => {
        loading = false; const at = host();
        if (map || !at) return;
        madeBoard = want;
        map = createWalkMap({ state: getState(), catalog: CATALOG, getIsTouch, reduced, makeCat: () => heroCat(/** @type {State} */ (getState()), CATALOG), picture: thumbUrl, createScene, landmarks, locks, listFirst: !!listFirst?.(), storage, lite, sound });
        map.attach(at);
      };
      // The places' miniatures are their own lazy chunk, waited for so the first picture has them (a failed fetch: bare plazas).
      // The board-game style is another, fetched only when it is chosen (a failed fetch: today's look, and logged).
      loading = true;
      Promise.all([
        import('./places.js').then((m) => m.drawLandmark, (err) => { note('ui', err); return null; }),
        want ? import('./boardstyle.js').then((m) => m.boardScene(sound), (err) => { note('ui', err); return undefined; }) : undefined,
        landscapeOn() && !want ? import('./landscape/index.js').then((m) => m.install(), (err) => note('ui', err)) : undefined, // (?landscape=1, today's look only; a failed fetch: today's map)
      ]).then(([landmarks, createScene]) => make(landmarks, createScene));
    },
    /** The page is being drawn over: keep the map for the new frame, or (the sheet was left) let it go. */
    drop(/** @type {boolean} */ keep) { if (!map) return; if (!keep) themeCue('menu'); if (keep) map.detach(); else { map.dispose(); map = null; } },
    depth: () => map?.depth() ?? 0,
    back: () => map?.back() ?? false,
  };
}
