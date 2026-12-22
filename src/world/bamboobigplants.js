// Bamboo Mist beauty pass: big plants. The bamboo itself, in two merged meshes (culms, leaves), about 2,300 triangles, no collider, no light, no motion (so reduced motion is the same still frame).
//   What the grove lacked: its culms were bare straight tubes with a round green ball near the top. A real bamboo clump has culms of several ages (young green, old golden), arching tops, side branches with
//   feathery sprays of long narrow leaves that hang down, and pale sheathed shoots at its foot. So: (1) feathered leaf sprays on the stalks nearest the boards (wall and inner alike), (2) new clumps of
//   arching culms beside the boards, each with its own sprays and a leafy crown, (3) young sheathed shoots. Moso-like timber bamboo, as a cool lowland stream bank really grows it.
//   The kit (natureplant*.js) has no bamboo, so the culm and the spray are drawn here; the soft ground plants belong to other passes.
// Seeded only (hash01 and a mulberry32 stream), clear of the boards, the hut, the water and the posts. Part of the lazy stage: bamboostageb.js hands over each stalk it drew (note) and calls draw;
// the life hook calls thin() with the tier (LOW keeps about half, LITE none). No random number, no clock.
import * as THREE from 'three';
import * as P from './bambooplan.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';

export const BP = Object.freeze({ sprayed: 44, clumps: 4, perClump: 3, shoots: 6, culms: 'bamboo-bp:culms', leaves: 'bamboo-bp:leaves' });

/** @type {{ x: number, z: number, h: number, r: number, colour: number, wall: boolean }[]} */ let stalks = [];
/** Forget what the last draw noted (a new draw starts here). */
export function begin() { stalks = []; }
/** A bamboo stalk the stage drew (inner or wall). */
export function note(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ r, /** @type {number} */ colour, wall = false) { stalks.push({ x, z, h, r, colour, wall }); }

const GREENS = Object.freeze([0x5f8a4a, 0x6f9a52, 0x84a65a, 0x4f7a43]); // young to middle-aged leaf and culm greens
const GOLD = Object.freeze([0xb4ac62, 0xa6a05a]); // old culms turn straw-gold
const SHEATH = 0xc9b98a; // a young shoot's papery sheath

const _c = new THREE.Color();
/** @type {(hex: number, k?: number) => number[]} */
const rgb = (hex, k = 1) => { _c.setHex(hex); return [_c.r * k, _c.g * k, _c.b * k]; };

/** A growing list of coloured triangles. */
function makeBuf() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  return {
    pos, col,
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc) {
      pos.push(...a, ...b, ...c); col.push(...ca, ...cb, ...cc);
    },
    get tris() { return pos.length / 9; },
  };
}
/** @typedef {ReturnType<typeof makeBuf>} Buf */

/** One narrow leaf from `b` along unit `d`, `s` across; `L` long, `w` wide, drooping at the tip. Two triangles, darker at the base and paler at the tip. */
function leaf(/** @type {Buf} */ buf, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number[]} */ s, /** @type {number} */ L, /** @type {number} */ w, /** @type {number} */ hex, /** @type {number} */ tone) {
  const m = [b[0] + d[0] * L * 0.42, b[1] + d[1] * L * 0.42 + w * 0.25, b[2] + d[2] * L * 0.42];
  const m1 = [m[0] + s[0] * w / 2, m[1], m[2] + s[2] * w / 2], m2 = [m[0] - s[0] * w / 2, m[1], m[2] - s[2] * w / 2];
  const t = [b[0] + d[0] * L, b[1] + d[1] * L - L * 0.16, b[2] + d[2] * L];
  const base = rgb(hex, 0.8 * tone), mid = rgb(hex, 1.05 * tone), tip = rgb(hex, 1.3 * tone);
  buf.tri(b, m1, m2, base, mid, mid);
  buf.tri(m1, t, m2, mid, tip, mid);
}

