import { joystickVector, classifyTouch, pagePoint } from '../touchinput.js';
// A finger's position in the page's frame (pagePoint: mirrored while the page is turned around, html.flipped).
const at = (t) => pagePoint(t.clientX, t.clientY, window.innerWidth, window.innerHeight, document.documentElement?.classList?.contains('flipped') === true);
import { createPinchTracker } from '../camzoom.js';
import { PAW } from './pawicon.js';
import { createRideButtons } from './ridebuttons.js';

// A second finger that lands within PINCH_PAIR_MS of a first finger that has
// not moved more than STILL_PX is that finger's pinch partner, wherever on the
// screen either of them landed. Without this the 40/60 zone split decides:
// on a 390 px portrait phone a pinch in the middle of the screen often puts
// one finger in the joystick zone, and the cat walks off instead of zooming.
export const PINCH_PAIR_MS = 150;
const STILL_PX = 10;

// Screen-space joystick clamp radius, in px — matches the plan's spec (60px
// max radius, tuned so the nub travel feels right on a phone-sized thumb).
const MAX_R = 60;
const DEAD = 0.15;

// The paw's climb badge (controls review, 2026-11-19): ⬆ when a climb is in
// reach, ⬇ when the cat is up on something and the paw would hop down. The
// spoken name says the same.
export const CLIMB_LABEL = Object.freeze({ up: 'Climb up', down: 'Hop down', null: 'Pounce or climb' });
const CLIMB_MARK = Object.freeze({ up: '⬆', down: '⬇' });

