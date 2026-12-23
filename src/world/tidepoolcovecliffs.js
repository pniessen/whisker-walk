// Tidepool Cove: the cliffs round the cove (drawn by tidepoolcovestageb.js inside the world's withLocalUuids). Each stack is layered stone: slabs of buff, grey and pale rock piled with
// their edges stepping in and out (the ledges), a dark wet foot crusted with a pale band of barnacles where the sea reaches, sea grass and pink thrift on the ledges, and in the sea off
// the east point one arch. The masses stand just OUTSIDE the walkable bounds (their widest reach stays past the edge, so none needs a collider). No random number: hash01 of each place.
import * as THREE from 'three';
import * as P from './tidepoolcoveplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const STRATA = [0x9a8f80, 0x858078, 0xaba292, 0x77716a, 0x948a7a]; // buff, grey, pale, dark grey, warm: the layers alternate
const FOOT = 0x4e5034; // the wet foot: olive with weed (it was a black strip)
const DRY_FOOT = 0x6c665c; // a foot the sea never reaches: rubble-grey
const BARNACLE = 0xc2bcad;
const GRASS = [0x6f9448, 0x7fa255, 0x8a9a52];
const THRIFT = [0xe08aa8, 0xd46f96, 0xf0a8c0];

/** One slab of rock: a low prism with `sides` faces whose corners are pushed in and out (hash01 of its place), flat-shaded so each face catches the sun its own way. */
export function slab(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ salt, sides = 7) {
  const g = new THREE.CylinderGeometry(r * 0.9, r, h, sides, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), pz = p.getZ(i), top = p.getY(i) > 0, a = Math.round(Math.atan2(pz, px) * 4);
    const k = 0.8 + 0.4 * hash01(x + a, z - a, salt + (top ? 1 : 0)); // the top and the bottom ring wander apart: the face leans
    p.setXYZ(i, px * k, p.getY(i) + (top ? (hash01(a, x, salt + 2) - 0.5) * h * 0.3 : 0), pz * k);
  }
  g.deleteAttribute('normal');
  const full = g.toNonIndexed(); g.dispose();
  const flat = new THREE.BufferGeometry(), keep = full.attributes.position.count - sides * 3; // the bottom cap is the last `sides` triangles: it sits on the ground or the slab below, never seen
  for (const n of ['position', 'uv']) { const a = full.getAttribute(n); flat.setAttribute(n, new THREE.BufferAttribute(/** @type {Float32Array} */ (a.array).slice(0, keep * a.itemSize), a.itemSize)); }
  full.dispose();
  flat.computeVertexNormals();
  flat.translate(x, y, z);
  return flat;
}

/** Damp streaks: some of a painted slab's side faces run dark from their foot up (water seeping down the rock), at no cost in triangles. `sides` is the slab's face count. */
export function streak(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ sides, /** @type {number} */ salt, share = 0.3) {
  const p = g.attributes.position, c = g.attributes.color, n = Math.min(p.count, sides * 6);
  let lo = Infinity, hi = -Infinity;
  for (let v = 0; v < n; v++) { lo = Math.min(lo, p.getY(v)); hi = Math.max(hi, p.getY(v)); }
  for (let v = 0; v < n; v++) {
    if (hash01(Math.floor(v / 6), salt, 77) >= share) continue; // one side face is two triangles, six corners
    const f = 0.58 + 0.34 * (p.getY(v) - lo) / Math.max(1e-6, hi - lo);
    c.setXYZ(v, c.getX(v) * f, c.getY(v) * f, c.getZ(v) * (f + 0.03));
  }
  return g;
}

