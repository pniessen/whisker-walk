// =============================================================================
// DUNE OASIS beauty pass: rock and bark. The far buttes, the boulders, the ruined gate and the palm trunks, drawn as weathered stone and rough bark instead of smooth tubes and boxes.
// Sandstone is a stack of layers (hard layers stand out, soft ones are cut back by the wind), so a butte or a boulder is a solid of revolution whose profile steps in and out, whose
// faces run in ribs and gullies from the foot to the cap, and whose colour changes layer by layer. The gate is built of coursed blocks (chipped corners, a sand-blasted dark foot,
// iron-stained and bleached stones) in the places where the old boxes stood. Nothing here adds a collider, a light or a mesh: every piece goes into the kit's merged 'solid' and 'soft'
// buckets (dunesparts.js calls these). Seeded by hash01 of each piece's own place; no random number, no clock.
// Nature: Sahara-type erosional sandstone (mesas with a hard caprock over banded red and ochre beds, a scree skirt, wind-cut boulders, desert-varnish stain) and date palms (ring scars
// where the old fronds fell, a flared foot).
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';

/** @typedef {import('./hollowkit.js').Kit} Kit */
/** @typedef {import('./hollowkit.js').Mats} Mats */
const TAU = Math.PI * 2;
const ground = (/** @type {number} */ x, /** @type {number} */ z) => P.duneY(x, z);
const _c = new THREE.Color();
const STONE = Object.freeze({ stone: 0xbd9a68, dark: 0x9c7a50, light: 0xcdae7d, stain: 0x84643f, bleach: 0xdcc08e, core: 0x6f5436 });

/** Turns a flat triangle list and its colours into a painted non-indexed geometry (flat normals, empty uv: it merges with every kit piece). */
/** @param {number[]} pos @param {number[]} col */
function finish(pos, col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}

/** @typedef {[number, number, number, number]} Ring a ring of a layered solid: height 0..1, radius (x the base radius), the colour of the band above it, how much its face ribs */

/**
 * A layered solid of revolution (a butte, a boulder): `rings` bottom to top; ribs and gullies run unbroken from ring to ring; each band has its own colour, a gully is darker, a
 * ledge's top is lit and its underside shaded; the last ring is closed by a flat cap. Returns { geo, tris }.
 * @param {number} x @param {number} y0 @param {number} z @param {number} R @param {number} H @param {Ring[]} rings @param {number} n @param {number} salt
 * @param {{ rib?: number, yaw?: number, ax?: number, az?: number, tilt?: number }} [o]
 */
export function strata(x, y0, z, R, H, rings, n, salt, o = {}) {
  const rib = o.rib ?? 0.2; const yaw = o.yaw ?? 0; const ax = o.ax ?? 1; const az = o.az ?? 1; const tilt = o.tilt ?? 0;
  const seg = Array.from({ length: n }, (_, j) => hash01(salt, j, 3));
  const cy = Math.cos(yaw); const sy = Math.sin(yaw);
  /** @param {number} k @param {number} j */
  const at = (k, j) => {
    const [ry, rr, , rb] = rings[k];
    const f = rr * (1 + rib * rb * ((seg[j % n] - 0.5) * 2 + (hash01(salt + k, j % n, 9) - 0.5) * 0.7));
    const a = ((j % n) / n) * TAU + k * 0.05;
    const lx = Math.cos(a) * R * f * ax; const lz = Math.sin(a) * R * f * az;
    return [x + lx * cy - lz * sy + tilt * ry * H, y0 + ry * H, z + lx * sy + lz * cy];
  };
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  /** @param {number[]} p @param {number} hex @param {number} shade */
  const push = (p, hex, shade) => { _c.setHex(hex); _c.multiplyScalar(shade); pos.push(...p); col.push(_c.r, _c.g, _c.b); };
  for (let k = 0; k < rings.length - 1; k++) {
    const hex = rings[k][2];
    const flat = Math.abs(rings[k + 1][0] - rings[k][0]) < 1e-6;
    const under = flat && rings[k + 1][1] > rings[k][1]; // an overhang's underside: in shade
    const top = flat && !under; // a ledge's top: in the light
    for (let j = 0; j < n; j++) {
      const gully = 0.82 + 0.3 * (seg[j] + seg[(j + 1) % n]) * 0.5 + (hash01(salt, j, 20 + k) - 0.5) * 0.08;
      const base = (under ? 0.66 : top ? 1.1 : 1) * gully;
      const lo = base * (flat ? 1 : 0.93); const hi = base * (flat ? 1 : 1.04);
      const A = at(k, j); const A1 = at(k, j + 1); const B = at(k + 1, j); const B1 = at(k + 1, j + 1);
      push(A, hex, lo); push(B, hex, hi); push(A1, hex, lo);
      push(A1, hex, lo); push(B, hex, hi); push(B1, hex, hi);
    }
  }
  const last = rings.length - 1; const ty = y0 + rings[last][0] * H;
  const cap = rings[last][2];
  for (let j = 0; j < n; j++) {
    const c = [x + tilt * rings[last][0] * H, ty, z];
    push(c, cap, 1.08); push(at(last, j + 1), cap, 1.08); push(at(last, j), cap, 1.08);
  }
  return { geo: finish(pos, col), tris: pos.length / 9 };
}

