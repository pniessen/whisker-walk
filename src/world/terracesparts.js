// ANDEAN TERRACES: THE DRAWN PIECES (slice 1). Painted one colour each (vertex colours) and merged by bucket (hollowkit.js): the stone bodies, the grass tops, the dry-stone courses on every
// face, the low wall along each edge, the flights, the bridge, the pool, the store, the standing stone, the pen, the ichu tufts, the hills and the cloud sea. The far ridges are flat cut-outs in haze.
// No canvas, no Math.random: every number is terracesplan.js's; the little jitter is hash01 of a piece's own place. The terraces are hand-set, made-up stone: no real monument is copied.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import * as P from './terracesplan.js';

const L = P.LOOK;
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */

export function terraceMaterials() {
  return { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.94 }) };
}
const BOTTOM = P.PIT - 2;
const flat = (/** @type {number} */ w, /** @type {number} */ d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);

/** A flat quad from (x0, z0) to (x1, z1), `w` wide, lying on a level at `y` (a worn path). */
function pathQuad(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ w, /** @type {number} */ y) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  return place(flat(w, len), (x0 + x1) / 2, y, (z0 + z1) / 2, { yaw: Math.atan2(x1 - x0, z1 - z0) });
}

/** Dry-stone courses along a straight face: blocks of a metre or so, each course a little out of line. `axis` x runs the face along x (its normal is z). `out` is the normal's sign. */
function courses(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ yTop, /** @type {number} */ n, /** @type {number} */ out) {
  const h = 0.4;
  for (let c = 0; c < n; c++) {
    const y = yTop - h * (c + 0.5);
    let u = from + hash01(at, c, 11) * 0.5;
    for (let i = 0; u < to - 0.2; i++) {
      const len = Math.min(0.85 + hash01(u, c + at, 12) * 0.55, to - u);
      const depth = 0.1 + hash01(u, y + at, 13) * 0.1;
      const hex = [L.stone, L.stoneLight, L.stoneDark][Math.floor(hash01(u, y, 14) * 3)];
      const mid = u + len / 2, off = out * (depth / 2 - 0.02);
      const g = axis === 'x' ? box(len - 0.06, h - 0.04, depth) : box(depth, h - 0.04, len - 0.06);
      kit.put('courses', M.paint, paint(axis === 'x' ? place(g, mid, y, at + off) : place(g, at + off, y, mid), hex, hash01(mid, y, 15) * 2 - 1));
      u += len;
    }
  }
}

/** The stone bodies, the grass tops, the courses on the faces you see and the paths between the flights. */
function drawSlabs(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const k of P.SLABS) {
    const w = k.x1 - k.x0, d = k.z1 - k.z0, cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2;
    const ext = k.id === 't1' ? 2 : 0; // the water terrace's body runs on past the walk's edge, so the edge never shows its end
    kit.put('body', M.paint, paint(place(box(w + 2 * ext, k.y - BOTTOM, d + 2 * ext), cx, (k.y + BOTTOM) / 2, cz), L.stoneDark, 0));
    kit.put('top', M.paint, paint(place(flat(w + 2 * ext, d + 2 * ext), cx, k.y + 0.02, cz), L.grass, hash01(cx, cz, 1) - 0.5), { noCast: true });
    for (let i = 0; i < 7; i++) { // patches of drier grass
      const x = k.x0 + 2 + hash01(i, k.y, 21) * (w - 4), z = k.z0 + 2 + hash01(i, k.y, 22) * (d - 4), r = 1.5 + hash01(i, k.y, 23) * 2.2;
      kit.put('dry', M.paint, paint(place(new THREE.CircleGeometry(r, 9).rotateX(-Math.PI / 2), x, k.y + 0.03 + i * 0.001, z, { sx: 1.4 }), L.grassDry, hash01(i, k.y, 24) - 0.5), { noCast: true });
    }
    // the dry-stone courses: the south face you climb (three high), and the sides (two high)
    if (k.id !== 't1') {
      courses(kit, M, 'x', k.z1, k.x0 + 0.3, k.x1 - 0.3, k.y, 3, 1);
      courses(kit, M, 'z', k.x0, k.z0 + 0.3, k.z1 - 0.3, k.y, k.x0 === P.GAP.x1 ? 5 : 2, -1); // (the gap's two faces go down to the cloud)
      courses(kit, M, 'z', k.x1, k.z0 + 0.3, k.z1 - 0.3, k.y, k.x1 === P.GAP.x0 ? 5 : 2, 1);
    }
  }
  // worn stone paths: the spawn to the first flight, flight to flight, the bridge to its east flight
  const [f1, f2, f3, f4] = P.STAIRS;
  const path = (/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y) => kit.put('path', M.paint, paint(pathQuad(x0, z0, x1, z1, 1.7, y + 0.04), L.stoneLight, hash01(x0, z0, 3) - 0.5), { noCast: true });
  path(P.TERRACES_SPAWN.x, P.TERRACES_SPAWN.z, f1.x0, f1.z0, 0);
  path(f1.x1, f1.z1 - 0.2, f2.x0, f2.z0, 1.2);
  path(f2.x1, f2.z1 - 0.2, P.BRIDGE.x0, P.BRIDGE.z, 2.4);
  path(P.BRIDGE.x1, P.BRIDGE.z, f3.x0, f3.z0, 2.4);
  path(f3.x1, f3.z1 - 0.2, f4.x0, f4.z0, 3.6);
}

