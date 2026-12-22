// Bonebrook Valley: the landmark and the walls. A real cliff of this kind (a river-flat valley under banded mudstone and sandstone, the dinosaur country of the American West) is built of beds that weather at different
// speeds: the hard ones stand out as stepped courses that run the whole width of the face, the soft ones are worn back to the face between them, and the broken rock slides to the foot as a talus apron with a few fallen
// blocks in it. This adds, on every bed of the tall dig cliff and north cliff (and three on the low east and west walls): full-width stepped rock layers that follow the rock pass's own skin (each layer's foot hugs the skin
// and its top stands out by its own hardness, uneven along the wall, tapering to nothing at the ends and at the great skeleton), a continuous scree apron along the foot of the two tall cliffs with half-buried blocks,
// and, at the great skeleton, the lumpy matrix the bones lie in (it REBUILDS the seven flat six-sided patches of stage b, which stay only on a LITE tier), the neural spines on its back, a lower jaw, a brow over the eye
// and the knobbed elbows and feet of the ribs. Two merged meshes (two draw calls), no light, no collider; everything stands inside the walls' own colliders, where the cat cannot go. Seeded (hash01 only, never a random
// number or a clock): the same cliff every walk; nothing moves, so reduced motion changes nothing. LOW draws about half of what it ADDS (the matrix is a rebuild and stays whole); LITE draws none of it and keeps the
// plain patches. Part of the lazy stage (bonebrooklife.js owns it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './bonebrookplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { groundShare } from './bonebrookstones.js';
// The rock pass's own plan and grain, handed in by the stage (bonebrookstageb.js) so this file does not pull the rock module into the place story's download. */
/** @typedef {{ rockPlan: (low?: boolean) => import('./bonebrookrock.js').WallSkin[], digFade: (x: number, y: number) => number, rockGrain: () => THREE.Texture | null }} Rock */

export const WALL_DETAIL = Object.freeze({ maxTris: 2400, tall: Object.freeze(['dig']) });
const BONE = P.LOOK.bone;
const RUST = 0x9a6a48, LIT = 0xf0e4c4, SOIL = 0xb99566;
const BEDS = Object.freeze([0xe6d3a4, 0xdaae76, 0xeadfbd, 0xc08550, 0xb0a981, 0xdaae76, 0xe6d3a4, 0xb07858]); // cream, buff, chalk, ochre, sage, buff, cream, rosy mudstone (as the rock pass's strata)
const SCREE = Object.freeze([0xcdb48a, 0xbf9f70, 0xd9c49b, 0xa88c64, 0xb9ab8e]);
const MATRIX = Object.freeze([0xb08d62, 0xa6825a, 0xbb9a6e, 0x9d7b55]);
/** Per wall: the gap between the layers' sample points, how many beds, and how hard the hardest stands out at most. */
const SPEC = /** @type {Record<string, { gap: number, beds: number, out: number }>} */ (Object.freeze({
  dig: { gap: 1.5, beds: 6, out: 0.62 }, west: { gap: 2.4, beds: 3, out: 0.5 }, east: { gap: 2.4, beds: 3, out: 0.5 },
}));

/** @typedef {{ x: number, z: number, nx: number, nz: number, yb: number, tb: number, yt: number, tt: number, tl: number }} Node one place along a bed: the face line's point, the way out, the bed's foot and top heights, how far out its foot, its top edge and its ledge's back stand */
/** @typedef {{ g: number, wall: string, k: number, a: Node, b: Node, hex: number, tone: number, rust: number }} Layer */
/** @typedef {{ g: number, x: number, z: number, nx: number, nz: number, t0: number, y0: number, tm: number, ym: number, t1: number, hex: number, salt: number }} Apron */
/** @typedef {{ g: number, x: number, y: number, z: number, r: number, hex: number, salt: number }} Block */
/** @typedef {{ x: number, y: number, r: number, hex: number, salt: number }} Lump */

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Smooth 1D noise in [0, 1]. */
const sn = (/** @type {number} */ x, /** @type {number} */ seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash01(i, seed, 5) * (1 - u) + hash01(i + 1, seed, 5) * u; };

