// SILVERLEAF, THE FIRST VIEW: the quay a child arrives on was one plain cream expanse (about half of the first picture) that ended in a ruler-straight line at the grass. It is laid now as a real
// harbour apron: courses of cut limestone slabs (each its own pale tone, a little warm or cool, all alike on average) with dark grout between, and a low dressed kerb along its landward edge that stops
// at the path, so the way inland reads as an opening. Our own plain shapes: nothing to climb (the kerb is 9 cm), no collider, no light, no random number (hash01 of a piece's own place), no clock,
// nothing moves, so reduced motion shows the same frame. It goes into the landmark pass's own non-casting bucket ('built'), so it is no new draw call. HIGH draws it all, LOW every second slab and
// block, LITE none (the quay is then as plain as it was). Clear of the boat's slip, the path, the rail and every collider.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';
import { createSink, keep, shade, weatherLevel } from './silverleafweathkit.js';

export const ARRIVAL = Object.freeze({ x0: -24, x1: 24, z0: 32.7, z1: 39.6, row: 1.36, kerbZ: 32.2, kerbBlock: 1.5, pathGap: 1.7, triCap: 700 });
const STONE = 0xdccfb2, GROUT = 0xa89d84;

/** The boat's slip dips the quay 0.3 m (silverleafheight.js): no slab or grout over it. */
const SLIP = Object.freeze({ x0: P.BOAT.x - 2.5, x1: P.BOAT.x + 2.5, z0: 34.9 });

/** The slabs' rectangles { x, z, w, d, i }: staggered courses, each slab 1.8 to 2.8 m long. Pure. */
export function slabRects() {
  /** @type {{ x: number, z: number, w: number, d: number, i: number }[]} */ const out = [];
  let i = 0;
  const rows = Math.floor((ARRIVAL.z1 - ARRIVAL.z0) / ARRIVAL.row);
  for (let r = 0; r < rows; r++) {
    const z0 = ARRIVAL.z0 + r * ARRIVAL.row, z1 = z0 + ARRIVAL.row;
    let x = ARRIVAL.x0 - (r % 2 ? 1.1 : 0.2) - hash01(r, 3, 71);
    while (x < ARRIVAL.x1) {
      const len = 1.8 + hash01(Math.round(x * 4), r, 72);
      const a = Math.max(x, ARRIVAL.x0), b = Math.min(x + len, ARRIVAL.x1);
      x += len;
      const cut = z1 > SLIP.z0; // the boat's slip: a slab that reaches it is trimmed to its edge
      for (const [p, q] of cut ? [[a, Math.min(b, SLIP.x0)], [Math.max(a, SLIP.x1), b]] : [[a, b]]) {
        if (q - p < 0.6) continue;
        out.push({ x: (p + q) / 2, z: (z0 + z1) / 2, w: q - p - 0.07, d: ARRIVAL.row - 0.07, i: i++ });
      }
    }
  }
  return out;
}

/** The kerb's blocks { x, z, w, i }: a row of dressed stones along the landward edge, open where the path leaves. Pure. */
export function kerbBlocks() {
  /** @type {{ x: number, z: number, w: number, i: number }[]} */ const out = [];
  let i = 0;
  for (const [a0, a1] of [[ARRIVAL.x0, -ARRIVAL.pathGap], [ARRIVAL.pathGap, ARRIVAL.x1]]) {
    let x = a0;
    while (x < a1 - 0.5) {
      const w = Math.min(ARRIVAL.kerbBlock * (0.8 + 0.5 * hash01(Math.round(x * 4), 5, 73)), a1 - x);
      out.push({ x: x + w / 2, z: ARRIVAL.kerbZ + 0.04 * (hash01(i, 6, 74) - 0.5), w: w - 0.05, i: i++ });
      x += w;
    }
  }
  return out;
}

/** The pass's geometry for a level: the slabs, the grout under them, the kerb. */
export function buildArrival(/** @type {string} */ level) {
  const s = createSink(level);
  if (level === 'lite') return { geos: [] };
  const y = greeceY(0, 36);
  const rows = Math.floor((ARRIVAL.z1 - ARRIVAL.z0) / ARRIVAL.row);
  for (let r = 0; r < rows; r++) { // the grout, a strip a course, and none over the boat's slip
    const z0 = ARRIVAL.z0 + r * ARRIVAL.row, z1 = z0 + ARRIVAL.row;
    const cut = z1 > SLIP.z0;
    for (const [a, b] of cut ? [[ARRIVAL.x0, SLIP.x0], [SLIP.x1, ARRIVAL.x1]] : [[ARRIVAL.x0, ARRIVAL.x1]]) {
      s.w.push(K.place(K.paint(new THREE.PlaneGeometry(b - a, ARRIVAL.row).rotateX(-Math.PI / 2), GROUT), (a + b) / 2, y + 0.012, (z0 + z1) / 2));
    }
  }
  for (const r of slabRects()) {
    if (!keep(s, r.i)) continue;
    const t = hash01(Math.round(r.x * 8), Math.round(r.z * 8), 75), warm = hash01(Math.round(r.x * 8), Math.round(r.z * 8), 76) - 0.5;
    const c = new THREE.Color(STONE).multiplyScalar(0.7 + 0.2 * t); // lighter and darker slabs, a hand's breadth of difference, all alike on average
    c.r += warm * 0.025; c.b -= warm * 0.03;
    s.w.push(K.place(K.paint(new THREE.PlaneGeometry(r.w, r.d).rotateX(-Math.PI / 2), c.getHex()), r.x, y + 0.03 + 0.004 * hash01(r.i, 8, 77), r.z));
  }
  for (const k of kerbBlocks()) {
    if (!keep(s, k.i)) continue;
    const h = 0.09 + 0.02 * hash01(k.i, 9, 78);
    s.w.push(K.place(K.paint(new THREE.BoxGeometry(k.w, h, 0.5), shade(0xe4dece, 0.76 + 0.07 * hash01(k.i, 10, 79))), k.x, y + h / 2 + 0.01, k.z));
  }
  return { geos: s.w };
}

/** Puts the pass into the stage's kit, in the landmark pass's non-casting bucket (no new draw call). */
export function drawArrival(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {string} */ level) {
  for (const g of buildArrival(level).geos) kit.put('built', M.paint, g, { noCast: true });
}
export { weatherLevel };
