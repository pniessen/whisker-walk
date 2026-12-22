// Granite Valley beauty pass: the great wall as one sheer, pale, rounded-topped face of granite (lazy: granitestageb.js fills ST.b.wall, granitewall.js hands drawWall to it).
// One continuous skin of vertex-coloured triangles replaces the old stack of tan boxes: a tall nose where two faces meet (the west side lit warm, the east side in cool shade), bays that
// step back between the noses, curved shell scars left by fallen slabs, soft water stains in grey, rust and pale, thin cracks running far up, a few ledges with tiny pines, a rounded top
// against the sky, and a fan of fallen slabs and boulders at the foot of the bays. The skin only ever steps BACK from the old face plane (never forward), so the climb, the gallery, the
// lookout and the pool are exactly where they were. Plain numbers and hash01 only: no random number, no clock, no collider, no light. It joins the wall's own merged meshes (no new draw call).
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './graniteplan.js';
import { hash01 } from './hashmath.js';
import { tinyPine } from './granitewall.js';

const F = P.FALLS, W = P.WALL;
const NOSES = [-60, 42]; // where two faces meet: flush with the old face, the tallest rock
const X0 = -81, X1 = 79, STEP = 2.0; // the skin's reach along the wall, and the width of one cell
const RC = 5.5; // the radius of the rounded top
const FACE_ROWS = [0, 0.06, 0.15, 0.27, 0.4, 0.53, 0.66, 0.78, 0.89, 1]; // fractions of the straight face's height
const ARC = [0.4, 0.85, 1.25, Math.PI / 2]; // the roll of the top over, in radians
const GRAD = [[0, 0x5c5349], [0.12, 0x867c70], [0.38, 0xa6a094], [0.7, 0xc0bbae], [1, 0xd9d4c4]]; // damp foot, grey-warm middle, pale sunlit top
const STAIN = { dark: 0x34302b, rust: 0x9a6c4a, pale: 0xe9e4d6 }, CRACK = 0x4a423b;
const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color();

