// The world map with a game pad (a TV and a controller): fetched by input.js the first time a pad is seen on the map. While the pad is
// the last input it owns the map: a push of the left stick or the D-pad lights the best place that way on the screen at once (padpick.js)
// and she runs after it (leaping on when it is far), a held push steps on, then area to area that way (holdClock), Cross goes into the lit place even
// while she runs, L1/R1 jump between the map's neighbourhoods (the name said large), Triangle lights the balloon, Square opens the
// list, L2/R2 zoom, the right stick looks around, R3 goes back to her. The left stick never walks her here: it chooses.
// Circle is the game's own back (gamepad.js, through padBack). Mouse, touch and keys are untouched. The board table keeps its own rules.
import { padHtml } from '../tvseam.js';
import { padCamera } from './padcam.js';
import { tripTo, tripToPoint, targetNode } from './model.js';
import { holdClock, holdPick, GROUP_GAP, SHUT, groupsOf, groupStep, groupLanding, groupName, groupKey } from './padpick.js';
import { landscapeOn } from '../landscapeflag.js';
import './padmap.css';
import { oddPadLine, standardPads as joined } from './padjoin.js';
/** The pads, as one (padjoin.js), for input.js through this one lazy file; given the map's root, its hint line says so while only an unreadable pad is plugged in. */
export function standardPads(/** @type {Element | undefined} */ root) {
  const r = joined();
  if (root) oddPadLine(root.querySelector?.('.wwm-hint'), r.odd);
  return r;
}

/** @typedef {ReturnType<typeof import('./model.js').walkMapModel>} WalkModel */
/** @typedef {{ x: number, y: number }} Pt */

export const BALLOON = 'balloon';
export const CONE = 0.5; // a push picks a place within 60° of it on the screen
const HELD = 0.5; // the stick past this is a push
const LIST_REPEAT = 0.32; // seconds between list steps while up/down is held
export const BUTTONS = Object.freeze({ cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, r3: 11, up: 12, down: 13, left: 14, right: 15 });
export const STRIP = '⟦move⟧ choose · ⟦confirm⟧ go · ⟦zoomOut⟧⟦zoomIn⟧ next area · ⟦mapOut⟧⟦mapIn⟧ zoom · ⟦look⟧ look · ⟦photo⟧ balloon · ⟦interact⟧ list · ⟦back⟧ back';
const STRIP_PLAIN = '✛ choose · ✕ go · L1 R1 next area · L2 R2 zoom · △ balloon · □ list · ○ back';

const pressed = (/** @type {Gamepad} */ pad, /** @type {number} */ i) => { const b = pad.buttons?.[i]; return !!b && (b.pressed || b.value > 0.5); };

/** The push on the screen this frame (x right, y down, length 1), from the D-pad or the left stick; null when none. */
export function padDir(/** @type {Gamepad} */ pad) {
  let x = (pressed(pad, BUTTONS.right) ? 1 : 0) - (pressed(pad, BUTTONS.left) ? 1 : 0);
  let y = (pressed(pad, BUTTONS.down) ? 1 : 0) - (pressed(pad, BUTTONS.up) ? 1 : 0);
  if (!x && !y) { x = pad.axes?.[0] ?? 0; y = pad.axes?.[1] ?? 0; if (Math.hypot(x, y) < HELD) return null; }
  const n = Math.hypot(x, y);
  return { x: x / n, y: y / n };
}

/** Which of eight ways a push is (a held push that turns to another way is a new push). */
export const sector = (/** @type {Pt} */ d) => (Math.round(Math.atan2(d.y, d.x) / (Math.PI / 4)) + 8) % 8;

/** The open place nearest the balloon: the balloon is one push from it. */
export function balloonAnchor(/** @type {WalkModel} */ m, /** @type {{ x: number, z: number }} */ spot) {
  let best = /** @type {{ id: string, d: number } | null} */ (null);
  for (const s of m.stops) { if (!s.open) continue; const d = Math.hypot(s.x - spot.x, s.z - spot.z); if (!best || d < best.d) best = { id: s.id, d }; }
  return best?.id ?? null;
}

/** The places one push away: along each open road from where she stands at this place (a shut place: its gate) to the next place, and the balloon. @returns {string[]} */
export function neighbours(/** @type {WalkModel} */ m, /** @type {string} */ id, /** @type {string | null} */ anchor = null) {
  if (id === BALLOON) return anchor ? [anchor] : []; // (from the balloon, every push goes back down to its place)
  const g = m.graph, from = targetNode(m, id), out = new Set();
  for (const e of g.adj.get(from) ?? []) {
    if (!e.open) continue;
    const o = e.a === from ? e.b : e.a;
    const place = g.nodes.get(o)?.gate ?? o;
    if (place !== id) out.add(place);
  }
  if (anchor && id === anchor) out.add(BALLOON);
  return [...out];
}

