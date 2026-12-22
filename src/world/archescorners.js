// ARCHES beauty pass: NATURE CORNERS (lazy: loaded with the life, never at start-up). Three small natural scenes close beside the paths (archescornerplan.js says where and why): a silvered juniper log with
// lichen painted into its sunny side, a broken limb, flared roots, berries and a pinyon cone beside it; a low dead juniper whose fork holds a raven's stick nest with three eggs; a woodrat's midden of sticks,
// cones and amber debris against the first fin's foot. Each is one composed group: a big thing, middle things, a few tiny ones. Built with the nature kit's mesher into ONE rigid, merged draw (colours painted
// into the vertices: nothing is a separate lump), plus the kit's own dry bunchgrass at each foot as the second draw. Seeded only (hash01), no random number, no clock, no collider, no light, no see-through layer.
// LOW keeps the log (and the kit halves its tufts), LITE none, reduced motion holds the kit's one still frame (the wood itself never moves).
import * as THREE from 'three';
import { createMesher, rgb, lerp3, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { makeGrassClump } from './natureplant.js';
import { hash01 } from './hashmath.js';
import { CORNERS, cornersForTier, cornerTufts } from './archescornerplan.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
/** @typedef {import('./archescornerplan.js').Corner} Corner */
/** @typedef {ReturnType<typeof createMesher>} Mesher */
/** @typedef {(p: V3) => V3} Place */
/** @typedef {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} LifeCtx */

const STRAW = 0xb4a15a; // the dry bunchgrass: straw, never lawn green (it roots in red sand and stone)
const WOOD = { light: 0xb9a98e, dark: 0x82735f, crack: 0x4a3e33, bark: 0x7c5b46, barkDark: 0x5a4130 };
const LICHEN = { orange: 0xe0a02e, grey: 0xb7bf9c };

/** Colour at a tube vertex: parameter t along it (0..1), `up` (-1 underside .. 1 top), ring index k, ring i. */
/** @typedef {(t: number, up: number, k: number, i: number) => V3} Painter */

/**
 * A tube whose every vertex is painted by `paint` (so lichen, grain and cracks are IN the surface), rigid. `rad(t, k)` is the radius at t for ring vertex k (alternate k makes a splintered end). Ends can be capped
 * (a fan to a point `capPush` metres past the end along the tube; negative pulls it inward: a hollow).
 * @param {Mesher} m @param {Place} T @param {V3[]} pts @param {(t: number, k: number) => number} rad @param {number} sides @param {Painter} paint @param {{ start?: V3, end?: V3, push?: number, endPush?: number, twist?: number }} [o]
 */
function paintedTube(m, T, pts, rad, sides, paint, o = {}) {
  const wp = pts.map(T), n = wp.length, push = o.push ?? 0.05, twist = o.twist ?? 0;
  /** @type {{ v: V3, c: V3, p: V3 }[][]} */ const rings = [];
  for (let i = 0; i < n; i++) {
    const a = wp[Math.max(0, i - 1)], b = wp[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    const [rx, ry, rz] = Math.abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let ax = ty * rz - tz * ry, ay = tz * rx - tx * rz, az = tx * ry - ty * rx;
    const al = Math.hypot(ax, ay, az) || 1;
    ax /= al; ay /= al; az /= al;
    const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax;
    const t = n === 1 ? 0 : i / (n - 1), p = wp[i];
    /** @type {{ v: V3, c: V3, p: V3 }[]} */ const ring = [];
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * Math.PI * 2 + 0.4 + twist * t, cs = Math.cos(ang), sn = Math.sin(ang), r = rad(t, k);
      const v = /** @type {V3} */ ([p[0] + (ax * cs + bx * sn) * r, p[1] + (ay * cs + by * sn) * r, p[2] + (az * cs + bz * sn) * r]);
      ring.push({ v, c: paint(t, clamp((v[1] - p[1]) / (r || 1), -1, 1), k, i), p });
    }
    rings.push(ring);
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides, a = rings[i][k], b = rings[i][k2], c = rings[i + 1][k], d = rings[i + 1][k2];
      m.tri(a.v, b.v, c.v, a.c, b.c, c.c, 0); m.tri(b.v, d.v, c.v, b.c, d.c, c.c, 0);
    }
  }
  const cap = (/** @type {{ v: V3, c: V3, p: V3 }[]} */ ring, /** @type {V3} */ col, /** @type {number} */ dir, /** @type {V3} */ toward, /** @type {number} */ push) => {
    const p = ring[0].p, len = Math.hypot(toward[0] - p[0], toward[1] - p[1], toward[2] - p[2]) || 1;
    const tip = /** @type {V3} */ ([p[0] + ((toward[0] - p[0]) / len) * push * dir, p[1] + ((toward[1] - p[1]) / len) * push * dir, p[2] + ((toward[2] - p[2]) / len) * push * dir]);
    for (let k = 0; k < sides; k++) m.tri(ring[k].v, ring[(k + 1) % sides].v, tip, col, col, col, 0);
  };
  if (o.start) cap(rings[0], o.start, 1, /** @type {V3} */ ([wp[0][0] * 2 - wp[1][0], wp[0][1] * 2 - wp[1][1], wp[0][2] * 2 - wp[1][2]]), push);
  if (o.end) cap(rings[n - 1], o.end, 1, /** @type {V3} */ ([wp[n - 1][0] * 2 - wp[n - 2][0], wp[n - 1][1] * 2 - wp[n - 2][1], wp[n - 1][2] * 2 - wp[n - 2][2]]), o.endPush ?? push);
}

