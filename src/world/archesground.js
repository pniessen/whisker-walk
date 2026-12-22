// ARCHES beauty pass: the GROUND. The red desert floor was one smooth sheet with soft pale paths. This adds what a real sandstone flat has underneath a child's feet, in two merged meshes (no light, no collider):
//   - wind-ripple sand drifts: pale sandy lenses with real ridges (the long crests run across the prevailing wind, so every drift lines up the same way, as they do), fading into the floor at their rims;
//   - desert pavement: a dark patch of lag gravel (rounded ironstone, buff sandstone chips and the odd quartz pebble, one cobble in each) where the wind took the fine sand away;
//   - worn path edges: chips of stone along both sides of the slickrock lines, where the sand is swept off the middle;
//   - cracked mud: the nine dry potholes are paved with curling mud flakes (a real playa and pothole floor does this as it dries).
// All of it is plain geometry from hash01 and one seeded stream (archesplan.js), laid clear of the paths, the colliders, the points of interest, the gardens, the bowl and the landing; nothing moves, so reduced motion is the same still
// frame. A low tier draws about half of it, the lite or bare tier none (applyGroundTier, called from the life's start). 2 draw calls, about 2,400 triangles.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';
import * as P from './archesplan.js';

export const GROUND_BEAUTY = Object.freeze({ ripples: 8, pavements: 9, edgeChips: 18, flakesPerHole: 4, spacing: 7, reach: 10, wind: 0.55, wavelength: 1, crest: 0.07 });
const _c = new THREE.Color(), _d = new THREE.Color(), _e = new THREE.Color();
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const GROUND_TONE = P.LOOK.rock;

/** The floor's own colour at world (x, z), read off the ground mesh's vertex colours (bilinear) times its material colour: every patch fades to exactly this, so no edge shows. Set by drawGroundBeauty. */
let toneAt = (/** @type {number} */ _x, /** @type {number} */ _z, /** @type {THREE.Color} */ out) => out.setHex(GROUND_TONE).multiplyScalar(0.96);
function groundToneFrom(/** @type {THREE.Scene} */ scene) {
  const m = /** @type {THREE.Mesh<THREE.PlaneGeometry> | undefined} */ (scene.children.find((c) => c.userData.ground === true));
  const col = m?.geometry?.attributes?.color;
  if (!m || !col) return;
  const { width, height, widthSegments: ws, heightSegments: hs } = m.geometry.parameters, base = /** @type {THREE.MeshStandardMaterial} */ (m.material).color;
  toneAt = (x, z, out) => {
    const fx = Math.min(ws - 1e-6, Math.max(0, (x + width / 2) / (width / ws))), fz = Math.min(hs - 1e-6, Math.max(0, (z + height / 2) / (height / hs)));
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, i00 = iz * (ws + 1) + ix, i10 = i00 + 1, i01 = i00 + ws + 1, i11 = i01 + 1;
    const q = (/** @type {number} */ c) => {
      const g = c === 0 ? col.getX.bind(col) : c === 1 ? col.getY.bind(col) : col.getZ.bind(col);
      return (g(i00) * (1 - tx) + g(i10) * tx) * (1 - tz) + (g(i01) * (1 - tx) + g(i11) * tx) * tz;
    };
    return out.setRGB(q(0) * base.r, q(1) * base.g, q(2) * base.b).multiplyScalar(0.96);
  };
}
/** The floor's tone at a vertex of a patch turned `yaw` and moved to (cx, cz), given the vertex's own (x, z) in the patch. */
const toneOfPatch = (/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ yaw, /** @type {number} */ x, /** @type {number} */ z, /** @type {THREE.Color} */ out) => toneAt(cx + x * Math.cos(yaw) + z * Math.sin(yaw), cz - x * Math.sin(yaw) + z * Math.cos(yaw), out);

