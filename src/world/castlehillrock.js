// CASTLE HILL: ROCK AND BARK. The texture of what stands there: the curtain wall, the gate piers and the towers are faced in uneven courses of weathered stone (each block a little proud or sunk, lighter on its top edge, darker on its
// lower one, damp and mossy at the foot on the shaded south and east faces, a few gone and a few with lichen), the wall's walk is flagged, a few fallen stones lie at the foot of the outer wall, and every old trunk has bark ridges that run
// up it. Look only: ONE merged non-casting mesh (one draw), no collider, no light, no words, no random draw (hash01 of the place), nothing moves, so reduced motion shows the same frame. LOW keeps about half (bigger blocks, outer faces only,
// no flags or ridges), LITE (bare, rung 7 or more) none. Part of the lazy stage (castlehillstageb.js wraps the life slot with addRockAndBark); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './castlehillplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {'high' | 'low' | 'lite'} Level */
const STONES = [0xcbbfa5, 0xbfb298, 0xb6a98f, 0xd2c7ae, 0xa99d86, 0xc2b59a, 0xb89f7a, 0xb0a48c, 0xbdb0a0].map((h) => new THREE.Color(h));
const MOSS = new THREE.Color(0x6f8a4a), LICHEN = new THREE.Color(0xb9b06c), HOLE = new THREE.Color(0x6a6154), FLAG = [0xd0c6af, 0xc4b9a0, 0xb9ae96, 0xcfc3a8].map((h) => new THREE.Color(h));
const SUN = Object.freeze({ x: -0.83, z: -0.55 }); // the horizontal direction the sun lies in (rig.js: (-36, 15, -24)): faces looking the other way are the shaded ones
const FLOOR = P.HILL.y;
const GAP = 0.05;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): about half; else 'high'. */
export function rockLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** @typedef {{ pos: number[], col: number[] }} Buf */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
/** A four-cornered piece (two triangles) with a colour at each corner, wound so that its front looks along `out`. */
function quad(/** @type {Buf} */ B, /** @type {number[][]} */ p, /** @type {THREE.Color[]} */ c, /** @type {number[]} */ out) {
  _a.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
  _b.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
  _c.crossVectors(_a, _b);
  const order = _c.x * out[0] + _c.y * out[1] + _c.z * out[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  for (const i of order) { B.pos.push(p[i][0], p[i][1], p[i][2]); B.col.push(c[i].r, c[i].g, c[i].b); }
}

/**
 * One face of masonry: courses of uneven blocks along a line `(ox, oz)` + `a` * `(ux, uz)`, standing off the wall's face by `off` along `(nx, nz)` (the way the face looks), from `y0` up to `top(a)`.
 * `sc` makes the blocks bigger (LOW). `shade` is how much of the damp and moss this face gets (the shaded faces most).
 */
function courses(/** @type {Buf} */ B, /** @type {{ ox: number, oz: number, ux: number, uz: number, nx: number, nz: number, a0: number, a1: number, y0: number, top: (a: number) => number, off?: number, shade?: number, sc?: number, rowH?: number, seed?: number }} */ f) {
  const { ox, oz, ux, uz, nx, nz, a0, a1, y0, top } = f, off = f.off ?? 0.03, sc = f.sc ?? 1, rowH = (f.rowH ?? 0.52) * sc, seed = f.seed ?? Math.round(ox * 7 + oz * 13);
  const shade = f.shade ?? 0.5;
  const out = [nx, 0, nz], c = new THREE.Color();
  let y = y0, r = 0;
  while (y < Math.max(top(a0), top(a1)) - 0.18 && r < 40) {
    const h = rowH * (0.85 + 0.3 * hash01(seed, r, 3)), yTop = y + h;
    let a = a0 - hash01(seed, r, 4) * 1.1 * sc, n = 0;
    while (a < a1 - 0.05 && n < 80) {
      const len = (0.8 + 0.9 * hash01(seed + n, r, 5)) * sc, b0 = Math.max(a, a0), b1 = Math.min(a + len, a1);
      const k = hash01(seed + n * 3, r, 6), tp = Math.min(top(b0), top(b1)), t1 = Math.min(yTop, tp);
      a += len;
      if (b1 - b0 < 0.22 || t1 - y < 0.16) continue;
      const hole = k < 0.035;
      const m = shade * Math.max(0, 1 - (y - y0) / 1.5) * Math.max(0, Math.min(1, (hash01(seed + n, r, 7) - 0.42) * 2.2)) * 0.55, lich = k > 0.9 && shade < 0.5 ? 0.4 : 0;
      c.copy(STONES[Math.floor(hash01(seed + n, r, 8) * STONES.length)]).multiplyScalar(0.93 + 0.14 * hash01(seed + n, r, 17));
      if (m > 0.05) c.lerp(MOSS, Math.min(0.65, m));
      if (lich) c.lerp(LICHEN, lich);
      const d = 0.03 + 0.045 * hash01(seed + n, r, 9);
      const e = (/** @type {number} */ s) => (hash01(seed + n * 5 + s, r, 10) - 0.5) * 0.045;
      const dm = Math.max(0.78, 1 - 0.1 * Math.max(0, 1 - (y - y0) / 0.9)); // damp near the foot
      const col = (/** @type {number} */ f2) => (hole ? HOLE.clone().multiplyScalar(f2) : c.clone().multiplyScalar(f2 * dm));
      const pt = (/** @type {number} */ aa, /** @type {number} */ yy, /** @type {number} */ depth) => [ox + ux * aa + nx * (off + depth), yy, oz + uz * aa + nz * (off + depth)];
      const dd = hole ? -0.07 : d;
      quad(B, [pt(b0 + GAP / 2, y + GAP / 2, dd - 0.03 + e(1)), pt(b1 - GAP / 2, y + GAP / 2, dd - 0.03 + e(2)), pt(b1 - GAP / 2, t1 - GAP / 2, dd + e(3)), pt(b0 + GAP / 2, t1 - GAP / 2, dd + e(4))], [col(0.8), col(0.82), col(1.1), col(1.07)], out);
    }
    y = yTop;
    r++;
  }
}

/** The flat piece of a floor or a walk: slabs laid across it, each a little tilted, in the colour of old flagstones with the odd green joint. */
function flags(/** @type {Buf} */ B, /** @type {{ x0: number, z0: number, ux: number, uz: number, nx: number, nz: number, len: number, half: number, y: (a: number) => number, seed: number, sc?: number, cols?: number }} */ f) {
  const { x0, z0, ux, uz, nx, nz, len, half, y, seed } = f, sc = f.sc ?? 1.3, cols = f.cols ?? Math.max(1, Math.round(half / 0.7)), w = (2 * half) / cols, c = new THREE.Color();
  for (let j = 0; j < cols; j++) {
    let a = -hash01(seed, j, 11) * 0.8;
    for (let n = 0; a < len && n < 120; n++) {
      const l = (0.8 + 0.8 * hash01(seed + n, j, 12)) * sc, b0 = Math.max(a, 0), b1 = Math.min(a + l, len);
      a += l;
      if (b1 - b0 < 0.2) continue;
      const l0 = -half + j * w + GAP, l1 = -half + (j + 1) * w - GAP;
      c.copy(FLAG[Math.floor(hash01(seed + n, j, 13) * FLAG.length)]).multiplyScalar(0.9 + 0.14 * hash01(seed + n, j, 14));
      if (hash01(seed + n, j, 15) > 0.82) c.lerp(MOSS, 0.25);
      const pt = (/** @type {number} */ aa, /** @type {number} */ ll, /** @type {number} */ s) => [x0 + ux * aa + nx * ll, y(aa) + 0.015 + (hash01(seed + n * 3 + s, j, 16) - 0.5) * 0.02, z0 + uz * aa + nz * ll];
      quad(B, [pt(b0 + GAP, l0, 1), pt(b1 - GAP, l0, 2), pt(b1 - GAP, l1, 3), pt(b0 + GAP, l1, 4)], [c.clone().multiplyScalar(0.94), c.clone().multiplyScalar(0.96), c.clone().multiplyScalar(1.04), c.clone().multiplyScalar(1.02)], [0, 1, 0]);
    }
  }
}

/** A stone fallen from the wall, half sunk in the lawn: an eight-sided lump. */
function stone(/** @type {Buf} */ B, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed, /** @type {THREE.Color} */ c) {
  const g = new THREE.OctahedronGeometry(r, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.8 + 0.4 * hash01(Math.round(p.getX(i) * 9) + seed, Math.round(p.getZ(i) * 9) + Math.round(p.getY(i) * 9), 21);
    p.setXYZ(i, p.getX(i) * k * 1.25, p.getY(i) * k * 0.62, p.getZ(i) * k);
  }
  g.rotateY(hash01(seed, 1, 22) * 6.28);
  g.computeVertexNormals();
  const cc = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const up = p.getY(i) > 0.02 ? 1.08 : 0.82;
    cc.copy(c).multiplyScalar(up);
    if (p.getY(i) < 0.01 && hash01(seed, i, 23) > 0.3) cc.lerp(MOSS, 0.35);
    B.pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
    B.col.push(cc.r, cc.g, cc.b);
  }
  g.dispose();
}

