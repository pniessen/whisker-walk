// =============================================================================
// SUNREED, BEAUTY PASS "first view": what a child sees in the first ten seconds, from the Landing to the market lane. Three things that read as plain boxes or cones in that view are drawn again:
//   - the BEAN ROWS that fill the arrival view (were nine flat green slabs): real bush-bean rows, lumpy and layered dark to light, on a strip of dark ploughed soil, seen from the jetty and the path;
//   - the REED BANK along the river rail (were 216 four-sided cones): clumps of bending blades that taper to a point, one in five topped with a reed plume, the way Phragmites stands on the Nile's bank;
//   - the six STALL CLOTHS of the market lane (were flat slabs): a striped cloth with a belly where it hangs between its poles, and a pointed edge along the two long sides.
// Nature is true: bush beans in rows on ploughed silt and common reed on the river's edge belong to the Nile valley's cultivated strip. Everything is STATIC and merged into the kit buckets the old pieces were in
// (no new draw call, nothing moves, so reduced motion is the same still frame), and it REBUILDS what was there, so every setting (HIGH, LOW, LITE) draws it, in the same places, with fewer triangles than before
// for the reeds and a few hundred more for the rest. Seeded by hash01 of each piece's own place only: no random number, no clock, no collider, no light. Every piece stays where its old one stood.
// =============================================================================

import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';

/** @typedef {[number, number, number]} V3 */
const _c = new THREE.Color();
/** A hex as linear [r, g, b] (what the kit's vertex colours hold). */
const rgb = (/** @type {number} */ hex) => { _c.setHex(hex); return /** @type {V3} */ ([_c.r, _c.g, _c.b]); };
const mix = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => /** @type {V3} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);

/** Growing lists of triangles with a colour each corner. */
function soup(withMove = false) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const mov = [];
  let m = [0, 0]; // the wind's share of the next corner (sunreedwind.js moves the cloth's vertices by it): [sideways, up and down]
  const v = (/** @type {V3} */ p, /** @type {V3} */ c) => { pos.push(p[0], p[1], p[2]); col.push(c[0], c[1], c[2]); mov.push(m[0], m[1]); };
  const api = {
    /** A cloth triangle seen from both sides, each corner with its own wind share. */
    sway(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ col3, /** @type {number[]} */ ma, /** @type {number[]} */ mb, /** @type {number[]} */ mc) {
      m = ma; v(a, col3); m = mb; v(b, col3); m = mc; v(c, col3); m = ma; v(a, col3); m = mc; v(c, col3); m = mb; v(b, col3); m = [0, 0];
    },
    tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ ca, /** @type {V3} */ cb = ca, /** @type {V3} */ cc = ca) { v(a, ca); v(b, cb); v(c, cc); },
    /** A triangle seen from both sides (a blade, a cloth). */
    two(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ ca, /** @type {V3} */ cb = ca, /** @type {V3} */ cc = ca) { v(a, ca); v(b, cb); v(c, cc); v(a, ca); v(c, cc); v(b, cb); },
    count: () => pos.length / 9,
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      if (withMove) g.setAttribute('aMove', new THREE.BufferAttribute(new Float32Array(mov), 2));
      g.computeVertexNormals();
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      return g;
    },
  };
  return api;
}

// ---- the bean rows --------------------------------------------------------------------------------------------------------------------------------------------------------
const BEAN_DARK = rgb(0x35592a), BEAN_MID = rgb(0x5a8a36), BEAN_TOP = rgb(0x84ae4c), BEAN_PALE = rgb(0xa3b95a), SOIL = rgb(0x6a5236), SOIL_DARK = rgb(0x4f3c28);
/** The bean rows' stations: a row's x range is the old mound's (the field's width less half a metre each end), a station every `step` metres. */
export function beanStations(/** @type {{ minX: number, maxX: number }} */ f, /** @type {number} */ step) {
  const x0 = f.minX + 0.5, x1 = f.maxX - 0.5, n = Math.max(2, Math.round((x1 - x0) / step));
  return Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
}

