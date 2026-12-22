// Aurora Ice Bay beauty pass: the GROUND. The bay was one flat sheet of ice. Now it carries pack ice, the way a polar bay really freezes: big flat ice plates with a pale heaped lip and a darker gap, like floes that froze in pieces.
// The snow shore and the trails are left exactly as on main (round 2: the snow field, the wind ridges and the gravel with its stones are gone).
// One merged lit mesh (aurorag:ice), no light, no collider, no clock, no random number (a seeded stream), built once. LOW draws about half, LITE and bare none.
// Nothing moves, so reduced motion is the same still frame. Every plate is clear of the trails, the slide groove, the landmarks and every collider (groundSpots()).
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';
import * as P from './auroraplan.js';

export const GROUND_TRI_CAP = 2500;
const hex = (/** @type {number} */ h) => new THREE.Color(h);

/** @typedef {{ x: number, z: number, rx: number, rz: number, h: number, yaw: number, skew: number, ice: boolean }} Spot */
/** @typedef {{ tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} Ctx */
/** @typedef {{ pos: number[], col: number[] }} Bucket */

/** What a tier gets: 1 = everything, 0.5 = LOW (about half), 0 = LITE or bare (nothing). */
export function groundShare(/** @type {Ctx['tier']} */ tier) {
  const rung = tier?.rung ?? 0;
  if (tier?.bare || rung >= 7) return 0;
  return tier?.name === 'low' || tier?.shadows === false || rung >= 3 ? 0.5 : 1;
}

const noise = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) => { const h = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return h - Math.floor(h); };

// ---- where things go (pure: the same every call) -----------------------------------------------------------------------------------
const colliders = P.auroraColliders();
/** True when a round thing of radius r at (x, z) stands clear of the trails, the groove, every collider and every landmark. */
export function clear(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = P.AURORA_BOUNDS;
  if (x < B.minX + 3 + r * 0.3 || x > B.maxX - 3 - r * 0.3 || z < B.minZ + 4 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < r + 0.3 || P.slideGap(x, z) < r + 0.6) return false;
  if (colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 0.3)) return false;
  if (Math.hypot(x - P.LOOKOUT.x, z - P.LOOKOUT.z) < P.LOOKOUT.r + r + 1.5) return false;
  if (Math.hypot(x - P.CAVE.x, z - P.CAVE.z) < P.CAVE.r + r + 3.5) return false;
  if (Math.hypot(x - P.BENCH.x, z - P.BENCH.z) < r + 2) return false;
  if (P.FLOES.some((f) => f.z > -34 && Math.hypot(f.x - x, f.z - z) < f.r + r + 0.6)) return false;
  return !P.LAMPS.some((k) => Math.hypot(k.x - x, k.z - z) < r + 0.8);
}

/** Spots found by seeded rejection: each new one keeps `gap` metres from the earlier ones of its kind. */
function scatter(/** @type {() => number} */ rnd, /** @type {number} */ n, /** @type {number} */ gap, /** @type {(x: number, z: number) => boolean} */ zone, /** @type {(r: () => number) => { rx: number, rz: number, h: number, yaw: number, skew: number }} */ shape) {
  /** @type {Spot[]} */ const out = [];
  for (let tries = 0; out.length < n && tries < 1500; tries++) {
    const x = -29 + rnd() * 58, z = -31 + rnd() * 62, s = shape(rnd);
    if (!zone(x, z) || !clear(x, z, Math.max(s.rx, s.rz) * 0.7) || out.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) continue;
    out.push({ x, z, ...s, ice: P.onIce(x, z) });
  }
  return out;
}

/** Every discrete spot of the ground: the pack-ice plates. */
export function groundSpots() {
  const rnd = mulberry32(0xa07a6d);
  const lerp = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * rnd();
  const plates = scatter(rnd, 24, 3.6, (x, z) => P.onIce(x, z) && z < 4 && P.pathGap(x, z) < 10 && P.pathGap(x, z) > 1.5, () => ({ rx: lerp(1.3, 2.3), rz: lerp(1.1, 1.8), h: 0.07, yaw: lerp(0, 3), skew: 0 }));
  return { plates };
}