/** One bark ridge up a trunk: a V of two strips standing proud of it, darker along its crest, wider at the root. `r(ly)` is the trunk's radius at local height `ly`. */
function ridge(/** @type {Buf} */ B, /** @type {number} */ ang, /** @type {number} */ ly0, /** @type {number} */ ly1, /** @type {(ly: number) => number} */ r, /** @type {number} */ s, /** @type {number} */ seed, /** @type {(p: number[]) => number[]} */ move) {
  const sx = Math.sin(ang), cz = Math.cos(ang), step = (2 * Math.PI) / 7, rel = ((ang % step) + step) % step - step / 2, poly = Math.cos(Math.PI / 7) / Math.cos(rel); // the 7-sided trunk's own radius at this angle
  const dark = new THREE.Color(0x4a3220), mid = new THREE.Color(0x6e4d31), light = new THREE.Color(0x8a6844);
  const pt = (/** @type {number} */ ly, /** @type {number} */ lat, /** @type {number} */ bulge) => {
    const rr = r(ly) * poly + bulge, px = sx * rr + cz * lat, pz = cz * rr - sx * lat;
    return move([px, ly, pz]);
  };
  const wd0 = (0.05 + 0.02 * hash01(seed, 1, 31)) * s, wd1 = wd0 * 0.3, bul = (0.022 + 0.018 * hash01(seed, 2, 31)) * s, out = [sx, 0, cz];
  const lean = 0;
  const A = [pt(ly0, -wd0, -0.005 * s), pt(ly0, 0, bul * 1.3), pt(ly0, wd0, -0.005 * s)], T = [pt(ly1, -wd1 + lean, -0.005 * s), pt(ly1, lean, bul * 0.15), pt(ly1, wd1 + lean, -0.005 * s)];
  quad(B, [A[0], A[1], T[1], T[0]], [mid, dark, dark, mid], out);
  quad(B, [A[1], A[2], T[2], T[1]], [dark, light, light, dark], out);
}

