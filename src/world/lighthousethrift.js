// =============================================================================
// LIGHTHOUSE POINT: SEA THRIFT AND WIND-BENT GRASS (backlog LGT-2, 2026-12-09). Cushions of sea thrift (small pink
// pom-poms on a green cushion) along the plateau's lip and beside the path to the tower, and tufts of coastal
// grass that lean one way, the sea wind's (from the west sea, eastward and a little south).
//
// ONE noCast InstancedMesh, 'lighthouse:thrift', its own seeded stream (hash01 only; no Math.random, no clock).
// Every instance is the same clump (a cushion, four pom-poms, five blades): the grass-only tufts are the same
// clump sunk until only its blades show. The wind: one plain Object3D is registered with the walk's wind
// registry (render/wind.js), and the mesh re-lays its instances from that object's rotation just before it draws,
// so a frozen wind (reduced motion) leaves the still lean it was built with. LOW quality keeps every other one.
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './builder.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { PLATEAU_PATH_LINES } from './lighthouseparts.js';
import * as P from './lighthouseplan.js';

/** @typedef {{ x: number, y: number, z: number, yaw: number, k: number, lean: number, sink: number, thrift: boolean }} Clump */

export const THRIFT = Object.freeze({
  count: 56, // at HIGH; LOW keeps every other one
  trisPerClump: 27, // 6 (cushion) + 4 x 4 (pom-poms) + 5 (blades)
  inset: 1.0, // every clump stands at least this far inside the plateau's lip (and the cave's notch)
  band: 3.2, // a "lip" clump has the edge within this far
  gap: 1.7, // least distance between two clumps
  wind: Object.freeze({ x: 0.94, z: 0.34 }), // the way the grass leans (west sea to land, a little south)
  sink: 0.3, // a grass-only tuft stands this far down, so only its blades show
  swayAmp: 0.06, // radians, the wind registry's (a gust takes it to 1.4x)
});

const PINK = [0xf06fa8, 0xf48fb8, 0xe85a98, 0xf7a3c4];
const CUSHION = [0x4f7a3e, 0x5d8a46];
const BLADE = [0x6f9a4a, 0x86ad56, 0x5e8a3e];

/** A merged, vertex-coloured clump 0.55 m tall and 0.5 m across, standing upright (the lean is the instance's). */
export function clumpGeometry() {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number} */ hex, /** @type {number} */ shade = 1) => {
    c.setHex(hex).multiplyScalar(shade);
    for (const p of [a, b, d]) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); }
  };
  // the cushion: a six-sided low cone, wider at the foot
  const R = 0.26; const H = 0.16;
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2; const a1 = ((i + 1) / 6) * Math.PI * 2;
    tri([Math.cos(a0) * R, 0, Math.sin(a0) * R], [0, H, 0], [Math.cos(a1) * R, 0, Math.sin(a1) * R], CUSHION[i % 2], 0.95 + 0.1 * (i % 3) / 2);
  }
  // four pom-poms on the cushion's top: a tetrahedron each, pink
  const poms = [[0.06, 0.2, 0.04, 0.085], [-0.12, 0.17, -0.07, 0.075], [0.1, 0.16, -0.14, 0.07], [-0.04, 0.17, 0.16, 0.075]];
  poms.forEach(([x, y, z, r], k) => {
    const t = [[x + r, y + r, z + r], [x + r, y - r, z - r], [x - r, y + r, z - r], [x - r, y - r, z + r]];
    const hex = PINK[k];
    tri(t[0], t[1], t[2], hex, 1.05); tri(t[0], t[3], t[1], hex, 0.92); tri(t[0], t[2], t[3], hex, 0.98); tri(t[1], t[3], t[2], hex, 0.85);
  });
  // five blades round the cushion, each a thin triangle with its tip drawn out a little the way the wind goes
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4; const r0 = 0.1 + 0.05 * (i % 2); const hgt = 0.42 + 0.13 * ((i * 7) % 3) / 2;
    const bx = Math.cos(a) * r0; const bz = Math.sin(a) * r0;
    const tx = bx + Math.cos(a) * 0.1 + P_WIND_X * 0.06; const tz = bz + Math.sin(a) * 0.1 + P_WIND_Z * 0.06;
    const px = -Math.sin(a) * 0.035; const pz = Math.cos(a) * 0.035;
    tri([bx - px, 0, bz - pz], [bx + px, 0, bz + pz], [tx, hgt, tz], BLADE[i % 3], 0.9 + 0.12 * (i % 3));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const P_WIND_X = THRIFT.wind.x; const P_WIND_Z = THRIFT.wind.z;

