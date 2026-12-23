// Scent Meadow: the plain-geometry things, painted one colour a piece and merged into four meshes (lit paint, the hay, the hedge's lumps, the checked rug): the crossing log, the three haycocks
// and the mouse's round doorway, the nest's leaf bed in the hawthorn, the gate posts and stile, the picnic rug and basket, and the hedge's body (lumps along the boundary under the kit's shrubs).
// No canvas, no Math.random: every number is scentmeadowplan.js's. Lazy: stage b only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './scentmeadowplan.js';
import { oakWood } from './scentmeadowoak.js';

const _c = new THREE.Color();
const WOOD = 0x6a4c36, BARK = 0x6a5238, CUT = 0xc9a878, MOSS = 0x6f8c48, WICKER = 0xb98a4e, CREAM = 0xe8dcc0, STRAW = 0xe2c878;

/** A geometry painted one colour (non-indexed, with position, normal, uv and colour so any two merge); `jitter` gives each its own tone. */
export function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, jitter = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  _c.setHex(hex);
  if (jitter) _c.offsetHSL(jitter * 0.012, 0, jitter * 0.045);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** Moves a geometry: scale, roll, pitch, yaw, then to (x, y, z). */
export function place(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, { sx = 1, sy = 1, sz = 1, yaw = 0, pitch = 0, roll = 0 } = {}) {
  geo.scale(sx, sy, sz);
  if (roll) geo.rotateZ(roll);
  if (pitch) geo.rotateX(pitch);
  if (yaw) geo.rotateY(yaw);
  geo.translate(x, y, z);
  return geo;
}

/** The haycock's body: a bell, widest low, drawn in on a rounded top (a lathe of 6 rings, 12 sides). */
const hayBell = () => new THREE.LatheGeometry([[1.28, 0], [1.25, 0.28], [1.1, 0.7], [0.82, 1.15], [0.45, 1.55], [0.12, 1.8], [0, 1.84]].map(([r, y]) => new THREE.Vector2(r, y)), 12);

/** A haycock's coat: three overlapping tiers of thatch, each with a lip, and straw wisps poking out of the bell, so it reads as forked hay, not a smooth cone. */
export function hayThatch(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ i) {
  const out = [], up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion();
  [[1.62, 0.47, 1.2, 0.9], [1.2, 0.88, 0.76, 1.17], [0.76, 1.16, 0.5, 1.29]].forEach(([y0, r0, y1, r1], k) => {
    out.push(paint(place(new THREE.CylinderGeometry(r0, r1, y0 - y1, 14, 1, true), x, (y0 + y1) / 2, z, { yaw: hash01(i, k, 20) * 6 }), [0xd2b060, 0xe0c070, 0xc9a654][k], i - 1));
  });
  for (let k = 0; k < 16; k++) { // the wisps: thin straw spikes leaning out and down from the bell (above the mouse's low doorway)
    const a = hash01(i, k, 21) * 6.28, y = 0.6 + hash01(i, k, 22) * 1.0, r = 1.3 - (y / 1.84) * 1.05;
    dir.set(Math.cos(a), -0.35 - hash01(i, k, 23) * 0.4, Math.sin(a)).normalize();
    const g = new THREE.ConeGeometry(0.035, 0.42 + hash01(i, k, 24) * 0.2, 3);
    g.translate(0, 0.2, 0);
    g.applyQuaternion(q.setFromUnitVectors(up, dir));
    out.push(paint(place(g, x + Math.cos(a) * r, y, z + Math.sin(a) * r), STRAW, k % 3 - 1));
  }
  return out;
}

/** The gate's wood: square posts on the colliders' spots (scentmeadowplan.js), the five-bar leaf standing open outside the east post (every bar 0.5 m up or more: a cat slips under, never into it), a two-rail wing west to the hedge. */
export function gateWood() {
  const out = [], GX = P.GATE.x, GZ = P.GATE.z, half = P.GATE.w / 2, back = P.BOUNDARY.line - 0.15, OLD = 0x7a6448, GREY = 0x8c8070;
  /** A post: a square hewn shaft and a four-sided cap. */
  const post = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ w, /** @type {number} */ j) => {
    out.push(paint(place(new THREE.BoxGeometry(w, h, w), x, h / 2, z, { yaw: j * 0.04 }), WOOD, j));
    out.push(paint(place(new THREE.ConeGeometry(w * 0.78, 0.12, 4), x, h + 0.06, z, { yaw: Math.PI / 4 + j * 0.04 }), GREY));
  };
  /** A bar or rail between two points (x, y, z), a squared length of timber. */
  const bar = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t, /** @type {number} */ c, /** @type {number} */ j) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
    const g = new THREE.BoxGeometry(t, t * 1.3, len);
    g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz)));
    g.rotateY(Math.atan2(dx, dz));
    out.push(paint(place(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c, j));
  };
  post(GX - half, GZ, 1.45, 0.26, -1); post(GX + half, GZ, 1.45, 0.26, 1);
  // the five-bar leaf: hung on the east post and swung right back, so it stands open along the lane's east side
  const lx = GX + half + 0.24, z0 = GZ + 0.2, z1 = back - 0.35;
  for (const z of [z0, z1]) out.push(paint(place(new THREE.BoxGeometry(0.09, 0.9, 0.1), lx, 0.5 + 0.45, z), OLD, z === z0 ? 1 : -1)); // the hanging and the latch stiles (narrow: a cat goes by them)
  for (let k = 0; k < 5; k++) bar([lx, 0.55 + k * 0.19, z0], [lx, 0.55 + k * 0.19, z1], 0.07, OLD, (k % 3) - 1);
  bar([lx, 0.56, z0 + 0.05], [lx, 1.3, z1 - 0.05], 0.065, OLD, 0); // the brace
  post(lx + 0.02, back, 1.1, 0.16, 0);
  // the wing: from the west post back to the hedge, two rails the stile's steps climb toward
  post(GX - half, back, 1.15, 0.18, 1);
  for (const y of [0.62, 1.0]) bar([GX - half, y, GZ + 0.12], [GX - half, y, back - 0.08], 0.08, WOOD, y > 0.8 ? 1 : 0);
  return out;
}

