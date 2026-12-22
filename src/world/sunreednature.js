// =============================================================================
// SUNREED, BEAUTY PASS "nature corners". Five small natural scenes at the cat's height, close beside the paths, each ONE composed group (a big thing, some middle things, a few tiny finds):
//   A  a fallen date-palm trunk (leaf-base scars, a splintered broken end, dry leaf stubs, bracket fungi on the side facing the path, pale lichen painted on it, sand drifted at its foot), dry sedge at both ends, fallen dates;
//   B  a dead tamarisk snag (furrowed silver wood, a rotted hollow top, two dead forks) with desert snails climbing it and on the dry stalks beside it;
//   C  a sandstone ledge half sunk in the sand (stacked layers, drifted sand on its windward side) with seed-headed grasses leaning over it and a few pebbles;
//   D  the last flood's wrack on the bank: a bleached forked branch lying where the river left it, freshwater mussel shells, a sedge tuft;
//   E  a spur-winged lapwing's ground nest on the bare bank: a scrape ringed with pebbles and lined with straw, four speckled eggs.
// Nature is true: all of it occurs on a Nile bank where the green gives out to desert (date palms, tamarisk, sedges and Imperata grass, desert snails, Nile mussels, sandstone, the lapwing that nests on bare silt).
// Everything is STATIC (the same still frame under reduced motion), painted into vertex colours (lichen, strata, scars, speckles are colour, not loose lumps) and merged into ONE mesh and ONE draw call: no light, no clock,
// no random number (hash01 of each piece's own place). Nothing here is solid to the walk. Every solid-looking piece is under 30 cm high, or narrower than 40 cm, so the cat can pass over it (test/solidprops.test.js). HIGH draws all; LOW the big things and half the grass;
// LITE nothing. Part of the lazy stage (sunreedstageb.js).
// =============================================================================
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';
import { tierName } from './natureplantbase.js';

export const NATURE_MAX_TRIANGLES = 2500;
const TAU = Math.PI * 2;

/** @typedef {[number, number, number]} V3 */
const _c = new THREE.Color();
/** A hex as linear [r, g, b] (what vertex colours hold). */
const rgb = (/** @type {number} */ hex) => { _c.setHex(hex); return /** @type {V3} */ ([_c.r, _c.g, _c.b]); };
const mix = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => /** @type {V3} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
const mul = (/** @type {V3} */ a, /** @type {number} */ k) => /** @type {V3} */ ([a[0] * k, a[1] * k, a[2] * k]);
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** A soft blotchy field in 0..1 (sums of sines: no table, no random). */
const blot = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) => 0.5 + 0.25 * Math.sin(x * k + Math.sin(z * k * 0.7) * 1.6) + 0.25 * Math.sin(z * k * 1.3 - Math.cos(x * k * 0.9) * 1.4);

/** The scenes: where each stands (the centre) and how far its pieces reach (r). Pure data, so the paths and the tests can see them. `arrival`: in the first view. */
export const NATURE_CORNERS = Object.freeze([
  Object.freeze({ id: 'palm-log', x: 10.9, z: 28.4, r: 1.7, arrival: true }), // straight west of the arrival spot, just off the cat's line, so it lies broadside in the first view (phone too)
  Object.freeze({ id: 'tamarisk-snag', x: 10.2, z: 30.6, r: 0.8, arrival: true }),
  Object.freeze({ id: 'sandstone-ledge', x: -21.0, z: -0.1, r: 1.4, arrival: false }),
  Object.freeze({ id: 'flood-wrack', x: 16.8, z: 9.2, r: 1.1, arrival: false }),
  Object.freeze({ id: 'lapwing-nest', x: 14.7, z: 21.6, r: 0.4, arrival: true }),
]);

