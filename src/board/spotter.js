// "One steers, one helps" (docs/board/2026-12-06-full-screen-touch-ideas.md, idea 3.2), behind ?spotter=1, Board only.
// One cat, two children. Fingers have no names, so the steerer is whoever owns the move source: the first finger down
// (it leads or taps), and every other finger is a spotter. A spotter tap on a critter, a cat or a person rings it, the ring
// STAYS for 6 s then fades, and the cat's head turns that way (session.lookAt, src/cat/headaim.js); a tap on open ground
// puts a ground ping in the same way. A spotter never moves, stops or cancels the steerer: src/board/touchplay.js keeps
// spotter fingers out of its own finger list. Nothing is saved or sent.
// A spotter tap also names the place's things (a gate, a bench or branch, a point of interest: pick.js `things`), and a
// spotter's DRAG lays a soft glowing trail on the ground for TRAIL_MS that the steerer can follow (idea 1.3; it does not
// send the cat anywhere). With the pause menu's joystick the steerer is the joystick finger and any finger outside its zone is
// a spotter (src/board/touchplay.js). Follow-ups (not here): the "who is that?" prompt; a two-finger camera, which this
// flag gives up (a second finger is a spotter).
import { worldToScreen, screenToGround } from './screenmath.js';
import { pickables, pickAt, pickHeight } from './pick.js';

export const SPOT_MS = 6000; // a ring stays this long
export const SPOT_FADE_MS = 1000; // and fades over the last of it
export const TRAIL_MS = 8000; // a trail dot stays this long, fading over the last second
export const TRAIL_MAX = 40; // dots on the ground at once (the oldest go first)
export const TRAIL_GAP_M = 0.5; // a new dot is laid when the finger's ground point is this far from the last
export const SPOT_MAX = 3; // rings on the glass at once: a new one past this takes the oldest's place

/** @param {string} search  location.search */
export const spotterOn = (search) => /[?&]spotter=1\b/.test(search);

/**
 * Who is steering. The steerer is the first finger down (or the joystick); every other finger is a spotter. When the
 * steerer lifts nobody is steering, and the next finger to land is: fingers already down stay spotters until they lift.
 */
export function createRoles() {
  let steerer = /** @type {number | 'joystick' | null} */ (null);
  const down = new Set();
  return {
    /** A finger landed. @param {number} id @returns {'steerer' | 'spotter'} */
    down(id) {
      down.add(id);
      if (steerer === null) { steerer = id; return 'steerer'; }
      return steerer === id ? 'steerer' : 'spotter';
    },
    /** A finger lifted. @param {number} id */
    up(id) { down.delete(id); if (steerer === id) steerer = null; },
    /** The joystick owns the move source (or lets go of it). @param {boolean} on */
    setJoystick(on) { if (on) steerer = 'joystick'; else if (steerer === 'joystick') steerer = null; },
    get steerer() { return steerer; },
    roleOf: (/** @type {number} */ id) => (steerer === id ? 'steerer' : down.has(id) ? 'spotter' : null),
    clear() { steerer = null; down.clear(); },
  };
}

/**
 * The rings on the glass. A ring has a place in the world (a live position, so it follows a critter), is born at a time, and
 * is gone after SPOT_MS; it is at full strength until the last SPOT_FADE_MS.
 * @param {{ ttl?: number, fade?: number, max?: number }} [opt]
 */
export function createMarks({ ttl = SPOT_MS, fade = SPOT_FADE_MS, max = SPOT_MAX } = {}) {
  /** @type {{ kind: string, pos: { x: number, y: number, z: number }, lift: number, born: number }[]} */
  let list = [];
  return {
    /** @param {string} kind @param {{ x: number, y: number, z: number }} pos @param {number} lift @param {number} t */
    add(kind, pos, lift, t) { list.push({ kind, pos, lift, born: t }); if (list.length > max) list.shift(); },
    /** The rings still there at time t (the others are dropped). @param {number} t */
    live(t) { list = list.filter((m) => t - m.born < ttl); return list; },
    /** 1 until the fade starts, then down to 0. @param {{ born: number }} m @param {number} t */
    alpha(m, t) { const left = ttl - (t - m.born); return left >= fade ? 1 : Math.max(0, left / fade); },
    clear() { list = []; },
  };
}

/**
 * The drawn trail: dots on the ground (world points), each born at a time, gone after TRAIL_MS.
 * @param {{ ttl?: number, fade?: number, max?: number, gap?: number }} [opt]
 */
export function createTrail({ ttl = TRAIL_MS, fade = SPOT_FADE_MS, max = TRAIL_MAX, gap = TRAIL_GAP_M } = {}) {
  /** @type {{ x: number, y: number, z: number, born: number }[]} */
  let dots = [];
  let last = /** @type {{ x: number, z: number } | null} */ (null);
  return {
    /** Starts a new stroke (the next dot is laid at once). */
    lift() { last = null; },
    /** A finger's ground point: a dot when far enough from the last. @param {{ x: number, y?: number, z: number }} p @param {number} t */
    add(p, t) {
      if (last && Math.hypot(p.x - last.x, p.z - last.z) < gap) return false;
      dots.push({ x: p.x, y: p.y ?? 0, z: p.z, born: t });
      if (dots.length > max) dots.shift();
      last = { x: p.x, z: p.z };
      return true;
    },
    /** @param {number} t */
    live(t) { dots = dots.filter((d) => t - d.born < ttl); return dots; },
    /** @param {{ born: number }} d @param {number} t */
    alpha(d, t) { const left = ttl - (t - d.born); return left >= fade ? 1 : Math.max(0, left / fade); },
    clear() { dots = []; last = null; },
  };
}

