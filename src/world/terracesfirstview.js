// ANDEAN TERRACES: THE FIRST VIEW (a beauty pass). What a child sees in the first ten seconds, from the spawn to the foot of the first flight: the water terrace's bare grass gets real ichu tussocks (a fan of nine arching,
// tapering blades each, dark at the root, golden along the body, pale at the tip, in golden, olive and tawny patches: Jarava ichu, the bunchgrass the Andean puna and its terraces really carry), the worn stone path
// gets flagstones set in it and a ragged edge of half-sunk stones (the path is the way in, and it reads as a path), and the next path (flight one to flight two) gets the same.
// ONE merged, non-casting mesh of vertex colours (one draw, under 1,500 triangles), static: no light, no collider, no random draw (hash01 only). Placed clear of every collider, path, flight, the pool, the spawn and the places of interest.
// LOW keeps every other piece (half), the bare tier none. Reduced motion changes nothing (it never moves). Nothing here stands on a path's line, in a flight, or in the pool.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import * as P from './terracesplan.js';
import { quinoaLow, quinoaBare } from './terracesquinoa.js';

export const FV = Object.freeze({ clumps: 22, clumpsW: 6, clumpsT2: 8, blades: 10, pavers: 10, paversT2: 2, edge: 4, edgeT2: 0, maxTriangles: 1500 });
const L = P.LOOK;
/** [root, body, tip] colours of a tussock: golden (most), olive and tawny. */
const PALS = Object.freeze([[0x7d6e38, 0xc7b25e, 0xeadc9c], [0x6f7840, 0xa9ae62, 0xd5d493], [0x7a6238, 0xb8975a, 0xdccb9c], [0x7d6e38, 0xd0bb68, 0xf0e4aa]]);
const FLAGS = Object.freeze([L.stoneLight, L.stone, 0xcabd9d, 0xa8997a]);
const GROUND = P.createTerracesGround();

/** Distance from (x, z) to the segment (x0, z0)-(x1, z1). */
function segDist(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1) {
  const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (x0 + t * dx), z - (z0 + t * dz));
}
const [F1, F2] = P.STAIRS;
/** The two worn paths this pass dresses: spawn to flight one, and flight one's head to flight two's foot (terracesparts.js draws them). */
export const PATHS = Object.freeze([
  Object.freeze({ x0: P.TERRACES_SPAWN.x, z0: P.TERRACES_SPAWN.z, x1: F1.x0, z1: F1.z0, y: 0.04 }),
  Object.freeze({ x0: F1.x1, z0: F1.z1 - 0.2, x1: F2.x0, z1: F2.z0, y: 1.24 }),
]);
const COLS = P.terracesColliders();

const inPool = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot((x - P.POOL.x) / 1.35, z - P.POOL.z) < P.POOL.r + 0.7; // the path's corner dips into the pool: no stone lies on the water
/** True where nothing may stand: on a path (plus `pad`), in a flight, in the pool, at the spawn, at a place of interest or near a collider. */
export function blocked(/** @type {number} */ x, /** @type {number} */ z, pad = 1.25) {
  for (const p of PATHS) if (segDist(x, z, p.x0, p.z0, p.x1, p.z1) < pad) return true;
  for (const f of P.STAIRS) if (Math.abs(x - f.x0) < f.w / 2 + 0.8 && z > Math.min(f.z0, f.z1) - 0.8 && z < Math.max(f.z0, f.z1) + 0.8) return true;
  if (Math.hypot((x - P.POOL.x) / 1.5, z - P.POOL.z) < P.POOL.r + 1.3) return true;
  if (Math.hypot(x - P.TERRACES_SPAWN.x, z - P.TERRACES_SPAWN.z) < 1.5) return true;
  for (const q of P.TERRACES_POIS) if (Math.hypot(x - q.x, z - q.z) < 1.4) return true;
  return COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7);
}