/** A world-space transform for a corner: local x along its axis, y up, z across; rotated by its yaw about the corner's middle. @param {Corner} c @returns {Place} */
const placer = (c) => {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  const k = c.scale ?? 1;
  return (p) => [c.x + k * (cs * p[0] + sn * p[2]), k * p[1], c.z + k * (-sn * p[0] + cs * p[2])];
};
const shade = (/** @type {V3} */ c, /** @type {number} */ k) => /** @type {V3} */ ([c[0] * k, c[1] * k, c[2] * k]);
const smooth = (/** @type {number} */ x) => 0.5 + 0.5 * Math.sin(x);

/** The silvered log's wood: grain streaks along it, a darker underside, dark cracks, orange and grey-green lichen on the sunny top (blotches, painted in). @param {number} salt @returns {Painter} */
function weathered(salt) {
  const light = rgb(WOOD.light), dark = rgb(WOOD.dark), crack = rgb(WOOD.crack), orange = rgb(LICHEN.orange), grey = rgb(LICHEN.grey);
  return (t, up, k, i) => {
    let c = lerp3(dark, light, clamp(0.25 + 0.6 * hash01(k, salt, 9) + 0.15 * Math.sin(t * 23 + k * 1.7), 0, 1));
    if (up < -0.15) c = shade(c, 0.7);
    if (hash01(k, salt, 13) > 0.8) c = lerp3(c, crack, 0.6);
    const blot = Math.sin(t * 11 + k * 1.1 + salt) * Math.sin(t * 5.3 - k * 0.7) + 0.3 * Math.sin(i * 2.1 + k) + 0.15;
    if (up > 0.1 && blot > 0.25) c = lerp3(c, orange, clamp((blot - 0.25) * 3.2, 0, 0.95));
    else if (up > -0.1 && blot < -0.35) c = lerp3(c, grey, clamp((-blot - 0.35) * 2, 0, 0.75));
    return c;
  };
}