/**
 * The spotter layer: a tap by a spotter finger becomes a ring. `draw` shows the rings (src/board/boot.js).
 * @param {{
 *   getWalk: () => import('./touchplay.js').Walk | null, size: () => { w: number, h: number }, now?: () => number,
 *   raf?: (fn: () => void) => unknown, draw?: (marks: { x: number, y: number, kind: string, alpha: number }[]) => void,
 *   sound?: () => void, drawTrail?: (dots: { x: number, y: number, alpha: number }[]) => void,
 * }} deps
 */
export function createSpotter(deps) {
  const { getWalk, size, now = () => performance.now(), raf = (fn) => requestAnimationFrame(fn), draw = () => {}, sound = () => {}, drawTrail = () => {} } = deps;
  const marks = createMarks();
  const trail = createTrail();
  let trailShown = false;
  const look = { x: 0, y: 0, z: 0 }; // what session.lookAt is while a ring is up (one object, written in place)
  let handle = /** @type {unknown} */ (null);
  let hadLook = false;

  /** @type {(walk: import('./touchplay.js').Walk | null) => void} */
  const frame = (walk) => {
    const t = now();
    const live = marks.live(t);
    const out = [];
    if (walk) {
      const { w, h } = size();
      for (const m of live) {
        const s = worldToScreen({ x: m.pos.x, y: m.pos.y + m.lift, z: m.pos.z }, walk.camera, w, h);
        if (s) out.push({ x: s.x, y: s.y, kind: m.kind, alpha: marks.alpha(m, t) });
      }
      const s = /** @type {{ lookAt?: unknown }} */ (walk.session);
      const newest = live[live.length - 1];
      if (newest) { look.x = newest.pos.x; look.y = newest.pos.y + newest.lift; look.z = newest.pos.z; if (!s.lookAt || s.lookAt === look) { s.lookAt = look; hadLook = true; } }
      else if (hadLook) { if (s.lookAt === look) s.lookAt = null; hadLook = false; }
    }
    draw(out);
    const dots = trail.live(t);
    if (dots.length && walk) {
      const { w, h } = size();
      const pts = [];
      for (const d of dots) { const s = worldToScreen({ x: d.x, y: d.y + 0.05, z: d.z }, walk.camera, w, h); if (s) pts.push({ x: s.x, y: s.y, alpha: trail.alpha(d, t) }); }
      drawTrail(pts); trailShown = true;
    } else if (trailShown) { drawTrail([]); trailShown = false; }
  };
  /** @param {import('./touchplay.js').Walk} walk @param {{ x: number, y: number }} p */ const groundAt = (walk, p) => {
    const { w, h } = size();
    const g = walk.session.ground;
    return screenToGround(p.x, p.y, w, h, walk.camera, g && g.flat === false ? (x, z) => g.y(x, z) : () => 0, walk.session.cat.position.y);
  };
  const loop = () => {
    handle = null;
    frame(getWalk());
    if (marks.live(now()).length || trail.live(now()).length) handle = raf(loop);
  };

  return {
    marks,
    trail,
    /** A spotter's tap at a page point (CSS px, the page's frame). @param {import('./touchplay.js').Walk} walk @param {{ x: number, y: number }} p */
    tap(walk, p) {
      const s = walk.session;
      const { w, h } = size();
      const pick = pickAt(p, pickables(/** @type {never} */ (s), { things: true }), walk.camera, w, h);
      const t = now();
      if (pick) marks.add(pick.kind, pick.pos, pickHeight(pick.kind), t);
      else {
        const g = s.ground;
        const spot = screenToGround(p.x, p.y, w, h, walk.camera, g && g.flat === false ? (x, z) => g.y(x, z) : () => 0, s.cat.position.y);
        if (!spot) return false;
        marks.add('ground', spot, 0.05, t);
      }
      sound();
      frame(walk);
      if (handle === null) handle = raf(loop);
      return true;
    },
    /** A spotter's finger dragged to a page point: lays trail on the ground under it. @param {import('./touchplay.js').Walk} walk @param {{ x: number, y: number }} p */
    drag(walk, p) {
      const spot = groundAt(walk, p);
      if (!spot || !trail.add(spot, now())) return false;
      frame(walk);
      if (handle === null) handle = raf(loop);
      return true;
    },
    /** The dragging finger lifted: the next stroke starts fresh. */
    dragEnd() { trail.lift(); },
    /** Draws the rings where their things are now. */
    refresh() { frame(getWalk()); },
    /** Takes every ring down at once (the walk ended). */
    reset() { marks.clear(); trail.clear(); frame(getWalk()); },
  };
}
