// The spotter's fingers for src/board/touchplay.js (?spotter=1): which fingers are spotters, what they tap or draw, and (in the
// pause menu's joystick mode) which finger holds the stick. A spotter never reaches the steerer's finger list, so it cannot lead,
// cancel or pinch; and this module never writes to the stick. Nothing is saved or sent.
import { classifyTouch } from '../touchinput.js';

/**
 * @typedef {import('./touchplay.js').Walk} Walk
 * @param {{
 *   spotter?: { tap: (walk: Walk, p: { x: number, y: number }) => unknown, drag?: (walk: Walk, p: { x: number, y: number }) => unknown, dragEnd?: () => void },
 *   roles: ReturnType<typeof import('./spotter.js').createRoles>, joystickZone: (x: number, w: number) => boolean,
 *   getWalk: () => Walk | null, now: () => number, tapPx: number,
 * }} deps
 */
export function createSpotFingers({ spotter, roles, joystickZone, getWalk, now, tapPx }) {
  /** @type {Map<number, { x0: number, y0: number, t0: number, x: number, y: number, trail?: boolean }>} */
  const spots = new Map();
  let joyId = /** @type {number | null} */ (null); // joystick mode: the finger holding touchui.js's stick, which is let through
  return {
    /** A finger of the finger-leads mode landed as a spotter. @param {number} id @param {{ x: number, y: number }} p */
    add(id, p) { spots.set(id, { x0: p.x, y0: p.y, t0: now(), x: p.x, y: p.y }); },
    /** @param {number} id */
    has: (id) => spots.has(id),
    /** A spotter finger moved: past a tap's slack it draws. @param {number} id @param {{ x: number, y: number }} p */
    move(id, p) {
      const sp = spots.get(id);
      if (!sp) return false;
      Object.assign(sp, p);
      const walk = getWalk();
      if (walk && spotter?.drag && (sp.trail || Math.hypot(sp.x - sp.x0, sp.y - sp.y0) >= tapPx)) {
        if (!sp.trail) { sp.trail = true; spotter.drag(walk, { x: sp.x0, y: sp.y0 }); }
        spotter.drag(walk, sp);
      }
      return true;
    },
    /** A finger lifted or was cancelled: a spotter's tap rings, a drag ends its stroke. True when it was a spotter's. @param {number} id @param {{ x: number, y: number }} q @param {boolean} cancelled */
    end(id, q, cancelled) {
      if (id === joyId) { joyId = null; roles.setJoystick(false); roles.up(id); } // the stick finger lifted: not ours to stop
      const sp = spots.get(id);
      if (!sp) return false;
      spots.delete(id); roles.up(id);
      const walk = getWalk();
      if (sp.trail) spotter?.dragEnd?.();
      else if (walk && !cancelled && classifyTouch(sp.t0, now(), sp.x0, sp.y0, q.x, q.y, tapPx) === 'tap') spotter?.tap(walk, q);
      return true;
    },
    /**
     * Joystick mode: touchui.js owns the stick and every finger in its zone. While a stick finger is held, a finger landing OUTSIDE
     * the zone is a spotter (true: taken here, so touchui.js cannot turn it into an orbit or a pinch that drops the stick).
     * @param {number} id @param {{ x: number, y: number }} p @param {number} w
     */
    joystickDown(id, p, w) {
      if (!spotter) return false;
      if (joyId === null) { if (joystickZone(p.x, w)) { joyId = id; roles.setJoystick(true); } return false; }
      if (id === joyId || joystickZone(p.x, w) || roles.down(id) !== 'spotter') return false;
      this.add(id, p);
      return true;
    },
    clear() { spots.clear(); joyId = null; },
  };
}