/** How far out the rock pass's own skin stands at height `y`, `s` along the wall (its rows are read straight, so a layer can hug it). */
function skinOut(/** @type {import('./bonebrookrock.js').WallSkin} */ skin, /** @type {number} */ s, /** @type {number} */ y) {
  const q = skin.samples, at = (/** @type {typeof q[number]} */ smp) => {
    const r = smp.rows;
    if (y <= r[0].y) return r[0].t;
    for (let i = 1; i < r.length; i++) if (y <= r[i].y) return r[i - 1].t + ((r[i].t - r[i - 1].t) * (y - r[i - 1].y)) / Math.max(1e-6, r[i].y - r[i - 1].y);
    return r[r.length - 1].t;
  };
  if (s <= q[0].s) return at(q[0]);
  for (let i = 1; i < q.length; i++) if (s <= q[i].s) { const f = (s - q[i - 1].s) / Math.max(1e-6, q[i].s - q[i - 1].s); return at(q[i - 1]) * (1 - f) + at(q[i]) * f; }
  return at(q[q.length - 1]);
}
/** The height of the skin's top at `s`. */
const skinTop = (/** @type {import('./bonebrookrock.js').WallSkin} */ skin, /** @type {number} */ s) => { const q = skin.samples; let b = q[0]; for (const m of q) if (Math.abs(m.s - s) < Math.abs(b.s - s)) b = m; return b.h; };