// ---- the drawing ------------------------------------------------------------------------------------------------------------------
function addTri(/** @type {Bucket} */ b, /** @type {number[][]} */ v, /** @type {THREE.Color[]} */ c) {
  const up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]);
  const order = up >= 0 ? [0, 1, 2] : [0, 2, 1]; // wound to face up
  for (const i of order) { b.pos.push(...v[i]); b.col.push(c[i].r, c[i].g, c[i].b); }
}

/** A flat-topped plate: `rad` and `prof` give each ring's radius and height share; `cols` each ring's colour. */
function dome(/** @type {Bucket} */ b, /** @type {Spot} */ s, /** @type {{ segs: number, rad: number[], prof: number[], cols: THREE.Color[], y0: number, tone: number }} */ o) {
  const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw), R = o.rad.length - 1;
  const vert = (/** @type {number} */ ring, /** @type {number} */ k) => {
    const a = (k / o.segs) * Math.PI * 2 + noise(s.x, s.z, ring) * 0.3, r = o.rad[ring] * (ring === R ? 0.9 + 0.2 * noise(s.x + k, s.z, 5) : ring ? 0.85 + 0.3 * noise(s.x, s.z + k, 6) : 0);
    const lx = Math.cos(a) * r, lz = Math.sin(a) * r;
    const y = o.y0 + s.h * o.prof[ring] * Math.max(0, 1 + s.skew * Math.cos(a) * (ring ? 1 : 0)) * (0.85 + 0.3 * noise(s.x + ring, s.z + k, 7));
    const col = o.cols[ring].clone().multiplyScalar(1 - o.tone + 2 * o.tone * noise(s.x + k, s.z + ring, 8));
    return { p: [s.x + (lx * s.rx) * ca + (lz * s.rz) * sa, y, s.z - (lx * s.rx) * sa + (lz * s.rz) * ca], col };
  };
  const centre = vert(0, 0);
  for (let k = 0; k < o.segs; k++) {
    const a = vert(1, k), c = vert(1, (k + 1) % o.segs);
    addTri(b, [centre.p, a.p, c.p], [centre.col, a.col, c.col]);
    for (let ring = 1; ring < R; ring++) {
      const p = vert(ring, k), q = vert(ring, (k + 1) % o.segs), r2 = vert(ring + 1, k), t = vert(ring + 1, (k + 1) % o.segs);
      addTri(b, [p.p, r2.p, q.p], [p.col, r2.col, q.col]);
      addTri(b, [q.p, r2.p, t.p], [q.col, r2.col, t.col]);
    }
  }
}

/** One merged mesh from a bucket. */
function toMesh(/** @type {Bucket} */ b, /** @type {string} */ name) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }));
  m.name = name;
  m.castShadow = false;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  return m;
}

/** The ground as an area-life piece: { update(), dispose(), meshes, triangles } or null when the tier gets none. */
export function createGround(/** @type {{ scene: THREE.Scene, tier?: Ctx['tier'] }} */ ctx) {
  const share = groundShare(ctx.tier);
  if (!share) return null;
  const keep = (/** @type {unknown} */ _v, /** @type {number} */ i) => share >= 1 || i % 2 === 0, S = groundSpots();
  /** @type {Bucket} */ const ice = { pos: [], col: [] };
  S.plates.filter(keep).forEach((s, i) => { // pack ice: a flat plate, a pale heaped lip, a darker gap round it
    const top = [0x9cc8e6, 0x6aaad4, 0xb4d6ee][i % 3];
    dome(ice, s, { segs: 6, rad: [0, 0.6, 0.86, 1], prof: [0.7, 0.75, 1, 0], cols: [hex(top), hex(top), hex(0xd4eaf8), hex(0x3d7cae)], y0: 0.009, tone: 0.03 });
  });
  const meshes = [toMesh(ice, 'aurorag:ice')];
  for (const m of meshes) ctx.scene.add(m);
  return {
    meshes,
    triangles: meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0),
    update() {},
    dispose() {
      for (const m of meshes) { ctx.scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
    },
  };
}
