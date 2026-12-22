// =============================================================================
// THE REEF: NATURE CORNERS, THE SHAPES (beauty pass 8). Small composed scenes of what really lives together on a sunlit coral-sand reef flat: a brain coral
// crowned with Christmas-tree worms, a giant clam among rubble, a drift log crusted with oysters beside a sea fan, tube sponges leaning over a rock, a conch
// among shells in a scoop of sand. Every piece is a closed, vertex-coloured body (the colour is painted INTO the surface: grooves, ribs, crust, algae), made
// of a smooth sphere or tube that is displaced and painted per vertex; nothing is a loose part. Pure functions of the plan (no clock, no Math.random, no
// canvas); reefcorners.js places them and merges them into one mesh. `lod` 1 is the full piece, about 0.68 the lower rungs' (about half the triangles).
// =============================================================================

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from './reefparts.js';
import { hash01 } from './reefhash.js';

const TAU = Math.PI * 2;
const sm = (/** @type {number} */ t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** @param {number} hex @returns {number[]} */ const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

/** Smooth value noise, 0..1 (a hash on the lattice, eased between: the same on every device). */
export function noise3(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, salt = 1) {
  const ix = Math.floor(x); const iy = Math.floor(y); const iz = Math.floor(z);
  const u = sm(x - ix); const v = sm(y - iy); const w = sm(z - iz);
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(a * 31 + b * 131 + c * 1031, salt);
  const l = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  return l(l(l(h(ix, iy, iz), h(ix + 1, iy, iz), u), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), u), v), l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), u), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), u), v), w);
}

/**
 * Smooth body from a swept shape: `geo` (a Sphere or Cylinder) is welded (one vertex where the seam was), each vertex goes through `f(x, y, z)` -> { p, c } (its place
 * and its painted colour), the normals are smooth, and the result is non-indexed with position, normal, uv and colour (so any two merge).
 * @param {THREE.BufferGeometry} geo @param {(x: number, y: number, z: number) => { p: number[], c: number[] }} f
 */
export function body(geo, f) {
  geo.deleteAttribute('normal'); geo.deleteAttribute('uv');
  const g = mergeVertices(geo, 1e-4);
  const P = g.attributes.position;
  const C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const r = f(P.getX(i), P.getY(i), P.getZ(i)); P.setXYZ(i, r.p[0], r.p[1], r.p[2]); C.set(r.c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.computeVertexNormals();
  const n = g.toNonIndexed();
  n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  g.dispose();
  return n;
}
const seg = (/** @type {number} */ n, /** @type {number} */ lod, min = 5) => Math.max(min, Math.round(n * lod * 0.72));

// ---- 1. the brain coral: a green dome with a maze of grooves cut into it ------------------------------------------------------------------------------------
/** The dome's height over its centre at a spot (x, z in the dome's own frame), so the worms and the rubble sit on it. */
export function brainTop(/** @type {number} */ x, /** @type {number} */ z) {
  const u = (x / 0.56) ** 2 + (z / 0.46) ** 2;
  return u >= 1 ? 0 : 0.36 * Math.sqrt(1 - u) - 0.06;
}
export function brainCoral(lod = 1) {
  const dome = new THREE.SphereGeometry(1, seg(32, lod, 10), seg(12, lod, 5), 0, TAU, 0, Math.PI / 2);
  const ridgeC = rgb(0x5cc29a); const crestC = rgb(0xa6e0a8); const grooveC = rgb(0x1d5a58); const footC = rgb(0x6a5a50);
  return body(dome, (x, y, z) => {
    const a = Math.sin(11 * x + 2.6 * Math.sin(6.5 * z + 4 * y)) * Math.sin(11 * z + 2.6 * Math.sin(6 * x - 3 * y) + 1);
    const ridge = sm(0.5 + 1.8 * a); // 1 on the folded ridges, 0 in the grooves between
    const lump = 1 + 0.16 * (noise3(x * 1.8, y * 1.8, z * 1.8, 11) - 0.5);
    const flare = 1 + 0.14 * sm(1 - y * 5);
    const k = lump * flare * (1 - 0.05 * (1 - ridge));
    const top = sm(y * 1.6);
    let c = mix(grooveC, mix(ridgeC, crestC, 0.5 * top + 0.5 * noise3(x * 3, y * 3, z * 3, 12)), ridge);
    c = mix(footC, c, sm(y * 6 + 0.1)); // a dull, silted foot
    return { p: [x * 0.56 * k, y * 0.36 * k - 0.06, z * 0.46 * k], c };
  });
}
/** One Christmas-tree worm: two spiral whorls of cones on a short stalk, in its own pair of colours (a single closed shape rooted in the coral). */
export function treeWorm(/** @type {number} */ hex, /** @type {number} */ hex2, /** @type {number} */ s) {
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  const tier = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ y, /** @type {number} */ col) => parts.push(paint(new THREE.ConeGeometry(r * s, h * s, 6, 1, true).translate(0, y * s + (h * s) / 2, 0), col));
  tier(0.05, 0.055, -0.01, hex); tier(0.04, 0.05, 0.04, hex2); tier(0.03, 0.045, 0.085, hex); tier(0.018, 0.04, 0.125, hex2);
  return parts;
}