// ---- the drawing soup: pieces warped, placed, coloured per vertex and flattened into one list of triangles -------------------------------------------------------------------------------------
/** @typedef {{ at: V3, scale?: V3, yaw?: number, dir?: V3, warp?: (v: number[]) => void, tint: (w: V3, n: V3, l: V3) => V3, small?: boolean }} PieceOpts */
function soup(/** @type {boolean} */ low) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const col = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  const api = {
    /** A THREE geometry (any shape), smooth-shaded: `warp` bends its local points first, `dir` turns its +y to that way, `tint` colours each vertex from world, normal and local. */
    piece(/** @type {THREE.BufferGeometry} */ geo, /** @type {PieceOpts} */ o) {
      if (o.small && low) { geo.dispose(); return; }
      geo.deleteAttribute('normal'); geo.deleteAttribute('uv');
      const g = mergeVertices(geo, 1e-4);
      geo.dispose();
      const a = g.attributes.position, n = a.count;
      q.identity();
      if (o.dir) { d.set(o.dir[0], o.dir[1], o.dir[2]).normalize(); q.setFromUnitVectors(up, d); }
      if (o.yaw) { qy.setFromAxisAngle(up, o.yaw); q.premultiply(qy); }
      const sc = o.scale ?? [1, 1, 1];
      m.compose(v.set(o.at[0], o.at[1], o.at[2]), q, s.set(sc[0], sc[1], sc[2]));
      /** @type {V3[]} */ const local = [];
      const w = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        w[0] = a.getX(i); w[1] = a.getY(i); w[2] = a.getZ(i);
        if (o.warp) o.warp(w);
        local.push([w[0], w[1], w[2]]);
        v.set(w[0], w[1], w[2]).applyMatrix4(m);
        a.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      const nm = g.attributes.normal, idx = g.index;
      const cache = /** @type {V3[]} */ ([]);
      for (let i = 0; i < n; i++) cache.push(o.tint([a.getX(i), a.getY(i), a.getZ(i)], [nm.getX(i), nm.getY(i), nm.getZ(i)], local[i]));
      const total = idx ? idx.count : n;
      for (let t = 0; t < total; t++) {
        const i = idx ? idx.getX(t) : t;
        pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(nm.getX(i), nm.getY(i), nm.getZ(i)); col.push(cache[i][0], cache[i][1], cache[i][2]);
      }
      g.dispose();
    },
    /** One flat triangle (seen from both sides: the material is double-sided), a colour each corner. */
    tri(/** @type {V3} */ p, /** @type {V3} */ q2, /** @type {V3} */ r, /** @type {V3} */ c0, /** @type {V3} */ c1 = c0, /** @type {V3} */ c2 = c0) {
      const ux = q2[0] - p[0], uy = q2[1] - p[1], uz = q2[2] - p[2], wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } // blades face up in the light, whichever way they wind
      for (const [pp, cc] of /** @type {[V3, V3][]} */ ([[p, c0], [q2, c1], [r, c2]])) { pos.push(pp[0], pp[1], pp[2]); nor.push(nx, ny, nz); col.push(cc[0], cc[1], cc[2]); }
    },
    count: () => pos.length / 9,
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      return g;
    },
  };
  return api;
}
/** @typedef {ReturnType<typeof soup>} Soup */
const gy = (/** @type {number} */ x) => P.sandY(x);

// ---- the plants: sedge and seed grasses, every blade and stalk from one root a few centimetres wide ---------------------------------------------------------------------------------------------
/** @typedef {{ n: number, h: number, salt: number, base: number, tip: number, seeds?: number, seedHex?: number, lean?: [number, number], w?: number, small?: boolean }} TuftOpts */
function tuft(/** @type {Soup} */ S, /** @type {boolean} */ low, /** @type {number} */ x, /** @type {number} */ z, /** @type {TuftOpts} */ o) {
  const base = rgb(o.base), tip = rgb(o.tip), head = rgb(o.seedHex ?? 0xe0cf94);
  const blades = low ? Math.ceil(o.n / 2) : o.n;
  for (let k = 0; k < blades; k++) {
    const a = hash01(x + k, z, o.salt + 1) * TAU, rr = 0.03 * hash01(x, z + k, o.salt + 2); // all from one root, 3 cm across
    const bx = x + Math.cos(a) * rr, bz = z + Math.sin(a) * rr, y0 = gy(bx) - 0.01;
    const seeded = k < (o.seeds ?? 0);
    const L = o.h * (seeded ? 0.85 + 0.15 * hash01(x * 3 + k, z, o.salt + 3) : 0.35 + 0.4 * hash01(x * 3 + k, z, o.salt + 3));
    const out = (seeded ? 0.18 : 0.3) + 0.4 * hash01(x, z * 3 + k, o.salt + 4); // how far it arches outward, as a fraction of its length
    const hx = Math.cos(a) + (o.lean?.[0] ?? 0) * (seeded ? 1.2 : 0.4), hz = Math.sin(a) + (o.lean?.[1] ?? 0) * (seeded ? 1.2 : 0.4);
    const hl = Math.hypot(hx, hz) || 1, dx = hx / hl, dz = hz / hl, px = -dz, pz = dx; // heading and its side
    const w0 = seeded ? 0.008 : (o.w ?? 0.016);
    /** @type {(t: number) => V3} */
    const at = (t) => [bx + dx * L * out * t * t, y0 + L * t * (1 - 0.2 * out * t), bz + dz * L * out * t * t];
    const p0 = at(0), p1 = at(0.5), p2 = at(1);
    const w1 = seeded ? w0 : w0 * 0.78;
    const c0 = mul(base, 0.8 + 0.3 * hash01(bx * 9, bz * 9, o.salt + 5)), c1 = mix(base, tip, 0.5), c2 = tip;
    const L0 = /** @type {V3} */ ([p0[0] - px * w0, p0[1], p0[2] - pz * w0]), R0 = /** @type {V3} */ ([p0[0] + px * w0, p0[1], p0[2] + pz * w0]);
    const L1 = /** @type {V3} */ ([p1[0] - px * w1, p1[1], p1[2] - pz * w1]), R1 = /** @type {V3} */ ([p1[0] + px * w1, p1[1], p1[2] + pz * w1]);
    if (seeded) { // a stalk keeps its width right up into the seed head
      const L2 = /** @type {V3} */ ([p2[0] - px * w1, p2[1], p2[2] - pz * w1]), R2 = /** @type {V3} */ ([p2[0] + px * w1, p2[1], p2[2] + pz * w1]);
      S.tri(L0, R0, L1, c0, c0, c1); S.tri(R0, R1, L1, c0, c1, c1); S.tri(L1, R1, L2, c1, c1, c2); S.tri(R1, R2, L2, c1, c2, c2);
      const ex = p2[0] - p1[0], ey = p2[1] - p1[1], ez = p2[2] - p1[2], el = Math.hypot(ex, ey, ez), ux = ex / el, uy = ey / el, uz = ez / el;
      const hl2 = 0.11, hw = 0.02; // the head: a narrow spindle from the stalk's end, two crossing diamonds
      const mid = /** @type {V3} */ ([p2[0] + ux * hl2 * 0.42, p2[1] + uy * hl2 * 0.42, p2[2] + uz * hl2 * 0.42]), end = /** @type {V3} */ ([p2[0] + ux * hl2, p2[1] + uy * hl2, p2[2] + uz * hl2]);
      const hb = mul(head, 0.85);
      for (const [sx, sz] of [[px, pz], [dx * 0.7, dz * 0.7]]) {
        const hL = /** @type {V3} */ ([mid[0] - sx * hw, mid[1], mid[2] - sz * hw]), hR = /** @type {V3} */ ([mid[0] + sx * hw, mid[1], mid[2] + sz * hw]);
        S.tri(p2, hL, hR, hb, head, head); S.tri(hL, end, hR, head, head, head);
      }
    } else {
      S.tri(L0, R0, L1, c0, c0, c1); S.tri(R0, R1, L1, c0, c1, c1); S.tri(L1, R1, p2, c1, c1, c2);
    }
  }
}