/** Where a patch of radius `r` may lie: inside the bounds, off every path, collider, point of interest, garden, the bowl and the landing. Built once per draw. */
function makeRoom(pathPad = 0.25) {
  const B = P.ARCHES_BOUNDS, cols = P.archesColliders(), gardens = P.CRUST_GARDENS, pois = P.ARCHES_POIS;
  return (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => {
    if (x < B.minX + 2 + r || x > B.maxX - 2 - r || z < B.minZ + 2 + r || z > B.maxZ - 2 - r) return false;
    if (P.pathGap(x, z) < r + pathPad) return false;
    for (const c of cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r + 0.2) return false;
    for (const p of pois) if (Math.hypot(x - p.x, z - p.z) < r + 1.5) return false;
    for (const g of gardens) if (Math.hypot(x - g.x, z - g.z) < g.r + r + 1.2) return false;
    if (Math.hypot(x - P.BOWL.x, z - P.BOWL.z) < P.BOWL.across / 2 + 1.5 + r) return false;
    if (Math.hypot(x - P.LANDING.x, z - P.LANDING.z) < 5 + r) return false;
    return true;
  };
}

const ROUTE = (() => { const segs = P.PATHS.flatMap((g) => g.segs.map(([ax, az, bx, bz]) => ({ ax, az, bx, bz, w: g.w, len: Math.hypot(bx - ax, bz - az) }))); return { segs, total: segs.reduce((a, s) => a + s.len, 0) }; })();

/** The sites of the drifts and the pavements: one seeded stream, each beside the route a few metres out (so one is always near the cat), at least `spacing` x 0.4 metres (plus the radii) from the last. Pure. */
export function groundSites() {
  const G = GROUND_BEAUTY, room = makeRoom(), rnd = mulberry32(0x6a17);
  /** @type {{ kind: 'ripple' | 'pavement', x: number, z: number, r: number, yaw: number, len: number, wid: number }[]} */
  const out = [];
  const want = (/** @type {string} */ k) => out.filter((s) => s.kind === k).length;
  for (let i = 0; i < 6000; i++) {
    const kinds = /** @type {const} */ (['ripple', 'pavement']).filter((k) => want(k) < G[k === 'ripple' ? 'ripples' : 'pavements']);
    if (!kinds.length) break;
    const kind = kinds[i % kinds.length];
    const len = kind === 'ripple' ? 4 + rnd() * 1.6 : 2.4 + rnd() * 0.8, wid = kind === 'ripple' ? 2.6 + rnd() * 1 : len * (0.8 + rnd() * 0.2), r = len / 2 + 0.2, yaw = G.wind + (rnd() - 0.5) * 0.5;
    let t = rnd() * ROUTE.total, q = ROUTE.segs[0];
    for (const s of ROUTE.segs) { if (t <= s.len) { q = s; break; } t -= s.len; }
    const f = t / q.len, side = rnd() < 0.5 ? -1 : 1, off = q.w / 2 + r + 0.5 + rnd() * 2.5;
    const x = q.ax + (q.bx - q.ax) * f - ((q.bz - q.az) / q.len) * off * side, z = q.az + (q.bz - q.az) * f + ((q.bx - q.ax) / q.len) * off * side;
    if (!room(x, z, r)) continue;
    if (out.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + r + G.spacing * 0.4)) continue;
    out.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r, yaw, len, wid });
  }
  return out;
}

/** One wind-rippled sand drift: a lens of sandy ridges, `len` along the wind and `wid` across, fading to the floor at its rim (height and colour both). Returned non-indexed with position, normal, uv and colour. */
function rippleDrift(/** @type {{ x: number, z: number, yaw: number, len: number, wid: number }} */ s, /** @type {number} */ salt) {
  const G = GROUND_BEAUTY, cols = Math.round((s.len / G.wavelength) * 3), rows = 5;
  const g = new THREE.PlaneGeometry(s.len, s.wid, cols, rows);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), live = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const edge = Math.abs(pos.getX(i)) > s.len / 2 - 1e-4 || Math.abs(pos.getZ(i)) > s.wid / 2 - 1e-4; // the rim stays put; the inner points are shaken a little so the outline is not a rectangle
    const x = pos.getX(i) + (edge ? 0 : (hash01(i, salt, 5) - 0.5) * (s.len / cols) * 0.5), z = pos.getZ(i) + (edge ? 0 : (hash01(i, salt, 6) - 0.5) * (s.wid / rows) * 0.7), u = x / (s.len / 2), v = z / (s.wid / 2);
    pos.setX(i, x); pos.setZ(i, z);
    toneOfPatch(s.x, s.z, s.yaw, x, z, _d);
    const env = clamp01(1 - (u * u + v * v)) ** 0.8;
    live[i] = env > 0 ? 1 : 0;
    const ph = (x / G.wavelength) * Math.PI * 2 + 1.5 * Math.sin(z * 1.3 + salt) + 0.8 * Math.sin(z * 0.45 - salt * 0.7);
    const crest = Math.pow(0.5 + 0.5 * Math.sin(ph), 1.4);
    pos.setY(i, env > 0 ? 0.014 + env * (0.045 + G.crest * crest) : 0.012);
    _c.setHex(0xc4784a).lerp(_e.setHex(0xe9bd86), crest); // the trough in shade, the crest in the sun-baked pale
    _c.lerp(_d, 1 - Math.pow(env, 0.55));
    col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const ix = /** @type {ArrayLike<number>} */ (g.index?.array), keep = /** @type {number[]} */ ([]);
  for (let t = 0; t < ix.length; t += 3) if (live[ix[t]] || live[ix[t + 1]] || live[ix[t + 2]]) keep.push(ix[t], ix[t + 1], ix[t + 2]); // the corners that are all rim are not drawn, so the outline is not a rectangle
  g.setIndex(keep);
  g.rotateY(s.yaw);
  g.translate(s.x, 0, s.z);
  return g.toNonIndexed();
}

