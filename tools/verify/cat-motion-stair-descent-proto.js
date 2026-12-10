// PROTOTYPE of the three descent motions in docs/superpowers/specs/2026-12-10-cat-motion-stair-descent-design.md, for the
// mock-up pictures only (cat-motion-stair-descent.html). Nothing under src/ imports this. Call it after animateCat() and
// stairClimb(), as the real layer would run. `down` is 0..1 (the climb's negative share); `hop` is 0..1 through the hop.
import { giveLeg, giveLift } from '/src/cat/landgive.js';

export const DESCENT = {
  brace: { fore: 0.24, reach: 0.08, pitch: 0.03 }, // rad
  low: { give: 0.7, pitch: 0.11, drop: 0.016, tail: 0.45 }, // share, rad, m, rad
  hop: { up: 0.05, fore: 0.45, hind: 0.55, nose: 0.12, time: 0.3 }, // m, rad, rad, rad, s
};

export function brace(cat, down) {
  const { body, legs } = cat.userData.parts, B = DESCENT.brace;
  for (let i = 0; i < 2; i++) {
    const leg = legs[i], amp = leg.userData.gaitAmp, sw = amp > 0 ? Math.max(0, Math.min(1, leg.rotation.x / amp)) : 0;
    leg.rotation.x += down * (B.fore + B.reach * sw);
  }
  body.rotation.x += B.pitch * down;
}

export function haunches(cat, down) {
  const { body, tail, legs } = cat.userData.parts, L = DESCENT.low;
  for (let i = 2; i < 4; i++) {
    const leg = legs[i], g = L.give * down;
    leg.position.y -= g * giveLift(leg, true);
    giveLeg(leg, true, g, leg.userData.stride.w || 0);
  }
  body.rotation.x += L.pitch * down;
  body.position.y -= L.drop * down;
  tail.rotation.x -= L.tail * down; // up, as a counterweight
  tail.position.y -= (L.drop + 0.016) * down; // the root rides the lowered rump
}

export function hop(cat, u) {
  if (!(u > 0 && u < 1)) return;
  const { body, head, tail, legs } = cat.userData.parts, H = DESCENT.hop, k = Math.sin(Math.PI * u);
  for (const o of [body, head, tail, ...legs]) o.position.y += H.up * k;
  for (let i = 0; i < 4; i++) legs[i].rotation.x += (i < 2 ? H.fore : -H.hind) * k * (1 - 0.5 * u);
  body.rotation.x += H.nose * k;
}
