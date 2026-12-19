// ROCK CANYON: THE DRAWN GROUND (slice 1). The rock (one vertex-coloured heightfield: flat under her feet, leaning walls round it), the flight's treads, the worn paths, the
// water channel and the scatter (rocks, oleanders). Painted one colour each (vertex colours) and merged by bucket (hollowkit.js). No canvas, no Math.random: every number is
// canyonplan.js's (or rockcanyonplan.js's); the little jitter is hash01 of a piece's own place, so the canyon is the same every walk.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import * as P from './canyonplan.js';

const L = P.CANYON_LOOK;
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */
export function canyonMaterials() {
  return { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }) };
}
export const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
export const flat = (/** @type {number} */ w, /** @type {number} */ d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);

const _a = new THREE.Color(), _b = new THREE.Color();
/** The rock's colour at a vertex: pale warm sand on the floor, strata bands up the wall (a darker one every 1.4 m or so, each a little out of line), pale again at the rim. */
function rockColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ d, /** @type {THREE.Color} */ out) {
  if (d === 0) {
    out.setHex(h > 0.5 ? L.rockLight : L.floor).offsetHSL((hash01(x, z, 3) - 0.5) * 0.012, 0, (hash01(Math.floor(x / 3), Math.floor(z / 3), 4) - 0.5) * 0.07 + (hash01(x, z, 5) - 0.5) * 0.03); // mottled sand
    return out;
  }
  const band = 0.5 + 0.5 * Math.sin(h * 2.3 + hash01(Math.floor(x / 6), 0, 6) * 6 + hash01(x, z, 8) * 0.8);
  _a.setHex(L.rock);
  _b.setHex(L.rockShade);
  out.copy(_a).lerp(_b, band * 0.8);
  const top = Math.min(1, Math.max(0, (h - 6.5) / 2.5));
  out.lerp(_a.setHex(L.rockTop), top * 0.6).offsetHSL(0, 0, (hash01(x, z, 9) - 0.5) * 0.05);
  const foot = Math.max(0, 1 - h / 1.6); // the wall's foot is paler where the sand has drifted against it
  return out.lerp(_a.setHex(L.floor), foot * 0.55);
}

/** The rock: the whole heightfield as one mesh, and a far plane at the rim's height, so past the walls there is only more rim and the sky. */
export function drawRock(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const T = P.TERRAIN, n = Math.round((T.maxX - T.minX) / T.cell), m = Math.round((T.maxZ - T.minZ) / T.cell);
  const pos = new Float32Array((n + 1) * (m + 1) * 3), col = new Float32Array((n + 1) * (m + 1) * 3), uv = new Float32Array((n + 1) * (m + 1) * 2);
  const idx = [];
  const c = new THREE.Color();
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const k = j * (n + 1) + i, x = T.minX + i * T.cell, z = T.minZ + j * T.cell, h = P.rockY(x, z);
    pos.set([x, h, z], k * 3);
    rockColour(x, z, h, P.rockDistance(x, z), c);
    col.set([c.r, c.g, c.b], k * 3);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1;
    if ((i + j) % 2 === 0) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b); // the diagonal alternates, so no long ridge line runs through the rock
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  kit.put('rock', M.paint, g.toNonIndexed(), { noCast: true });
  g.dispose();
  kit.put('rim', M.paint, paint(place(flat(900, 900), 0, P.WALL_TOP - 0.7, 0), L.rockTop), { noCast: true });
}

/** The flight: nine treads (0.2 m risers), each a block standing down into the rock beside it, and a pale lip on each tread's front edge. */
export function drawStair(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, w } = P.STAIR;
  for (const t of P.STAIR_TREADS) {
    const d = t.z0 - t.z1, zc = (t.z0 + t.z1) / 2;
    kit.put('tread', M.paint, paint(place(box(w, 0.9, d), x, t.top - 0.45, zc), L.path, hash01(t.i, 2, 41) - 0.5));
    kit.put('lip', M.paint, paint(place(box(w - 0.1, 0.05, 0.12), x, t.top + 0.01, t.z0 - 0.07), L.rockLight, 0.4), { noCast: true });
  }
}

/** A flat quad from (x0, z0) to (x1, z1), `w` wide, at height `y`. */
function quad(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ w, /** @type {number} */ y) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  return place(flat(w, len), (x0 + x1) / 2, y, (z0 + z1) / 2, { yaw: Math.atan2(x1 - x0, z1 - z0) });
}
/** The height things lie at (x, z): the ground she stands on, but the drawn tread on the flight. */
export const lie = (/** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {number} */ x, /** @type {number} */ z) => P.treadTop(x, z) ?? ground.y(x, z);

