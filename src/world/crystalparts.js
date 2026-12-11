// =============================================================================
// THE CRYSTAL CAVE: THE DRAWING KIT (milestone C1). The smooth stone floor (one vertex-coloured heightfield, lit from the crystals by colour alone),
// the dome (ONE inside-only lathed mesh), the stalactites (ONE InstancedMesh), the return arch, the rim rocks and pebbles (merged by material) and the
// crystal clusters (emissive vertex colour, one merged mesh per hue so each hue can pulse on its own). The cave's ONE real light is made here, at build,
// at intensity 0 (the advisor's answer 4: never more than one PointLight in the place). No canvas, no Math.random: every number is crystalplan.js's.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './crystalplan.js';
import { BLUE_GREAT, GOLD_GREAT, HEART_GREAT } from './crystalwingplan.js';

export const COL = Object.freeze({
  stone: 0x9a8a9c, stoneDark: 0x6c5a70, stoneLight: 0xc4b4c6, warm: 0xffd9a8, glow: 0xffe0b0, rim: 0x4a3a52,
});

/** @typedef {keyof typeof P.HUE_COLOURS} Hue */
/** @typedef {{ x: number, z: number, s: number, n: number, yaw: number, hue: Hue, great?: boolean }} Cluster */
/** @typedef {ReturnType<typeof createKit>} Kit */
/** @typedef {ReturnType<typeof crystalMaterials>} Mats */
const _c = new THREE.Color();
const _d = new THREE.Color();
const _e = new THREE.Color();

// A soft round dot (a 32 x 32 data texture, no canvas: it works in a test too) so the glints, lamps and motes are round and not square.
/** @type {THREE.DataTexture | null} */ let _dot = null;
export function dotTexture() {
  if (_dot) return _dot;
  const n = 32;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
    const a = r >= 1 ? 0 : (1 - r) ** 1.4;
    const k = (y * n + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = Math.round(255 * a);
  }
  _dot = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  _dot.needsUpdate = true;
  return _dot;
}

// ---- the floor ------------------------------------------------------------------------------------------------------------
function lines(/** @type {number} */ min, /** @type {number} */ max, /** @type {number} */ edge, /** @type {number} */ outer) {
  /** @type {number[]} */ const out = [];
  for (let i = 0; i < outer; i++) out.push(-edge + ((edge + min) * i) / outer);
  for (let v = min; v < max - 1e-6; v += 2) out.push(v);
  for (let i = 0; i <= outer; i++) out.push(max + ((edge - max) * i) / outer);
  return out;
}

const CHAMBER_TONES = Object.freeze([
  { x: -18, z: 4, r: 11, hex: 0xc8929c, k: 0.4 }, // the Rose hall: warm rose stone
  { x: 14, z: -4, r: 10, hex: 0x7f94b4, k: 0.45 }, // the Blue Pool hall: cool blue-grey
  { x: -6, z: -22, r: 10, hex: 0xc8a468, k: 0.42 }, // the Gold Gallery: honey-gold
  { x: 22, z: -22, r: 10, hex: 0x6a4a96, k: 0.5 }, // the Heart room: deep violet
]);
// The stone's tone: a soft mottle, and the light the crystals throw (a pool of their hue on the floor round each cluster, in the vertex colour).
function floorColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number, s: number, hue: Hue, great?: boolean }[]} */ clusters, /** @type {number[] | Float32Array} */ out) {
  _c.setHex(P.CAVE_LOOK.stone);
  _d.setHex(P.CAVE_LOOK.stoneDark);
  const mottle = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.4) * 2) * Math.cos(z * 0.7 + x * 0.1);
  _c.lerp(_d, 0.35 * mottle);
  const grain = Math.sin(x * 2.3 + Math.sin(z * 1.7) * 1.5) * Math.sin(z * 2.1 - x * 0.6); // finer patches, so the stone is not one grey
  _d.setHex(0xb08a8c); // a warm rose-clay patch here and there
  _c.lerp(_d, Math.max(0, grain) * 0.3);
  for (const c of CHAMBER_TONES) { // each hall its own stone: warm rose, cool blue-grey, honey-gold, deep violet
    const d2 = (x - c.x) * (x - c.x) + (z - c.z) * (z - c.z);
    _d.setHex(c.hex);
    _c.lerp(_d, c.k * Math.exp(-d2 / (c.r * c.r)));
  }
  const tone = 0.93 + 0.05 * Math.sin((x + z) * 0.31) + 0.03 * grain;
  let r = _c.r * tone; let g = _c.g * tone; let b = _c.b * tone;
  for (const k of clusters) {
    const d2 = (x - k.x) * (x - k.x) + (z - k.z) * (z - k.z);
    const sh = 1 - 0.28 * Math.exp(-d2 / (k.s * k.s * 0.6)); // the foot of each cluster sits in a little shade
    r *= sh; g *= sh; b *= sh;
    const reach = k.s * 3.2;
    if (d2 > reach * reach) continue;
    const w = 0.42 * (k.great ? 1.5 : 1) * Math.exp(-d2 / (k.s * k.s * 3.2));
    _d.setHex(P.HUE_COLOURS[k.hue]);
    r += (_d.r - r) * w; g += (_d.g - g) * w; b += (_d.b - b) * w;
  }
  out[0] = r; out[1] = g; out[2] = b;
}

