// SUNSET SAVANNA beauty pass "nature corners": three small scenes close beside the arrival track, each one composed group (a big thing, a few middle things, a few tiny ones).
//   A. A fallen acacia: a weathered grey log (cracks, lichen and termite sheeting PAINTED into its skin, a splintered end, two snapped limb stubs, bracket fungi on the track side)
//      with dry grass at both ends and, on the ground beside it, a big empty snail shell and three coiled acacia pods.
//   B. An ostrich's nest scrape: a low raised rim of pushed-up sand round a shallow dish, seven cream eggs, dry grass behind it (the savanna's commonest nest: a communal scrape on open ground).
//   C. A granite boulder with a smaller one against it, lichen painted on its sun side, dry grass leaning from its foot and three pebbles.
// Everything is one hand-built merged mesh (savanna:corners, painted vertex colours, no texture) plus ONE instanced draw of the shared plant kit's grass clumps (natureplantflora.js): two draws, no light, no collider.
// Seeded (hash01), no random number, no clock. Tiers: HIGH everything; LOW the same three scenes in plainer shapes (fewer rings, no fungi, pods or shell; the plant kit halves its own clumps); LITE none.
// Lazy: loaded with the savanna's stage (savannastageb.js), never in start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeGrassClump } from './natureplantflora.js';
import * as P from './savannaplan.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => number} ColourFn A packed 0xRRGGBB colour for a point of a skin. */

/** Where the three scenes stand (centre x, z, and the turn of the log's length in radians). Beside the arrival track, two of them straight ahead of the cat as she arrives. */
export const CORNERS = Object.freeze({
  log: Object.freeze({ x: -44.8, z: 43.4, yaw: 0.15, length: 3.1 }),
  nest: Object.freeze({ x: -41.3, z: 42.3, r: 1.05 }),
  boulder: Object.freeze({ x: -34.0, z: 42.6, r: 0.62 }),
});
/** The grass clumps of the plant kit: [x, z, yaw] (scale 1 always). Drifts at the log's ends, behind the nest and at the boulder's foot. */
export const CLUMPS = Object.freeze(/** @type {readonly (readonly [number, number, number])[]} */ ([
  [-46.3, 44.5, 0.4], [-41.4, 40.8, 0.7], [-40.6, 41.0, 4.0], [-33.3, 43.5, 1.3], [-34.7, 43.6, 3.1],
]));
/** The solid-looking pieces the cat must not stand inside: the log (three circles along its length) and the two granite lumps. Only where they are drawn (never on LITE). */
export function cornerColliders(/** @type {string} */ rung) {
  if (rung === 'lite') return [];
  const L = CORNERS.log, B = CORNERS.boulder, r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
  const along = (/** @type {number} */ d) => ({ x: r2(L.x + Math.cos(L.yaw) * d), z: r2(L.z - Math.sin(L.yaw) * d), r: 0.55 });
  return [along(-1.2), along(-0.6), along(0), along(0.6), along(1.2), { x: B.x, z: B.z, r: 0.7 }, { x: r2(B.x + 0.75), z: r2(B.z + 0.25), r: 0.4 }];
}
const STRAW = 0xc9b25a; // the grass colour of the ground it stands on (straw on gold)

// ---- small tools ------------------------------------------------------------------------------------------------------------------------
const smooth = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth value noise in 0..1 at (x, y). */
function noise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ salt) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
  const a = hash01(ix, iy, salt), b = hash01(ix + 1, iy, salt), c = hash01(ix, iy + 1, salt), d = hash01(ix + 1, iy + 1, salt);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => {
  const A = new THREE.Color(a), B = new THREE.Color(b);
  return A.lerp(B, Math.max(0, Math.min(1, t))).getHex();
};

/** Indexed geometry from points and triangles, painted by `colour` per vertex, smooth-shaded, made non-indexed with a uv so every piece merges. */
function skin(/** @type {number[]} */ pos, /** @type {number[]} */ idx, /** @type {ColourFn} */ colour) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.setHex(colour(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i))); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const out = g.toNonIndexed();
  g.dispose();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