// ---- small shapes -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const norm6 = (/** @type {number[]} */ v) => { const n = (v[0] ** 6 + v[1] ** 6 + v[2] ** 6) ** (1 / 6) || 1; v[0] /= n; v[1] /= n; v[2] /= n; }; // a ball pushed toward a rounded block
/** A round-bodied pebble or stone, tinted by two stone colours. */
function stone(/** @type {Soup} */ S, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number[]} */ hexes, /** @type {number} */ salt, small = true) {
  const a = rgb(hexes[Math.floor(hash01(x, z, salt) * hexes.length)]), b = rgb(hexes[Math.floor(hash01(z, x, salt + 1) * hexes.length)]);
  S.piece(new THREE.IcosahedronGeometry(r, 0), {
    at: [x, gy(x) + r * 0.25, z], scale: [1.15, 0.7, 1], yaw: hash01(x, z, salt + 2) * TAU, small,
    warp: (v) => { const k = 1 + 0.18 * (hash01(v[0] * 40, v[2] * 40, salt) - 0.5); v[0] *= k; v[1] *= k; v[2] *= k; },
    tint: (w, n) => mix(a, b, clamp01(0.5 + n[1] * 0.4 + 0.3 * (hash01(w[0] * 30, w[2] * 30, salt + 3) - 0.5))),
  });
}
/** A fallen date: an amber-brown oval with a paler cap. */
function date(/** @type {Soup} */ S, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) {
  const dark = rgb(0x6b3a1c), amber = rgb(0xa8672e), cap = rgb(0xc9a05a);
  S.piece(new THREE.SphereGeometry(0.026, 5, 3), {
    at: [x, gy(x) + 0.02, z], scale: [0.85, 0.85, 1.7], yaw, small: true,
    tint: (w, n, l) => (l[2] > 0.019 ? cap : mix(dark, amber, clamp01(0.45 + n[1] * 0.5 + 0.25 * (hash01(w[0] * 50, w[2] * 50, 7) - 0.5)))),
  });
}