/** A stack at (x, z), about `r` across, its beach side toward (fx, fz): a foot, `layers` slabs stepping in as they rise, a broken capstone now and then, fallen boulders at its foot, and on a ledge grass, thrift and a nesting bird. `sea` where the sea reaches its foot (weed and barnacles there). */
function stack(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ i, /** @type {number} */ layers, /** @type {boolean} */ sea, fx = 0, fz = 0) {
  const h = (/** @type {number} */ s) => hash01(x, z, s), front = layers > 2, sides = front ? 7 : 6; // the back rank is plainer: fewer layers, fewer faces, no foot and no ledges
  if (front) kit.put('headland', M.paint, streak(K.paint(slab(x, 0.3, z, r * 1.12, 0.9, 500 + i, sides), sea ? FOOT : DRY_FOOT, h(1) * 2 - 1), sides, i, 0.5)); // the foot: weed-dark where the sea reaches
  if (sea) kit.put('headland', M.paint, K.paint(slab(x, 0.85, z, r * 1.08, 0.28, 520 + i, sides), BARNACLE, h(2) - 0.5)); // the barnacle band, where the sea comes
  let y = front ? 0.75 : 0, cx = x, cz = z, lr = r;
  for (let j = 0; j < layers; j++) {
    const lh = r * (0.5 + h(10 + j) * 0.35); lr = r * (1.04 - j * 0.17) * (0.9 + h(20 + j) * 0.2);
    cx += (h(30 + j) - 0.5) * r * 0.3; cz += (h(40 + j) - 0.5) * r * 0.3;
    kit.put('headland', M.paint, streak(K.paint(slab(cx, y + lh / 2, cz, lr, lh, 540 + i * 7 + j, sides), STRATA[(i + j * 2) % STRATA.length], h(50 + j) * 2 - 1), sides, i * 7 + j));
    y += lh * 0.97;
    if (front && j < layers - 1 && h(60 + j) < 0.25) ledge(kit, M, cx, y, cz, lr * 0.92, i * 7 + j, fx, fz); // a ledge between this layer and the next
  }
  if (front && h(80) < 0.55) { // a broken block left leaning on the top: the skyline goes ragged
    const cr = lr * (0.4 + h(81) * 0.25), ch = r * (0.35 + h(82) * 0.3), ox = (h(83) - 0.5) * lr * 0.6, oz = (h(84) - 0.5) * lr * 0.6;
    kit.put('headland', M.paint, streak(K.paint(K.place(slab(0, 0, 0, cr, ch, 560 + i, 6), cx + ox, y + ch * 0.35, cz + oz, { roll: (h(85) - 0.5) * 0.7, pitch: (h(86) - 0.5) * 0.7, yaw: h(87) * 6 }), STRATA[(i + 3) % STRATA.length], h(88) * 2 - 1), 6, i + 900));
  } else if (front && h(70) < 0.45) ledge(kit, M, cx, y, cz, lr * 0.85, i * 7 + 6, fx, fz); // the top
  if (front && (fx || fz)) for (let k = 0; k < 2; k++) { // boulders fallen to its foot on the beach side (half-sunk and low: she steps over them)
    if (h(90 + k) < 0.35) continue;
    const s = 0.35 + h(92 + k) * 0.3, t = (h(94 + k) - 0.5) * r * 1.4, d = r * 1.12 + s * 0.2;
    kit.put('headland', M.paint, K.paint(K.blob(x + fx * d - fz * t, s * 0.12, z + fz * d + fx * t, s, 950 + i * 2 + k, { detail: 0, squash: 0.55 }), STRATA[(i + k) % STRATA.length], h(96 + k) - 0.5));
  }
}

/** Sea grass on a ledge at height `y` (a flat cap of turf) with a few pink thrift cushions on its edge, and now and then a seabird sitting on its nest at the beach-side lip. */
function ledge(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ i, fx = 0, fz = 0) {
  const h = (/** @type {number} */ s) => hash01(x, z, 600 + s + i);
  kit.put('grass', M.paint, K.paint(slab(x, y + 0.08, z, r * (0.6 + h(1) * 0.3), 0.2, 700 + i, 6), GRASS[i % GRASS.length], h(2) * 2 - 1));
  for (let k = 0; k < 2; k++) {
    const a = h(3 + k) * 6.28, d = r * (0.5 + h(6 + k) * 0.3);
    kit.put('grass', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.3, 0), x + Math.cos(a) * d, y + 0.22, z + Math.sin(a) * d, { sy: 0.6 }), THRIFT[(i + k) % THRIFT.length], 0));
  }
  if (!(fx || fz) || h(9) > 0.6) return;
  const d = r * 0.62, bx = x + fx * d, bz = z + fz * d, yaw = Math.atan2(-fz, fx); // the nest at the lip, the bird looking out over the beach
  kit.put('grass', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.26, 0.3, 0.08, 6), bx, y + 0.2, bz), 0x8a7a55, 0)); // the nest
  kit.put('grass', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.18, 0), bx, y + 0.34, bz, { sx: 1.5, sy: 0.85, yaw }), 0xf4f3ee, 0)); // the bird
  kit.put('grass', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.1, 0), bx + fx * 0.2, y + 0.47, bz + fz * 0.2), 0xf4f3ee, 0)); // its head
  kit.put('grass', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.03, 0.12, 3), bx + fx * 0.3, y + 0.46, bz + fz * 0.3, { roll: -Math.PI / 2, yaw }), 0xe8b030, 0)); // its yellow bill
  kit.put('grass', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.14, 0), bx - fx * 0.12, y + 0.38, bz - fz * 0.12, { sx: 1.4, sy: 0.4, yaw }), 0x7d8088, 0)); // its grey back
}