/**
 * A round, lumpy tube along +x from x0 to x1, `rings` rings of `sides` points; `radius(u)` the width along it, `lift(u)` the axis height; `lump` the share the skin is pushed in and out.
 * Both ends are closed with a fan whose centre can be pushed out (`capOut`, a splintered point) and coloured by `capColour`.
 * @param {{ x0: number, x1: number, rings: number, sides: number, radius: (u: number) => number, lift: (u: number) => number, lump: number, salt: number, colour: ColourFn, capColour?: (end: 0 | 1) => number, capOut?: [number, number] }} o
 */
function tube(o) {
  const pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  for (let i = 0; i <= o.rings; i++) {
    const u = i / o.rings, x = o.x0 + (o.x1 - o.x0) * u, r = o.radius(u), y0 = o.lift(u);
    for (let j = 0; j < o.sides; j++) {
      const a = (j / o.sides) * Math.PI * 2, k = 1 + o.lump * (noise(u * 7, j * 0.9 + 3, o.salt) - 0.5) * 2;
      pos.push(x, y0 + Math.sin(a) * r * k, Math.cos(a) * r * k);
    }
  }
  const S = o.sides;
  for (let i = 0; i < o.rings; i++) for (let j = 0; j < S; j++) {
    const a = i * S + j, b = i * S + ((j + 1) % S), c = a + S, d = b + S;
    idx.push(a, c, b, b, c, d);
  }
  for (const end of /** @type {(0 | 1)[]} */ ([0, 1])) { // each end: its own copy of the end ring (so the cap's flat face keeps its own colour), then a fan to a centre that can be pushed out
    const x = o.x0 + (o.x1 - o.x0) * end, src = end * o.rings * S, ring = pos.length / 3;
    for (let j = 0; j < S; j++) pos.push(pos[(src + j) * 3], pos[(src + j) * 3 + 1], pos[(src + j) * 3 + 2]);
    const ci = pos.length / 3;
    pos.push(x + (o.capOut?.[end] ?? 0), o.lift(end), 0);
    for (let j = 0; j < S; j++) { const p = ring + j, q = ring + ((j + 1) % S); if (end === 0) idx.push(ci, q, p); else idx.push(ci, p, q); }
  }
  const near = (/** @type {number} */ x) => (Math.abs(x - o.x0) < 0.03 ? 0 : Math.abs(x - o.x1) < 0.03 ? 1 : -1);
  return skin(pos, idx, (x, y, z, nx, ny, nz) => (o.capColour && Math.abs(nx) > 0.8 && near(x) >= 0 ? o.capColour(/** @type {0 | 1} */ (near(x))) : o.colour(x, y, z, nx, ny, nz)));
}

/** A revolved profile ([radius, height] pairs from the outside in), `segs` round, painted by `colour`. */
function revolve(/** @type {[number, number][]} */ prof, /** @type {number} */ segs, /** @type {ColourFn} */ colour, /** @type {number} */ salt = 0, wobble = 0) {
  const pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  prof.forEach(([r, h], i) => {
    for (let j = 0; j < segs; j++) { const a = (j / segs) * Math.PI * 2, k = r > 0 ? 1 + wobble * (noise(j * 0.8, i * 1.7, salt) - 0.5) : 1; pos.push(Math.cos(a) * r * k, h, Math.sin(a) * r * k); }
  });
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * segs + j, b = i * segs + ((j + 1) % segs), c = a + segs, d = b + segs;
    idx.push(a, b, c, b, d, c);
  }
  return skin(pos, idx, colour);
}

/** Moves, turns (yaw, then roll/pitch before it) and lifts a geometry in place. */
function put(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, o = /** @type {{ sx?: number, sy?: number, sz?: number, roll?: number, pitch?: number, yaw?: number }} */ ({})) {
  g.scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  if (o.roll) g.rotateZ(o.roll);
  if (o.pitch) g.rotateX(o.pitch);
  if (o.yaw) g.rotateY(o.yaw);
  g.translate(x, y, z);
  return g;
}