/** A tree's bark: six ridges of different heights round the trunk (the same trunk as castlehillparts.js's `tree`: radius 0.32 s at the foot, 0.2 s at 2.4 s up, tilted by hash01 of its place). */
function bark(/** @type {Buf} */ B, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s) {
  const roll = (hash01(x, z, 7) - 0.5) * 0.12, cr = Math.cos(roll), sr = Math.sin(roll);
  const move = (/** @type {number[]} */ p) => [x + p[0] * cr - p[1] * sr, y + 1.2 * s + p[0] * sr + p[1] * cr, z + p[2]];
  const r = (/** @type {number} */ ly) => 0.26 * s - 0.05 * ly;
  for (let k = 0; k < 6; k++) {
    const ang = (k * 2 * Math.PI) / 6 + (hash01(x + k, z, 32) - 0.5) * 0.4, lo = -1.2 * s - 0.01, hi = lo + (1.2 + 1.2 * hash01(x + k, z, 34)) * s;
    ridge(B, ang, lo, Math.min(hi, 1.1 * s), r, s, Math.round(x * 31 + z * 17 + k), move);
  }
}

/** Where the fallen stones lie: a handful along the outer feet of the walls, off every path and collider, on the hill's flat top. */
export function stonePlan() {
  const R = P.WALL.ring, out = /** @type {{ x: number, z: number, r: number, c: number }[]} */ ([]), cols = P.castleHillColliders();
  const edges = [[R.minX, R.maxX, R.maxZ + 0.15, 0, 1], [R.minX, R.maxX, R.minZ - 0.15, 0, -1], [R.minZ, R.maxZ, R.minX - 0.15, -1, 0], [R.minZ, R.maxZ, R.maxX + 0.15, 1, 0]];
  edges.forEach(([lo, hi, at, nx, nz], e) => {
    for (let t = lo + 1.2; t < hi - 0.5; t += 1.9 + hash01(e, t, 41) * 1.6) {
      const q = 0.25 + hash01(e, t, 42) * 0.55, x = nx ? at + nx * q : t, z = nx ? t : at + nz * q;
      if (Math.abs(x) < 4 && nz > 0) continue; // clear of the gate and its passage
      const T = P.BELL_TOWER, S = P.BROKEN_CORNER;
      if (Math.abs(x - T.x) < T.size / 2 + 0.8 && Math.abs(z - T.z) < T.size / 2 + 0.8) continue; // the Bell Tower's own foot
      if (Math.hypot(x - S.x, z - S.z) < P.STUMP_R + 1.5) continue; // the broken corner's stump
      if ([P.NOOK_GATE, P.NOOK_LOOKOUT].some((n) => Math.abs(x - n.x) < n.size / 2 + 0.8 && Math.abs(z - n.z) < n.size / 2 + 0.8)) continue;
      if (hash01(t, e, 43) < 0.45 || P.pathGap(x, z) < 0.3 || cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7)) continue;
      out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: 0.2 + 0.2 * hash01(t, e, 44), c: Math.floor(hash01(t, e, 45) * STONES.length) });
    }
  });
  return out;
}