/** The arch, in the sea off the east point: two legs of layered rock and a lintel over the water. */
function arch(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const legs = [[22.5, 28.5, 1.7], [27.5, 27.5, 1.9]];
  legs.forEach(([x, z, r], n) => {
    kit.put('headland', M.paint, K.paint(slab(x, 0.3, z, r * 1.1, 0.9, 800 + n, 7), FOOT, 0));
    kit.put('headland', M.paint, K.paint(slab(x, 0.85, z, r * 1.05, 0.26, 810 + n, 7), BARNACLE, 0));
    for (let j = 0, y = 0.75; j < 3; j++) { const lh = 1.5 + j * 0.2; kit.put('headland', M.paint, K.paint(slab(x, y + lh / 2, z, r * (1 - j * 0.08), lh, 820 + n * 5 + j, 7), STRATA[(n + j) % STRATA.length], j * 0.3 - 0.3)); y += lh; }
  });
  kit.put('headland', M.paint, K.paint(K.place(slab(0, 0, 0, 1.6, 1.5, 840, 7), 25, 6.6, 28, { sx: 2.2, yaw: 0.2 }), STRATA[2], 0.2)); // the lintel
  kit.put('headland', M.paint, K.paint(K.place(slab(0, 0, 0, 1.4, 1.1, 841, 7), 25.2, 7.8, 28, { sx: 1.9, yaw: 0.15 }), STRATA[1], -0.2));
  ledge(kit, M, 25.2, 8.35, 28, 1.6, 90);
}

/** Draws the cliffs into the kit (the 'headland' and 'grass' buckets). @param {K.Kit} kit @param {K.Mats} M */
export function drawHeadlands(kit, M) {
  const B = P.TIDEPOOLCOVE_BOUNDS, reach = (/** @type {number} */ r) => r * 1.16 + 0.3; // how far a stack may reach past its centre (the foot is the widest, at 1.12 r)
  let i = 0;
  for (let z = B.minZ - 6; z <= B.maxZ + 22; z += 5.2) { // west and east, running on south past the open sea (it frames the view)
    for (const side of /** @type {const} */ ([-1, 1])) {
      const r = 3.6 + hash01(side * 10, z, 2) * 2.2, edge = side < 0 ? B.minX : B.maxX, sea = z > -6;
      stack(kit, M, edge + side * (reach(r) + hash01(side, z, 3) * 1.5), z, r, i++, 3, sea, -side, 0);
      if (z > B.maxZ - 2) stack(kit, M, side * (26 + hash01(side, z, 4) * 4) + side * 4, z + 3, 3.6 + hash01(side, z, 5) * 1.6, i++, 2, true); // the tips, past the walk's south edge
      stack(kit, M, edge + side * (reach(r) + 7 + hash01(side, z, 6) * 4), z + 2, r + 1.5, i++, 2, false); // a second rank behind, taller
    }
  }
  for (let x = B.minX - 3; x <= B.maxX + 3; x += 5.2) { // the north: a ridge that closes the top of the shingle
    const r = 3.8 + hash01(x, 7, 2) * 2.4;
    stack(kit, M, x, B.minZ - reach(r) - hash01(x, 7, 3) * 1.2 - (Math.abs(x) < 7 ? 4 : 0), r, i++, 3, false, 0, 1);
    stack(kit, M, x + 2, B.minZ - reach(r) - 8, r + 2, i++, 2, false);
  }
  arch(kit, M);
}
