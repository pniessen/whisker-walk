// LEAFY PINES: pineParts (treesold.js) with its three lower bough tiers made shaggy. The five tiers, the trunk, the lean, the tint and the three-cone solid
// the fight camera reads are the old pine's own (pineconst.js), and the pine still has exactly four BufferGeometries (a trunk and three bough groups) and the same
// vertex and index counts whatever its hash, so a stand's fade (src/treefade.js) and the uuid draws (test/waterlooks.test.js) are as they were. What is new:
// each of the three lower tiers has a ragged middle ring between its apex and its hem (lumpy, alternate points raised and sunk), so a bough is a layered skirt with
// shadow in its folds and not one smooth cone; the hem's long points droop further and run lighter; the trunk's bark is furrowed. LOW and LITE keep the old
// pine (pines are about 120 triangles already). Pure in (x, z): hash01 only.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { PINE_TRUNK, PINE_CONE_SIDES, PINE_TIERS, PINE_FOLIAGE_COLOR, PINE_TRUNK_SIDES } from './pineconst.js';

const SHAGGY = 3; // tiers 0..2 get the middle ring

function part() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  return {
    v(/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz, /** @type {number[]} */ [cr, cg, cb]) { pos.push(px, py, pz); col.push(cr, cg, cb); return pos.length / 3 - 1; },
    tri(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ d) { idx.push(a, b, d); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    },
  };
}

