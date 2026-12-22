// =============================================================================
// SUNREED: THE BASE DRAWING. The ground's rise and tint, the paths laid over the slope, the river, the reed bank, the rail, the three jetties and the low wall. Every number is pyramidsplan.js's
// (the plan, behind sunreedplan.js); the pieces are painted one colour each and merged by the drawing kit (hollowkit.js): a handful of meshes. No Math.random, no clock.
// =============================================================================

import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { smoothstep, lerp3, lin } from './dressing.js';
import * as P from './pyramidsplan.js';

/** A box centred at (x, y, z). */
export const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, o = {}) => K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o);
/** A solid piece (it casts a shadow) in `hex`; `j` gives it its own tone. */
export const solid = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, j = 0, old = false) => kit.put('solid', M.paint, Object.assign(K.paint(geo, hex, j), { userData: { old } }));
/** A flat or far piece (no shadow) under its own bucket. */
export const flat = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, j = 0, old = false) => kit.put(key, M.paint, Object.assign(K.paint(geo, hex, j), { userData: { old } }), { noCast: true });

/** The kit's `meshes` mark: remembers which vertices of a merged mesh belong to pieces drawn `old` (the plain walls, drums, stalls and monuments sunreedbuilt.js rebuilds), so the life can cut exactly those out. */
export const markOld = (/** @type {THREE.Mesh} */ m, /** @type {THREE.BufferGeometry[]} */ pieces) => { let at = 0; /** @type {number[][]} */ const r = []; for (const p of pieces) { const n = p.attributes.position.count; if (p.userData.old) r.push([at, n]); at += n; } if (r.length) m.userData.oldRanges = r; };

// ---- the ground: the grass multiplied toward sand on the sand side, damp at the river, packed in the grain yard, rowed in the bean fields -------------------------------------------
const SAND = lin(P.LOOK.sand).map((v, i) => v / lin(P.LOOK.grass)[i]);
const DAMP = lin(0x6f8a4a).map((v, i) => v / lin(P.LOOK.grass)[i]);
const DUST = lin(P.LOOK.path).map((v, i) => v / lin(P.LOOK.grass)[i]);
const BEAN = lin(0x6f9a46).map((v, i) => v / lin(P.LOOK.grass)[i]);
const _g = [1, 1, 1];
/** The ground's tint at (x, z), a multiplier on the grass colour. */
export function sunreedGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.94 + 0.06 * Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.23 - x * 0.13) + 0.03 * Math.sin(x * 0.9 + z * 0.7);
  let c = [m, m, m];
  const sand = 1 - smoothstep(-12, -3, x); // the green gives out to sand over a few metres
  if (sand > 0) c = lerp3(c, [m * SAND[0], m * SAND[1], m * SAND[2]], sand);
  const damp = smoothstep(15, 21, x) * (1 - smoothstep(21.5, 23, x));
  if (damp > 0) c = lerp3(c, [m * DAMP[0], m * DAMP[1], m * DAMP[2]], damp * 0.7);
  const yard = 1 - smoothstep(P.GRAIN_YARD.r - 1.5, P.GRAIN_YARD.r + 0.5, Math.hypot(x - P.GRAIN_YARD.x, z - P.GRAIN_YARD.z));
  if (yard > 0) c = lerp3(c, [m * DUST[0], m * DUST[1], m * DUST[2]], yard * 0.8);
  for (const f of P.BEAN_FIELDS) {
    if (x > f.minX - 0.3 && x < f.maxX + 0.3 && z > f.minZ - 0.3 && z < f.maxZ + 0.3) c = lerp3(c, [m * BEAN[0] * (0.9 + 0.12 * Math.sin(z * 3.2)), m * BEAN[1], m * BEAN[2]], 0.8);
  }
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

/** Raises the ground mesh's vertices along the sand's slope (the plane is rotated flat: its local z is up). */
export function riseGround(/** @type {THREE.Mesh} */ lawn) {
  const pos = lawn.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, P.sandY(pos.getX(i)));
  pos.needsUpdate = true;
  lawn.geometry.computeVertexNormals();
}

// ---- the paths: quads laid over the slope, with a darker worn edge --------------------------------------------------------------------------------------------------------------
const PATH_LIFT = 0.03;
function pathStrip(/** @type {number[]} */ s, /** @type {number} */ w, /** @type {number} */ lift) {
  const [ax, az, bx, bz] = s;
  const len = Math.hypot(bx - ax, bz - az);
  const dx = (bx - ax) / len, dz = (bz - az) / len;
  const ext = w / 2; // the ends run on, so a bend has no wedge of grass in it
  const x0 = ax - dx * ext, z0 = az - dz * ext;
  const n = Math.max(1, Math.ceil((len + 2 * ext) / 1.25));
  /** @type {number[]} */ const pos = [];
  const at = (/** @type {number} */ i, /** @type {number} */ side) => {
    const t = (i / n) * (len + 2 * ext);
    const x = x0 + dx * t + dz * side * (w / 2), z = z0 + dz * t - dx * side * (w / 2);
    return [x, P.sandY(x) + lift, z];
  };
  for (let i = 0; i < n; i++) {
    const a = at(i, 1), b = at(i, -1), c = at(i + 1, 1), d = at(i + 1, -1);
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { // wound the other way round: flip so they face up
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); }
    g.computeVertexNormals();
  }
  return g;
}
export function drawPaths(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const g of P.PATHS) for (const s of g.segs) {
    flat(kit, M, 'flat', pathStrip([...s], g.w + 0.4, PATH_LIFT * 0.5), 0xb59660, 1);
    flat(kit, M, 'flat', pathStrip([...s], g.w, PATH_LIFT), P.LOOK.path, 1);
  }
}

