// Venice's far view and air (beauty pass: far view): three ridges of far mountains behind the lagoon (the pale peaks that stand over a real lagoon on a clear evening), each lighter and
// hazier than the one before; the lagoon's mooring poles marching out to the haze; low reedy marsh islets and a cypress island on the sea; a veil of haze at the horizon; long low
// evening clouds lit gold underneath and their pale sheen drifting on the lagoon. All of it stands past the bounds, so nothing is solid. Our own shapes, no real place copied, no words.
// The solid parts join the existing unlit 'skyline' mesh (no new draw call); the soft parts (haze and clouds) are one extra mesh, 'venice:farhaze', that drifts by the clock and
// holds still under reduced motion. No Math.random: every number is hash01 of the piece's own place.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint } from './venicekit.js';
import { SAILS, ROWERS, ISLANDS } from './venicedistance.js';

/** @typedef {import('./venicekit.js').Kit} Kit */

/** Where the evening sun stands over the town, as a flat direction (the walk's sun comes from the north-west). */
const SUN = new THREE.Vector2(-0.83, -0.55);
const HAZE = new THREE.Color(0xf2bd8c);

/** How much of the far view a tier gets: 1 on high, 0.5 on low (about half the pieces), 0 on lite and below. `quality` is a name or a tier object. */
export function farDetail(/** @type {string | { name?: string, rung?: number } | undefined} */ quality) {
  const rung = typeof quality === 'object' ? (quality?.rung ?? (quality?.name === 'low' ? 3 : 0)) : quality === 'low' ? 3 : 0;
  return rung >= 5 ? 0 : rung >= 3 ? 0.5 : 1;
}

/** Smooth-free value noise: straight lines between hashed knots, so a ridge is made of crags and not of waves. */
const vnoise = (/** @type {number} */ t, /** @type {number} */ salt) => {
  const i = Math.floor(t), f = t - i;
  return hash01(i, salt, 301) * (1 - f) + hash01(i + 1, salt, 301) * f;
};

/** The crest heights of a ring of far mountains: `steps` of them all round, crags of straight lines, none above `hmax`. */
export function ridgeHeights(/** @type {number} */ steps, /** @type {number} */ hmax, /** @type {number} */ salt) {
  return Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * Math.PI * 2;
    const n = 0.55 * vnoise((t / (Math.PI * 2)) * 9, salt) + 0.3 * vnoise((t / (Math.PI * 2)) * 23, salt + 1) + 0.15 * vnoise((t / (Math.PI * 2)) * 61, salt + 2);
    return Math.max(0.5, hmax * (0.18 + 0.82 * n * 1.15 - 0.1));
  });
}

/** One ring of far mountains at `r` metres, in a lit and a shaded colour, its foot fading into the haze (`mist` 0..1 greys it towards the evening). */
function drawRidge(/** @type {Kit} */ kit, /** @type {number} */ detail, /** @type {number} */ r, /** @type {number} */ hmax, /** @type {number} */ lit, /** @type {number} */ shade, /** @type {number} */ mist, /** @type {number} */ salt) {
  const steps = Math.round(360 / (detail < 1 ? 5 : 2.5)), h = ridgeHeights(steps, hmax, salt);
  const cLit = new THREE.Color(lit).lerp(HAZE, mist), cShade = new THREE.Color(shade).lerp(HAZE, mist), foot = new THREE.Color(0xf0b48a).lerp(new THREE.Color(shade), 0.1 + mist * 0.1);
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const vert = (/** @type {number} */ i, /** @type {number} */ y, /** @type {THREE.Color} */ c) => {
    const a = (i / steps) * Math.PI * 2;
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
    col.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < steps; i++) {
    const j = (i + 1) % steps, a = ((i + 0.5) / steps) * Math.PI * 2;
    const facing = -(Math.sin(a) * SUN.x + Math.cos(a) * SUN.y); // 1 when the face looks into the sun
    const slope = (h[j] - h[i]) / Math.max(1, h[i] + h[j]);
    const k = Math.max(0, Math.min(1, 0.5 + facing * 0.4 + slope * 1.6)); // rising towards the sun side is lit, falling is shaded
    const top = cShade.clone().lerp(cLit, k);
    vert(i, -3, foot); vert(j, -3, foot); vert(j, h[j], top);
    vert(i, -3, foot); vert(j, h[j], top); vert(i, h[i], top);
  }
  kit.own('skyline', soup(pos, col));
}

