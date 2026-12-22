// =============================================================================
// CENOTE PUEBLO, BEAUTY PASS "LANDMARK AND WALLS" (2026-12-22). Lazy (cenotestageb.js calls addLandmark inside its draw); nothing here is in the start-up chunk.
//   THE LANDMARK is the cenote's limestone rim: it stood as a plain stack of boxes with 38 straight dark sticks for roots. Now (1) two continuous bedding ledges run round the whole inner face (strata that follow the circle, in honey and grey
//   limestone), and (2) the sticks are gone: eight fig-root curtains pour over the rim's top, down its face and almost to the ground, each a thick tapering tube with a thinner twin that branches off it and hangs free.
//   THE WALLS: the village houses (adobe, lime-wash, flat roofs of packed earth behind a low parapet, barrel tile) get the build that real ones have: a parapet round each flat roof, round roof-beam ends (vigas) poking through
//   the lane wall under the eave, a stone sill under each shutter, a stone lintel over it, a lintel, jambs and a worn step at each door, and on three roofs a water tank (a plain round one, no logo).
//   WHY THESE: a village on karst in the warm lowlands (the design's made-up composite, no real place) really has bedded limestone, strangler-fig roots over a sinkhole's lip, adobe with timber roof beams, and roof tanks.
// One mesh (the second draw call is not used), vertex colours, no collider, no light, no motion (reduced motion is the same still frame). Seeded only (hash01). The root sticks are drawn by the stage on LITE (plainer, never a hole);
// this layer draws nothing on LITE. LOW keeps the rim ledge, the roots (one strand each) and the doors and sills, no parapets, vigas, tanks or lintels.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';
import { Buf, wearRung } from './cenotebeauty.js';
import { figRoots, rootAngles, ROOTS } from './cenoteroots.js';

export { rootAngles };

