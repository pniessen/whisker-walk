// THE GREAT WALL: THE FIRST VIEW (a beauty pass: arrival to the first bend). Before, the walk began on a bare tan smear: the shoulder's worn path had no edge, no grain and nothing to follow, so the eye
// had nowhere to go and the wall beyond looked like it belonged to another picture. Here the path is a PAVED TRAIL of hand-laid flagstones, as a hillside path beside a real wall is: two staggered rows of
// irregular five- and six-sided slabs, each a worn dome of its own tone (limestone and a warmer sandstone, lighter at the middle where feet wear it), the joints left to show the path's own earth, the
// rows thinning out toward the first tower so the trail seems to lead in and fade, with small mossy stones and tufts of grass set along its edges in loose groups where the rain washes soil from the verge.
// True to the place: a flagged footpath of local limestone and sandstone along a ridge wall, edged with a few lichened stones, is what such a hillside carries; nothing here is a sign, a word or an object of worship.
// Look only: ONE merged, non-casting, static mesh (one draw call, no see-through layer), slabs at most 4 cm proud and sunk below the ground along their edges, no collider, no light, no random number
// (hash01 of the place). Nothing moves, so reduced motion shows the same frame. LOW lays every other slab and stone (about half), LITE (bare, rung 7 or more) lays nothing.
// Part of the lazy life stage (greatwallstagelife.js); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';
import { stoneLevel } from './greatwallstone.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** The trail: its first and last x, the z of its middle, the two rows' offsets and the slab spacing. It runs along the shoulder's worn path, south of the first tower's platform and north of every pine. */
/** The trail's middle at x: it starts on the arrival line and bends south past the first tower's foot (its platform ends at z 15.7). */
export const trailZ = (/** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x + 38) / 12)); return TRAIL.z0 + (TRAIL.z1 - TRAIL.z0) * t * t * (3 - 2 * t); };
export const TRAIL = Object.freeze({ x0: -51, x1: -4, z0: 16.5, z1: 17.6, rows: Object.freeze([-0.62, 0.62]), step: 1.4, rMin: 0.5, rMax: 0.68, lift: 0.04 });
const TONES = Object.freeze([0xbfb293, 0xb3a583, 0xb9aa89, 0xa89a77, 0xc0b393, 0xb5a47f, 0xa49880]);
const EARTH = 0x9c8c62, MOSS = 0x7d8f58, EDGE = Object.freeze([0xa89a7c, 0x9a8f78, 0xb1a384, 0x8f8670]);

/** @typedef {{ x: number, z: number, r: number, n: number, turn: number, tone: number, wear: number }} Slab */
/** @typedef {{ x: number, z: number, h: number, turn: number, tone: number }} Tuft */
/** @typedef {{ x: number, z: number, r: number, squash: number, turn: number, tone: number, moss: number }} Stone */

/** True for the trail's north side beside a tower's foot (its platform ends at z 15.7, close to the verge). */
const nearTower = (/** @type {number} */ x, /** @type {number} */ side) => side < 0 && P.TOWER_XS.some((cx) => Math.abs(x - cx) < 4.5);

/** The slabs and edge stones of one level ('high', 'low', 'lite'): plain numbers, the same every time. */
export function pathPlan(/** @type {string} */ level) {
  /** @type {Slab[]} */ const slabs = [];
  /** @type {Stone[]} */ const stones = [];
  /** @type {Tuft[]} */ const tufts = [];
  if (level === 'lite') return { slabs, stones, tufts };
  const len = TRAIL.x1 - TRAIL.x0;
  TRAIL.rows.forEach((off, row) => {
    for (let x = TRAIL.x0 + row * TRAIL.step * 0.5, i = 0; x < TRAIL.x1; x += TRAIL.step * (0.92 + 0.16 * hash01(x, row, 201)), i++) {
      const t = (x - TRAIL.x0) / len;
      if (hash01(x, row, 202) < 0.9 * t ** 1.6) continue; // the trail thins out as it leads in
      const r = TRAIL.rMin + (TRAIL.rMax - TRAIL.rMin) * hash01(x, row, 203);
      slabs.push({ x: Math.round(x * 100) / 100, z: Math.round((trailZ(x) + off + (hash01(x, row, 204) - 0.5) * 0.3) * 100) / 100, r, n: hash01(x, row, 205) < 0.5 ? 5 : 6, turn: hash01(x, row, 206) * 6.28, tone: Math.floor(hash01(x, row, 207) * TONES.length), wear: 0.5 + 0.5 * hash01(x, row, 208) });
    }
  });
  for (const side of [-1, 1]) {
    for (let x = TRAIL.x0 + 1.5; x < TRAIL.x1 - 6; x += 3.2 + 2.4 * hash01(x, side, 211)) {
      if (hash01(x, side, 212) < 0.25 || nearTower(x, side)) continue;
      const n = 1 + Math.floor(hash01(x, side, 213) * 2.6);
      for (let k = 0; k < n; k++) {
        const sx = x + k * 0.55 + (hash01(x, k, 214) - 0.5) * 0.3, off = side * (1.5 + 0.25 * hash01(sx, side, 215));
        stones.push({ x: Math.round(sx * 100) / 100, z: Math.round((trailZ(sx) + off + (hash01(sx, k, 216) - 0.5) * 0.3) * 100) / 100, r: 0.17 + 0.14 * hash01(sx, side, 217), squash: 0.5 + 0.2 * hash01(sx, side, 218), turn: hash01(sx, side, 219) * 6.28, tone: Math.floor(hash01(sx, k, 220) * EDGE.length), moss: hash01(sx, side, 221) });
      }
    }
  }
  for (let x = TRAIL.x0 + 0.4; x < TRAIL.x1 - 4; x += 1.9 + 1.3 * hash01(x, 3, 251)) {
    for (const side of [-1, 1]) {
      if (hash01(x, side, 252) < 0.3 || nearTower(x, side)) continue;
      const tx = x + (hash01(x, side, 253) - 0.5) * 0.8;
      tufts.push({ x: Math.round(tx * 100) / 100, z: Math.round((trailZ(tx) + side * (1.2 + 0.5 * hash01(x, side, 254))) * 100) / 100, h: 0.24 + 0.2 * hash01(x, side, 255), turn: hash01(x, side, 256) * 6.28, tone: hash01(x, side, 257) });
    }
  }
  if (level === 'low') return { slabs: slabs.filter((_, i) => i % 2 === 0), stones: stones.filter((_, i) => i % 2 === 0), tufts: tufts.filter((_, i) => i % 2 === 0) };
  return { slabs, stones, tufts };
}

/** @param {number[]} out @param {number[]} col */
function push(out, col, /** @type {number[]} */ p, /** @type {THREE.Color} */ c) { out.push(...p); col.push(c.r, c.g, c.b); }

/** The plan as one non-indexed geometry (flat-shaded): each slab a worn dome (centre lighter, rim darker) with a skirt sunk below the ground, each edge stone a squashed rough lump. */
export function pathGeometry(/** @type {ReturnType<typeof pathPlan>} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const rim = new THREE.Color(), mid = new THREE.Color(), foot = new THREE.Color(EARTH), tmp = new THREE.Color();
  const gy = (/** @type {number} */ x) => P.shoulderY(x);
  for (const s of plan.slabs) {
    mid.set(TONES[s.tone]).multiplyScalar(0.98 + 0.04 * s.wear);
    const ring = [];
    for (let k = 0; k < s.n; k++) {
      const a = s.turn + (k / s.n) * Math.PI * 2 + (hash01(s.x, k, 231) - 0.5) * 0.5, rr = s.r * (0.82 + 0.3 * hash01(s.x + k, s.z, 232));
      const x = s.x + Math.cos(a) * rr * 1.12, z = s.z + Math.sin(a) * rr * 0.88, xi = s.x + (x - s.x) * 0.8, zi = s.z + (z - s.z) * 0.8;
      ring.push({ x, z, yOut: gy(x) - 0.025, xi, zi, yIn: gy(xi) + TRAIL.lift * (0.7 + 0.3 * hash01(x, z, 233)) });
    }
    tmp.copy(mid).multiplyScalar(0.97);
    const lip = new THREE.Color().copy(mid).multiplyScalar(0.74).lerp(foot, 0.3).lerp(new THREE.Color(MOSS), 0.25 * (1 - s.wear));
    const cy = gy(s.x) + TRAIL.lift;
    for (let k = 0; k < s.n; k++) {
      const a = ring[k], b = ring[(k + 1) % s.n];
      push(pos, col, [s.x, cy, s.z], mid); push(pos, col, [b.xi, b.yIn, b.zi], tmp); push(pos, col, [a.xi, a.yIn, a.zi], tmp); // the dome's top, a fan (facing up)
      push(pos, col, [a.xi, a.yIn, a.zi], tmp); push(pos, col, [b.xi, b.yIn, b.zi], tmp); push(pos, col, [a.x, a.yOut, a.z], lip); // the worn bevel down into the soil, two triangles
      push(pos, col, [b.xi, b.yIn, b.zi], tmp); push(pos, col, [b.x, b.yOut, b.z], lip); push(pos, col, [a.x, a.yOut, a.z], lip);
    }
  }
  const ico = new THREE.IcosahedronGeometry(1, 0).toNonIndexed();
  const ip = ico.attributes.position;
  for (const s of plan.stones) {
    const base = gy(s.x), c = Math.cos(s.turn), sn = Math.sin(s.turn);
    mid.set(EDGE[s.tone]);
    for (let v = 0; v < ip.count; v++) {
      const ux = ip.getX(v), uy = ip.getY(v), uz = ip.getZ(v), j = 0.85 + 0.3 * hash01(Math.round(ux * 50) + s.x, Math.round(uy * 50) + Math.round(uz * 50), 241);
      const lx = ux * j * s.r * 1.15, lz = uz * j * s.r * 0.9, y = base + Math.max(-0.08, uy * j * s.r * s.squash) - 0.02;
      const x = s.x + lx * c - lz * sn, z = s.z + lx * sn + lz * c;
      tmp.copy(mid).multiplyScalar(0.86 + 0.14 * Math.max(0, uy)).lerp(rim.set(MOSS), uy > 0.3 ? 0.3 * s.moss : 0);
      pos.push(x, y, z); col.push(tmp.r, tmp.g, tmp.b);
    }
  }
  const root = new THREE.Color(0x587a3c), tip = new THREE.Color(0xa3b866);
  for (const t of plan.tufts) { // a tuft of grass: four leaning blades, each one triangle, dark at the root and light at the tip
    const base = gy(t.x) - 0.02;
    for (let k = 0; k < 4; k++) {
      const a = t.turn + k * 1.571 + hash01(t.x, k, 261) * 0.5, lean = 0.08 + 0.12 * hash01(t.z, k, 262), hh = t.h * (0.7 + 0.5 * hash01(t.x, k + 5, 263)), ox = Math.cos(a) * 0.05, oz = Math.sin(a) * 0.05;
      const px = -Math.sin(a) * 0.03, pz = Math.cos(a) * 0.03;
      tmp.copy(root).lerp(tip, t.tone * 0.25);
      push(pos, col, [t.x + ox - px, base, t.z + oz - pz], tmp); push(pos, col, [t.x + ox + px, base, t.z + oz + pz], tmp);
      push(pos, col, [t.x + ox + Math.cos(a) * lean, base + hh, t.z + oz + Math.sin(a) * lean], tip);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Adds the trail to a scene; returns what to give back (`info`, `dispose`) or null when LITE lays nothing. Static: reduced motion shows the same frame. */
export function addPath(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier, /** @type {boolean} */ _reducedMotion = false) {
  const plan = pathPlan(stoneLevel(tier));
  if (!plan.slabs.length) return null;
  const geo = pathGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'greatwall:firstview';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return {
    mesh, plan,
    info: Object.freeze({ triangles: geo.attributes.position.count / 3, drawCalls: 1 }),
    dispose() { if (done) return; done = true; scene.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}