// ---- the far buttes ----------------------------------------------------------------------------------------------------------
/** A mesa: scree skirt, red beds, an ochre soft layer cut back under a hard one, a pale caprock that overhangs. */
const BUTTE = /** @type {Ring[]} */ ([
  [0, 1.8, 0xd2a679, 0.2], [0.06, 1.45, 0xd6ad7c, 0.3], [0.14, 1.08, 0xb97b52, 0.5], [0.28, 0.98, 0xa86a45, 0.6], [0.38, 0.92, 0xc0825a, 0.6],
  [0.38, 0.8, 0xc98e5e, 0.5], [0.52, 0.76, 0xb9814f, 0.6], [0.52, 0.86, 0xd7a672, 0.5], [0.7, 0.82, 0xcf9a68, 0.6],
  [0.7, 0.74, 0xdab07a, 0.4], [0.8, 0.72, 0xdab07a, 0.4], [0.8, 0.94, 0xe3bd88, 0.4], [0.93, 0.92, 0xe3bd88, 0.3], [1, 0.86, 0xe8c694, 0.2],
]);
/** @param {import('./hollowkit.js').Kit} kit @param {import('./hollowkit.js').Mats} M */
export function drawButtes(kit, M) {
  P.BUTTES.forEach((b, i) => {
    const y0 = ground(b.x, b.z) - 2;
    const { geo } = strata(b.x, y0, b.z, b.r, b.h, BUTTE, 8, 400 + i, { rib: 0.3, yaw: i * 0.7, ax: 1 + 0.12 * Math.sin(i * 2), az: 1 - 0.12 * Math.sin(i * 2) });
    kit.put('soft', M.paint, geo, { noCast: true });
  });
}

// ---- the boulders --------------------------------------------------------------------------------------------------------------
/** A wind-cut sandstone boulder: a dark sand-blasted foot, a cut-back soft bed, a hard layer over it, a rounded shoulder; `t` picks the palette of its stone. */
/** @param {number} t */
const boulderRings = (t) => {
  const p = [[0xa9784e, 0xb8845a, 0xc79a68], [0xa06f4a, 0xb07a52, 0xc08e5e], [0xb88a5c, 0xc8996a, 0xd3ad7c]][t % 3];
  return /** @type {Ring[]} */ ([
    [0, 1.1, 0xd6b27c, 0.15], [0.06, 1.0, p[0], 0.35], [0.34, 0.96, p[1], 0.5], [0.34, 0.84, p[2], 0.5], [0.58, 0.82, p[1], 0.5], [0.58, 0.93, p[2], 0.5],
    [0.8, 0.86, 0xd8b585, 0.45], [0.9, 0.74, 0xdcb98a, 0.4], [0.97, 0.52, 0xdfc08f, 0.3], [1, 0.3, 0xe3c595, 0.2],
  ]);
};
/** @param {import('./hollowkit.js').Kit} kit @param {import('./hollowkit.js').Mats} M */
export function drawBoulders(kit, M) {
  P.ROCKS.forEach((r, i) => {
    const y0 = ground(r.x, r.z) - 0.04;
    const { geo } = strata(r.x, y0, r.z, r.s * 0.7, r.s * 0.95, boulderRings(i), 7, 500 + i, { rib: 0.3, yaw: r.yaw, ax: 1.12, az: 0.9, tilt: 0.05 * (i % 3 - 1) });
    kit.put('solid', M.paint, geo);
    for (let k = 0; k < 2; k++) { // a chipped-off piece or two at the foot
      const a = r.yaw + 2 + k * 2.4 + hash01(r.x, r.z, k) * 0.8; const d = r.s * (0.74 + 0.08 * k); const px = r.x + Math.cos(a) * d; const pz = r.z + Math.sin(a) * d;
      kit.put('solid', M.paint, tinted(chip(r.s * 0.15, r.s * 0.1, r.s * 0.13, i * 5 + k, px, ground(px, pz) + r.s * 0.05, pz, a), 0xb8845a, k + i, ground(px, pz)));
    }
  });
}

