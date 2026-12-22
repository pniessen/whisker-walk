// LAKE AND FEN AT DUSK: THE GROUND (a beauty pass). The lawn was one flat green, the trail edge a blur, the lake's sand rim and the fen floor a single tint. Two parts:
//   * the turf (lakefenturf.js): the lawn's own shader gains clumps, clover, moss and straw patches, worn packed-earth trail edges, a wet shore with pebbles, black peat in the fen, bare earth at the fire;
//   * real shapes (here): ONE merged vertex-coloured mesh (one draw, no alpha, no collider, no light, never casting) of lake cobbles in clusters on the sand rim and along the trails, fallen twigs, and the
//     fen's sedge hummocks (the lumpy tussock floor of a real fen, a dead-grass crown on a mossy flank).
// Nature: a boreal lake shore and a sedge fen. Rounded glacial cobbles lie where waves wash the sand; pines and willows drop twigs; sedge grows in tussocks standing out of black peat. No random draw (mulberry32
// seeds), no clock (nothing moves: reduced motion shows the same frame). LOW draws every other piece and the turf without its fine grain; LITE (bare, rung 7+) none of it.
// Part of the lazy stage (lakefenstageb.js chains addGround onto the life slot); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import { waterClearance } from './water.js';
import * as P from './lakefenplan.js';
import { installTurf } from './lakefenturf.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, r: number, h: number, turn: number }} Hummock */
/** @typedef {{ x: number, z: number, r: number, h: number, tone: number, turn: number }} Stone */
/** @typedef {{ x: number, z: number, len: number, r: number, yaw: number, tone: number }} Twig */

export const GROUND_TRI_CAP = 2500;
const LIM = 36.5;
const STONES = [0x8c8a94, 0x7a7684, 0x9d968c, 0x6c6a76, 0xa9a192];
const TWIGS = [0x6e5a46, 0x594a3c, 0x7c6a54];

/** 'lite' (bare, or rung 7 and up): none; 'low' (name low, no shadows, rung 3 and up): every other piece; else 'high'. */
export function groundLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const waters = P.lakefenWaters();
const colliders = P.lakefenColliders();
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** Clear ground for a piece of radius r: inside the zone, off the trails, the jetty, the boardwalk, the water and every collider and the camp's things. */
function free(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, { dry = r * 0.5 + 0.1, trail = r + 0.3 } = {}) {
  if (Math.abs(x) > LIM || Math.abs(z) > LIM) return false;
  if (P.pathGap(x, z) < trail) return false;
  if (waterClearance(waters, x, z) < dry) return false;
  if (Math.hypot(x - P.FIRE.x, z - P.FIRE.z) < P.FIRE.r + r + 1.2) return false;
  if (P.TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < 1.5 + r + 0.3)) return false;
  if (P.LOGS.some((l) => Math.hypot(x - l.x, z - l.z) < 1.2 + r)) return false;
  if (Math.hypot(x - P.DARK_LANTERN.x, z - P.DARK_LANTERN.z) < 1.5 + r) return false;
  return !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.15);
}