export function leafyPineParts(x = 0, z = 0) {
  const H = (/** @type {number} */ s) => hash01(x, z, s);
  const leanA = H(2101) * Math.PI * 2, lean = 0.05 + 0.05 * H(2102);
  const lx = Math.cos(leanA) * lean, lz = Math.sin(leanA) * lean;
  const TOP = PINE_TIERS[PINE_TIERS.length - 1].apexY;
  const at = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz) => { const k = (py / TOP) * (py / TOP); return /** @type {[number, number, number]} */ ([px + lx * k, py, pz + lz * k]); };
  const base = new THREE.Color(PINE_FOLIAGE_COLOR);
  const tinted = base.clone().offsetHSL((H(2103) - 0.5) * (8 / 360), 0, (H(2104) - 0.5) * 0.08);
  const tint = [tinted.r / base.r, tinted.g / base.g, tinted.b / base.b];
  const shade = (/** @type {number} */ s, [r, g, b] = /** @type {number[]} */ ([1, 1, 1])) => [s * r * tint[0], s * g * tint[1], s * b * tint[2]];
  const TIP = [1.1, 1.0, 0.72];

  // the trunk: four rings, the foot flared by a slimmer stem (the occluder holds it as one cylinder), bark furrowed column by column
  const T = part(), S = PINE_TRUNK_SIDES, top = PINE_TRUNK.y + PINE_TRUNK.h / 2, stem = PINE_TRUNK.rBottom / 1.3;
  const rings = [
    { y: 0, r: (/** @type {number} */ i) => PINE_TRUNK.rBottom * (i % 2 === 0 ? 1 : 0.9), s: 0.62 },
    { y: 0.12, r: (/** @type {number} */ i) => stem * (i % 2 === 0 ? 1.1 : 1.04), s: 0.74 },
    { y: 0.3, r: () => stem, s: 0.86 },
    { y: top, r: () => PINE_TRUNK.rTop, s: 1.06 },
  ];
  const turn = H(2105) * Math.PI * 2;
  rings.forEach((ring, k) => {
    for (let i = 0; i < S; i++) {
      const a = turn + (i / S) * Math.PI * 2, r = ring.r(i), s = ring.s * (0.93 + 0.14 * H(2110 + k * 13 + i)) * (i % 2 === 0 ? 0.92 : 0.6), warm = k === 3 ? [1.04, 0.92, 0.8] : [0.96, 0.94, 0.92];
      T.v(...at(Math.cos(a) * r, ring.y, Math.sin(a) * r), [s * warm[0], s * warm[1], s * warm[2]]);
    }
  });
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < S; i++) { const j = (i + 1) % S, a = k * S + i, b = k * S + j, c = (k + 1) * S + i, d = (k + 1) * S + j; T.tri(a, c, b); T.tri(b, c, d); }
  }

  // the boughs: flat-shaded skirts, three groups as before
  const groups = [part(), part(), part()], packing = [0, 0, 1, 1, 2], size = 0.94 + 0.06 * H(2106);
  PINE_TIERS.forEach((tier, k) => {
    const P = groups[packing[k]], M = PINE_CONE_SIDES[k], twist = H(2120 + k) * Math.PI * 2, lift = 0.9 + 0.04 * k, r = tier.r * size, rise = 0.16 + 0.06 * (r / 1.22);
    const hem = [];
    for (let i = 0; i < M; i++) {
      const a = twist + ((i + 0.3 * (H(2130 + k * 17 + i) - 0.5)) / M) * Math.PI * 2, long = i % 2 === 0;
      const rr = r * (long ? 0.93 + 0.07 * H(2140 + k * 17 + i) : (k < SHAGGY ? 0.4 : 0.62) + 0.1 * H(2150 + k * 17 + i));
      hem.push({ x: Math.cos(a) * rr, y: tier.hemY + (long ? 0.04 * H(2160 + k * 17 + i) : rise * (k < SHAGGY ? 1.9 : 1)), z: Math.sin(a) * rr, long, a });
    }
    const apex = at(0, tier.apexY, 0), under = at(0, tier.hemY + rise + 0.09 * (tier.apexY - tier.hemY), 0);
    const hemCol = (/** @type {{ long: boolean }} */ h, /** @type {number} */ f) => (h.long ? shade(1.2 * f, TIP) : shade(0.78 * f));
    // the middle ring (shaggy tiers): a lumpy collar a third of the way down, points alternately raised and sunk, so the skirt folds
    const mid = k < SHAGGY ? hem.map((h, i) => {
      const raised = i % 2 === 1, w = (raised ? 0.4 : 0.72) + 0.1 * H(2190 + k * 17 + i), y = tier.apexY + (tier.hemY - tier.apexY) * (raised ? 0.34 : 0.66);
      return { x: h.x * w, y, z: h.z * w, raised };
    }) : null;
    for (let i = 0; i < M; i++) {
      const j = (i + 1) % M, p = hem[i], q = hem[j], pp = at(p.x, p.y, p.z), qq = at(q.x, q.y, q.z);
      const f = lift * (0.92 + 0.16 * H(2170 + k * 17 + i));
      if (mid) {
        const m0 = mid[i], m1 = mid[j], a0 = at(m0.x, m0.y, m0.z), a1 = at(m1.x, m1.y, m1.z), mc = (/** @type {{ raised: boolean }} */ m) => shade((m.raised ? 0.95 : 0.36) * f);
        P.tri(P.v(...apex, shade(0.5 * f)), P.v(...a1, mc(m1)), P.v(...a0, mc(m0))); // the crown of the skirt, dark in the fold
        P.tri(P.v(...a0, mc(m0)), P.v(...a1, mc(m1)), P.v(...pp, hemCol(p, f))); // the outer skirt, lit at the drooping tips
        P.tri(P.v(...a1, mc(m1)), P.v(...qq, hemCol(q, f)), P.v(...pp, hemCol(p, f)));
      } else {
        P.tri(P.v(...apex, shade(0.52 * f)), P.v(...qq, hemCol(q, f)), P.v(...pp, hemCol(p, f)));
      }
      const g = 0.9 + 0.2 * H(2180 + k * 17 + i);
      P.tri(P.v(...under, shade(0.36 * g)), P.v(...pp, shade((p.long ? 0.52 : 0.46) * g)), P.v(...qq, shade((q.long ? 0.52 : 0.46) * g)));
    }
  });
  return { trunk: T.geo(), cones: groups.map((P) => P.geo()) };
}