/** The dark gravel floor of a pavement: a fan whose middle is dark rust and whose rim is the floor's own tone. */
function pavementPad(/** @type {{ x: number, z: number, len: number }} */ s, /** @type {number} */ salt) {
  const g = new THREE.CircleGeometry(s.len * 0.55, 14);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const rim = Math.hypot(pos.getX(i), pos.getZ(i)) > 0.01;
    if (rim) { const k = 0.85 + 0.3 * hash01(pos.getX(i), pos.getZ(i), salt); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
    pos.setY(i, 0.013);
    toneOfPatch(s.x, s.z, 0, pos.getX(i), pos.getZ(i), _d);
    if (rim) _c.copy(_d); else _c.setHex(0x8a4d34);
    col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.translate(s.x, 0, s.z);
  return g.toNonIndexed();
}

const DARK = [0x74472f, 0x855238, 0x6a3f2c], BUFF = [0xd6a070, 0xdcaa7c, 0xc99565], PALE = [0xcdb48e];
/** A stone: a squashed, jittered octahedron (8 faces, a chip) or icosahedron (20, a cobble), sitting on the floor, faceted. */
function stone(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, /** @type {number} */ hex, cobble = false) {
  const g = cobble ? new THREE.IcosahedronGeometry(r, 0) : new THREE.OctahedronGeometry(r, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.82 + 0.36 * hash01(Math.round(p.getX(i) * 50) + x * 7, Math.round(p.getZ(i) * 50) + z * 7, salt + Math.round(p.getY(i) * 30));
    p.setXYZ(i, p.getX(i) * k * (1 + 0.25 * hash01(salt, 1, 2)), p.getY(i) * k * (cobble ? 0.5 : 0.72), p.getZ(i) * k);
  }
  g.rotateY(hash01(x, z, salt) * Math.PI * 2);
  g.translate(x, r * 0.3, z);
  g.computeVertexNormals();
  return K.paint(g, hex, hash01(x, z, salt + 5) * 2 - 1);
}
const pick = (/** @type {number[]} */ a, /** @type {number} */ h) => a[Math.min(a.length - 1, Math.floor(h * a.length))];

/** The lag stones of a pavement: one cobble and a scatter of chips, mostly ironstone, some buff, now and then a pale pebble. */
function pavementStones(/** @type {{ x: number, z: number, len: number }} */ s, /** @type {number} */ idx, /** @type {(g: THREE.BufferGeometry) => void} */ put) {
  const n = 8;
  for (let k = 0; k < n; k++) {
    const a = hash01(idx, k, 61) * Math.PI * 2, d = Math.sqrt(hash01(idx, k, 62)) * s.len * 0.34, h = hash01(idx, k, 63);
    const hex = k === 0 ? pick(DARK, h) : h < 0.55 ? pick(DARK, h * 1.8) : h < 0.92 ? pick(BUFF, h) : PALE[0];
    const r = k === 0 ? 0.26 + hash01(idx, k, 64) * 0.05 : 0.12 + hash01(idx, k, 64) * 0.1;
    put(stone(s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, r, 700 + idx * 20 + k, hex, k === 0));
  }
}

/** Chips of stone along the edges of the slickrock lines, one side then the other, a little out from the edge, in twos and threes. */
function edgeChips(/** @type {(g: THREE.BufferGeometry) => void} */ put) {
  const room = makeRoom(-0.2), rnd = mulberry32(0x3d91), want = GROUND_BEAUTY.edgeChips;
  const segs = P.PATHS.flatMap((g) => g.segs.map(([ax, az, bx, bz]) => ({ ax, az, bx, bz, w: g.w, len: Math.hypot(bx - ax, bz - az) })));
  const total = segs.reduce((a, s) => a + s.len, 0);
  let made = 0;
  for (let i = 0; i < 900 && made < want; i++) {
    let t = rnd() * total, s = segs[0];
    for (const q of segs) { if (t <= q.len) { s = q; break; } t -= q.len; }
    const f = t / s.len, nx = -(s.bz - s.az) / s.len, nz = (s.bx - s.ax) / s.len, side = rnd() < 0.5 ? -1 : 1, off = s.w / 2 + 0.12 + rnd() * 0.5;
    const x = s.ax + (s.bx - s.ax) * f + nx * off * side, z = s.az + (s.bz - s.az) * f + nz * off * side;
    if (!room(x, z, 0.4)) continue;
    const h = rnd(), r = 0.13 + rnd() * 0.12;
    for (let k = 0; k < 2 && made < want; k++) put(stone(x + k * 0.22 * nz, z - k * 0.22 * nx, k ? r * 0.7 : r, 900 + i * 3 + k, h < 0.45 ? pick(DARK, h * 2.2) : h < 0.9 ? pick(BUFF, h) : PALE[0], h > 0.5 && k === 0)), made++;
  }
}

/** Curling mud flakes across each dry pothole's floor: six-sided plates, dished up a little at the edge, each tilted its own way. */
function mudFlakes(/** @type {(g: THREE.BufferGeometry) => void} */ put) {
  P.potholes().forEach((h, i) => {
    const rho = h.across / 2, placed = /** @type {number[][]} */ ([]);
    for (let k = 0; k < 40 && placed.length < GROUND_BEAUTY.flakesPerHole; k++) {
      const a = hash01(i, k, 71) * Math.PI * 2, d = Math.sqrt(hash01(i, k, 72)) * rho * 0.78, pr = 0.13 + hash01(i, k, 73) * 0.07;
      const x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d;
      if (placed.some((q) => Math.hypot(x - q[0], z - q[1]) < pr + q[2] + 0.03)) continue;
      placed.push([x, z, pr]);
      const g = new THREE.ConeGeometry(pr, 0.035 + hash01(i, k, 74) * 0.03, 6, 1, true);
      g.rotateX((hash01(i, k, 75) - 0.5) * 0.5);
      g.rotateZ((hash01(i, k, 76) - 0.5) * 0.5);
      g.rotateY(hash01(i, k, 77) * Math.PI);
      g.translate(x, 0.05 + hash01(i, k, 78) * 0.012, z);
      g.computeVertexNormals();
      put(K.paint(g, k % 3 ? 0xb98458 : 0xa87650, hash01(i, k, 79) * 2 - 1));
    }
  });
}

/** Everything drawn: the ground relief (ripples, pads, flakes) and the stones (pavement stones and path-edge chips). Two meshes, named for the tests. */
export function drawGroundBeauty(/** @type {import("three").Scene} */ scene) {
  groundToneFrom(scene);
  const M = K.hollowMaterials(), kit = K.createKit('archesground');
  const relief = (/** @type {THREE.BufferGeometry} */ g) => kit.put('relief', M.paint, g, { noCast: true });
  const stones = (/** @type {THREE.BufferGeometry} */ g) => kit.put('stones', M.paint, g, { noCast: true }); // no shadow caster: the walk's caster count stays as it was
  groundSites().forEach((s, i) => {
    if (s.kind === 'ripple') relief(rippleDrift(s, 3 + i * 2.3));
    else { relief(pavementPad(s, 40 + i)); pavementStones(s, i, stones); }
  });
  mudFlakes(relief);
  edgeChips(stones);
  return kit.meshes().map((m) => { m.userData.noCast = true; return m; }); // flat dressing: the walk's shadow sweep leaves it out (the caster count stays as it was)
}

/** How much of the ground detail a tier draws: all, half on the low rung, none on the lite or bare one. */
export function groundShare(/** @type {{ name?: string, rung?: number, shadows?: boolean, bare?: boolean } | null | undefined} */ tier) {
  if (tier && (tier.name === 'lite' || tier.bare === true || tier.shadows === false)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return 0.5;
  return 1;
}

/** Applies a tier to the drawn ground detail: drops it for lite, halves the triangles of each mesh for low (the pieces were laid in a scattered order, so half of each is spread everywhere). */
export function applyGroundTier(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof groundShare>[0]} */ tier) {
  const share = groundShare(tier);
  if (share === 1) return;
  for (const m of scene.children.slice()) {
    if (!m.name.startsWith('archesground:')) continue;
    const mesh = /** @type {THREE.Mesh} */ (m);
    if (share === 0) { scene.remove(mesh); mesh.geometry.dispose(); } else mesh.geometry.setDrawRange(0, Math.floor(mesh.geometry.attributes.position.count * share / 3) * 3);
  }
}
