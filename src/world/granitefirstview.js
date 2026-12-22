// GRANITE VALLEY, THE FIRST VIEW (life stage): what a young reader sees in the first ten seconds, from the overlook's slab down the first ramp to the camp. Real mountain-meadow and granite-ledge plants:
// tufts of bunchgrass (many bent blades, not a cone), lupine and paintbrush spikes of many tiny florets, mountain daisies, and bunchgrass tufts in the terrace's cracks. They grow in drifts beside the path
// and round the terrace's rim, never on the walk, the ramp, a collider or the water. One merged mesh (one draw call), seeded by hash01 of the place only, no light, no collider, no clock.
// HIGH draws all, LOW every other piece, LITE none (the place's own flowers and tufts are still there). Nothing moves, so reduced motion holds the same picture.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './graniteplan.js';

export const FIRSTVIEW_TRIS = 1500; // the pass's cap
const O = P.OVERLOOK, R = P.OVERLOOK_RAMP;
const rampGap = (/** @type {number} */ x, /** @type {number} */ z) => P.segDistance(x, z, R.x0, R.z0, R.x1, R.z1) - R.w / 2;
const colliders = () => P.graniteColliders();

/** Where a piece may stand: clear of every path, the ramp, the river, the pool, every collider, the arrival spot and the camp's middle. */
function clear(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number, r: number }[]} */ cols, /** @type {number} */ margin) {
  if (P.pathGap(x, z) < margin || rampGap(x, z) < margin + 0.3) return false;
  if (P.riverGap(x, z) < 1.2 || Math.hypot(x - P.POOL.x, z - P.POOL.z) < P.POOL.r + 1) return false;
  if (Math.hypot(x - P.GRANITE_SPAWN.x, z - P.GRANITE_SPAWN.z) < 2.4) return false;
  if (Math.hypot(x - P.CAMP.x, z - P.CAMP.z) < 2.2) return false;
  const d = Math.hypot(x - O.x, z - O.z);
  if (d > O.r - 0.5 && d < O.r + 1.3) return false; // the slab's edge and the foot of its wall
  for (const c of cols) if (Math.hypot(c.x - x, c.z - z) < c.r + 0.6) return false;
  return true;
}

/** @typedef {{ kind: 'grass' | 'lupine' | 'brush' | 'daisy', x: number, z: number, s: number, tone: number }} Piece */

/** The pieces, seeded: drifts of meadow flowers either side of the first path, the open lawn under the terrace, and a rim of grass and moss round the slab. Same every call. */
export function firstViewPlan() {
  const cols = colliders();
  /** @type {Piece[]} */ const out = [];
  const add = (/** @type {Piece['kind']} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ i, /** @type {number} */ margin = 0.5) => {
    if (clear(x, z, cols, margin)) out.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: 0.8 + hash01(i, 5, 305) * 0.5, tone: hash01(i, 6, 306) });
  };
  // meadow drifts: a centre, then pieces scattered round it (grass in the middle, flowers through it)
  const drifts = [[-38, 31], [-33.5, 25], [-27, 25], [-35, 19], [-27.5, 18.5], [-20, 20], [-31, 14], [-36, 10], [-26, 8.5], [-40, 24.5], [-42.5, 33.5], [-35.5, 34]];
  drifts.forEach(([cx, cz], d) => {
    for (let k = 0; k < 8; k++) {
      const i = d * 40 + k, a = hash01(i, 1, 301) * Math.PI * 2, r = 0.4 + hash01(i, 2, 302) * 2.6;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8, u = hash01(i, 3, 303);
      add(u < 0.44 ? 'grass' : u < 0.7 ? 'lupine' : u < 0.86 ? 'brush' : 'daisy', x, z, i);
    }
  });
  // the slab: bunchgrass and moss in the cracks at its rim, either side of the ramp's opening, and a few sprigs on the slab itself
  for (let k = 0; k < 12; k++) {
    const a = hash01(k, 1, 311) * Math.PI * 2, r = 2.4 + hash01(k, 2, 312) * (O.r - 3.4);
    const x = O.x + Math.cos(a) * r, z = O.z + Math.sin(a) * r;
    if ((Math.abs(z - O.z) < 2.2 && x > O.x) || x < O.x - 3.2) continue; // the ramp's mouth stays open; the tunnel's end stays bare
    const u = hash01(k, 3, 313);
    if (clear(x, z, cols, -9) && out.length < 125) out.push({ kind: u < 0.8 ? 'grass' : 'daisy', x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: 0.9 + hash01(k, 5, 315) * 0.5, tone: hash01(k, 6, 316) });
  }
  // bunchgrass in the slab's cracks, behind and beside her first steps (where the walk camera looks down on the stone), the ramp's mouth left open
  [[-50.6, 25.6, 0], [-49.5, 25.0, 1], [-48.3, 24.9, 0], [-51.6, 27.4, 1], [-50.8, 33.0, 0], [-49.4, 33.4, 1], [-48.2, 33.1, 0], [-51.7, 31.0, 1]].forEach(([x, z, daisy], k) => {
    out.push({ kind: daisy ? 'daisy' : 'grass', x, z, s: 1.05 + hash01(k, 5, 317) * 0.4, tone: hash01(k, 6, 318) });
  });
  return out;
}

