// The world map with a game pad (a TV and a controller): fetched by input.js the first time a pad is seen on the map. While the pad is
// the last input it owns the map: a push of the left stick or the D-pad picks the next place that way on the screen and she trots
// there by herself (the place is lit at once, its card opens when she is there), Cross presses the card's button, Triangle goes to
// the balloon, Square opens the list, L1/R1 go round the open places, L2/R2 zoom, the right stick looks around, R3 goes back to her.
// Circle is the game's own back (gamepad.js, through padBack). Mouse, touch and keys are untouched. The board table keeps its own rules.
import { padHtml } from '../tvseam.js';
import { padCamera } from './padcam.js';
import { tripTo, tripToPoint, targetNode } from './model.js';
import './padmap.css';

/** @typedef {ReturnType<typeof import('./model.js').walkMapModel>} WalkModel */
/** @typedef {{ x: number, y: number }} Pt */

export const BALLOON = 'balloon';
export const CONE = 0.5; // a push picks a place within 60° of it on the screen
const HELD = 0.5; // the stick past this is a push
const LIST_REPEAT = 0.32; // seconds between list steps while up/down is held
export const BUTTONS = Object.freeze({ cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, r3: 11, up: 12, down: 13, left: 14, right: 15 });
export const STRIP = '⟦move⟧ move · ⟦confirm⟧ go · ⟦photo⟧ balloon · ⟦interact⟧ list · ⟦zoomOut⟧⟦zoomIn⟧ next place · ⟦back⟧ back';
const STRIP_PLAIN = '✕ go · △ balloon · □ list · L1 R1 next place · ○ back';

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
  const t = [...doc.querySelectorAll('[data-pad-layer]')].filter((l) => !l.closest(OFF)).pop() ?? doc.getElementById('overlay');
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
  let cur = /** @type {string | null} */ (null); // the place she is at (or the balloon)
  let target = /** @type {string | null} */ (null); // the place she trots to
  let from = /** @type {string | null} */ (null); // where that trot began
  let listWait = 0;
  let started = false;
  const strip = doc.createElement('p');
  strip.className = 'wwm-padstrip';
  strip.setAttribute('aria-hidden', 'true');
  const html = padHtml(STRIP);
  if (html) strip.innerHTML = html; else strip.textContent = STRIP_PLAIN;
  (root.querySelector('.wwm-hint') ?? root.lastChild)?.after?.(strip);

  const scene = () => ctx.getScene();
  const balloonEl = () => /** @type {HTMLElement | null} */ (root.querySelector('[data-tour-balloon]'));
  const spot = () => { const b = balloonEl(); return b?.dataset.x ? { x: Number(b.dataset.x), z: Number(b.dataset.z), h: Number(b.dataset.h) || 0 } : null; };
  const anchor = () => { const s = spot(); return s ? balloonAnchor(ctx.getModel(), s) : null; };
  const stopEl = (/** @type {string} */ id) => /** @type {HTMLElement | null} */ (root.querySelector(`[data-wwm-stop="${CSS.escape(id)}"]`));
  /** A place's spot on the screen. */
  const at = (/** @type {string} */ id) => {
    const sc = scene();
    if (!sc) return null;
    if (id === BALLOON) { const s = spot(); return s ? sc.project(s.x, s.z, s.h) : null; }
    const s = ctx.getModel().stops.find((t) => t.id === id);
    return s ? sc.project(s.x, s.z, s.h ?? 0) : null;
  };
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
    const want = target ?? cur;
    for (const el of root.querySelectorAll('.wwm-lit')) if (el.getAttribute('data-wwm-stop') !== want && !(want === BALLOON && el.hasAttribute('data-tour-balloon'))) el.classList.remove('wwm-lit');
    const b = balloonEl();
    if (b) b.toggleAttribute('data-lit', want === BALLOON);
    if (want && want !== BALLOON) stopEl(want)?.classList.add('wwm-lit');
    b?.classList.toggle('wwm-lit', want === BALLOON);
  }
  function shake() {
    const el = (target ?? cur) === BALLOON ? balloonEl() : stopEl(/** @type {string} */ (target ?? cur));
    if (!el) return;
    el.classList.remove('wwm-shake');
    void el.offsetWidth; // (start the shake again)
    el.classList.add('wwm-shake');
    setTimeout(() => el.classList.remove('wwm-shake'), 400);
  }
  /** Send her to a place (or the balloon), the place lit at once. */
  function send(/** @type {string} */ id) {
    const m = ctx.getModel();
    walker.cancel();
    from = cur;
    if (id === BALLOON) {
      const s = spot();
      if (!s) return;
      ctx.go(tripToPoint(m, walker.pos, s.x, s.z, 1e6), BALLOON); // (no place's card on the way: the balloon's own opens)
    } else ctx.go(tripTo(m, walker.pos, id));
    target = id;
    if (!walker.moving) arrived();
    light();
  }
  function arrived() {
    cur = target;
    target = null;
    if (cur === BALLOON) { ctx.closeCard(); balloonEl()?.click(); }
    else if (cur && !ctx.cardOpen()) ctx.visit(cur); // (already there: the card)
  }
  /** A push: the best place that way, or a shake. */
  function push(/** @type {Pt} */ dir, /** @type {boolean} */ fresh) {
    const here = cur ?? target;
    if (!here) return;
    const a = anchor();
    let list = neighbours(ctx.getModel(), here, a);
    let origin = at(here);
    if (target) { // on the way: turn round, or on past where she is going
      const sc = scene();
      origin = sc ? sc.project(walker.x, walker.z, walker.h) : origin;
      list = [...new Set([...(from ? [from, ...neighbours(ctx.getModel(), from, a)] : []), target, ...neighbours(ctx.getModel(), target, a)])].filter((id) => id !== target);
    }
    const best = origin ? pushTarget(list, origin, dir, at) : null;
    if (best) send(best); else if (fresh) shake(); // (held on: it shook once)
  }
  function stepList(/** @type {number} */ step) {
    const rows = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('.wwm-list-slot .wwm-row')]);
    if (!rows.length) return;
    const i = rows.indexOf(/** @type {HTMLElement} */ (doc.activeElement));
    const next = rows[i < 0 ? 0 : Math.max(0, Math.min(rows.length - 1, i + step))];
    next.focus({ preventScroll: false });
    next.scrollIntoView?.({ block: 'nearest' });
  }
  function cross() {
    const act = /** @type {HTMLElement | null} */ (doc.activeElement);
    if (walker.moving && target) { walker.tick(1e9); if (!walker.moving && target) arrived(); return; }
    if (act?.closest?.('.wwm-card-slot, .wwm-list-slot') && act.tagName === 'BUTTON') { act.click(); return; }
    const go = /** @type {HTMLElement | null} */ (root.querySelector('.wwm-card .wwm-go'));
    if (go) { go.click(); return; }
    if (cur === BALLOON) { balloonEl()?.click(); return; }
    if (cur) ctx.visit(cur);
  }
  function list() {
    /** @type {HTMLElement | null} */ (root.querySelector('[data-wwm-list]'))?.click();
    if (ctx.listOpen()) /** @type {HTMLElement | null} */ (root.querySelector('.wwm-list-slot .wwm-row'))?.focus();
  }

  return {
    /** The pad's part of a frame; true while the right stick looks around (her walking must not pull the view back). */
    frame(/** @type {Gamepad} */ pad, /** @type {number} */ dt) {
      const down = (pad.buttons ?? []).map((_, i) => pressed(pad, i));
      const was = prev;
      prev = down;
      const own = owns();
      root.toggleAttribute('data-pad-own', own);
      if (!own) { // (the board, or a card's question on top: the pad's camera as before, L1 / R1 tilting)
        held = null;
        prev = down.map(() => true); // (the press that shut the card on top was its own: none counts again when the map has the pad back)
        const cam = ctx.listOpen() || !scene() ? null : padCamera(pad, dt);
        if (cam) ctx.apply([{ ...(cam.pan ? { pan: cam.pan } : {}), zoom: cam.zoom, tilt: cam.tilt }]);
        return !!cam?.pan;
      }
      if (!was.length) { held = (padDir(pad) && sector(/** @type {Pt} */ (padDir(pad)))) ?? null; }
      const edge = (/** @type {number} */ i) => down[i] && !was[i];
      const padUsed = !!doc.body?.classList?.contains('pad-focus');
      if (!started) { started = true; if (padUsed) ctx.closeCard(); } // (the map opens with her own place lit, the card shut)
      if (padUsed) {
        root.tabIndex = -1;
        const act = doc.activeElement;
        if (act !== root && !act?.closest?.('.wwm-card-slot, .wwm-list-slot')) root.focus({ preventScroll: true });
      }
      if (target && !walker.moving) arrived();
      if (!target && !walker.moving && cur !== BALLOON) cur = nearPlace();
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
      if (dir && (fresh || (!target && !walker.moving))) push(dir, fresh);
      if (edge(BUTTONS.cross)) cross();
      if (edge(BUTTONS.triangle) && balloonEl()) send(BALLOON);
      if (edge(BUTTONS.square)) list();
      if (edge(BUTTONS.l1) || edge(BUTTONS.r1)) { const id = ringStep(ringOrder(ctx.getModel()), (target ?? cur) === BALLOON ? anchor() : target ?? cur, edge(BUTTONS.r1) ? 1 : -1); if (id) send(id); }
      const sc = scene();
      if (edge(BUTTONS.r3)) sc?.cam.backToCat();
      const cam = padCamera(pad, dt);
      if (cam && (cam.pan || cam.zoom !== 1)) ctx.apply([{ ...(cam.pan ? { pan: cam.pan } : {}), zoom: cam.zoom }]);
      light();
      return !!cam?.pan;
    },
    dispose() { strip.remove(); root.removeAttribute('data-pad-own'); },
  };
}