export function groundGeometry(clusters = [...P.scatterClusters(), BLUE_GREAT, GOLD_GREAT, HEART_GREAT]) {
  const half = P.GROUND_SIZE / 2;
  const xs = lines(P.CRYSTAL_BOUNDS.minX, P.CRYSTAL_BOUNDS.maxX, half, 3);
  const zs = lines(P.CRYSTAL_BOUNDS.minZ, P.CRYSTAL_BOUNDS.maxZ, half, 4);
  const nx = xs.length;
  const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const index = [];
  const rgb = [0, 0, 0];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const x = xs[i];
      const z = zs[j];
      pos[k * 3] = x; pos[k * 3 + 1] = P.crystalY(x, z); pos[k * 3 + 2] = z;
      floorColour(x, z, clusters, rgb);
      col[k * 3] = rgb[0]; col[k * 3 + 1] = rgb[1]; col[k * 3 + 2] = rgb[2];
    }
  }
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function drawGround() {
  const m = new THREE.Mesh(groundGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, metalness: 0 }));
  m.name = 'crystal:ground';
  m.receiveShadow = true;
  Object.assign(m.userData, { ground: true, noCast: true, noContactShadow: true, noMerge: true });
  return m;
}

// ---- the dome and the stalactites ---------------------------------------------------------------------------------------------
// One lathed shell drawn on its inside only (BackSide): from outside it is not there, so a camera that ever slipped past the wall would see nothing wrong.
export function domeGeometry() {
  const pts = P.DOME_PROFILE.map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 28);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const lo = new THREE.Color(0x4a3458);
  const hi = new THREE.Color(0x7a5a80);
  for (let v = 0; v < pos.count; v++) {
    const y = pos.getY(v);
    _c.copy(lo).lerp(hi, clamp01((y - 4) / 13));
    const a = Math.atan2(pos.getZ(v), pos.getX(v));
    _c.multiplyScalar(0.9 + 0.14 * Math.sin(a * 5 + y * 0.35) * Math.cos(a * 3 - y * 0.2)); // slow patches of lighter and darker rock
    _d.setHex(0xa06a78);
    _c.lerp(_d, 0.32 * clamp01(1 - Math.abs(y - 6) / 5)); // a warm rose band where the wall meets the glow
    const px = pos.getX(v); const pz = pos.getZ(v);
    for (const w of WING_GLOWS) { // each wing tints the wall behind it with its own hue (the walls stay far beyond the walkable edge)
      let da = Math.abs(Math.atan2(pz, px) - Math.atan2(w.z, w.x)); if (da > Math.PI) da = Math.PI * 2 - da;
      _c.lerp(_d.setHex(w.hex), 0.22 * clamp01(1 - da / 0.7) * clamp01(1 - Math.abs(y - 7) / 8));
    }
    col[v * 3] = _c.r; col[v * 3 + 1] = _c.g; col[v * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// where each wing's hue washes the walls and the stalactites nearest it (pool, gold gallery, heart)
const WING_GLOWS = Object.freeze([{ x: 14, z: -4, hex: 0x4a8ad8 }, { x: -12, z: -19.5, hex: 0xc89a48 }, { x: 22, z: -22, hex: 0x9a5ad8 }, { x: -18, z: 4, hex: 0xc8788a }]);
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function drawDome() {
  const m = new THREE.Mesh(domeGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
  m.name = 'crystal:dome';
  m.frustumCulled = false; // its bounding sphere is the whole cave; the camera is always inside it
  Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return m;
}

// One stalactite: a tapered, banded hexagonal spike, 1 m long at scale 1 (root at y 0, tip at y -1; a bulge, then a long taper). The vertex colour carries pale and
// deep bands and the violet-to-rose run; the instance colour tints each one.
export function stalactiteGeometry() {
  const prof = [[0, -1], [0.1, -0.78], [0.3, -0.52], [0.42, -0.28], [0.5, 0]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(prof, 6).toNonIndexed();
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const root = new THREE.Color(0x5a4466);
  const tip = new THREE.Color(0xd8a0b8);
  for (let v = 0; v < pos.count; v++) {
    const y = pos.getY(v);
    _c.copy(root).lerp(tip, clamp01(-y));
    _c.multiplyScalar(0.8 + 0.3 * (0.5 + 0.5 * Math.sin(y * 17))); // soft bands down its length
    col[v * 3] = _c.r; col[v * 3 + 1] = _c.g; col[v * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function drawStalactites() {
  const list = P.scatterStalactites();
  const mesh = new THREE.InstancedMesh(stalactiteGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), list.length);
  mesh.name = 'crystal:stalactites';
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const qa = new THREE.Euler();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  list.forEach((k, i) => {
    pos.set(k.x, k.y + 0.2, k.z);
    const fat = 0.75 + 0.5 * (0.5 + 0.5 * Math.sin(i * 3.7)); // some stout, some slender; the long ones lean a little
    sc.set(k.w * 2 * fat, k.h * (0.9 + 0.3 * Math.sin(i * 2.1)), k.w * 2 * (2 - fat) * 0.6 + k.w * 0.8);
    q.setFromEuler(qa.set(0.1 * Math.sin(i * 1.7), i * 1.3, 0.1 * Math.cos(i * 2.9)));
    m4.compose(pos, q, sc);
    mesh.setMatrixAt(i, m4);
    _c.setHSL(0.86 + 0.07 * Math.sin(i * 2.9), 0.25 + 0.15 * Math.sin(i * 1.3 + 1), 0.62 + 0.28 * (0.5 + 0.5 * Math.sin(i * 4.1))); // each its own warm tone
    for (const w of WING_GLOWS) _c.lerp(_d.setHex(w.hex).lerp(_e.setScalar(1), 0.4), 0.55 * clamp01(1 - Math.hypot(k.x - w.x, k.z - w.z) / 18)); // nearer a wing, tipped with its hue
    mesh.setColorAt(i, _c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  /** @type {THREE.InstancedBufferAttribute} */ (mesh.instanceColor).needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return mesh;
}

// ---- the kit: pieces gathered by material, one merged mesh per bucket ------------------------------------------------

export function createKit(/** @type {string} */ prefix) {
  const buckets = new Map();
  return {
    put(/** @type {string} */ key, /** @type {THREE.Material} */ mat, /** @type {THREE.BufferGeometry} */ geo, { noCast = false, pulse = null } = /** @type {any} */ ({})) {
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { key, mat, noCast, pulse, geos: [] }));
      b.geos.push(geo);
    },
    meshes() {
      return [...buckets.values()].map((b) => {
        const geo = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos);
        const m = new THREE.Mesh(geo, b.mat);
        m.name = `${prefix}:${b.key}`;
        m.castShadow = !b.noCast;
        m.receiveShadow = true;
        m.userData.noContactShadow = true;
        m.userData.noMerge = true; // one mesh per material already
        if (b.noCast) m.userData.noCast = true;
        if (b.pulse) m.userData.pulse = b.pulse;
        return m;
      });
    },
  };
}

export function crystalMaterials() {
  /** @type {Record<string, THREE.MeshBasicMaterial>} */ const glow = {};
  for (const h of P.HUES) glow[h] = new THREE.MeshBasicMaterial({ vertexColors: true });
  return {
    paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.8 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }), // the arch's door of light (never pulses)
    hue: glow, // one per hue: a material colour scalar of 1 is the crystal as drawn; the life breathes it
  };
}

// Paint a geometry one colour (non-indexed, with position, normal, uv and colour so any two merge).
export function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, jitter = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.setHex(hex);
  if (jitter) _c.offsetHSL(jitter * 0.02, 0, jitter * 0.08); // each rock its own tone
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// A geometry painted from a base colour (at y 0) to a bright one (at its top y = `top`): the crystal's own glow runs bright toward the point.
const FACET = [1.0, 0.82, 0.93, 0.76, 0.97, 0.86]; // six faces, six tones: the cut sides catch the glow differently
export function gradient(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ baseHex, /** @type {number} */ tipHex, /** @type {number} */ top, tint = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const a = new THREE.Color(baseHex);
  const b = new THREE.Color(tipHex);
  for (let v = 0; v < pos.count; v++) {
    _c.copy(a).lerp(b, clamp01(pos.getY(v) / top));
    if (tint) _c.offsetHSL(tint * 0.025, 0, tint * 0.03); // this crystal leans a little to one side of its hue
    const f = v - (v % 3); // the triangle's first vertex: its centre decides which face it is
    const ang = Math.atan2(pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2), pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2));
    const face = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 6) % 6;
    _c.multiplyScalar(FACET[face] * (0.9 + 0.1 * clamp01(pos.getY(v) / top)));
    col[v * 3] = _c.r; col[v * 3 + 1] = _c.g; col[v * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// place(geo, x, z, dy, ry): sit a geometry on the floor at (x, z), dy over it, turned ry about the vertical.
export const at = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ z, dy = 0, ry = 0) => {
  if (ry) geo.rotateY(ry);
  geo.translate(x, P.crystalY(x, z) + dy, z);
  return geo;
};
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);

// ---- the spawn: the return arch (the C6 gate marks it `own`) ----------------------------------------------------------------
export function drawSpawn(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const A = P.ARCH;
  const px = A.w / 2 - 0.35;
  for (const sx of [-1, 1]) {
    kit.put('paint', M.paint, paint(at(cyl(0.5, 0.65, A.h, 8).rotateZ(-sx * 0.05), A.x + sx * px, A.z, A.h / 2), COL.stone));
    kit.put('paint', M.paint, paint(at(new THREE.SphereGeometry(0.62, 7, 5), A.x + sx * px, A.z, 0.2), COL.stoneLight));
  }
  kit.put('paint', M.paint, paint(at(box(A.w + 0.8, 0.6, A.depth), A.x, A.z, A.h + 0.1), COL.stone));
  kit.put('paint', M.paint, paint(at(box(A.w - 0.6, 0.18, A.depth + 0.12), A.x, A.z, A.h - 0.25), COL.stoneLight));
  // a few small crystals on the lintel, so the arch is the cave's own
  /** @type {Hue[]} */ const hues = ['rose', 'blue', 'gold', 'rose', 'blue'];
  hues.forEach((h, i) => {
    const x = A.x - 1.6 + i * 0.8;
    kit.put(`hue:${h}`, M.hue[h], crystalPrism(0.12, 0.55 + (i % 2) * 0.3, h, x, A.z, A.h + 0.4, 0, true), { noCast: true, pulse: { hue: h } });
  });
  // the door's soft light (the view through the arch)
  { // brightest low and in the middle, deepening to rose at the top and the edges, so it reads as light and not a flat card
    const dg = at(new THREE.PlaneGeometry(A.w - 1.2, A.h - 0.7, 4, 4).toNonIndexed(), A.x, A.z + 0.02, (A.h - 0.7) / 2 + 0.15);
    const dp = dg.attributes.position; const dc = new Float32Array(dp.count * 3);
    const mid = new THREE.Color(COL.glow); const edge = new THREE.Color(0xe08a98);
    for (let v = 0; v < dp.count; v++) {
      const u = Math.abs(dp.getX(v) - A.x) / ((A.w - 1.2) / 2);
      const w = clamp01((dp.getY(v) - P.crystalY(A.x, A.z)) / (A.h - 0.4));
      _c.copy(mid).lerp(edge, clamp01(0.55 * u * u + 0.5 * w * w));
      dc[v * 3] = _c.r; dc[v * 3 + 1] = _c.g; dc[v * 3 + 2] = _c.b;
    }
    dg.setAttribute('color', new THREE.BufferAttribute(dc, 3));
    if (!dg.attributes.normal) dg.computeVertexNormals();
    if (!dg.attributes.uv) dg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(dp.count * 2), 2));
    kit.put('glow', M.glow, dg, { noCast: true });
  }
}

