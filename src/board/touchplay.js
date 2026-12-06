// The Board console's whole-glass touch (design: docs/board/2026-12-06-full-screen-touch-ideas.md). Loaded only by
// src/board/boot.js, so no other build carries it. On a phone the walk has a joystick in one corner; on a 24-inch glass
// a child can point at the cat's way with a whole arm, so here:
//
//   hold a finger anywhere      the cat walks toward it (the cat's place on the screen to the finger; near is a stalk)
//   tap a spot                  the cat walks there round what is in the way (src/board/route.js)
//   two fingers                 turn the camera (drag) and zoom it (pinch)
//   the buttons                 unchanged (they are not this layer's: a touch that lands on one is left alone)
//
// "Joystick" is the other choice: this layer steps aside and src/ui/touchui.js takes every finger as on a phone. The
// choice is the pause menu's button (src/board/boot.js) and is not saved: every launch starts with the finger leading.
//
// It sits ahead of touchui.js on the HUD (a capture listener), takes the touches it wants and stops them there, so
// touchui.js never sees them. Everything it does to the cat goes through the stick (player.setTouchMove), the same path
// the joystick and the pad use, so collisions, stalk, zoomies, swimming and climbing are untouched.
import { pagePoint, classifyTouch } from '../touchinput.js';
import { createPinchTracker } from '../camzoom.js';
import { fingerLead, worldToScreen, screenToGround } from './screenmath.js';
import { planRoute, createFollower } from './route.js';

export const BOARD_TAP_PX = 24; // a finger on this glass moves further than a phone's while it taps (was 10)
export const TAP_MS = 300; // under this, still: a tap; over it (or moved) the finger leads
export const IDLE_STOP_MS = 8000; // a finger resting unmoved this long stops leading (a child who looked away)
export const STUCK_MS = 1600; // a route that has not got any nearer for this long is given up
const BUTTONS = '.tui-btn, .tui-pause, .tui-zoom-btn, .hud-prompt';

/**
 * @typedef {{ setTouchMove: (v: { x: number, z: number, mag: number } | null) => void, addOrbit: (dx: number, dy: number) => void, yaw: number, inputYaw: number | null, perchY: number }} WalkPlayer
 * @typedef {{ cat: { position: { x: number, y: number, z: number } }, areaData: { bounds?: { minX: number, maxX: number, minZ: number, maxZ: number } }, ground?: { flat?: boolean, y: (x: number, z: number) => number, canStep?: (ax: number, az: number, bx: number, bz: number) => boolean }, cameraMode?: boolean, freezeTime?: number, walkingOn?: unknown, perched?: unknown }} WalkSession
 * @typedef {{ player: WalkPlayer, session: WalkSession, camera: import('three').Camera, act: (name: string) => void }} Walk
 * @typedef {{ id: number, x0: number, y0: number, t0: number, x: number, y: number, moveT: number, moved: boolean }} Finger
 */

/**
 * @param {{
 *   root: Pick<HTMLElement, 'addEventListener'>, wrap: Pick<HTMLElement, 'contains' | 'classList'>,
 *   getWalk: () => Walk | null, onZoom: (dir: number) => void,
 *   size?: () => { w: number, h: number }, flipped?: () => boolean, now?: () => number,
 *   raf?: (fn: (t: number) => void) => unknown, caf?: (h: unknown) => void,
 *   ring?: (x: number, y: number, kind: string) => void, tapPx?: number,
 * }} deps
 */