/** The plan's ground, any one point's height, as a function. @typedef {{ y: (x: number, z: number) => number }} GroundY */

// Distance from (x, z) to the nearest bit of a path polyline, less the path's half width.
function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const [pts, w] of PLATEAU_PATH_LINES) {
    const line = /** @type {number[][]} */ (pts);
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]];
      const dx = b[0] - a[0]; const dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)) - /** @type {number} */ (w) / 2);
    }
  }
  return best;
}

// Points round (x, z) at radius r, eight ways: is every one of them still on the plateau's own level?
function ringOn(/** @type {GroundY} */ ground, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.3927;
    if (Math.abs(ground.y(x + Math.cos(a) * r, z + Math.sin(a) * r) - P.PLATEAU_Y) > 0.01) return false;
  }
  return true;
}

// Where a clump may stand: on the plateau, clear of the lip, the cave's notch, the paths, every collider and every perch.
export function thriftSpotOk(/** @type {GroundY} */ ground, /** @type {number} */ x, /** @type {number} */ z) {
  if (Math.abs(ground.y(x, z) - P.PLATEAU_Y) > 0.01) return false;
  if (!ringOn(ground, x, z, THRIFT.inset) || !ringOn(ground, x, z, THRIFT.inset * 0.5)) return false;
  if (pathGap(x, z) < 0.45) return false;
  for (const k of P.LIGHTHOUSE_COLLIDERS) if (Math.hypot(x - k.x, z - k.z) < k.r + 0.5) return false;
  for (const p of P.LIGHTHOUSE_PERCHES) if (Math.hypot(x - p.x, z - p.z) < 1.4) return false;
  if (x > P.COTTAGE.x - P.COTTAGE.w / 2 - 1 && x < P.COTTAGE.x + P.COTTAGE.w / 2 + 1 && z > P.COTTAGE.z - P.COTTAGE.d / 2 - 1 && z < P.COTTAGE.z + P.COTTAGE.d / 2 + 1) return false;
  if (x > P.GARDEN.minX - 0.8 && x < P.GARDEN.maxX + 0.8 && z > P.GARDEN.minZ - 0.8 && z < P.GARDEN.maxZ + 0.8) return false;
  if (Math.hypot(x - P.TOWER.x, z - P.TOWER.z) < P.STAIR.r + 1.6) return false; // the tower, its stair's foot and the lamp room's shadow
  if (Math.hypot(x - P.BELL.x, z - P.BELL.z) < 1.6 || Math.hypot(x - P.FLAGPOLE.x, z - P.FLAGPOLE.z) < 1.2) return false;
  return true;
}

/** Every spot (HIGH's list, in a fixed order), from the plan alone: the same on every walk. */
export function thriftClumps(/** @type {GroundY} */ ground) {
  /** @type {Clump[]} */ const all = [];
  const { minX, maxX, minZ, maxZ } = P.PLATEAU;
  const STEP = 1.6;
  for (let gx = minX; gx <= maxX; gx += STEP) {
    for (let gz = minZ; gz <= maxZ; gz += STEP) {
      const x = gx + (hash01(gx, gz, 7101) - 0.5) * STEP * 0.8; const z = gz + (hash01(gx, gz, 7102) - 0.5) * STEP * 0.8;
      if (!thriftSpotOk(ground, x, z)) continue;
      const lip = !ringOn(ground, x, z, THRIFT.band);
      const side = pathGap(x, z) < 1.9;
      if (!lip && !side) continue;
      if (hash01(gx, gz, 7103) > (lip ? 0.62 : 0.4)) continue;
      if (all.some((o) => Math.hypot(o.x - x, o.z - z) < THRIFT.gap)) continue;
      const grassOnly = hash01(gx, gz, 7104) < 0.38;
      all.push({
        x, y: P.PLATEAU_Y, z, yaw: hash01(gx, gz, 7105) * Math.PI * 2, k: 0.8 + hash01(gx, gz, 7106) * 0.55,
        lean: 0.2 + hash01(gx, gz, 7107) * 0.2, sink: grassOnly ? THRIFT.sink : 0.02, thrift: !grassOnly,
      });
    }
  }
  // thin by an even stride to the count (a short list is kept whole, and even so LOW can take exactly half)
  const n = Math.min(THRIFT.count, all.length - (all.length % 2));
  return Array.from({ length: n }, (_, i) => all[Math.floor((i * all.length) / n)]);
}