/** The pieces: tussocks (seeded cells, the ones nearest the way in first), flagstones along each path's line and stones along its edges. Pure. */
export function firstViewPlan(low = false) {
  /** @type {{ x: number, y: number, z: number, h: number, rad: number, yaw: number, pal: number, salt: number }[]} */
  let clumps = [];
  const zone = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ step, /** @type {number} */ n, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ salt) => {
    /** @type {typeof clumps} */
    const cand = [];
    for (let gx = x0; gx < x1; gx += step) for (let gz = z0; gz < z1; gz += step) {
      const x = gx + (hash01(gx, gz, salt) - 0.5) * step * 0.9, z = gz + (hash01(gx, gz, salt + 1) - 0.5) * step * 0.9;
      if (x < x0 || x > x1 || z < z0 || z > z1 || blocked(x, z)) continue;
      cand.push({ x, y: GROUND.y(x, z), z, h: 0.55 + hash01(gx, gz, salt + 2) * 0.45, rad: 0.4 + hash01(gx, gz, salt + 3) * 0.24, yaw: hash01(gx, gz, salt + 4) * 6.28, pal: Math.floor(hash01(gx, gz, salt + 5) * 4), salt: Math.floor(hash01(gx, gz, salt + 6) * 1000) });
    }
    const key = (/** @type {typeof cand[number]} */ c) => hash01(c.x, c.z, salt + 7) * 0.6 + Math.hypot(c.x - cx, (c.z - cz) * 1.4) * 0.03;
    let got = 0;
    for (const c of cand.sort((a, b) => key(a) - key(b))) { // greedy, never two tussocks within a metre
      if (got >= n) break;
      if (clumps.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 1.0)) continue;
      clumps.push(c);
      got++;
    }
  };
  zone(-24, 13, 13.8, 28.4, 1.6, FV.clumps, -1, 25, 300); // the water terrace in front of the cat
  zone(-24, -9, 13.8, 20, 1.6, FV.clumpsW, -16, 17, 360); // and round the first flight's foot, which the second view looks along
  zone(-24, -6, 2.5, 11, 1.7, FV.clumpsT2, -12, 6, 340); // the second terrace by the first flight's head
  /** @typedef {{ x: number, y: number, z: number, r: number, yaw: number, hex: number, salt: number }} Piece */
  /** @type {Piece[]} */ const pavers = [];
  /** @type {Piece[]} */ const edge = [];
  PATHS.forEach((p, k) => {
    const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), ux = (p.x1 - p.x0) / len, uz = (p.z1 - p.z0) / len, nx = -uz, nz = ux;
    const nP = k ? FV.paversT2 : FV.pavers, nE = k ? FV.edgeT2 : FV.edge;
    for (let i = 0; i < nP; i++) {
      const t = ((i + 0.5) / nP) * (len - 2.4) + 1.6, side = (hash01(i, k, 311) - 0.5) * 0.5;
      if (!inPool(p.x0 + ux * t + nx * side, p.z0 + uz * t + nz * side)) pavers.push({ x: p.x0 + ux * t + nx * side, y: p.y, z: p.z0 + uz * t + nz * side, r: 0.42 + hash01(i, k, 312) * 0.14, yaw: hash01(i, k, 313) * 6.28, hex: FLAGS[Math.floor(hash01(i, k, 314) * 4)], salt: 315 + i });
    }
    for (let i = 0; i < nE; i++) {
      const t = ((i + 0.5) / nE) * (len - 1.2) + 0.6 + (hash01(i, k, 321) - 0.5) * 0.6, s = i % 2 ? 1 : -1, off = s * (0.92 + hash01(i, k, 322) * 0.22);
      const x = p.x0 + ux * t + nx * off, z = p.z0 + uz * t + nz * off;
      if (!inPool(x, z)) edge.push({ x, y: p.y - 0.02, z, r: 0.14 + hash01(i, k, 323) * 0.1, yaw: 0, hex: FLAGS[Math.floor(hash01(i, k, 324) * 4)], salt: 325 + i });
    }
  });
  const half = (/** @type {unknown[]} */ a) => (low ? a.filter((_, i) => i % 2 === 0) : a);
  const even = (/** @type {Piece[]} */ a) => (a.length % 2 ? a.slice(0, -1) : a);
  clumps = clumps.length % 2 ? clumps.slice(0, -1) : clumps;
  return { clumps: /** @type {typeof clumps} */ (half(clumps)), pavers: /** @type {typeof pavers} */ (half(even(pavers))), edge: /** @type {typeof edge} */ (half(even(edge))) };
}