/** Every layer, apron stretch, fallen block and matrix lump as plain data: the same lists every time. */
export function wallPlan(/** @type {Rock | undefined} */ rock) {
  const layers = /** @type {Layer[]} */ ([]), apron = /** @type {Apron[]} */ ([]), blocks = /** @type {Block[]} */ ([]);
  const skins = rock ? rock.rockPlan(false) : [], dig = rock ? rock.digFade : () => 1;
  if (rock) P.WALLS.forEach((w, wi) => {
    const sp = SPEC[w.id];
    if (!sp) return;
    const skin = skins[wi], len = skin.len, nodes = Math.max(2, Math.round(len / sp.gap));
    const at = Array.from({ length: nodes + 1 }, (_, i) => (i === 0 ? 0 : i === nodes ? len : (len * (i + (hash01(wi, i, 91) - 0.5) * 0.5)) / nodes));
    const wts = Array.from({ length: sp.beds }, (_, k) => 0.7 + hash01(wi, k, 92) * 0.8), sum = wts.reduce((a, b) => a + b, 0);
    const cum = [0]; wts.forEach((v) => cum.push(cum[cum.length - 1] + v / sum));
    const hard = Array.from({ length: sp.beds }, (_, k) => (hash01(wi, k, 93) < 0.3 ? 0.14 : 0.45 + 0.55 * hash01(wi, k, 94))); // a few soft beds, worn back
    const tone = Array.from({ length: sp.beds }, (_, k) => BEDS[Math.floor(hash01(wi, k, 95) * BEDS.length)]);
    /** @type {Node[][]} */ const col = [];
    at.forEach((s, i) => {
      const x = skin.x1 + skin.ax * s, z = skin.z1 + skin.az * s, top = skinTop(skin, s) * 0.94, ends = smooth(0, 1.6, s) * smooth(0, 1.6, len - s);
      const Y = cum.map((c, k) => (k === 0 ? 0.35 : k === sp.beds ? top : 0.35 + (top - 0.35) * c + (sn(s * 0.17, 100 + k + wi * 9) - 0.5) * 0.5));
      col.push(Y.slice(0, -1).map((yb, k) => {
        const yt = Y[k + 1], fade = w.id === 'dig' ? dig(x, (yb + yt) / 2) : 1;
        let r = sp.out * hard[k] * (0.45 + 0.9 * sn(s * 0.2 + k * 9, 110 + wi)) * fade * ends;
        if (r < 0.1) r = 0; // (worn right back to the face)
        const tb = skinOut(skin, s, yb + 0.02) + 0.04, tl = skinOut(skin, s, yt - 0.02) + 0.04;
        return { x, z, nx: skin.nx, nz: skin.nz, yb, tb, yt, tt: tl + r, tl };
      }));
    });
    for (let i = 0; i + 1 < col.length; i++) for (let k = 0; k < sp.beds; k++) {
      const a = col[i][k], b = col[i + 1][k];
      if (a.tt - a.tl < 0.1 && b.tt - b.tl < 0.1) continue;
      layers.push({ g: k % 2, wall: w.id, k, a, b, hex: tone[k], tone: 0.93 + 0.14 * sn(at[i] * 0.5 + k * 3, 120 + wi), rust: (k + i) % 6 === 2 ? 0.45 : 0 });
    }
    if (!WALL_DETAIL.tall.includes(w.id)) return;
    // the scree apron along the foot: one stretch per sample, its top against the face, its edge on the ground; and a fallen block at some of them
    const S = P.SKELETON;
    at.forEach((s, i) => {
      if (i === 0 || i === at.length - 1) return;
      const x = skin.x1 + skin.ax * s, z = skin.z1 + skin.az * s, near = w.id === 'dig' && x > S.x - 3 && x < S.x + 13;
      const t0 = skinOut(skin, s, 0.9) + 0.02, want = (1.0 + 0.8 * sn(s * 0.4, 130 + wi)) * (near ? 0.55 : 1);
      let edge = want; // (never over a path)
      while (edge > 0.3 && P.pathGap(x + skin.nx * (t0 + edge), z + skin.nz * (t0 + edge)) < 0.8) edge -= 0.2;
      const hTop = (0.75 + 0.55 * sn(s * 0.5, 131 + wi)) * (near ? 0.5 : 1);
      apron.push({ g: i % 2, x, z, nx: skin.nx, nz: skin.nz, t0, y0: hTop, tm: t0 + edge * 0.5, ym: hTop * (0.4 + 0.15 * hash01(wi, i, 132)), t1: t0 + edge, hex: SCREE[(i + wi) % SCREE.length], salt: 140 + i + wi * 50 });
      if (i % 3 === 1 && !near) {
        const r = 0.3 + 0.28 * hash01(wi, i, 133), out = t0 + edge * (0.55 + 0.4 * hash01(wi, i, 134)), sShift = (hash01(wi, i, 135) - 0.5) * 0.8;
        const bx = x + skin.ax * sShift + skin.nx * out, bz = z + skin.az * sShift + skin.nz * out, f = (out - t0) / Math.max(0.01, edge);
        const ground = f < 0.5 ? hTop + (hTop * 0.5 - hTop) * (f / 0.5) : hTop * 0.5 * (1 - (f - 0.5) / 0.5) - 0.05 * ((f - 0.5) / 0.5); // (the apron's own height there: the block sits in it)
        if (P.pathGap(bx, bz) > 1) blocks.push({ g: blocks.length % 2, x: bx, y: Math.max(0, ground), z: bz, r, hex: SCREE[(i * 2 + wi) % SCREE.length], salt: 160 + i + wi * 50 });
      }
    });
  });
  // the matrix the great skeleton lies in: lumpy beds of darker earth, standing a little out of the cliff (the plain patches of stage b, rebuilt)
  const S = P.SKELETON;
  const lumps = /** @type {Lump[]} */ ([[-1, -0.4, 2.1], [1.6, -0.5, 2.3], [3.9, 0.6, 2.5], [6.8, 0.9, 2.6], [9.4, -0.1, 2.4], [11.5, -1.2, 1.9], [5, -1.2, 2.3]]
    .map(([dx, dy, r], i) => ({ x: S.x + dx, y: S.y + dy, r, hex: MATRIX[i % MATRIX.length], salt: 70 + i })));
  return { layers, apron, blocks, lumps };
}