/** The low wall along every open edge (one rough block at each collider of the plan's coping, so what she is stopped by is what she sees). */
function drawCoping(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const c of P.copingColliders()) {
    const y = GROUND.y(c.x, c.z);
    const yaw = (hash01(c.x, c.z, 31) - 0.5) * 0.5;
    kit.put('coping', M.paint, paint(place(box(0.95, 0.4 + hash01(c.x, c.z, 32) * 0.1, 0.55), c.x, y + 0.22, c.z, { yaw }), [L.stone, L.stoneLight, L.stoneDark][Math.floor(hash01(c.x, c.z, 33) * 3)], hash01(c.x, c.z, 34) * 2 - 1));
  }
}
const GROUND = P.createTerracesGround();

/** The four flights as treads, with a low wall along each side. */
function drawStairs(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const n = 9;
  for (const k of P.STAIRS) {
    const len = Math.abs(k.z1 - k.z0), tread = len / n, pitch = Math.atan2(k.y1 - k.y0, len);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, z = k.z0 + (k.z1 - k.z0) * t, y = k.y0 + (k.y1 - k.y0) * t;
      kit.put('steps', M.paint, paint(place(box(k.w - 0.5, 0.16, tread * 0.96), k.x0, y - 0.09, z), i % 2 ? L.stoneLight : L.stone, hash01(k.x0, i, 41) * 2 - 1));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { // the rail wall: five blocks a side, following the slope
      const t = (i + 0.5) / 5, z = k.z0 + (k.z1 - k.z0) * t, y = k.y0 + (k.y1 - k.y0) * t;
      kit.put('coping', M.paint, paint(place(box(0.55, 0.5, len / 5 + 0.04), k.x0 + s * (k.w / 2 - 0.25), y + 0.2, z, { pitch }), [L.stone, L.stoneLight][i % 2], hash01(k.x0 + s, i, 42) * 2 - 1));
    }
  }
}

/** The plank bridge: planks, two rope rails on posts. */
function drawBridge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.BRIDGE, len = B.x1 - B.x0, n = Math.round(len / 0.3);
  for (let i = 0; i < n; i++) kit.put('wood', M.paint, paint(place(box(len / n - 0.03, 0.07, B.w - 0.1), B.x0 + (i + 0.5) * (len / n), B.y - 0.04, B.z), L.wood, hash01(i, 5, 51) * 2 - 1));
  for (const s of [-1, 1]) {
    const z = B.z + s * B.railZ;
    for (const x of [B.x0 + 0.2, P.GAP.x0 - 0.2, P.GAP.x1 + 0.2, B.x1 - 0.2]) kit.put('wood', M.paint, paint(place(new THREE.CylinderGeometry(0.07, 0.08, 1.0, 6), x, B.y + 0.5, z), L.wood, 0));
    for (const h of [0.9, 0.5]) kit.put('rope', M.paint, paint(place(new THREE.CylinderGeometry(0.035, 0.035, len - 0.2, 5, 8), (B.x0 + B.x1) / 2, B.y + h, z, { roll: Math.PI / 2 }), 0xd8c08a, 0));
  }
}

/** The pool on the water terrace: a drawn disc of shallow water and a ring of stones. */
function drawPool(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const p = P.POOL;
  kit.put('water', M.paint, paint(place(new THREE.CircleGeometry(p.r, 26).rotateX(-Math.PI / 2), p.x, 0.045, p.z, { sx: 1.25 }), L.water, 0), { noCast: true });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + hash01(i, 1, 61) * 0.2, r = 1 + hash01(i, 2, 62) * 0.35;
    kit.put('rocks', M.paint, paint(blob(p.x + Math.cos(a) * p.r * 1.3 * r, 0.05, p.z + Math.sin(a) * p.r * r, 0.28 + hash01(i, 3, 63) * 0.14, 65 + i, { detail: 0, squash: 0.45 }), L.stone, hash01(i, 4, 64) * 2 - 1));
  }
}

