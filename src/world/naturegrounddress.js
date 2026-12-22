// NATURE KIT, GROUND: makeGroundDressing and dressingPlacements. The small solid things a floor is strewn with, as ONE merged mesh (one draw call however many): grass tufts (curved blades,
// dark at the root and pale at the tip, each drawn from both sides), half-sunk stones (a base ring below the ground, a shoulder, an uneven crown, lighter on top) and pebbles. Fjord Harbour's tufts and
// stones (fjordground.js on its branch) made general, and set on rolling ground: every piece stands on `heightAt`, and a stone on a slope sinks by the slope so its downhill side never shows a gap.
// dressingPlacements scatters them from a seed, thicker at the path edges, the wall feet and round the tree feet, never on a path, in water or where `avoid` says no.
// No light, no collider (every piece is under 0.3 m: walked over, not into), no see-through layer; static (ground does not move; reduced motion is the same frame). LOW keeps about half, LITE none.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { ih, clamp01 } from './naturegroundlooks.js';
import { pathGap, tierName } from './naturegroundpaint.js';

/** @typedef {'tuft' | 'stone' | 'pebble'} DressKind */
/** @typedef {{ x: number, z: number, y?: number, yaw?: number, scale?: number, colour?: number, kind: DressKind }} DressPlacement */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** @typedef {{ placements: readonly DressPlacement[], colours?: readonly number[], tuftColours?: readonly number[], seed?: number, tier?: import('./naturegroundmat.js').TierLike, reducedMotion?: boolean, heightAt?: (x: number, z: number) => number }} DressingOptions */
/** @typedef {{ object: THREE.Object3D, update: (t: number, cat?: CatSpot) => void, dispose: () => void, stats: { count: number, triangles: number, draws: number } }} Dressing */

/** Triangles per piece: a tuft is 9 blades of 3 faces drawn from both sides; a stone 7 crown, 7 shoulder and 7 skirt faces; a pebble one sunk crown of 6 faces. */
export const DRESS_TRIANGLES = Object.freeze({ tuft: 54, stone: 21, pebble: 6 });
/** The most of each a single call draws on HIGH (LOW keeps about half of what is given). */
export const DRESS_CAPS = Object.freeze({ tuft: 600, stone: 160, pebble: 400 });
export const TUFT_COLOURS = Object.freeze([0x6f9a4e, 0x88a85a, 0x5d8a52, 0x9aa764, 0x7aa05c, 0xb2a46a]);
export const STONE_COLOURS = Object.freeze([0x8a8780, 0x7d776c, 0x6c6f74, 0x969084, 0x5f6066, 0xa49c8e]);

/** @typedef {{ pos: Float32Array, nor: Float32Array, col: Float32Array, n: number }} Sink */
const _c = new THREE.Color();
/** One triangle with one normal for its three corners (or its own face normal) and a colour per corner. */
function tri(/** @type {Sink} */ s, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc, /** @type {number[] | null} */ normal) {
  let n = normal;
  if (!n) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    n = [nx / l, ny / l, nz / l];
  }
  const o = s.n * 9;
  s.pos.set(a, o); s.pos.set(b, o + 3); s.pos.set(c, o + 6);
  for (let k = 0; k < 3; k++) s.nor.set(n, o + k * 3);
  s.col.set(ca, o); s.col.set(cb, o + 3); s.col.set(cc, o + 6);
  s.n++;
}
const rgb = (/** @type {number} */ hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };
const shade = (/** @type {number[]} */ a, /** @type {number} */ k) => [a[0] * k, a[1] * k, a[2] * k];

/** A tuft: nine blades leaning out from the root, each a two-part curve (a quad and a tip), from both sides. */
function drawTuft(/** @type {Sink} */ s, /** @type {DressPlacement} */ p, /** @type {number} */ y, /** @type {number} */ colour) {
  const tip = rgb(colour), root = shade(tip, 0.48), midc = shade(tip, 0.78), sc = p.scale ?? 1, yaw = p.yaw ?? 0;
  const lightTip = [Math.min(1, tip[0] * 1.08 + 0.03), Math.min(1, tip[1] * 1.08 + 0.03), Math.min(1, tip[2] * 1.02)];
  for (let k = 0; k < 9; k++) {
    const a = yaw + (k / 9) * Math.PI * 2 + (hash01(p.x, p.z + k, 96) - 0.5) * 0.8, ox = Math.cos(a), oz = Math.sin(a);
    const r0 = (0.02 + 0.05 * hash01(p.x + k, p.z, 97)) * sc, h = (0.14 + 0.26 * hash01(p.z, p.x + k, 98)) * sc * (k % 3 === 0 ? 1.25 : 1);
    const lean = (0.1 + 0.2 * hash01(k, p.x, 99)) * sc, w = 0.032 * sc, bx = p.x + ox * r0, bz = p.z + oz * r0;
    const A = [bx - oz * w, y - 0.01, bz + ox * w], B = [bx + oz * w, y - 0.01, bz - ox * w];
    const mx = bx + ox * lean * 0.35, mz = bz + oz * lean * 0.35, my = y + h * 0.58, mw = w * 0.7;
    const C = [mx - oz * mw, my, mz + ox * mw], D = [mx + oz * mw, my, mz - ox * mw], T = [bx + ox * lean, y + h, bz + oz * lean];
    const nor = [ox * 0.3, 0.92, oz * 0.3];
    tri(s, A, B, D, root, root, midc, nor); tri(s, A, D, C, root, midc, midc, nor); tri(s, C, D, T, midc, midc, lightTip, nor);
    tri(s, B, A, C, root, root, midc, nor); tri(s, B, C, D, root, midc, midc, nor); tri(s, D, C, T, midc, midc, lightTip, nor);
  }
}