/** Both bean fields: ploughed soil under each row and the bush row itself, a swept lumpy arch of leaves. Returns the triangle count. */
export function drawBeanRows(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const bush = soup(), soil = soup();
  P.BEAN_FIELDS.forEach((f, fi) => {
    const xs = beanStations(f, fi === 0 ? 0.55 : 1.1);
    for (let z = f.minZ + 0.8; z < f.maxZ - 0.4; z += 1.1) {
      const a = [xs[0] - 0.1, 0.04, z - 0.5], b = [xs[xs.length - 1] + 0.1, 0.04, z + 0.5];
      soil.tri(/** @type {V3} */ ([a[0], a[1], a[2]]), /** @type {V3} */ ([a[0], a[1], b[2]]), /** @type {V3} */ ([b[0], a[1], b[2]]), SOIL_DARK, SOIL_DARK, SOIL);
      soil.tri(/** @type {V3} */ ([a[0], a[1], a[2]]), /** @type {V3} */ ([b[0], a[1], b[2]]), /** @type {V3} */ ([b[0], a[1], a[2]]), SOIL_DARK, SOIL, SOIL);
      /** @type {V3[][]} */ const prof = [];
      xs.forEach((x, i) => {
        const end = i === 0 || i === xs.length - 1 ? 0.6 : 1;
        const h = (0.2 + 0.085 * hash01(x * 7, z, 41)) * end, w = (0.2 + 0.09 * hash01(x * 5, z, 42)) * end, sw = (hash01(x * 3, z, 43) - 0.5) * 0.12;
        prof.push([[x, 0.03, z - w], [x, h * 0.72, z - w * 0.66 + sw], [x, h, z + w * 0.1 + sw], [x, h * 0.66, z + w * 0.7 + sw * 0.5], [x, 0.03, z + w]]);
      });
      const tone = (/** @type {number} */ i, /** @type {number} */ j) => {
        const t = hash01(xs[i] * 11, z, 44 + j);
        return j === 0 || j === 4 ? BEAN_DARK : j === 1 || j === 3 ? mix(BEAN_DARK, BEAN_MID, 0.55 + 0.45 * t) : mix(BEAN_MID, t > 0.7 ? BEAN_PALE : BEAN_TOP, 0.5 + 0.5 * t);
      };
      for (let i = 0; i < xs.length - 1; i++) {
        for (let j = 0; j < 4; j++) {
          const A = prof[i][j], B = prof[i + 1][j], C = prof[i + 1][j + 1], D = prof[i][j + 1];
          bush.tri(A, D, C, tone(i, j), tone(i, j + 1), tone(i + 1, j + 1));
          bush.tri(A, C, B, tone(i, j), tone(i + 1, j + 1), tone(i + 1, j));
        }
      }
      for (const [i, sgn] of [[0, -1], [xs.length - 1, 1]]) { // the closed ends (a fan over the arch)
        const p = prof[i], c = tone(i, 2);
        for (let j = 1; j < 4; j++) { if (sgn > 0) bush.tri(p[0], p[j], p[j + 1], BEAN_DARK, c, c); else bush.tri(p[0], p[j + 1], p[j], BEAN_DARK, c, c); }
      }
    }
  });
  kit.put('flat', M.paint, soil.geometry(), { noCast: true });
  kit.put('solid', M.paint, bush.geometry());
  return bush.count() + soil.count();
}

// ---- the reed bank ---------------------------------------------------------------------------------------------------------------------------------------------------------
const REED_BASE = rgb(0x587a33), REED_TIP = rgb(0x9cb352), REED_DRY = rgb(0xb7ab68), PLUME = rgb(0x8d7a5e), PLUME_PALE = rgb(0xc2b28a);
/** The slots a reed clump may stand at: the old bank's, minus the jetty gaps (same z walk, same x band). */
export function reedClumps() {
  const clear = (/** @type {number} */ z) => P.RAIL.gaps.some(([a, b]) => z > a - 1.6 && z < b + 1.6);
  /** @type {{ x: number, z: number, h: number, yaw: number, lean: number, k: number, plume: boolean }[]} */ const out = [];
  for (let z = P.REED_BANK.minZ + 0.5; z < P.REED_BANK.maxZ; z += 0.7) {
    if (clear(z)) continue;
    for (let k = 0; k < 2; k++) {
      out.push({ x: 21.55 + hash01(z, k, 91) * 0.8, z: z + (hash01(z, k, 92) - 0.5) * 0.6, h: 1.1 + hash01(z, k, 93) * 0.9, yaw: (hash01(z, k, 94) - 0.5) * Math.PI * 0.9, /* leans toward the river, never over the path */ lean: 0.15 + 0.35 * hash01(z, k, 96), k, plume: k === 0 && hash01(z, 9, 97) < 0.4 });
    }
  }
  return out;
}