const _c = new THREE.Color();
/** A coloured triangle list (positions, and a colour per vertex), already in world space. */
function tris(/** @type {number[]} */ v, /** @type {number[]} */ hexes) {
  const g = new THREE.BufferGeometry(), col = new Float32Array(hexes.length * 3);
  hexes.forEach((h, i) => { _c.setHex(h); col.set([_c.r, _c.g, _c.b], i * 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** One tussock: `FV.blades` arching blades fanned round a short root; each is a quad that bends at its middle and narrows to a tip (3 triangles), dark root, golden body, pale tip. */
function tussock(/** @type {ReturnType<typeof firstViewPlan>['clumps'][number]} */ c) {
  const [root, body, tip] = PALS[c.pal];
  /** @type {number[]} */ const v = [];
  /** @type {number[]} */ const hx = [];
  const push = (/** @type {number[]} */ p, /** @type {number} */ hex) => { v.push(...p); hx.push(hex); };
  for (let b = 0; b < FV.blades; b++) {
    const az = c.yaw + (b / FV.blades) * 6.283 + (hash01(c.salt, b, 331) - 0.5) * 0.5;
    const outer = b % 3 === 0 ? 1 : 0.7; // every third blade leans far out: the tussock's skirt
    const len = c.h * (outer === 1 ? 0.85 : 1) * (0.78 + hash01(c.salt, b, 332) * 0.3), lean = (0.3 + hash01(c.salt, b, 333) * 0.35) * outer + 0.15, w = 0.036 + hash01(c.salt, b, 334) * 0.014;
    const dx = Math.cos(az), dz = Math.sin(az), tx = -dz, tz = dx, r0 = 0.05 + c.rad * 0.22 * hash01(c.salt, b, 335);
    const x0 = c.x + dx * r0, z0 = c.z + dz * r0, y0 = c.y - 0.01;
    const a2 = Math.min(lean * 1.5 + 0.3, 1.2); // the blade rises, then arches over (never to a flat needle)
    const h1 = len * 0.62 * Math.cos(lean * 0.6), o1 = len * 0.62 * Math.sin(lean * 0.6);
    const h2 = h1 + len * 0.38 * Math.cos(a2), o2 = o1 + len * 0.38 * Math.sin(a2);
    const A = [x0 - tx * w, y0, z0 - tz * w], B = [x0 + tx * w, y0, z0 + tz * w];
    const m = [x0 + dx * o1, y0 + h1, z0 + dz * o1], Cc = [m[0] - tx * w * 0.7, m[1], m[2] - tz * w * 0.7], D = [m[0] + tx * w * 0.7, m[1], m[2] + tz * w * 0.7];
    const E = [x0 + dx * o2, y0 + h2, z0 + dz * o2];
    push(A, root); push(B, root); push(D, body);
    push(A, root); push(D, body); push(Cc, body);
    push(Cc, body); push(D, body); push(E, tip);
  }
  return tris(v, hx);
}

/** A flagstone: a six-sided, uneven slab with a flat top (6 + 12 triangles), `r` across. */
function flagstone(/** @type {ReturnType<typeof firstViewPlan>['pavers'][number]} */ s) {
  /** @type {number[]} */ const v = [];
  /** @type {number[]} */ const hx = [];
  const h = 0.05, top = [], bot = [];
  for (let i = 0; i < 6; i++) {
    const a = s.yaw + (i / 6) * 6.283, rr = s.r * (0.82 + hash01(s.salt, i, 341) * 0.3);
    top.push([s.x + Math.cos(a) * rr * 0.95, s.y + h, s.z + Math.sin(a) * rr * 0.95]);
    bot.push([s.x + Math.cos(a) * rr * 1.05, s.y - 0.01, s.z + Math.sin(a) * rr * 1.05]);
  }
  const ctr = [s.x, s.y + h + 0.004, s.z], lit = s.hex;
  _c.setHex(lit).multiplyScalar(0.74);
  const dark = _c.getHex();
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    v.push(...ctr, ...top[j], ...top[i]); hx.push(lit, lit, lit);
    v.push(...top[i], ...top[j], ...bot[j]); hx.push(lit, lit, dark);
    v.push(...top[i], ...bot[j], ...bot[i]); hx.push(lit, dark, dark);
  }
  return tris(v, hx);
}

/** Where the tussocks stand: the old sparse two-blade cones of 'terraces:tufts' (terracesparts.js) are folded away there (to a point on the ground; the mesh keeps its triangle count), so the old and new never double. */
const ZONES = Object.freeze([[-25, 13, 13.8, 28.6, 0], [-24, -6, 2.5, 11, 1.2]]);
export function retireOldTufts(/** @type {THREE.Object3D} */ scene) {
  const mesh = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('terraces:tufts'));
  const pos = mesh?.geometry?.attributes.position;
  if (!mesh || !pos || pos.count % 9 !== 0) return 0;
  const sway = mesh.geometry.attributes.aSway;
  let n = 0;
  for (let i = 0; i < pos.count; i += 9) {
    let cx = 0, cz = 0, y0 = Infinity;
    for (let j = 0; j < 9; j++) { cx += pos.getX(i + j) / 9; cz += pos.getZ(i + j) / 9; y0 = Math.min(y0, pos.getY(i + j)); }
    if (!ZONES.some(([x0, x1, z0, z1, y]) => cx > x0 && cx < x1 && cz > z0 && cz < z1 && Math.abs(y0 - y) < 0.1)) continue;
    for (let j = 0; j < 9; j++) { pos.setXYZ(i + j, cx, y0, cz); sway?.setX(i + j, 0); }
    n++;
  }
  if (n) { pos.needsUpdate = true; if (sway) sway.needsUpdate = true; }
  return n;
}

/** @param {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} opts */
export function createTerracesFirstView({ scene, tier = null }) {
  if (quinoaBare(tier)) return { mesh: null, triangles: 0, dispose() {} };
  retireOldTufts(scene);
  const plan = firstViewPlan(quinoaLow(tier));
  const parts = [
    ...plan.clumps.map(tussock),
    ...plan.pavers.map(flagstone),
    ...plan.edge.map((s) => paint(place(blob(0, 0, 0, s.r, s.salt, { detail: 0, squash: 0.55 }), s.x, s.y + s.r * 0.25, s.z, { yaw: s.yaw }), s.hex, hash01(s.x, s.z, 351) * 2 - 1)),
  ];
  const geo = /** @type {THREE.BufferGeometry} */ (mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g))));
  for (const g of parts) g.dispose();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terraces:firstview';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return {
    mesh,
    triangles: geo.attributes.position.count / 3,
    dispose() {
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
