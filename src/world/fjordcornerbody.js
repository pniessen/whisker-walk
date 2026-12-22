// FJORD HARBOUR: NATURE CORNERS, the three big things (fjordcorners.js puts them in the world): a half-sunk fallen spruce with moss painted along its top and damp side, a whaleback boulder (grey gneiss, moss crown,
// orange and pale lichen), and a broken birch stump with a rotted hollow. Each is painted per vertex, round where it is round, and stands in the ground (no gap under it). Each stays under 0.3 m high, as a prop
// the cat walks over (the solid-props rule: no new collider here). No random number, no clock.
import { hx, vnoise, smooth, mix, bracket, cone, berry, pebble, shell, BARK, MOSS, STONE, LICHEN, XANTH } from './fjordcornergeo.js';
import * as THREE from 'three';

/** @typedef {import('./fjordcornergeo.js').Acc} Acc */
const TOP = 0.285; // the highest any painted body rises
const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const PALE_WOOD = 0xd2bb92, REDBELT = Object.freeze({ core: 0x4a3a30, band: 0x9a3f22, rim: 0xe0c890, under: 0xd8c8a0 }), TINDER = Object.freeze({ core: 0x6f6a60, band: 0x9b9488, rim: 0xc9c0ac, under: 0xb8a88a });

/** The fallen spruce: lies along (sin yaw, cos yaw) from a thick broken end (u 0) to a thin end (u 1), sunk in the moss; its east side (toward +s) is the path side, bare silver wood with shelf fungi, its top and west side mossy.
 *  `res` 1 is full, 0.5 half the rings. Returns where the shelf fungi, the cone spots and the ends are, for the plan's tests. */
