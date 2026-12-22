// =============================================================================
// SILVERLEAF BEAUTY PASS: THE GROUND (2026-12-22). Lives in the lazy stage (silverleafstageb.js); nothing here is in the start-up chunk. The hill was one flat green-cream colour with a soft path;
// this gives it a skin, in three layers, none of which moves, none of which is solid, and none of which draws a random number at run time (a seeded stream and hash01 only):
//   1. COLOUR across the hill (free: it re-tints the ground mesh's own vertex colours): drier gold and greener turf in patches, bare red-brown earth where feet have been, a packed darker edge to each
//      path, olive-leaf duff under every olive tree, a cooler shade at the foot of the east rock. The paved places (quay, court, garden, stage) only weather a little.
//   2. A PAINTED TILE on the ground and the tiers (no new triangle, no new draw): dry grass blades, soil crumbs, small pale limestone pebbles with a shadow side, fallen silver olive leaves. One 4 m tile,
//      its marks wrapped so it repeats without a seam; the patches of layer 1 hide the repeat.
//   3. TWO small instanced-style meshes (merged, vertex-coloured, no collider, no light): TUFTS of dry feather grass (nine tapered blades each, gold at the tip) crowding the path edges and the grove floor,
//      and STONES of pale limestone (a dozen faces each, half buried) kicked to the path edges and lying in the grass. Both clear of the paths, the colliders, the story spots and the places that are paved.
// The plants and stone are the ones of a dry Mediterranean hillside: feather grass and wild oat, limestone, olive leaf litter. Reduced motion: nothing moves, so the still frame is the same frame.
// LOW (rung 3, 4) draws half the tufts and stones and a quarter-size tile; LITE (rung 5 and below) draws none of them and no tile, only the free colour.
// =============================================================================
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import { tierRung } from '../render/textures.js';
import * as P from './silverleafplan.js';
import * as H from './silverleafheight.js';
import { SPOTS } from '../placestory/silverleaf/beats.js';

export const GROUND_DETAIL = Object.freeze({ tufts: 120, stones: 80, bladesPerTuft: 12, trisPerStone: 12, tile: 4, seed: 0x5117e1ea, triCap: 2500, draws: 2 });
/** The share of the tufts and stones a rung draws: all on the upper rungs, half on LOW (3, 4), none on LITE (5 and below that). Pure. */
export const detailShare = (/** @type {number} */ rung) => (rung >= 5 ? 0 : rung >= 3 ? 0.5 : 1);

const B = P.GREECE_BOUNDS;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const SPOT_LIST = Object.values(SPOTS).flatMap((p) => (Array.isArray(p) ? p.map((q) => (Array.isArray(q) ? { x: q[0], z: q[1] } : q)) : [p])).filter((p) => p && typeof p.x === 'number');

/** Value noise in (x, z) at a cell size, 0..1, smooth. Pure. */
export function vnoise(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ cell, /** @type {number} */ salt) {
  const u = x / cell, v = z / cell, i = Math.floor(u), j = Math.floor(v);
  const fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const a = hash01(i, j, salt), b = hash01(i + 1, j, salt), c = hash01(i, j + 1, salt), d = hash01(i + 1, j + 1, salt);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}