// ---- A. the fallen acacia ---------------------------------------------------------------------------------------------------------------
function fallenAcacia(/** @type {THREE.BufferGeometry[]} */ out, /** @type {boolean} */ hi) {
  const C = CORNERS.log, L = C.length, s = hi ? { rings: 14, sides: 10 } : { rings: 8, sides: 7 };
  const radius = (/** @type {number} */ u) => 0.25 + 0.17 * Math.pow(1 - u, 3) + (u > 0.9 ? -0.04 * (u - 0.9) * 10 : 0); // a flared foot, a slim, snapped far end
  const lift = (/** @type {number} */ u) => radius(u) - 0.03 + 0.02 * Math.sin(u * 3); // lies ON the ground: the belly sinks 3 cm, the axis follows the width
  /** @type {ColourFn} */
  const bark = (x, y, z, nx, ny) => {
    const u = (x + L / 2) / L, a = Math.atan2(y - lift(Math.max(0, Math.min(1, u))), z);
    let c = mix(0xa39683, 0x8a7c68, noise(u * 9, a * 2, 5)); // weathered silver-grey wood, two tones
    const crack = noise(u * 22, a * 4.5, 7);
    if (crack > 0.66) c = mix(c, 0x4a3b2c, (crack - 0.66) * 3); // long dark cracks
    const lichen = noise(u * 6.5, a * 2.2, 11) * (0.45 + 0.55 * Math.max(0, ny));
    if (lichen > 0.55) c = mix(c, noise(u * 20, a * 6, 13) > 0.5 ? 0xb5b886 : 0xd6a552, Math.min(0.5, (lichen - 0.55) * 3)); // sage and ochre crust lichen, on the sky side
    const belly = Math.max(0, -ny) * (u < 0.55 ? 1 : 0.4);
    if (belly > 0.2) c = mix(c, 0x9a7650, Math.min(0.9, belly * 1.4)); // termite sheeting: a dried-mud skin under the foot
    return c;
  };
  const geo = tube({ x0: -L / 2, x1: L / 2, ...s, radius, lift, lump: 0.09, salt: 3, colour: bark, capColour: (e) => (e ? 0xd8c392 : 0x3a2d22), capOut: [0, 0.07] });
  out.push(put(geo, C.x, 0, C.z, { yaw: C.yaw }));
  // the track side is +z (the log lies north of the track): bracket fungi, and two snapped limb stubs on the sky side
  const at = (/** @type {number} */ u) => ({ x: -L / 2 + L * u, r: radius(u), y: lift(u) });
  if (hi) {
    const bracket = (/** @type {number} */ u, /** @type {number} */ ang, /** @type {number} */ r, /** @type {number} */ rise) => { // a flat shelf, half sunk in the log's side, banded cream to brown
      const p = at(u);
      const g = revolve([[r, 0.0], [r * 0.96, 0.022], [r * 0.62, 0.045], [0.0, 0.05]], 6, (x, y, z) => mix(0xe0d2a8, 0x7a5a38, Math.min(1, (Math.hypot(x, z) / r) * 0.9 + (y < 0.01 ? 0.2 : 0))), 17 + Math.round(u * 20), 0.12);
      put(g, p.x, p.y + Math.sin(ang) * p.r * 0.97 + rise, Math.cos(ang) * p.r * 0.97 + r * 0.25);
      out.push(put(g, C.x, 0, C.z, { yaw: C.yaw }));
    };
    bracket(0.3, 0.15, 0.11, 0); bracket(0.31, 0.5, 0.08, 0.03); bracket(0.63, 0.1, 0.09, 0);
    for (const [u, k] of /** @type {[number, number][]} */ ([[0.45, 1], [0.78, -1]])) { // a snapped limb stub leaning up out of the sky side
      const p = at(u), stub = tube({ x0: 0, x1: 0.26, rings: 2, sides: 6, radius: (t) => 0.06 - 0.02 * t, lift: () => 0, lump: 0.1, salt: 21 + k, colour: (x) => mix(0x8a7c68, 0x6a5a48, x * 3), capColour: () => 0xd8c392, capOut: [0, 0.03] });
      stub.rotateZ(Math.PI / 2 - 0.35);
      stub.rotateY(k * 0.9);
      put(stub, p.x, p.y + p.r * 0.7, k * 0.05);
      out.push(put(stub, C.x, 0, C.z, { yaw: C.yaw }));
    }
  }
}