export function logBody(/** @type {Acc} */ A, /** @type {{ x: number, z: number, yaw: number, len: number, r0: number, r1: number }} */ o, /** @type {number} */ res) {
  const N = Math.max(5, Math.round(14 * res)), M = 11, d = [Math.sin(o.yaw), 0, Math.cos(o.yaw)], s = [Math.cos(o.yaw), 0, -Math.sin(o.yaw)], keep = (/** @type {number} */ i) => res >= 1 || i % 2 === 0;
  const phi = (/** @type {number} */ j) => -0.15 + (j / M) * (Math.PI + 0.3);
  const radius = (/** @type {number} */ u) => o.r0 + (o.r1 - o.r0) * u;
  const mossAt = (/** @type {number} */ u, /** @type {number} */ p) => smooth(0.3, 0.52, 0.55 * vnoise(u * 5, p * 1.6, 11) + 0.38 * Math.max(0, Math.sin(p)) + 0.3 * (0.5 - 0.5 * Math.cos(p)) - 0.17 - (u < 0.07 ? 0.3 : 0));
  const centre = (/** @type {number} */ u) => [o.x + d[0] * (u - 0.5) * o.len, 0.02 + 0.03 * u, o.z + d[2] * (u - 0.5) * o.len];
  const surf = (/** @type {number} */ u, /** @type {number} */ p, /** @type {number} */ lift) => {
    const c = centre(u), r = radius(u) * (1 + 0.08 * (vnoise(u * 7, p * 1.4, 3) - 0.5)) + lift * mossAt(u, p);
    return [c[0] + s[0] * Math.cos(p) * r, Math.min(0.292, Math.max(0.004, c[1] + Math.sin(p) * r)), c[2] + s[2] * Math.cos(p) * r];
  };
  const paint = (/** @type {number} */ u, /** @type {number} */ p) => {
    const w = mossAt(u, p), east = 0.5 + 0.5 * Math.cos(p), top = Math.max(0, Math.sin(p));
    let bark = mix(BARK[0], BARK[2], vnoise(u * 16, p * 4, 5));
    bark = mix(bark, 0x352b21, 0.75 * smooth(0.5, 0.7, vnoise(u * 3, p * 11, 7))); // furrows run along the log
    bark = mix(bark, 0x8b8275, 0.4 * east * (1 - top)); // the sunny side is silvered
    const moss = mix(mix(MOSS[0], MOSS[3], vnoise(u * 9, p * 2.5, 13)), 0x6f8f48, 0.3 * smooth(0.3, 0.5, w) * (1 - smooth(0.5, 0.9, w)));
    const c = mix(mix(bark, moss, w), LICHEN, (1 - w) * smooth(0.78, 0.86, vnoise(u * 10, p * 3, 17))), foot = Math.max(smooth(0.1, -0.12, p), smooth(Math.PI - 0.1, Math.PI + 0.13, p));
    return mix(c, 0x566a44, 0.7 * foot); // the foot takes the turf's colour: no seam where it sinks in
  };
  const V = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M + 1 }, (_, j) => surf(i / N, phi(j), 0.022)));
  const C = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M + 1 }, (_, j) => col(paint(i / N, phi(j)))));
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const p = phi(j + 0.5), out = [s[0] * Math.cos(p), Math.sin(p), s[2] * Math.cos(p)];
    A.grad(V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j], C[i][j], C[i][j + 1], C[i + 1][j + 1], C[i + 1][j], out);
  }
  // the broken thick end (a pale, jagged face with growth rings) and the thin end rounded off
  const c0 = centre(0), c1 = centre(1);
  for (let j = 0; j < M; j++) {
    const a = V[0][j].map((v, k) => v + (j % 2 ? 0 : -d[k] * 0.07 * hx(j, 41))), b = V[0][j + 1].map((v, k) => v + (j % 2 ? -d[k] * 0.07 * hx(j, 42) : 0));
    A.tri([c0[0] - d[0] * 0.02, c0[1] + 0.02, c0[2] - d[2] * 0.02], b, a, j % 2 ? PALE_WOOD : mix(PALE_WOOD, 0x9a7a4c, 0.45), [-d[0], 0.2, -d[2]]);
    A.tri([c1[0] + d[0] * 0.01, c1[1] + 0.01, c1[2] + d[2] * 0.01], V[N][j], V[N][j + 1], j % 2 ? PALE_WOOD : mix(PALE_WOOD, 0x9a7a4c, 0.45), d);
  }
  // branch stubs: short broken limbs standing out of the top and the damp side (small and slim, so each is a twig, not a block)
  [[0.22, 1.5], [0.45, 2.0], [0.62, 1.25], [0.82, 1.75]].forEach(([u, p], k) => {
    if (!keep(k)) return;
    const b = surf(u, p, 0), n = [s[0] * Math.cos(p), Math.sin(p), s[2] * Math.cos(p)], len = 0.1 + 0.07 * hx(k, 43), r = 0.034 - 0.004 * k;
    const ring = (/** @type {number} */ f, /** @type {number} */ push) => Array.from({ length: 4 }, (_, q) => { const t = (q / 4) * 6.283 + 0.4; return [b[0] + n[0] * push + (d[0] * Math.cos(t)) * r * f, b[1] + n[1] * push + Math.sin(t) * r * f, b[2] + n[2] * push + (d[2] * Math.cos(t)) * r * f]; });
    const base = ring(1, -0.02), tip = ring(0.6, len);
    for (let q = 0; q < 4; q++) { const q2 = (q + 1) % 4; A.quad(base[q], base[q2], tip[q2], tip[q], mix(BARK[1], 0x8b8275, 0.3 * (k % 2)), n); A.tri(tip[0], tip[q], tip[q2], PALE_WOOD, n); }
  });
  // the shelf fungi on the path side: red-belt conks, staggered in two tiers, on bare wood (never under moss)
  [[0.2, 0.35, 0.12], [0.31, 0.85, 0.085], [0.5, 0.2, 0.15], [0.62, 0.6, 0.1], [0.78, 0.4, 0.11]].forEach(([u, p, R], k) => {
    if (!keep(k)) return;
    const b = surf(u, p, 0), n = [s[0] * Math.cos(p), Math.sin(p), s[2] * Math.cos(p)];
    bracket(A, [b[0] - n[0] * 0.015, b[1] - n[1] * 0.015, b[2] - n[2] * 0.015], n, d, R, 0.035 + 0.01 * k, REDBELT);
  });
  const e0 = centre(0), e1 = centre(1);
  return { ends: [[e0[0], e0[2]], [e1[0], e1[2]]] };
}

