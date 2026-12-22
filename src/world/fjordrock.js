// FJORD HARBOUR: ROCK AND BARK. The texture of what stands there, as ONE merged non-casting mesh (one draw call), no collider, no light, no words, no random draw (hash01 of the place):
//   the cliffs: one continuous face of rock layers (rows of grey blocks that run the whole face, ledges that slant, joints that lean, darker under each ledge, a broken top line, moss only on the lower ledges' treads), nothing hung in front of it;
//   the same dressing on the niche's rock and Thread Fall's bluff; moss crowns on the shore's boulders; driftwood logs on the strand;
//   the houses and the boathouse: a stone plinth, pale corner boards, lap lines in the boards, sills, slate courses on the roofs, a damp stain at the foot; board-and-batten on the barn.
// Rock like this (grey gneiss and granite, orange Xanthoria and grey crustose lichen, Racomitrium moss where it stays wet, birch-pale driftwood) is what a Nordic fjord's walls really carry.
// Everything sits ON a drawn piece's own surface (a 3 to 8 cm lift for flat marks, up to 0.8 m for ledges, never below 2.4 m on the walkable edge), so no path, collider, perch or door moves.
// Part of the lazy stage (fjordstageb.js wraps the life slot with addRockBark); nothing here runs at start-up. Nothing moves, so reduced motion shows the same frame. LOW keeps every other piece, LITE (bare, rung 7 or more) none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './fjordharbourplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {number[]} V3 */
export const CAP = 2500; // the triangle ceiling for the whole mesh (HIGH)

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function rockBarkLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const h1 = (/** @type {number} */ i, /** @type {number} */ salt) => hash01(i * 1.618 + 0.31, salt * 0.713, 311 + salt);
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
const pick = (/** @type {readonly number[]} */ arr, /** @type {number} */ t) => arr[Math.min(arr.length - 1, Math.floor(t * arr.length))];

/** The pieces' accumulator: triangles with a colour each, wound to face the way `out` points. */
function createAcc() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color();
  return {
    pos,
    col,
    tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {number} */ hex, /** @type {V3} */ out) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      if (n[0] * n[0] + n[1] * n[1] + n[2] * n[2] < 1e-12) return;
      const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0;
      pos.push(...a, ...(flip ? d : b), ...(flip ? b : d));
      c.setHex(hex);
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    },
    quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {V3} */ e, /** @type {number} */ hex, /** @type {V3} */ out) { this.tri(a, b, d, hex, out); this.tri(a, d, e, hex, out); },
    /** A quad with a colour at each corner (a, b, d, e in order): the shading under a ledge. */
    grad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {V3} */ e, /** @type {THREE.Color} */ ca, /** @type {THREE.Color} */ cb, /** @type {THREE.Color} */ cd, /** @type {THREE.Color} */ ce, /** @type {V3} */ out) {
      /** @type {[V3, V3, V3, THREE.Color, THREE.Color, THREE.Color][]} */ const two = [[a, b, d, ca, cb, cd], [a, d, e, ca, cd, ce]];
      for (const [p, q, s, cp, cq, cs] of two) {
        const n = [(q[1] - p[1]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[1] - p[1]), (q[2] - p[2]) * (s[0] - p[0]) - (q[0] - p[0]) * (s[2] - p[2]), (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0])];
        if (n[0] * n[0] + n[1] * n[1] + n[2] * n[2] < 1e-12) continue;
        const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0;
        pos.push(...p, ...(flip ? s : q), ...(flip ? q : s));
        for (const k of flip ? [cp, cs, cq] : [cp, cq, cs]) col.push(k.r, k.g, k.b);
      }
    },
    count: () => pos.length / 9,
  };
}