/** Every piece of the wall that gets faced, as plain numbers; see `rockGeometry`. */
function* wallFaces(/** @type {Level} */ level, /** @type {number} */ sc) {
  const T = P.HILL.y, W = P.WALL, Z = 2; // Z: the gate piers' middle (castlehillparts.js's gate())
  for (const p of P.castlePieces()) {
    const dx = p.x1 - p.x0, dz = p.z1 - p.z0, len = Math.hypot(dx, dz), ux = dx / (len || 1), uz = dz / (len || 1), w = p.width, sloped = p.y0 !== p.y1, open = p.open ?? '';
    const lineY = (/** @type {number} */ a) => p.y0 + ((p.y1 - p.y0) * a) / (len || 1);
    const stepY = (/** @type {number} */ a) => { const n = Math.max(1, Math.round(len / 0.5)); return p.y0 + ((p.y1 - p.y0) * (Math.min(n - 1, Math.floor(a / (len / n))) + 0.5)) / n; };
    const surf = p.kind === 'stair' ? stepY : lineY;
    const south = p.z0 === W.ring.maxZ - 1 && p.z1 === p.z0 && p.kind === 'wall'; // the south wall's two halves start under the gate piers
    for (const s of [-1, 1]) {
      const nx = -uz * s, nz = ux * s;
      const faces = nx * ((p.x0 + p.x1) / 2) + nz * ((p.z0 + p.z1) / 2 + 13) > 0; // looking away from the courtyard's middle (0, -13)
      if (level === 'low' && !faces) continue;
      if (p.kind === 'floor' && (open.includes('n') && nz < -0.5 || open.includes('s') && nz > 0.5 || open.includes('w') && nx < -0.5 || open.includes('e') && nx > 0.5)) continue;
      if (p.kind === 'stair' && faces) continue; // a stair's side looking into the courtyard is faced; its far side is the wall's own
      const ox = p.x0 + nx * (w / 2 + 0.01), oz = p.z0 + nz * (w / 2 + 0.01), shade = nx * SUN.x + nz * SUN.z < 0 ? 1 : 0.25;
      yield { ox, oz, ux, uz, nx, nz, a0: south ? 1.0 : 0, a1: len, y0: T, top: (/** @type {number} */ a) => surf(a) - 0.1, shade, seed: Math.round(p.x0 * 5 + p.z0 * 11 + s * 3) };
      if (p.kind === 'wall' && !sloped && (faces || level === 'high')) { // the parapet's two courses over the walk's lip: on the outer side, and (high) the walk's own side
        const inset = faces ? 0 : 0.3, k = faces ? 1 : -1;
        yield { ox: p.x0 + nx * (w / 2 + 0.01 - inset), oz: p.z0 + nz * (w / 2 + 0.01 - inset), ux, uz, nx: nx * k, nz: nz * k, a0: south ? 1.0 : 0, a1: len, y0: p.y0 + 0.13, top: () => p.y0 + P.WALL.parapetH, rowH: 0.7, shade: shade * 0.3, seed: Math.round(p.x0 * 9 + p.z0 * 7 + s) };
      }
    }
  }
  // the gate piers: below the arch's spring on their inner halves, the whole height on their outer halves, and the one course of the lintel over the arch
  for (const s of [-1, 1]) for (const [z, nz] of [[Z + 1.1, 1], [Z - 1.1, -1]]) {
    const x0 = s > 0 ? 1.5 : -2.5;
    const base = { ox: x0, oz: z + nz * 0.01, ux: 1, uz: 0, nx: 0, nz, y0: T, shade: nz > 0 ? 1 : 0.25, seed: Math.round(s * 31 + z * 7) };
    yield { ...base, a0: s > 0 ? 0 : 0.5, a1: s > 0 ? 0.5 : 1, top: () => 7.2 }; // the inner halves
    yield { ...base, a0: s > 0 ? 0.5 : 0, a1: s > 0 ? 1 : 0.5, top: () => P.WALL.y }; // the outer halves
  }
  for (const [z, nz] of [[Z + 1.1, 1], [Z - 1.1, -1]]) yield { ox: -2.45, oz: z + nz * 0.01, ux: 1, uz: 0, nx: 0, nz, a0: 0, a1: 4.9, y0: P.WALL.y + 0.5, top: () => P.WALL.y + 1, shade: nz > 0 ? 1 : 0.25, rowH: 0.4, seed: Math.round(z * 13) };
  void sc;
}