function soup(/** @type {number[]} */ pos, /** @type {number[]} */ col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0), 3)); // the same attributes as every other cut-out, so they merge
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  return g;
}

/** Colour a prism by the evening sun: its sun side warm, its far side cool. Done once, in the vertices, so the far cut-outs stay unlit. */
function sunShade(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const n = g.attributes.normal, base = new THREE.Color(hex), warm = new THREE.Color(0xffb878), cool = new THREE.Color(0x4b4660), c = new THREE.Color();
  const col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const d = -(n.getX(i) * SUN.x + n.getZ(i) * SUN.y); // facing the sun
    c.copy(base).multiplyScalar(0.55 + 0.45 * Math.max(0, d)).lerp(d > 0 ? warm : cool, Math.abs(d) * 0.22 + 0.06);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Mooring poles (three leaning together, bound at the top with a pale cap) along the lagoon's boat channel, further apart and hazier as they go: [x, z]. */
export const POLES = Object.freeze(Array.from({ length: 14 }, (_, i) => {
  const z = 41 + i * 4.3 + hash01(i, 1, 311) * 1.2, side = i % 2 ? 1 : -1;
  return Object.freeze([side * (7 + hash01(i, 2, 312) * 2.5) + (z - 41) * 0.08 * side, z]);
}));

function drawPoles(/** @type {Kit} */ kit, /** @type {readonly (readonly number[])[]} */ avoid, /** @type {number} */ detail) {
  for (const [i, [x, z]] of POLES.entries()) {
    if (detail < 1 && i % 2) continue;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4.5)) continue;
    const far = (z - 41) / 55, hex = new THREE.Color(0x5b4635).lerp(HAZE, 0.25 + far * 0.4).getHex();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + hash01(i, k, 313) * 1.3, lean = 0.09 + hash01(i, k, 314) * 0.05, hgt = 2.3 + hash01(i, k, 315) * 0.6;
      const pole = new THREE.CylinderGeometry(0.15, 0.2, hgt, 4, 1, true).translate(0, hgt / 2 - 0.4, 0).rotateZ(Math.cos(a) * lean).rotateX(Math.sin(a) * lean).translate(x + Math.cos(a) * 0.22, 0, z + Math.sin(a) * 0.22);
      kit.own('skyline', sunShade(pole, hex));
    }
    kit.own('skyline', sunShade(new THREE.CylinderGeometry(0.34, 0.3, 0.14, 6, 1, true).translate(x, 1.5, z), new THREE.Color(0x3d3a3c).lerp(HAZE, far * 0.4).getHex())); // the iron band that holds them
  }
}

/** Low marsh islets on the lagoon (a rim of reed round a low mound of salt-grass): [x, z, radius]. */
export const MARSH = Object.freeze([[-8, 66, 7], [31, 72, 6], [-44, 70, 5.5], [13, 80, 8]].map((m) => Object.freeze(m)));