// ---- the rock faces ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** A drawn rock face: `map(u, v, w)` gives the world point u along the face, v up and w out from it (into the open air); `out` is the outward direction. */
function face(/** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {number} */ dir, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, o = {}) {
  const map = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ w) => /** @type {V3} */ (axis === 'x' ? [at + dir * w, v, u] : [u, v, at + dir * w]);
  return { axis, at, dir, map, out: /** @type {V3} */ (axis === 'x' ? [dir, 0, 0] : [0, 0, dir]), u0, u1, y0, y1, ledgeY: y0 + 2.4, pscale: 1, skip: /** @type {number[][]} */ ([]), rowH: [3.4, 5.2], blockL: [3, 10], salt: 1, rowSalt: /** @type {number | undefined} */ (undefined), fill: false, wave: /** @type {((u: number) => number) | undefined} */ (undefined), ...o };
}
/** @typedef {ReturnType<typeof face>} Face */

const TONE = [0x636c7a, 0x5a6371, 0x6b707a, 0x555d6a, 0x666b72, 0x5d6672, 0x6f7276, 0x585f68]; // grey gneiss and granite, a few per cent either way: the eye reads beds and fracture planes, never patches
const WARM = [0x666468, 0x6b6a6c]; // the odd rusty-grey block (iron in the rock)
const MOSS = [0x45583f, 0x516243, 0x3d5040]; // Racomitrium and its kin: muted olive, never a lawn green
const LICHEN = [0x9a8f55, 0x8b8f7a]; // pale ochre and grey-green crust, tinting a block's top

const tint = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();

/** One face dressed as one continuous surface of rock layers: horizontal rows of blocks that follow the face from end to end, each row's edges swelling and sinking in long slants (so the ledges slope and the layers differ in height),
 *  cut by joints at staggered places, each block a lit front leaning back, darker under the ledge above, with a pale tread on top (mossy on a few of the lower ledges). Four triangles a block.
 *  Rows step in and out of the face (never more than 0.65 m), the foot course (below the cat's reach) hardly at all. */