/** Shredded juniper bark low on a trunk (vertical dark and red-brown strips), weathered silver wood above. @param {number} salt @param {number} change t where bark gives way @returns {Painter} */
function barkAbove(salt, change) {
  const bark = rgb(WOOD.bark), barkD = rgb(WOOD.barkDark), silver = weathered(salt);
  return (t, up, k, i) => {
    const edge = change + (hash01(k, salt, 4) - 0.5) * 0.25;
    if (t < edge) return shade(lerp3(barkD, bark, hash01(k, salt, 5)), 0.85 + 0.3 * hash01(k, i, 6));
    return silver(t, up, k, i);
  };
}

/** One small blob (a berry, a cone, a chip) sitting on the ground. @param {Mesher} m @param {Place} T @param {V3} at @param {V3} radii @param {number} salt @param {number} top @param {number} under */
function lump(m, T, at, radii, salt, top, under) {
  m.blob(T(at), radii, salt, rgb(top), rgb(under), 0, { detail: 0, jitter: 0.18, lowest: 0.5 });
}

/** The fallen juniper: 2.6 m of silver wood with a flared root end, a broken limb and a splintered end; berries, a cone and a chip beside it. @param {Mesher} m @param {Corner} c */
function drawLog(m, c) {
  const T = placer(c), N = 17, S = 9;
  const radAt = (/** @type {number} */ t) => 0.2 * (1 - 0.3 * t) + 0.2 * Math.exp(-t * 7.5);
  const axis = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1), r = radAt(t);
    return /** @type {V3} */ ([-1.25 + 3.2 * t, r * 0.8 + 0.01, 0.15 * Math.sin(t * 3.1 + 1) - 0.05 * t]);
  });
  const paint = weathered(c.id.length);
  paintedTube(m, T, axis, (t, k) => radAt(t) * (1 + 0.06 * Math.sin(t * 9 + k * 0.9) + 0.22 * Math.exp(-(((t - 0.5) / 0.07) ** 2)) * (k % 3 === 0 ? 1 : 0.3) + 0.14 * Math.exp(-(((t - 0.82) / 0.06) ** 2)) * (k % 4 === 1 ? 1 : 0.2)) * (t > 0.965 && k % 2 ? 0.55 : 1), S, paint, { start: rgb(0x85725a), end: rgb(0x6e5c47), push: 0.05, endPush: -0.08, twist: 0.9 });
  // three roots grown out of the flared end: each starts inside the burl and dives into the sand
  for (const [dz, dy, len, w] of /** @type {[number, number, number, number][]} */ ([[0.5, 0.0, 0.5, 0.17], [-0.45, 0.0, 0.45, 0.15]])) {
    const rt = [0, 1, 2, 3].map((q) => /** @type {V3} */ ([-1.2 - len * (q / 3), dy > 0.3 ? 0.3 + dy * (q / 3) : 0.3 * (1 - q / 3) - 0.03 * (q / 3), dz * (q / 3) ** 1.3 * 0.9]));
    paintedTube(m, T, rt, (t) => w * (1 - 0.6 * t), 7, (t, up, k) => lerp3(rgb(WOOD.crack), rgb(0xa49984), clamp(0.2 + 0.7 * t * 0.8 + 0.3 * hash01(k, 3, 2), 0, 1)), { end: rgb(0x3a2f26), push: 0.03 });
  }
  // two broken limbs on the upper side, each cut pale
  for (const [t0, dz, len] of /** @type {[number, number, number][]} */ ([[0.34, 0.35, 0.55], [0.68, -0.4, 0.4]])) {
    const i = Math.round(t0 * (N - 1)), p = axis[i], r = radAt(t0), dir = /** @type {V3} */ ([0.25, 0.85, dz]);
    const dl = Math.hypot(dir[0], dir[1], dir[2]);
    const pts = [0, 1, 2].map((q) => /** @type {V3} */ ([p[0] + (dir[0] / dl) * (q * 0.5 * len - r * 0.45), p[1] + (dir[1] / dl) * (q * 0.5 * len - r * 0.45), p[2] + (dir[2] / dl) * (q * 0.5 * len - r * 0.45)]));
    paintedTube(m, T, pts, (t, k) => 0.09 * (1 - 0.4 * t) * (t > 0.9 && k % 2 ? 0.7 : 1), 6, (t, up, k) => (t > 0.85 ? rgb(0xbfae8e) : weathered(7)(t * 0.6 + 0.3, up, k, 0)), { end: rgb(0xcdbd9e), push: 0.02 });
  }
  // the tiny finds, on the path side: juniper berries (blue, waxy), a pinyon cone, a chip of sandstone
  [[0.1, 0.62], [0.17, 0.67], [0.04, 0.7]].forEach(([x, z], i) => lump(m, T, [x, 0.022, z], [0.024, 0.022, 0.024], 40 + i, 0x8392b8, 0x4f5c82));
  lump(m, T, [-0.55, 0.04, 0.55], [0.06, 0.04, 0.045], 50, 0x9a7646, 0x5a4026);
  lump(m, T, [0.75, 0.04, -0.52], [0.055, 0.04, 0.05], 51, 0x8e6c3e, 0x573d24);
  lump(m, T, [0.5, 0.03, 0.8], [0.09, 0.03, 0.07], 52, 0xc07a52, 0x8f5638);
}

