// LAVENDER VALLEY: THE DRAWN LAND (slice 1). The three terraces' tops, the dry-stone risers and their ramps, the dry stream's bed with its cascades and bank ramps, the stone bridge, the worn
// paths and the lavender rows on their curving contours. Painted one colour each (vertex colours) and merged by bucket (hollowkit.js). No canvas, no Math.random: every number is lavenderplan.js's
// (or lavendervalleyplan.js's); the little jitter is hash01 of a piece's own place, so the valley is the same every walk.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as P from './lavenderplan.js';
import * as R from './lavenderrows.js';

const L = P.LOOK, G = P.LIGHT;
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material, rows?: THREE.Material }} Mats */
export function lavenderMaterials() { // the rows' own is double-sided: a flower spike is one thin triangle
  return { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }), rows: litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }) };
}
export const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
export const flat = (/** @type {number} */ w, /** @type {number} */ d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
const SAND = 0xcbb88c; // the cart track and the ramps: warm sand
const TOP = 0.02, ON = 0.035, EARTH = 0.028; // a terrace's top is drawn a hair over the ground; a path or a ramp's face a hair over that

/** A flat quad from (x0, z0) to (x1, z1), `w` wide, at height `y`. */
export function quad(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ w, /** @type {number} */ y) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  return place(flat(w, len), (x0 + x1) / 2, y, (z0 + z1) / 2, { yaw: Math.atan2(x1 - x0, z1 - z0) });
}