const inRect = (/** @type {{ x0: number, x1: number, z0: number, z1: number }} */ r, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
/** Is (x, z) paved or built (quay, court, garden, yard, stage, cove, hamlet) rather than open hill? Pure. */
export function isPaved(/** @type {number} */ x, /** @type {number} */ z) {
  return z > P.QUAY.z0 - 1 || inRect(P.COURT, x, z, 1.5) || inRect(P.MAZE, x, z, 1.5) || inRect(P.TUMBLE_YARD, x, z, 1.5) || inRect(P.OVERLOOK, x, z, 1.5)
    || Math.hypot(x - H.BOWL.x, z - H.BOWL.z) < H.BOWL_R1 + 2.5 || Math.hypot(x - P.COVE.x, z - P.COVE.z) < P.COVE.r + 2 || (x > 18 && z > 18);
}

/** Re-tint the ground's vertex colours (a Float32 colour attribute over the position attribute) in place. Free: no triangle, no draw. */
export function tintGround(/** @type {THREE.BufferGeometry} */ geo) {
  const pos = geo.getAttribute('position'), col = geo.getAttribute('color');
  const olives = P.oliveTrees();
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), z = pos.getZ(k);
    if (x < B.minX - 0.5 || x > B.maxX + 0.5 || z < B.minZ - 0.5 || z > B.maxZ + 0.5) continue; // the far hill keeps its haze colour
    const paved = isPaved(x, z);
    const open = paved ? 0.25 : 1; // the paving only weathers
    const gap = P.pathGap(x, z);
    const dry = vnoise(x, z, 7, 11) * 0.65 + vnoise(x, z, 2.6, 12) * 0.35; // 0 green .. 1 dry gold
    const earth = smooth(0.62, 0.8, vnoise(x + 40, z - 15, 4.2, 13)) * (1 - smooth(0.4, 1.8, gap)) * 0.9 + smooth(0.74, 0.9, vnoise(x - 9, z + 31, 3, 14)) * 0.55; // bare earth: where feet go, and a few scuffs
    let r = 1, g = 1, b = 1;
    // dry gold and living green
    const tone = (dry - 0.5) * 0.34 * open;
    r += tone * 0.45; g += tone * 0.2; b -= tone * 0.6;
    // bare red-brown earth
    const e = earth * open * (gap > 0 ? 1 : 0.35);
    r += (0.9 - 1) * e * 0.9; g += (0.74 - 1) * e * 0.9; b += (0.6 - 1) * e * 0.9;
    // the packed, darker edge of a path and a soft light crown of its middle
    const edge = smooth(-0.9, -0.1, gap) * (1 - smooth(0, 0.7, gap)) * open;
    r *= 1 - 0.1 * edge; g *= 1 - 0.13 * edge; b *= 1 - 0.18 * edge;
    const crown = (1 - smooth(-1.6, -0.5, gap)) * (gap < 0 ? 1 : 0) * open;
    r += 0.025 * crown; g += 0.02 * crown; b += 0.005 * crown;
    // silver olive leaf duff under every olive
    let duff = 0;
    for (const t of olives) duff = Math.max(duff, 1 - smooth(0.8 * t.s, 2.1 * t.s, Math.hypot(x - t.x, z - t.z)));
    duff *= open;
    r *= 1 - 0.14 * duff; g *= 1 - 0.1 * duff; b *= 1 - 0.1 * duff;
    // the foot of the east rock face stays cool and a little grey
    const rock = smooth(B.maxX - 7, B.maxX, x) * open;
    r *= 1 - 0.05 * rock; b *= 1 + 0.03 * rock;
    // one fine mottle, a stride across
    const m = 1 + (vnoise(x, z, 1.1, 15) - 0.5) * 0.09;
    col.setXYZ(k, clamp01(col.getX(k) * r * m), clamp01(col.getY(k) * g * m), clamp01(col.getZ(k) * b * m));
  }
  col.needsUpdate = true;
  const wild = new Float32Array(pos.count); // how much of the painted tile shows: all on the open hill, a little grit on the paving
  for (let k = 0; k < pos.count; k++) wild[k] = (isPaved(pos.getX(k), pos.getZ(k)) ? 0.3 : 1) * (0.06 + 0.94 * smooth(0.3, 1.9, P.pathGap(pos.getX(k), pos.getZ(k)))); // and off every path: the path is the clearest strip
  geo.setAttribute('wild', new THREE.BufferAttribute(wild, 1));
}

/** Let the tile fade out where a vertex says so (the 'wild' attribute): a map on a ground whose paving must not look like hay. */
function fadeTileOnPaving(/** @type {THREE.MeshStandardMaterial} */ mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float wild;\nvarying float vWild;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWild = wild;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWild;').replace('#include <map_fragment>', '#ifdef USE_MAP\n\tvec4 sampledDiffuseColor = texture2D( map, vMapUv );\n\tsampledDiffuseColor.rgb = mix( vec3( 0.95 ), sampledDiffuseColor.rgb, vWild );\n\tdiffuseColor *= sampledDiffuseColor;\n#endif');
  };
  mat.customProgramCacheKey = () => 'silverleaf-ground-tile';
}

/** @typedef {{ x: number, z: number, s: number, a: number, k: number }} Spot */
/**
 * Where the tufts and the stones go: seeded, the same every walk, on the open hill only, clear of every path, collider, story spot and paved place. `share` thins them (1 all, 0.5 half, 0 none). Pure.
 * @param {number} [share]
 * @returns {{ tufts: Spot[], stones: Spot[] }}
 */
