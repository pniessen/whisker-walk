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
import { pickables, pickAt } from './pick.js';
import { createRoles } from './spotter.js';
import { createSpotFingers } from './spotfingers.js';
import { flowFighting } from '../ui/fightanswer.js';

export const BOARD_TAP_PX = 24; // a finger on this glass moves further than a phone's while it taps (was 10)
export const TAP_MS = 300; // under this, still: a tap; over it (or moved) the finger leads
export const IDLE_STOP_MS = 8000; // a finger resting unmoved this long stops leading (a child who looked away)
export const PING_MS = 700; // a finger held still this long on the ground pings the spot
export const REPLAN_S = 0.5; // a walk after a moving thing looks again this often
export const GREET_M = 1.7; // how close the cat stops beside a cat or person it was sent to
export const STALK_M = 6; // a critter is walked up to at full pace until this close, then stalked
export const CHASE_MAX_S = 25;
export const TOY_STAND_M = 1.3; // the cat stops this far from a toy it has reached
export const TOY_REPLAN_S = 0.4;
export const STUCK_MS = 1600; // a route that has not got any nearer for this long is given up
const BUTTONS = '.tui-btn, .tui-pause, .tui-zoom-btn, .hud-prompt, .board-tray-btn';

/**
 * @typedef {{ setTouchMove: (v: { x: number, z: number, mag: number } | null) => void, addOrbit: (dx: number, dy: number) => void, yaw: number, inputYaw: number | null, perchY: number }} WalkPlayer
 * @typedef {{ cat: { position: { x: number, y: number, z: number } }, areaData: { bounds?: { minX: number, maxX: number, minZ: number, maxZ: number } }, ground?: { flat?: boolean, y: (x: number, z: number) => number, canStep?: (ax: number, az: number, bx: number, bz: number) => boolean }, cameraMode?: boolean, freezeTime?: number, walkingOn?: unknown, perched?: unknown, prompt?: { kind?: string, data?: unknown } | null } & Parameters<typeof pickables>[0]} WalkSession
 * @typedef {{ player: WalkPlayer, session: WalkSession, camera: import('three').Camera, act: (name: string) => void }} Walk
 * @typedef {{ id: number, x0: number, y0: number, t0: number, x: number, y: number, moveT: number, moved: boolean, dead?: boolean }} Finger
 */

/**
 * @param {{
 *   root: Pick<HTMLElement, 'addEventListener'>, wrap: Pick<HTMLElement, 'contains' | 'classList'>,
 *   getWalk: () => Walk | null, onZoom: (dir: number) => void,
 *   size?: () => { w: number, h: number }, flipped?: () => boolean, now?: () => number,
 *   raf?: (fn: (t: number) => void) => unknown, caf?: (h: unknown) => void,
 *   spotter?: { tap: (walk: Walk, p: { x: number, y: number }) => unknown, drag?: (walk: Walk, p: { x: number, y: number }) => unknown, dragEnd?: () => void, reset: () => void },
 *   joystickZone?: (x: number, w: number) => boolean,
 *   ring?: (x: number, y: number, kind: string) => void, sound?: (kind: string) => void, toyMark?: (toy: { x: number, y: number } | null) => void, tapPx?: number,
 * }} deps
 */