/** @typedef {number[]} V3 */
/** A solid with a sloped top: `top` and `bot` are four corners each in loop order; every face is turned to face away from the middle. */
export function hull(/** @type {V3[]} */ top, /** @type {V3[]} */ bot) {
  const all = [...top, ...bot];
  const mid = [0, 1, 2].map((k) => all.reduce((s, p) => s + p[k], 0) / all.length);
  const faces = [top, bot, [top[0], top[1], bot[1], bot[0]], [top[1], top[2], bot[2], bot[1]], [top[2], top[3], bot[3], bot[2]], [top[3], top[0], bot[0], bot[3]]];
  /** @type {number[]} */
  const pos = [];
  for (let f of faces) {
    const a = f[0], b = f[1], d = f[3];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const c = [0, 1, 2].map((k) => (f[0][k] + f[1][k] + f[2][k] + f[3][k]) / 4 - mid[k]);
    if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) f = [f[0], f[3], f[2], f[1]];
    for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...f[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** A sloped solid along `axis` from a0 (top height ya) to a1 (yb), across c0..c1, down to `base`. */
export function wedge(/** @type {'x' | 'z'} */ axis, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ c0, /** @type {number} */ c1, /** @type {number} */ ya, /** @type {number} */ yb, /** @type {number} */ base) {
  const at = (/** @type {number} */ a, /** @type {number} */ c, /** @type {number} */ y) => (axis === 'z' ? [c, y, a] : [a, y, c]);
  return hull([at(a0, c0, ya), at(a0, c1, ya), at(a1, c1, yb), at(a1, c0, yb)], [at(a0, c0, base), at(a0, c1, base), at(a1, c1, base), at(a1, c0, base)]);
}

/** The terrace tops (grass, the ones in sun a little dry), the stone lining of the trench, the dry-stone risers with their copings, and the retaining walls on the east and west edges. */
export function drawTerraces(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.LAVENDER_BOUNDS;
  /** A stone box from y -0.95 up to `top`, spanning x0..x1 and z0..z1. */
  const stone = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ top, /** @type {number} */ salt) =>
    kit.put('stone', M.paint, paint(place(box(x1 - x0, top + 0.95, z1 - z0), (x0 + x1) / 2, (top - 0.95) / 2, (z0 + z1) / 2), L.stone, hash01(x0 + z0, top, salt) - 0.5));
  for (const r of P.terraceRects()) {
    const dry = hash01(r.x0, r.z0, 7);
    kit.put('top', M.paint, paint(place(flat(r.x1 - r.x0, r.z1 - r.z0), (r.x0 + r.x1) / 2, r.y + TOP, (r.z0 + r.z1) / 2), dry > 0.5 ? G.grass : G.dryGrass, dry - 0.5), { noCast: true });
    if (Math.abs(r.x0) === P.BED_HW || Math.abs(r.x1) === P.BED_HW) stone(Math.min(r.side * P.BED_HW, r.side * (P.BED_HW + 0.4)), Math.max(r.side * P.BED_HW, r.side * (P.BED_HW + 0.4)), r.z0, r.z1, r.y - 0.02, 3); // the trench's bank
  }
  for (const t of P.TERRACES.slice(1)) for (const side of [-1, 1]) stone(Math.min(side * B.maxX, side * (B.maxX + 0.5)), Math.max(side * B.maxX, side * (B.maxX + 0.5)), t.minZ, t.maxZ, t.y - 0.02, 4); // the retaining walls
  for (const [i, w] of P.RISERS.entries()) { // the risers: pieces of 3 m (each a little different in tone), cut for the ramps and the stream
    const hi = P.TERRACES[i + 1].y, lo = P.TERRACES[i].y;
    const gaps = [[-P.BED_HW - 0.45, P.BED_HW + 0.45], ...P.CROSSINGS.filter((c) => c.z === w.z).map((c) => [c.x - P.RAMP_W / 2 - 0.25, c.x + P.RAMP_W / 2 + 0.25])].sort((p, q) => p[0] - q[0]);
    /** @type {number[][]} */ const spans = [];
    /** @type {number} */ let from = B.minX;
    for (const [g0, g1] of gaps) { if (g0 > from) spans.push([from, g0]); from = Math.max(from, g1); }
    spans.push([from, B.maxX]);
    for (const [s0, s1] of spans) {
      const n = Math.max(1, Math.round((s1 - s0) / 3));
      for (let k = 0; k < n; k++) {
        const x0 = s0 + ((s1 - s0) * k) / n, x1 = s0 + ((s1 - s0) * (k + 1)) / n;
        kit.put('stone', M.paint, paint(place(box(x1 - x0, hi - lo + 0.9, 0.6), (x0 + x1) / 2, (lo - 0.9 + hi) / 2, w.z - 0.3), L.stone, hash01(x0, w.z, 5) - 0.5));
        kit.put('stone', M.paint, paint(place(box(x1 - x0 - 0.1, 0.12, 0.8), (x0 + x1) / 2, hi + 0.04, w.z - 0.3), 0xeadcbc, hash01(x0, w.z, 6) - 0.5));
      }
    }
  }
}

/** A ramp up a riser (sand, with a low stone cheek each side), and a bank ramp down into the bed. */
export function drawRamps(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const c of P.CROSSINGS) {
    const hw = P.RAMP_W / 2, z0 = c.z + P.RAMP_RUN;
    kit.put('ramp', M.paint, paint(wedge('z', z0, c.z, c.x - hw, c.x + hw, c.y0 + ON, c.y1 + ON, c.y0 - 0.5), SAND, hash01(c.x, c.z, 8) - 0.5), { noCast: true });
    for (const s of [-1, 1]) kit.put('stone', M.paint, paint(wedge('z', z0, c.z, c.x + s * (hw + 0.01) - (s < 0 ? 0.28 : 0), c.x + s * (hw + 0.01) + (s > 0 ? 0.28 : 0), c.y0 + 0.02, c.y1 + 0.3, c.y0 - 0.5), L.stone, hash01(c.x + s, c.z, 9) - 0.5));
  }
  for (const r of P.BANK_RAMPS) {
    const t = /** @type {(typeof P.TERRACES)[number]} */ (P.TERRACES.find((q) => q.id === r.t));
    const hw = P.BANK_W / 2, bedY = P.bedY(t), xa = r.side * P.BED_HW, xb = r.side * (P.BED_HW + P.BANK_RUN);
    kit.put('ramp', M.paint, paint(wedge('x', xa, xb, r.z - hw, r.z + hw, bedY + ON, t.y + ON, bedY - 0.5), SAND, hash01(r.z, r.side, 10) - 0.5), { noCast: true });
    for (const s of [-1, 1]) kit.put('stone', M.paint, paint(wedge('x', xa, xb, r.z + s * (hw + 0.01) - (s < 0 ? 0.28 : 0), r.z + s * (hw + 0.01) + (s > 0 ? 0.28 : 0), bedY + 0.02, t.y + 0.3, bedY - 0.5), L.stone, hash01(r.z + s, r.side, 11) - 0.5));
  }
}