const OFF = '.hidden, [hidden], [inert], .away'; // (gamepadnav.js's, and a visit present put away under the map: display:none, so not above it)
/** Is the map the top layer the pad sees? gamepadnav.js's topLayer, but a present put away does not count. */
export function mapOnTop(/** @type {Document} */ doc) {
  const o = doc.getElementById('overlay'), over = o && !o.closest(OFF) && o.children.length ? o : null; // (else the home base, as there: the map on the home screen's own sheet)
  const t = [...doc.querySelectorAll('[data-pad-layer]')].filter((l) => !l.closest(OFF)).pop() ?? over ?? doc.getElementById('homebase');
  return !!t && !t.closest(OFF) && (t.classList.contains('wwm') || !!t.querySelector('.wwm'));
}

/** How well a push fits a place: the cosine of the angle between them (the balloon owns the way nearest it); null when on top of it. */
function fit(/** @type {string} */ id, /** @type {Pt} */ from, /** @type {Pt} */ dir, /** @type {(id: string) => Pt | null} */ at) {
  const p = at(id);
  if (!p) return null;
  const dx = p.x - from.x, dy = p.y - from.y, n = Math.hypot(dx, dy);
  if (n < 1) return null;
  const c = (dx * dir.x + dy * dir.y) / n;
  return id === BALLOON && c >= 0.92 ? 2 : c;
}

const WAY = Array.from({ length: 8 }, (_, k) => ({ x: Math.cos((k * Math.PI) / 4), y: Math.sin((k * Math.PI) / 4) }));

/** The best of these places for a push (on the screen, from `from`), within the cone; null when none fits. Near one of the D-pad's eight ways the roads are shared out first, each to a way of its own where it can be, so a busy place's every road has one. */
export function pushTarget(/** @type {string[]} */ list, /** @type {Pt} */ from, /** @type {Pt} */ dir, /** @type {(id: string) => Pt | null} */ at) {
  const k = ((Math.round(Math.atan2(dir.y, dir.x) / (Math.PI / 4)) % 8) + 8) % 8;
  if (WAY[k].x * dir.x + WAY[k].y * dir.y > 0.98) {
    const pairs = [];
    for (const id of list) for (let w = 0; w < 8; w++) { const c = fit(id, from, WAY[w], at); if (c !== null && c >= CONE) pairs.push({ id, w, c }); }
    pairs.sort((a, b) => b.c - a.c);
    const way = /** @type {(string | undefined)[]} */ ([]), took = new Set();
    for (const p of pairs) if (way[p.w] === undefined && !took.has(p.id)) { way[p.w] = p.id; took.add(p.id); }
    if (way[k] !== undefined) return /** @type {string} */ (way[k]);
  }
  let best = /** @type {{ id: string, c: number } | null} */ (null);
  for (const id of list) { const c = fit(id, from, dir, at); if (c !== null && c >= CONE && (!best || c > best.c)) best = { id, c }; }
  return best?.id ?? null;
}

/** The open places round the map (clockwise on the screen from the top), for L1 and R1. */
export function ringOrder(/** @type {WalkModel} */ m) {
  const open = m.stops.filter((s) => s.open);
  const cx = open.reduce((a, s) => a + s.x, 0) / (open.length || 1), cz = open.reduce((a, s) => a + s.z, 0) / (open.length || 1);
  const ang = (/** @type {{ x: number, z: number }} */ s) => (Math.atan2(s.x - cx, cz - s.z) + 2 * Math.PI) % (2 * Math.PI);
  return open.sort((a, b) => ang(a) - ang(b)).map((s) => s.id);
}

/** The next (step 1) or previous (step -1) place round the map from this one. */
export function ringStep(/** @type {string[]} */ ring, /** @type {string | null} */ here, /** @type {number} */ step) {
  if (!ring.length) return null;
  const i = here ? ring.indexOf(here) : -1;
  return ring[i < 0 ? (step > 0 ? 0 : ring.length - 1) : (i + step + ring.length) % ring.length];
}


const LEAP = 1.4; // a trip longer than this (seconds): she leaps on, so she is never far behind the light
const LEAP_LEFT = 0.5; // and runs the last of it
const AREA_SHOW = 1.6; // seconds a neighbourhood's name stays up