// ---- the crystals --------------------------------------------------------------------------------------------------------------
const tipOf = (/** @type {Hue} */ h) => new THREE.Color(P.HUE_COLOURS[h]).lerp(new THREE.Color(0xffffff), 0.16).getHex(); // brighter toward the point, but still its own colour
const baseOf = (/** @type {Hue} */ h) => new THREE.Color(P.HUE_COLOURS[h]).multiplyScalar(0.72).getHex();

// One prism: a tapering hexagonal column and a pyramid tip, glowing brighter toward the point. `over` sits it at (x, z) at height dy over the floor.
export function crystalPrism(/** @type {number} */ r, /** @type {number} */ h, /** @type {Hue} */ hue, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ dy, /** @type {number} */ yaw, flat = false, tint = 0) {
  const colH = h * 0.72;
  const col = cyl(r * 0.8, r, colH, 6).translate(0, colH / 2, 0);
  const tip = new THREE.ConeGeometry(r * 0.8, h - colH, 6, 1).translate(0, colH + (h - colH) / 2, 0);
  const g = mergeGeometries([col, tip].map((p) => { const n = p.toNonIndexed(); p.dispose(); return n; }));
  const out = gradient(g, baseOf(hue), tipOf(hue), h, tint);
  if (flat) { out.rotateY(yaw); out.translate(x, P.crystalY(x, z) + dy, z); return out; }
  return at(out, x, z, dy, yaw);
}