function drawMarsh(/** @type {Kit} */ kit, /** @type {number} */ detail) {
  for (const [n, [x, z, r]] of MARSH.entries()) {
    if (detail < 1 && n % 2) continue;
    const far = (z - 60) / 25;
    const grass = new THREE.Color(0x7a7a4e).lerp(HAZE, 0.2 + far * 0.3), reed = new THREE.Color(0x8f8c4c).lerp(HAZE, 0.2 + far * 0.3);
    kit.own('skyline', sunShade(new THREE.CylinderGeometry(r * 0.62, r, 0.55, 9, 1).scale(1.5, 1, 1).translate(x, 0.2, z), grass.getHex()));
    for (let i = 0; i < 10; i++) { // tufts of reed, two crossed blades each, leaning with the evening breeze
      const a = hash01(i, n, 321) * Math.PI * 2, d = Math.sqrt(hash01(i, n, 322)) * r * 1.25, hgt = 0.7 + hash01(i, n, 323) * 0.7, lean = (hash01(i, n, 324) - 0.3) * 0.5;
      const tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d * 0.7;
      for (const yaw of [0, Math.PI / 2]) {
        const blade = new THREE.ShapeGeometry(new THREE.Shape([[-0.22, 0], [0.22, 0], [0.05, hgt * 0.7], [lean, hgt]].map(([u, v]) => new THREE.Vector2(u, v)))).rotateY(yaw + hash01(i, n, 325));
        kit.own('skyline', paint(blade.translate(tx, 0.4, tz), reed.getHex(), i % 3 === 0 ? 1 : -1));
      }
    }
  }
}

/** A far island with a low brick wall and a row of dark cypresses behind it, past the lagoon's end: [x, z, how wide]. */
export const CYPRESS_ISLE = Object.freeze([-34, 88, 24]);

function drawCypressIsle(/** @type {Kit} */ kit) {
  const [x, z, wide] = CYPRESS_ISLE, mist = new THREE.Color(0xf2bd8c);
  const put = (/** @type {number[][]} */ pts, /** @type {number} */ hex, /** @type {number} */ dz = 0) =>
    kit.own('skyline', paint(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)))).rotateY(Math.PI).translate(x, 0, z + dz), hex));
  put([[-wide / 2, 0], [wide / 2, 0], [wide / 2 - 1, 1.1], [-wide / 2 + 1, 1.1]], new THREE.Color(0xb5694f).lerp(mist, 0.35).getHex()); // the wall
  for (let i = 0; i < 13; i++) {
    const u = ((i + 0.5) / 13 - 0.5) * (wide - 2) + (hash01(i, 5, 331) - 0.5) * 1.1, h = 5 + hash01(i, 5, 332) * 4, w = 0.7 + hash01(i, 5, 333) * 0.25;
    put([[u - w, 1], [u + w, 1], [u + w * 0.85, h * 0.45], [u + w * 0.35, h * 0.85], [u, h], [u - w * 0.35, h * 0.85], [u - w * 0.85, h * 0.45]], new THREE.Color(0x3f5546).lerp(mist, 0.3).getHex(), 0.1 + (i % 2) * 0.05);
  }
}

// ---- the soft layer: haze, clouds and their sheen ----------------------------------------------------------------------------------------------------
/** A soft ellipse as a fan: its middle at `centre` (rgba), its rim at alpha 0, `rx` and `ry` across, standing up. */
function soft(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number[]} */ at, /** @type {number} */ yaw, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {boolean} */ flat,
  /** @type {(v: number) => THREE.Color} */ tint, /** @type {number} */ alpha) {
  const SEG = 8, ring = Array.from({ length: SEG }, (_, i) => (i / SEG) * Math.PI * 2);
  const place = (/** @type {number} */ u, /** @type {number} */ v) => {
    const lx = u, [ly, lz] = flat ? [0, v] : [v, 0];
    pos.push(at[0] + lx * Math.cos(yaw) + lz * Math.sin(yaw), at[1] + ly, at[2] - lx * Math.sin(yaw) + lz * Math.cos(yaw));
  };
  for (let i = 0; i < SEG; i++) {
    const a = ring[i], b = ring[(i + 1) % SEG];
    place(0, 0); place(Math.cos(a) * rx, Math.sin(a) * ry); place(Math.cos(b) * rx, Math.sin(b) * ry);
    const c0 = tint(0), c1 = tint(Math.sin(a)), c2 = tint(Math.sin(b));
    col.push(c0.r, c0.g, c0.b, alpha, c1.r, c1.g, c1.b, 0, c2.r, c2.g, c2.b, 0);
  }
}