/** The dry stream's bed: stony and pale, level on each terrace and a cascade up each wall; pebbles and tufts of dry grass. Never any water. */
export function drawBed(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const hw = P.BED_HW;
  for (const p of P.bedPieces()) {
    kit.put('bed', M.paint, paint(wedge('z', p.z0, p.z1, -hw, hw, p.y0 + TOP, p.y1 + TOP, -1.2), 0xb4aa98, hash01(p.z0, 1, 12) - 0.5), { noCast: true });
    const lo = Math.min(p.z0, p.z1), hi = Math.max(p.z0, p.z1), yAt = (/** @type {number} */ z) => p.y0 + ((z - p.z0) / (p.z1 - p.z0 || 1)) * (p.y1 - p.y0);
    for (let z = lo + 0.7; z < hi - 0.3; z += 0.9) {
      const j = hash01(z, 1, 13), k = hash01(z, 2, 14), x = (j - 0.5) * (2 * hw - 0.8), s = 0.07 + 0.1 * k;
      kit.put('pebble', M.paint, paint(place(new THREE.IcosahedronGeometry(s, 0), x, yAt(z) + TOP + s * 0.4, z, { sy: 0.6, yaw: j * 6 }), k > 0.5 ? 0xd8d0c0 : 0x9d9484, k - 0.5), { noCast: true });
      if (j > 0.88) for (let n = 0; n < 3; n++) kit.put('tuft', M.paint, paint(place(new THREE.ConeGeometry(0.05, 0.4, 4), x + (n - 1) * 0.07, yAt(z) + TOP + 0.2, z + n * 0.03, { roll: (n - 1) * 0.3 }), 0xc9b878), { noCast: true });
    }
  }
}

/** The stone bridge: the deck over the bed at the middle terrace's level, and a low parapet each side over the trench (the arch of the plan is left to the stone: the bed is only 0.8 m under the deck). */
export function drawBridge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const D = P.BRIDGE_DECK, w = D.maxZ - D.minZ, y = D.y;
  kit.put('stone', M.paint, paint(place(box(D.maxX - D.minX, 0.45, w), (D.minX + D.maxX) / 2, y - 0.25, (D.minZ + D.maxZ) / 2), 0xc4bcab));
  kit.put('top', M.paint, paint(place(flat(D.maxX - D.minX, w - 0.2), (D.minX + D.maxX) / 2, y + ON, (D.minZ + D.maxZ) / 2), SAND), { noCast: true });
  for (const z of [D.minZ + 0.12, D.maxZ - 0.12]) {
    kit.put('stone', M.paint, paint(place(box(2 * P.BED_HW + 0.5, 0.55, 0.28), 0, y + 0.27, z), L.stone, hash01(z, 3, 15) - 0.5));
    kit.put('stone', M.paint, paint(place(box(2 * P.BED_HW + 0.7, 0.1, 0.4), 0, y + 0.58, z), 0xd6cfc0));
  }
}

/** The worn paths: short quads (half a metre) along every segment at the ground's height, skipped where the ground slopes (a ramp or a cascade has its own face). */
export function drawPaths(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  const STEP = 0.5;
  for (const g of P.PATHS) {
    const col = g.w > 2 ? SAND : 0xcdbf9a;
    for (const [ax, az, bx, bz] of g.segs) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / STEP));
      for (let i = 0; i < n; i++) {
        const x0 = ax + ((bx - ax) * i) / n, z0 = az + ((bz - az) * i) / n, x1 = ax + ((bx - ax) * (i + 1)) / n, z1 = az + ((bz - az) * (i + 1)) / n, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        const ya = ground.y(x0, z0), yb = ground.y(x1, z1), ym = ground.y(mx, mz);
        if (Math.abs(ya - yb) > 0.01 || Math.abs(ym - ya) > 0.01 || Math.abs(ground.y(mx - g.w / 2, mz) - ym) > 0.01 && Math.abs(ground.y(mx + g.w / 2, mz) - ym) > 0.01 && Math.abs(ground.y(mx, mz - g.w / 2) - ym) > 0.01) continue;
        kit.put('path', M.paint, paint(quad(x0, z0, x1, z1, g.w + 0.04, ym + ON), col, hash01(mx, mz, 16) - 0.5), { noCast: true });
      }
      for (const [x, z] of [[ax, az], [bx, bz]]) { // a round end at each joint
        const y = ground.y(x, z);
        if (Math.abs(ground.y(x + g.w / 2, z) - y) > 0.01 || Math.abs(ground.y(x - g.w / 2, z) - y) > 0.01 || Math.abs(ground.y(x, z + g.w / 2) - y) > 0.01 || Math.abs(ground.y(x, z - g.w / 2) - y) > 0.01) continue;
        kit.put('path', M.paint, paint(place(new THREE.CircleGeometry(g.w / 2, 12).rotateX(-Math.PI / 2), x, y + ON, z), col), { noCast: true });
      }
    }
  }
}

