// THE WHISKERS THAT PAY ATTENTION (cat motion, look only; installed with the cat's life, catlife.js).
// The whiskers are one LineSegments on the head (cathead.js, face.js whiskerGeometry) that never moved, so a sniffing or
// stalking cat had a face with no "attention" in it. Here they sweep forward WHISKER.sweep and fan WHISKER.fan (scale) with a
// fine quiver while she sniffs, stalks or pounces, lie back WHISKER.back when she is scared, and rest as built in every other
// state (nap, sit, walk). The blend takes WHISKER.blend seconds in and out (cat.userData.whiskerW, -1 back .. 1 forward).
// Only the four pad whiskers a side move, in the geometry's own buffer: each is turned and fanned about ITS OWN ROOT, so every
// root stays on the muzzle where it was built (a turn about the head's midline carried the roots centimetres off it). The two
// sides turn opposite ways. The brow whiskers share the buffer and are left as built. Nothing else is written: the object's own
// position, turn and scale, the head, the body, state and boxes are untouched. At rest every number is exactly what the cat was
// built with. Reduced motion keeps the blend but not the quiver; a simple cat has no whiskers.
// Allocates nothing per frame (the rest copy of the buffer is made once, at first sight of her).

import { WHISKERS } from './face.js';

export const WHISKER = Object.freeze({ sweep: 18 * Math.PI / 180, back: 15 * Math.PI / 180, fan: 1.06, quiver: 0.012, hz: 15, blend: 0.15 });
// How the buffer is laid out (face.js whiskerGeometry): per side the pad curves, then the brow curves; a curve starts at its root.
const CURVE = WHISKERS.seg * 2 * 3, PADS = WHISKERS.pad.length * CURVE, SIDE = PADS + WHISKERS.brow.length * CURVE;

/** The blend each state asks for: forward (1), back (-1), rest (0). @type {Readonly<Record<string, number>>} */
const WANT = Object.freeze({ sniff: 1, stalk: 1, pounce: 1, scared: -1 });

/** Pure: the whiskers' sweep angle (rad, + forward) and fan scale for a blend (-1..1), a time and reduced motion. @param {number} w @param {number} t @param {boolean} reducedMotion @param {{ angle: number, scale: number }} out */
export function whiskerPose(w, t, reducedMotion, out) {
  out.angle = w * (w > 0 ? WHISKER.sweep : WHISKER.back);
  out.scale = 1 + (WHISKER.fan - 1) * Math.max(0, w);
  if (w !== 0 && !reducedMotion) out.angle += Math.abs(w) * WHISKER.quiver * Math.sin(2 * Math.PI * WHISKER.hz * t);
  return out;
}
const POSE = { angle: 0, scale: 1 };

/** @param {import('three').Object3D} cat @param {string} state @param {number} t the cat's own clock @param {boolean} reducedMotion */
export function whiskerLife(cat, state, t, reducedMotion) {
  const ud = cat.userData, whisker = ud.parts?.whiskers?.[0];
  if (!whisker) return;
  const want = WANT[state] ?? 0;
  let w = ud.whiskerW ?? 0, dt = t - (ud.whiskerT ?? t);
  ud.whiskerT = t;
  if (!(dt >= 0 && dt <= 0.25)) dt = WHISKER.blend; // a jump in the clock: finish the blend at once
  w = w < want ? Math.min(want, w + dt / WHISKER.blend) : Math.max(want, w - dt / WHISKER.blend);
  ud.whiskerW = w;
  if (w === 0 && !whisker.userData.swept) return; // at rest, as built
  const p = whiskerPose(w, t, reducedMotion, POSE);
  sweep(whisker, p.angle, p.scale);
  whisker.userData.swept = w !== 0;
}

/** Turn each pad whisker forward (-z) by `angle` and lengthen it by `scale`, about its own root, from the buffer as built (0 and 1 put it back exactly). @param {import('three').LineSegments} whisker @param {number} angle @param {number} scale */
function sweep(whisker, angle, scale) {
  const ud = whisker.userData, attr = whisker.geometry.attributes.position, a = /** @type {Float32Array} */ (attr.array);
  const rest = (ud.rest ??= Float32Array.from(a));
  if (angle === (ud.angle ?? 0) && scale === (ud.fan ?? 1)) return;
  ud.angle = angle; ud.fan = scale;
  const c = Math.cos(angle), s = Math.sin(angle), built = angle === 0 && scale === 1;
  for (let at = 0; at < rest.length; at += SIDE) {
    for (let root = at; root < at + PADS; root += CURVE) {
      const rx = rest[root], ry = rest[root + 1], rz = rest[root + 2], side = rx < 0 ? -1 : 1;
      for (let i = root; i < root + CURVE; i += 3) {
        if (built) { a[i] = rest[i]; a[i + 1] = rest[i + 1]; a[i + 2] = rest[i + 2]; continue; }
        const dx = (rest[i] - rx) * scale, dz = (rest[i + 2] - rz) * scale;
        a[i] = rx + dx * c + dz * s * side;
        a[i + 1] = ry + (rest[i + 1] - ry) * scale;
        a[i + 2] = rz - dx * side * s + dz * c;
      }
    }
  }
  attr.needsUpdate = true;
}