export function clusterGeometry(/** @type {Cluster} */ k, /** @type {number} */ i) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (let n = 0; n < k.n; n++) {
    const a = n * 2.4 + i + k.yaw;
    const spread = n === 0 ? 0 : k.s * (0.28 + 0.12 * (n % 2));
    const h = k.s * (n === 0 ? 1.7 : 0.8 + 0.45 * ((n + i) % 3));
    const r = k.s * (n === 0 ? 0.26 : 0.17);
    const px = k.x + Math.cos(a) * spread;
    const pz = k.z + Math.sin(a) * spread;
    const g = crystalPrism(r, h, k.hue, 0, 0, 0, 0, true, Math.sin(i * 1.9 + n * 2.3));
    g.rotateZ(n === 0 ? 0 : 0.28 * Math.cos(a)).rotateX(n === 0 ? 0 : 0.28 * Math.sin(a));
    g.translate(px, P.crystalY(px, pz) - 0.05, pz);
    parts.push(g);
  }
  return parts;
}

export function drawClusters(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  P.scatterClusters().forEach((k, i) => { if (k.great) return; for (const g of clusterGeometry(k, i)) kit.put(`hue:${k.hue}`, M.hue[k.hue], g, { noCast: true, pulse: { hue: k.hue } }); });
}