/** The whaleback boulder: a half-sunk dome of grey gneiss (bands run along its length), moss crowning the top and the damp north side, orange Xanthoria and pale crust on the sun-warmed shoulders. */
export function rockBody(/** @type {Acc} */ A, /** @type {{ x: number, z: number, yaw: number, a: number, c: number }} */ o, /** @type {number} */ res) {
  const K = Math.max(4, Math.round(7 * res)), L = Math.max(10, Math.round(20 * res)), thMax = 1.32, cy = -0.1, b = TOP + 0.1, sy = Math.sin(o.yaw), cyw = Math.cos(o.yaw);
  const at = (/** @type {number} */ k, /** @type {number} */ l) => {
    const th = (k / K) * thMax, ph = (l % L) / L * Math.PI * 2, q = 1 + 0.11 * (vnoise(l * 0.9 + k * 0.37, k * 1.1, 21) - 0.5) * 2 * (k > 0 ? 1 : 0), qy = 1 + 0.05 * (vnoise(l * 0.6, k * 0.8, 22) - 0.5);
    const lx = o.a * Math.sin(th) * Math.cos(ph) * q, lz = o.c * Math.sin(th) * Math.sin(ph) * q, y = Math.min(TOP, Math.max(0.004, cy + b * Math.cos(th) * qy));
    const ny = Math.cos(th) * 0.9 + 0.1, n = [lx / o.a / o.a, ny, lz / o.c / o.c];
    return { p: [o.x + lx * cyw + lz * sy, y, o.z - lx * sy + lz * cyw], ny, lx, lz, n };
  };
  const paint = (/** @type {{ ny: number, lx: number, lz: number }} */ v) => {
    const wx = v.lx * 1.0, wz = v.lz * 1.0;
    const m = 0.5 * vnoise(wx * 2.2 + 5, wz * 2.2 + 5, 23) + 0.55 * v.ny - 0.2 + 0.18 * (-v.lz / o.c) - 0.1 * Math.abs(v.lx / o.a), w = smooth(0.36, 0.56, m);
    let stone = mix(STONE[0], STONE[2], vnoise(wx * 3, wz * 3, 25));
    stone = mix(stone, 0x5a5e66, 0.4 * (0.5 + 0.5 * Math.sin(wz * 9 + 2.5 * vnoise(wx * 1.5, wz * 1.5, 26)))); // gneiss bands along its length
    const xan = smooth(0.74, 0.82, vnoise(wx * 7 + 9, wz * 7 + 9, 27)) * smooth(0.25, 0.5, v.ny) * (1 - w), crust = smooth(0.7, 0.8, vnoise(wx * 5, wz * 5, 29)) * (1 - w);
    const c = mix(mix(mix(stone, LICHEN, 0.7 * crust), XANTH, 0.85 * xan), mix(MOSS[0], MOSS[3], vnoise(wx * 4, wz * 4, 30)), w);
    return mix(c, 0x566a44, 0.75 * smooth(0.3, 0.05, v.ny)); // the foot sinks into the turf
  };
  const G = Array.from({ length: K + 1 }, (_, k) => Array.from({ length: L + 1 }, (_, l) => at(k, l)));
  const Cc = G.map((row) => row.map((v) => col(paint(v))));
  for (let k = 0; k < K; k++) for (let l = 0; l < L; l++) {
    const m = G[k + 1][l], out = [(G[k][l].p[0] + m.p[0]) / 2 - o.x, 0.55, (G[k][l].p[2] + m.p[2]) / 2 - o.z];
    A.grad(G[k][l].p, G[k][l + 1].p, G[k + 1][l + 1].p, G[k + 1][l].p, Cc[k][l], Cc[k][l + 1], Cc[k + 1][l + 1], Cc[k + 1][l], out);
  }
  return {};
}

