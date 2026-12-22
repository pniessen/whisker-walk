// =============================================================================
// DUNE OASIS, BEAUTY PASS: THE GROUND (the drawing). Two draw calls in one group named dunes:grit, built with the walk's life (the tier is known there): one merged vertex-coloured mesh (wind ripples,
// hoof prints, dried-mud plates, fallen palm fronds) and one instanced mesh of small sandstone stones. Static: nothing moves, so reduced motion holds the same still frame. No collider, no light,
// nothing casts a shadow. LOW draws every second one of everything; LITE draws none. The numbers are dunesgritplan.js.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { sandColour, meshY } from './dunesground.js';
import { lifeRung } from './duneslife.js';
import * as G from './dunesgritplan.js';

const _c = new THREE.Color();

/** A tiny merged-mesh writer: vertices with colours, triangles by index. */
function writer() {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]); const idx = /** @type {number[]} */ ([]);
  return {
    v(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ rgb) { pos.push(x, y, z); col.push(rgb[0], rgb[1], rgb[2]); return pos.length / 3 - 1; },
    t(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) { idx.push(a, b, c); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    },
    triangles: () => idx.length / 3,
  };
}
const rgbAt = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k = 1) => { const o = [0, 0, 0]; sandColour(x, z, o); return [o[0] * k, o[1] * k, o[2] * k]; };
const hex = (/** @type {number} */ h, /** @type {number} */ k = 1) => { _c.setHex(h); return [_c.r * k, _c.g * k, _c.b * k]; };