export const LANDMARK = Object.freeze({ maxTriangles: 2300, removedTriangles: 760, drawCalls: 1, roots: ROOTS }); // the layer's own cap; the old root sticks it replaces drew about 760 (so the net is the layer minus that)
const hy = P.hillY;
const STONE = 0xcfc6ae, SILL = 0xbdb39b, LINTEL = 0xd2c9b0, VIGA = 0x6b4a2e, PARAPET = 0xe9e2cf, TANK = 0x2f4252;
const LEDGES = [{ y: 0.55, hex: [0xd9c08a, 0xc9bfa6, 0xd2b97e] }, { y: 1.3, hex: [0xc8bea4, 0xd9c08a, 0xbfb59b] }];
const darker = (/** @type {number} */ hex, /** @type {number} */ k) => (((hex >> 16) & 255) * k << 16) | (((hex >> 8) & 255) * k << 8) | ((hex & 255) * k) | 0;
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => {
  const c = (/** @type {number} */ s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};

/** A box standing on `x,y,z` (centre of its bottom) with half sizes, drawn with its top and the faces that are not `skip` ('+x' etc.), so a piece fixed to a wall leaves out the face against it.
 * @param {Buf} B @param {number} x @param {number} y @param {number} z @param {number} hx @param {number} h @param {number} hz @param {number} hex @param {string} [skip] */
function slab(B, x, y, z, hx, h, hz, hex, skip = '') {
  const y1 = y + h, c = [[x - hx, x + hx], [z - hz, z + hz]];
  B.quad([x - hx, y1, z + hz], [x + hx, y1, z + hz], [x + hx, y1, z - hz], [x - hx, y1, z - hz], [0, 1, 0], mix(hex, 0xffffff, 0.12));
  const sides = /** @type {[string, number[], number[], number[]][]} */ ([
    ['+x', [c[0][1], y, c[1][1]], [c[0][1], y, c[1][0]], [1, 0, 0]], ['-x', [c[0][0], y, c[1][0]], [c[0][0], y, c[1][1]], [-1, 0, 0]],
    ['+z', [c[0][0], y, c[1][1]], [c[0][1], y, c[1][1]], [0, 0, 1]], ['-z', [c[0][1], y, c[1][0]], [c[0][0], y, c[1][0]], [0, 0, -1]],
  ]);
  for (const [k, a, b, n] of sides) if (!skip.includes(k)) B.quad(a, b, [b[0], y1, b[2]], [a[0], y1, a[2]], n, n[0] ? darker(hex, 0.9) : hex);
}

/** The ledges and the root curtains of the rim. @param {Buf} B @param {boolean} all */
function rim(B, all) {
  const cx = Q.CENOTE.x, cz = Q.CENOTE.z, rIn = P.RIM.inner + 0.05, a0 = P.RIM.from, a1 = P.RIM.to, step = 6;
  (all ? LEDGES : LEDGES.slice(0, 1)).forEach((L, k) => {
    const n = Math.round((a1 - a0) / step), at = (/** @type {number} */ i, /** @type {number} */ out) => {
      const a = ((a0 + (i * (a1 - a0)) / n) * Math.PI) / 180, r = rIn - out, y = L.y + (hash01(i, k, 52) - 0.5) * 0.12;
      return { y, c: Math.cos(a), s: Math.sin(a), r };
    };
    for (let i = 0; i < n; i++) {
      const o0 = 0.3 + 0.14 * hash01(i, k, 53), o1 = 0.3 + 0.14 * hash01(i + 1, k, 53), A = at(i, o0), Bq = at(i + 1, o1), hex = L.hex[Math.floor(hash01(i, k, 54) * 3)], th = 0.22, ri = rIn + 0.04;
      const P0 = (/** @type {typeof A} */ t, /** @type {number} */ y, /** @type {number} */ r) => [cx + t.c * r, y, cz + t.s * r];
      const nrm = [-Math.cos(((a0 + ((i + 0.5) * (a1 - a0)) / n) * Math.PI) / 180), 0, -Math.sin(((a0 + ((i + 0.5) * (a1 - a0)) / n) * Math.PI) / 180)];
      B.quad(P0(A, A.y + th, A.r), P0(Bq, Bq.y + th, Bq.r), P0(Bq, Bq.y + th, ri), P0(A, A.y + th, ri), [0, 1, 0], mix(hex, 0xffffff, 0.1)); // its top
      B.quad(P0(A, A.y, A.r), P0(Bq, Bq.y, Bq.r), P0(Bq, Bq.y + th, Bq.r), P0(A, A.y + th, A.r), nrm, darker(hex, 0.86)); // its lip
    }
    for (const [i, s] of [[0, 1], [n, -1]]) { const A = at(i, 0.2), t = [-A.s * s, 0, A.c * s]; const q = [cx + A.c * rIn, 0, cz + A.s * rIn]; // the arc's two ends
      B.quad([cx + A.c * A.r, A.y, cz + A.s * A.r], [q[0], A.y, q[2]], [q[0], A.y + 0.22, q[2]], [cx + A.c * A.r, A.y + 0.22, cz + A.s * A.r], t, darker(L.hex[0], 0.9)); }
  });
  figRoots(B, all); // the fig-root curtains (cenoteroots.js)
}

/** The walls' own build. @param {Buf} B @param {boolean} all */
function houses(B, all) {
  Q.HOUSES.forEach((h, i) => {
    const gy = hy(h.z), H = 3 + hash01(h.x, h.z, 5) * 0.5, d = h.w * 0.9, f = h.x < 0 ? 1 : -1, wx = h.x + f * (h.w / 2), flat = h.roof !== 'terracotta';
    const sk = f > 0 ? '-x' : '+x', tint = (/** @type {number} */ s) => mix(STONE, 0xf2ead8, hash01(h.x, h.z, s) * 0.6);
    slab(B, wx + f * 0.2, gy - 0.02, h.z, 0.2, 0.1, 0.78, mix(STONE, 0x7a6a50, 0.25), sk); // the doorstep, worn
    if (all) {
      slab(B, wx + f * 0.06, gy + 1.9, h.z, 0.06, 0.14, 0.72, LINTEL, sk); // the lintel
      slab(B, wx + f * 0.05, gy + 0.04, h.z - 0.57, 0.05, 1.88, 0.07, tint(2), sk); slab(B, wx + f * 0.05, gy + 0.04, h.z + 0.57, 0.05, 1.88, 0.07, tint(3), sk); // the jambs
      slab(B, wx + f * 0.07, gy + 2.5, h.z + 1.6, 0.07, 0.12, 0.5, LINTEL, sk); // the window's lintel
    }
    slab(B, wx + f * 0.1, gy + 1.52, h.z + 1.6, 0.1, 0.1, 0.5, SILL, sk); // the window's sill
    if (!all) return;
    for (let k = 0; k < 4; k++) { const z = h.z - d / 2 + 0.6 + ((d - 1.2) * (k + 0.5 + (hash01(i, k, 61) - 0.5) * 0.4)) / 4; slab(B, wx + f * 0.14, gy + H - 0.38, z, 0.14, 0.18, 0.09, VIGA, sk); } // roof-beam ends
    if (flat) {
      const trimH = h.roof === 'low' ? 0.5 : 0.3, y = gy + H + trimH, hw = h.w / 2 + 0.11, hd = (d + 0.3) / 2 - 0.04, t = 0.07;
      slab(B, h.x, y, h.z - hd, hw, 0.3, t, PARAPET, '+z+x-x'); slab(B, h.x, y, h.z + hd, hw, 0.3, t, PARAPET, '-z+x-x'); // (the ends that meet the other walls are not drawn)
      slab(B, h.x - hw, y, h.z, t, 0.3, hd - t, PARAPET, '+x+z-z'); slab(B, h.x + hw, y, h.z, t, 0.3, hd - t, PARAPET, '-x+z-z');
      if (i % 5 === 1) { // a round roof tank
        const g = new THREE.CylinderGeometry(0.5, 0.55, 0.95, 10, 1); g.translate(h.x - f * 0.9, y + 0.48, h.z - 1.2); B.geo(g, TANK);
      }
    }
  });
}

/** The layer's geometry for a rung: { geo, tris }. 'lite' builds nothing.
 * @param {string} rung */
export function buildLandmark(rung) {
  if (rung === 'lite') return { geo: null, tris: 0 };
  const all = rung === 'high', B = new Buf();
  rim(B, all); houses(B, all);
  return { geo: B.build(), tris: B.tris };
}

/** Adds the one mesh (none on lite) and returns it. @param {THREE.Scene} scene @param {unknown} tier */
export function addLandmark(scene, tier) {
  const { geo } = buildLandmark(wearRung(tier));
  if (!geo) return null;
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 }));
  m.name = 'cenote:landmark'; m.castShadow = true; m.receiveShadow = true; Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  scene.add(m);
  return m;
}