export function detectTouch() {
  try {
    return window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

// How long after a touch on a button a click is still treated as that touch's
// synthesized click (browsers send it after touchend, up to ~300 ms later).
const TOUCH_CLICK_GUARD_MS = 700;

/**
 * The touch state the button listeners share: `down` holds the ids of the
 * touches now on a button (a touch that fired and has not lifted yet);
 * `endedAt` is when the last such touch lifted.
 * @typedef {{ down: Set<number>, endedAt: number }} ButtonTouches
 */

// Add multi-touch safe listeners to action buttons. Touch: fire on touchstart
// (since click won't fire while another touch is down); click: fire only if the
// click is not from a touch. Browsers without sourceCapabilities (Safari) cannot
// say so, so a click is also ignored while a button touch is down, or within
// TOUCH_CLICK_GUARD_MS of one lifting, which is when its synthesized click comes.
/** @param {HTMLElement[] | NodeListOf<HTMLElement>} buttons @param {ButtonTouches} buttonTouches @param {(name: string) => unknown} onAction */
function attachButtonListeners(buttons, buttonTouches, onAction) {
  for (const btn of buttons) {
    const btnEl = /** @type {HTMLElement} */ (btn);
    const action = /** @type {string} */ (btnEl.dataset.action);
    btnEl.addEventListener('touchstart', (/** @type {TouchEvent} */ e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        buttonTouches.down.add(t.identifier);
        onAction(action);
      }
    }, { passive: false });
    /** @param {TouchEvent} e */
    const release = (e) => {
      for (const t of e.changedTouches) buttonTouches.down.delete(t.identifier);
      buttonTouches.endedAt = performance.now();
    };
    btnEl.addEventListener('touchend', release);
    btnEl.addEventListener('touchcancel', release);
    btnEl.addEventListener('click', (/** @type {PointerEvent} */ e) => {
      let isTouchClick = false;
      try {
        isTouchClick = (/** @type {{ sourceCapabilities?: { firesTouchEvents?: boolean } }} */ (e).sourceCapabilities?.firesTouchEvents) ?? false;
      } catch {
        // sourceCapabilities is not always available; the guards below cover that case.
      }
      if (isTouchClick) return;
      if (buttonTouches.down.size > 0) return;
      if (performance.now() - buttonTouches.endedAt < TOUCH_CLICK_GUARD_MS) return;
      onAction(action);
    });
  }
}

// Some hybrid devices (touchscreen laptops, some tablets in desktop mode)
// report `pointer: fine` from matchMedia yet still send real touch events.
// Callers wire this up once at boot; the first touchstart anywhere upgrades
// them into touch mode. Returns an unsubscribe function.
export function onFirstTouch(callback) {
  const handler = () => {
    window.removeEventListener('touchstart', handler);
    callback();
  };
  window.addEventListener('touchstart', handler, { passive: true });
  return () => window.removeEventListener('touchstart', handler);
}

// Renders the touch control layer into `root` (the #hud element) and wires
// up joystick / orbit / action-button touch handling.
//
// callbacks = { onMove(vec|null), onOrbit(dx, dy), onAction(name), onZoom(dir) }
// action names: pounce | meow | camera | pause | interact | tapWorld |
// zoomIn | zoomOut (the + / − camera zoom pair, on screen only with the
// "Zoom buttons on screen" switch: setZoomButtons). onZoom(dir) is the
// two-finger pinch on the orbit area: -1 zoom in (fingers apart), +1 zoom out.
// The yarn button went in the controls review (2026-11-19): yarn balls lie
// around to find now. The photo button keeps its place in the 2x2 cluster
// (style.css), so nothing the children know moves.
// opts = { leftHanded } — settings.leftHanded at construction time; mirrors
// the joystick/orbit zone split (see touchstart below) and, via the
// body.left-handed CSS class, the action cluster / pause button positions
// (see style.css). Use setLeftHanded() on the returned handle to change it
// live without recreating the touch UI.
export function createTouchUI(root, callbacks, opts = /** @type {{ leftHanded?: boolean, tapPx?: number }} */ ({})) {
  const { onMove, onOrbit, onAction, onZoom = () => {}, onKick = () => {} } = callbacks;
  const tapPx = opts.tapPx ?? 10; // how far a finger may move and still be a tap (the Board console passes a wider one)
  let leftHanded = !!opts.leftHanded;
  document.body.classList.toggle('left-handed', leftHanded);

  const wrap = document.createElement('div');
  wrap.className = 'touch-ui hidden';
  wrap.innerHTML = `
    <div class="tui-joystick-rest" id="tui-joystick-rest" aria-hidden="true"></div>
    <div class="tui-joystick hidden" id="tui-joystick">
      <div class="tui-joystick-base"></div>
      <div class="tui-joystick-nub"></div>
    </div>
    <div class="tui-actions" id="tui-actions">
      <button class="tui-btn" type="button" data-action="pounce" aria-label="${CLIMB_LABEL['null']}">${PAW}<span class="tui-badge" aria-hidden="true"></span><span class="tui-label">pounce</span></button>
      <button class="tui-btn" type="button" data-action="meow" aria-label="Meow">😺<span class="tui-label">meow</span></button>
      <button class="tui-btn" type="button" data-action="camera" aria-label="Photo">📷<span class="tui-label">photo</span></button>
    </div>
    <button class="tui-pause" type="button" id="tui-pause" aria-label="Pause">⏸</button>
    <div class="tui-zoom" id="tui-zoom">
      <button class="tui-zoom-btn" type="button" data-action="zoomIn" aria-label="Zoom in">+</button>
      <button class="tui-zoom-btn" type="button" data-action="zoomOut" aria-label="Zoom out">−</button>
    </div>
  `;
  root.appendChild(wrap);

  const paw = /** @type {HTMLElement} */ (wrap.querySelector('.tui-btn[data-action="pounce"]'));
  const pawBadge = /** @type {HTMLElement} */ (paw.querySelector('.tui-badge'));
  // The words under the buttons: the walk's, or the skateboard's while she rides (ridebuttons.js). Made before the climb or the float can change.
  const words = createRideButtons({ wrap, paw, walkName: () => CLIMB_LABEL[climb ?? 'null'], floatOn: () => kickMode });
  let climb = /** @type {'up' | 'down' | null} */ (null);
  function setClimb(kind) {
    const next = kind === 'up' || kind === 'down' ? kind : null;
    if (next === climb) return;
    climb = next;
    paw.dataset.climb = next ?? '';
    pawBadge.textContent = next ? CLIMB_MARK[next] : '';
    words.paintPaw();
  }
  // The Reef's kick (the pounce slot, held): where the place floats, the big paw button is HELD to rise and let go to sink (setKick). Elsewhere it is
  // the pounce button it always was, and none of this runs.
  let kickMode = false;
  let kicking = false;
  function kick(on) {
    if (kicking === on) return;
    kicking = on;
    paw.classList.toggle('tui-kicking', on);
    onKick(on);
  }
  paw.addEventListener('touchstart', (e) => { if (kickMode) { e.preventDefault(); kick(true); } }, { passive: false });
  for (const type of ['touchend', 'touchcancel']) paw.addEventListener(type, (e) => { if (kickMode) { e.preventDefault(); kick(false); } }, { passive: false });
  const joystick = /** @type {HTMLElement} */ (wrap.querySelector('#tui-joystick'));
  const rest = /** @type {HTMLElement} */ (wrap.querySelector('#tui-joystick-rest'));
  // The resting ring shows the way to move before any touch: from the start
  // of each walk until the first finger lands on the move side.
  let visible = false;
  function restOn() { rest.classList.remove('gone'); }
  function restOff() { rest.classList.add('gone'); }
  const nub = /** @type {HTMLElement} */ (wrap.querySelector('.tui-joystick-nub'));

  let joyTouch = /** @type {{ id: number, originX: number, originY: number, lastX: number, lastY: number, startT: number } | null} */ (null); // { id, originX, originY, lastX, lastY, startT }
  let orbitTouch = /** @type {{ id: number, lastX: number, lastY: number, startX: number, startY: number, startT: number, pinched: boolean } | null} */ (null); // { id, lastX, lastY, startX, startY, startT, pinched }
  // A second finger on the orbit area (or any second finger that arrives
  // right behind a still first one, see PINCH_PAIR_MS) turns the orbit drag
  // into a pinch: { id, x, y }. Once pinched, the orbit finger never orbits
  // or taps again until it lifts, even if the other finger lifts first — no
  // camera swing and no stray photo at the end of a pinch.
  let pinchTouch = /** @type {{ id: number, x: number, y: number } | null} */ (null);
  const pinch = createPinchTracker();
  const spread = () => { const p = /** @type {NonNullable<typeof pinchTouch>} */ (pinchTouch); const o = /** @type {NonNullable<typeof orbitTouch>} */ (orbitTouch); return Math.hypot(p.x - o.lastX, p.y - o.lastY); };

  function showJoystick(x, y) {
    joystick.classList.remove('hidden');
    joystick.style.left = `${x}px`;
    joystick.style.top = `${y}px`;
    nub.style.transform = 'translate(0px, 0px)';
    onMove({ x: 0, z: 0, mag: 0 });
  }

  function moveJoystick(x, y) {
    const jt = /** @type {NonNullable<typeof joyTouch>} */ (joyTouch); jt.lastX = x;
    jt.lastY = y;
    const vec = joystickVector(jt.originX, jt.originY, x, y, MAX_R, DEAD);
    const dx = x - jt.originX;
    const dy = y - jt.originY;
    const dist = Math.min(Math.hypot(dx, dy), MAX_R);
    const angle = Math.atan2(dy, dx);
    nub.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px)`;
    onMove(vec);
  }

  function hideJoystick() {
    joystick.classList.add('hidden');
  }

  function isButtonTarget(target) {
    return !!(target && target.closest && target.closest('.tui-btn, .tui-pause, .tui-zoom-btn'));
  }

  // The prompt pill (#hud-prompt, tappable when a touch interaction is
  // available) sits visually above .touch-ui but shares the same screen
  // region. Ignore touches that land on it so its own click handler fires
  // instead of this layer stealing them as a joystick/orbit/tapWorld touch.
  function isPromptTarget(target) {
    return !!(target && target.closest && target.closest('.hud-prompt'));
  }

  wrap.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      if (isButtonTarget(t.target) || isPromptTarget(t.target)) continue; // let the button's own click handler fire
      e.preventDefault();
      /** @type {HTMLElement | null} */ (document.activeElement)?.blur?.(); // preventDefault keeps focus, and the open errands list is held by it: a touch on the world closes it
      const { x, y } = at(t);
      // left-handed mirrors the zone split: joystick lives in the right 40%
      // instead of the left, orbit-drag takes the remaining (left) 60%.
      const inJoystickZone = leftHanded ? x > window.innerWidth * 0.6 : x < window.innerWidth * 0.4;
      const now = performance.now();
      const fresh = (f, sx, sy) => now - f.startT <= PINCH_PAIR_MS && Math.hypot(f.lastX - sx, f.lastY - sy) <= STILL_PX;
      if (orbitTouch && !pinchTouch && !orbitTouch.pinched && fresh(orbitTouch, orbitTouch.startX, orbitTouch.startY)) {
        // A pinch whose second finger landed in the joystick zone.
        pinchTouch = { id: t.identifier, x, y };
        orbitTouch.pinched = true;
        pinch.start(spread());
      } else if (joyTouch && !orbitTouch && fresh(joyTouch, joyTouch.originX, joyTouch.originY)) {
        // A pinch whose FIRST finger landed in the joystick zone: that finger
        // has not left the dead zone, so the cat has not moved. Drop the
        // joystick and make the two fingers a pinch.
        orbitTouch = {
          id: joyTouch.id, lastX: joyTouch.lastX, lastY: joyTouch.lastY,
          startX: joyTouch.originX, startY: joyTouch.originY, startT: joyTouch.startT, pinched: true,
        };
        joyTouch = null;
        hideJoystick();
        onMove(null);
        pinchTouch = { id: t.identifier, x, y };
        pinch.start(spread());
      } else if (joyTouch === null && inJoystickZone) {
        joyTouch = { id: t.identifier, originX: x, originY: y, lastX: x, lastY: y, startT: now };
        restOff();
        showJoystick(x, y);
      } else if (orbitTouch === null) {
        orbitTouch = { id: t.identifier, lastX: x, lastY: y, startX: x, startY: y, startT: now, pinched: false };
      } else if (pinchTouch === null && !orbitTouch.pinched) {
        pinchTouch = { id: t.identifier, x, y };
        orbitTouch.pinched = true;
        pinch.start(spread());
      }
    }
  }, { passive: false });

  wrap.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (joyTouch && t.identifier === joyTouch.id) {
        e.preventDefault();
        const p = at(t); moveJoystick(p.x, p.y);
      } else if (orbitTouch && t.identifier === orbitTouch.id) {
        e.preventDefault();
        const p = at(t);
        const dx = p.x - orbitTouch.lastX;
        const dy = p.y - orbitTouch.lastY;
        orbitTouch.lastX = p.x;
        orbitTouch.lastY = p.y;
        if (!orbitTouch.pinched) onOrbit(dx, dy);
      } else if (pinchTouch && t.identifier === pinchTouch.id) {
        e.preventDefault();
        const p = at(t);
        pinchTouch.x = p.x;
        pinchTouch.y = p.y;
      }
    }
    if (pinchTouch && orbitTouch) {
      const dir = pinch.move(spread());
      if (dir) onZoom(dir);
    }
  }, { passive: false });

  function handleTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (joyTouch && t.identifier === joyTouch.id) {
        e.preventDefault();
        joyTouch = null;
        hideJoystick();
        onMove(null);
      } else if (orbitTouch && t.identifier === orbitTouch.id) {
        e.preventDefault();
        const cls = classifyTouch(
          orbitTouch.startT, performance.now(),
          orbitTouch.startX, orbitTouch.startY, at(t).x, at(t).y, tapPx
        );
        const pinched = orbitTouch.pinched;
        orbitTouch = null;
        // Lifting either pinch finger ends the pinch; the finger left down
        // does nothing until it lifts (it does not snap back to orbiting).
        pinchTouch = null;
        if (cls === 'tap' && !pinched) onAction('tapWorld');
      } else if (pinchTouch && t.identifier === pinchTouch.id) {
        e.preventDefault();
        pinchTouch = null;
      }
    }
  }
  wrap.addEventListener('touchend', handleTouchEnd, { passive: false });
  wrap.addEventListener('touchcancel', handleTouchEnd, { passive: false });
  // The page itself may be zoomed (the viewport no longer forbids it, for
  // low-vision players), but a pinch in a walk zooms the camera, not the
  // page: touch-action: none plus the
  // preventDefaults above stop it on most browsers; Safari's own gesture
  // events are the remaining path, so they are cancelled too. On `root`
  // (#hud), not just this layer, so a pinch that starts on another HUD piece
  // (the corner map canvas sits above .touch-ui inside #hud) cannot zoom the
  // page either. #hud is hidden outside a walk, so the home base, menus and
  // settings keep the browser's zoom.
  for (const type of ['gesturestart', 'gesturechange']) {
    root.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  }

  /** @type {ButtonTouches} */
  const buttonTouches = { down: new Set(), endedAt: -Infinity };
  attachButtonListeners(wrap.querySelectorAll('.tui-btn'), buttonTouches, onAction);
  /** @type {HTMLElement} */ (wrap.querySelector('#tui-pause')).addEventListener('click', () => onAction('pause'));
  attachButtonListeners(wrap.querySelectorAll('.tui-zoom-btn'), buttonTouches, onAction);

  return {
    setVisible(v) {
      // Coming back from hidden is a new walk: the ring rests again, and the
      // paw has no badge until the walk says so.
      if (v && !visible) { restOn(); setClimb(null); }
      visible = !!v;
      wrap.classList.toggle('hidden', !v);
      if (!v) {
        words.setRide(null); // a walk that ends while she rides gives the buttons their walking words back
        joyTouch = null;
        orbitTouch = null;
        pinchTouch = null;
        hideJoystick();
      }
    },
    // The word under each action button. `on` is true / false for all three,
    // or { pounce, meow, camera } to say which still show theirs (a
    // button keeps its word until it has been used twice: main.js counts).
    // The pounce slot becomes the kick button (the Reef) or goes back to pounce. Letting go of the button ends a kick in progress.
    setKick(on) {
      const next = !!on;
      if (next === kickMode) return;
      kickMode = next;
      if (!next) kick(false);
      paw.dataset.kick = next ? '1' : '';
      words.paintPaw();
    },
    setLabels: words.setLabels,
    // The skateboard's words while she rides (boardlive.js, on the bus); null gives the walk's back.
    setRide: words.setRide,
    // The resting ring shows again (the guided first walk's step 1, when a
    // first touch put it away and the cat still has not walked). Never while
    // a thumb is on the move side.
    restAgain() {
      if (visible && joyTouch === null) restOn();
    },
    // Live-applies settings.leftHanded (homebase checkbox): flips the
    // touchstart zone split above AND, via the CSS class, the action
    // cluster (bottom-right -> bottom-left) / pause button (top-left ->
    // top-right) positions in style.css. Drops any touch in flight so a
    // mid-drag flip can't leave a joystick anchored on the wrong side.
    // 'up', 'down' or null: the paw's climb badge and its spoken name.
    setClimb,
    // The + / − pair on screen, or not (settings.zoomButtons; off by default
    // since the controls review: pinch, the wheel and the pause card's View
    // chips zoom). The body class shows it (style.css).
    setZoomButtons(v) {
      document.body.classList.toggle('zoom-buttons', !!v);
    },
    setLeftHanded(v) {
      leftHanded = !!v;
      document.body.classList.toggle('left-handed', leftHanded);
      joyTouch = null;
      orbitTouch = null;
      pinchTouch = null;
      hideJoystick();
    },
  };
}