export function createTouchPlay(deps) {
  const {
    root, wrap, getWalk, onZoom, spotter,
    joystickZone = (x, w) => (document.body?.classList?.contains('left-handed') ? x > w * 0.6 : x < w * 0.4), // touchui.js's zone split
    size = () => ({ w: window.innerWidth, h: window.innerHeight }),
    flipped = () => document.documentElement.classList.contains('flipped'),
    now = () => performance.now(),
    raf = (fn) => requestAnimationFrame(fn), caf = (h) => cancelAnimationFrame(/** @type {number} */ (h)),
    ring = () => {}, sound = () => {}, toyMark = () => {}, tapPx = BOARD_TAP_PX,
  } = deps;

  let mode = /** @type {'finger' | 'joystick'} */ ('finger');
  /** @type {Map<number, Finger>} */
  const fingers = new Map();
  const roles = createRoles();
  /** Spotter fingers (?spotter=1): a second child's taps and drawn trails. Never in `fingers`, so they cannot lead, cancel or pinch. */
  const spots = createSpotFingers({ spotter, roles, joystickZone, getWalk, now, tapPx });
  let leading = false; // one finger is leading the cat
  let gesture = false; // two fingers are the camera: no finger of this touch leads or taps again until all lift
  let pinchLast = /** @type {{ cx: number, cy: number } | null} */ (null);
  const pinch = createPinchTracker();
  /** @typedef {{ pick: import('./pick.js').Pickable, standoff: number, replan: number, left: number }} Chase */
  let route = /** @type {{ follower: ReturnType<typeof createFollower>, session: unknown, best: number, bestT: number, chase?: Chase, toy?: boolean } | null} */ (null);
  let toy = /** @type {{ x: number, y: number, touched: boolean } | null} */ (null); // a piece on the glass: the cat's toy (src/board/pieces.js)
  let toyWait = 0;
  const memo = {};
  let handle = /** @type {unknown} */ (null);
  let lastT = 0;
  let lastStick = false; // this layer has put a stick on the player that it has not taken off yet

  /** @param {{ clientX: number, clientY: number }} t */ const at = (t) => { const { w, h } = size(); return pagePoint(t.clientX, t.clientY, w, h, flipped()); };

  /** @param {Walk} walk @param {{ x: number, z: number, mag: number } | null} vec */ function setStick(walk, vec) {
    if (vec && !flowFighting()) { walk.player.setTouchMove(vec); lastStick = true; } else if (lastStick) { walk.player.setTouchMove(null); lastStick = false; } // in a ?flow=1 fight a finger on the glass is never a sidestep
  }
  function release() {
    leading = false;
    route = null;
    const walk = getWalk();
    if (walk) setStick(walk, null);
    lastStick = false;
  }

  /** @param {Walk} walk */ const catScreen = (walk) => {
    const p = walk.session?.cat?.position;
    if (!p) return null;
    const { w, h } = size();
    return worldToScreen({ x: p.x, y: p.y + 0.3, z: p.z }, walk.camera, w, h);
  };
  /** @param {WalkPlayer} player */ const yawOf = (player) => (Number.isFinite(player.inputYaw) ? player.inputYaw : player.yaw) ?? 0;

  /** Can the walk take an automatic walk now? Not mid-climb, perched, frozen, in photo mode or off the ground. */
  /** @param {Walk} walk */ const free = (walk) => {
    const s = walk.session;
    return !!s && !s.cameraMode && !((s.freezeTime ?? 0) > 0) && !s.walkingOn && !s.perched && !(walk.player.perchY > 0.05);
  };

  /** @param {Walk} walk @param {{ x: number, z: number }} to */ function startRoute(walk, to) {
    const s = walk.session;
    const from = s.cat.position;
    const way = planRoute(s, { x: from.x, z: from.z }, { x: to.x, z: to.z }, { memo });
    if (!way) return false;
    route = { follower: createFollower(way), session: s, best: Infinity, bestT: now() };
    return true;
  }

  /** Is the walk's prompt the offer from the very cat (or the person's quest or stall) the tap was sent to? */
  /** @param {WalkSession['prompt']} prompt @param {import('./pick.js').Pickable} pick */ const offersGreet = (prompt, pick) => !!prompt && (pick.kind === 'cat' ? prompt.data === pick.ref : /^(quest|market|farm|fair)/.test(String(prompt.kind)));
  /** Walks up to a critter (stalking the last stretch), or to a cat or a person (then the game's own prompt, if it offers one). */
  /** @param {Walk} walk @param {import('./pick.js').Pickable} pick */ function startChase(walk, pick) {
    const standoff = pick.kind === 'critter' ? 1.0 : GREET_M;
    const chase = { pick, standoff, replan: 0, left: CHASE_MAX_S };
    route = { follower: createFollower([]), session: walk.session, best: Infinity, bestT: now(), chase };
    return replanChase(walk);
  }
  /** @param {Walk} walk */ function replanChase(walk) {
    const r = /** @type {NonNullable<typeof route>} */ (route);
    const c = /** @type {Chase} */ (r.chase);
    const from = walk.session.cat.position;
    const way = planRoute(walk.session, { x: from.x, z: from.z }, { x: c.pick.pos.x, z: c.pick.pos.z }, { memo });
    if (!way) { route = null; return false; }
    const critter = c.pick.kind === 'critter';
    r.follower = createFollower(way, { endM: c.standoff, slowM: critter ? STALK_M : 0, slowMag: 0.4 });
    r.best = Infinity; r.bestT = now();
    c.replan = REPLAN_S;
    return true;
  }

  /** @param {Walk} walk @param {{ x: number, y: number }} f */ function tap(walk, f) {
    if (walk.session?.cameraMode) { walk.act('tapWorld'); return; }
    if (!free(walk)) return;
    const { w, h } = size();
    const s = walk.session;
    const g = s.ground;
    const spot = screenToGround(f.x, f.y, w, h, walk.camera, g && g.flat === false ? (x, z) => g.y(x, z) : () => 0, s.cat.position.y);
    const { w: sw, h: sh } = size();
    const pick = pickAt(f, pickables(s), walk.camera, sw, sh);
    if (pick) { if (startChase(walk, pick)) { ring(f.x, f.y, pick.kind === 'critter' ? 'stalk' : 'greet'); ensureLoop(); } else ring(f.x, f.y, 'no'); return; }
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
    const dt = Math.min(0.1, Math.max(0, (t - lastT) / 1000));
    lastT = t;
    // A held finger past the tap time starts leading.
    if (!gesture && fingers.size === 1) {
      const f = /** @type {Finger} */ (fingers.values().next().value);
      if (!f.dead && !f.moved && t - f.t0 >= PING_MS && free(walk)) { // held still: a ping, not a walk (no network, just a ring and a sound)
        const { w, h } = size();
        const g = walk.session.ground;
        if (screenToGround(f.x, f.y, w, h, walk.camera, g && g.flat === false ? (x, z) => g.y(x, z) : () => 0, walk.session.cat.position.y)) { ring(f.x, f.y, 'ping'); sound('ping'); }
        f.dead = true;
        release();
      } else if (!f.dead && !leading && (t - f.t0 >= TAP_MS || f.moved)) { leading = true; route = null; }
    }
    if (toy && !leading && !gesture && fingers.size === 0 && (!route || route.toy)) toyStep(walk, dt);
    if (leading && fingers.size === 1) {
      const f = /** @type {Finger} */ (fingers.values().next().value);
      const c = catScreen(walk);
      const stale = t - f.moveT > IDLE_STOP_MS;
      const { w, h } = size();
      setStick(walk, c && !stale && free(walk) ? fingerLead(c, f, w, h) : null);
    } else if (route) {
      const pos = walk.session?.cat?.position;
      if (!pos || route.session !== walk.session || !free(walk)) { release(); } else {
        const chase = route.chase;
        if (chase) {
          chase.left -= dt;
          chase.replan -= dt;
          if (chase.replan <= 0 && !replanChase(walk)) { release(); chase.left = 0; }
        }
        const vec = route && !(chase && chase.left <= 0) ? route.follower.step(pos, yawOf(walk.player)) : null;
        if (!vec) {
          const arrived = !!(chase && route && chase.left > 0);
          release();
          if (arrived && chase && chase.pick.kind !== 'critter' && offersGreet(walk.session.prompt, chase.pick)) walk.act('interact'); // the game's own greet, only if the prompt is this one's
        } else if (route) {
          setStick(walk, vec);
          const d = distToGoal(route, pos);
          if (d < route.best - 0.05) { route.best = d; route.bestT = t; } else if (t - route.bestT > STUCK_MS) release();
        }
      }
    }
    if (fingers.size > 0 || route || toy) ensureLoop();
  }
  /** The cat goes to a piece's toy, stalking the last 4 m, stopping beside it; a hand on the piece (wiggling it) makes the cat run. */
  /** @param {Walk} walk @param {number} dt */ function toyStep(walk, dt) {
    toyWait -= dt;
    if (toyWait > 0) return;
    toyWait = TOY_REPLAN_S;
    const s = walk.session;
    const stop = () => { if (route?.toy) release(); };
    if (!free(walk) || !toy) { stop(); return; }
    const { w, h } = size();
    const g = s.ground;
    const spot = screenToGround(toy.x, toy.y, w, h, walk.camera, g && g.flat === false ? (x, z) => g.y(x, z) : () => 0, s.cat.position.y);
    const pos = s.cat.position;
    if (!spot || Math.hypot(spot.x - pos.x, spot.z - pos.z) <= TOY_STAND_M) { stop(); return; }
    const way = planRoute(s, { x: pos.x, z: pos.z }, { x: spot.x, z: spot.z }, { memo });
    if (!way) { stop(); return; }
    route = { follower: createFollower(way, { endM: TOY_STAND_M, slowM: toy.touched ? 0 : 4, slowMag: 0.4 }), session: s, best: Infinity, bestT: now(), toy: true };
  }
  /** Distance still to go, for the stuck check (the straight line to the end of the route). */
  /** @param {NonNullable<typeof route>} r @param {{ x: number, z: number }} pos */ function distToGoal(r, pos) {
    const last = r.follower.last;
    return last ? Math.hypot(last.x - pos.x, last.z - pos.z) : 0;
  }
  function ensureLoop() { if (handle === null) handle = raf(tick); }

  // ---- the fingers ------------------------------------------------------------------------------------------------
  /** @param {Touch} t */ const mine = (t) => !!t.target && wrap.contains(/** @type {Node} */ (t.target)) && !wrap.classList.contains('hidden') && !(/** @type {Element} */ (t.target).closest && /** @type {Element} */ (t.target).closest(BUTTONS));

  root.addEventListener('touchstart', (/** @type {TouchEvent} */ e) => {
    const walk = getWalk();
    if (!walk) return;
    if (mode === 'joystick') { joystickStart(e); return; }
    let took = false;
    let steered = false; // a finger that is not a spotter landed
    for (const t of e.changedTouches) {
      if (!mine(t)) continue;
      took = true;
      const p = at(t);
      const n = now();
      if (spotter && !gesture && roles.down(t.identifier) === 'spotter') { spots.add(t.identifier, p); continue; }
      steered = true;
      fingers.set(t.identifier, { id: t.identifier, x0: p.x, y0: p.y, t0: n, x: p.x, y: p.y, moveT: n, moved: false });
    }
    if (!took) return;
    e.preventDefault();
    e.stopPropagation();
    if (!steered) return; // only spotters landed: the steerer's walk is not touched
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

  /** Joystick mode with a spotter (src/board/spotfingers.js): fingers outside the stick's zone, while the stick is held, are spotters. @param {TouchEvent} e */
  function joystickStart(e) {
    const { w } = size();
    let took = false;
    for (const t of e.changedTouches) if (mine(t) && spots.joystickDown(t.identifier, at(t), w)) took = true;
    if (took) { e.preventDefault(); e.stopPropagation(); }
  }

  root.addEventListener('touchmove', (/** @type {TouchEvent} */ e) => {
    let took = false;
    for (const t of e.changedTouches) {
      if (spots.move(t.identifier, at(t))) { took = true; continue; }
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
      if (spots.end(t.identifier, at(t), cancelled)) { took = true; continue; }
      const f = fingers.get(t.identifier);
      if (!f) continue;
      took = true;
      const p = at(t);
      fingers.delete(t.identifier);
      roles.up(t.identifier);
      const walk = getWalk();
      if (gesture) { if (fingers.size === 0) { gesture = false; pinchLast = null; } continue; }
      if (f.dead) { if (leading) release(); continue; }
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
    get roles() { return roles; },
    get routing() { return !!route; },
    /** @param {'finger' | 'joystick'} m */
    setMode(m) {
      if (m === mode) return;
      mode = m;
      fingers.clear(); spots.clear(); roles.clear(); gesture = false; pinchLast = null;
      release();
    },
    /** Lets go of everything: the system menu took the glass, or the walk ended. */
    reset() { fingers.clear(); spots.clear(); roles.clear(); spotter?.reset(); gesture = false; pinchLast = null; toy = null; toyMark(null); release(); },
    /** A piece is on the glass (display px, the page's frame) or is not (null). @param {{ x: number, y: number, touched: boolean } | null} t */
    setToy(t) {
      const had = !!toy;
      if (t && toy && t.x === toy.x && t.y === toy.y && t.touched === toy.touched) return;
      const { w, h } = size();
      toy = t ? { ...pagePoint(t.x, t.y, w, h, flipped()), touched: t.touched } : null;
      toyMark(toy);
      if (!t) { if (had && route?.toy) release(); return; }
      if (!had) toyWait = 0;
      ensureLoop();
    },
    get toy() { return toy; },
    tick,
    stop() { if (handle !== null) caf(handle); handle = null; release(); },
  };
}