/** A half-sunk stone (or a pebble, `small`): a skirt ring under the ground, a shoulder ring, an uneven crown, lighter on top and darker at the foot. */
function drawStone(/** @type {Sink} */ s, /** @type {DressPlacement} */ p, /** @type {number} */ y, /** @type {number} */ slope, /** @type {number} */ colour, /** @type {boolean} */ small) {
  const base = rgb(colour), lo = shade(base, 0.62), hi = [Math.min(1, base[0] * 1.2), Math.min(1, base[1] * 1.2), Math.min(1, base[2] * 1.2)];
  const n = small ? 6 : 7, sc = p.scale ?? 1, R = (small ? 0.07 : 0.2) * sc, H = (small ? 0.028 : 0.17) * sc, yaw = p.yaw ?? 0;
  const sink = H * 0.3 + slope * R * 1.15; // half-sunk, and deeper on a slope so the downhill side is bedded too
  const y0 = y - sink;
  /** @param {number} f @param {number} yy @param {number} i */
  const ring = (f, yy, i) => {
    const a = yaw + (i / n) * Math.PI * 2, jr = 0.78 + 0.44 * ih(Math.round(p.x * 100) + i, Math.round(p.z * 100), 100 + Math.round(f * 10));
    return [p.x + Math.cos(a) * R * f * jr * 1.25, yy, p.z + Math.sin(a) * R * f * jr];
  };
  const top = [p.x + (hash01(p.x, p.z, 101) - 0.5) * R * 0.5, y0 + H + sink * 0.5, p.z + (hash01(p.z, p.x, 102) - 0.5) * R * 0.5];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, bi = ring(1, y0 - 0.02, i), bj = ring(1, y0 - 0.02, j);
    if (small) { tri(s, top, bj, bi, hi, lo, lo, null); continue; } // a pebble: one low sunk crown
    const si = ring(0.74, y0 + (H + sink * 0.5) * 0.74, i), sj = ring(0.74, y0 + (H + sink * 0.5) * 0.74, j);
    tri(s, top, sj, si, hi, base, base, null);
    tri(s, si, sj, bj, base, base, lo, null);
    tri(s, si, bj, bi, base, lo, lo, null);
  }
}

/**
 * Tufts, stones and pebbles as one merged mesh. Placements carry `kind`; `y` defaults to heightAt (or 0). Colours: `colours` for stones and pebbles, `tuftColours` for tufts (a placement's own `colour` wins).
 * @param {DressingOptions} o @returns {Dressing}
 */