const UP = [0, 1, 0];
/** Builds triangles into flat arrays. Colours are per vertex; the normals lean up so a thin blade is lit like the ground it grows from, from either side. */
function sink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nor = [];
  const c = new THREE.Color();
  const v = (/** @type {number[]} */ p, /** @type {number} */ hex, /** @type {number} */ k) => { c.setHex(hex); pos.push(p[0], p[1], p[2]); col.push(c.r * k, c.g * k, c.b * k); nor.push(...UP); };
  return {
    pos, col, nor,
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number} */ hex, ka = 1, kb = 1, kd = 1) { v(a, hex, ka); v(b, hex, kb); v(d, hex, kd); },
  };
}

/** One bent blade of grass: a base quad, a narrower middle and a leaning tip: three triangles. (yaw: where it leans; lean: how far the tip is out; droop: how much the tip sinks.) */
function blade(/** @type {ReturnType<typeof sink>} */ s, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ h, /** @type {number} */ w, /** @type {number} */ lean, /** @type {number} */ hex, /** @type {number} */ tipHex) {
  const dx = Math.cos(yaw), dz = Math.sin(yaw), px = -dz, pz = dx;
  const bl = [x - px * w / 2, y, z - pz * w / 2], br = [x + px * w / 2, y, z + pz * w / 2];
  const mx = x + dx * lean * 0.3, mz = z + dz * lean * 0.3, my = y + h * 0.58;
  const ml = [mx - px * w * 0.34, my, mz - pz * w * 0.34], mr = [mx + px * w * 0.34, my, mz + pz * w * 0.34];
  const tip = [x + dx * lean, y + h * 0.9, z + dz * lean];
  s.tri(bl, br, mr, hex, 0.62, 0.62, 0.95); s.tri(bl, mr, ml, hex, 0.62, 0.95, 0.95); s.tri(ml, mr, tip, tipHex, 0.95, 0.95, 1.08);
}

const GRASS = [[0x5f8f3e, 0x8fb455], [0x6b9a46, 0xa3bd5c], [0x56863a, 0x86ad50]];
function grassClump(/** @type {ReturnType<typeof sink>} */ s, /** @type {Piece} */ p, /** @type {number} */ y, /** @type {number} */ blades) {
  const [base, tip] = GRASS[Math.floor(p.tone * 3) % 3];
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI * 2 + p.tone * 6, r = 0.03 + 0.05 * hash01(b, p.x * 10, 321);
    const h = (0.4 + 0.35 * hash01(b, p.z * 10, 322)) * p.s;
    blade(s, p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r, a + (hash01(b, 7, 323) - 0.5) * 0.7, h, 0.085 * p.s, h * (0.4 + 0.4 * hash01(b, 8, 324)), base, tip);
  }
}

/** A spike of florets: a stem, a rosette of leaves, then tiers of three small flaps each, deepest in colour at the foot and lightest at the top (a lupine, or a paintbrush with red bracts). */
function spike(/** @type {ReturnType<typeof sink>} */ s, /** @type {Piece} */ p, /** @type {number} */ y, /** @type {number} */ tiers, /** @type {number[]} */ cols, /** @type {number} */ height) {
  const H = height * p.s, lean = (p.tone - 0.5) * 0.14, ya = p.tone * 6.28;
  blade(s, p.x, y, p.z, ya, H * 0.9, 0.03, H * lean * 1.4, 0x5d8a3c, 0x5d8a3c);
  for (let l = 0; l < 2; l++) blade(s, p.x, y, p.z, ya + l * 3.14 + 0.5, 0.26 * p.s, 0.07, 0.2 * p.s, 0x4f8038, 0x6f9a45);
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), cy = y + H * (0.46 + 0.54 * f), cx = p.x + H * lean * (0.46 + 0.54 * f) * 1.4 * 0.5, rr = 0.075 * (1 - f * 0.6) * p.s * 1.1, col = cols[Math.min(cols.length - 1, Math.floor(f * cols.length))];
    for (let k = 0; k < 3; k++) {
      const a = ya + t * 0.9 + (k * Math.PI * 2) / 3, dx = Math.cos(a), dz = Math.sin(a), px = -dz * 0.05 * p.s, pz = dx * 0.05 * p.s;
      s.tri([cx + dx * rr + dx * 0.02, cy + 0.06 * p.s, cz(p, dz, rr)], [cx + px, cy - 0.04 * p.s, p.z + pz], [cx - px, cy - 0.04 * p.s, p.z - pz], col, 1.12, 0.78, 0.78);
    }
  }
}
const cz = (/** @type {Piece} */ p, /** @type {number} */ dz, /** @type {number} */ rr) => p.z + dz * rr + dz * 0.02;