/** A broken birch stump: white papery bark with dark lenticel bands, moss at its foot, a jagged rim round a rotted, dished hollow with a few fallen rowan berries, two grey tinder hooves on the path side. */
export function stumpBody(/** @type {Acc} */ A, /** @type {{ x: number, z: number, r: number }} */ o, /** @type {number} */ res) {
  const L = res >= 1 ? 11 : 6, keep = (/** @type {number} */ i) => res >= 1 || i % 2 === 0, topY = (/** @type {number} */ l) => TOP - 0.065 * (0.5 + 0.5 * Math.cos((l / L) * 6.283 - 1.2)) - 0.012 * hx(l, 51);
  const ring = (/** @type {number} */ l, /** @type {number} */ y, /** @type {number} */ f) => { const a = (l / L) * 6.283, r = o.r * f * (0.93 + 0.14 * hx(l % L, 52)); return [o.x + Math.cos(a) * r, y, o.z + Math.sin(a) * r]; };
  const paint = (/** @type {number} */ l, /** @type {number} */ y) => {
    const w = smooth(0.06, 0.2, 0.19 - y + 0.12 * vnoise(l * 1.3, 3, 53)) * 0.9;
    let bark = mix(0xc9c2b0, 0xa89e8a, vnoise(l * 0.8, y * 6, 54));
    bark = mix(bark, 0x3a3630, 0.85 * smooth(0.5, 0.66, vnoise(l * 2.1, y * 22, 55))); // the dark bands birch carries
    return mix(bark, mix(MOSS[0], MOSS[1], vnoise(l, 1, 56)), w);
  };
  const rows = [[0.004, 1.3], [0.12, 1.02]].map(([y, f]) => Array.from({ length: L + 1 }, (_, l) => ring(l, y, f)));
  const tops = Array.from({ length: L + 1 }, (_, l) => ring(l, topY(l), 0.93)), inner = Array.from({ length: L + 1 }, (_, l) => ring(l, topY(l) - 0.045, 0.55)), mid = [o.x, TOP - 0.1, o.z];
  const cr = rows.map((r, i) => r.map((_, l) => col(paint(l, i ? 0.12 : 0.004)))), ct = tops.map((_, l) => col(paint(l, topY(l))));
  for (let l = 0; l < L; l++) {
    const a = (l + 0.5) / L * 6.283, out = [Math.cos(a), 0.2, Math.sin(a)];
    A.grad(rows[0][l], rows[0][l + 1], rows[1][l + 1], rows[1][l], cr[0][l], cr[0][l + 1], cr[1][l + 1], cr[1][l], out);
    A.grad(rows[1][l], rows[1][l + 1], tops[l + 1], tops[l], cr[1][l], cr[1][l + 1], ct[l + 1], ct[l], out);
    A.quad(tops[l], tops[l + 1], inner[l + 1], inner[l], l % 2 ? 0xb89a6c : 0xc9ad80, [0, 1, 0]); // the broken rim, pale wood
    A.tri(mid, inner[l + 1], inner[l], mix(0x3a2a1c, 0x5a4026, hx(l, 57)), [0, 1, 0]); // the rotted hollow
  }
  // fallen rowan berries in the hollow (and two that rolled out)
  for (let k = 0; k < 7; k++) if (keep(k)) { const a = k * 2.4, q = 0.05 + 0.1 * hx(k, 58); berry(A, o.x + Math.cos(a) * q, TOP - 0.115 + 0.016 * Math.floor(hx(k, 59) * 2), o.z + Math.sin(a) * q, 0.022, k % 3 ? 0xc3361f : 0xd9501f); }
  for (let k = 0; k < 2; k++) if (keep(k)) berry(A, o.x - 0.34 + k * 0.08 - 0.2, 0.02, o.z + 0.3 - k * 0.2, 0.02, 0xc3361f);
  // two tinder-fungus hooves on the side that faces the path (east)
  [[0.15, 0.14, 0.16], [0.21, -0.5, 0.11]].forEach(([y, a, R], k) => {
    if (!keep(k)) return;
    const r = o.r * 1.0, n = [Math.cos(a), 0, Math.sin(a)];
    bracket(A, [o.x + n[0] * (r - 0.02), y, o.z + n[2] * (r - 0.02)], n, [-n[2], 0, n[0]], R, 0.06, TINDER);
  });
  return {};
}

/** The tiny finds: spruce cones round the log's thick end, mussel shells and pebbles dropped on the boulder's foot. */
export function finds(/** @type {Acc} */ A, /** @type {{ cones: number[][], shells: number[][], pebbles: number[][] }} */ f, /** @type {number} */ res) {
  f.cones.forEach(([x, z, yaw], k) => { if (res >= 1 || k % 2 === 0) cone(A, x, z, yaw, 0.12, 0.034, 60 + k); });
  f.shells.forEach(([x, z, yaw], k) => { if (res >= 1 || k % 2 === 0) shell(A, x, z, yaw, 0.09 - 0.01 * (k % 3)); });
  f.pebbles.forEach(([x, z], k) => { if (res >= 1 || k % 2 === 0) pebble(A, x, z, 0.04 + 0.015 * (k % 3), 70 + k); });
}