export function groundSpots(share = 1) {
  if (share <= 0) return { tufts: [], stones: [] };
  const rnd = mulberry32(GROUND_DETAIL.seed);
  const solid = P.greeceColliders();
  const ok = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ clear, /** @type {number} */ minGap) => {
    if (x < -42 || x > 42 || z < -19 || z > 31 || isPaved(x, z) || P.pathGap(x, z) < minGap) return false;
    if (solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + clear)) return false;
    if (SPOT_LIST.some((p) => Math.hypot(x - p.x, z - p.z) < 2)) return false;
    return !P.GREECE_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 2);
  };
  /** @type {Spot[]} */ const tufts = [], stones = [];
  for (let i = 0; i < 6000 && tufts.length < GROUND_DETAIL.tufts; i++) {
    const x = B.minX + rnd() * (B.maxX - B.minX), z = -19 + rnd() * 50, gap = P.pathGap(x, z), take = rnd(), s = 0.8 + rnd() * 0.6, a = rnd() * 6.283, k = rnd();
    const want = gap < 2.6 ? 0.9 : P.zoneAt(x, z) === 'grove' ? 0.7 : 0.22; // crowding the path edges and the grove floor, a few out on the open hill
    if (take < want && ok(x, z, 0.35, 0.45)) tufts.push({ x, z, s, a, k });
  }
  for (let i = 0; i < 6000 && stones.length < GROUND_DETAIL.stones; i++) {
    const x = B.minX + rnd() * (B.maxX - B.minX), z = -19 + rnd() * 50, gap = P.pathGap(x, z), take = rnd(), s = 0.7 + rnd() * rnd() * 1.5, a = rnd() * 6.283, k = rnd();
    const want = gap < 2 ? 0.95 : 0.12; // kicked to the path edges, a few lying in the grass
    if (take < want && ok(x, z, 0.25 + 0.2 * s, 0.3 + 0.25 * s)) stones.push({ x, z, s, a, k });
  }
  const thin = (/** @type {Spot[]} */ l) => (share >= 1 ? l : l.filter((_, i) => i % 2 === 0)); // every other one: the same ones every walk
  return { tufts: thin(tufts), stones: thin(stones) };
}

const _c = new THREE.Color();
/** One merged, vertex-coloured, flat-lit mesh from a list of triangles [ax,ay,az, bx,by,bz, cx,cy,cz] and their per-vertex colours; normals are given or the face's. */
function trisMesh(/** @type {number[]} */ p, /** @type {number[]} */ c, /** @type {number[]} */ n, /** @type {string} */ name, /** @type {THREE.Material} */ mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  if (n.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); else g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.receiveShadow = true;
  Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return m;
}

