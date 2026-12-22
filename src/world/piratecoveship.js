// PIRATE COVE: THE SHIP'S SHAPE. The hull is lofted: bands of planks parallel to the tilted deck that swell out below it and close in to a keel, a pointed prow
// past the bow rail (with a rising sheer and a bowsprit), a low solid bulwark round the deck (planked inside and out), the wet dark wood where the sea laps it.
// On deck: a furled sail on the standing mast's yard, shrouds and stays, a ship's wheel by the stern and a lantern on a post. Nothing here is walked on or
// collides: the deck, the rails and their colliders are piratecoveplan.js's, unchanged; every new thing stands at the rail's line or above her head.
import * as THREE from 'three';
import { paint, place } from './hollowkit.js';
import * as P from './piratecoveplan.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */

const HALF = P.SHIP.w / 2 - 0.1, YB = -0.1, Z_END = P.DECK_END_Z, PROW = 3.8, Z_STEM = Z_END - PROW;
const BULWARK = 0.6; // the solid side above the deck, under the rail's top beam
const ROWS = [-BULWARK, 0, 0.4, 0.9, 1.5, 2.2, 3, 3.9, 4.9, 6, 7.2]; // depth of each plank seam below the deck line (the first is the bulwark's top)
const BAND = [0x947c5a, 0x45372a, 0x8a6a48, 0x7d6040, 0x8a6a48, 0x7d6040, 0x6e5538, 0x664e33, 0x6e5538, 0x60492f]; // the bulwark, the tarred wale, then planks darkening down
const WET = new THREE.Color(0x3d4636), SEA_EDGE = -18; // the dark weedy wood where the sea laps the sunk half (north of the waterline)
const CANVAS = 0xe6dbbf, ROPE = 0xb8a47c, IRON = 0x3f4650, GLASS = 0xffd77a;

const SEA_Y = 0.04;
/** The deck line along the ship, carried on past the bow rail to the stem with a rising sheer. */
const deckLine = (/** @type {number} */ z) => P.deckY(Math.max(z, Z_END)) + (z < Z_END ? ((Z_END - z) / PROW) * 0.9 + ((Z_END - z) / PROW) ** 2 * 0.6 : 0);
/** The hull's half width at z: full along the deck, closing in an arc to the stem. */
const halfAt = (/** @type {number} */ z) => (z >= Z_END ? HALF : HALF * Math.sqrt(Math.max(0, 1 - ((Z_END - z) / PROW) ** 2)));
/** How far a seam at depth o stands out from the deck's edge: the bulwark leans in a little, the belly swells, then the hull closes in to the keel. */
const swell = (/** @type {number} */ o) => (o < 0 ? (o / BULWARK) * 0.12 : o <= 5 ? 0.7 * Math.sin((Math.PI * o) / 5) : -(o - 5) * 0.9);
const STATIONS = (() => { const s = []; for (let z = 0; z > Z_END; z -= 2) s.push(z); s.push(Z_END); for (let i = 1; i <= 4; i++) s.push(Z_END - (PROW * i) / 4); return s; })();

/** A builder of one vertex-coloured, flat-shaded geometry from triangles. */
function mesher() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), c = new THREE.Color();
  const tint = (/** @type {number} */ hex, /** @type {V3} */ p) => { c.setHex(hex); const w = p[2] < SEA_EDGE ? Math.max(0, Math.min(1, (0.7 - p[1]) / 0.5)) : 0; if (w) c.lerp(WET, w); return c; };
  const tri = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {number} */ hex) => { for (const p of [a, b, d]) { pos.push(...p); const t = tint(hex, p); col.push(t.r, t.g, t.b); } };
  return {
    /** A quad a-b-c-d, wound to face `hint`. Skipped when it has no area. */
    quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {V3} */ e, /** @type {V3} */ hint, /** @type {number} */ hex) {
      const u = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], v = [e[0] - b[0], e[1] - b[1], e[2] - b[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(n[0], n[1], n[2]) < 1e-6) return;
      if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { tri(a, e, d, hex); tri(a, d, b, hex); } else { tri(a, b, d, hex); tri(a, d, e, hex); }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeVertexNormals();
      return g;
    },
  };
}