const sstep = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
/** Smooth value noise: lattice points hashed, blended; 0..1. */
function vn(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash01(ix, iy, s), b = hash01(ix + 1, iy, s), c = hash01(ix, iy + 1, s), d = hash01(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const bump = (/** @type {number} */ x, /** @type {number} */ c, /** @type {number} */ w) => Math.exp(-(((x - c) / w) ** 2));
/** 1 in the notch the falls drop down, easing to 0 at the sides. */
const notchW = (/** @type {number} */ x) => 1 - sstep(2.2, 4.4, Math.abs(x - F.x));
/** 1 along the stretch the climb, the gallery and the lookout hug (the face must stay where it was there). */
const hugW = (/** @type {number} */ x) => sstep(-42, -35, x) * (1 - sstep(3, 11, x));

/** How far the top of the wall stands at x: a rolling skyline with a tall nose at its east and a lower one at its west. */
export function wallTop(/** @type {number} */ x) {
  const h = 38 + 3 * vn(x / 13, 0.5, 401) + 9.5 * bump(x, NOSES[1], 14) + 4.5 * bump(x, NOSES[0], 11);
  return lerp(h, 38, notchW(x));
}

/** How far the face stands back from the old face plane at x (<= 0): flush at the noses, stepping back into the bays, little along the climb, a gully at the falls. */
export function wallRecess(/** @type {number} */ x) {
  const d = Math.min(...NOSES.map((n) => Math.abs(x - n)));
  let r = -2.9 * sstep(0, 17, d) - 0.7 * sstep(2, 10, d) * (0.5 + 0.5 * Math.sin(x * 0.19 + 1.3));
  r *= 1 - 0.85 * hugW(x);
  return lerp(r, -2.3, notchW(x));
}

const SCARS = Array.from({ length: 13 }, (_, i) => {
  let x = -74 + hash01(i, 1, 411) * 146;
  if (Math.abs(x - F.x) < 8) x += 16;
  return { x, y: 7 + hash01(i, 2, 412) * 17, a: 3 + hash01(i, 3, 413) * 4.5, b: 8 + hash01(i, 4, 414) * 8, d: 0.8 + hash01(i, 5, 415) * 0.8 };
});

/** The scars: shells that fallen slabs left, each an ellipse sunk into the face (<= 0 summed, never deeper than 1.3). */
function scars(/** @type {number} */ x, /** @type {number} */ y) {
  let s = 0;
  for (const k of SCARS) { const dx = (x - k.x) / k.a, dy = (y - k.y) / k.b, q = dx * dx + dy * dy; if (q < 1) s -= k.d * (1 - q) ** 1.2; }
  return Math.max(-1.9, s) * (1 - 0.5 * hugW(x));
}
/** How much of a scar's pale fresh rock shows at (x, y), 0..1. */
function scarPale(/** @type {number} */ x, /** @type {number} */ y) {
  let s = 0;
  for (const k of SCARS) { const dx = (x - k.x) / k.a, dy = (y - k.y) / k.b, q = dx * dx + dy * dy; if (q < 1) s = Math.max(s, sstep(0, 0.5, 1 - q)); }
  return s;
}

/** The face's z at (x, y): the old plane, stepped back by the bay, the scars and a slow ripple of fluting (<= 0). */
export function faceZ(/** @type {number} */ x, /** @type {number} */ y) {
  const rip = -0.5 * vn(x / 3.1, y / 9, 421) * (1 - 0.6 * hugW(x)) * (1 - notchW(x));
  return W.face + wallRecess(x) + scars(x, y) + rip;
}

/** The face colour at (x, y) before the stains: a pale granite that darkens, damply, towards the foot, mottled in two sizes. */
function rockColour(/** @type {THREE.Color} */ out, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ t) {
  let i = 0;
  while (i < GRAD.length - 2 && t > GRAD[i + 1][0]) i++;
  _a.setHex(GRAD[i][1]); _b.setHex(GRAD[i + 1][1]);
  out.copy(_a).lerp(_b, Math.min(1, Math.max(0, (t - GRAD[i][0]) / (GRAD[i + 1][0] - GRAD[i][0]))));
  const m = 0.9 + 0.2 * vn(x / 6, y / 12, 431) + 0.09 * (vn(x / 1.9, y / 3.1, 432) - 0.5);
  out.multiplyScalar(m);
  return out;
}

const STAINS = Array.from({ length: 60 }, (_, i) => {
  let x = -80 + hash01(i, 1, 441) * 158;
  if (Math.abs(x - F.x) < 5) x += 11;
  const k = hash01(i, 2, 442);
  return { x, w: 0.7 + hash01(i, 3, 443) * 1.6, len: 9 + hash01(i, 4, 444) * 30, kind: k < 0.58 ? STAIN.dark : k < 0.8 ? STAIN.rust : STAIN.pale, s: k < 0.58 ? 0.9 : k < 0.8 ? 0.7 : 0.6 };
});

/** The skin as geometry: x by rows, normals from the shape, colours from height, light side, stains and scars. */
export function faceGeometry() {
  const nx = Math.round((X1 - X0) / STEP) + 1, ny = FACE_ROWS.length + ARC.length + 1;
  const pos = new Float32Array(nx * ny * 3), tt = new Float32Array(nx * ny), yy = new Float32Array(nx * ny);
  for (let i = 0; i < nx; i++) {
    const x = X0 + i * STEP, H = wallTop(x), yTop = H - RC, zTop = faceZ(x, yTop);
    for (let j = 0; j < ny; j++) {
      let y, z, t;
      if (j < FACE_ROWS.length) { y = yTop * FACE_ROWS[j]; z = faceZ(x, y); t = y / H; } else if (j < FACE_ROWS.length + ARC.length) { const th = ARC[j - FACE_ROWS.length]; y = yTop + RC * Math.sin(th); z = zTop - RC * (1 - Math.cos(th)); t = 1.02 + 0.2 * th; } else { y = H - 0.5; z = zTop - RC - 5; t = 1.2; }
      const k = (i * ny + j) * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; tt[i * ny + j] = t; yy[i * ny + j] = y;
    }
  }
  const idx = [];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) { const a = i * ny + j, b = (i + 1) * ny + j, c = (i + 1) * ny + j + 1, d = i * ny + j + 1; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.attributes.normal, col = new Float32Array(nx * ny * 3);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const v = i * ny + j, x = X0 + i * STEP, y = yy[v], t = tt[v];
      rockColour(_c, x, y, Math.min(1, t));
      if (t > 1) _c.multiplyScalar(1 + (t - 1) * 0.12); // the rounded top catches the most light
      if (y < 2.4) _c.multiplyScalar(0.8 + 0.2 * (y / 2.4)); // wet at the foot
      const pale = scarPale(x, y);
      if (pale > 0) _c.lerp(_a.setHex(0xe6dfcd), pale * 0.55);
      for (const s of STAINS) {
        const ax = Math.exp(-(((x - s.x) / s.w) ** 2)), top = wallTop(s.x) - 3;
        if (ax < 0.05 || y > top + 1 || y < top - s.len) continue;
        const f = (1 - (top - y) / s.len) ** 0.8 * (0.65 + 0.35 * vn(s.x * 0.7, y * 0.25, 451));
        _c.lerp(_a.setHex(s.kind), s.s * ax * Math.min(1, f));
      }
      const side = nrm.getX(v); // the sun is low in the west: faces turned west are warm, faces turned east are cool and grey
      if (side < 0) _c.r *= 1 - side * 0.4; else _c.b *= 1 + side * 0.4;
      _c.multiplyScalar(1 - Math.abs(side) * 0.12);
      col[v * 3] = _c.r; col[v * 3 + 1] = _c.g; col[v * 3 + 2] = _c.b;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nx * ny * 2), 2));
  const flat = g.toNonIndexed();
  g.dispose();
  return flat;
}

