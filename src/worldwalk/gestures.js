// What a hand on the world map means. Pure: pointer, wheel, key and pad readings in, plain intents out (no DOM, no camera),
// so the tests can play gestures through it. index.js feeds it the events and carries out what comes back.
//
//   one finger (or the left mouse button)  drag: walk her like a stick ({ walk }); a short still touch: a tap ({ tap })
//   two fingers                             pinch: zoom ({ zoom }) and drag: look around ({ pan }) together; moved straight up
//                                           or down side by side: tilt ({ tilt }), fingers up lower, down toward a paper map
//   right or middle mouse drag              look around ({ pan })
//   wheel (a trackpad pinch too)            zoom; with Shift: tilt
//   + or =, -                               zoom in, out
//   pad: right stick look around, L2 / R2 zoom out / in, L1 / R1 tilt lower / toward a paper map
// A second finger landing mid-drag stops the walking stick at once (she stops where she is, no jump), and the finger left
// after a two-finger gesture does nothing until every finger is up.
import { applyDeadZone } from '../gamepadinput.js';

export const TAP_PX = 10;
export const TAP_MS = 700;
export const DRAG_FULL = 70; // px of a drag that is a full push
export const DECIDE_PX = 12; // how far two fingers move before it is clear what they do
export const TILT_PER_PX = 0.006; // radians per pixel of a two-finger tilt (about 260 px top to bottom of the range)
export const WHEEL_ZOOM = 0.0015; // per pixel of wheel: a notch (100 px) is about 16 per cent
export const PINCH_WHEEL_ZOOM = 0.01; // a trackpad pinch arrives as a wheel with ctrl held, in small steps
export const WHEEL_TILT = 0.003;
export const KEY_ZOOM = 1.25;
export const PAD_PAN_PX = 700; // px a second at full right stick
export const PAD_ZOOM = 1.6; // e-folds a second at a full trigger
export const PAD_TILT = 1.1; // radians a second on a shoulder button

/** @typedef {{ walk?: { x: number, z: number, mag: number } | null, tap?: { x: number, y: number }, stop?: true, pan?: { dx: number, dy: number }, zoom?: number, smooth?: true, tilt?: number }} Intent */
/** @typedef {{ id: number, x: number, y: number, type?: string, button?: number }} Pt */

export function createGestures({ now = () => Date.now() } = {}) {
  /** @type {Map<number, { x: number, y: number, x0: number, y0: number }>} */
  const pts = new Map();
  let mode = /** @type {'none' | 'one' | 'two' | 'tilt' | 'pinch' | 'mouse' | 'spent'} */ ('none');
  let oneId = -1, t0 = 0;
  let mouseId = -1;
  const two = () => [...pts.values()].slice(0, 2);
  /** @type {(a: { x: number, y: number }, b: { x: number, y: number }) => { x: number, y: number }} */
  const centre = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  /** Which two-finger gesture this is, from how the two have moved since they both landed (null: not clear yet). */
  function decide() {
    const [a, b] = two();
    const sa = { x: a.x - a.x0, y: a.y - a.y0 }, sb = { x: b.x - b.x0, y: b.y - b.y0 };
    const spread = Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(a.x0 - b.x0, a.y0 - b.y0);
    const m = { x: (sa.x + sb.x) / 2, y: (sa.y + sb.y) / 2 };
    if (Math.abs(spread) < DECIDE_PX && Math.hypot(m.x, m.y) < DECIDE_PX) return null;
    const la = Math.hypot(sa.x, sa.y), lb = Math.hypot(sb.x, sb.y);
    if (Math.min(la, lb) < 4 && Math.max(la, lb) < 3 * DECIDE_PX && Math.abs(spread) < DECIDE_PX) return null; // wait for the other finger's first events
    const sideBySide = Math.abs(a.x0 - b.x0) > Math.abs(a.y0 - b.y0);
    const together = Math.sign(sa.y) === Math.sign(sb.y) && Math.abs(sa.y) > Math.abs(sa.x) && Math.abs(sb.y) > Math.abs(sb.x);
    return sideBySide && together && Math.abs(m.y) > 2 * Math.abs(m.x) && Math.abs(spread) < Math.abs(m.y) ? 'tilt' : 'pinch';
  }
  const g = {
    get mode() { return mode; },
    /** @param {Pt} p @returns {Intent[]} */
    down(p) {
      if (p.type === 'mouse' && (p.button === 1 || p.button === 2)) {
        if (mode !== 'none') return [];
        mode = 'mouse'; mouseId = p.id; pts.set(p.id, { x: p.x, y: p.y, x0: p.x, y0: p.y });
        return [];
      }
      if (p.button !== undefined && p.button > 0) return [];
      if (mode === 'none') {
        pts.set(p.id, { x: p.x, y: p.y, x0: p.x, y0: p.y });
        mode = 'one'; oneId = p.id; t0 = now();
        return [{ stop: true }];
      }
      if (mode === 'one' && p.type !== 'mouse') { // the second finger: the stick lets go, the camera takes over
        pts.set(p.id, { x: p.x, y: p.y, x0: p.x, y0: p.y });
        for (const q of pts.values()) { q.x0 = q.x; q.y0 = q.y; }
        mode = 'two';
        return [{ walk: null }];
      }
      return []; // a third finger, or a finger while the mouse pans
    },
    /** @param {Pt} p @returns {Intent[]} */
    move(p) {
      const q = pts.get(p.id);
      if (!q) return [];
      const was = { x: q.x, y: q.y };
      if (mode === 'one') {
        q.x = p.x; q.y = p.y;
        const vx = p.x - q.x0, vy = p.y - q.y0, n = Math.hypot(vx, vy);
        if (n <= TAP_PX) return [{ walk: null }];
        return [{ walk: { x: vx / n, z: vy / n, mag: Math.min(1, (n - TAP_PX) / DRAG_FULL + 0.35) } }]; // screen right is east, down is south
      }
      if (mode === 'mouse') { q.x = p.x; q.y = p.y; return [{ pan: { dx: p.x - was.x, dy: p.y - was.y } }]; }
      if (mode !== 'two' && mode !== 'pinch' && mode !== 'tilt') { q.x = p.x; q.y = p.y; return []; }
      const [a0, b0] = two();
      const before = { c: centre(a0, b0), d: Math.hypot(a0.x - b0.x, a0.y - b0.y) };
      q.x = p.x; q.y = p.y;
      if (mode === 'two') {
        const m = decide();
        if (!m) return [];
        mode = m;
        // the whole way they moved while it was being decided counts
        const [a, b] = two();
        const c = centre(a, b), c0 = centre({ x: a.x0, y: a.y0 }, { x: b.x0, y: b.y0 });
        if (m === 'tilt') return [{ tilt: (c.y - c0.y) * TILT_PER_PX }];
        const d = Math.hypot(a.x - b.x, a.y - b.y), d0 = Math.hypot(a.x0 - b.x0, a.y0 - b.y0);
        return [{ pan: { dx: c.x - c0.x, dy: c.y - c0.y } }, ...(d > 1 && d0 > 1 ? [{ zoom: d0 / d }] : [])];
      }
      const [a, b] = two();
      const c = centre(a, b), d = Math.hypot(a.x - b.x, a.y - b.y);
      if (mode === 'tilt') return [{ tilt: (c.y - before.c.y) * TILT_PER_PX }];
      return [{ pan: { dx: c.x - before.c.x, dy: c.y - before.c.y } }, ...(d > 1 && before.d > 1 ? [{ zoom: before.d / d }] : [])];
    },
    /** @param {Pt} p @returns {Intent[]} */
    up(p) {
      const q = pts.get(p.id);
      if (!q) return [];
      pts.delete(p.id);
      if (mode === 'one') {
        mode = 'none';
        const still = Math.hypot(p.x - q.x0, p.y - q.y0) <= TAP_PX && now() - t0 <= TAP_MS;
        return still ? [{ walk: null }, { tap: { x: p.x, y: p.y } }] : [{ walk: null }];
      }
      mode = pts.size ? 'spent' : 'none';
      if (mode === 'spent' && p.id === mouseId) mode = 'none';
      return [{ walk: null }];
    },
    /** The browser took the pointer (a scroll, a system gesture): forget it, nothing is a tap. */
    cancel(/** @type {number} */ id) {
      pts.delete(id);
      mode = pts.size && mode !== 'mouse' ? 'spent' : 'none';
      if (!pts.size) mode = 'none';
      return [{ walk: null }];
    },
    /** Everything let go (the window lost focus). */
    reset() { pts.clear(); mode = 'none'; },
  };
  return g;
}