function strata(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {Face} */ f, /** @type {(i: number) => boolean} */ keep) {
  // the row edges: edge k is its own slow wave (period 22 to 45 m, 0.4 to 0.9 m high) laid on a base height; the foot course's top is flat (the cat walks beside it)
  /** @type {number[]} */ const base = [f.y0 + 0.5, f.ledgeY];
  for (let r = 0; base[base.length - 1] < f.y1 - 1.2; r++) base.push(base[base.length - 1] + lerp(f.rowH[0], f.rowH[1], h1(r, (f.rowSalt ?? f.salt) + 1)));
  if (base[base.length - 1] > f.y1 - 0.9) base[base.length - 1] = f.y1; else base.push(f.y1);
  const rows = base.length - 1;
  const edge = (/** @type {number} */ k, /** @type {number} */ u0) => {
    const u = f.wave ? f.wave(u0) : u0; // a face that turns a corner takes its wave from the run along both, so the courses meet at the corner
    if (k === 0) return f.y0 + 0.5; // the first half metre stays bare: nothing the cat could stand in
    if (k === rows) return f.y1 - 0.5 * (0.5 + 0.5 * Math.sin(u / 3.1 + (f.rowSalt ?? f.salt))) - 0.2 * h1(Math.floor(u / 2.5), (f.rowSalt ?? f.salt) + 2); // the broken top line
    if (k === 1) return base[1];
    return base[k] + 0.8 * Math.sin(u / lerp(3.5, 7, h1(k, (f.rowSalt ?? f.salt) + 3)) + h1(k, (f.rowSalt ?? f.salt) + 4) * 6.3) * 0.55 + 0.3 * Math.sin(u / 2.6 + k);
  };
  let id = 0;
  for (let r = 0; r < rows; r++) {
    const foot = r === 0, p0 = foot ? 0.07 : lerp(0.14, 0.62, h1(r, f.salt + 5)) * f.pscale;
    let u = f.u0 - h1(r, f.salt + 6) * 3; // the joints are staggered row to row
    while (u < f.u1) {
      const len = foot ? lerp(5, 11, h1(id, f.salt + 7)) : lerp(f.blockL[0], f.blockL[1], h1(id, f.salt + 7) ** 1.3);
      const joint = 0.07 + 0.08 * h1(id, f.salt + 8);
      let ua = Math.max(u, f.u0), ub = Math.min(u + len - joint, f.u1), next = u + len;
      for (const [a, b] of f.skip) { // a block that meets a gap (the fall) is cut square at its edge, so the courses run up to the water and not short of it
        if (ub > a && ua < b) { if (ua < a) { if (ub > b) next = b + 0.1; ub = a; } else ua = Math.min(ub, b + 0.1); }
      }
      const idx = id++;
      u = next;
      if (ub - ua < (f.fill ? 0.25 : 0.6) || !keep(idx)) continue;
      const k = idx + r * 31, hexBase = h1(k, f.salt + 9) < 0.07 ? pick(WARM, h1(k, f.salt + 10)) : pick(TONE, h1(k, f.salt + 11));
      const pr = foot ? p0 : Math.min(0.65, Math.max(0.1, p0 * (0.7 + 0.6 * h1(k, f.salt + 12)))) * f.pscale, pt = pr * (foot ? 1 : 0.5); // the front leans back going up
      const nextP = foot ? lerp(0.14, 0.62, h1(1, f.salt + 5)) * f.pscale : pr * 0.35;
      const lift = foot ? 0 : f.fill ? h1(k, f.salt + 13) * 0.9 - 0.08 : (h1(k, f.salt + 13) - 0.5) * 0.7; // each block's own height: some stand higher than their neighbours, some sit low (on a `fill` face none sits low enough to bare the face)
      const sk = (/** @type {number} */ j) => (foot ? 0 : (h1(j + r * 977, f.salt + 19) - 0.5) * 1.5), ta = Math.max(f.u0, ua + sk(idx)), tb = Math.min(f.u1, ub + sk(idx + 1)); // the joints lean: a joint is slanted the same for the two blocks that meet at it
      const topY = (/** @type {number} */ u) => edge(r + 1, u) + (r + 1 < rows ? lift : 0);
      const tone = 0.86 + 0.28 * h1(k, f.salt + 20), under = foot ? 0.9 : 0.5 + 0.12 * h1(k, f.salt + 14);
      const cut = ub - ua > 7 ? lerp(0.35, 0.65, h1(k, f.salt + 21)) : 1; // a long block is split by a fracture: the far part sits a little back and a little darker
      /** @type {[number, number, number, number, number, number, number][]} */ const parts = cut < 1 ? [[0, cut, 1, 1, pr, pt, 1], [cut, 1, 1, 1, pr * 0.62, pt * 0.62, 0.9]] : [[0, 1, 1, 1, pr, pt, 1]];
      for (const [s0, s1, , , pb, pu, shade] of parts) {
        const u0 = lerp(ua, ub, s0), u1 = lerp(ua, ub, s1), v0 = lerp(ta, tb, s0), v1 = lerp(ta, tb, s1);
        const lo = new THREE.Color(hexBase).multiplyScalar(tone * shade * (foot ? 0.8 : 1.0)), hi = new THREE.Color(hexBase).multiplyScalar(tone * shade * under);
        A.grad(f.map(u0, edge(r, u0), pb), f.map(u1, edge(r, u1), pb), f.map(v1, topY(v1), pu), f.map(v0, topY(v0), pu), lo, lo, hi, hi, f.out);
        if (foot || r + 1 >= rows) continue;
        const tread = h1(k, f.salt + 15) < 0.2 && r <= 2 ? pick(MOSS, h1(k, f.salt + 16)) : h1(k, f.salt + 17) < 0.1 ? pick(LICHEN, h1(k, f.salt + 18)) : tint(hexBase, 1.3 * tone * shade);
        A.quad(f.map(v0, topY(v0), pu), f.map(v1, topY(v1), pu), f.map(v1, topY(v1) + 0.22, nextP), f.map(v0, topY(v0) + 0.22, nextP), tread, f.out);
      }
    }
  }
}