/** A big empty snail shell (a spiral cone of painted bands) and three coiled acacia pods, lying beside the log. */
function tinyFinds(/** @type {THREE.BufferGeometry[]} */ out) {
  const sh = new THREE.SphereGeometry(0.042, 8, 5);
  const shell = skin(Array.from(sh.attributes.position.array), Array.from(sh.index ? sh.index.array : []), (x, y, z) => mix(0xeadcc0, 0x8a6a48, Math.sin((Math.atan2(z, x) * 2 + y * 90)) > 0.2 ? 0.8 : 0.05));
  out.push(put(shell, -43.3, 0.04, 44.55, { sy: 0.85, sx: 1.2, yaw: 0.7 }));
  for (let i = 0; i < 2; i++) { // a pod: a short bent tube of five sides
    const x = -44.6 + i * 0.42 + hash01(i, 3, 5) * 0.2, z = 45.0 + hash01(i, 5, 6) * 0.25, a = hash01(i, 8, 9) * 6.28;
    const pod = tube({ x0: -0.05, x1: 0.05, rings: 4, sides: 5, radius: (u) => 0.011 + 0.006 * Math.sin(u * 3.14), lift: (u) => 0.012 + 0.03 * Math.sin(u * 3.14) * (1 - u * 0.4), lump: 0.1, salt: 31 + i, colour: (px) => mix(0x6b4a2e, 0x8a6840, px * 8 + 0.5) });
    pod.scale(1.6, 1.6, 1.6);
    out.push(put(pod, x, 0, z, { yaw: a }));
  }
}

// ---- B. the ostrich's nest ------------------------------------------------------------------------------------------------------------------
function ostrichNest(/** @type {THREE.BufferGeometry[]} */ out, /** @type {boolean} */ hi) {
  const N = CORNERS.nest, R = N.r;
  /** @type {ColourFn} */
  const sand = (x, y, z) => {
    const d = Math.hypot(x, z) / R;
    let c = d > 0.62 ? mix(0xd9c28c, 0xe6d3a2, (y / 0.075)) : mix(0xb9985f, 0xa08455, 1 - d / 0.62); // a pale pushed-up rim, a darker trodden dish
    c = mix(c, 0x6f5a3c, Math.max(0, noise(x * 9, z * 9, 3) - 0.68) * 3); // a few dark droppings and trodden flecks
    return c;
  };
  const dish = revolve([[R, 0.0], [R * 0.84, 0.07], [R * 0.68, 0.125], [R * 0.54, 0.07], [R * 0.34, 0.022], [0.0, 0.016]], hi ? 14 : 10, sand, 41, 0.12);
  out.push(put(dish, N.x, 0, N.z));
  const eggs = /** @type {[number, number, number][]} */ ([[0, 0, 0], [0.27, 0.06, 0.4], [0.22, 2.0, 0.1], [0.28, 3.5, 0.7], [0.15, 4.6, 0.2], [0.3, 5.5, 0.55]]);
  const n = hi ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const [d, a, tilt] = eggs[i % 6], sphere = new THREE.SphereGeometry(0.085, hi ? 8 : 6, hi ? 5 : 4);
    const egg = skin(Array.from(sphere.attributes.position.array), Array.from(sphere.index ? sphere.index.array : []), (x, y, z) => mix(0xf0e6cc, 0xd8c8a0, noise(x * 40 + i, z * 40, 5) * 0.8 + (0.5 - y / 0.19) * 0.25)); // cream, a little pitted, warmer underneath
    sphere.dispose();
    out.push(put(egg, N.x + Math.cos(a) * d, 0.105, N.z + Math.sin(a) * d, { sx: 1.0, sy: 1.15, sz: 1.3, roll: tilt * 0.3, yaw: a + i }));
  }
}