const TIP = [0xd9c682, 0xe3d49a, 0xc4b46c, 0xaebb74];
const BASE = [0x6e6a3a, 0x7a6e3e, 0x5f6a3a];
/** The tufts' mesh data: nine tapered blades each, leaning outward, dark at the root and gold at the tip, lit from above (up normals, so no blade has a black back). */
export function tuftData(/** @type {Spot[]} */ list) {
  /** @type {number[]} */ const p = [], /** @type {number[]} */ c = [], /** @type {number[]} */ n = [];
  for (const t of list) {
    const y0 = H.greeceY(t.x, t.z) - 0.02;
    const tip = TIP[Math.floor(t.k * TIP.length) % TIP.length], root = BASE[Math.floor(t.k * 97) % BASE.length];
    for (let j = 0; j < GROUND_DETAIL.bladesPerTuft; j++) {
      const a = t.a + (j / GROUND_DETAIL.bladesPerTuft) * 6.283 + (hash01(t.x + j, t.z, 3) - 0.5) * 0.6;
      const h = (0.4 + 0.34 * hash01(t.x, t.z + j, 4)) * t.s, lean = (0.1 + 0.2 * hash01(t.x + j, t.z - j, 5)) * t.s, w = 0.03 * t.s;
      const dx = Math.cos(a), dz = Math.sin(a), bx = t.x + dx * 0.04 * t.s, bz = t.z + dz * 0.04 * t.s;
      p.push(bx - dz * w, y0, bz + dx * w, bx + dz * w, y0, bz - dx * w, bx + dx * lean, y0 + h, bz + dz * lean);
      const lo = _c.setHex(root), tp = new THREE.Color(tip).multiplyScalar(0.88 + 0.2 * hash01(t.x, t.z, 6 + j));
      c.push(lo.r, lo.g, lo.b, lo.r, lo.g, lo.b, tp.r, tp.g, tp.b);
      n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
  }
  return { p, c, n };
}

const ROCK = [0xa89c84, 0x978c76, 0x8a806b, 0xb3a58a];
/** The stones' mesh data: a low dome of twelve faces (an apex, a ring of four near the top, a ring of four at the foot), jittered and squashed, half buried; lighter on top, warmer in the lee. */
export function stoneData(/** @type {Spot[]} */ list) {
  /** @type {number[]} */ const p = [], /** @type {number[]} */ c = [];
  for (const t of list) {
    const r = 0.16 * t.s * (1 + 0.5 * hash01(t.x, t.z, 21)), y0 = H.greeceY(t.x, t.z) - 0.35 * r;
    const flat = 0.8 + 0.35 * hash01(t.x, t.z, 22), stretch = 1 + 0.5 * hash01(t.x, t.z, 23), ca = Math.cos(t.a), sa = Math.sin(t.a);
    const at = (/** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz) => {
      const sx = lx * stretch * r, sz = lz * r;
      return [t.x + sx * ca - sz * sa, y0 + ly * r * flat, t.z + sx * sa + sz * ca];
    };
    const j = (/** @type {number} */ i) => 0.78 + 0.4 * hash01(t.x + i, t.z, 24);
    const ring = (/** @type {number} */ rad, /** @type {number} */ y, /** @type {number} */ off, /** @type {number} */ salt) => [0, 1, 2, 3].map((i) => at(Math.cos(1.5708 * i + off) * rad * j(i + salt), y * j(i + salt + 9), Math.sin(1.5708 * i + off) * rad * j(i + salt + 4)));
    const apex = at(0.2, 1.0, 0.1), top = ring(0.95, 0.78, 0.3, 0), foot = ring(1.2, -0.25, 0.1, 20);
    const base = new THREE.Color(ROCK[Math.floor(t.k * 31) % ROCK.length]);
    const shade = (/** @type {number[]} */ v) => { const f = 0.6 + 0.36 * clamp01((v[1] - y0) / (1.2 * r * flat)); return [base.r * f, base.g * f, base.b * f]; };
    /** @param {number[]} a @param {number[]} b @param {number[]} d */
    const tri = (a, b, d) => { p.push(...a, ...b, ...d); c.push(...shade(a), ...shade(b), ...shade(d)); };
    for (let i = 0; i < 4; i++) {
      const i2 = (i + 1) % 4;
      tri(apex, top[i2], top[i]);
      tri(top[i], top[i2], foot[i2]);
      tri(top[i], foot[i2], foot[i]);
    }
  }
  return { p, c, n: /** @type {number[]} */ ([]) };
}

/** Paint the 4 m tile (size px square): dry blades, soil crumbs, limestone pebbles with a shadow side, fallen silver olive leaves. Wrapped, so it repeats without a seam. */
export function paintTile(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ size) {
  const k = size / 512, rnd = mulberry32(0x7117e);
  const wrap = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {(x: number, y: number) => void} */ fn) => {
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { const X = x + ox, Y = y + oy; if (X > -r && X < size + r && Y > -r && Y < size + r) fn(X, Y); }
  };
  ctx.fillStyle = '#fbf8ee';
  ctx.fillRect(0, 0, size, size);
  const blob = (/** @type {number} */ n, /** @type {string[]} */ cols, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ al) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * size, y = rnd() * size, r = (r0 + rnd() * (r1 - r0)) * k, col = cols[Math.floor(rnd() * cols.length)], rot = rnd() * 3, sq = 0.5 + rnd() * 0.5;
      wrap(x, y, r, (X, Y) => { ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(X, Y, r, r * sq, rot, 0, 6.283); ctx.fill(); });
    }
  };
  blob(46, ['#d8c9a0', '#c9d0a2', '#e4d3b0', '#bfb48c'], 30, 95, 0.1);
  blob(26, ['#a99a72', '#8f9a68'], 14, 40, 0.1);
  // soil crumbs
  for (let i = 0; i < 700; i++) {
    const x = rnd() * size, y = rnd() * size, r = (0.8 + rnd() * 1.8) * k;
    wrap(x, y, r, (X, Y) => { ctx.globalAlpha = 0.28 + rnd() * 0.25; ctx.fillStyle = rnd() < 0.7 ? '#6e5a40' : '#9a7c58'; ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.283); ctx.fill(); });
  }
  // dry grass blades, mostly standing, some lying
  for (let i = 0; i < 2200; i++) {
    const x = rnd() * size, y = rnd() * size, len = (8 + rnd() * 20) * k, ang = (rnd() < 0.75 ? -1.57 + (rnd() - 0.5) * 1.1 : rnd() * 6.283), q = rnd();
    const col = q < 0.4 ? '#7d7446' : q < 0.7 ? '#fff6c8' : q < 0.88 ? '#9a8a52' : '#8d9a5e';
    wrap(x, y, len, (X, Y) => {
      ctx.globalAlpha = 0.28 + rnd() * 0.3; ctx.strokeStyle = col; ctx.lineWidth = (0.9 + rnd() * 0.8) * k;
      ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(X + Math.cos(ang) * len * 0.5 + 2 * k, Y + Math.sin(ang) * len * 0.5, X + Math.cos(ang) * len, Y + Math.sin(ang) * len); ctx.stroke();
    });
  }
  // fallen olive leaves: narrow, silver on top, a pale midrib
  for (let i = 0; i < 190; i++) {
    const x = rnd() * size, y = rnd() * size, rx = (4 + rnd() * 3.5) * k, ry = (1.2 + rnd() * 0.8) * k, rot = rnd() * 3.14, q = rnd();
    const col = q < 0.5 ? '#aab08a' : q < 0.8 ? '#8f9a74' : '#8a6c48';
    wrap(x, y, rx, (X, Y) => {
      ctx.globalAlpha = 0.8; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(X, Y, rx, ry, rot, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.strokeStyle = '#e8e4cc'; ctx.lineWidth = 0.5 * k; ctx.beginPath(); ctx.moveTo(X - Math.cos(rot) * rx, Y - Math.sin(rot) * rx); ctx.lineTo(X + Math.cos(rot) * rx, Y + Math.sin(rot) * rx); ctx.stroke();
    });
  }
  // limestone pebbles: a shadow side, a pale body, a bright chip
  for (let i = 0; i < 150; i++) {
    const x = rnd() * size, y = rnd() * size, r = (2 + rnd() * rnd() * 6) * k, rot = rnd() * 3, q = rnd();
    const col = q < 0.6 ? '#ece5d0' : q < 0.85 ? '#d3c8ae' : '#cdae8a';
    wrap(x, y, r * 2, (X, Y) => {
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#4a4032'; ctx.beginPath(); ctx.ellipse(X + 1.4 * k, Y + 1.6 * k, r * 1.1, r * 0.8, rot, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.95; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(X, Y, r, r * 0.75, rot, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.6; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(X - r * 0.25, Y - r * 0.25, r * 0.4, r * 0.25, rot, 0, 6.283); ctx.fill();
    });
  }
  ctx.globalAlpha = 1;
}