/** The rock faces dressed: the two long walls, the head's wall beside the Great Fall, the niche's rock, and Thread Fall's bluff. */
function drawFaces(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {(i: number) => boolean} */ keep) {
  const B = P.FJORDHARBOUR_BOUNDS, N = P.NICHE, K = P.BLUFF;
  /** @type {Face[]} */ const faces = [
    face('x', -B.maxX, 1, B.minZ - 0.5, B.maxZ - 0.2, 0, 18, { salt: 100 }),
    face('x', B.maxX, -1, B.minZ - 0.5, B.maxZ - 0.2, 0, 18, { salt: 200 }),
    face('z', B.minZ - 0.3, 1, -34, 34, 0, 18, { salt: 300, skip: [[-13.5, 13.5]], fill: true }),
    face('z', N.maxZ + 0.8, 1, -23.8, -15.7, 0, 10, { salt: 400, pscale: 0.5, rowH: [2, 4.2], blockL: [1.2, 5.6], fill: true }), // the north wing's outside
    face('x', N.backX, 1, N.minZ + 0.4, N.maxZ - 0.4, 5.2, 10, { salt: 500, ledgeY: 7, pscale: 0.5, rowH: [2, 4], blockL: [1.2, 5.6], fill: true }), // the niche's back wall, edge to edge
    face('z', N.minZ + 0.4, 1, N.backX, N.frontX - 0.5, 5.2, 10, { salt: 510, rowSalt: 500, ledgeY: 7, pscale: 0.5, rowH: [2, 4], blockL: [1.2, 5.6], fill: true }), // the two wings' inner faces run on from the back wall
    face('z', N.maxZ - 0.4, -1, N.backX, N.frontX - 0.5, 5.2, 10, { salt: 520, rowSalt: 500, ledgeY: 7, pscale: 0.5, rowH: [2, 4], blockL: [1.2, 5.6], fill: true }),
    face('x', K.faceX + 0.1, -1, K.minZ, K.maxZ, 0, 15.8, { salt: 600, skip: [[P.THREAD_FALL.z - 0.95, P.THREAD_FALL.z + 0.95]], pscale: 0.5, rowH: [2, 4.2], blockL: [1.2, 5.6], fill: true }),
    face('z', K.maxZ + 0.0, 1, K.faceX + 0.1 + 0.15, K.faceX + 3.3 + 0.1 - 0.15, 0, 15.8, { salt: 700, rowSalt: 600, pscale: 0.5, rowH: [2, 4.2], blockL: [1.2, 5], fill: true, wave: (/** @type {number} */ u) => K.maxZ + (u - K.faceX - 0.1) }),
    face('z', K.minZ + 0.0, -1, K.faceX + 0.1 + 0.15, K.faceX + 3.3 + 0.1 - 0.15, 0, 15.8, { salt: 800, rowSalt: 600, pscale: 0.5, rowH: [2, 4.2], blockL: [1.2, 5], fill: true, wave: (/** @type {number} */ u) => K.minZ - (u - K.faceX - 0.1) }),
  ];
  for (const f of faces) strata(A, f, keep);
}


// ---- the buildings ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const PAINT = /** @type {Record<string, number>} */ ({ ochre: 0xd6a54a, paleblue: 0x8fb0d4, barnred: 0xa94a3c, palegreen: 0x9cc08a });
const darker = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const box = (/** @type {ReturnType<typeof createAcc>} */ A, /** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ z1, /** @type {number} */ hex, /** @type {number} */ hexTop = hex) => {
  const P8 = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
  const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const q = (/** @type {number[]} */ ids, /** @type {number} */ hex2) => A.quad(P8[ids[0]], P8[ids[1]], P8[ids[2]], P8[ids[3]], hex2, [(P8[ids[0]][0] + P8[ids[2]][0]) / 2 - c[0], (P8[ids[0]][1] + P8[ids[2]][1]) / 2 - c[1], (P8[ids[0]][2] + P8[ids[2]][2]) / 2 - c[2]]);
  q([4, 5, 6, 7], hexTop); q([0, 1, 5, 4], hex); q([1, 2, 6, 5], hex); q([2, 3, 7, 6], hex); q([3, 0, 4, 7], hex);
};