/** Where the long evening clouds hang: [yaw round the town, distance, height, half length, half thickness]. A hash of the cloud's own number. */
export const CLOUDS = Object.freeze(Array.from({ length: 18 }, (_, i) => {
  const yaw = (i / 18) * Math.PI * 2 + (hash01(i, 1, 341) - 0.5) * 0.2, out = 150 + hash01(i, 2, 342) * 40;
  return Object.freeze([yaw, out, 15 + hash01(i, 3, 343) * 14, 22 + hash01(i, 4, 344) * 26, 1.8 + hash01(i, 5, 345) * 2]);
}));

/** The soft mesh: the haze at the world's edge, the clouds. Returns its triangle count too, for the budget. */
export function buildFarHaze(detail = 1) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const warm = new THREE.Color(0xffc784), cool = new THREE.Color(0xb7a4cf), rose = new THREE.Color(0xf2a98a);
  // the haze: a ring round the whole view, thickest just over the horizon and thinning to nothing 7 m up
  const veil = (/** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ r) => {
    const at = (/** @type {number} */ a, /** @type {number} */ y, /** @type {number} */ al) => { pos.push(Math.sin(a) * r, y, Math.cos(a) * r); col.push(HAZE.r, HAZE.g, HAZE.b, al); };
    for (const [y0, y1, al0, al1] of [[-1, 1.5, 0, 0.42], [1.5, 7, 0.42, 0]]) {
      at(a0, y0, al0); at(a1, y0, al0); at(a1, y1, al1);
      at(a0, y0, al0); at(a1, y1, al1); at(a0, y1, al1);
    }
  };
  const segs = detail < 1 ? 12 : 24;
  for (let i = 0; i < segs; i++) veil((i / segs) * Math.PI * 2, ((i + 1) / segs) * Math.PI * 2, 86);
  for (const [i, [yaw, out, y, rx, ry]] of CLOUDS.entries()) {
    if (detail < 1 && i % 2) continue;
    const at = [Math.sin(yaw) * out, y, Math.cos(yaw) * out], face = yaw + Math.PI; // the face looks back at the town
    const tint = (/** @type {number} */ v) => (v > 0 ? cool.clone().lerp(rose, 0.25 * (1 - v)) : warm.clone().lerp(rose, 0.15 + 0.2 * v));
    soft(pos, col, at, face, rx, ry, false, tint, 0.92);
    soft(pos, col, [at[0] + Math.cos(face) * rx * 0.35, y + ry * 0.55, at[2] - Math.sin(face) * rx * 0.35], face, rx * 0.55, ry * 0.8, false, tint, 0.7 - 0.1 * hash01(i, 6, 346));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return { geo, triangles: pos.length / 9 };
}

/** Draws the solid far view into the kit (the unlit skyline bucket). Past the bounds, and clear of the sails and islands. */
export function drawFarSolids(/** @type {Kit} */ kit, detail = 1, /** @type {readonly (readonly number[])[]} */ avoid = [...SAILS, ...ROWERS, ...ISLANDS]) {
  if (detail <= 0) return;
  drawRidge(kit, detail, 205, 32, 0x9484bc, 0x4e5088, 0.14, 7);
  drawRidge(kit, detail, 165, 20, 0x8470a8, 0x434274, 0.08, 17);
  drawRidge(kit, detail, 132, 8, 0x7a6c86, 0x40495c, 0.06, 27);
  drawPoles(kit, avoid, detail);
  drawMarsh(kit, detail);
  drawCypressIsle(kit);
}

/** The drifting haze and clouds as one mesh (one draw call). Moves with the clock; holds still where `still`. */
export function drawFarHaze(/** @type {THREE.Scene} */ scene, /** @type {boolean} */ still, detail = 1) {
  if (detail <= 0) return;
  const { geo } = buildFarHaze(detail);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.name = 'venice:farhaze';
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  if (!still) {
    const t0 = performance.now();
    mesh.onBeforeRender = () => { mesh.position.x = Math.sin((performance.now() - t0) / 1000 / 90) * 6; mesh.updateMatrixWorld(); }; // a slow drift: one swing in about ten minutes
  }
  scene.add(mesh);
}