/** True where a lavender row may run: on a terrace's own flat top, clear of the paths, the stream and its banks, the ramps, the buildings and the trees. */
export function rowClear(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {{ x: number, z: number, r: number }[]} */ solids) {
  const B = P.LAVENDER_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (Math.abs(x) < P.BED_HW + P.BANK_RUN + 2.5 && P.BANK_RAMPS.some((r) => Math.abs(r.z - z) < 4.5)) return false;
  if (Math.abs(x) < P.BED_HW + 1.6) return false;
  if (P.pathGap(x, z) < 1.1) return false;
  const t = P.terraceAt(x, z);
  if (!t || Math.abs(ground.y(x, z) - t.y) > 0.01) return false;
  if (P.CROSSINGS.some((c) => Math.abs(c.x - x) < P.RAMP_W / 2 + 1.5 && z > c.z - 1.2 && z < c.z + P.RAMP_RUN + 1.5)) return false;
  if (P.RISERS.some((w) => Math.abs(z - w.z) < 1.4)) return false;
  if (Math.hypot(x - P.FARMHOUSE.x, z - P.FARMHOUSE.z) < 8) return false;
  if (Math.hypot(x - P.BARN.x, z - P.BARN.z) < 11) return false;
  if (Math.hypot(x - P.HIVE.x, z - P.HIVE.z) < 9 || Math.hypot(x - P.BENCH.x, z - P.BENCH.z) < 5) return false;
  if (Math.hypot(x - P.LAVENDER_SPAWN.x, z - P.LAVENDER_SPAWN.z) < 4) return false;
  return !solids.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.4);
}

/** The lavender: long rows that follow each terrace's contour (a gentle curve), a row of two tones with a strip of leaf under it, in pieces of 3 m; walk-through (no collider). Returns the number of rows' pieces drawn. */
export function drawRows(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {{ x: number, z: number, r: number }[]} */ solids, /** @type {'high' | 'low' | 'lite'} */ tier = 'high') {
  const B = P.LAVENDER_BOUNDS, PIECE = 3, PITCH = P.ROW_PITCH * 3; // a drawn row stands for three real ones (a row every 1.2 m: the far ones are slice 2's baked texture)
  const mat = M.rows ?? M.paint;
  let n = 0;
  for (const t of P.TERRACES) {
    for (let k = 0, z0 = t.minZ + 2.4; z0 < t.maxZ - 1.5; k++, z0 += PITCH) {
      const phase = hash01(k, t.y, 17) * 6, amp = 1.1 + 0.8 * hash01(k, t.y, 18);
      const rz = (/** @type {number} */ x) => z0 + amp * Math.sin(x * 0.06 + phase);
      for (let x = B.minX + 2; x < B.maxX - 2 - PIECE + 1e-6; x += PIECE) {
        const xa = x, xb = x + PIECE, za = rz(xa), zb = rz(xb), mx = (xa + xb) / 2, mz = (za + zb) / 2;
        if (![xa, mx, xb].every((q) => rowClear(q, rz(q), ground, solids))) continue;
        const yaw = Math.atan2(za - zb, xb - xa), len = Math.hypot(xb - xa, zb - za) + 0.1, j = hash01(mx, mz, 19);
        kit.put('leaf', mat, paint(place(flat(len, 2.2), mx, t.y + EARTH, mz, { yaw }), R.ROW_LOOK.earth, j - 0.5), { noCast: true }); // the dry earth the row stands in
        const gap = P.pathGap(mx, mz), near = gap < R.NEAR && tier !== 'lite', each = near ? 4 : tier === 'lite' ? 2 : 3, spikes = R.spikesFor(gap, tier);
        for (let c = 0; c < each; c++) { // the clumps: close and full near a path, fewer and larger far off
          const cx = xa + (c + 0.5) * (PIECE / each) + (hash01(mx, c, 23) - 0.5) * 0.2, cz = rz(cx) + (hash01(c, mz, 24) - 0.5) * 0.18;
          const s = hash01(cx, cz, 25), r = near ? 0.42 + 0.1 * s : each === 2 ? 0.66 + 0.1 * s : 0.52 + 0.1 * s, h = near ? 0.42 + 0.1 * s : 0.46 + 0.08 * s;
          kit.put('bloom', mat, R.clumpGeometry(cx, t.y + ON - 0.01, cz, r, h, spikes, near ? R.SIDES.near : R.SIDES.far), { noCast: true });
        }
        n += 1;
      }
    }
  }
  return n;
}