/** One roof's slate courses: lighter and darker bands, each a four-sided frustum a hair outside the pyramid roof (the roof is a cone of 4 sides, corner radius r0, base y 3.0, apex y 5.2). */
function roofCourses(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r0, /** @type {number} */ sz, /** @type {number} */ seed) {
  const apex = 5.2, base = 3.0, at = (/** @type {number} */ y) => r0 * ((apex - y) / (apex - base)) * 1.035 + 0.04;
  const ys = [3.12, 3.62, 4.12, 4.6], cols = [0x4f5868, 0x2c313b, 0x565f70, 0x353b47];
  ys.forEach((y1, k) => {
    const y2 = y1 + 0.26, g = new THREE.CylinderGeometry(at(y2), at(y1), y2 - y1, 4, 1, true);
    g.scale(1, 1, sz); g.rotateY(Math.PI / 4); g.translate(x, (y1 + y2) / 2, z);
    const ni = g.toNonIndexed(), p = ni.attributes.position;
    for (let t = 0; t < p.count; t += 3) A.tri([p.getX(t), p.getY(t), p.getZ(t)], [p.getX(t + 1), p.getY(t + 1), p.getZ(t + 1)], [p.getX(t + 2), p.getY(t + 2), p.getZ(t + 2)], cols[(k + seed) % 4], [(p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3 - x, 0.5, (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3 - z]);
    g.dispose(); ni.dispose();
  });
}

/** The painted houses: plinth, corner boards, lap lines, sills, a damp stain at the foot, the slate courses. Windows face north and south (z). */
function drawHouses(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {(i: number) => boolean} */ keep) {
  P.HOUSES.forEach((h, i) => {
    if (!keep(i)) return;
    const body = PAINT[h.colour] ?? 0xd6c8a8, hw = h.w / 2, line = darker(body, 0.66), trim = 0xe3d8bd, foot = 0x75746d;
    box(A, h.x - hw - 0.09, 0, h.z - hw - 0.09, h.x + hw + 0.09, 0.5, h.z + hw + 0.09, foot, 0x8b8a82); // the stone plinth
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(A, h.x + sx * hw - 0.09 + (sx > 0 ? 0.05 : -0.05), 0.5, h.z + sz * hw - 0.09 + (sz > 0 ? 0.05 : -0.05), h.x + sx * hw + 0.09 + (sx > 0 ? 0.05 : -0.05), 3.0, h.z + sz * hw + 0.09 + (sz > 0 ? 0.05 : -0.05), trim);
    for (const s of [-1, 1]) { // the two long faces (north and south): lap lines, with the window sills
      const zf = h.z + s * (hw + 0.03);
      for (let k = 0; k < 5; k++) { const y = 0.9 + k * 0.45; A.quad([h.x - hw + 0.1, y, zf], [h.x + hw - 0.1, y, zf], [h.x + hw - 0.1, y + 0.06, zf], [h.x - hw + 0.1, y + 0.06, zf], line, [0, 0, s]); }
      for (const dx of [-0.25, 0.25]) box(A, h.x + dx * h.w - 0.5, 1.22, zf - 0.02, h.x + dx * h.w + 0.5, 1.3, zf + s * 0.12 - 0.02 + (s < 0 ? -0.0 : 0), trim);
      A.quad([h.x - hw + 0.1, 0.5, zf], [h.x + hw - 0.1, 0.5, zf], [h.x + hw - 0.1, 0.95, zf + 0.0], [h.x - hw + 0.1, 0.85, zf], darker(body, 0.55), [0, 0, s]); // the damp stain at the foot
    }
    roofCourses(A, h.x, h.z, h.w * 0.78, 1, i);
  });
}

/** The boathouse: board and batten (dark battens over a weathered red), the plinth, pale corners, the slate courses; the door's east face and its opening are left alone. */
function drawBoathouse(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {(i: number) => boolean} */ keep) {
  if (!keep(0)) return;
  const B = P.BOATHOUSE, hw = B.w / 2, hd = B.d / 2, bat = 0x5a362c, trim = 0xcfc4a8;
  box(A, B.x - hw - 0.09, 0, B.z - hd - 0.09, B.x + hw + 0.09, 0.45, B.z + hd + 0.09, 0x75746d, 0x8b8a82);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(A, B.x + sx * hw - 0.08 + sx * 0.04, 0.45, B.z + sz * hd - 0.08 + sz * 0.04, B.x + sx * hw + 0.08 + sx * 0.04, 3.0, B.z + sz * hd + 0.08 + sz * 0.04, trim);
  for (const s of [-1, 1]) {
    const zf = B.z + s * (hd + 0.03);
    for (let x = B.x - hw + 0.5; x < B.x + hw - 0.3; x += 0.75) A.quad([x, 0.45, zf], [x + 0.1, 0.45, zf], [x + 0.1, 3.0, zf], [x, 3.0, zf], bat, [0, 0, s]);
    A.quad([B.x - hw + 0.1, 0.45, zf], [B.x + hw - 0.1, 0.45, zf], [B.x + hw - 0.1, 0.95, zf], [B.x - hw + 0.1, 0.8, zf], 0x4e2c26, [0, 0, s]);
  }
  roofCourses(A, B.x, B.z, B.w * 0.72, (B.d / B.w) * 1.15, 1);
}

// ---- the shore: moss crowns on the boulders, driftwood on the strand ----------------------------------------------------------------------------------------------------------------
/** Where the moss crowns sit: the drawn shore boulders (fjordstageb.js draws every other rock of the chain, not under the jetty), a third of them. */
export function mossRocks() {
  return P.shoreChain().flatMap((c, i) => (i % 2 || (Math.abs(c.x) < 2.6 && c.z > 40) || h1(i, 7) > 0.4 ? [] : [{ x: c.x, z: c.z, i }]));
}
/** The driftwood: where each log lies (centre, yaw, length, radius), on the dry strand, clear of the paths, the water, every collider and every drawn piece. Seeded, a fixed count. */
export function driftwoodPlan() {
  const cols = P.fjordHarbourColliders();
  /** @type {{ x: number, z: number, yaw: number, len: number, r: number }[]} */ const out = [];
  for (let t = 0; t < 600 && out.length < 6; t++) {
    const side = h1(t, 51) < 0.5 ? -1 : 1, z = lerp(-60, 36, h1(t, 52)), x = side * (P.halfWidth(z) + lerp(1.8, 4.5, h1(t, 53))), len = lerp(1.6, 3.0, h1(t, 54)), r = lerp(0.09, 0.15, h1(t, 55)), yaw = h1(t, 56) * Math.PI;
    const reach = len / 2 + 0.4;
    if (Math.abs(x) > 32 || P.pathGap(x, z) < reach || P.inWater(x, z)) continue;
    if (cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + reach)) continue;
    if (P.zoneAt(x, z) === 'cove' || (x > 7 && x < 28 && z > -47 && z < -30) || (x > -24 && x < -13 && z > -31 && z < -17) || (x > 19 && x < 32 && z > 9 && z < 25)) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 6)) continue;
    out.push({ x, z, yaw, len, r });
  }
  return out;
}