/** A leafy spray: a short arching branch from `s0` outward along heading `a`, two leaves off its middle and a fan of narrow leaves hanging from its end (what makes a bamboo's foliage look feathered). */
function spray(/** @type {Buf} */ leaves, /** @type {Buf} */ wood, /** @type {number[]} */ s0, /** @type {number} */ a, /** @type {number} */ len, /** @type {number} */ hex, /** @type {number} */ seed, /** @type {number} */ nLeaves) {
  const ox = Math.cos(a), oz = Math.sin(a), sx = -oz, sz = ox;
  /** @type {(t: number) => number[]} */
  const at = (t) => [s0[0] + ox * len * t, s0[1] + len * (0.3 * t - 0.45 * t * t), s0[2] + oz * len * t];
  const bark = rgb(0x6d7a45), p0 = at(0), p1 = at(0.5), p2 = at(1), w = 0.03;
  for (const [u, v] of [[p0, p1], [p1, p2]]) {
    wood.tri(u, v, [v[0] + sx * w, v[1], v[2] + sz * w], bark, bark, bark);
    wood.tri(u, [v[0] + sx * w, v[1], v[2] + sz * w], [u[0] + sx * w, u[1], u[2] + sz * w], bark, bark, bark);
  }
  const size = 0.85 + 0.35 * hash01(s0[0], s0[2], seed);
  /** @type {(b: number[], phi: number, down: number, k: number) => void} */
  const one = (b, phi, down, k) => {
    const d = [Math.cos(phi) * 0.8, -down, Math.sin(phi) * 0.8], n = Math.hypot(d[0], d[1], d[2]), u = d.map((v) => v / n), an = Math.hypot(u[0], u[2]) || 1;
    leaf(leaves, b, u, [-u[2] / an, 0, u[0] / an], size * 0.5 * (0.75 + 0.5 * hash01(b[0] + k, b[2], seed + 5)), 0.13, hex, 0.9 + 0.25 * hash01(b[2], b[0] + k, seed + 7));
  };
  const mid = at(0.55);
  for (let j = 0; j < 4; j++) one(mid, a + (j < 2 ? 1 : -1) * (0.9 + 0.5 * (j % 2)), 0.5 + 0.05 * j, 1 + j);
  for (let i = 0; i < nLeaves; i++) one(p2, a + (i - (nLeaves - 1) / 2) * 0.62, 0.35 + 0.12 * Math.abs(i - (nLeaves - 1) / 2) + 0.1 * hash01(p2[0], p2[2], seed + i), 7 + i);
}

/** A crown of leaves at a culm's tip: seven leaves fanning out and drooping. */
function crown(/** @type {Buf} */ leaves, /** @type {number[]} */ tip, /** @type {number} */ hex, /** @type {number} */ seed) {
  const a0 = hash01(tip[0], tip[2], seed) * Math.PI * 2;
  for (let i = 0; i < 7; i++) {
    const a = a0 + (i * Math.PI * 2) / 7, ox = Math.cos(a), oz = Math.sin(a), d = [ox * 0.8, 0.45, oz * 0.8], n = Math.hypot(d[0], d[1], d[2]);
    leaf(leaves, [tip[0], tip[1] - 0.1, tip[2]], d.map((v) => v / n), [-oz, 0, ox], 0.5, 0.13, hex, 1);
  }
}

/** A tapered culm through `pts` (base to tip), four-sided, a node (a darker ring) at each point. */
function culm(/** @type {Buf} */ buf, /** @type {number[][]} */ pts, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ hex) {
  const N = 4, rings = pts.map((p, i) => {
    const t = i / (pts.length - 1), r = r0 + (r1 - r0) * t, dark = i % 2 ? 1 : 0.8;
    return { r, c: rgb(hex, dark), v: Array.from({ length: N }, (_, k) => [p[0] + Math.cos((k / N) * Math.PI * 2 + 0.4) * r, p[1], p[2] + Math.sin((k / N) * Math.PI * 2 + 0.4) * r]) };
  });
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let k = 0; k < N; k++) {
      const k2 = (k + 1) % N;
      buf.tri(A.v[k], A.v[k2], B.v[k], A.c, A.c, B.c);
      buf.tri(A.v[k2], B.v[k2], B.v[k], A.c, B.c, B.c);
    }
  }
}