// ---- A: the fallen palm trunk --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function drawPalmLog(/** @type {Soup} */ S, /** @type {boolean} */ low) {
  const C = NATURE_CORNERS[0], L = 2.9, R0 = 0.185, R1 = 0.16, rows = 14, cols = 10;
  const dirX = 0.1, dirZ = 1, dl = Math.hypot(dirX, dirZ), ax = dirX / dl, az = dirZ / dl; // the trunk's axis: along the lawn, broken end to the north
  const yawOf = Math.atan2(ax, az), cy = 0.085;
  const bark = rgb(0x7c5e3c), scar = rgb(0x4f3a24), light = rgb(0x93764d), grey = rgb(0xa49a84), fibre = rgb(0xcdb685), heart = rgb(0x5d4630), sand = rgb(0xd9c28d), dry = rgb(0xb5a384);
  // the trunk: tapered, a gentle swell, leaf-base scars as a lattice of darker diamonds (colour only, the trunk stays round), lichen on the top, sand drifted at the foot
  S.piece(new THREE.CylinderGeometry(R1, R0, L, cols, rows, false), {
    at: [C.x, cy, C.z], dir: [ax, 0, az], warp: (v) => {
      const t = (v[1] + L / 2) / L, th = Math.atan2(v[2], v[0]);
      const row = Math.round(t * rows), col = Math.round(((th + Math.PI) / TAU) * cols);
      const k = 1 + 0.05 * Math.sin(t * 9 + 1) + 0.03 * Math.sin(th * 3 + t * 5) + 0.09 * (hash01(row * 3.1, col * 1.7, 6) - 0.5); // lumpy bark, never a smooth pipe
      v[0] *= k; v[2] *= k;
      v[0] += 0.05 * Math.sin(t * 3.1); // a slight bend
      if (v[1] < -L / 2 + 1e-4 && Math.hypot(v[0], v[2]) < 0.02) v[1] += 0.07; // the broken end is hollowed
      if (v[1] < -L / 2 + 1e-4) v[1] += 0.04 * Math.abs(Math.sin(th * 3 + 1)) * hash01(th * 5, 1, 3); // a ragged rim
    },
    tint: (w, n, l) => {
      const row = Math.round(((l[1] + L / 2) / L) * rows), col = Math.round(((Math.atan2(l[2], l[0]) + Math.PI) / TAU) * cols);
      if (l[1] < -L / 2 + 1e-3) return Math.hypot(l[0], l[2]) < 0.07 ? heart : mix(heart, fibre, 0.7);
      if (l[1] > L / 2 - 1e-3) return heart;
      let c = bark;
      c = mix(light, scar, clamp01(0.15 + 0.6 * hash01(row * 1.7, col * 2.3, 11) + (row % 2 ? 0.12 : 0))); // blotchy scars, not stripes
      const top = clamp01((n[1] - 0.2) * 1.8) * clamp01((blot(w[0], w[2], 4.5) - 0.42) * 4); // pale lichen and sun-bleached wood on the upper side
      c = mix(c, grey, top * 0.75);
      const foot = clamp01(1 - (w[1] - gy(w[0]) + 0.02) / 0.1); // sand drifted up the bottom of it
      c = mix(c, sand, foot * 0.8);
      return mul(c, 0.78 + 0.35 * clamp01(n[1] * 0.6 + 0.6)); // the underside darker, evenly in every colour
    },
  });
  // the splintered broken end: pale fibres standing out of the heart
  const endX = C.x - ax * (L / 2), endZ = C.z - az * (L / 2);
  const nSpl = low ? 3 : 6;
  for (let i = 0; i < nSpl; i++) {
    const a = (i / nSpl) * TAU + 0.4, rr = 0.075 + 0.04 * hash01(i, 2, 5), h = 0.16 + 0.12 * hash01(i, 3, 5);
    S.piece(new THREE.ConeGeometry(0.018, h, 4), { at: [endX + Math.cos(a) * rr * az, cy + Math.sin(a) * rr, endZ - Math.cos(a) * rr * ax], dir: [-ax * 0.9 + 0.1 * Math.cos(a), 0.2 * Math.sin(a), -az * 0.9], tint: (_w, _n, l) => mix(dry, fibre, clamp01(0.5 + l[1] / h)) });
  }
  // dry leaf-base stubs along the crown end: thick wedges that stand out of the trunk, cut short
  const nStub = low ? 3 : 5;
  for (let i = 0; i < nStub; i++) {
    const t = 0.7 + 0.28 * (i / nStub), th = (i * 2.4) % TAU, px = C.x + ax * (t - 0.5) * L, pz = C.z + az * (t - 0.5) * L;
    const ox = Math.cos(th) * az, oz = -Math.cos(th) * ax, oy = Math.sin(th);
    if (oy < -0.2) continue;
    S.piece(new THREE.ConeGeometry(0.045, 0.26, 5), {
      at: [px + ox * 0.17, cy + oy * 0.14, pz + oz * 0.17], dir: [ox + ax * 0.5, oy + 0.3, oz + az * 0.5],
      warp: (v) => { v[0] *= 1.5; }, tint: (_w, _n, l) => mix(mul(bark, 0.85), mul(fibre, 0.9), clamp01(l[1] / 0.26 + 0.5)),
    });
  }
  // bracket fungi on the side facing the lane, in a staggered stack: cinnamon above, a pale lip, cream below
  const side = 1; // +x: toward the bank path
  const cap = rgb(0xb98a58), capDark = rgb(0x8a6038), lip = rgb(0xe9d9b0), under = rgb(0xeee2c4);
  const brackets = [[0.28, 0.0, 0.1], [0.3, 0.07, 0.8], [0.62, -0.02, 0.2], [0.65, 0.06, 0.5], [0.67, 0.13, 0.9]];
  brackets.forEach(([t, lift, sz], i) => {
    if (low && i % 2) return;
    const px = C.x + ax * (t - 0.5) * L + side * (R0 - 0.01), pz = C.z + az * (t - 0.5) * L, rad = 0.07 + 0.05 * sz;
    S.piece(new THREE.SphereGeometry(rad, 9, 2, 0, TAU, 0, Math.PI / 2), {
      at: [px, cy + 0.02 + lift, pz], dir: [side, 0.25, 0], scale: [1, 0.55, 1.25], small: false,
      tint: (_w, n, l) => { const e = Math.hypot(l[0], l[2]) / rad; return l[1] < 0.004 ? under : e > 0.88 ? lip : mix(capDark, cap, clamp01(0.4 + 0.6 * (1 - e) + n[1] * 0.2)); },
    });
  });
  // sedge at both ends, the crown end a little fuller, and a few dates fallen from the palm
  tuft(S, low, endX - 0.28, endZ - 0.2, { n: 16, h: 0.5, salt: 21, base: 0x8d7a3e, tip: 0xd3be76, seeds: 3, lean: [0.2, -0.2] });
  tuft(S, low, C.x + ax * L / 2 + 0.2, C.z + az * L / 2 + 0.25, { n: 14, h: 0.45, salt: 22, base: 0x8d7a3e, tip: 0xc9b46c, seeds: 2, lean: [0.2, 0.2] });
  date(S, C.x - 0.42, C.z + 0.85, 0.4); date(S, C.x - 0.5, C.z + 0.98, 1.6); date(S, C.x - 0.36, C.z + 1.0, 2.5);
}