/** The worn paths: a quad a segment with a disc at each joint, on the floor and the terrace (the flight's own treads are its path). */
export function drawPaths(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
    if (P.onStairStrip((ax + bx) / 2, (az + bz) / 2)) continue; // the flight's own treads are its path
    const j = hash01(ax, az, 51) - 0.5;
    kit.put('path', M.paint, paint(quad(ax, az, bx, bz, g.w, ground.y(ax, az) + 0.025), L.path, j), { noCast: true });
    kit.put('path', M.paint, paint(place(new THREE.CircleGeometry(g.w / 2, 12).rotateX(-Math.PI / 2), bx, ground.y(bx, bz) + 0.025, bz), L.path, j), { noCast: true });
  }
}

/** The channel: a dark bank and a cool silver ribbon along its points, 0.4 m wide, each 0.1 m a flat piece on the flight (so it steps down the treads) and each 0.5 m elsewhere. */
export function drawChannel(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  const pts = P.CHANNEL.pts;
  for (let s = 0; s + 1 < pts.length; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const stairs = P.onStairStrip((ax + bx) / 2, (az + bz) / 2);
    const n = Math.max(1, Math.round(len / (stairs ? 0.1 : 0.5)));
    for (let i = 0; i < n; i++) {
      const x0 = ax + ((bx - ax) * i) / n, z0 = az + ((bz - az) * i) / n, x1 = ax + ((bx - ax) * (i + 1)) / n, z1 = az + ((bz - az) * (i + 1)) / n;
      const y = lie(ground, (x0 + x1) / 2, (z0 + z1) / 2);
      kit.put('bank', M.paint, paint(quad(x0, z0, x1, z1, P.CHANNEL.width + 0.3, y + 0.02), L.dark, 0.2), { noCast: true });
      kit.put('water', M.paint, paint(quad(x0, z0, x1, z1, P.CHANNEL.width, y + 0.035), L.water, hash01(x0, z0, 61) - 0.5), { noCast: true });
    }
  }
}

/** The spring: a pool at the entrance's wall, a dark rim round a cool disc. */
export function drawSpring(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const S = P.SPRING;
  const disc = (/** @type {number} */ r, /** @type {number} */ y) => new THREE.CircleGeometry(r, 16).rotateX(-Math.PI / 2).translate(S.x, y, S.z);
  kit.put('bank', M.paint, paint(disc(S.r + 0.25, 0.02), L.dark, 0.3), { noCast: true });
  kit.put('water', M.paint, paint(disc(S.r, 0.04), L.pool), { noCast: true });
}

/** The rocks at the wall feet and the oleander patch, the plan's seeded scatter: each is as wide as its collider. */
export function drawScatter(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const r of P.canyonRocks()) kit.put('rocks', M.paint, paint(blob(r.x, 0.12 * r.s, r.z, 0.55 * r.s, 71, { detail: 1, squash: 0.72 }), r.colour, hash01(r.x, r.z, 72) * 2 - 1));
  for (const o of P.oleanders()) {
    kit.put('stems', M.paint, paint(place(new THREE.CylinderGeometry(0.05 * o.s, 0.08 * o.s, 0.9 * o.s, 5), o.x, 0.45 * o.s, o.z), L.dark));
    [[0, 1.0, 0, 0.5], [0.3, 0.75, 0.15, 0.38], [-0.28, 0.8, -0.1, 0.4], [0.05, 1.3, -0.1, 0.34]].forEach(([dx, dy, dz, r], i) => {
      kit.put('leaf', M.paint, paint(blob(o.x + dx * o.s, dy * o.s, o.z + dz * o.s, r * o.s, 81 + i), L.green, hash01(o.x, o.z, 82 + i) * 1.4 - 0.7));
    });
    for (let i = 0; i < 5; i++) { // a few pink flowers
      const a = hash01(o.x, o.z, 90 + i) * 6.28, rr = (0.25 + hash01(o.z, o.x, 95 + i) * 0.3) * o.s;
      kit.put('bloom', M.paint, paint(new THREE.IcosahedronGeometry(0.09 * o.s, 0).translate(o.x + Math.cos(a) * rr, (0.9 + hash01(o.x, i, 99) * 0.5) * o.s, o.z + Math.sin(a) * rr), L.pink));
    }
  }
}