/** A thin ribbon laid on the face along a path of (x, y) points (width tapering from w0 to w1, colour from c0 to c1), `dz` off the skin. Non-indexed, normals out. */
function ribbon(/** @type {number[][]} */ pts, /** @type {number[]} */ widths, /** @type {number[]} */ mixes, /** @type {number} */ rock, /** @type {number} */ ink, dz = 0.12) {
  /** @type {number[]} */ const pos = [], col = [];
  const n = pts.length, left = [], right = [], tone = [];
  for (let k = 0; k < n; k++) {
    const w = widths[k] / 2, [x, y] = pts[k];
    left.push([x - w, y, faceZ(x - w, y) + dz]); right.push([x + w, y, faceZ(x + w, y) + dz]);
    _c.setHex(rock).lerp(_a.setHex(ink), mixes[k]); // a stain fades into the rock's own tone at both ends: it never stops at an edge
    tone.push([_c.r, _c.g, _c.b]);
  }
  for (let k = 0; k < n - 1; k++) {
    for (const [p, q, r] of [[left[k], right[k], right[k + 1]], [left[k], right[k + 1], left[k + 1]]]) pos.push(...p, ...q, ...r);
    for (const q of [tone[k], tone[k], tone[k + 1], tone[k], tone[k + 1], tone[k + 1]]) col.push(...q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nn = new Float32Array(pos.length / 3 * 3);
  for (let i = 0; i < nn.length; i += 3) nn[i + 2] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** Fallen slabs and boulders at the foot of the bays: only where the face stands back far enough that they all lie behind the walkable edge (z < -38.1), half sunk in the ground. */
export function taluses() {
  /** @type {{ x: number, y: number, z: number, r: number, slab: boolean, tone: number }[]} */ const out = [];
  for (let i = 0; i < 90; i++) {
    const x = -80 + hash01(i, 1, 461) * 158;
    const fz = faceZ(x, 0);
    if (fz > -39.3 || Math.abs(x - F.x) < 7) continue;
    const r = 0.55 + hash01(i, 2, 462) ** 1.5 * 1.35;
    const z = Math.min(fz + 0.4 + hash01(i, 3, 463) * 1.6, -38.15 - r * 1.2);
    out.push({ x, y: r * 0.28, z, r, slab: hash01(i, 4, 464) < 0.25, tone: hash01(i, 5, 465) });
  }
  return out;
}

/** The ledges (kept from the plan: their places and tiny pines), put on the face wherever it now stands. */
function ledges(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const c of P.wallColumns()) {
    const l = c.ledge;
    if (!l || l.y > wallTop(l.x) - 9 || Math.abs(l.x - F.x) < 4.5) continue;
    const z = faceZ(l.x, l.y);
    kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(l.w, 0.3, 1.8), l.x, l.y, z + 0.5), 0xa59d8d, (c.tone - 0.5) * 0.4), { noCast: true });
    kit.put('wall', M.paint, K.paint(K.place(new THREE.PlaneGeometry(l.w * 1.05, 1.1), l.x, l.y - 0.7, z + 0.34), 0x5f574d, 0), { noCast: true }); // the shadow under the shelf, lying on the face
    for (const t of c.pines) tinyPine(kit, M, 'wall', t.x, t.y, z + 0.5, t.s, c.tone - 0.5);
  }
}