// ---- blocks --------------------------------------------------------------------------------------------------------------------
/** A stone block with its own wear: every corner moved a little (a corner shared by three faces moves once), one top corner chipped off. Centred on (x, y, z), turned by `yaw`. */
/** @param {number} w @param {number} h @param {number} d @param {number} seed @param {number} x @param {number} y @param {number} z @param {number} yaw @param {number} [chipK] @param {number} [roll] */
export function chip(w, h, d, seed, x, y, z, yaw, chipK = 1, roll = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position;
  const bad = [2, 3, 6, 7][Math.floor(hash01(seed, 1, 5) * 4)]; // a corner on the top (sy > 0)
  for (let i = 0; i < p.count; i++) {
    const sx = p.getX(i) > 0 ? 1 : -1; const sy2 = p.getY(i) > 0 ? 1 : -1; const sz = p.getZ(i) > 0 ? 1 : -1;
    const c = (sx > 0 ? 1 : 0) + (sy2 > 0 ? 2 : 0) + (sz > 0 ? 4 : 0);
    let px = p.getX(i) + (hash01(seed, c, 11) - 0.5) * 0.09 * w; let py = p.getY(i) + (hash01(seed, c, 12) - 0.5) * 0.08 * h; let pz = p.getZ(i) + (hash01(seed, c, 13) - 0.5) * 0.09 * d;
    if (c === bad && sy2 > 0) { px -= sx * 0.24 * w * chipK; pz -= sz * 0.24 * d * chipK; py -= 0.3 * h * chipK; }
    p.setXYZ(i, px, py, pz);
  }
  if (roll) g.rotateZ(roll);
  g.rotateY(yaw);
  g.translate(x, y, z);
  return g;
}
/** Paints a piece one tone with its own wear: darker toward the sand (sand-blasted, salt-stained foot), lighter on top faces, a vertex at a time. `yb` is the sand's height under it. */
/** @param {THREE.BufferGeometry} geo @param {number} hex @param {number} jit @param {number} yb */
export function tinted(geo, hex, jit, yb) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count; const nm = g.attributes.normal; const col = new Float32Array(n * 3);
  const j = (hash01(jit, 3, 77) - 0.5) * 2; // its own small difference of tone, -1..1 (the caller's number is only a salt)
  _c.setHex(hex); _c.offsetHSL(j * 0.008, 0, j * 0.035);
  const r = _c.r; const gg = _c.g; const bb = _c.b;
  for (let i = 0; i < n; i++) {
    const h = g.attributes.position.getY(i) - yb;
    const foot = 0.76 + 0.24 * Math.min(1, Math.max(0, h / 1.1)); // the lowest stone is darker
    const lit = nm.getY(i) > 0.6 ? 1.1 : 1;
    col[i * 3] = r * foot * lit; col[i * 3 + 1] = gg * foot * lit; col[i * 3 + 2] = bb * foot * lit;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// ---- the ruined gate ---------------------------------------------------------------------------------------------------------
/** The gate's stones: a few are iron-stained dark, a few bleached pale, the rest sandstone with its own tone. */
/** @param {number} seed */
function stoneTone(seed) {
  const u = hash01(seed, 4, 8);
  return u < 0.14 ? STONE.stain : u > 0.86 ? STONE.bleach : u < 0.5 ? STONE.stone : STONE.light;
}
/** @param {import('./hollowkit.js').Kit} kit @param {import('./hollowkit.js').Mats} M */
export function drawGate(kit, M) {
  const G = P.GATE; const Pf = P.GATE_PLATFORM; const St = P.GATE_STEPS;
  const [cx, cz] = P.gateToWorld(0, 0); const y0 = ground(cx, cz);
  let seq = 0;
  /** A block in the gate's frame: centre (lx, ly above the sand, lz), size, extra yaw and roll; `hex` overrides its tone. */
  const blk = (/** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex = 0, /** @type {number} */ yaw = 0, /** @type {number} */ roll = 0, /** @type {number} */ k = 1) => {
    const s = ++seq; const [wx, wz] = P.gateToWorld(lx, lz);
    kit.put('solid', M.paint, tinted(chip(w, h, d, 700 + s, wx, y0 + ly, wz, G.yaw + yaw, k, roll), hex || stoneTone(s), s, y0));
  };
  // the foundation: a dark core, then two courses of uneven blocks all round (a few missing, the lowest cut back by wind-blown sand)
  const W = Pf.w + 0.5; const D = Pf.d + 0.5;
  blk(0, 0.4, 0, W - 0.55, 1.1, D - 0.55, STONE.dark, 0, 0, 0);
  for (let c = 0; c < 2; c++) {
    const ch = 0.575; const cy = -0.15 + ch * (c + 0.5); const inset = c === 0 ? 0.05 : 0;
    /** @param {number} len @param {number} face @param {boolean} alongX */
    const run = (len, face, alongX) => {
      const nb = Math.max(2, Math.round(len / 1.15));
      const w = Array.from({ length: nb }, (_, i) => 0.7 + hash01(c * 9 + face, i, 31)); const tot = w.reduce((a, b) => a + b, 0);
      let at = -len / 2;
      w.forEach((wi, i) => {
        const L = (wi / tot) * len; const mid = at + L / 2; at += L;
        if (hash01(c * 9 + face, i, 33) < 0.07) return; // a block gone: the dark core shows
        const off = (alongX ? D : W) / 2 - 0.25 - inset;
        const sgn = face % 2 ? -1 : 1;
        const hh = ch - 0.02 - hash01(c, i + face, 35) * 0.05;
        if (alongX) blk(mid, cy, sgn * off, L - 0.03, hh, 0.5, 0, 0, 0, 0.3);
        else blk(sgn * off, cy, mid, 0.5, hh, L - 0.03, 0, 0, 0, 0.3);
      });
    };
    run(W, 0, true); run(W, 1, true); run(D - 1, 2, false); run(D - 1, 3, false);
  }
  // the paved top: slabs with dark seams between them, one cracked and lifted
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const lift = i === 1 && j === 0 ? 0.04 : 0;
    blk(-Pf.w / 3 + i * (Pf.w / 3), Pf.h - 0.03 + lift + hash01(i, j, 41) * 0.02, -Pf.d / 4 + j * (Pf.d / 2), Pf.w / 3 - 0.05, 0.1, Pf.d / 2 - 0.06, 0, i === 1 && j === 0 ? 0.04 : 0, 0, 0.15);
  }
  // the worn stair: three treads, each of two stones, the third cracked and half gone; a fallen corner
  for (let i = 0; i < 3; i++) {
    const h = Pf.h - St.rise * (i + 1); const lz = Pf.d / 2 + 0.25 + St.tread * (i + 0.5);
    const w = i === 2 ? St.w * 0.62 : St.w; const cxp = i === 2 ? -0.6 : 0;
    blk(cxp - w / 4, h / 2, lz, w / 2 - 0.02, h, St.tread, 0, 0, 0, 0.7);
    blk(cxp + w / 4, h / 2, lz, w / 2 - 0.02, h, St.tread, 0, i === 2 ? 0.05 : 0, i === 2 ? 0.07 : 0, 0.5);
  }
  blk(1.3, 0.2, Pf.d / 2 + 0.25 + St.tread * 2.5, 0.8, 0.4, 0.6, STONE.dark, 0.6, 0.2, 1);
  // the tall pillar: a plinth, seven courses of drum-sized stones (the carved ones a little wider), a capital of two stones, the lintel stub snapped in two
  const pillar = (/** @type {number} */ lx, /** @type {number} */ courses, /** @type {number} */ ch, /** @type {number} */ k) => {
    blk(lx, Pf.h + 0.2, -0.9, 1.6, 0.4, 1.6, STONE.dark, 0.02 * k, 0, 0.6);
    for (let c = 0; c < courses; c++) {
      const wide = c % 3 === 1 ? 0.08 : 0; const wob = (hash01(k, c, 51) - 0.5) * 0.06;
      blk(lx + wob, Pf.h + 0.4 + ch * (c + 0.5), -0.9 - wob, 1.1 + wide, ch - 0.015, 1.1 + wide, c % 3 === 1 ? STONE.dark : 0, (hash01(k, c, 52) - 0.5) * 0.05, 0, c === courses - 1 ? 1 : 0.3);
    }
  };
  pillar(-2.3, 7, 0.54, 1);
  blk(-2.3, Pf.h + 4.2 + 0.15, -0.9, 1.5, 0.3, 1.5, 0, 0.05, 0, 0.5);
  blk(-2.3, Pf.h + 4.2 + 0.45, -0.9, 1.7, 0.3, 1.7, STONE.light, -0.03, 0, 0.7);
  blk(-1.55, Pf.h + 4.85, -0.9, 1.4, 0.55, 1.0, 0, 0, 0, 0.5);
  blk(-0.4, Pf.h + 4.82, -0.9, 1.0, 0.5, 0.95, 0, 0.1, -0.05, 1.2);
  // the broken pillar: three courses, then the jagged break
  pillar(2.3, 3, 0.57, 2);
  blk(2.3, Pf.h + 2.5, -0.9, 1.1, 0.5, 1.1, 0, 0.3, 0.28, 1.4);
  // fallen stones: rubble on the platform, the lintel's other half, two on the sand (the two on the sand keep the old footprints)
  blk(3.3, Pf.h + 0.4, 0.5, 0.9, 0.55, 0.7, 0, 0.7, 0, 1);
  blk(1.0, Pf.h + 0.25, 0.7, 1.4, 0.4, 0.8, STONE.light, -0.4, 0, 1);
  blk(-5.2, 0.35, 3.6, 1.7, 0.7, 0.9, 0, 0.9, 0.1, 1);
  blk(-4.4, 0.13, 4.6, 0.7, 0.26, 0.6, STONE.dark, 0.2, 0, 1);
  for (let i = 0; i < 6; i++) { // chips and cobbles scattered at the foot of the platform, behind and beside it (never on the stair side)
    const lx = (hash01(i, 6, 61) < 0.5 ? -1 : 1) * (Pf.w / 2 + 0.5 + hash01(i, 1, 62) * 0.7); const lz = -Pf.d / 2 - 0.1 + hash01(i, 2, 63) * 3.4;
    blk(lx, 0.09, lz, 0.22 + hash01(i, 3, 64) * 0.2, 0.16 + hash01(i, 4, 65) * 0.1, 0.2 + hash01(i, 5, 66) * 0.18, 0, hash01(i, 7, 67) * 3, 0, 1);
  }
}

