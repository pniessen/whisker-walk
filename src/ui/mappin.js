// The cue language's Map pin (?cues=1): a gold teardrop with a dark outline, about twice any other marker, pulsing every 1.5 s (still when `still`).
// Drawn on the corner map while a job or story step is open; the other markers dim while it shows. 2D canvas only.
import { CUE, cueCss } from '../cues.js';
import { pinToRim } from './minimapmath.js';

export const PIN_BEAT = 1500; // ms between pulses
/** The pin's phase 0..1 at `now` (ms): one beat every PIN_BEAT; 0 when still. */
export const pinBeat = (/** @type {number} */ now, /** @type {boolean} */ still) => (still ? 0 : 0.5 + 0.5 * Math.sin((now / PIN_BEAT) * Math.PI * 2));

// (x, y) is the pin's tip. angle = null: upright, as the quest drop is (the goal is on the map). Else the tip points that way (the goal is past the rim).
// k scales it (1 on the corner map; the world map draws it larger).
export function drawCuePin(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ x, /** @type {number} */ y, /** @type {number | null} */ angle, /** @type {number} */ beat, k = 1) {
  ctx.save();
  ctx.translate(x, y);
  if (angle !== null) ctx.rotate(angle - Math.PI / 2);
  const s = k * (1 + 0.14 * beat);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-15, -17, -12, -32, 0, -32);
  ctx.bezierCurveTo(12, -32, 15, -17, 0, 0);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = '#2a2620';
  ctx.stroke();
  ctx.fillStyle = cueCss(CUE.take);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -20, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#2a2620';
  ctx.fill();
  ctx.restore();
}

// The pin as a map marker: the goal's own spot while it is on the face (the tip on it), else on the rim with the tip pointing toward it.
// p = the goal in pixels from the disc centre (toMap), c = the disc centre.
export function drawPinMarker(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {{ still?: boolean }} */ m, /** @type {{ u: number, v: number }} */ p, /** @type {number} */ radiusPx, /** @type {number} */ c) {
  const beat = pinBeat(Date.now(), !!m.still);
  if (Math.hypot(p.u, p.v) <= radiusPx - 4) { drawCuePin(ctx, c + p.u, c + p.v, null, beat); return; }
  const q = pinToRim(p, radiusPx, 4);
  drawCuePin(ctx, c + q.u, c + q.v, Math.atan2(p.v, p.u), beat);
}