// ---- B: the dead tamarisk snag with its snails ------------------------------------------------------------------------------------------------------------------------------------------------------
const snagR = (/** @type {number} */ t) => 0.082 + 0.085 * Math.exp(-t * 7) + 0.01 * (1 - t); // the root flare, narrowing upward
function drawStump(/** @type {Soup} */ S, /** @type {boolean} */ low) {
  const C = NATURE_CORNERS[1], H = 0.85, rows = 9, cols = 10, y0 = gy(C.x);
  const wood = rgb(0xa09078), pale = rgb(0xc9bda4), crack = rgb(0x4f4132), rot = rgb(0x30261b), silver = rgb(0xd6ccb4);
  const bark = (/** @type {number} */ t, /** @type {number} */ th, /** @type {number} */ nY) => {
    const furrow = 0.5 + 0.5 * Math.sin(th * 7 + t * 2 + 0.3); // dark crack in each furrow, silver on each ridge
    let c = mix(crack, mix(wood, silver, 0.45), 0.3 + 0.7 * furrow);
    c = mix(c, pale, 0.4 * clamp01(t) * hash01(Math.round(th * 5), Math.round(t * 6), 4)); // sun-bleached patches, higher up
    return mul(c, 0.84 + 0.24 * clamp01(nY * 0.5 + 0.5));
  };
  S.piece(new THREE.CylinderGeometry(0.1, 0.1, H, cols, rows, false), {
    at: [C.x, y0 + H / 2 - 0.05, C.z], warp: (v) => {
      const t = (v[1] + H / 2) / H, th = Math.atan2(v[2], v[0]);
      const fur = 1 + 0.09 * Math.sin(th * 3 + 0.7) + 0.06 * Math.sin(th * 7 + t * 2);
      const k = (snagR(t) * fur) / 0.1; v[0] *= k; v[2] *= k;
      v[0] += 0.04 * t * t; // a slight lean
      if (t > 0.97) v[1] += 0.12 * hash01(Math.round(th * 4), 3, 9) ** 2; // a splintered top
      if (Math.hypot(v[0], v[2]) < 0.01 && t > 0.97) v[1] -= 0.08; // rotted hollow
    },
    tint: (_w, n, l) => {
      const t = (l[1] + H / 2) / H;
      if (t > 0.985 && n[1] > 0.5) return Math.hypot(l[0], l[2]) < 0.04 ? rot : mix(crack, wood, 0.5);
      return bark(t, Math.atan2(l[2], l[0]), n[1]);
    },
  });
  // two dead forks growing out of the trunk's upper side, each from inside it, leaning apart
  /** @type {[number, number, number, number][]} */ const forks = [[0.66, 0.2, 0.46, 0.55], [0.5, 3.0, 0.36, 0.7]];
  forks.forEach(([t, th, len, rise], i) => {
    const ox = Math.cos(th), oz = Math.sin(th), r = snagR(t), d = [ox, rise, oz], dl = Math.hypot(d[0], d[1], d[2]);
    S.piece(new THREE.CylinderGeometry(0.026, 0.05, len, 5, 3), {
      at: [C.x + ox * r * 0.4 + (d[0] / dl) * len * 0.42, y0 + t * H - 0.05 + (d[1] / dl) * len * 0.42, C.z + oz * r * 0.4 + (d[2] / dl) * len * 0.42], dir: [d[0], d[1], d[2]], small: i === 1,
      warp: (v) => { const u = (v[1] + len / 2) / len; v[0] += 0.03 * Math.sin(u * 3 + i); },
      tint: (_w, n, l) => (l[1] > len / 2 - 1e-3 ? pale : bark(0.6 + (l[1] + len / 2) / len * 0.4, Math.atan2(l[2], l[0]), n[1])),
    });
  });
  // desert snails, white shells with a brown spiral band, climbing the east face (toward the arrival) and clinging to the stalks
  const shell = rgb(0xf0e8d2), band = rgb(0x8d6a40), foot = rgb(0x8a7a62);
  /** @type {number[][]} */ const snails = [[0.0, 0.3, 0.55], [0.26, 0.0, 0.25], [0.46, -0.2, 0.1], [0.12, 0.1, -0.2], [0.58, 0.35, 0.7], [0.38, 0.5, 1.2]];
  snails.forEach(([y, dz, ph], i) => {
    const th = Math.atan2(dz, 1), ox = Math.cos(th), oz = Math.sin(th), r = snagR((y + 0.05) / H) * 1.1;
    const rad = 0.031 - 0.002 * (i % 2);
    S.piece(new THREE.SphereGeometry(rad, 5, 3), {
      at: [C.x + ox * (r + rad * 0.4), y0 + y + 0.03, C.z + oz * (r + rad * 0.4)], yaw: ph, small: i > 2,
      tint: (_w, n, l) => { const b = Math.abs(Math.sin((l[1] / rad) * 2.3 + Math.atan2(l[2], l[0]) * 0.8)); return b > 0.75 ? band : mix(foot, shell, clamp01(0.3 + n[1] * 0.4 + (l[1] / rad) * 0.5)); },
    });
  });
  tuft(S, low, C.x + 0.3, C.z + 0.34, { n: 12, h: 0.42, salt: 31, base: 0x8d7a3e, tip: 0xd0bc78, seeds: 4, lean: [-0.3, -0.2] });
  for (const [dx, dz, y, ph] of [[0.32, 0.36, 0.3, 0], [0.27, 0.3, 0.2, 2]]) {
    S.piece(new THREE.SphereGeometry(0.024, 5, 3), { at: [C.x + dx, y0 + y, C.z + dz], yaw: ph, small: true, tint: (_w, n) => mix(foot, shell, clamp01(0.45 + n[1] * 0.4)) });
  }
}