/** The hull: the lofted sides (bulwark to keel, cut at the sand), the bulwark's inner face, the stern's transom and the little deck in the prow. */
export function drawHull(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M) {
  const m = mesher();
  const seam = (/** @type {number} */ z, /** @type {number} */ o, /** @type {number} */ sgn) => {
    const y = Math.max(YB, deckLine(z) - o), oo = deckLine(z) - y, w = halfAt(z), k = w / HALF;
    return /** @type {V3} */ ([sgn * Math.max(0, w + swell(oo) * k), y, z]);
  };
  for (const sgn of [-1, 1]) {
    for (let i = 0; i + 1 < STATIONS.length; i++) {
      const z0 = STATIONS[i], z1 = STATIONS[i + 1], hint = /** @type {V3} */ ([sgn, 0, z1 < Z_END ? -0.6 : 0]);
      for (let k = 0; k + 1 < ROWS.length; k++) {
        if (deckLine(z0) - ROWS[k] <= YB && deckLine(z1) - ROWS[k] <= YB) break; // this seam and every one below it is under the sand here
        m.quad(seam(z0, ROWS[k], sgn), seam(z1, ROWS[k], sgn), seam(z1, ROWS[k + 1], sgn), seam(z0, ROWS[k + 1], sgn), hint, BAND[k]);
      }
      const inset = (/** @type {number} */ z, /** @type {number} */ h) => /** @type {V3} */ ([sgn * Math.max(0, halfAt(z) - 0.2), deckLine(z) + h, z]);
      m.quad(inset(z0, 0), inset(z1, 0), inset(z1, BULWARK - 0.05), inset(z0, BULWARK - 0.05), [-sgn, 0.2, 0], BAND[0]); // the bulwark's inside
      m.quad(seam(z0, -BULWARK, sgn), seam(z1, -BULWARK, sgn), inset(z1, BULWARK - 0.05), inset(z0, BULWARK - 0.05), [0, 1, 0], BAND[1]); // its cap
    }
  }
  for (let k = 1; k + 1 < ROWS.length && deckLine(0) - ROWS[k] > YB; k++) { // the transom, below the open stern
    const a = seam(0, ROWS[k], 1), b = seam(0, ROWS[k + 1], 1);
    m.quad([-a[0], a[1], 0], a, b, [-b[0], b[1], 0], [0, 0, 1], BAND[k]);
  }
  for (let i = STATIONS.indexOf(Z_END); i + 1 < STATIONS.length; i++) { // the prow's own little deck, past the bow rail
    const z0 = STATIONS[i], z1 = STATIONS[i + 1], w0 = halfAt(z0) - 0.1, w1 = Math.max(0, halfAt(z1) - 0.1);
    m.quad([-w0, deckLine(z0), z0], [w0, deckLine(z0), z0], [w1, deckLine(z1), z1], [-w1, deckLine(z1), z1], [0, 1, 0], 0x9a8058);
  }
  kit.put('wood', M, m.geometry());
  const tip = /** @type {V3} */ ([0, deckLine(Z_STEM) + 1.6, Z_STEM - 4.2]);
  kit.put('wood', M, rod([0, deckLine(Z_STEM) - 0.1, Z_STEM + 0.6], tip, 0.16, 0x6d5a3e, 7)); // the bowsprit
  return tip;
}

/** A rod (a rope, a spar) from a to b, r thick. */
function rod(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ r, /** @type {number} */ hex, seg = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(g, hex);
}