function drawShore(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {(i: number) => boolean} */ keep) {
  mossRocks().forEach((c, k) => {
    if (!keep(k)) return;
    // the crown follows its stone (fjordstageb.js drawScatter: radius R, squash s, centre height 0.02): a small cap on the top, its edge on the stone's dome, apex lifted so the flat fan clears the curve
    const R = 0.6 + 0.7 * hash01(c.z, c.x, 303), sq = 0.4 + 0.3 * hash01(c.x, c.z, 304), top = 0.02 + R * sq * 0.9;
    const hex = pick([...MOSS, ...MOSS, 0x9aa592, 0xb87a2a], h1(c.i, 61)), n = 4, qf = 0.38, edgeY = 0.02 + R * sq * 0.9 * Math.sqrt(1 - qf * qf) + 0.03;
    const ring = Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2 + c.i, q = R * (qf + 0.06 * h1(j, c.i)); return [c.x + Math.cos(a) * q, edgeY, c.z + Math.sin(a) * q * 0.9]; });
    for (let j = 0; j < n; j++) A.tri([c.x, top + 0.05 + R * sq * 0.1, c.z], ring[j], ring[(j + 1) % n], hex, [ring[j][0] - c.x, 0.6, ring[j][2] - c.z]);
  });
  driftwoodPlan().forEach((d, k) => {
    if (!keep(k)) return;
    const g = new THREE.CylinderGeometry(d.r * 0.9, d.r, d.len, 6, 1, false);
    g.rotateZ(Math.PI / 2); g.rotateY(d.yaw); g.translate(d.x, d.r * 0.85, d.z);
    const ni = g.toNonIndexed(), p = ni.attributes.position;
    for (let t = 0; t < p.count; t += 3) {
      const a = [p.getX(t), p.getY(t), p.getZ(t)], b = [p.getX(t + 1), p.getY(t + 1), p.getZ(t + 1)], e = [p.getX(t + 2), p.getY(t + 2), p.getZ(t + 2)];
      const ex = Math.abs((a[0] + b[0] + e[0]) / 3 - d.x) > d.len * 0.32 || Math.abs((a[2] + b[2] + e[2]) / 3 - d.z) > d.len * 0.32;
      A.tri(a, b, e, ex ? 0xd8cdb4 : t % 6 ? 0x8d8070 : 0x6e6256, [(a[0] + b[0] + e[0]) / 3 - d.x, (a[1] + b[1] + e[1]) / 3 - d.r, (a[2] + b[2] + e[2]) / 3 - d.z]);
    }
    g.dispose(); ni.dispose();
  });
}