export function createTouchPlay(deps) {
  const {
    root, wrap, getWalk, onZoom,
    size = () => ({ w: window.innerWidth, h: window.innerHeight }),
    flipped = () => document.documentElement.classList.contains('flipped'),
    now = () => performance.now(),
    raf = (fn) => requestAnimationFrame(fn), caf = (h) => cancelAnimationFrame(/** @type {number} */ (h)),
    ring = () => {}, tapPx = BOARD_TAP_PX,
  } = deps;

  let mode = /** @type {'finger' | 'joystick'} */ ('finger');
  /** @type {Map<number, Finger>} */
  const fingers = new Map();
  let leading = false; // one finger is leading the cat
  let gesture = false; // two fingers are the camera: no finger of this touch leads or taps again until all lift
  let pinchLast = /** @type {{ cx: number, cy: number } | null} */ (null);
  const pinch = createPinchTracker();
  let route = /** @type {{ follower: ReturnType<typeof createFollower>, session: unknown, best: number, bestT: number } | null} */ (null);
  const memo = {};
  let handle = /** @type {unknown} */ (null);
  let lastStick = false; // this layer has put a stick on the player that it has not taken off yet

  const at = (t) => { const { w, h } = size(); return pagePoint(t.clientX, t.clientY, w, h, flipped()); };

  function setStick(walk, vec) {
    if (vec) { walk.player.setTouchMove(vec); lastStick = true; } else if (lastStick) { walk.player.setTouchMove(null); lastStick = false; }
  }
  function release() {
    leading = false;
    route = null;
    const walk = getWalk();
    if (walk) setStick(walk, null);
    lastStick = false;
  }

  const catScreen = (walk) => {
    const p = walk.session?.cat?.position;
    if (!p) return null;
    const { w, h } = size();
    return worldToScreen({ x: p.x, y: p.y + 0.3, z: p.z }, walk.camera, w, h);
  };
  const yawOf = (player) => (Number.isFinite(player.inputYaw) ? player.inputYaw : player.yaw) ?? 0;

  /** Can the walk take an automatic walk now? Not mid-climb, perched, frozen, in photo mode or off the ground. */
  const free = (walk) => {
    const s = walk.session;
    return !!s && !s.cameraMode && !(s.freezeTime > 0) && !s.walkingOn && !s.perched && !(walk.player.perchY > 0.05);
  };

  function startRoute(walk, to) {
    const s = walk.session;
    const from = s.cat.position;
    const way = planRoute(s, { x: from.x, z: from.z }, { x: to.x, z: to.z }, { memo });
    if (!way) return false;
    route = { follower: createFollower(way), session: s, best: Infinity, bestT: now() };
    return true;
  }

  function tap(walk, f) {
    if (walk.session?.cameraMode) { walk.act('tapWorld'); return; }
    if (!free(walk)) return;
    const { w, h } = size();
    const s = walk.session;
    const g = s.ground;
    const spot = screenToGround(f.x, f.y, w, h, walk.camera, g && g.flat === false ? (x, z) => g.y(x, z) : () => 0, s.cat.position.y);
    if (!spot) { ring(f.x, f.y, 'no'); return; }
    if (startRoute(walk, spot)) ring(f.x, f.y, 'go'); else ring(f.x, f.y, 'no');
    ensureLoop();
  }

  // ---- the frame loop: only while a finger is down or a route is walking -----------------------------------------
  function tick() {
    handle = null;
    const walk = getWalk();
    if (!walk) { release(); fingers.clear(); return; }
    const t = now();
    // A held finger past the tap time starts leading.
    if (!gesture && fingers.size === 1 && !leading) {
      const f = /** @type {Finger} */ (fingers.values().next().value);
      if (t - f.t0 >= TAP_MS || f.moved) { leading = true; route = null; }
    }
    if (leading && fingers.size === 1) {
      const f = /** @type {Finger} */ (fingers.values().next().value);
      const c = catScreen(walk);
      const stale = t - f.moveT > IDLE_STOP_MS;
      const { w, h } = size();
      setStick(walk, c && !stale && free(walk) ? fingerLead(c, f, w, h) : null);
    } else if (route) {
      const pos = walk.session?.cat?.position;
      if (!pos || route.session !== walk.session || !free(walk)) { release(); } else {
        const vec = route.follower.step(pos, yawOf(walk.player));
        if (!vec) release();
        else {
          setStick(walk, vec);
          const d = distToGoal(route, pos);
          if (d < route.best - 0.05) { route.best = d; route.bestT = t; } else if (t - route.bestT > STUCK_MS) release();
        }
      }
    }
    if (fingers.size > 0 || route) ensureLoop();
  }
  /** Distance still to go, for the stuck check (the straight line to the end of the route). */
  function distToGoal(r, pos) {
    const last = r.follower.last;
    return last ? Math.hypot(last.x - pos.x, last.z - pos.z) : 0;
  }
  function ensureLoop() { if (handle === null) handle = raf(tick); }

  // ---- the fingers ------------------------------------------------------------------------------------------------
  const mine = (t) => !!t.target && wrap.contains(t.target) && !wrap.classList.contains('hidden') && !(t.target.closest && t.target.closest(BUTTONS));

  root.addEventListener('touchstart', (/** @type {TouchEvent} */ e) => {
    if (mode !== 'finger') return;
    const walk = getWalk();
    if (!walk) return;
    let took = false;
    for (const t of e.changedTouches) {
      if (!mine(t)) continue;
      took = true;
      const p = at(t);
      const n = now();
      fingers.set(t.identifier, { id: t.identifier, x0: p.x, y0: p.y, t0: n, x: p.x, y: p.y, moveT: n, moved: false });
    }
    if (!took) return;
    e.preventDefault();
    e.stopPropagation();
    if (fingers.size >= 2 && !gesture) {
      // Two fingers are the camera: the walk the first one was starting is given up, and so is a route.
      gesture = true;
      release();
      const [a, b] = [...fingers.values()];
      pinchLast = { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      pinch.start(Math.hypot(a.x - b.x, a.y - b.y));
    } else if (fingers.size === 1 && !gesture) {
      route = null; // a new finger puts away an old route (a held one will lead, a tap will make a new one)
      setStick(walk, null);
    }
    ensureLoop();
  }, { capture: true, passive: false });

  root.addEventListener('touchmove', (/** @type {TouchEvent} */ e) => {
    let took = false;
    for (const t of e.changedTouches) {
      const f = fingers.get(t.identifier);
      if (!f) continue;
      took = true;
      const p = at(t);
      f.x = p.x; f.y = p.y; f.moveT = now();
      if (Math.hypot(f.x - f.x0, f.y - f.y0) >= tapPx) f.moved = true;
    }
    if (!took) return;
    e.preventDefault();
    e.stopPropagation();
    if (gesture && fingers.size >= 2 && pinchLast) {
      const [a, b] = [...fingers.values()];
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      getWalk()?.player.addOrbit(cx - pinchLast.cx, cy - pinchLast.cy);
      pinchLast = { cx, cy };
      const dir = pinch.move(Math.hypot(a.x - b.x, a.y - b.y));
      if (dir) onZoom(dir);
    }
  }, { capture: true, passive: false });

  const end = (/** @type {TouchEvent} */ e) => {
    let took = false;
    const cancelled = e.type === 'touchcancel';
    for (const t of e.changedTouches) {
      const f = fingers.get(t.identifier);
      if (!f) continue;
      took = true;
      const p = at(t);
      fingers.delete(t.identifier);
      const walk = getWalk();
      if (gesture) { if (fingers.size === 0) { gesture = false; pinchLast = null; } continue; }
      if (leading) { release(); continue; }
      if (!walk || cancelled) continue;
      if (classifyTouch(f.t0, now(), f.x0, f.y0, p.x, p.y, tapPx) === 'tap') tap(walk, p);
    }
    if (!took) return;
    e.preventDefault();
    e.stopPropagation();
  };
  root.addEventListener('touchend', end, { capture: true, passive: false });
  root.addEventListener('touchcancel', end, { capture: true, passive: false });

  return {
    get mode() { return mode; },
    get leading() { return leading; },
    get routing() { return !!route; },
    /** @param {'finger' | 'joystick'} m */
    setMode(m) {
      if (m === mode) return;
      mode = m;
      fingers.clear(); gesture = false; pinchLast = null;
      release();
    },
    /** Lets go of everything: the system menu took the glass, or the walk ended. */
    reset() { fingers.clear(); gesture = false; pinchLast = null; release(); },
    tick,
    stop() { if (handle !== null) caf(handle); handle = null; release(); },
  };
}