/** A mountain daisy: a short stem and seven white-yellow petals round a yellow eye, held a little above the leaves. */
function daisy(/** @type {ReturnType<typeof sink>} */ s, /** @type {Piece} */ p, /** @type {number} */ y) {
  const h = 0.34 * p.s, ya = p.tone * 6.28, tx = p.x + Math.cos(ya) * 0.05, tz = p.z + Math.sin(ya) * 0.05;
  blade(s, p.x, y, p.z, ya, h, 0.025, 0.06, 0x5d8a3c, 0x5d8a3c);
  const white = p.tone < 0.6 ? 0xf6f1e4 : 0xf2d24a;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, a2 = ((k + 1) / 6) * Math.PI * 2, rp = 0.085 * p.s;
    s.tri([tx, y + h, tz], [tx + Math.cos(a - 0.12) * rp, y + h + 0.03, tz + Math.sin(a - 0.12) * rp], [tx + Math.cos(a2 - 0.3) * rp * 0.7, y + h + 0.02, tz + Math.sin(a2 - 0.3) * rp * 0.7], white, 1.25, 1.15, 1.05);
  }
  s.tri([tx - 0.025, y + h + 0.012, tz - 0.01], [tx + 0.025, y + h + 0.012, tz - 0.01], [tx, y + h + 0.012, tz + 0.03], 0xe0a420, 1, 1, 1);
}

const LUPINE = [0x6d58bf, 0x8a72d4, 0xb0a0e6], BRUSH = [0x5d8a3c, 0xc0392b, 0xe0553a];
/** The merged geometry for a setting ('high' | 'low' | 'lite'), standing on `gy`. LITE: null. LOW: every other piece. */
export function firstViewGeometry(/** @type {'high' | 'low' | 'lite'} */ tier, /** @type {(x: number, z: number) => number} */ gy) {
  if (tier === 'lite') return null;
  const s = sink(), plan = firstViewPlan();
  const piece = (/** @type {Piece} */ p) => {
    const y = gy(p.x, p.z) + 0.02;
    if (p.kind === 'grass') grassClump(s, p, y, 5);
    else if (p.kind === 'lupine') spike(s, p, y, 5, LUPINE, 0.8);
    else if (p.kind === 'brush') spike(s, p, y, 4, BRUSH, 0.55);
    else daisy(s, p, y);
  };
  const tris = () => s.pos.length / 9;
  if (tier === 'low') { // every other piece, and never past half of what HIGH draws
    for (const p of plan) piece(p);
    const half = tris() / 2;
    s.pos.length = s.col.length = s.nor.length = 0;
    plan.forEach((p, i) => { if (i % 2 === 0) { const n0 = s.pos.length; piece(p); if (tris() > half) { s.pos.length = n0; s.col.length = n0; s.nor.length = n0; } } });
  } else for (const p of plan) piece(p);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
  g.computeBoundingSphere();
  return g;
}

/** The first view's mesh as a life piece: { object, update, dispose, stats }. `tier` is 'high' | 'low' | 'lite'. Nothing moves (reduced motion or not). */
export function createFirstView(/** @type {{ tier?: 'high' | 'low' | 'lite', gy: (x: number, z: number) => number }} */ o) {
  const tier = o.tier ?? 'high', geo = firstViewGeometry(tier, o.gy);
  const group = new THREE.Group();
  group.name = 'granite:firstview';
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  if (geo) { const m = new THREE.Mesh(geo, mat); m.name = 'granite:firstview:mesh'; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; group.add(m); }
  return { object: group, update() {}, dispose() { geo?.dispose(); mat.dispose(); }, stats: { triangles: geo ? geo.attributes.position.count / 3 : 0, draws: geo ? 1 : 0 } };
}