// ---- C. the granite boulder -------------------------------------------------------------------------------------------------------------
function graniteBoulder(/** @type {THREE.BufferGeometry[]} */ out, /** @type {boolean} */ hi) {
  const B = CORNERS.boulder;
  const lump = (/** @type {number} */ r, /** @type {number} */ salt, /** @type {number} */ squash, /** @type {ColourFn} */ colour, detail = 2) => {
    const raw = new THREE.IcosahedronGeometry(r, hi ? detail : 1);
    raw.deleteAttribute('normal'); raw.deleteAttribute('uv');
    const g = mergeVertices(raw), p = g.attributes.position, seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      let k = seen.get(key);
      if (k === undefined) seen.set(key, (k = 0.9 + 0.2 * noise(p.getX(i) * 3 / r + salt, p.getZ(i) * 3 / r + p.getY(i) * 2, salt)));
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * squash, p.getZ(i) * k);
    }
    const pos = Array.from(p.array), idx = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i);
    raw.dispose();
    g.dispose();
    return skin(pos, idx, colour);
  };
  /** @type {(cx: number, cz: number, h: number) => ColourFn} */
  const granite = (cx, cz, h) => (x, y, z, nx, ny, nz) => {
    let c = mix(0xc2b296, 0xa39278, noise(x * 5 + 3, z * 5, 3)); // warm grey granite, two tones
    c = mix(c, 0x6a5c4a, Math.max(0, noise(x * 4, y * 6, 8) - 0.55) * 2.4 * (1 - Math.max(0, ny))); // dark rain streaks down the sides
    const sun = Math.max(0, ny) * 0.6 + Math.max(0, nx * 0.7 - nz * 0.5) * 0.5; // the lichen on the side the low sun warms
    const l = noise(x * 9, z * 9 + y * 5, 12) * sun;
    if (l > 0.18) c = mix(c, noise(x * 17, z * 17, 14) > 0.45 ? 0xdc9f38 : 0xb4b886, Math.min(0.85, (l - 0.18) * 5)); // ochre and sage rings of lichen
    c = mix(c, 0x6e5a3e, Math.max(0, 0.12 - (y - 0)) * 4); // the foot is dusty
    void cx; void cz; void h;
    return c;
  };
  out.push(put(lump(B.r, 61, 0.78, granite(B.x, B.z, 0.5), 2), B.x, 0.3, B.z));
  out.push(put(lump(B.r * 0.55, 67, 0.7, granite(B.x + 0.7, B.z - 0.3, 0.3), 1), B.x + 0.75, 0.15, B.z + 0.25));
  const pebbles = /** @type {[number, number, number][]} */ ([[0.3, 0.95, 0.09], [-0.55, 0.85, 0.07]]);
  for (const [dx, dz, r] of pebbles) out.push(put(lump(r, 71 + dx * 10, 0.6, granite(0, 0, 0), 1), B.x + dx, r * 0.35, B.z + dz));
}

/**
 * Draws the corners into `scene`. Returns { update(t, cat), dispose(), triangles } (the grass is the plant kit's own and sways with it). LITE draws none.
 * @param {THREE.Scene} scene @param {'high' | 'low' | 'lite'} rung @param {boolean} reducedMotion
 */
export function drawCorners(scene, rung, reducedMotion) {
  if (rung === 'lite') return { update() {}, dispose() {}, triangles: 0, objects: /** @type {THREE.Object3D[]} */ ([]) };
  const hi = rung === 'high', parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  fallenAcacia(parts, hi);
  if (hi) tinyFinds(parts);
  ostrichNest(parts, hi);
  graniteBoulder(parts, hi);
  const geo = mergeGeometries(parts), mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, side: THREE.DoubleSide }));
  for (const p of parts) p.dispose();
  mesh.name = 'savanna:corners';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  scene.add(mesh);
  const grass = makeGrassClump({ placements: CLUMPS.map(([x, z, yaw]) => ({ x, z, yaw })), blade: STRAW, dry: 0.8, seed: 5, tier: rung, reducedMotion });
  grass.object.name = 'savanna:corner-grass';
  grass.object.userData.noMerge = true;
  scene.add(grass.object);
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { grass.update(t, cat); },
    dispose() { scene.remove(mesh, grass.object); geo.dispose(); mesh.material.dispose(); grass.dispose(); },
    triangles: geo.attributes.position.count / 3 + (grass.stats.count * grass.stats.trianglesEach),
    objects: [mesh, grass.object],
  };
}

/** Where a clump or scene stands clear of the plan's trail, water and colliders (for tests). */
export function cornerSpots() {
  return [CORNERS.log, CORNERS.nest, CORNERS.boulder, ...CLUMPS.map(([x, z]) => ({ x, z }))].map((c) => ({ x: c.x, z: c.z, trail: P.trailDistance(c.x, c.z) }));
}