/** The maize store on T2 (a round stone hut with a thatched roof and a dark door), the standing stone on T3 and the pen's ring of stones on T4. */
function drawBuildings(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const S = P.STORE, y = 1.2;
  kit.put('hut', M.paint, paint(place(new THREE.CylinderGeometry(S.r, S.r + 0.1, 1.9, 12), S.x, y + 0.95, S.z), L.stoneLight, 0));
  kit.put('thatch', M.paint, paint(place(new THREE.ConeGeometry(S.r + 0.6, 1.5, 12), S.x, y + 2.65, S.z), L.thatch, 0));
  kit.put('dark', M.paint, paint(place(box(0.9, 1.3, 0.2), S.x - S.r + 0.02, y + 0.65, S.z, { yaw: Math.PI / 2 }), 0x2a1c14, 0));
  const T = P.STANDING_STONE;
  kit.put('rocks', M.paint, paint(place(new THREE.CylinderGeometry(T.r * 0.7, T.r, T.h, 7), T.x, 2.4 + T.h / 2, T.z, { roll: 0.03 }), L.stone, 0));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; kit.put('rocks', M.paint, paint(blob(T.x + Math.cos(a) * 1.1, 2.4 + 0.12, T.z + Math.sin(a) * 1.1, 0.34, 71 + i, { detail: 0, squash: 0.6 }), L.stoneDark, hash01(i, 2, 72))); }
  for (const s of P.penStones()) kit.put('rocks', M.paint, paint(blob(s.x, 3.6 + 0.4, s.z, 0.46, 81, { detail: 0, squash: 1.5 }), L.stone, hash01(s.x, s.z, 82) * 2 - 1));
}

/** Ichu tufts and scattered rocks on the terrace tops (never on a path, a flight, a collider or the pool). Hidden on the lower tiers by the stage. */
function drawPlants(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const cols = P.terracesColliders();
  for (const k of P.SLABS) {
    for (let gx = k.x0 + 1.5; gx < k.x1 - 1; gx += 2.2) {
      for (let gz = k.z0 + 1.5; gz < k.z1 - 1; gz += 2.2) {
        const x = gx + (hash01(gx, gz, 91) - 0.5) * 1.6, z = gz + (hash01(gx, gz, 92) - 0.5) * 1.6;
        if (hash01(gx, gz, 93) > 0.55 || Math.abs(GROUND.y(x, z) - k.y) > 0.05) continue;
        if (Math.hypot(x - P.POOL.x, z - P.POOL.z) < P.POOL.r * 1.5 || cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5)) continue;
        if (Math.hypot(x - P.TERRACES_SPAWN.x, z - P.TERRACES_SPAWN.z) < 2.5) continue;
        const h = 0.45 + hash01(gx, gz, 94) * 0.35;
        for (let i = 0; i < 2; i++) {
          const a = hash01(x, z, 95 + i) * 6.28, lean = 0.1 + hash01(x, z, 97 + i) * 0.15;
          const g = new THREE.ConeGeometry(0.08, h, 3, 1, true);
          g.translate(0, h * 0.5, 0);
          kit.put('tufts', M.paint, paint(place(g, x, k.y, z, { pitch: Math.cos(a) * lean, roll: Math.sin(a) * lean }), L.ichu, hash01(x, z, 99) * 2 - 1), { noCast: true });
        }
      }
    }
  }
}

/** The mountain the terraces are cut into: big lumps behind the high terrace and on both flanks, and the cloud sea far below. */
function drawHills(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  /** @type {number[][]} [x, y, z, r, squash, hex index] */
  const lumps = [[-22, 0, -42, 17, 0.6, 0], [0, 2, -48, 20, 0.65, 1], [24, 0, -42, 17, 0.6, 0], [-48, -3, -10, 17, 0.55, 0], [-46, -4, 14, 15, 0.5, 0], [48, -3, -10, 17, 0.55, 0], [46, -4, 14, 15, 0.5, 0], [-40, -4, -34, 14, 0.65, 1], [40, -4, -34, 14, 0.65, 1]];
  const hexes = [L.grassDry, L.stone];
  lumps.forEach(([x, y, z, r, sq, h], i) => kit.put('hills', M.paint, paint(blob(x, y, z, r, 101 + i, { detail: 2, squash: sq }), hexes[h], hash01(x, z, 102) * 2 - 1)));
  kit.put('cloud', M.paint, paint(place(new THREE.CircleGeometry(220, 24).rotateX(-Math.PI / 2), 0, P.PIT + 1.0, 0), L.cloud, 0), { noCast: true });
}

/** Everything of the layout, into the kit. */
export function drawAll(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  drawSlabs(kit, M);
  drawCoping(kit, M);
  drawStairs(kit, M);
  drawBridge(kit, M);
  drawPool(kit, M);
  drawBuildings(kit, M);
  drawPlants(kit, M);
  drawHills(kit, M);
}

/** The far skyline: three ridges, each paler, flat and in haze (the fog does the rest). */
export function farSkyline() {
  const out = /** @type {THREE.Mesh[]} */ ([]);
  P.FAR_RIDGES.forEach((r, k) => {
    const shape = new THREE.Shape();
    shape.moveTo(-190, -30);
    for (let x = -190; x <= 190; x += 6) shape.lineTo(x, P.ridgeCrest(k, x));
    shape.lineTo(190, -30);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: L.ridge[k], side: THREE.DoubleSide }));
    m.position.z = r.z;
    m.name = `terraces:ridge${k}`;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    m.castShadow = false;
    m.receiveShadow = false;
    Object.assign(m.userData, { noContactShadow: true, noMerge: true });
    out.push(m);
  });
  return out;
}