/** The skeleton's extra bones as data: neural spines on the back, a lower jaw with teeth, a brow, a knob at each rib's foot. `g` splits them for LOW. */
export function boneExtras() {
  const { x, y, z } = P.SKELETON, out = /** @type {{ g: number, kind: string, x: number, y: number, z: number, a: number, b: number, c: number }[]} */ ([]);
  const spine = [[1.3, 0.3], [2.5, 1.2], [3.7, 2.1], [5.1, 2.65], [6.6, 2.8], [8.1, 2.55], [9.6, 2], [10.9, 1.25], [12, 0.4]]; // (stage b's spine)
  spine.forEach(([dx, dy], i) => {
    const tall = 0.62 - Math.abs(i - 4) * 0.04; // the tallest over the hips
    const ball = 0.55 - (i > 5 ? (i - 5) * 0.09 : 0), seat = ball * 0.55; // (its foot sits inside the vertebra's ball, which shrinks toward the tail)
    out.push({ g: i % 2, kind: 'spine', x: x + dx, y: y + dy + seat, z: z + 0.55, a: tall, b: (dx - (i ? spine[i - 1][0] : 0.5)) * 0.04, c: 0.17 });
  });
  for (const k of [3, 4, 5, 6]) for (const [ex, ey] of [[-0.4, -1.8], [-0.05, -3.1]]) out.push({ g: k % 2, kind: 'knob', x: x + spine[k][0] + ex, y: y + spine[k][1] + ey, z: z + 0.68, a: 0, b: 0, c: 0 }); // the rib's elbow and foot
  out.push({ g: 0, kind: 'jaw', x: x - 1.15, y: y - 0.95, z: z + 0.52, a: 0, b: 0, c: 0 });
  out.push({ g: 0, kind: 'brow', x: x + 0.12, y: y + 0.42, z: z + 0.95, a: 0, b: 0, c: 0 });
  return out;
}

// ---- the pieces ------------------------------------------------------------------------------------------------------------------------
const tone = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k);
/** Gives a plain triangle soup its own flat colour per triangle (`cols` is one colour per triangle) and the attributes the other pieces have. */
function colour(/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Color[]} */ cols) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const c = cols[Math.floor(i / 3)] ?? cols[cols.length - 1]; a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}

/** A triangle soup that turns every triangle to face `hint` and keeps a colour per vertex. */
function soup() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  /** @typedef {{ p: number[], c: THREE.Color }} V */
  const tri = (/** @type {V} */ a, /** @type {V} */ b, /** @type {V} */ c, /** @type {number[]} */ hint) => {
    const u = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], v = [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const [p, q] = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] >= 0 ? [b, c] : [c, b];
    for (const m of [a, p, q]) { pos.push(...m.p); col.push(m.c.r, m.c.g, m.c.b); }
  };
  const quad = (/** @type {V} */ a, /** @type {V} */ b, /** @type {V} */ c, /** @type {V} */ d, /** @type {number[]} */ hint) => { tri(a, b, c, hint); tri(a, c, d, hint); };
  const done = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  };
  return { quad, done };
}

/** All the full-width layers (kept ones) as one geometry: for each stretch between two samples, the sloped face from the skin up to the bed's top edge, and the ledge on top of it, back to the skin. */
function layersGeo(/** @type {Layer[]} */ list) {
  const s = soup();
  for (const L of list) {
    const dust = tone(LIT, 1), base = tone(L.hex, L.tone).lerp(tone(RUST, 1), L.rust);
    const pt = (/** @type {Node} */ n, /** @type {number} */ y, /** @type {number} */ t, /** @type {THREE.Color} */ c) => ({ p: [n.x + n.nx * t, y, n.z + n.nz * t], c });
    const foot = base.clone().multiplyScalar(0.78), head = base.clone(), ledge = base.clone().lerp(dust, 0.25), back = base.clone().multiplyScalar(0.9);
    const out = [L.a.nx, 0, L.a.nz];
    s.quad(pt(L.a, L.a.yb, L.a.tb, foot), pt(L.b, L.b.yb, L.b.tb, foot), pt(L.b, L.b.yt, L.b.tt, head), pt(L.a, L.a.yt, L.a.tt, head), out);
    s.quad(pt(L.a, L.a.yt, L.a.tt, ledge), pt(L.b, L.b.yt, L.b.tt, ledge), pt(L.b, L.b.yt, L.b.tl, back), pt(L.a, L.a.yt, L.a.tl, back), [0, 1, 0]);
  }
  return s.done();
}