/** The standing mast's furled sail and its rigging, the wheel by the stern and the lantern on its post. `tip` is the bowsprit's end (for the forestay). */
export function rigShip(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M, /** @type {V3} */ tip) {
  const m2 = P.SHIP.masts[1], top = P.deckY, foot = top(m2.z), yardY = foot + 5.6, head = foot + 6.4;
  for (let i = 0; i < 4; i++) { // the sail, rolled along the yard in four soft sags, tied with gaskets
    const x0 = m2.x - 1.6 + i * 0.8, x1 = x0 + 0.8, sag = (/** @type {number} */ x) => 0.06 * Math.sin(((x - m2.x + 1.6) / 3.2) * Math.PI);
    kit.put('props', M, paint(place(new THREE.CylinderGeometry(0.28, 0.28, 0.84, 7), (x0 + x1) / 2, yardY - 0.26 - sag((x0 + x1) / 2), m2.z + 0.06, { roll: Math.PI / 2, sy: 1, sz: 1.25 }), CANVAS));
    kit.put('props', M, paint(place(new THREE.TorusGeometry(0.29, 0.025, 3, 8), x1 - (i === 3 ? 0.1 : 0), yardY - 0.26 - sag(x1), m2.z + 0.06, { yaw: Math.PI / 2 }), ROPE));
  }
  for (const dz of [-1.4, 0.2, 1.8]) { // the shrouds, three on the near (port) side only: the mast stands off-centre, and starboard ones would cross the deck at the camera's height
    const z = m2.z + dz;
    kit.put('props', M, rod([m2.x, head - 0.3, m2.z], [-(HALF - 0.05), top(z) + BULWARK, z], 0.025, ROPE));
  }
  for (let h = 1.2; h < 5; h += 0.9) { // ratlines across the port shrouds, so they read as a ladder
    const t = h / (head - 0.3 - BULWARK - foot), y = top(m2.z) + BULWARK + h;
    kit.put('props', M, rod([-HALF + (m2.x + HALF) * t, y, m2.z - 1.4 * (1 - t)], [-HALF + (m2.x + HALF) * t, y, m2.z + 1.8 * (1 - t)], 0.018, ROPE, 3));
  }
  kit.put('props', M, rod([m2.x, head, m2.z], tip, 0.03, ROPE)); // the forestay to the bowsprit
  kit.put('props', M, rod([m2.x, head, m2.z], [-0.6 * HALF, top(-0.6) + 1.75, -0.6], 0.03, ROPE)); // the backstay to the lantern post's top at the stern
  for (const sgn of [-1, 1]) kit.put('props', M, rod([m2.x + sgn * 1.65, yardY, m2.z], [m2.x, head + 0.4, m2.z], 0.02, ROPE, 3)); // the yard's lifts
  // the wheel, by the port rail near the stern, facing aft: a pedestal, a rim, eight spokes with handles
  const W = { x: -3, z: -2.6 }, wy = top(W.z) + 1.05;
  kit.put('props', M, paint(place(new THREE.BoxGeometry(0.3, 0.95, 0.3), W.x, top(W.z) + 0.47, W.z - 0.15), 0x6d5a3e));
  kit.put('props', M, paint(place(new THREE.TorusGeometry(0.42, 0.045, 4, 14), W.x, wy, W.z), 0x7a5a38));
  kit.put('props', M, paint(place(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 8), W.x, wy, W.z, { pitch: Math.PI / 2 }), 0x9c7a2a)); // the brass hub
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    kit.put('props', M, rod([W.x + c * 0.08, wy + s * 0.08, W.z], [W.x + c * 0.62, wy + s * 0.62, W.z], 0.025, 0x7a5a38, 4));
  }
  // the lantern: a post at the stern rail, an arm, a lantern with warm glass
  const L = { x: -0.6 * HALF, z: -0.6 }, ly = top(L.z) + 1.6;
  kit.put('wood', M, paint(place(new THREE.BoxGeometry(0.14, 1.75, 0.14), L.x, top(L.z) + 0.87, L.z), 0x6d5a3e));
  kit.put('props', M, paint(place(new THREE.BoxGeometry(0.06, 0.06, 0.5), L.x, ly + 0.12, L.z + 0.22), IRON));
  kit.put('props', M, paint(place(new THREE.BoxGeometry(0.22, 0.28, 0.22), L.x, ly - 0.17, L.z + 0.42), GLASS));
  kit.put('props', M, paint(place(new THREE.ConeGeometry(0.18, 0.14, 4), L.x, ly + 0.04, L.z + 0.42, { yaw: Math.PI / 4 }), IRON));
  kit.put('props', M, paint(place(new THREE.BoxGeometry(0.26, 0.04, 0.26), L.x, ly - 0.32, L.z + 0.42), IRON));
}

export { SEA_Y };