/** The painted tile as a repeating texture over the ground's 260 m uv: one tile every GROUND_DETAIL.tile metres. Null with no document (a headless test). */
export function groundTile(/** @type {number} */ size) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  paintTile(ctx, size);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(260 / GROUND_DETAIL.tile, 260 / GROUND_DETAIL.tile);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Dress the hill: the colour, the tile and the two small meshes. Call after the ground meshes are in the scene. `rung` is the quality rung (default: the one the walk set). */
export function dressGround(/** @type {THREE.Scene} */ scene, rung = tierRung) {
  const share = detailShare(rung);
  const land = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('silverleaf:ground'));
  const tiers = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('silverleaf:tiers'));
  if (land) tintGround(land.geometry);
  if (tiers) tintGround(tiers.geometry);
  if (share <= 0) return;
  const tex = groundTile(share < 1 ? 256 : 512);
  if (tex) for (const m of [land, tiers]) if (m) { const mat = /** @type {THREE.MeshStandardMaterial} */ (m.material); mat.map = tex; fadeTileOnPaving(mat); mat.needsUpdate = true; }
  const { tufts, stones } = groundSpots(share);
  const grass = tuftData(tufts), rock = stoneData(stones);
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true });
  const a = trisMesh(grass.p, grass.c, grass.n, 'silverleaf:tufts', tm);
  const b = trisMesh(rock.p, rock.c, rock.n, 'silverleaf:stones', sm);
  a.receiveShadow = false;
  scene.add(a, b);
}