/** The low dead juniper with a raven's nest in its fork. @param {Mesher} m @param {Corner} c */
function drawNest(m, c) {
  const T = placer(c);
  const trunk = [[0, -0.1, 0], [0.01, 0.2, 0.01], [-0.01, 0.45, 0.0], [0, 0.66, 0]].map((p) => /** @type {V3} */ (p));
  paintedTube(m, T, trunk, (t) => 0.12 + 0.13 * Math.exp(-t * 6) * 1.2, 8, barkAbove(3, 0.55), { twist: 0.6 });
  /** the two forks: silver, tapering, each broken off pale at the top */
  const fork = (/** @type {V3[]} */ pts, /** @type {number} */ w, /** @type {number} */ salt) =>
    paintedTube(m, T, pts, (t, k) => w * (1 - 0.5 * t) * (t > 0.95 && k % 2 ? 0.6 : 1), 6, (t, up, k, i) => (t > 0.93 ? rgb(0xb8a888) : weathered(salt)(t * 0.8 + 0.1, up, k, i)), { end: rgb(0xcbbb9c), push: 0.02 });
  fork([[0, 0.55, 0], [-0.06, 0.8, 0.02], [-0.17, 1.02, 0.04], [-0.27, 1.26, 0.06]], 0.098, 11);
  fork([[0, 0.55, 0], [0.1, 0.78, -0.02], [0.21, 0.98, -0.04], [0.33, 1.18, -0.06]], 0.088, 12);
  fork([[-0.02, 0.35, 0.05], [-0.15, 0.5, 0.2], [-0.28, 0.58, 0.3]], 0.05, 13); // a short snag-limb lower down, on the open side
  // the nest: a woven cup of twigs, a grass lining, three eggs
  const cx = 0.02, cz = 0.0, yb = 0.84, yr = 1.0, rb = 0.1, rr = 0.24, S = 10;
  const ang = (/** @type {number} */ k) => (k / S) * Math.PI * 2;
  for (let k = 0; k < S; k++) { // the cup's outer wall, bands of dark and light twig
    const a0 = ang(k), a1 = ang(k + 1), dark = hash01(k, 3, 8) > 0.5, c0 = rgb(dark ? 0x4e3b2b : 0x6f5a42), c1 = rgb(dark ? 0x6b563e : 0x8b765a);
    const b0 = T([cx + Math.cos(a0) * rb, yb, cz + Math.sin(a0) * rb]), b1 = T([cx + Math.cos(a1) * rb, yb, cz + Math.sin(a1) * rb]);
    const t0 = T([cx + Math.cos(a0) * rr, yr, cz + Math.sin(a0) * rr]), t1 = T([cx + Math.cos(a1) * rr, yr, cz + Math.sin(a1) * rr]);
    m.tri(b0, b1, t0, c0, c0, c1, 0); m.tri(b1, t1, t0, c0, c1, c1, 0);
    const bot = T([cx, yb - 0.01, cz]);
    m.tri(b0, b1, bot, c0, c0, c0, 0); // the cup's underside
  }
  const lining = T([cx, yb + 0.07, cz]), ringIn = (/** @type {number} */ k) => T([cx + Math.cos(ang(k)) * (rr * 0.82), yr - 0.015, cz + Math.sin(ang(k)) * (rr * 0.82)]);
  for (let k = 0; k < S; k++) m.tri(ringIn(k), ringIn(k + 1), lining, rgb(0x806a48), rgb(0x806a48), rgb(0xcbb88c), 0); // pale lining, shadowed at the rim
  for (let k = 0; k < S; k++) { // twigs laid round the rim, and ends poking out: each a thin 4-sided stick
    const a0 = ang(k) + 0.1, a1 = ang(k + 1) + 0.28;
    paintedTube(m, T, [[cx + Math.cos(a0) * rr, yr + 0.01, cz + Math.sin(a0) * rr], [cx + Math.cos(a1) * (rr + 0.015), yr + 0.02, cz + Math.sin(a1) * (rr + 0.015)]], () => 0.019, 4, (t, up, k2) => lerp3(rgb(0x5a4631), rgb(0x9c8868), hash01(k, k2, 17)));
    if (k % 2 === 0) {
      const a = ang(k) + 0.5, out = 0.09 + 0.07 * hash01(k, 2, 18);
      paintedTube(m, T, [[cx + Math.cos(a) * (rr - 0.05), yr - 0.04, cz + Math.sin(a) * (rr - 0.05)], [cx + Math.cos(a) * (rr + out), yr + 0.07 + 0.09 * hash01(k, 3, 18), cz + Math.sin(a) * (rr + out)]], (t) => 0.022 * (1 - 0.6 * t), 4, (t, up, k2) => lerp3(rgb(0x5a4631), rgb(0xa89674), t * 0.7 + 0.2 * hash01(k, k2, 19)));
    }
  }
  [[-0.07, -0.03], [0.07, -0.05], [0.0, 0.07]].forEach(([x, z], i) => m.blob(T([cx + x, yb + 0.1, cz + z]), [0.032, 0.045, 0.032], 60 + i, rgb(0xb4d6c6), rgb(0x86a89a), 0, { detail: 0, jitter: 0.1, lowest: 0.9 }));
  // fallen at the foot: two pinyon cones
  lump(m, T, [0.3, 0.04, 0.22], [0.055, 0.04, 0.05], 70, 0x9a7646, 0x5a4026);
  lump(m, T, [-0.28, 0.04, -0.2], [0.05, 0.04, 0.05], 71, 0x8e6c3e, 0x573d24);
}

