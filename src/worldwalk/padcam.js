// The pad's camera on the world map (right stick, triggers, shoulders): lazy,
// with padmap.js, fetched when a pad is first seen, so the map's first file carries none of it (moved from gestures.js).
import { applyDeadZone } from '../gamepadinput.js';

export const PAD_PAN_PX = 700; // px a second at full right stick
export const PAD_ZOOM = 1.6; // e-folds a second at a full trigger
export const PAD_TILT = 1.1; // radians a second on a shoulder button

const val = (/** @type {{ value?: number, pressed?: boolean } | number | null | undefined} */ b) => (b == null ? 0 : typeof b === 'number' ? b : Number(b.value) || (b.pressed ? 1 : 0));

/**
 * A frame of the pad's camera controls: the right stick looks around (pan, in drag pixels), L2 / R2 zoom out / in, L1 / R1 tilt
 * lower / toward a paper map. Null when nothing is held.
 * @param {{ axes?: readonly number[], buttons?: readonly ({ value?: number, pressed?: boolean } | number)[] } | null | undefined} pad
 */
export function padCamera(pad, /** @type {number} */ dt) {
  if (!pad || !(dt > 0)) return null;
  const axes = pad.axes ?? [], b = pad.buttons ?? [];
  const rs = applyDeadZone(axes[2], axes[3]);
  const trig = (/** @type {number} */ i) => { const v = val(b[i]); return v > 0.1 ? v : 0; };
  const zoom = trig(6) - trig(7), tilt = (val(b[5]) > 0.5 ? 1 : 0) - (val(b[4]) > 0.5 ? 1 : 0);
  if (!rs.mag && !zoom && !tilt) return null;
  return {
    pan: rs.mag ? { dx: -rs.x * PAD_PAN_PX * dt, dy: -rs.y * PAD_PAN_PX * dt } : null, // (the stick moves the view, so the ground slides the other way)
    zoom: zoom ? Math.exp(zoom * PAD_ZOOM * dt) : 1,
    tilt: tilt * PAD_TILT * dt,
  };
}