// ---- C: the sandstone ledge with its seed grasses --------------------------------------------------------------------------------------------------------------------------------------------------------
function drawLedge(/** @type {Soup} */ S, /** @type {boolean} */ low) {
  const C = NATURE_CORNERS[2], layers = [rgb(0xcfa86c), rgb(0xbb9358), rgb(0xdcc08a), rgb(0xae8850)], drift = rgb(0xe6cf98);
  /** @param {number} dx @param {number} dz @param {number} hx @param {number} hy @param {number} hz @param {number} y0 @param {number} yaw @param {number} salt */
  const slab = (dx, dz, hx, hy, hz, y0, yaw, salt) => {
    const x = C.x + dx, z = C.z + dz, base = gy(x);
    S.piece(new THREE.SphereGeometry(1, hx > 0.4 ? 10 : 8, hx > 0.4 ? 6 : 5), {
      at: [x, base + y0, z], scale: [hx, hy, hz], yaw, small: salt > 42,
      warp: (v) => { norm6(v); const k = 1 + 0.07 * (hash01(v[0] * 7, v[2] * 7, salt) - 0.5); v[0] *= k; v[2] *= k; },
      tint: (w, n) => {
        const band = (w[1] - base) / 0.045; // strata: layers of a few centimetres, each its own sandstone, softly joined
        const i = Math.floor(band), f = band - i;
        let c = mix(layers[((i % 4) + 4) % 4], layers[(((i + 1) % 4) + 4) % 4], clamp01((f - 0.7) * 3.3));
        c = mix(c, drift, clamp01(1 - (w[1] - base) / 0.07) * 0.8 * clamp01(0.4 + (w[0] - C.x) * -0.6)); // sand drifted up the windward (west) foot
        c = mix(c, mul(c, 0.86), clamp01(-n[1] * 0.6)); // the underside, evenly
        return mul(c, 0.88 + 0.14 * clamp01(n[1] + 0.2) + 0.06 * (hash01(w[0] * 25, w[2] * 25, salt) - 0.5));
      },
    });
  };
  slab(0, 0, 1.0, 0.2, 0.65, 0.06, 0.35, 41); // the ledge: top at about 26 cm
  slab(0.3, -0.15, 0.55, 0.11, 0.38, 0.17, 0.9, 42); // a second layer on it
  slab(-1.15, 0.55, 0.32, 0.09, 0.22, 0.0, 0.2, 43); // a broken block beside it
  slab(1.05, 0.35, 0.24, 0.07, 0.17, -0.01, 1.4, 44);
  // two tight drifts of seed-headed grass at its foot, leaning over the stone, straw on the sand
  tuft(S, low, C.x + 0.1, C.z + 0.8, { n: 9, h: 0.8, salt: 51, base: 0x6f7440, tip: 0xa8a45c, seeds: 6, lean: [0.05, -0.5], seedHex: 0xd9cf9a });
  tuft(S, low, C.x - 0.75, C.z - 0.6, { n: 7, h: 0.65, salt: 52, base: 0x6f7440, tip: 0xa8a45c, seeds: 4, lean: [0.4, 0.3], seedHex: 0xd9cf9a });
  stone(S, C.x + 0.45, C.z + 0.9, 0.045, [0xc9ad7c, 0xa88a60, 0xdcc698], 61);
  stone(S, C.x + 0.62, C.z + 0.78, 0.032, [0xc9ad7c, 0xa88a60, 0xdcc698], 62);
  stone(S, C.x - 0.15, C.z + 0.95, 0.05, [0xb89a6c, 0xd4ba8a], 63);
  // an empty snail shell on the sand
  S.piece(new THREE.SphereGeometry(0.024, 5, 4), { at: [C.x + 0.9, gy(C.x) + 0.02, C.z + 0.85], yaw: 0.8, small: true, tint: (_w, n, l) => (Math.abs(Math.sin(l[1] * 90)) > 0.8 ? rgb(0x9a7a50) : mix(rgb(0xd8ccb0), rgb(0xf3ecd8), clamp01(0.5 + n[1] * 0.5))) });
}