/** A woodrat's midden against the fin's foot: a mound of packed amber debris with sticks, juniper twigs and cones piled over it. The local +x points away from the wall (the corner's yaw is a half turn). @param {Mesher} m @param {Corner} c */
function drawMidden(m, c) {
  const T = placer(c);
  const hAt = (/** @type {number} */ x, /** @type {number} */ z) => 0.32 * Math.sqrt(Math.max(0, 1 - (((x - 0.3) / 0.55) ** 2 + (z / 0.72) ** 2))) + 0.02;
  m.blob(T([0.3, 0.12, 0]), [0.6, 0.3, 0.74], 80, rgb(0x8a5f32), rgb(0x4d3520), 0, { detail: 1, jitter: 0.2, lowest: 0.4 });
  m.blob(T([0.18, 0.08, 0.5]), [0.3, 0.14, 0.3], 81, rgb(0x7b5530), rgb(0x45301d), 0, { detail: 0, jitter: 0.2, lowest: 0.4 });
  const cols = [0x8d7a64, 0xb9a98f, 0x8a5a3f, 0xa08c70];
  for (let i = 0; i < 34; i++) {
    const sx = 0.0 + hash01(i, 1, 90) * 0.8, sz = (hash01(i, 2, 90) - 0.5) * 1.3, y0 = hAt(sx, sz) - 0.03;
    const a = hash01(i, 3, 90) * 6.283 + (hash01(i, 4, 90) < 0.45 ? Math.PI : 0), L = 0.5 + hash01(i, 5, 90) * 0.4, up = 0.15 + hash01(i, 6, 90) * 0.5;
    const ex = sx + Math.cos(a) * L * (1 - up), ez = sz + Math.sin(a) * L * (1 - up), ey = Math.max(0.04, y0 + L * up);
    const col = rgb(cols[i % cols.length]), w = 0.035 + hash01(i, 7, 90) * 0.025;
    paintedTube(m, T, [[sx, y0, sz], [ex, ey, ez]], (t) => w * (1 - 0.55 * t), 4, (t) => shade(col, 0.8 + 0.3 * t));
  }
  [[0.35, 0.28], [0.1, -0.3], [0.55, -0.1], [0.45, 0.55], [0.3, -0.62]].forEach(([x, z], i) => lump(m, T, [x, hAt(x, z) + 0.01, z], [0.05, 0.04, 0.045], 100 + i, 0x9a7646, 0x5a4026));
}