/** Every piece's place, as plain numbers. The same every time. */
export function groundPlan(level = 'high') {
  /** @type {Hummock[]} */ const hummocks = [];
  /** @type {Stone[]} */ const stones = [];
  /** @type {Twig[]} */ const twigs = [];
  if (level === 'lite') return { hummocks, stones, twigs };
  const rnd = mulberry32(0x6d07);
  const between = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * rnd();
  // cobbles: clusters on the sand rim and along the trails
  const cluster = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ n, /** @type {number} */ big) => {
    for (let k = 0; k < n; k++) {
      const a = between(0, Math.PI * 2), d = k ? between(0.2, 0.85) : 0, r = between(0.14, 0.22) * big * (k ? 0.72 : 1.35);
      const sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d;
      if (free(sx, sz, r, { trail: 0.45 + r, dry: 0.12 })) stones.push({ x: round2(sx), z: round2(sz), r: round2(r), h: round2(r * between(0.5, 0.75)), tone: Math.floor(rnd() * STONES.length), turn: round2(between(0, 6.28)) });
    }
  };
  for (let i = 0, n = 0; i < 2000 && n < 12; i++) {
    const x = between(-31, 25), z = between(-19, 14), g = waterClearance(waters, x, z);
    if (g > 0.15 && g < 1.3) { cluster(x, z, 4, 1.1); n++; }
  }
  for (let i = 0, n = 0; i < 1000 && n < 9; i++) {
    const g = P.PATHS[Math.floor(rnd() * P.PATHS.length)], s = g.segs[Math.floor(rnd() * g.segs.length)], t = rnd(), side = rnd() < 0.5 ? -1 : 1;
    const len = Math.hypot(s[2] - s[0], s[3] - s[1]), d = g.w / 2 + between(0.5, 1.2);
    const x = s[0] + (s[2] - s[0]) * t + (-(s[3] - s[1]) / len) * d * side, z = s[1] + (s[3] - s[1]) * t + ((s[2] - s[0]) / len) * d * side;
    if (P.pathGap(x, z) > 0.3) { cluster(x, z, 3, 1); n++; }
  }
  // fallen twigs: under the trees and along the lawn's edge, thin and grey-brown, all lying every way
  const trees = P.ringTrees();
  for (let i = 0, n = 0; i < 800 && n < 26; i++) {
    const t = trees[Math.floor(rnd() * trees.length)], a = between(0, Math.PI * 2), d = between(0.8, 2.2) * t.s;
    const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, len = between(0.5, 1.15);
    if (free(x, z, len * 0.5, { trail: 0.4 + len * 0.5, dry: 0.4 })) { twigs.push({ x: round2(x), z: round2(z), len: round2(len), r: round2(between(0.022, 0.04)), yaw: round2(between(0, 3.14)), tone: Math.floor(rnd() * TWIGS.length) }); n++; }
  }
  // sedge hummocks: the fen's tussock floor
  for (let i = 0, n = 0; i < 1500 && n < 20; i++) {
    const r = between(0.4, 0.8), x = between(-34, 34), z = between(-36, -21.5);
    if (free(x, z, r, { trail: r + 0.7, dry: 0.45 + r })) { hummocks.push({ x: round2(x), z: round2(z), r: round2(r), h: round2(r * between(0.26, 0.4)), turn: round2(between(0, 6.28)) }); n++; }
  }
  if (level === 'low') {
    const half = (/** @type {readonly unknown[]} */ list) => list.filter((_, i) => i % 2 === 0);
    return { hummocks: /** @type {Hummock[]} */ (half(hummocks)), stones: /** @type {Stone[]} */ (half(stones)), twigs: /** @type {Twig[]} */ (half(twigs)) };
  }
  return { hummocks, stones, twigs };
}

/** Triangles a plan draws. */
export const planTriangles = (/** @type {ReturnType<typeof groundPlan>} */ p) => p.hummocks.length * 45 + p.stones.length * 18 + p.twigs.length * 8;

/** The lawn's colour at (x, z): its material colour times its vertex colour there (bilinear), linear. */
export function findLawn(/** @type {THREE.Object3D | undefined} */ scene) {
  /** @type {THREE.Mesh | undefined} */ let lawn;
  scene?.traverse?.((o) => { const m = /** @type {THREE.Mesh} */ (o); if (!lawn && m.isMesh && m.userData.ground && /** @type {THREE.PlaneGeometry} */ (m.geometry).parameters?.width > 100) lawn = m; });
  return lawn;
}
function lawnSampler(/** @type {THREE.Mesh | undefined} */ lawn) {
  const fallback = new THREE.Color(P.LOOK.grass);
  const attr = lawn?.geometry.attributes.color, par = /** @type {THREE.PlaneGeometry | undefined} */ (lawn?.geometry)?.parameters;
  const base = lawn ? /** @type {THREE.MeshStandardMaterial} */ (lawn.material).color : fallback;
  return (/** @type {number} */ x, /** @type {number} */ z, /** @type {THREE.Color} */ out) => {
    if (!attr || !par) return out.copy(fallback);
    const sg = par.widthSegments, W = par.width;
    const fx = Math.max(0, Math.min(sg - 0.001, ((x + W / 2) / W) * sg)), fz = Math.max(0, Math.min(sg - 0.001, ((z + W / 2) / W) * sg));
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    let r = 0, g = 0, b = 0;
    for (const [dx, dz, w] of [[0, 0, (1 - tx) * (1 - tz)], [1, 0, tx * (1 - tz)], [0, 1, (1 - tx) * tz], [1, 1, tx * tz]]) {
      const i = (iz + dz) * (sg + 1) + ix + dx;
      r += attr.getX(i) * w; g += attr.getY(i) * w; b += attr.getZ(i) * w;
    }
    return out.setRGB(base.r * r, base.g * g, base.b * b);
  };
}