/** The scree apron as one geometry: a ribbon of three rows (against the face, the middle, the edge in the soil), flat-shaded. */
function apronGeo(/** @type {Apron[]} */ list) {
  const s = soup(), rows = (/** @type {Apron} */ a) => {
    const c0 = tone(a.hex, 1.05 * (0.94 + 0.12 * hash01(a.salt, 1, 2))), cm = tone(a.hex, 0.9 * (0.94 + 0.12 * hash01(a.salt, 2, 2))), c1 = tone(a.hex, 0.7).lerp(tone(SOIL, 0.8), 0.4);
    return [{ t: a.t0, y: a.y0, c: c0 }, { t: a.tm, y: a.ym, c: cm }, { t: a.t1, y: -0.05, c: c1 }];
  };
  for (let i = 0; i + 1 < list.length; i++) {
    const A = list[i], B = list[i + 1];
    if (Math.hypot(A.x - B.x, A.z - B.z) > 3.2) continue; // (not across the pass)
    const ra = rows(A), rb = rows(B);
    for (let r = 0; r < 2; r++) {
      const v = (/** @type {Apron} */ n, /** @type {{ t: number, y: number, c: THREE.Color }} */ q) => ({ p: [n.x + n.nx * q.t, q.y, n.z + n.nz * q.t], c: q.c });
      s.quad(v(A, ra[r]), v(B, rb[r]), v(B, rb[r + 1]), v(A, ra[r + 1]), [A.nx, 1.2, A.nz]);
    }
  }
  return s.done();
}

/** A fallen block: a lumpy squashed blob, half sunk, darker where it meets the ground. */
function blockGeo(/** @type {Block} */ H) {
  const g = K.blob(0, 0, 0, H.r, H.salt, { detail: 0, squash: 0.78 });
  g.translate(H.x, H.y + H.r * 0.15, H.z);
  const p = g.attributes.position, n = p.count, cols = /** @type {THREE.Color[]} */ ([]);
  for (let f = 0; f < n / 3; f++) {
    const y = (p.getY(f * 3) + p.getY(f * 3 + 1) + p.getY(f * 3 + 2)) / 3, up = Math.min(1, Math.max(0, y / (H.r * 0.8)));
    cols.push(tone(H.hex, (0.66 + 0.45 * up) * (0.92 + 0.16 * hash01(f, H.salt, 5))));
  }
  return colour(g, cols);
}

/** A lump of matrix: a flattened blob standing out of the face. */
function lumpGeo(/** @type {Lump} */ M) {
  const g = K.blob(0, 0, 0, M.r, M.salt, { detail: 0, squash: 1 });
  g.scale(1.1, 0.92, 0.3);
  g.translate(M.x, M.y, P.SKELETON.z - 0.55);
  const n = g.attributes.position.count / 3, cols = /** @type {THREE.Color[]} */ ([]);
  for (let f = 0; f < n; f++) cols.push(tone(M.hex, 0.88 + 0.24 * hash01(f, M.salt, 6)));
  return colour(g, cols);
}

/** One extra bone, in bone colour with a little tone to it. */
function boneGeo(/** @type {ReturnType<typeof boneExtras>[number]} */ b) {
  let g;
  if (b.kind === 'spine') { g = new THREE.ConeGeometry(b.c, b.a, 4); g.translate(0, b.a / 2, 0); g.scale(1.3, 1, 0.5); g.rotateZ(b.b); }
  else if (b.kind === 'tooth') { g = new THREE.ConeGeometry(0.065, 0.28, 4); }
  else if (b.kind === 'jaw') { g = new THREE.SphereGeometry(0.62, 7, 4); g.scale(1.65, 0.3, 0.42); g.rotateZ(0.12); }
  else if (b.kind === 'brow') { g = new THREE.SphereGeometry(0.4, 7, 4); g.scale(1.1, 0.4, 0.55); g.rotateZ(-0.15); }
  else { g = new THREE.SphereGeometry(0.17, 5, 3); }
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  out.translate(b.x, b.y, b.z);
  out.computeVertexNormals();
  const n = out.attributes.position.count / 3, cols = /** @type {THREE.Color[]} */ ([]);
  for (let f = 0; f < n; f++) cols.push(tone(BONE, 0.9 + 0.16 * hash01(f, b.x * 7, b.kind.length)));
  return colour(out, cols);
}