/** The whole face: the skin, the cracks, the narrow stains, the ledges, the fallen slabs. Everything goes in the wall's existing merged bucket. */
export function drawWallFace(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  kit.put('wall', M.paint, faceGeometry(), { noCast: true });
  for (const c of P.wallColumns()) {
    if (Math.abs(c.x - F.x) < 3.5) continue;
    for (const [k, cr] of c.cracks.entries()) { // a crack: a long thin ribbon that wanders a little and thins as it climbs
      const len = Math.min(cr.h * 1.2, wallTop(cr.x) - cr.y - 6), pts = [];
      for (let s = 0; s < 5; s++) pts.push([cr.x + cr.roll * len * (s / 4) + Math.sin(s * 1.9 + cr.x) * 0.22, cr.y + len * (s / 4)]);
      kit.put('wall', M.paint, ribbon(pts, [0.3, 0.24, 0.16, 0.11, 0.07], [1, 1, 1, 1, 1], CRACK, CRACK, 0.09 + k * 0.01), { noCast: true });
    }
    for (const s of c.streaks) { // a narrow dark or pale streak, strong where the water leaves the top and gone before it ends
      if (Math.abs(s.x - F.x) < 3.5) continue;
      const top = Math.min(s.y + s.h, wallTop(s.x) - 2.5), pts = [0, 1, 2, 3].map((q) => [s.x + Math.sin(q * 1.4 + s.x) * 0.15, top - s.h * (1 - q / 3)]);
      kit.put('wall', M.paint, ribbon(pts, [0.2, 0.75, 1, 0.5].map((q) => q * s.w * 1.1), [0.1, 0.85, 1, 0.4].map((q) => q * (s.pale ? 0.6 : 1)), 0x9f9686, s.pale ? STAIN.pale : STAIN.dark, 0.1), { noCast: true });
    }
  }
  ledges(kit, M);
  for (const t of taluses()) {
    const g = t.slab ? new THREE.BoxGeometry(t.r * 1.9, t.r * 1.1, t.r * 1.7) : K.blob(0, 0, 0, t.r, 470 + Math.round(t.x), { detail: t.r > 1.2 ? 1 : 0, squash: 0.72 });
    kit.put('wall', M.paint, K.paint(K.place(g, t.x, t.y + (t.slab ? t.r * 0.2 : 0), t.z, t.slab ? { yaw: t.tone * 3, roll: (t.tone - 0.5) * 0.35, pitch: (t.tone - 0.4) * 0.3 } : { yaw: t.tone * 6 }), t.tone < 0.5 ? 0x8f877a : 0xa49c8e, (t.tone - 0.5) * 1.5), { noCast: true });
  }
}