export function makeGroundDressing(o) {
  const tier = tierName(o.tier), seed = o.seed ?? 1;
  const stones = o.colours?.length ? o.colours : STONE_COLOURS, tufts = o.tuftColours?.length ? o.tuftColours : TUFT_COLOURS;
  /** @type {Record<DressKind, number>} */ const taken = { tuft: 0, stone: 0, pebble: 0 };
  const keep = tier === 'lite' ? [] : o.placements.filter((p) => {
    if (!(p.kind in DRESS_CAPS) || taken[p.kind] >= DRESS_CAPS[p.kind]) return false;
    if (tier === 'low' && hash01(p.x, p.z, seed + 91) >= 0.5) return false;
    taken[p.kind]++;
    return true;
  });
  if (!keep.length) {
    const g = new THREE.Group();
    g.name = 'natureground:dressing';
    return { object: g, update() {}, dispose() { g.removeFromParent(); }, stats: { count: 0, triangles: 0, draws: 0 } };
  }
  const total = keep.reduce((n, p) => n + DRESS_TRIANGLES[p.kind], 0);
  /** @type {Sink} */ const s = { pos: new Float32Array(total * 9), nor: new Float32Array(total * 9), col: new Float32Array(total * 9), n: 0 };
  const hAt = o.heightAt;
  for (const p of keep) {
    const y = p.y ?? (hAt ? hAt(p.x, p.z) : 0);
    const slope = hAt ? Math.min(0.6, Math.hypot(hAt(p.x + 0.25, p.z) - hAt(p.x - 0.25, p.z), hAt(p.x, p.z + 0.25) - hAt(p.x, p.z - 0.25)) / 0.5) : 0;
    const pick = (/** @type {readonly number[]} */ pal, /** @type {number} */ salt) => p.colour ?? pal[Math.floor(hash01(p.x, p.z, seed + salt) * pal.length) % pal.length];
    if (p.kind === 'tuft') drawTuft(s, p, y, pick(tufts, 5));
    else drawStone(s, p, y, slope, pick(stones, 7), p.kind === 'pebble');
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(s.nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(s.col, 3));
  g.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'natureground:dressing';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  let done = false;
  return {
    object: mesh,
    update() {}, // stones and tufts hold still (the plants kit's grass is the one that sways)
    dispose() { if (done) return; done = true; mesh.removeFromParent(); g.dispose(); mat.dispose(); },
    stats: { count: keep.length, triangles: s.n, draws: 1 },
  };
}

/** @typedef {{ box: import('./naturegroundpaint.js').Box, seed?: number, tufts?: number, stones?: number, pebbles?: number, paths?: readonly import('./naturegroundpaint.js').PathGroup[], walls?: (x: number, z: number) => number, water?: (x: number, z: number) => number, trees?: readonly import('./naturegroundpaint.js').Circle[], avoid?: (x: number, z: number, r: number) => boolean, heightAt?: (x: number, z: number) => number, edge?: number }} ScatterOptions */

/**
 * Seeded placements for makeGroundDressing: `tufts`, `stones` and `pebbles` of each, thicker (by `edge`, default 0.8) within two metres of a path's edge, a wall's foot or a tree's foot; never on a path,
 * within half a metre of water, or where `avoid(x, z, r)` is true (the world's colliders, yards and story spots). Pebbles gather round the stones. Same seed, same list.
 * @param {ScatterOptions} o @returns {DressPlacement[]}
 */
export function dressingPlacements(o) {
  const B = o.box, seed = (o.seed ?? 1) | 0, edgeK = o.edge ?? 0.8, paths = o.paths ?? [], trees = o.trees ?? [];
  let draw = 0;
  const rnd = () => ih(draw++, seed, 977);
  /** @type {DressPlacement[]} */ const out = [];
  const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
  const edgeness = (/** @type {number} */ x, /** @type {number} */ z) => {
    const pg = paths.length ? pathGap(paths, x, z) : 99, wg = o.walls ? o.walls(x, z) : 99;
    let tg = 99;
    for (const t of trees) tg = Math.min(tg, Math.hypot(x - t.x, z - t.z) - t.r);
    return Math.max(1 - clamp01((pg - 0.25) / 2), 1 - clamp01(wg / 2.5), 1 - clamp01(tg / 1.6));
  };
  const ok = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => (!paths.length || pathGap(paths, x, z) > r + 0.15) && (!o.water || o.water(x, z) > r + 0.5) && !(o.avoid && o.avoid(x, z, r));
  /** @param {DressKind} kind @param {number} want @param {number} r @param {number} gap @param {number} s0 @param {number} s1 */
  const scatter = (kind, want, r, gap, s0, s1) => {
    const mine = /** @type {DressPlacement[]} */ ([]);
    for (let i = 0; i < want * 30 && mine.length < want; i++) {
      const x = B.minX + rnd() * (B.maxX - B.minX), z = B.minZ + rnd() * (B.maxZ - B.minZ), sc = s0 + rnd() * (s1 - s0), roll = rnd();
      if (roll > (1 - edgeK) + edgeK * edgeness(x, z) || !ok(x, z, r * sc)) continue;
      if (mine.some((p) => Math.abs(p.x - x) < gap && Math.abs(p.z - z) < gap && Math.hypot(p.x - x, p.z - z) < gap)) continue;
      mine.push({ kind, x: r2(x), z: r2(z), yaw: r2(rnd() * 6.28), scale: r2(sc) });
    }
    out.push(...mine);
    return mine;
  };
  scatter('tuft', o.tufts ?? 0, 0.15, 0.6, 0.75, 1.35);
  const st = scatter('stone', o.stones ?? 0, 0.22, 0.7, 0.6, 1.4);
  const want = o.pebbles ?? 0;
  for (let i = 0, n = 0; st.length && i < want * 12 && n < want; i++) {
    const c = st[i % st.length], a = rnd() * 6.283, d = 0.3 + rnd() * 0.7, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
    if (!ok(x, z, 0.08) || out.some((p) => p.kind === 'pebble' && Math.hypot(p.x - x, p.z - z) < 0.18)) continue;
    out.push({ kind: 'pebble', x: r2(x), z: r2(z), yaw: r2(rnd() * 6.28), scale: r2(0.6 + rnd() * 0.8) });
    n++;
  }
  if (o.heightAt) for (const p of out) p.y = Math.round(o.heightAt(p.x, p.z) * 1000) / 1000;
  return out;
}