/** The mesh's data. `sample` is the lawn's colour at a point. */
export function groundGeometry(/** @type {ReturnType<typeof groundPlan>} */ plan, /** @type {(x: number, z: number, out: THREE.Color) => THREE.Color} */ sample) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const rim = new THREE.Color(), c = new THREE.Color(), tmp = new THREE.Color();
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {THREE.Color[]} */ cs) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
    for (const k of cs) col.push(k.r, k.g, k.b);
  };
  const ring = (/** @type {number} */ n, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ rot, /** @type {number} */ y, /** @type {number} */ seed, /** @type {number} */ wob) => {
    const cr = Math.cos(rot), sr = Math.sin(rot), out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, k = 1 - wob + wob * 2 * (0.5 + 0.5 * Math.sin(seed * 7.3 + i * 2.1 + seed * i));
      const lx = Math.cos(a) * rx * k, lz = Math.sin(a) * rz * k;
      out.push([cx + lx * cr - lz * sr, y, cz + lx * sr + lz * cr]);
    }
    return out;
  };
  // hummocks: a skirt the fen floor's dark, an olive-brown flank, a pale dead-sedge crown
  plan.hummocks.forEach((h, hi) => {
    sample(h.x, h.z, rim);
    const n = 7, o = ring(n, h.x, h.z, h.r, h.r, h.turn, 0, hi + 11, 0.2), m = ring(n, h.x, h.z, h.r * 0.62, h.r * 0.62, h.turn + 0.4, h.h * 0.78, hi + 3, 0.18);
    const skirt = rim.clone().multiplyScalar(0.5), flank = rim.clone().lerp(c.setHex(0x3f4a2a), 0.75), crown = rim.clone().lerp(c.setHex(0x9a8c4e), 0.8), top = [h.x, h.h, h.z];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, fi = i % 2 ? flank : flank.clone().multiplyScalar(1.16);
      tri(top, m[i], m[j], [crown, fi, fi]);
      tri(m[i], o[i], o[j], [fi, skirt, skirt]);
      tri(m[i], o[j], m[j], [fi, skirt, fi]);
    }
  });
  // the sedge: a fan of long drooping blades from each crown, dark at the root and straw at the tip
  plan.hummocks.forEach((h, hi) => {
    const blade = new THREE.Color(0x6d7340), tip = new THREE.Color(0xc2b56a);
    for (let k = 0; k < 8; k++) {
      const a = h.turn + (k / 8) * Math.PI * 2 + Math.sin(hi * 5 + k * 2.7) * 0.3, len = h.r * (0.95 + 0.6 * (0.5 + 0.5 * Math.sin(hi * 3.3 + k * 4.1))), w = 0.035 + 0.008 * (k % 3);
      const ca = Math.cos(a), sa = Math.sin(a), px = -sa, pz = ca, y0 = h.h * 0.9;
      const at = (/** @type {number} */ d, /** @type {number} */ y, /** @type {number} */ side, /** @type {number} */ ww) => [h.x + ca * d + px * side * ww, y, h.z + sa * d + pz * side * ww];
      const dm = len * 0.45, ym = h.h + len * 0.55, dt = len * 0.95, yt = h.h + len * 0.42; // up and over: it arches and droops
      tri(at(h.r * 0.1, y0, -1, w), at(h.r * 0.1, y0, 1, w), at(dm, ym, -1, w * 0.6), [blade, blade, blade]);
      tri(at(h.r * 0.1, y0, 1, w), at(dm, ym, 1, w * 0.6), at(dm, ym, -1, w * 0.6), [blade, blade, blade]);
      tri(at(dm, ym, -1, w * 0.6), at(dm, ym, 1, w * 0.6), at(dt, yt, 0, 0), [blade, blade, tip]);
    }
  });
  // cobbles: a flat-shaded dome of six facets, darker at the foot (wet, mossy) and lighter on top
  for (const s of plan.stones) {
    const o = ring(6, s.x, s.z, s.r, s.r * 0.8, s.turn, -0.015, s.tone + s.turn * 3, 0.22), sh = ring(6, s.x, s.z, s.r * 0.8, s.r * 0.64, s.turn + 0.2, s.h * 0.78, s.tone + s.turn * 5, 0.12), top = [s.x + Math.cos(s.turn) * s.r * 0.12, s.h, s.z + Math.sin(s.turn) * s.r * 0.1];
    c.setHex(STONES[s.tone % STONES.length]);
    const foot = c.clone().multiplyScalar(0.62).lerp(tmp.setHex(0x3e4a38), 0.15), crown = c.clone().multiplyScalar(1.12);
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6, a = i % 2 ? c : foot, b = i % 2 ? foot : c;
      tri(top, sh[i], sh[j], [crown, a, b]);
      tri(sh[i], o[i], o[j], [a, foot, foot]);
      tri(sh[i], o[j], sh[j], [a, foot, b]);
    }
  }
  // twigs: a four-sided tube lying on the ground, a little thicker at the cut end
  for (const w of plan.twigs) {
    c.setHex(TWIGS[w.tone % TWIGS.length]);
    const ux = Math.cos(w.yaw), uz = Math.sin(w.yaw), hl = w.len / 2, bend = Math.sin(w.x * 3.1 + w.z) * 0.06;
    const ends = [[-hl, w.r * 1.3, 0], [hl, w.r * 0.6, bend]];
    const ring4 = ends.map(([t, r, b]) => [[0, r], [r, 0], [0, -r], [-r, 0]].map(([dy, dz]) => [w.x + ux * t - uz * (dz + b), w.r + dy * 0.9 - 0.004, w.z + uz * t + ux * (dz + b)]));
    const dark = c.clone().multiplyScalar(0.7);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, ci = i === 0 ? c.clone().multiplyScalar(1.2) : i === 2 ? dark : c;
      tri(ring4[0][i], ring4[1][i], ring4[0][j], [ci, ci, ci]);
      tri(ring4[0][j], ring4[1][i], ring4[1][j], [ci, ci, ci]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Chains the ground onto the life object (lakefenlife.js's group): LITE adds nothing. */
export function addGround(/** @type {ReturnType<typeof import('./lakefenlife.js').createLakefenLife>} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier } | undefined} */ ctx) {
  const level = groundLevel(ctx?.tier);
  if (!life.group || level === 'lite') return life;
  const plan = groundPlan(level);
  const lawn = findLawn(ctx?.scene);
  const lawnMat = /** @type {THREE.MeshStandardMaterial | undefined} */ (lawn?.material);
  const saved = lawnMat ? { onBeforeCompile: lawnMat.onBeforeCompile, key: lawnMat.customProgramCacheKey } : null;
  if (lawnMat) installTurf(lawnMat, level === 'low' ? 0.3 : 1);
  const geo = groundGeometry(plan, lawnSampler(lawn));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'lakefen:ground';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    ground: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      if (lawnMat && saved) { lawnMat.onBeforeCompile = saved.onBeforeCompile; lawnMat.customProgramCacheKey = saved.key; lawnMat.needsUpdate = true; }
      geo.dispose();
      mat.dispose();
    },
  };
}