/** Is (x, z) a place a new clump or shoot may stand (clear of the rim, the boards, the hut, the water, the posts and the spawn)? */
function free(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ gap) {
  const B = P.BAMBOO_BOUNDS;
  if (x < B.minX + 3 + r || x > B.maxX - 3 - r || z < B.minZ + 3 + r || z > B.maxZ - 3 - r) return false;
  if (P.pathGap(x, z) < gap + r || P.streamGap(x, z) < 1 + r || Math.hypot(x - P.POND.x, z - P.POND.z) < P.POND.r + 1 + r) return false;
  if (Math.hypot(x - P.HUT.x, z - P.HUT.z) < 6 + r || Math.hypot(x - P.BAMBOO_SPAWN.x, z - P.BAMBOO_SPAWN.z) < 4) return false;
  if (P.CHIME_POSTS.some((c) => Math.hypot(x - c.x, z - c.z) < 1.5 + r) || Math.hypot(x - P.HERON_POST.x, z - P.HERON_POST.z) < 1.5 + r) return false;
  return !P.bambooMistColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1 + r);
}

/** Where the new clumps and shoots stand: one clump near each anchor along the boards, beside them (never on them). [x, z] of the clump's heart, how many culms, and the shoots. */
const ANCHORS = Object.freeze([[-36, 15], [-24, 1], [-9, -10], [19, -9], [28.5, 0], [-8, 21]]);
export function clumpPlan() {
  const rnd = mulberry32(0xb4b0);
  /** @type {{ x: number, z: number, culms: { x: number, z: number, h: number, lean: number, heading: number, hex: number }[] }[]} */
  const out = [];
  for (let k = 0; k < BP.clumps; k++) {
    const [ax, az] = ANCHORS[k];
    for (let i = 0; i < 120; i++) {
      const x = ax + (rnd() - 0.5) * 8, z = az + (rnd() - 0.5) * 8;
      if (!free(x, z, 1.0, 1.4) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 5)) continue;
      const culms = [];
      for (let c = 0; c < BP.perClump; c++) {
        const a = rnd() * Math.PI * 2, d = 0.15 + rnd() * 0.55, old = rnd() < 0.3;
        culms.push({ x: Math.round((x + Math.cos(a) * d) * 100) / 100, z: Math.round((z + Math.sin(a) * d) * 100) / 100, h: Math.round((5.5 + rnd() * 4.5) * 10) / 10, lean: 0.6 + rnd() * 0.8, heading: a + (rnd() - 0.5) * 0.8, hex: old ? GOLD[Math.floor(rnd() * GOLD.length)] : GREENS[Math.floor(rnd() * GREENS.length)] });
      }
      out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, culms });
      break;
    }
  }
  return out;
}

/** The young shoots: short pale-sheathed culms close to the clumps. */
export function shootPlan() {
  const rnd = mulberry32(0x5b07);
  const clumps = clumpPlan();
  /** @type {{ x: number, z: number, h: number }[]} */
  const out = [];
  for (let i = 0; i < 200 && out.length < BP.shoots && clumps.length; i++) {
    const c = clumps[i % clumps.length], a = rnd() * Math.PI * 2, d = 0.9 + rnd() * 1.1, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
    if (free(x, z, 0.1, 1.2) && !out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.7)) out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, h: Math.round((1.1 + rnd() * 1.4) * 10) / 10 });
  }
  return out;
}

/** Where the wall's bamboo fills the picture from the boards (the landing's west wall, the south wall by the hut): [x, z, how many]. */
const FOCUS = Object.freeze([[-41, 21, 9], [-40, 8, 3], [-6, 31, 3], [14, 31, 4]]);
/** The noted stalks that get sprays: the inner ones nearest the boards, and the wall's nearest each focus (never two within 1.5 m of each other). */
export function sprayedStalks() {
  /** @type {typeof stalks} */ const out = [];
  const add = (/** @type {typeof stalks} */ list, /** @type {number} */ n) => {
    let got = 0;
    for (const s of list) {
      if (got >= n) break;
      if (s.h < 6 || out.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.5)) continue;
      out.push(s); got++;
    }
  };
  add(stalks.filter((s) => { const d = Math.hypot(s.x - P.BAMBOO_SPAWN.x, s.z - P.BAMBOO_SPAWN.z); return d > 6.5 && d < 18 && P.pathGap(s.x, s.z) > 3; }).sort((p, q) => Math.hypot(p.x - P.BAMBOO_SPAWN.x, p.z - P.BAMBOO_SPAWN.z) - Math.hypot(q.x - P.BAMBOO_SPAWN.x, q.z - P.BAMBOO_SPAWN.z)), 14); // the arrival view: the first thing a child sees
  add(stalks.filter((s) => !s.wall).sort((p, q) => P.pathGap(p.x, p.z) - P.pathGap(q.x, q.z)), BP.sprayed - 33);
  for (const [fx, fz, n] of FOCUS) add(stalks.filter((s) => s.wall).sort((p, q) => Math.hypot(p.x - fx, p.z - fz) - Math.hypot(q.x - fx, q.z - fz)), n);
  return out;
}