// ---- the river, the reed bank, the rail, the jetties --------------------------------------------------------------------------------------------------------------------------
const flatQuad = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y) => K.place(new THREE.PlaneGeometry(x1 - x0, z1 - z0), (x0 + x1) / 2, y, (z0 + z1) / 2, { pitch: -Math.PI / 2 });
export function drawWater(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  flat(kit, M, 'flat', flatQuad(P.RIVER.minX, P.FAR_BANK.minX, -300, 300, 0.03), 0x93a79c); // the plan's warm grey-gold water, a little cooler so it reads as water in the dawn light
  for (const [x, w, hex] of [[33, 5, 0xa9b6a2], [27.5, 1.4, 0xb4baa0], [41, 2.5, 0xb0bba5]]) flat(kit, M, 'flat', flatQuad(x - w / 2, x + w / 2, -90, 90, 0.04), hex); // slow bands of light on the water
}
export function drawReeds(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const clear = (/** @type {number} */ z) => P.RAIL.gaps.some(([a, b]) => z > a - 1.6 && z < b + 1.6);
  for (let z = P.REED_BANK.minZ + 0.5; z < P.REED_BANK.maxZ; z += 0.7) {
    if (clear(z)) continue;
    for (let k = 0; k < 2; k++) {
      const x = 21.55 + hash01(z, k, 91) * 0.8, zz = z + (hash01(z, k, 92) - 0.5) * 0.6, h = 1.1 + hash01(z, k, 93) * 0.9;
      solid(kit, M, K.place(new THREE.ConeGeometry(0.07, h, 4, 1), x, h / 2, zz, { roll: (hash01(z, k, 94) - 0.5) * 0.3 }), k ? 0x8aa14e : 0x6f8c3e, hash01(z, k, 95));
    }
  }
}
export function drawRail(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const gaps = [...P.RAIL.gaps].sort((a, b) => a[0] - b[0]);
  let from = P.RAIL.minZ;
  /** @type {number[][]} */ const runs = [];
  for (const [a, b] of gaps) { runs.push([from, a - 0.3]); from = b + 0.3; }
  runs.push([from, P.RAIL.maxZ]);
  for (const [z0, z1] of runs) {
    solid(kit, M, box(0.1, 0.1, z1 - z0, P.RAIL.x, P.RAIL.h - 0.05, (z0 + z1) / 2), 0x8a6a45, 1);
    solid(kit, M, box(0.08, 0.07, z1 - z0, P.RAIL.x, P.RAIL.h * 0.55, (z0 + z1) / 2), 0x8a6a45, -1);
    for (let z = z0; z <= z1 + 0.01; z += 2) solid(kit, M, box(0.14, P.RAIL.h, 0.14, P.RAIL.x, P.RAIL.h / 2, z), 0x6e5435, hash01(z, 1, 5));
  }
}
export function drawJetties(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const { deck: d, id } of P.JETTIES) {
    const len = d.maxX - d.minX, w = d.maxZ - d.minZ, cx = (d.minX + d.maxX) / 2, cz = (d.minZ + d.maxZ) / 2;
    solid(kit, M, box(len, 0.1, w, cx, P.DECK_Y - 0.06, cz), 0x5f4a32);
    for (let x = d.minX + 0.2; x < d.maxX - 0.1; x += 0.5) flat(kit, M, 'flat', box(0.44, 0.02, w - 0.06, x + 0.22, P.DECK_Y + 0.005, cz), 0xa88459, hash01(x, id.charCodeAt(0), 3) * 2 - 1);
    for (let x = d.minX + 1.2; x <= d.maxX - 0.3; x += 2.5) for (const z of [d.minZ - 0.05, d.maxZ + 0.05]) solid(kit, M, K.place(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 6), x, 0.2, z), 0x4f3b27, hash01(x, z, 4));
  }
}

// ---- the low dry-stone wall along the whole west edge (drawn 0.8 m, standing on the sand's top) -----------------------------------------------------------------------------
export function drawWall(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const y0 = P.sandY(P.WALL.x);
  for (let z = P.WALL.minZ; z < P.WALL.maxZ; z += 0.95) {
    const h = P.WALL.drawH * (0.8 + 0.2 * hash01(z, 1, 21)), dz = 0.9 + 0.1 * hash01(z, 2, 22);
    solid(kit, M, box(0.8 + 0.1 * hash01(z, 3, 23), h, dz, P.WALL.x + (hash01(z, 4, 24) - 0.5) * 0.12, y0 + h / 2, z), P.LOOK.stone, hash01(z, 5, 25) * 2 - 1, true);
    solid(kit, M, box(0.55, 0.14, dz * 0.8, P.WALL.x + (hash01(z, 6, 26) - 0.5) * 0.15, y0 + h + 0.05, z + 0.1), P.LOOK.stone, hash01(z, 7, 27) * 2 - 1, true);
  }
}

/** The skirts under the lot: the far side of the river, the sand west of the wall (the monuments stand on it) and a hazy floor under all of it, so no edge of the world shows. */
export function drawSkirts(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  flat(kit, M, 'flat', flatQuad(-400, 400, -400, 400, -0.04), 0xa9ab6c);
  flat(kit, M, 'flat', flatQuad(P.FAR_BANK.minX, 400, -400, 400, 0.0), 0xb7ae78);
  flat(kit, M, 'flat', flatQuad(-400, -60, -400, 400, P.SAND_RISE.y), P.LOOK.sand);
}
