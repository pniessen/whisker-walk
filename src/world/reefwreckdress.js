// =============================================================================
// THE REEF, THE GALLEON'S DRESSING (beauty backlog REF-3): hanging weed on the hull's bare walls and the mast's yard, and four ship's lanterns with warm panes
// (two on the rail by the boarding gap, one beside the cabin's breach, one hung over the cabin's table). Wreck-stage chunk only. Everything goes into the kit's
// one 'paint' bucket (no new draw, light or texture); weed lies flat on walls that are already solid or hangs well over her head, so no collider changes.
// Still (no animation, so reduced motion is the same); the low tier draws one strand to a clump instead of three. Its own hashed stream: no random number, no clock.
// =============================================================================

import * as W from './reefwreckplan.js';

export const DRESS_SALT = 0x3e1;
const WEED = Object.freeze([0x4f9a52, 0x6fae48, 0x35805e, 0x93a63c]);
const IRON = 0x39464a;
const BRASS = 0xc9a24a;
const PANE = 0xffc860;
const GLOW = Object.freeze([2.4, 1.9, 1.1]); // the panes' colour is pushed past white-lit, so they read as lit lamps in the lit paint bucket
const hash = (/** @type {number} */ i, /** @type {number} */ k) => { const n = Math.sin(i * 91.73 + k * 47.31 + DRESS_SALT) * 43758.5453; return n - Math.floor(n); };

/** Clumps of weed: [u, v, top (over the sand's zero), longest, the wall's run ('x' or 'z')]. u along the keel, v across it (reefwreckplan.js). */
/** @returns {[number, number, number, number, string][]} */
export function weedClumps() {
  const X = W.WRECK.x; const Z = W.WRECK.z;
  const roof = W.cabinCeilY();
  const rail = (v) => W.baseY(X, Z + v) + W.WRECK.rail; // a low rail's top
  const high = Math.max(rail(-2.9) + W.deckPlane(-2.9), roof);
  return /** @type {[number, number, number, number, string][]} */ ([
    ...[-7.2, -5.6, -4.8, -3.9].map((u) => [u, -2.68, roof - 0.15, 1.5, 'x']), // inside the cabin, on the high side
    ...[-2.6, -0.9, 0.6, 2.5].map((u) => [u, -2.68, high, 0.85, 'x']), // over the deck, on the high rail
    ...[-2.1, -0.8, 0.9, 2.1].map((v) => [-3.01, v, roof, 1.2, 'z']), // the bulkhead's deck side
    ...[-7.3, -6.9].map((u) => [u, 3.09, roof, 1.3, 'x']), // the stern corner, outside
    ...[-5.9, -5.2, -4.4].map((u) => [u, 3.09, roof - 0.2, 0.6, 'x']), // the lintel over the breach
    ...[-2.8, 2.7, 3.2].map((u) => [u, 3.09, rail(2.9), 0.75, 'x']), // the low rail, outside
    ...[-1.9, -1.1, 1.2, 2.0].map((v) => [W.MAST.u, W.MAST.v + v, W.topY(X + W.MAST.u, Z + W.MAST.v) + W.WRECK.mast - 1.65, 1.5, 'z']), // trailing from the yard
  ]);
}

/** Where the lanterns hang or stand: { u, v, y } is the middle of the glass, over the sand's zero. */
export function lanternSpots() {
  const X = W.WRECK.x; const Z = W.WRECK.z;
  const post = (u) => ({ u, v: 2.9, y: W.baseY(X + u, Z + 2.9) + W.WRECK.rail + 0.7, from: 'post' });
  const T = W.CABIN_TABLE;
  return /** @type {[number, number, number, number, string][]} */ ([
    post(-1.95), post(1.95), // either side of the boarding gap
    { u: -3.35, v: 3.25, y: W.baseY(X - 3.35, Z + 3.25) + 1.9, from: 'wall' }, // beside the breach
    { u: W.wreckU(T.x), v: W.wreckV(T.z), y: W.cabinCeilY() - 0.65, from: 'roof' }, // over the cabin's table
  ]);
}

/** @param {(geo: import('three').BufferGeometry, hex: number, opts: { noCast?: boolean }, glow?: readonly number[]) => void} put @param {typeof import('three')} THREE @param {boolean} [low] */
export function drawDressing(put, THREE, low) {
  const X = W.WRECK.x; const Z = W.WRECK.z;
  const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ seg, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  weedClumps().forEach(([u, v, top, longest, run], i) => {
    const x = X + u; const z = Z + v;
    for (let s = 0; s < (low ? 1 : 3); s++) {
      const len = Math.min(longest * (0.55 + 0.45 * hash(i, s)), Math.max(0.3, top - W.topY(x, z) - 0.2)); // never down into the deck or the sand
      const hex = WEED[Math.floor(hash(i, s + 3) * WEED.length)];
      const step = len / 3;
      let a = (s - 1) * 0.15; // along the wall
      for (let k = 0; k < 3; k++) {
        const next = a + (hash(i * 7 + s, k + 6) - 0.5) * 0.13;
        const g = cyl(0.072 - k * 0.019, 0.053 - k * 0.019, Math.hypot(step, next - a) + 0.03, 3, true);
        if (run === 'x') g.scale(1, 1, 0.35).rotateZ(Math.atan2(next - a, step)); else g.scale(0.35, 1, 1).rotateX(-Math.atan2(next - a, step));
        const mid = (a + next) / 2;
        put(g.translate(x + (run === 'x' ? mid : 0), top - step * (k + 0.5), z + (run === 'z' ? mid : 0)), hex, { noCast: true });
        a = next;
      }
    }
  });
  for (const l of lanternSpots()) {
    const x = X + l.u; const z = Z + l.v;
    const at = (/** @type {import('three').BufferGeometry} */ g, /** @type {number} */ dy, /** @type {number} */ hex, /** @type {readonly number[] | undefined} */ glow = undefined) => put(g.translate(x, l.y + dy, z), hex, { noCast: true }, glow);
    at(cyl(0.14, 0.14, 0.3, 6, true), 0, PANE, GLOW); // the glass
    at(cyl(0, 0.23, 0.18, 6, true), 0.23, BRASS); // the cap
    at(cyl(0.17, 0.19, 0.07, 6), -0.18, BRASS); // the foot
    if (l.from === 'post') at(cyl(0.045, 0.06, 0.52, 5, true), -0.46, IRON);
    else if (l.from === 'roof') at(cyl(0.012, 0.012, 0.27, 3, true), 0.45, IRON);
    else put(new THREE.BoxGeometry(0.05, 0.05, 0.3).translate(x, l.y + 0.33, z - 0.11), IRON, { noCast: true }); // a bracket from the wall
  }
}