/** One blade: a ribbon of two bending sections that thins to a point, seen from both sides. */
function blade(/** @type {ReturnType<typeof soup>} */ s, /** @type {V3} */ at, /** @type {number} */ h, /** @type {number} */ yaw, /** @type {number} */ lean, /** @type {number} */ w, /** @type {V3} */ c0, /** @type {V3} */ c1) {
  const dx = Math.cos(yaw), dz = Math.sin(yaw), px = -dz, pz = dx;
  const m = /** @type {V3} */ ([at[0] + dx * lean * h * 0.3, h * 0.55, at[2] + dz * lean * h * 0.3]);
  const t = /** @type {V3} */ ([at[0] + dx * lean * h, h * 0.97, at[2] + dz * lean * h]);
  const cm = mix(c0, c1, 0.5);
  const l0 = /** @type {V3} */ ([at[0] - px * w, at[1], at[2] - pz * w]), r0 = /** @type {V3} */ ([at[0] + px * w, at[1], at[2] + pz * w]);
  const l1 = /** @type {V3} */ ([m[0] - px * w * 0.7, m[1], m[2] - pz * w * 0.7]), r1 = /** @type {V3} */ ([m[0] + px * w * 0.7, m[1], m[2] + pz * w * 0.7]);
  s.two(l0, r0, r1, c0, c0, cm); s.two(l0, r1, l1, c0, cm, cm);
  s.two(l1, r1, t, cm, cm, c1);
  return t;
}
/** A reed plume: a feathery spindle that droops from the stem's top, five-sided, pale at its tips. */
function plume(/** @type {ReturnType<typeof soup>} */ s, /** @type {V3} */ at, /** @type {number} */ yaw, /** @type {number} */ seed) {
  const L = 0.34, dx = Math.cos(yaw), dz = Math.sin(yaw);
  const ring = (/** @type {number} */ t, /** @type {number} */ r) => Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2 + seed, droop = t * t * 0.14;
    return /** @type {V3} */ ([at[0] + dx * t * L * 0.5 + Math.cos(a) * r, at[1] + t * L - droop + Math.sin(a) * r * 0.6, at[2] + dz * t * L * 0.5 + Math.sin(a) * r]);
  });
  const r0 = ring(0, 0.012), r1 = ring(0.45, 0.06), tip = /** @type {V3} */ ([at[0] + dx * L * 0.5 * 1.05, at[1] + L - 0.2, at[2] + dz * L * 0.5 * 1.05]);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    s.tri(r0[i], r1[i], r1[j], PLUME, PLUME, PLUME); s.tri(r0[i], r1[j], r0[j], PLUME, PLUME, PLUME);
    s.tri(r1[i], tip, r1[j], PLUME, PLUME_PALE, PLUME);
  }
}

/** The whole bank, in the kit's solid bucket (a reed casts a thin shadow, as the cones did). Returns the triangle count. */
export function drawReedBank(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const s = soup();
  for (const r of reedClumps()) {
    const dry = hash01(r.x, r.z, 98) < 0.25;
    const t = blade(s, [r.x, 0, r.z], r.h, r.yaw, r.lean, 0.085, REED_BASE, dry ? REED_DRY : REED_TIP);
    if (r.plume) plume(s, [t[0], t[1] - 0.02, t[2]], r.yaw, r.z);
  }
  kit.put('solid', M.paint, s.geometry());
  return s.count();
}

// ---- the stall cloths ------------------------------------------------------------------------------------------------------------------------------------------------------
const CREAM = rgb(0xe9ddbd);
/** A stall's cloth over its four poles (1.5 m square, 2 m up, the old slab's tilt): four stripes in the stall's colour and cream, a belly between the poles, a pointed edge along both long sides. Returns its triangles. */
export function drawStallCloth(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number }} */ st, /** @type {number} */ face, /** @type {number} */ hex) {
  const s = soup(true), col = rgb(hex), roll = -face * 0.12, cr = Math.cos(roll), sr = Math.sin(roll);
  const W = 1.5, NS = 4, NX = 2;
  const at = (/** @type {number} */ u, /** @type {number} */ v) => { // u across (x), v along (z); a belly in the middle
    const lx = (u - 0.5) * W, ly = 0.03 - 0.075 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2) + 0.012 * Math.sin(v * 9 + st.z);
    return /** @type {V3} */ ([st.x + lx * cr - ly * sr, 2.02 + lx * sr + ly * cr, st.z + (v - 0.5) * W]);
  };
  for (let i = 0; i < NS; i++) {
    const c = i % 2 ? CREAM : col;
    for (let k = 0; k < NX; k++) {
      const a = at(k / NX, i / NS), b = at((k + 1) / NX, i / NS), d = at(k / NX, (i + 1) / NS), e = at((k + 1) / NX, (i + 1) / NS);
      const q = (/** @type {number} */ u, /** @type {number} */ v) => { const w = Math.sin(u * Math.PI) * Math.sin(v * Math.PI); return [0.1 * w, w]; }; // the wind lifts the middle of the cloth; its poles and its top edges stay still
      s.sway(a, d, e, c, q(k / NX, i / NS), q(k / NX, (i + 1) / NS), q((k + 1) / NX, (i + 1) / NS)); s.sway(a, e, b, c, q(k / NX, i / NS), q((k + 1) / NX, (i + 1) / NS), q((k + 1) / NX, i / NS));
    }
    for (const u of [0, 1]) { // the pointed edge hanging from each long side
      const a = at(u, i / NS), b = at(u, (i + 1) / NS), mid = at(u, (i + 0.5) / NS);
      s.sway(a, b, /** @type {V3} */ ([mid[0], mid[1] - 0.17, mid[2]]), c, [0, 0], [0, 0], [1, 0]); // the top edge is still; the point swings
    }
  }
  kit.put('solid', M.paint, s.geometry()); // carries its wind share (aMove): sunreedwind.js moves it where there is a breeze (LITE leaves it still)
  return s.count();
}

/** Gives every piece put in the kit's solid bucket a wind share (none, for most), so one merged mesh can carry the swaying cloths without a mesh of their own (the draw-call budget). Returns the kit. */
export function swayReady(/** @type {K.Kit} */ kit) {
  const put = kit.put;
  kit.put = (key, mat, geo, o) => {
    if (key === 'solid' && !geo.attributes.aMove) geo.setAttribute('aMove', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    put(key, mat, geo, o);
  };
  return kit;
}