/** Every plain thing as { paint, hay, hedge, rug } geometry lists (the caller merges and adds the meshes). @param {{ hedge?: boolean }} [o] */
export function propGeometry({ hedge = true } = {}) {
  /** @type {Record<'paint' | 'hay' | 'hedge' | 'rug', THREE.BufferGeometry[]>} */
  const G = { paint: [], hay: [], hedge: [], rug: [] };
  // the crossing log: a trunk with cut ends, a stub of a branch, moss on top and a ring of paler wood at each end
  const L = P.LOG, yaw = P.LOG_YAW, ax = Math.cos(yaw), az = -Math.sin(yaw), ly = 0.46;
  const trunk = new THREE.CylinderGeometry(0.44, 0.5, L.len, 12); trunk.rotateZ(Math.PI / 2);
  G.paint.push(paint(place(trunk, L.x, ly, L.z, { yaw }), BARK));
  for (const s of [-1, 1]) G.paint.push(paint(place(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 12), L.x + ax * s * (L.len / 2 + 0.005), ly, L.z + az * s * (L.len / 2 + 0.005), { roll: Math.PI / 2, yaw }), CUT));
  G.paint.push(paint(place(new THREE.CylinderGeometry(0.1, 0.16, 0.7, 6), L.x + ax * 0.9 - az * 0.3, ly + 0.45, L.z + az * 0.9 + ax * 0.3, { roll: -0.7, yaw: yaw + 0.5 }), BARK));
  G.paint.push(paint(place(new THREE.SphereGeometry(0.5, 8, 5), L.x + ax * 0.2, ly + 0.4, L.z + az * 0.2, { sx: 1.7, sy: 0.3, sz: 0.55, yaw }), MOSS, 1));
  G.paint.push(paint(place(new THREE.SphereGeometry(0.4, 8, 5), L.x - ax * 1.1, ly + 0.36, L.z - az * 1.1, { sx: 1.2, sy: 0.3, sz: 0.5, yaw }), MOSS, -1));
  // the haycocks: a golden bell, a darker skirt where it meets the ground, a twisted cap and loose wisps round the foot
  P.HAYCOCKS.forEach((h, i) => {
    const t = hash01(h.x, h.z, 3);
    G.hay.push(paint(place(hayBell(), h.x, 0, h.z, { yaw: t * 6, sx: 1 + t * 0.04 }), 0xd8b868, i - 1));
    G.hay.push(paint(place(new THREE.TorusGeometry(1.2, 0.09, 5, 14), h.x, 0.34, h.z, { pitch: Math.PI / 2, yaw: t * 3 }), 0xb99448)); // a binding of twisted straw
    G.hay.push(paint(place(new THREE.ConeGeometry(0.18, 0.5, 5), h.x + 0.03, 1.95, h.z, { roll: (t - 0.5) * 0.4 }), 0xe6c878)); // the twisted tip
    G.hay.push(...hayThatch(h.x, h.z, i));
    for (let k = 0; k < 7; k++) {
      const a = hash01(i, k, 8) * 6.28, d = 1.2 + hash01(i, k, 9) * 0.9;
      G.hay.push(paint(place(new THREE.BoxGeometry(0.55 + hash01(i, k, 10) * 0.4, 0.025, 0.05), h.x + Math.cos(a) * d, 0.03 + k * 0.002, h.z + Math.sin(a) * d, { yaw: hash01(i, k, 11) * 3.1 }), STRAW, k % 3));
    }
  });
  // the mouse's doorway: a round dark mouth low in the middle haycock, on the side that looks toward the path, with a heap of seed husks before it
  const hc = P.HAYCOCKS[1], dx = P.MOUSE_NEST.x - hc.x, dz = P.MOUSE_NEST.z - hc.z, dl = Math.hypot(dx, dz), face = Math.atan2(dx, dz), dr = 1.2;
  G.paint.push(paint(place(new THREE.CircleGeometry(0.17, 10), hc.x + (dx / dl) * dr, 0.26, hc.z + (dz / dl) * dr, { sy: 1.15, yaw: face }), 0x2a1d14));
  G.paint.push(paint(place(new THREE.RingGeometry(0.16, 0.26, 10), hc.x + (dx / dl) * (dr - 0.01), 0.26, hc.z + (dz / dl) * (dr - 0.01), { sy: 1.15, yaw: face }), 0xb99448));
  // the nest's leaf bed in the hawthorn's hollow: dry leaves and moss, a soft round
  const H = P.HAWTHORN, nx = H.x + 0.3;
  G.paint.push(paint(place(new THREE.SphereGeometry(0.8, 9, 5), nx, 0.04, H.z, { sy: 0.18 }), 0x7a5a36, 1));
  for (let k = 0; k < 9; k++) G.paint.push(paint(place(new THREE.CircleGeometry(0.11, 5), nx + (hash01(k, 1, 4) - 0.5) * 1.5, 0.15 + k * 0.001, H.z + (hash01(k, 2, 4) - 0.5) * 1.2, { pitch: -Math.PI / 2, yaw: k * 1.7 }), k % 2 ? 0xa97c3a : 0x8a6a30));
  // the gate: two square hewn posts with weathered caps (the way between them stays open), the five-bar gate swung wide back toward the hedge, a post-and-rail wing by the stile
  G.paint.push(...gateWood());
  G.paint.push(paint(place(new THREE.BoxGeometry(0.9, 0.18, 0.6), P.GATE.x - 3.2, 0.09, P.GATE.z + 0.9, { yaw: 0.2 }), 0x9a958a));
  G.paint.push(paint(place(new THREE.BoxGeometry(0.6, 0.27, 0.5), P.GATE.x - 3.7, 0.135, P.GATE.z + 0.55, { yaw: -0.1 }), 0x8c877d));
  G.paint.push(...oakWood(paint)); // the great oak's broad trunk, roots and low limbs (its leaves are the kit's)
  // the picnic rug (red and cream squares) and the basket left behind
  const R = P.RUG;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const cx = (i - 2) * (R.w / 5), cz = (j - 1.5) * (R.h / 4), dark = (i + j) % 2 === 0;
    G.rug.push(paint(place(new THREE.BoxGeometry(R.w / 5, 0.03, R.h / 4), R.x + cx * Math.cos(0.15) - cz * Math.sin(0.15), 0.02, R.z + cx * Math.sin(0.15) + cz * Math.cos(0.15), { yaw: -0.15 }), dark ? 0xb8362a : CREAM));
  }
  const B = P.BASKET;
  G.paint.push(paint(place(new THREE.CylinderGeometry(0.33, 0.27, 0.3, 10), B.x, 0.15, B.z), WICKER, 1));
  // (the lid, its handle and the folded cloth are the trails' own piece: they open when she noses them, scentmeadowcreatures.js)
  // the hedge's body: green lumps along the boundary (the kit's shrubs stand on it here and there)
  if (hedge) {
    const X = P.BOUNDARY.lineX, Z = P.BOUNDARY.line, step = 1.6, put = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ i) => {
      const j = hash01(x, z, 5), c = [0x3f6a38, 0x4a7640, 0x355e32, 0x527c44][i % 4], r = 0.85 + j * 0.35, swell = Math.sin(x * 0.31 + z * 0.27) * 0.28; // a slow rise and fall along the hedge, not one even wall
      G.hedge.push(paint(place(new THREE.IcosahedronGeometry(r, 1), x, 0.9 + j * 0.3 + swell * 0.6, z, { sx: 1.2, sy: 1.15 + j * 0.45 + swell, sz: 1, yaw: j * 6 }), c, (i % 3) - 1));
    };
    let i = 0;
    for (let x = -X; x <= X + 0.01; x += step) { put(x, -Z - 0.1, i++); if (Math.abs(x) > P.GATE.w / 2 + 1.2) put(x, Z + 0.1, i++); }
    for (let z = -Z + step; z < Z; z += step) { put(-X - 0.1, z, i++); put(X + 0.1, z, i++); }
    for (const s of [-1, 1]) put(s * (P.GATE.w / 2 + 0.2), Z + 1.1, i++); // the lane's two sides (the colliders are scentmeadowplan.js's)
  }
  return G;
}

/** The merged meshes (lit paint with vertex colours); the caller adds them to the scene. */
export function propMeshes(/** @type {Parameters<typeof propGeometry>[0]} */ o) {
  const G = propGeometry(o), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  return /** @type {const} */ (['paint', 'hay', 'hedge', 'rug']).filter((k) => G[k].length).map((k) => {
    const m = new THREE.Mesh(mergeGeometries(G[k]), mat);
    for (const g of G[k]) g.dispose();
    m.name = 'scentmeadow:' + k;
    m.castShadow = k === 'hay' || k === 'paint';
    m.receiveShadow = true;
    return m;
  });
}
