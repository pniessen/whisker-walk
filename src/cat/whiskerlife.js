// THE WHISKERS THAT PAY ATTENTION (cat motion, look only; installed with the cat's life, catlife.js).
// The whiskers are one LineSegments on the head (cathead.js, face.js whiskerGeometry) that never moved, so a sniffing or
// stalking cat had a face with no "attention" in it. Here they sweep forward WHISKER.sweep and fan WHISKER.fan (scale) with a
// fine quiver while she sniffs, stalks or pounces, lie back WHISKER.back when she is scared or swimming, and rest as built in every other
// state (nap, sit, walk). The blend takes WHISKER.blend seconds in and out (cat.userData.whiskerW, -1 back .. 1 forward).
// Only that one object is moved: the fan is its scale about the whisker pad (its position makes up the difference), the sweep
// turns each side about the muzzle in the geometry's own buffer (the two sides turn opposite ways, which one rotation cannot
// do). Nothing else is written: the head's place and turn, the body, state and boxes are untouched. At rest every number is
// exactly what the cat was built with. Reduced motion keeps the blend but not the quiver; a simple cat has no whiskers.
// While she chatters at a bird (cat/chatter.js: userData.chatterW) they come forward too and shake with her head.
// Allocates nothing per frame (the rest copy of the buffer is made once, at first sight of her).

export const WHISKER = Object.freeze({ sweep: 18 * Math.PI / 180, back: 15 * Math.PI / 180, fan: 1.06, quiver: 0.012, hz: 15, chatter: 0.05, blend: 0.15, pivot: Object.freeze([0, -0.06, -0.21]) });

/** The blend each state asks for: forward (1), back (-1), rest (0). @type {Readonly<Record<string, number>>} */
const WANT = Object.freeze({ sniff: 1, stalk: 1, pounce: 1, scared: -1, swim: -1 });

/** Pure: the whiskers' sweep angle (rad, + forward) and fan scale for a blend (-1..1), a time and reduced motion. A chatter (0..1) takes the quiver over: bigger, on the head's wave (-1..1). @param {number} w @param {number} t @param {boolean} reducedMotion @param {{ angle: number, scale: number }} out */
export function whiskerPose(w, t, reducedMotion, out, chatter = 0, wave = 0) {
  out.angle = w * (w > 0 ? WHISKER.sweep : WHISKER.back);
  out.scale = 1 + (WHISKER.fan - 1) * Math.max(0, w);
  if (w !== 0 && !reducedMotion) {
    out.angle += chatter > 0 ? (Math.abs(w) * WHISKER.quiver + chatter * WHISKER.chatter) * wave : Math.abs(w) * WHISKER.quiver * Math.sin(2 * Math.PI * WHISKER.hz * t);
  }
  return out;
}
const POSE = { angle: 0, scale: 1 };

/** @param {import('three').Object3D} cat @param {string} state @param {number} t the cat's own clock @param {boolean} reducedMotion */
export function whiskerLife(cat, state, t, reducedMotion) {
  const ud = cat.userData, whisker = ud.parts?.whiskers?.[0];
  if (!whisker) return;
  const chatter = ud.chatterW ?? 0;
  const want = chatter > 0 ? Math.max(WANT[state] ?? 0, chatter) : WANT[state] ?? 0;
  let w = ud.whiskerW ?? 0, dt = t - (ud.whiskerT ?? t);
  ud.whiskerT = t;
  if (!(dt >= 0 && dt <= 0.25)) dt = WHISKER.blend; // a jump in the clock: finish the blend at once
  w = w < want ? Math.min(want, w + dt / WHISKER.blend) : Math.max(want, w - dt / WHISKER.blend);
  ud.whiskerW = w;
  if (w === 0 && !whisker.userData.swept) return; // at rest, as built
  const p = whiskerPose(w, t, reducedMotion, POSE, chatter, ud.chatterS ?? 0), pv = WHISKER.pivot, k = 1 - p.scale;
  whisker.scale.setScalar(p.scale);
  if (k === 0) whisker.position.set(0, 0, 0); else whisker.position.set(pv[0] * k, pv[1] * k, pv[2] * k); // (no -0 at rest)
  sweep(whisker, p.angle);
  whisker.userData.swept = w !== 0;
}

/** Turn each side's whiskers forward (-z) by `angle` about the vertical through the pivot, from the buffer as built (angle 0 puts it back exactly). @param {import('three').LineSegments} whisker @param {number} angle */
function sweep(whisker, angle) {
  const ud = whisker.userData, attr = whisker.geometry.attributes.position, a = /** @type {Float32Array} */ (attr.array);
  const rest = (ud.rest ??= Float32Array.from(a));
  if (angle === (ud.angle ?? 0)) return;
  ud.angle = angle;
  const c = Math.cos(angle), s = Math.sin(angle), pz = WHISKER.pivot[2];
  for (let i = 0; i < rest.length; i += 3) {
    const x = rest[i], z = rest[i + 2];
    if (angle === 0) { a[i] = x; a[i + 2] = z; continue; }
    const dz = z - pz, side = x < 0 ? -1 : x > 0 ? 1 : 0;
    a[i] = x * c + dz * s * side;
    a[i + 2] = pz - Math.abs(x) * s + dz * c;
  }
  attr.needsUpdate = true;
}