// ---- D: the flood's wrack -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function drawWrack(/** @type {Soup} */ S, /** @type {boolean} */ low) {
  const C = NATURE_CORNERS[3], bleach = rgb(0xc4b79c), crack = rgb(0x6b5c45), pith = rgb(0xe3d9c0), grey = rgb(0x998c74);
  // the bleached forked branch the last flood left, lying on the bank with its thick end up the slope and its forks cocked up; every limb grows out of the one before it
  /** @param {V3} from @param {V3} dir @param {number} len @param {number} r0 @param {number} r1 @param {number} salt */
  const limb = (from, dir, len, r0, r1, salt) => {
    const dl = Math.hypot(dir[0], dir[1], dir[2]), d = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
    S.piece(new THREE.CylinderGeometry(r1, r0, len, 6, 4), {
      at: [from[0] + d[0] * len * 0.48, from[1] + d[1] * len * 0.48, from[2] + d[2] * len * 0.48], dir: /** @type {V3} */ (d),
      warp: (v) => { const t = (v[1] + len / 2) / len; const k = 1 + 0.35 * (hash01(Math.round(t * 5), Math.round(Math.atan2(v[2], v[0]) * 1.5), salt) - 0.5); v[0] *= k; v[2] *= k; v[0] += 0.035 * Math.sin(t * 3.4 + salt); },
      tint: (w, n, l) => { const t = (l[1] + len / 2) / len; if (l[1] > len / 2 - 1e-3) return pith; const g = 0.5 + 0.5 * Math.sin(Math.atan2(l[2], l[0]) * 3 + t * 7 + salt); return mul(mix(mix(crack, bleach, 0.5 + 0.5 * g), grey, 0.3 * blot(w[0], w[2], 9)), 0.9 + 0.14 * clamp01(n[1] * 0.5 + 0.5)); },
    });
  };
  const F = /** @type {V3} */ ([C.x - 0.8, 0.075, C.z + 0.32]), md = /** @type {V3} */ ([1, -0.03, -0.4]), ml = Math.hypot(md[0], md[1], md[2]);
  limb(F, md, 1.75, 0.09, 0.045, 72);
  const along = (/** @type {number} */ s, /** @type {number} */ up = 0) => /** @type {V3} */ ([F[0] + (md[0] / ml) * s, F[1] + (md[1] / ml) * s + up, F[2] + (md[2] / ml) * s]);
  limb(along(0.55), [0.45, 0.85, -0.15], 0.75, 0.04, 0.02, 73);
  limb(along(0.95), [0.1, 0.7, 0.75], 0.6, 0.038, 0.018, 74);
  limb(along(0.3), [-0.5, 0.75, 0.3], 0.5, 0.035, 0.016, 75);
  // Nile mussel shells strewn at its foot: D-shaped valves, olive outside with growth rings, pearl rim
  const olive = rgb(0x76683f), pearl = rgb(0xe9e1d0);
  [[-0.55, -0.1, 0.2], [-0.3, 0.7, 2.4], [0.1, 0.62, 4.0], [-0.95, 0.55, 5.2], [0.6, -0.5, 1.1]].forEach(([dx, dz, yaw], i) => {
    const rad = 0.055 + 0.012 * (i % 3);
    S.piece(new THREE.SphereGeometry(rad, 9, 2, 0, TAU, 0, Math.PI / 2), {
      at: [C.x + dx, 0.03 + 0.004 * (i % 2), C.z + dz], scale: [1.35, 0.55, 0.95], yaw, small: i > 1,
      tint: (_w, n, l) => { const e = Math.hypot(l[0], l[2]) / rad; return e > 0.88 ? pearl : mix(olive, rgb(0xa49a74), clamp01(0.45 + 0.4 * Math.sin(e * 22) * 0.5 + n[1] * 0.2)); },
    });
  });
  tuft(S, low, C.x - 1.0, C.z + 0.15, { n: 10, h: 0.45, salt: 81, base: 0x6f8240, tip: 0xb5b66a, seeds: 2, lean: [0.2, 0.2] }); // a living sedge starting at the thick end: green at the foot
}