/** The rock pass's own grain, laid on the same way (8 m along, 4 m up), along whichever axis the face runs. */
function grainUv(/** @type {THREE.BufferGeometry} */ g) {
  const p = g.attributes.position, nr = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (Math.abs(nr.getZ(i)) >= Math.abs(nr.getX(i)) ? p.getX(i) : p.getZ(i)) / 8; uv[i * 2 + 1] = p.getY(i) / 4; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** How much of the wall detail the tier gets, as a pure count over the plan (a test reads it). */
export function wallCounts(/** @type {Parameters<typeof groundShare>[0]} */ tier, /** @type {Rock | undefined} */ rock) {
  const share = groundShare(tier);
  if (share === 0) return { layers: 0, apron: 0, blocks: 0, lumps: 0, bones: 0 };
  const plan = wallPlan(rock), keep = (/** @type {{ g: number }} */ s) => share === 1 || s.g % 2 === 0;
  return { layers: plan.layers.filter(keep).length, apron: plan.apron.filter(keep).length, blocks: plan.blocks.filter(keep).length, lumps: plan.lumps.length, bones: boneExtras().filter(keep).length };
}

/** The rock and the bone as two meshes in `scene` (null on a LITE tier, which keeps stage b's plain patches). */
export function createWallDetail(/** @type {{ scene: THREE.Scene, parent?: THREE.Object3D, tier?: Parameters<typeof groundShare>[0], rock?: Rock }} */ ctx) {
  const share = groundShare(ctx.tier);
  if (share === 0) return null;
  const keep = (/** @type {{ g: number }} */ s) => share === 1 || s.g % 2 === 0;
  const plan = wallPlan(ctx.rock);
  const rockParts = [layersGeo(plan.layers.filter(keep)), apronGeo(plan.apron.filter(keep)), ...plan.blocks.filter(keep).map(blockGeo), ...plan.lumps.map(lumpGeo)];
  const boneParts = boneExtras().filter(keep).map(boneGeo);
  const rockGeo = mergeGeometries(rockParts) ?? new THREE.BufferGeometry(), boneGeoAll = mergeGeometries(boneParts) ?? new THREE.BufferGeometry();
  for (const p of [...rockParts, ...boneParts]) p.dispose();
  grainUv(rockGeo);
  const rockMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, map: ctx.rock?.rockGrain() }), boneMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.8 });
  const rock = new THREE.Mesh(rockGeo, rockMat), bones = new THREE.Mesh(boneGeoAll, boneMat);
  rock.name = 'bonebrook:wall-detail'; bones.name = 'bonebrook:bone-detail';
  for (const m of [rock, bones]) {
    m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    (ctx.parent ?? ctx.scene).add(m);
  }
  const plain = ctx.scene.getObjectByName('bonebrookb:dug'); // the seven flat patches this rebuilds
  const plainWas = plain ? plain.visible : false;
  if (plain) plain.visible = false;
  let disposed = false;
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  return {
    rock, bones, triangles: tris(rockGeo) + tris(boneGeoAll), rockTriangles: tris(rockGeo), boneTriangles: tris(boneGeoAll),
    counts: { layers: plan.layers.filter(keep).length, apron: plan.apron.filter(keep).length, blocks: plan.blocks.filter(keep).length, lumps: plan.lumps.length, bones: boneParts.length },
    dispose() {
      if (disposed) return; disposed = true;
      rock.removeFromParent(); bones.removeFromParent(); rockGeo.dispose(); boneGeoAll.dispose(); rockMat.dispose(); boneMat.dispose();
      if (plain) plain.visible = plainWas;
    },
  };
}