/** The merged geometry: vertex colours, no index, flat-shaded by its own triangles. */
export function rockGeometry(/** @type {Level} */ level = 'high', /** @type {readonly string[]} */ parts = ['faces', 'flags', 'stones', 'bark']) {
  /** @type {Buf} */ const B = { pos: [], col: [] };
  if (level === 'lite') return new THREE.BufferGeometry();
  const sc = level === 'low' ? 2.2 : 1.6;
  if (parts.includes('faces')) for (const f of wallFaces(level, sc)) courses(B, { ...f, sc });
  if (level === 'high' && parts.includes('flags')) {
    for (const p of P.castlePieces()) {
      if (p.kind === 'stair') continue;
      const dx = p.x1 - p.x0, dz = p.z1 - p.z0, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len, inset = p.kind === 'wall' ? 0 : 0.35, half = p.kind === 'wall' ? 0.7 : p.width / 2 - inset;
      if (p.kind === 'wall') flags(B, { x0: p.x0, z0: p.z0, ux, uz, nx: -uz, nz: ux, len, half, y: (a) => p.y0 + ((p.y1 - p.y0) * a) / len + 0.12, seed: Math.round(p.x0 * 3 + p.z0 * 5), cols: 2 });
      else flags(B, { x0: p.x0 + ux * inset, z0: p.z0 + uz * inset, ux, uz, nx: -uz, nz: ux, len: len - 2 * inset, half, y: () => p.y0 + 0.12, seed: Math.round(p.x0 * 3 + p.z0 * 5 + 1), sc: 1.4, cols: Math.max(2, Math.round(half / 0.9)) });
    }
  }
  if (parts.includes('stones')) for (const s of stonePlan()) stone(B, s.x, P.HILL.y + s.r * 0.15, s.z, s.r, Math.round(s.x * 10 + s.z * 7), STONES[s.c]);
  if (level === 'high' && parts.includes('bark')) {
    const A = P.APPLE_TREE;
    bark(B, A.x, P.HILL.y, A.z, A.s);
    for (const t of P.meadowTrees()) bark(B, t.x, 0, t.z, t.s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Adds the stone and bark to the life object (castlehilllife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing.
 * @template {{ group: THREE.Object3D, dispose: () => void }} L
 */
export function addRockAndBark(/** @type {L} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const level = rockLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const geo = rockGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'castlehill:rock';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const parent = life.group;
  parent.add(mesh);
  let done = false;
  return {
    ...life,
    rock: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      parent.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
