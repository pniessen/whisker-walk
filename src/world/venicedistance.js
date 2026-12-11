// Venice's distance (stage b): the skyline of domes and bell towers all round, the islands across the lagoon, the sailing boats out on the water and the glow points of the
// lamps. All of it stands past the bounds, so nothing is solid, and all of it is flat cut-out shapes (a few triangles each: an iPad 7 is graphics-bound), unlit and out of the
// fog, so the haze is painted in their own colours. Our own shapes: no real building or skyline copied. No Math.random: the variations are hash01 of the piece's own place.
import * as THREE from 'three';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';
import { paint, on } from './venicekit.js';

/** @typedef {import('./venicekit.js').Kit} Kit */

const flat = (/** @type {number[][]} */ pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v))));
const rect = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ w, /** @type {number} */ h) => flat([[u - w / 2, v], [u + w / 2, v], [u + w / 2, v + h], [u - w / 2, v + h]]);
/** A half round (or onion-shouldered) dome's outline from its right foot to its left. */
const domeTop = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ r) =>
  [[1, 0], [0.92, 0.45], [0.66, 0.78], [0.28, 0.96], [0.06, 1.04], [0, 1.4], [-0.06, 1.04], [-0.28, 0.96], [-0.66, 0.78], [-0.92, 0.45], [-1, 0]].map(([a, b]) => [u + a * r, v + b * r]);

/** One roofline from u0 to u1, as an outline: gabled houses, flat ones, a dome now and then and a pointed bell tower. `high` is the tallest house. */
export function roofline(/** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ high, /** @type {number} */ salt) {
  /** @type {number[][]} */ const pts = [[u0, -1]];
  for (let u = u0, i = 0; u < u1 - 0.01; i++) {
    const k = hash01(i, salt, 101), w = Math.min(u1 - u, 2.6 + hash01(i, salt, 102) * 3.4), h = high * (0.45 + hash01(i, salt, 103) * 0.55), mid = u + w / 2;
    if (i % 7 === 3) { // a bell tower: tall, narrow, an open top and a spire
      const t = Math.min(w, 2.2), top = high * (1.3 + k * 0.25);
      pts.push([u, h], [mid - t / 2, h], [mid - t / 2, top], [mid - t * 0.62, top], [mid - t * 0.62, top + 0.5], [mid, top + 0.5 + t * 1.2], [mid + t * 0.62, top + 0.5], [mid + t * 0.62, top], [mid + t / 2, top], [mid + t / 2, h], [u + w, h]);
    } else if (i % 5 === 1 && w > 3) { // a domed church on its drum
      const r = Math.min(w * 0.42, high * 0.45);
      pts.push([u, h], [mid - r, h], [mid - r, h + r * 0.5], ...domeTop(mid, h + r * 0.5, r).reverse(), [mid + r, h], [u + w, h]);
    } else if (k < 0.5) pts.push([u, h], [mid, h + w * 0.2], [u + w, h]);
    else pts.push([u, h], [u + w, h]);
    u += w;
  }
  pts.push([u1, -1]);
  return pts;
}

/** The two rooflines, each a run along one side: [yaw it faces, distance out, from, to, tallest house, colour]. The near ones leave the canals' mouths open. */
export const SKYLINES = Object.freeze(/** @type {const} */ ([
  // the town just behind: north (the rio's mouth open), then west and east (the grand canal's)
  [0, 45, -46, 16, 6, 0xb9777a], [0, 45, 26, 46, 6, 0xb9777a],
  [Math.PI / 2, 46, -13, 44, 5, 0xb9777a], [Math.PI / 2, 46, -26, 0, 5, 0xb9777a],
  [-Math.PI / 2, 46, -44, 13, 5, 0xb9777a], [-Math.PI / 2, 46, 0, 26, 5, 0xb9777a],
  // and the far city in the haze, past the water on every side
  [0, 92, -92, 92, 8, 0xc48f9c], [Math.PI, 98, -92, 92, 7, 0xc48f9c],
  [Math.PI / 2, 88, -92, 92, 7, 0xc48f9c], [-Math.PI / 2, 88, -92, 92, 7, 0xc48f9c],
]));