// ---- E: the lapwing's nest -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function drawNest(/** @type {Soup} */ S) {
  const C = NATURE_CORNERS[4], y0 = gy(C.x), K = 1.4, straw = rgb(0xc7ae6a), strawDark = rgb(0x8f7b44), egg = rgb(0xd2bd88), fleck = rgb(0x4f3c28);
  S.piece(new THREE.TorusGeometry(0.115 * K, 0.026 * K, 4, 10), { at: [C.x, y0 + 0.016, C.z], scale: [1, 0.6, 1], warp: (v) => { const y = v[1]; v[1] = -v[2]; v[2] = y; v[0] *= 1 + 0.12 * (hash01(v[0] * 30, v[2] * 30, 91) - 0.5); }, tint: (w) => mix(strawDark, straw, hash01(w[0] * 60, w[2] * 60, 92)) });
  [[-0.035, -0.02, 0.3], [0.04, -0.03, 1.4], [0.0, 0.045, 2.6], [0.055, 0.035, 3.4]].forEach(([dx, dz, yaw], i) => {
    S.piece(new THREE.SphereGeometry(0.026 * K, 5, 4), {
      at: [C.x + dx * K, y0 + 0.034, C.z + dz * K], scale: [0.75, 0.8, 1.2], yaw, small: i > 1,
      tint: (w, n) => (hash01(w[0] * 90, w[2] * 90, 93 + i) > 0.78 ? fleck : mix(mul(egg, 0.85), egg, clamp01(0.4 + n[1] * 0.6))),
    });
  });
  const hues = [0xb9a27a, 0x8f7a58, 0xd0bd94];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, r = (0.17 + 0.03 * hash01(i, 5, 95)) * K; stone(S, C.x + Math.cos(a) * r, C.z + Math.sin(a) * r, (0.03 + 0.012 * hash01(i, 6, 95)) * K, hues, 96 + i, i % 2 === 1); }
}

/** Every corner's pieces into one soup (the tier's low flag drops the tiny finds and half the grass). */
export function drawNatureCorners(/** @type {boolean} */ low) {
  const S = soup(low);
  /** @type {number[]} */ const each = [];
  [drawPalmLog, drawStump, drawLedge, drawWrack, drawNest].forEach((draw, i) => { const before = S.count(); if (!(low && i > 2)) draw(S, low); each.push(S.count() - before); }); // LOW leaves out the two small corners off the arrival view
  return Object.assign(S, { each });
}

/**
 * The corners as one mesh, one draw call; null on LITE (and the bare rung).
 * @param {{ tier?: Parameters<typeof tierName>[0], reducedMotion?: boolean } | null} [ctx]
 */
export function makeSunreedNature(ctx = null) {
  const tier = tierName(ctx?.tier);
  if (tier === 'lite') return null;
  const S = drawNatureCorners(tier === 'low');
  const geo = S.geometry();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sunreed:nature';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
  return { object: mesh, stats: { triangles: S.count(), draws: 1, corners: NATURE_CORNERS.length, each: S.each }, dispose() { geo.dispose(); mat.dispose(); } };
}

/** Hooks the corners onto a life (as sunreedlight.js's withSunreedLight does): added to the scene with it, gone with it. */
export function withSunreedNature(/** @type {{ update: Function, dispose: () => void }} */ life, /** @type {{ scene: THREE.Scene, tier?: Parameters<typeof tierName>[0], reducedMotion?: boolean }} */ ctx) {
  const nature = makeSunreedNature(ctx);
  if (!nature) return life;
  ctx.scene.add(nature.object);
  const dis = life.dispose;
  life.dispose = () => { ctx.scene.remove(nature.object); nature.dispose(); dis(); };
  return life;
}