/**
 * @param {{
 *   root: HTMLElement, doc: Document,
 *   getScene: () => ReturnType<typeof import('./scene.js').createWorldScene> | null,
 *   getModel: () => WalkModel,
 *   walker: ReturnType<typeof import('./walker.js').createWalker>,
 *   listOpen: () => boolean, cardOpen: () => boolean, closeCard: () => unknown,
 *   go: (trip: ReturnType<typeof tripTo> | ReturnType<typeof tripToPoint>, place?: string) => unknown, visit: (id: string, hop?: boolean) => void,
 *   apply: (list: import('./gestures.js').Intent[]) => void }} ctx
 */
export function createPadMap(ctx) {
  const { root, doc, walker } = ctx;
  let prev = /** @type {boolean[]} */ ([]);
  let held = /** @type {number | null} */ (null); // the way the push is held (sector)
  let clock = holdClock(), shook = false, rail = /** @type {string | null} */ (null); // the steps of a held push, whether it shook, and where it began
  let shoulder = 0, groupWait = 0; // L1 (-1) or R1 (1) held, and the time to the next neighbourhood
  let lit = /** @type {string | null} */ (null); // the lit place (or the balloon): what Cross means, even while she runs there
  let follow = false; // the view keeps the lit place in sight while she goes
  let listWait = 0, areaWait = 0;
  let started = false, stripTall = 0;
  const strip = doc.createElement('p');
  strip.className = 'wwm-padstrip';
  strip.setAttribute('aria-hidden', 'true');
  const html = padHtml(STRIP);
  if (html) strip.innerHTML = html; else strip.textContent = STRIP_PLAIN;
  (root.querySelector('.wwm-hint') ?? root.lastChild)?.after?.(strip);
  const area = doc.createElement('p'); // a neighbourhood's name, large, as L1 / R1 lands in it
  area.className = 'wwm-padarea';
  area.setAttribute('aria-live', 'polite');
  root.append?.(area);

  const scene = () => ctx.getScene();
  const landscape = () => landscapeOn();
  const balloonEl = () => /** @type {HTMLElement | null} */ (root.querySelector('[data-tour-balloon]'));
  const spot = () => { const b = balloonEl(); return b?.dataset.x ? { x: Number(b.dataset.x), z: Number(b.dataset.z), h: Number(b.dataset.h) || 0 } : null; };
  const anchor = () => { const s = spot(); return s ? balloonAnchor(ctx.getModel(), s) : null; };
  const stopEl = (/** @type {string} */ id) => /** @type {HTMLElement | null} */ (root.querySelector(`[data-wwm-stop="${CSS.escape(id)}"]`));
  const stopOf = (/** @type {string | null} */ id) => (id ? ctx.getModel().stops.find((t) => t.id === id) ?? null : null);
  /** A place's spot on the map. */
  const where = (/** @type {string} */ id) => (id === BALLOON ? spot() : stopOf(id));
  /** A place's spot on the screen (off it too: a flag the names or the edge hide is still a push away). */
  const at = (/** @type {string} */ id) => { const sc = scene(), p = where(id); return sc && p ? sc.project(p.x, p.z, /** @type {{ h?: number }} */ (p).h ?? 0) : null; };
  /** Every place on the screen, a shut one dearer to light, and the balloon. @returns {import('./padpick.js').Spot[]} */
  function spots() {
    const sc = scene();
    if (!sc) return [];
    const out = [];
    for (const s of ctx.getModel().stops) { const p = sc.project(s.x, s.z, s.h ?? 0); if (p) out.push({ id: s.id, x: p.x, y: p.y, far: s.open ? 1 : SHUT }); }
    const b = spot(), p = b ? sc.project(b.x, b.z, b.h) : null;
    if (p) out.push({ id: BALLOON, x: p.x, y: p.y });
    return out;
  }
  const placeOf = (/** @type {string | null} */ node) => (node ? node.replace(/#gate$/, '') : null);
  const nearPlace = () => {
    const p = walker.pos, m = ctx.getModel();
    if (p.node) return placeOf(p.node);
    let best = /** @type {{ id: string, d: number } | null} */ (null);
    for (const s of m.stops) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (!best || d < best.d) best = { id: s.id, d }; }
    return best?.id ?? null;
  };
  const owns = () => !scene()?.style && mapOnTop(doc);

  function light() {
    for (const el of root.querySelectorAll('.wwm-lit')) if (el.getAttribute('data-wwm-stop') !== lit && !(lit === BALLOON && el.hasAttribute('data-tour-balloon'))) el.classList.remove('wwm-lit');
    const b = balloonEl();
    if (b) b.toggleAttribute('data-lit', lit === BALLOON);
    if (lit && lit !== BALLOON) stopEl(lit)?.classList.add('wwm-lit');
    b?.classList.toggle('wwm-lit', lit === BALLOON);
  }
  function shake() {
    const el = lit === BALLOON ? balloonEl() : lit ? stopEl(lit) : null;
    if (!el) return;
    el.classList.remove('wwm-shake');
    void el.offsetWidth; // (start the shake again)
    el.classList.add('wwm-shake');
    setTimeout(() => el.classList.remove('wwm-shake'), 400);
  }
  /** Light a place at once and send her after it: no card on the way or on arrival (Cross is the choice); a long way, she leaps. */
  function choose(/** @type {string} */ id) {
    lit = id;
    follow = true;
    light();
    const m = ctx.getModel();
    walker.cancel();
    if (id === BALLOON) { const s = spot(); if (s) ctx.go(tripToPoint(m, walker.pos, s.x, s.z, 1e6), BALLOON); }
    else ctx.go(tripTo(m, walker.pos, id), id);
    if (walker.moving && walker.seconds > LEAP) walker.tick(walker.seconds - LEAP_LEFT);
  }
  const groupOf = (/** @type {string} */ id) => { const s = stopOf(id); return s ? groupKey(s, landscape()) : id; };
  /** A push (a hop, or held long: an area step): the best place that way on the screen from the lit one, or one shake for nothing further. */
  function push(/** @type {Pt} */ dir, /** @type {string} */ kind, /** @type {boolean} */ fresh) {
    const sc = scene();
    const origin = (lit && at(lit)) ?? (sc ? sc.project(walker.x, walker.z, walker.h) : null);
    if (fresh) { rail = lit; shook = false; } // (a held push keeps to the line from where it began: that place, seen where it is now)
    const best = origin ? holdPick(spots(), origin, dir, lit, (rail ? at(rail) : null) ?? origin, kind, groupOf) : null;
    if (best) choose(best); else if (!shook) { shook = true; shake(); }
  }
  /** L1 / R1: the next neighbourhood round the map, its name said large, lit on its open place nearest the middle. */
  function jump(/** @type {number} */ step) {
    const ls = landscape(), m = ctx.getModel(), groups = groupsOf(m, ls);
    const s = stopOf(lit === BALLOON ? anchor() : lit);
    const here = s ? groups.find((g) => g.key === groupKey(s, ls))?.ids[0] ?? null : null;
    const one = groups.length < 2; // a map with one land (today's, early on): L1 / R1 step round its places instead
    const g = one ? null : groupStep(groups, here, step);
    const id = one ? ringStep(ringOrder(m), lit === BALLOON ? anchor() : lit, step) : g ? groupLanding(g, where) : null;
    if (!id) { shake(); return; }
    area.textContent = g ? groupName(g.key, ls) : stopOf(id)?.name ?? '';
    area.classList?.add('on');
    areaWait = AREA_SHOW;
    choose(id);
    const p = where(id);
    if (p) scene()?.cam.lookAtPoint(p.x, p.z);
  }
  function stepList(/** @type {number} */ step) {
    const rows = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('.wwm-list-slot .wwm-row')]);
    if (!rows.length) return;
    const i = rows.indexOf(/** @type {HTMLElement} */ (doc.activeElement));
    const next = rows[i < 0 ? 0 : Math.max(0, Math.min(rows.length - 1, i + step))];
    next.focus({ preventScroll: false });
    next.scrollIntoView?.({ block: 'nearest' });
  }
  const goButton = () => /** @type {HTMLElement | null} */ (root.querySelector('.wwm-card .wwm-go'));
  /** Cross: the lit place, even while she runs there (an open world: in; a shut one: its card, to see what opens it). */
  function cross() {
    const act = /** @type {HTMLElement | null} */ (doc.activeElement);
    if (act?.closest?.('.wwm-card-slot, .wwm-list-slot') && act.tagName === 'BUTTON') { act.click(); return; }
    const go = goButton();
    if (go && (!lit || (go.getAttribute('data-dr-place') ?? go.getAttribute('data-dr-place-buy')) === lit)) { go.click(); return; } // (a card left from another place is not the choice)
    if (lit === BALLOON) { ctx.closeCard(); balloonEl()?.click(); return; }
    if (!lit) return;
    ctx.visit(lit, true); // (the card, at once; she goes on running)
    const now = goButton();
    if (stopOf(lit)?.open && now?.getAttribute('data-dr-place') === lit) now.click(); // (an open world: straight in; a price to pay waits on its card)
  }
  function list() {
    /** @type {HTMLElement | null} */ (root.querySelector('[data-wwm-list]'))?.click();
    if (ctx.listOpen()) /** @type {HTMLElement | null} */ (root.querySelector('.wwm-list-slot .wwm-row'))?.focus();
  }
  /** The view: on the lit place while she goes there, back on her when she is there. */
  function keepInView() {
    const sc = scene();
    if (!sc || !follow) return;
    if (!walker.moving) { follow = false; sc.cam.backToCat(); return; }
    const p = lit ? where(lit) : null;
    if (p) sc.cam.lookAtPoint(p.x, p.z);
  }

  return {
    /** The pad owns the map now (it goes place to place; the hands' stick does not walk her). */
    own: () => root.hasAttribute('data-pad-own'),
    /** The map put away: the pad goes back to the game (gamepad.js). */
    free: () => root.removeAttribute('data-pad-own'),
    /** The pad's part of a frame; true while the view looks away from her (her walking must not pull it back). */
    frame(/** @type {Gamepad} */ pad, /** @type {number} */ dt) {
      const down = (pad.buttons ?? []).map((_, i) => pressed(pad, i));
      const was = prev;
      prev = down;
      const own = owns();
      root.toggleAttribute('data-pad-own', own);
      const tall = own ? strip.offsetHeight : 0; // (the list leaves the strip's row free)
      if (tall && tall !== stripTall) { stripTall = tall; root.style?.setProperty?.('--wwm-strip', tall + 8 + 'px'); }
      if (!own) { // (the board, or a card's question on top: the pad's camera as before, L1 / R1 tilting)
        held = null; shoulder = 0; clock.tick(null, dt);
        prev = down.map(() => true); // (the press that shut the card on top was its own: none counts again when the map has the pad back)
        const cam = ctx.listOpen() || !scene() ? null : padCamera(pad, dt);
        if (cam) ctx.apply([{ ...(cam.pan ? { pan: cam.pan } : {}), zoom: cam.zoom, tilt: cam.tilt }]);
        return !!cam?.pan;
      }
      if (!was.length) { held = (padDir(pad) && sector(/** @type {Pt} */ (padDir(pad)))) ?? null; clock = holdClock(); }
      const edge = (/** @type {number} */ i) => down[i] && !was[i];
      const padUsed = !!doc.body?.classList?.contains('pad-focus');
      if (!started) { started = true; lit = nearPlace(); if (padUsed) ctx.closeCard(); } // (the map opens on her own place, lit, the card shut)
      if (padUsed) {
        root.tabIndex = -1;
        const act = doc.activeElement;
        if (act !== root && !act?.closest?.('.wwm-card-slot, .wwm-list-slot')) root.focus({ preventScroll: true });
      }
      if (areaWait > 0 && (areaWait -= dt) <= 0) area.classList?.remove('on');
      const dir = padDir(pad);
      const sec = dir ? sector(dir) : null;
      const fresh = sec !== null && sec !== held;
      held = sec;
      if (ctx.listOpen()) {
        listWait -= dt;
        if (dir && Math.abs(dir.y) > 0.5 && (fresh || listWait <= 0)) { stepList(dir.y > 0 ? 1 : -1); listWait = fresh ? LIST_REPEAT * 1.6 : LIST_REPEAT; }
        if (edge(BUTTONS.cross)) cross();
        if (edge(BUTTONS.square)) list();
        light();
        return false;
      }
      const kind = clock.tick(dir, dt); // (a push answers at once; held, it steps on, then area to area)
      if (kind && dir) push(dir, kind, clock.fresh);
      const way = (down[BUTTONS.r1] ? 1 : 0) - (down[BUTTONS.l1] ? 1 : 0);
      if (way && way !== shoulder) { groupWait = GROUP_GAP; jump(way); }
      else if (way && (groupWait -= dt) <= 0) { groupWait = GROUP_GAP; jump(way); }
      shoulder = way;
      if (edge(BUTTONS.cross)) cross();
      if (edge(BUTTONS.triangle) && balloonEl()) choose(BALLOON);
      if (edge(BUTTONS.square)) list();
      const sc = scene();
      if (edge(BUTTONS.r3)) { follow = false; sc?.cam.backToCat(); }
      const cam = padCamera(pad, dt);
      if (cam?.pan) follow = false; // (the right stick looks on its own)
      if (cam && (cam.pan || cam.zoom !== 1)) ctx.apply([{ ...(cam.pan ? { pan: cam.pan } : {}), zoom: cam.zoom }]);
      keepInView();
      light();
      return follow || !!cam?.pan;
    },
    dispose() { strip.remove(); area.remove?.(); root.removeAttribute('data-pad-own'); },
  };
}