function drawSkylines(/** @type {Kit} */ kit) {
  for (const [n, [yaw, out, from, to, high, hex]] of SKYLINES.entries()) {
    // `from`..`to` runs along the face, to the right as seen from the town: (0, 0) then `out` metres away, looking back
    const at = on(0, 0, 0, yaw, -out);
    kit.put('skyline', flat(roofline(from, to, high, n)), hex, at, { yaw });
    if (out > 60) continue;
    for (let u = from + 1.3, i = 0; u < to - 1; u += 2.1, i++) { // lamps lit in the windows
      if (hash01(i, n, 111) < 0.55) kit.put('skyline', rect(0, 0.9 + Math.floor(hash01(i, n, 112) * 2) * 0.85, 0.34, 0.5), 0xffd58c, on(0, 0, 0, yaw, 0.05 - out, u), { yaw });
    }
  }
}

/** The islands across the lagoon: [x, z, how wide, which way the church sits]. */
export const ISLANDS = Object.freeze([[-21, 55, 22, 1], [19, 57, 18, -1]].map((i) => Object.freeze(i)));

/** A low island with a stone edge, dark pointed trees, a pale church front with its dome, a brick bell tower and a couple of houses; faces north, to the town. */
function drawIsland(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ wide, /** @type {number} */ side) {
  const put = (/** @type {number[][]} */ pts, /** @type {number} */ hex, /** @type {number} */ u, layer = 0) =>
    kit.put('skyline', flat(pts), hex, [x - u, 0, z - layer * 0.04], { yaw: Math.PI });
  const quad = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ w, /** @type {number} */ h) => [[u - w / 2, v], [u + w / 2, v], [u + w / 2, v + h], [u - w / 2, v + h]];
  put([[-wide / 2, 0], [wide / 2, 0], [wide / 2 - 0.5, 0.55], [-wide / 2 + 0.5, 0.55]], 0xd9b6a0, 0, 1);
  const cx = side * wide * 0.1;
  put([...quad(cx, 0.5, 4.6, 2.6).slice(0, 3), [cx, 4.4], [cx - 2.3, 3.1]], 0xf2dfca, 0, 2); // the church front and its gable
  put([[cx - 0.5, 0.55], [cx + 0.5, 0.55], [cx + 0.5, 1.5], [cx, 2], [cx - 0.5, 1.5]], 0x6d4440, 0, 3);
  put(domeTop(cx - side * 1.4, 3.1, 1.7), 0x9aa6ad, 0, 1);
  const t = cx + side * 4.2;
  put(quad(t, 0.5, 1.4, 6), 0xb4644c, 0, 2);
  put(quad(t, 5.2, 0.8, 0.8), 0x5e3a35, 0, 3);
  put([[t - 0.9, 6.5], [t + 0.9, 6.5], [t, 9]], 0x6f9c8c, 0, 2);
  for (const [i, [u, w, h]] of [[-0.36, 3.2, 2.4], [0.34, 2.6, 2]].entries()) {
    put([...quad(u * wide, 0.5, w, h), [u * wide, h + 1.3]], [0xd68b74, 0xe0b074][i], 0, 2);
    put(quad(u * wide - 0.5, 1.3, 0.4, 0.55), 0xffd58c, 0, 3);
  }
  for (let i = 0; i < 6; i++) { // cypresses
    const u = ((i + 0.5) / 6 - 0.5) * (wide - 2) + (hash01(i, wide, 121) - 0.5) * 1.5, h = 1.8 + hash01(i, wide, 122) * 1.8;
    if (Math.abs(u - cx) > 3) put([[u - 0.32, 0.5], [u + 0.32, 0.5], [u + 0.42, h * 0.55], [u, h + 0.5], [u - 0.42, h * 0.55]], 0x4d6150, 0, 3);
  }
}

/** The open sea from where the lagoon's water ends out to the far city: one strip, hazing off. */
function drawSea(/** @type {Kit} */ kit) {
  const near = new THREE.Color(0x5f7f78), far = new THREE.Color(0xd9a98f);
  const g = new THREE.PlaneGeometry(190, 40).rotateX(-Math.PI / 2).translate(0, 0.01, 79).toNonIndexed();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = pos.getZ(i) > 80 ? far : near;
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  kit.own('skyline', g);
}

