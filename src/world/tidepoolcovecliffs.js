// Tidepool Cove: the cliffs round the cove (drawn by tidepoolcovestageb.js inside the world's withLocalUuids). Each stack is layered stone: slabs of buff, grey and pale rock piled with
// their edges stepping in and out (the ledges), a dark wet foot crusted with a pale band of barnacles where the sea reaches, sea grass and pink thrift on the ledges, and in the sea off
// the east point one arch. The masses stand just OUTSIDE the walkable bounds (their widest reach stays past the edge, so none needs a collider). No random number: hash01 of each place.
import * as THREE from 'three';
import * as P from './tidepoolcoveplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const STRATA = [0x9a8f80, 0x858078, 0xaba292, 0x77716a, 0x948a7a]; // buff, grey, pale, dark grey, warm: the layers alternate
const FOOT = 0x3d3b37; // the wet foot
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

/** A stack at (x, z), about `r` across: a foot, `layers` slabs stepping in as they rise, and on a ledge now and then grass and thrift. `sea` > 0 where the sea reaches its foot. */
function stack(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ i, /** @type {number} */ layers, /** @type {boolean} */ sea) {
  const h = (/** @type {number} */ s) => hash01(x, z, s), front = layers > 2, sides = front ? 7 : 6; // the back rank is plainer: fewer layers, fewer faces, no foot and no ledges
  if (front) kit.put('headland', M.paint, K.paint(slab(x, 0.3, z, r * 1.12, 0.9, 500 + i, sides), FOOT, h(1) * 2 - 1)); // the dark foot
  if (sea) kit.put('headland', M.paint, K.paint(slab(x, 0.85, z, r * 1.08, 0.28, 520 + i, sides), BARNACLE, h(2) - 0.5)); // the barnacle band, where the sea comes
  let y = front ? 0.75 : 0, cx = x, cz = z;
  for (let j = 0; j < layers; j++) {
    const lh = r * (0.5 + h(10 + j) * 0.35), lr = r * (1.04 - j * 0.17) * (0.9 + h(20 + j) * 0.2);
    cx += (h(30 + j) - 0.5) * r * 0.3; cz += (h(40 + j) - 0.5) * r * 0.3;
    kit.put('headland', M.paint, K.paint(slab(cx, y + lh / 2, cz, lr, lh, 540 + i * 7 + j, sides), STRATA[(i + j * 2) % STRATA.length], h(50 + j) * 2 - 1));
    y += lh * 0.97;
    if (front && j < layers - 1 && h(60 + j) < 0.25) ledge(kit, M, cx, y, cz, lr * 0.92, i * 7 + j); // a ledge between this layer and the next
  }
  if (front && h(70) < 0.4) ledge(kit, M, cx, y, cz, r * (1.04 - layers * 0.17) * 0.85, i * 7 + 6); // the top
}

/** Sea grass on a ledge at height `y` (a flat cap of turf) with a few pink thrift cushions on its edge. */
function ledge(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ i) {
  const h = (/** @type {number} */ s) => hash01(x, z, 600 + s + i);
  kit.put('grass', M.paint, K.paint(slab(x, y + 0.08, z, r * (0.6 + h(1) * 0.3), 0.2, 700 + i, 6), GRASS[i % GRASS.length], h(2) * 2 - 1));
  for (let k = 0; k < 2; k++) {
    const a = h(3 + k) * 6.28, d = r * (0.5 + h(6 + k) * 0.3);
    kit.put('grass', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.28, 0), x + Math.cos(a) * d, y + 0.22, z + Math.sin(a) * d, { sy: 0.6 }), THRIFT[(i + k) % THRIFT.length], 0));
  }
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
      stack(kit, M, edge + side * (reach(r) + hash01(side, z, 3) * 1.5), z, r, i++, 3, sea);
      if (z > B.maxZ - 2) stack(kit, M, side * (26 + hash01(side, z, 4) * 4) + side * 4, z + 3, 3.6 + hash01(side, z, 5) * 1.6, i++, 2, true); // the tips, past the walk's south edge
      stack(kit, M, edge + side * (reach(r) + 7 + hash01(side, z, 6) * 4), z + 2, r + 1.5, i++, 2, false); // a second rank behind, taller
    }
  }
  for (let x = B.minX - 3; x <= B.maxX + 3; x += 5.2) { // the north: a ridge that closes the top of the shingle
    const r = 3.8 + hash01(x, 7, 2) * 2.4;
    stack(kit, M, x, B.minZ - reach(r) - hash01(x, 7, 3) * 1.2, r, i++, 3, false);
    stack(kit, M, x + 2, B.minZ - reach(r) - 8, r + 2, i++, 2, false);
  }
  arch(kit, M);
}