// ---- the three great crystals: ONE mesh, each its own unlit and lit look ---------------------------------------------------------------
// Unlit they are muted and a little grey with a faint inner glow; lit they are saturated and bright, breathing a little. The vertex shader mixes the two by
// uLit (rose, sky, gold: 0 to 1, eased by the life) and uPulse, so the whole change is a pair of uniforms: no new light, no per-frame geometry.
export const GREATS_UNLIT = Object.freeze({ grey: 0.5, dim: 0.5, glow: 0.07 });
export function greatsMaterial() {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const u = { uLit: { value: new THREE.Vector3(0, 0, 0) }, uPulse: { value: 0 }, uDim: { value: 1 } }; // (pass 14: uDim, the lullaby's dim, 1 = none)
  mat.userData.great = u;
  mat.customProgramCacheKey = () => 'crystal-greats2';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = u.uLit; sh.uniforms.uPulse = u.uPulse; sh.uniforms.uDim = u.uDim;
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'attribute float aGreat;\nuniform vec3 uLit;\nuniform float uPulse;\nuniform float uDim;\nvoid main() {')
      .replace('#include <color_vertex>', `#include <color_vertex>
  vec3 selG = vec3(step(abs(aGreat), 0.5), step(abs(aGreat - 1.0), 0.5), step(abs(aGreat - 2.0), 0.5));
  float litG = dot(selG, uLit);
  float lumG = dot(vColor.rgb, vec3(0.3, 0.59, 0.11));
  vec3 dullG = mix(vec3(lumG), vColor.rgb, ${GREATS_UNLIT.grey.toFixed(2)}) * ${GREATS_UNLIT.dim.toFixed(2)} + vColor.rgb * ${GREATS_UNLIT.glow.toFixed(2)};
  vec3 brightG = mix(vec3(lumG), vColor.rgb, 1.25) * (1.14 + 0.1 * uPulse);
  vColor.rgb = mix(dullG, brightG, litG) * uDim;`);
  };
  return mat;
}
// drawGreats([{ k, i, g }]) -> the one mesh (g: 0 rose, 1 sky, 2 gold; i: the cluster's own seed, so the shapes are the ones always drawn)
export function drawGreats(/** @type {{ k: Cluster, i: number, g: number }[]} */ list) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (const { k, i, g } of list) {
    for (const geo of clusterGeometry(k, i)) {
      geo.setAttribute('aGreat', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(g), 1));
      parts.push(geo);
    }
  }
  const m = new THREE.Mesh(mergeGeometries(parts), greatsMaterial());
  m.name = 'crystal:greats';
  m.castShadow = false; m.receiveShadow = false;
  Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return m;
}