export function drawDistance(/** @type {Kit} */ kit) {
  drawSkylines(kit);
  for (const [x, z, wide, side] of ISLANDS) drawIsland(kit, x, z, wide, side);
  drawSea(kit);
}

// ---- the boats out on the water ------------------------------------------------------------------------------------------------------------------------
/** Sailing boats: [x, z, size, sail colour, band colour]. Rowed boats: [x, z]. All past the bounds, on the lagoon. */
export const SAILS = Object.freeze([[-34, 45, 1.2, 0xc4572f, 0xf0bd55], [-12, 41, 1, 0xe3a23c, 0xa83c2c], [3, 49, 1.15, 0xb8462f, 0xf1dcae], [13, 39, 0.8, 0xeedcb2, 0xc4572f],
  [31, 46, 1.1, 0xd98a34, 0x7d3328], [43, 37, 0.9, 0xc4572f, 0xf0bd55]].map((s) => Object.freeze(s)));
export const ROWERS = Object.freeze([[-26, 38], [-4, 44], [22, 42]].map((r) => Object.freeze(r)));

/** The fleet's one mesh of flat boats, drifting a little to and fro (still under reduced motion), by a frame count. */
export function drawFleet(/** @type {THREE.Scene} */ scene, /** @type {boolean} */ still) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  const add = (/** @type {number[][]} */ pts, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ z, s = 1) => parts.push(paint(flat(pts).scale(s, s, 1).rotateY(Math.PI).translate(x, 0.03, z), hex));
  for (const [x, z, s, sail, band] of SAILS) {
    add([[-1.9, 0.55], [-1.3, 0], [1.4, 0], [2.1, 0.75], [1.2, 0.45]], 0x4a2f2a, x, z, s);
    add([[-0.06, 0.4], [0.06, 0.4], [0.02, 3.9], [-0.02, 3.9]], 0x4a2f2a, x, z, s);
    add([[0.12, 0.8], [1.7, 1], [1.25, 3.1], [0.1, 3.7]], sail, x, z, s);
    add([[0.115, 2], [1.48, 2.05], [1.36, 2.6], [0.11, 2.7]], band, x, z - 0.03, s);
    add([[-0.12, 0.9], [-1.5, 0.8], [-0.1, 2.9]], sail, x, z, s);
  }
  for (const [x, z] of ROWERS) {
    add([[-2.2, 0.75], [-1.4, 0.12], [1.4, 0.12], [2.3, 0.9], [1.4, 0.45], [-1.4, 0.42]], 0x2b2326, x, z);
    add([[-1.35, 0.4], [-1.1, 0.4], [-1.05, 1.15], [-1.22, 1.38], [-1.4, 1.15]], 0x2b2326, x, z - 0.02);
    add([[-1.25, 0.95], [-0.35, 0.05], [-0.28, 0.1], [-1.18, 1.02]], 0x2b2326, x, z - 0.02);
  }
  const merged = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(merged * 3), col = new Float32Array(merged * 3);
  let at = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, at);
    col.set(g.attributes.color.array, at);
    at += g.attributes.position.count * 3;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  mesh.name = 'venice:fleet';
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  let frame = 0;
  if (!still) mesh.onBeforeRender = () => { mesh.position.x = Math.sin(++frame / 900) * 2.5; mesh.updateMatrixWorld(); };
  scene.add(mesh);
}

/** Where each lamp stands, for the walk's warm pools of light on the paving (render/dusk.js reads `lampGlobeY`): empty points, nothing drawn here. */
export function drawLampGlow(/** @type {THREE.Scene} */ scene) {
  const group = new THREE.Group();
  group.name = 'venice:lamp-glow';
  for (const l of P.LAMPS) {
    const at = new THREE.Object3D();
    at.position.set(l.x, P.PAVING_Y, l.z);
    Object.assign(at.userData, { lampGlobeY: 2.8, lampPoolK: 0.32 });
    group.add(at);
  }
  scene.add(group);
}
