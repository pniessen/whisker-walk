// Go and Open on the table need a held finger (a sleeve or a brushing hand must not start a walk): the finger stays about
// 200 ms while a ring fills round it, a chime, and the button is pressed for it. Every other click that came from a press on
// such a button is swallowed, the Board's replayed ones included (src/board/boot.js replays a finger as touch events and then
// calls click()). A click with no press before it (a keyboard, a pad, a screen reader) goes through as it always has.
import { phrase } from '../../clanphrases.js';

export const GO_HOLD_MS = 200;
export const HOLD_SLOP_PX = 24; // a finger that slides further was not holding
export const AFTER_PRESS_MS = 1500; // a click this soon after a press on the button belongs to that press
export const HELD_BUTTONS = '[data-dr-place], [data-dr-place-buy]';
const TIP_MS = 1400;

/** @typedef {{ btn: HTMLElement, kind: 'p' | 't', id: number, also: number | null, x: number, y: number, timer: ReturnType<typeof setTimeout> }} Held */

/**
 * @param {{ root: HTMLElement, reduced: () => boolean, sound?: (kind: string) => void, now?: () => number,
 *   setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>, clearTimer?: (id: ReturnType<typeof setTimeout>) => void }} o
 */
export function createHoldToGo({ root, reduced, sound, now = () => Date.now(), setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id) }) {
  const doc = root.ownerDocument;
  let held = /** @type {Held | null} */ (null);
  let pass = /** @type {Element | null} */ (null); // the button being pressed for a finger that held
  let last = /** @type {{ btn: Element, at: number } | null} */ (null);
  const buttonOf = (/** @type {Event} */ ev) => /** @type {HTMLElement | null} */ (/** @type {Element | null} */ (ev.target)?.closest?.(HELD_BUTTONS) ?? null);
  const clearMarks = (/** @type {Element} */ btn) => { for (const el of btn.querySelectorAll('.wwm-hold-ring, .wwm-hold-tip')) el.remove(); };

  function ringOn(/** @type {HTMLElement} */ btn) {
    clearMarks(btn);
    const ring = doc.createElement('span');
    ring.className = reduced() ? 'wwm-hold-ring still' : 'wwm-hold-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<svg viewBox="0 0 40 40" focusable="false"><circle cx="20" cy="20" r="16"></circle></svg>';
    btn.append(ring);
  }
  /** The hold ends with nothing done. `tip`: she let go early, so say what to do. */
  function cancel(tip = false) {
    if (!held) return;
    const { btn, timer } = held;
    held = null;
    clearTimer(timer);
    clearMarks(btn);
    last = { btn, at: now() };
    if (!tip) return;
    const el = doc.createElement('span');
    el.className = 'wwm-hold-tip';
    el.setAttribute('role', 'status');
    el.textContent = phrase('wwm.table.hold');
    btn.append(el);
    setTimer(() => el.remove(), TIP_MS);
  }
  function done() {
    if (!held) return;
    const { btn } = held;
    held = null;
    last = { btn, at: now() };
    clearMarks(btn);
    if (!btn.isConnected) return; // (the card was drawn again under the finger)
    try { sound?.('chime'); } catch { /* quiet is fine */ }
    pass = btn;
    try { btn.click(); } finally { pass = null; }
  }
  function press(/** @type {HTMLElement} */ btn, /** @type {'p' | 't'} */ kind, /** @type {number} */ id, /** @type {number} */ x, /** @type {number} */ y) {
    last = { btn, at: now() };
    // One finger arrives twice where the browser sends both pointer and touch events: the second only adds its name.
    if (held) { if (held.btn === btn && held.kind !== kind) held.also = id; return; }
    ringOn(btn);
    held = { btn, kind, id, also: null, x, y, timer: setTimer(done, GO_HOLD_MS) };
  }
  const isHeld = (/** @type {'p' | 't'} */ kind, /** @type {number} */ id) => !!held && (held.kind === kind ? held.id === id : held.also === id);
  const slid = (/** @type {number} */ x, /** @type {number} */ y) => !!held && Math.hypot(x - held.x, y - held.y) > HOLD_SLOP_PX;
  const touches = (/** @type {Event} */ ev) => [.../** @type {TouchEvent} */ (ev).changedTouches ?? []];
  const pointer = (/** @type {Event} */ ev) => /** @type {PointerEvent} */ (ev);

  /** @type {[EventTarget, string, (ev: Event) => void][]} */
  const on = [
    [root, 'pointerdown', (ev) => { const b = buttonOf(ev), p = pointer(ev); if (b && !(p.button > 0)) press(b, 'p', p.pointerId, p.clientX, p.clientY); }],
    [root, 'touchstart', (ev) => { const b = buttonOf(ev), t = touches(ev)[0]; if (b && t) press(b, 't', t.identifier, t.clientX, t.clientY); }],
    [doc, 'pointermove', (ev) => { const p = pointer(ev); if (isHeld('p', p.pointerId) && slid(p.clientX, p.clientY)) cancel(); }],
    [doc, 'touchmove', (ev) => { if (touches(ev).some((t) => isHeld('t', t.identifier) && slid(t.clientX, t.clientY))) cancel(); }],
    [doc, 'pointerup', (ev) => { if (isHeld('p', pointer(ev).pointerId)) cancel(true); }],
    [doc, 'touchend', (ev) => { if (touches(ev).some((t) => isHeld('t', t.identifier))) cancel(true); }],
    [doc, 'pointercancel', (ev) => { if (isHeld('p', pointer(ev).pointerId)) cancel(); }],
    [doc, 'touchcancel', (ev) => { if (touches(ev).some((t) => isHeld('t', t.identifier))) cancel(); }],
    [root, 'scroll', () => cancel()], // (the list moved under the finger)
    [root, 'contextmenu', (ev) => { if (buttonOf(ev)) ev.preventDefault(); }],
    // Capture, on the map's own root: before the map's and the home screen's click handlers.
    [root, 'click', (ev) => {
      const b = buttonOf(ev);
      if (!b || b === pass) return;
      if (/** @type {MouseEvent} */ (ev).detail > 0 || (last?.btn === b && now() - last.at < AFTER_PRESS_MS)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
    }],
  ];
  for (const [at, type, fn] of on) at.addEventListener(type, fn, true);

  return {
    get holding() { return !!held; },
    cancel: () => cancel(),
    dispose() {
      cancel();
      for (const [at, type, fn] of on) at.removeEventListener(type, fn, true);
      for (const b of root.querySelectorAll(HELD_BUTTONS)) clearMarks(b);
    },
  };
}