/** Everything as one merged geometry (position, normal, uv, colour). `level` 'high' every piece, 'low' every other piece, 'lite' none. */
/** The triangle counts of the last geometry made, by group (a test and the picture sheet read it). */
export const counts = { faces: 0, buildings: 0, shore: 0 };
export function rockBarkGeometry(level = 'high') {
  const A = createAcc(), geo = new THREE.BufferGeometry();
  if (level === 'lite') return geo;
  const keep = (/** @type {number} */ i) => level !== 'low' || i % 2 === 0;
  drawFaces(A, keep); counts.faces = A.count();
  drawHouses(A, keep); drawBoathouse(A, keep); counts.buildings = A.count() - counts.faces;
  drawShore(A, keep); counts.shore = A.count() - counts.faces - counts.buildings;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((A.pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return geo;
}

/** Draws the place's mesh (every piece, HIGH) into the scene: the stage's draw calls it, so the scene's shape is fixed before any life exists. */
export function drawRockBark(/** @type {THREE.Scene} */ scene) {
  const mesh = new THREE.Mesh(rockBarkGeometry('high'), litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 }));
  mesh.name = 'fjord:rockbark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  return mesh;
}

/** Settles the mesh to the tier the life is made for (the life slot calls it with the same context): LOW swaps in the half set, LITE takes the mesh out. Returns the life unchanged. */
/** @template T @param {T} life @param {{ scene?: THREE.Scene, tier?: Tier } | undefined} ctx @returns {T} */
export function settleRockBark(life, ctx) {
  const level = rockBarkLevel(ctx?.tier), mesh = /** @type {THREE.Mesh | undefined} */ (ctx?.scene?.getObjectByName('fjord:rockbark'));
  if (!mesh || level === 'high') return life;
  if (level === 'lite') {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    /** @type {THREE.Material} */ (mesh.material).dispose();
  } else {
    mesh.geometry.dispose();
    mesh.geometry = rockBarkGeometry('low');
  }
  return life;
}