// ---- palm bark ------------------------------------------------------------------------------------------------------------------
/** The scars where the old fronds fell (a dark collar round the trunk at every second joint) and the flared foot, for a palm whose trunk follows `spine`. */
/** @param {import('./hollowkit.js').Kit} kit @param {import('./hollowkit.js').Mats} M @param {{ x: number, z: number }} p @param {number[][]} spine */
export function palmBark(kit, M, p, spine) {
  const up = new THREE.Vector3(0, 1, 0);
  const segs = spine.length - 1;
  const put = (/** @type {THREE.BufferGeometry} */ g, /** @type {number[]} */ at, /** @type {THREE.Vector3} */ dir, /** @type {number} */ hex, /** @type {number} */ jit) => {
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
    g.translate(at[0], at[1], at[2]);
    kit.put('solid', M.paint, tinted(g, hex, jit, at[1] - 3));
  };
  const foot = new THREE.CylinderGeometry(0.2, 0.36, 0.42, 6, 1); foot.translate(0, 0.14, 0);
  put(foot, spine[0], up.clone(), 0x6a4f35, hash01(p.x, p.z, 70));
  for (let i = 2; i < segs; i += 2) {
    const dir = new THREE.Vector3(spine[i + 1][0] - spine[i - 1][0], spine[i + 1][1] - spine[i - 1][1], spine[i + 1][2] - spine[i - 1][2]).normalize();
    const r = 0.2 - 0.05 * (i / segs);
    put(new THREE.CylinderGeometry(r * 1.13, r * 1.2, 0.1, 6, 1, true), spine[i], dir, i % 4 ? 0x5a4129 : 0x66492f, hash01(p.x, p.z, 71 + i));
  }
}
