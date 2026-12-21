// THE LONG HILL: THE BASE DRAWING. The ground's rise and tint, and the packed-earth paths laid over the climb. Every number is hillpathplan.js's and hillpathground.js's; the pieces are painted one colour each and merged by the drawing kit
// (hollowkit.js): a handful of meshes. No Math.random, no clock.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { smoothstep, lerp3, lin } from './dressing.js';
import * as P from './hillpathplan.js';
import { litMaterial } from '../render/materials.js';
import { nearShape, terrainY, meshY, legBreaks, legY } from './hillpathground.js';

export const GRASS = 0x7d9f66; // the hill's moss and grass

const MOSS = lin(0x587f47).map((v, i) => v / lin(GRASS)[i]); // the banks beside the path
const LOAM = lin(0x8d8a55).map((v, i) => v / lin(GRASS)[i]); // the drier far hillside
const _g = [1, 1, 1];
/** The ground's tint at (x, z): a mottle of green, mossier on the banks. */
export function hillGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.27 + Math.sin(z * 0.19) * 2) * Math.cos(z * 0.23 - x * 0.12) + 0.03 * Math.sin(x * 0.8 + z * 0.65);
  let c = [m, m, m];
  const gap = nearShape(x, z).gap;
  const moss = smoothstep(-0.2, 0.6, gap) * (1 - smoothstep(2.2, 6, gap));
  if (moss > 0) c = lerp3(c, [m * MOSS[0], m * MOSS[1], m * MOSS[2]], moss * 0.85);
  const far = smoothstep(6, 18, gap);
  if (far > 0) c = lerp3(c, [m * LOAM[0], m * LOAM[1], m * LOAM[2]], far * 0.4);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

// ---- the ground: one mesh, fine round the walk and wide beyond it ----------------------------------------------------------------------------------------------------------------------------
const CELL = 1.75; // metres per cell in the walked part
/** Grid lines from -reach to reach: every CELL inside `dense`, then a few wide steps out to the haze. */
function lines(/** @type {number} */ dense, /** @type {number[]} */ outer) {
  const n = Math.ceil(dense / CELL), out = [];
  for (let i = -n; i <= n; i++) out.push(i * CELL);
  const edge = n * CELL;
  return [...outer.map((o) => -edge - o).reverse(), ...out, ...outer.map((o) => edge + o)];
}
export function drawGround(/** @type {THREE.Scene} */ scene) {
  const xs = lines(P.HILLPATH_BOUNDS.maxX + 1.5, [5, 12, 24, 46, 80, 120, 180]), zs = lines(P.HILLPATH_BOUNDS.maxZ + 3, [6, 14, 28, 55, 90, 140, 200]);
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), base = lin(GRASS);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = (j * nx + i) * 3, x = xs[i], z = zs[j], t = hillGroundTint(x, z);
    pos[k] = x; pos[k + 1] = meshY(x, z); pos[k + 2] = z;
    col[k] = base[0] * t[0]; col[k + 1] = base[1] * t[1]; col[k + 2] = base[2] * t[2];
  }
  const index = [];
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, litMaterial(0xffffff, { vertexColors: true, roughness: 0.96 }));
  mesh.name = 'hillpath:ground';
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { ground: true, noCast: true, noContactShadow: true, noMerge: true }); // the walk's one tag for the lawn
  scene.add(mesh);
  return mesh;
}

// ---- the paths: ribbons draped on the climb, with a darker worn edge ------------------------------------------------------------------------------------------------------------------
/** One ribbon along a straight run, `w` wide, following `yAt(d)` (d metres from its start); it runs on half a width at each end so a bend has no wedge of grass in it. */
function ribbonGeo(/** @type {number[]} */ seg, /** @type {number} */ w, /** @type {number} */ lift, /** @type {(d: number) => number} */ yAt, /** @type {number[]} */ breaks) {
  const [ax, az, bx, bz] = seg;
  const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, ext = w / 2;
  /** @type {number[]} */ const ds = [-ext];
  for (let d = 1; d < len; d++) ds.push(d);
  ds.push(len + ext, ...breaks);
  ds.sort((a, b) => a - b);
  /** @type {number[]} */ const pos = [];
  const at = (/** @type {number} */ d, /** @type {number} */ side) => [ax + dx * d + dz * side * (w / 2), yAt(d) + lift, az + dz * d - dx * side * (w / 2)];
  for (let i = 0; i + 1 < ds.length; i++) {
    if (ds[i + 1] - ds[i] < 1e-4) continue;
    const a = at(ds[i], -1), b = at(ds[i], 1), c = at(ds[i + 1], 1), d2 = at(ds[i + 1], -1);
    pos.push(...a, ...c, ...b, ...a, ...d2, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function drawPaths(/** @type {K.Kit} */ kit) {
  const earth = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); // pulled a hair toward the eye, so the ground's coarse cells never break through it
  const flat = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) => kit.put('earth', earth, K.paint(g, hex, 1), { noCast: true });
  P.PATHS[0].segs.forEach((s, i) => {
    flat(ribbonGeo([...s], P.PATHS[0].w + 0.5, 0.02, (d) => legY(i, d), legBreaks(i)), 0x9a8660);
    flat(ribbonGeo([...s], P.PATHS[0].w, 0.045, (d) => legY(i, d), legBreaks(i)), P.LOOK.earth);
  });
  for (const s of P.PATHS.slice(1).flatMap((g) => g.segs)) { // the side track: heights from the ground there
    const w = P.PATHS[1].w, [ax, az, bx, bz] = s, len = Math.hypot(bx - ax, bz - az);
    const yAt = (/** @type {number} */ d) => terrainY(ax + ((bx - ax) * Math.min(len, Math.max(0, d))) / len, az + ((bz - az) * Math.min(len, Math.max(0, d))) / len);
    flat(ribbonGeo([...s], w + 0.4, 0.02, yAt, []), 0x9a8660);
    flat(ribbonGeo([...s], w, 0.045, yAt, []), P.LOOK.earth);
  }
}