const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);

/** Builds the two meshes for `level` (1 all, 0.5 about half, 0 none). @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const wood = makeBuf(), leaves = makeBuf();
  const green = (/** @type {number} */ x, /** @type {number} */ z) => GREENS[Math.floor(hash01(x, z, 201) * GREENS.length)];
  sprayedStalks().forEach((s, i) => {
    if (!keep(i, level)) return;
    const hex = green(s.x, s.z), a0 = s.wall ? Math.atan2(-s.z, -s.x) + (hash01(s.x, s.z, 202) - 0.5) * 1.4 : hash01(s.x, s.z, 202) * Math.PI * 2; // the wall's sprays lean in over the boards
    for (let k = 0; k < 2; k++) {
      const y = 3.2 + k * 1.7, f = y / s.h, r = s.r * (1 - 0.2 * f), a = a0 + k * 2.4;
      spray(leaves, wood, [s.x + Math.cos(a) * r, y, s.z + Math.sin(a) * r], a + (hash01(s.x, s.z, 203 + k) - 0.5) * 0.6, 1.3 + hash01(s.x, s.z, 205 + k) * 0.7, hex, 210 + k, 10);
    }
    crown(leaves, [s.x, s.h, s.z], hex, 220);
  });
  clumpPlan().forEach((cl, i) => {
    if (!keep(i, level)) return;
    cl.culms.forEach((c, j) => {
      const ox = Math.cos(c.heading), oz = Math.sin(c.heading), pts = [];
      for (let n = 0; n <= 5; n++) { const t = n / 5; pts.push([c.x + ox * c.lean * t * t, c.h * t, c.z + oz * c.lean * t * t]); }
      culm(wood, pts.slice(0, 3), 0.07, 0.054, c.hex); culm(wood, pts.slice(2), 0.05, 0.028, c.hex); // two overlapping pieces: the foot stays a thin stem, the arching top is high above her reach (the solid-props test measures a piece from the ground up)
      const tip = pts[5], mid = pts[3];
      spray(leaves, wood, [mid[0], mid[1], mid[2]], c.heading + 2.2 * (j % 2 ? 1 : -1), 1.4, c.hex === GOLD[0] || c.hex === GOLD[1] ? GREENS[1] : c.hex, 230 + j, 10);
      crown(leaves, tip, GREENS[(i + j) % GREENS.length], 240 + j);
    });
  });
  shootPlan().forEach((s, i) => {
    if (!keep(i, level)) return;
    const pts = [[s.x, 0, s.z], [s.x + 0.04, s.h * 0.5, s.z], [s.x + 0.06, s.h, s.z]];
    culm(wood, pts, 0.08, 0.035, SHEATH);
    wood.tri([s.x - 0.04, s.h, s.z], [s.x + 0.16, s.h, s.z + 0.02], [s.x + 0.06, s.h + 0.3, s.z], rgb(0x7da060), rgb(0x7da060), rgb(0x9fbd78)); // the green tip showing
  });
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  /** @type {THREE.Mesh[]} */ const out = [];
  for (const [name, buf] of /** @type {const} */ ([[BP.culms, wood], [BP.leaves, leaves]])) {
    if (!buf.tris) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = false; m.receiveShadow = false;
    Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
    out.push(m);
  }
  return out;
}

/** Adds the two meshes to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** Re-draws the meshes for the tier (the life hook calls it once, when the walk starts): LITE none, LOW about half. */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {number} */ level) {
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === BP.culms || o.name === BP.leaves) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