// ---- rocks ---------------------------------------------------------------------------------------------------------------------
export function drawRim(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  P.scatterRim().forEach((k, i) => {
    kit.put('paint', M.paint, paint(at(new THREE.DodecahedronGeometry(k.s, 0).scale(1, 0.9 + 0.5 * (i % 3), 1).translate(0, k.s * 0.4, 0), k.x, k.z, 0, k.yaw), i % 2 ? COL.stoneDark : COL.rim, Math.sin(i * 2.7)), { noCast: true });
  });
}

export function drawPebbles(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  P.scatterPebbles().forEach((k, i) => {
    kit.put('paint', M.paint, paint(at(new THREE.DodecahedronGeometry(k.s, 0).scale(1, 0.6, 1), k.x, k.z, 0.04, k.yaw), i % 3 ? COL.stoneLight : 0xd2b4b0, Math.sin(i * 1.9)), { noCast: true });
  });
}

// ---- the cave's ONE real light ----------------------------------------------------------------------------------------------
// Made at build with intensity 0 (so the shader's light count never changes mid-walk); the life follows the story with it. Everything else is emissive
// vertex colour. test/crystalworld.test.js counts the PointLights in the built scene.
export function drawLight() {
  const l = new THREE.PointLight(0xffc890, 0, 22, 2);
  l.name = 'crystal:light';
  l.position.set(0, 3.2, 22);
  l.castShadow = false;
  return l;
}

// ---- shared by the grotto and the Echo Deep drawings (crystalgrottoparts.js, crystaldeepparts.js: separate downloads, one copy here) --------------------------
// the geometry in the shape every piece shares (non-indexed, position + normal + uv + colour) so any two merge; `tone(x, y, z) -> Color` paints it
export function shade(/** @type {THREE.BufferGeometry} */ geo, /** @type {(x: number, y: number, z: number) => THREE.Color} */ tone) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = tone(p.getX(i), p.getY(i), p.getZ(i)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// a soft flat disc of light on the floor (additive): bright in the middle, gone at the edge; `rgb` the middle's colour, `peak` how bright
export function glowDisc(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ rgb, /** @type {number} */ peak, lift = 0.05, rings = 4, seg = 18) {
  const pos = []; const col = []; const idx = [];
  const c = new THREE.Color(rgb);
  for (let ri = 0; ri <= rings; ri++) {
    const n = ri === 0 ? 1 : seg;
    const t = ri / rings;
    const k = peak * (1 - t) ** 1.7;
    for (let i = 0; i < n; i++) {
      const a = (i / seg) * Math.PI * 2;
      const px = x + Math.cos(a) * r * t; const pz = z + Math.sin(a) * r * t;
      pos.push(px, P.crystalY(px, pz) + lift, pz);
      col.push(c.r * k, c.g * k, c.b * k);
    }
  }
  const at = (/** @type {number} */ ri, /** @type {number} */ i) => 1 + (ri - 1) * seg + (i % seg);
  for (let i = 0; i < seg; i++) idx.push(0, at(1, i + 1), at(1, i));
  for (let ri = 1; ri < rings; ri++) for (let i = 0; i < seg; i++) { const a = at(ri, i); const b = at(ri, i + 1); const cc = at(ri + 1, i); const d = at(ri + 1, i + 1); idx.push(a, b, cc, b, d, cc); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  return g.toNonIndexed();
}