/** Builds the corners' one mesh geometry for the given corners. */
export function cornersGeometry(/** @type {readonly Corner[]} */ corners) {
  const m = createMesher();
  for (const c of corners) (c.id === 'log' ? drawLog : c.id === 'nest' ? drawNest : drawMidden)(m, c);
  return m.build();
}

/**
 * The nature corners as one kit result ({ object, update(t, cat), dispose(), stats }): one rigid draw for the wood, stone and twigs, one for the kit's dry bunchgrass. LITE draws nothing.
 * @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} o
 */
export function makeArchesCorners(o) {
  const tier = tierName(o.tier), corners = cornersForTier(tier);
  const group = new THREE.Group();
  group.name = 'natureplant:arches-corners-group';
  if (!corners.length) return { object: group, update() {}, dispose() {}, stats: { count: 0, trianglesEach: 0, draws: 0 } };
  const wood = assemble({ placements: [{ x: 0, z: 0, yaw: 0 }], seed: 7, tier: 'high', reducedMotion: !!o.reducedMotion, geometry: cornersGeometry(corners), kind: 'arches-corners', amp: 0, push: 0, reach: 0 });
  const ids = new Set(corners.map((c) => c.id));
  const tufts = cornerTufts().filter((t) => ids.has(t.id));
  const grass = makeGrassClump({ placements: tufts, blade: STRAW, dry: 0.85, seed: 11, tier: /** @type {import('./natureplantbase.js').TierLike} */ (o.tier), reducedMotion: !!o.reducedMotion });
  group.add(wood.object, grass.object);
  return {
    object: group,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { wood.update(t, cat); grass.update(t, cat); },
    dispose() { group.clear(); wood.dispose(); grass.dispose(); },
    stats: { count: corners.length, trianglesEach: wood.stats.trianglesEach, draws: wood.stats.draws + grass.stats.draws },
  };
}

export { CORNERS };

/** Wraps the life's maker so the corners come and go with the life, on its clock. @template {LifeCtx} C @template {{ group: THREE.Object3D, update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} L @param {(ctx: C) => L} createLife */
export function withNatureCorners(createLife) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx);
    const corners = makeArchesCorners({ tier: ctx?.tier, reducedMotion: !!ctx?.reducedMotion });
    life.group.add(corners.object);
    return {
      ...life,
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
        life.update(dt, t, cat);
        corners.update(t, cat);
      },
      dispose() {
        life.group.remove(corners.object);
        corners.dispose();
        life.dispose();
      },
    };
  };
}