// ---- 2. the giant clam: ribbed shell, open a hand's width, a mantle of blue and violet in its lips ------------------------------------------------------
export function clamValve(/** @type {number} */ lod, /** @type {boolean} */ upper) {
  const geo = new THREE.SphereGeometry(1, seg(24, lod, 10), seg(7, lod, 4), 0, TAU, 0, Math.PI / 2);
  const shell = rgb(0xe6dcc6); const rib = rgb(0xb7a98e); const algae = rgb(0x7fa070);
  return body(geo, (x, y, z) => {
    const phi = Math.atan2(z, x);
    const flute = Math.cos(phi * 6);
    const edge = 1 - y; // 0 at the crown, 1 at the lip
    const k = 1 + 0.09 * flute * sm(edge * 1.3) * (0.4 + edge); // the ribs rise toward the lip, which scallops
    const lipwave = 0.045 * Math.sin(phi * 6) * sm((edge - 0.8) * 5);
    let c = mix(shell, rib, 0.5 + 0.5 * flute);
    c = mix(c, algae, 0.5 * sm(1 - edge * 2.2) * noise3(x * 3, y * 3, z * 3, 21)); // a dusting of algae on the crown
    const yy = y * 0.2 * k + lipwave; // the upper valve is a dome, the lower a bowl (the same shape upside down)
    return { p: [x * 0.46 * k, upper ? yy : -yy, z * 0.34 * k], c };
  });
}
export function clamMantle(/** @type {number} */ lod) {
  const geo = new THREE.SphereGeometry(1, seg(24, lod, 10), seg(5, lod, 3), 0, TAU, 0, Math.PI / 2);
  const blue = rgb(0x2866d8); const violet = rgb(0x7a3ec0); const green = rgb(0x28c0a0); const gold = rgb(0xf0c850);
  return body(geo, (x, y, z) => {
    const phi = Math.atan2(z, x);
    const frill = 0.07 * Math.sin(phi * 13) * sm((1 - y) * 4);
    const k = 1 + frill;
    const m = noise3(x * 4, y * 4, z * 4, 22);
    let c = mix(blue, violet, sm(0.5 + 0.9 * Math.sin(phi * 3 + m * 3)));
    c = mix(c, green, 0.55 * sm((m - 0.55) * 6)); // the green speckle of the living lip
    c = mix(c, gold, 0.5 * sm((1 - y - 0.88) * 14)); // a thread of gold along the very edge
    return { p: [x * 0.43 * k, y * 0.13 * k, z * 0.31 * k], c };
  });
}