/** A wheel turn: zoom (a trackpad pinch is a wheel with ctrl), or with Shift a tilt. @returns {Intent | null} */
export function wheelIntent({ deltaX = 0, deltaY = 0, deltaMode = 0, shiftKey = false, ctrlKey = false }) {
  const unit = deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1;
  const dy = (deltaY || 0) * unit, dx = (deltaX || 0) * unit;
  if (shiftKey) { const v = dy || dx; return v ? { tilt: v * WHEEL_TILT, smooth: true } : null; } // (some browsers turn a Shift wheel sideways)
  if (!dy) return null;
  return ctrlKey ? { zoom: Math.exp(dy * PINCH_WHEEL_ZOOM) } : { zoom: Math.exp(dy * WHEEL_ZOOM), smooth: true };
}

/** A key's zoom (+ or = in, - out), or null. @returns {Intent | null} */
export function keyIntent(/** @type {string} */ key) {
  if (key === '+' || key === '=') return { zoom: 1 / KEY_ZOOM, smooth: true };
  if (key === '-' || key === '_') return { zoom: KEY_ZOOM, smooth: true };
  return null;
}

/** @type {(b: { value?: number, pressed?: boolean } | number | null | undefined) => number} */
const val = (b) => (b == null ? 0 : typeof b === 'number' ? b : Number(b.value) || (b.pressed ? 1 : 0));

/**
 * A frame of the pad's camera controls: the right stick looks around (pan, in drag pixels), L2 / R2 zoom out / in, L1 / R1 tilt
 * lower / toward a paper map. Null when nothing is held.
 * @param {{ axes?: readonly number[], buttons?: readonly ({ value?: number, pressed?: boolean } | number)[] } | null | undefined} pad
 * @param {number} dt
 */
export function padCamera(pad, dt) {
  if (!pad || !(dt > 0)) return null;
  const axes = pad.axes ?? [], b = pad.buttons ?? [];
  const rs = applyDeadZone(axes[2], axes[3]);
  /** @type {(i: number) => number} */
  const trig = (i) => { const v = val(b[i]); return v > 0.1 ? v : 0; };
  const zoom = trig(6) - trig(7), tilt = (val(b[5]) > 0.5 ? 1 : 0) - (val(b[4]) > 0.5 ? 1 : 0);
  if (!rs.mag && !zoom && !tilt) return null;
  return {
    pan: rs.mag ? { dx: -rs.x * PAD_PAN_PX * dt, dy: -rs.y * PAD_PAN_PX * dt } : null, // (the stick moves the view, so the ground slides the other way)
    zoom: zoom ? Math.exp(zoom * PAD_ZOOM * dt) : 1,
    tilt: tilt * PAD_TILT * dt,
  };
}