/** One ripple ridge: a long low crest, steep on the lee (east) side, gentle on the windward one, tapering to the sand at both ends. Four triangles a segment. */
function ridge(/** @type {ReturnType<typeof writer>} */ w, /** @type {G.Pt[]} */ line, /** @type {number} */ seed) {
  const m = line.length; const h = 0.09 + hash01(seed, 1, 1) * 0.04;
  let prev = /** @type {number[] | null} */ (null);
  for (let i = 0; i < m; i++) {
    const p = line[i]; const u = i / (m - 1); const env = Math.pow(Math.sin(Math.PI * u), 0.7);
    const a = line[Math.max(0, i - 1)]; const b = line[Math.min(m - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1; const nx = (b.z - a.z) / len; const nz = -(b.x - a.x) / len; // across the ridge (west side negative)
    const wl = 0.42 * (0.4 + 0.6 * env); const wr = 0.2 * (0.4 + 0.6 * env); // the windward side is longer and gentler
    const lx = p.x - nx * wl; const lz = p.z - nz * wl; const rx = p.x + nx * wr; const rz = p.z + nz * wr;
    const L = w.v(lx, meshY(lx, lz) + 0.014, lz, rgbAt(lx, lz, 1.0));
    const C = w.v(p.x, meshY(p.x, p.z) + 0.014 + h * env, p.z, rgbAt(p.x, p.z, 1.1));
    const R = w.v(rx, meshY(rx, rz) + 0.014, rz, rgbAt(rx, rz, 0.8));
    if (prev) { w.t(prev[0], L, prev[1]); w.t(prev[1], L, C); w.t(prev[1], C, prev[2]); w.t(prev[2], C, R); }
    prev = [L, C, R];
  }
}

/** A hoof print: a small oval dent with a kicked-up pale rim. Five triangles. */
function print(/** @type {ReturnType<typeof writer>} */ w, /** @type {{ x: number, z: number, yaw: number, s: number }} */ p) {
  const c = Math.cos(p.yaw); const s = Math.sin(p.yaw); const L = 0.34 * p.s; const W = 0.24 * p.s;
  const cy = meshY(p.x, p.z) + 0.006;
  const mid = w.v(p.x, cy, p.z, hex(0x4e3420));
  const ring = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3; const lx = Math.sin(a) * W * (i === 0 ? 0.6 : 1); const lz = Math.cos(a) * L; // (a pointed front: the hoof's toe)
    const x = p.x + lz * s + lx * c; const z = p.z + lz * c - lx * s;
    ring.push(w.v(x, meshY(x, z) + 0.022, z, hex(0xb98f5c)));
  }
  for (let i = 0; i < 5; i++) w.t(mid, ring[i], ring[(i + 1) % 5]);
}

/** A plate of dried mud: a flat five-sided slab, its rim a little raised, pale on top, with the damp sand showing darker between the plates. Three triangles. */
function plate(/** @type {ReturnType<typeof writer>} */ w, /** @type {{ x: number, z: number, r: number, turn: number }} */ p) {
  const vs = [];
  for (let i = 0; i < 5; i++) {
    const a = p.turn + (i / 5) * Math.PI * 2 + (hash01(i, p.x, p.z) - 0.5) * 0.5; const r = p.r * (0.8 + hash01(p.z, i, p.x) * 0.3);
    const x = p.x + Math.cos(a) * r; const z = p.z + Math.sin(a) * r;
    vs.push(w.v(x, meshY(x, z) + 0.02 + 0.012 * hash01(i, 3, p.x), z, hex(i % 2 ? 0xcfb27c : 0xdcc08a, 0.9 + 0.2 * hash01(p.x, i, 5))));
  }
  w.t(vs[0], vs[2], vs[1]); w.t(vs[0], vs[3], vs[2]); w.t(vs[0], vs[4], vs[3]);
}

/** A dry palm frond lying on the sand: a long leaf with a pale rib, a little curved. Four triangles. */
function frond(/** @type {ReturnType<typeof writer>} */ w, /** @type {{ x: number, z: number, yaw: number, len: number }} */ f) {
  const c = Math.cos(f.yaw); const s = Math.sin(f.yaw);
  const at = (/** @type {number} */ a, /** @type {number} */ b) => [f.x + a * c - b * s, f.z + a * s + b * c];
  const bend = 0.18 * f.len;
  const pts = [[0, 0, 0], [f.len * 0.5, bend, 0.11], [f.len, bend * 2.2, 0.0]];
  const [tail, rib, tip] = pts.map(([a, b]) => at(a, b));
  const wL = at(f.len * 0.5 - 0.1, bend - 0.3); const wR = at(f.len * 0.5 + 0.1, bend + 0.3);
  const y = (/** @type {number[]} */ p, /** @type {number} */ up) => meshY(p[0], p[1]) + 0.018 + up;
  const T = w.v(tail[0], y(tail, 0), tail[1], hex(0x5e4426)); const L = w.v(wL[0], y(wL, 0), wL[1], hex(0x6a4e2c)); const R = w.v(wR[0], y(wR, 0), wR[1], hex(0x60462a));
  const M = w.v(rib[0], y(rib, 0.012), rib[1], hex(0xb09460)); const E = w.v(tip[0], y(tip, 0), tip[1], hex(0x54401f));
  w.t(T, M, L); w.t(T, R, M); w.t(L, M, E); w.t(M, R, E);
}

/** A twelve-triangle sandstone fragment: a blocky chip, every corner nudged out of true, flatter than it is wide. */
function stoneGeometry() {
  const g = new THREE.BoxGeometry(1, 0.7, 1);
  const p = g.attributes.position;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`; // (the same corner gets the same nudge on every face, so the box stays closed)
    if (!seen.has(key)) seen.set(key, [hash01(seen.size, 1, 3) - 0.5, hash01(seen.size, 2, 3) - 0.5, hash01(seen.size, 3, 3) - 0.5]);
    const n = /** @type {number[]} */ (seen.get(key));
    p.setXYZ(i, p.getX(i) * (1 + 0.3 * n[0]) + 0.18 * n[2], p.getY(i) * (1 + 0.3 * n[1]), p.getZ(i) * (1 + 0.3 * n[2]) + 0.18 * n[0]);
  }
  g.computeVertexNormals();
  return g;
}
const STONE_TINTS = Object.freeze([0xb48d68, 0xa4805e, 0xc2a07c, 0x9a8d80, 0xcdb08c, 0x8e6e52]);

/** The ground's detail for the rung: null on 'lite', half of everything on 'low'. */
export function createGrit(/** @type {import('./duneslife.js').LifeCtx} */ ctx) {
  const rung = lifeRung(ctx.tier);
  if (rung === 'lite') return null;
  /** @template T @param {T[]} list @returns {T[]} */
  const keep = (list) => (rung === 'low' ? list.filter((_, i) => i % 2 === 0) : list);
  const group = new THREE.Group();
  group.name = 'dunes:grit';
  const w = writer();
  keep(G.ridges()).forEach((line, i) => ridge(w, line, i));
  keep(G.prints()).forEach((p) => print(w, p));
  keep(G.plates()).forEach((p) => plate(w, p));
  keep(G.fronds()).forEach((f) => frond(w, f));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.97 });
  const mesh = new THREE.Mesh(w.geometry(), mat);
  mesh.name = 'dunes:grit-ground';
  mesh.receiveShadow = false; // (a 9 cm crest in the shadow map only shows acne; the ridges are shaded by their own faces)
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  group.add(mesh);
  const list = keep(G.stones());
  const rocks = new THREE.InstancedMesh(stoneGeometry(), litMaterial(0xffffff, { roughness: 0.95 }), Math.max(1, list.length));
  rocks.name = 'dunes:grit-stones';
  rocks.count = list.length;
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const sc = new THREE.Vector3(); const ps = new THREE.Vector3();
  list.forEach((s, i) => {
    e.set((hash01(i, 1, 9) - 0.5) * 0.4, s.yaw, (hash01(i, 2, 9) - 0.5) * 0.4);
    rocks.setMatrixAt(i, m4.compose(ps.set(s.x, meshY(s.x, s.z) + s.s * 0.12, s.z), q.setFromEuler(e), sc.set(s.s * (1 + 0.4 * hash01(i, 3, 9)), s.s, s.s * (1 + 0.3 * hash01(i, 4, 9)))));
    rocks.setColorAt(i, _c.setHex(STONE_TINTS[s.tint % STONE_TINTS.length]).multiplyScalar(0.9 + 0.2 * hash01(i, 5, 9)));
  });
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.castShadow = false; rocks.receiveShadow = true; rocks.frustumCulled = false;
  Object.assign(rocks.userData, { noMerge: true, noContactShadow: true });
  group.add(rocks);
  ctx.scene.add(group);
  return {
    group, mesh, rocks, rung, triangles: w.triangles() + list.length * 12,
    dispose() { ctx.scene.remove(group); mesh.geometry.dispose(); mat.dispose(); rocks.geometry.dispose(); /** @type {THREE.Material} */ (rocks.material).dispose(); rocks.dispose(); },
  };
}