/** LOW keeps every other clump: exactly half. */
export const thriftFor = (/** @type {Clump[]} */ list, /** @type {boolean} */ low) => (low ? list.filter((_, i) => i % 2 === 0) : list);

const _m = new THREE.Matrix4(); const _p = new THREE.Vector3(); const _s = new THREE.Vector3();
const _q = new THREE.Quaternion(); const _q2 = new THREE.Quaternion(); const _q3 = new THREE.Quaternion();
const _along = new THREE.Vector3(); const _side = new THREE.Vector3(); const _up = new THREE.Vector3(0, 1, 0);

/** Lay every instance: the still lean plus `swayA` (along the wind) and `swayS` (across it), in radians. */
export function layClumps(/** @type {THREE.InstancedMesh} */ mesh, /** @type {Clump[]} */ list, swayA = 0, swayS = 0) {
  // rotating about the axis that stands across the wind lays the tip downwind: (wz, 0, -wx) x up = (wx, 0, wz)
  _along.set(THRIFT.wind.z, 0, -THRIFT.wind.x);
  _side.set(THRIFT.wind.x, 0, THRIFT.wind.z);
  list.forEach((o, i) => {
    _q.setFromAxisAngle(_up, o.yaw);
    _q2.setFromAxisAngle(_along, o.lean + swayA * (0.7 + 0.6 * o.k));
    _q3.setFromAxisAngle(_side, swayS);
    _q.premultiply(_q3).premultiply(_q2);
    _p.set(o.x, o.y - o.sink, o.z);
    _s.setScalar(o.k);
    mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

/**
 * Draw the clumps. `wind` is the walk's registry (optional: a picture page has none); `quality` is the water options' own. Returns the mesh, or null when the plateau has no room (it always has).
 */
export function drawThrift(/** @type {THREE.Object3D} */ parent, /** @type {GroundY} */ ground, { wind = null, quality = 'high' } = /** @type {{ wind?: { add(o: THREE.Object3D, opts: object): void } | null, quality?: string }} */ ({})) {
  const list = thriftFor(thriftClumps(ground), quality === 'low');
  if (!list.length) return null;
  const mat = litMaterial(0xffffff, { ...surfaceProps('foliage'), vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(clumpGeometry(), mat, list.length);
  mesh.name = 'lighthouse:thrift';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noCast = true;
  mesh.userData.thrift = { list, tris: THRIFT.trisPerClump * list.length };
  layClumps(mesh, list);
  mesh.computeBoundingSphere();
  if (wind) {
    // the sway is a plain object the registry turns (a frozen registry, reduced motion's, never turns it); the clumps follow its rotation just before they draw
    const sway = new THREE.Object3D();
    const cx = list.reduce((s, o) => s + o.x, 0) / list.length; const cz = list.reduce((s, o) => s + o.z, 0) / list.length;
    sway.position.set(cx, 0, cz);
    wind.add(sway, { sizeHint: 0.6, amplitude: THRIFT.swayAmp });
    mesh.userData.sway = sway;
    let last = NaN;
    mesh.onBeforeRender = () => {
      const k = sway.rotation.z * 31 + sway.rotation.x;
      if (k === last) return;
      last = k;
      layClumps(mesh, list, sway.rotation.z, sway.rotation.x);
    };
  }
  parent.add(mesh);
  return mesh;
}
