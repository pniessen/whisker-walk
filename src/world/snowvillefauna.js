// SNOWVILLE'S ANIMALS AS SMALL 3D SHAPES. The beauty passes painted each animal as a flat 64 px picture on a Points sprite (or as a few soft dots), which close up reads as a pixelated cut-out.
// These are the low-poly shapes that stand in for them when she is near (snowvillefaunalive.js says where and when). Every shape faces +z, its feet at y 0, in metres (her cat is about 0.95 tall).
// Vertex colours, one flat-normal-free smooth mesh each; coarse spheres and cones so the whole village's fauna stays a few hundred triangles. Pure builders: no state, no random number. Stage c.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from './snowvilleparts.js';
import { FOXC, WHITE, DARK, SNOW, PINK, RED, CARROT, COAL, AMBER, E, dot, C, box, ring, FWD, both, foxHead, foxCurlGeometry, snowHareGeometry } from './snowvillefaunaparts.js';

export { foxCurlGeometry, snowHareGeometry };

// ---- foxes -----------------------------------------------------------------------------------------------------------------------------------------------
/** sitting up: the white bib, dark paws, the bushy tail swept round one side with its white tip (about 1 m) */
export function foxSitGeometry() {
  return mergeGeometries([
    E(0, 0.25, -0.1, 0.2, 0.25, 0.24, FOXC), E(0, 0.43, 0.07, 0.155, 0.27, 0.14, FOXC, 6, 3, 0.18), E(0, 0.42, 0.17, 0.11, 0.22, 0.075, WHITE, 6, 3, 0.18),
    ...both((s) => [E(s * 0.085, 0.17, 0.19, 0.045, 0.18, 0.05, FOXC, 5, 3), E(s * 0.085, 0.04, 0.22, 0.06, 0.045, 0.085, DARK, 5, 3), E(s * 0.2, 0.05, 0.02, 0.07, 0.05, 0.14, DARK, 5, 3)]),
    ...foxHead(0, 0.74, 0.15),
    E(0.14, 0.11, -0.3, 0.1, 0.09, 0.19, FOXC, 6, 3), E(0.33, 0.12, -0.14, 0.12, 0.12, 0.2, FOXC), E(0.38, 0.12, 0.08, 0.11, 0.11, 0.16, FOXC), E(0.35, 0.11, 0.26, 0.08, 0.075, 0.11, WHITE),
  ]);
}
/** standing or trotting (stride -1, 0, 1 swings the black-stockinged legs), the white-tipped brush held out behind (about 0.85 m) */
export function foxStandGeometry(stride = 0) {
  const leg = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) => [box(x, 0.28, z + 0.06 * k, 0.07, 0.2, 0.08, FOXC, -0.45 * k), box(x, 0.1, z + 0.13 * k, 0.055, 0.2, 0.06, DARK, -0.45 * k)];
  return mergeGeometries([
    E(0, 0.45, -0.04, 0.16, 0.17, 0.33, FOXC), E(0, 0.41, 0.19, 0.12, 0.15, 0.14, WHITE), E(0, 0.55, 0.23, 0.11, 0.14, 0.11, FOXC, 6, 3, 0.5),
    ...foxHead(0, 0.66, 0.34),
    ...leg(-0.1, 0.18, stride), ...leg(0.1, 0.18, -stride), ...leg(-0.1, -0.24, -stride), ...leg(0.1, -0.24, stride),
    E(0, 0.48, -0.43, 0.1, 0.1, 0.18, FOXC, 6, 3, 0.2), E(0, 0.54, -0.64, 0.13, 0.13, 0.2, FOXC, 6, 3, 0.35), E(0, 0.62, -0.84, 0.08, 0.085, 0.12, WHITE, 6, 3, 0.5),
  ]);
}
/** the mousing fox's dive: nose down into the drift, tail in the air */
export function foxDiveGeometry() { return foxStandGeometry(0).translate(0, -0.45, 0).rotateX(1.05).translate(0, 0.48, 0); }

// ---- snow sculptures -------------------------------------------------------------------------------------------------------------------------------------
/** the snow bunny the children made: two rounded snow heaps, long pink-lined ears, coal eyes, a carrot, a red scarf */
export function snowBunnyGeometry() {
  return mergeGeometries([
    E(0, 0.37, 0, 0.42, 0.39, 0.4, SNOW, 7, 3), E(0, 0.92, 0.07, 0.27, 0.25, 0.25, SNOW, 7, 3), E(0, 0.3, -0.42, 0.13, 0.13, 0.13, SNOW, 5, 3),
    ...both((s) => [E(s * 0.15, 0.12, 0.36, 0.12, 0.09, 0.15, SNOW, 5, 3), E(s * 0.13, 1.33, 0.02, 0.085, 0.29, 0.07, SNOW, 6, 3, -0.1), E(s * 0.13, 1.33, 0.08, 0.045, 0.22, 0.025, PINK, 5, 3, -0.1), dot(s * 0.095, 0.99, 0.29, 0.035, COAL)]),
    C(0, 0.91, 0.39, 0.045, 0.2, CARROT, FWD, 0, 5), ring(0, 0.7, 0.04, 0.21, 0.055, RED, 0.12), box(0.14, 0.55, 0.27, 0.1, 0.28, 0.05, RED, -0.3, 0.2),
  ]);
}
/** the little snow cat, as far as she has built it: 0 the shape, 1 its face, 2 whiskers and a scarf, 3 a bell, 4 a snow mouse beside it */
export function snowCatGeometry(stage = 0) {
  const parts = [
    E(0, 0.42, -0.14, 0.36, 0.4, 0.46, SNOW, 7, 4), E(0, 0.98, 0.18, 0.3, 0.27, 0.27, SNOW, 7, 4), E(0.34, 0.14, -0.4, 0.12, 0.12, 0.22, SNOW), E(0.42, 0.16, -0.12, 0.11, 0.11, 0.18, SNOW), E(0.4, 0.2, 0.08, 0.09, 0.09, 0.1, SNOW, 5, 3),
    ...both((s) => [C(s * 0.18, 1.3, 0.16, 0.12, 0.26, SNOW, 0, -s * 0.2), C(s * 0.18, 1.28, 0.22, 0.065, 0.16, PINK, 0, -s * 0.2), E(s * 0.14, 0.1, 0.27, 0.11, 0.1, 0.15, SNOW, 5, 3)]),
  ];
  if (stage >= 1) parts.push(dot(-0.11, 1.04, 0.43, 0.045, COAL), dot(0.11, 1.04, 0.43, 0.045, COAL), dot(0, 0.95, 0.46, 0.035, PINK));
  if (stage >= 2) parts.push(...both((s) => [box(s * 0.22, 0.95, 0.43, 0.24, 0.012, 0.012, COAL, 0, s * 0.12), box(s * 0.22, 0.9, 0.43, 0.24, 0.012, 0.012, COAL, 0, -s * 0.1)]), ring(0, 0.74, 0.12, 0.24, 0.055, RED, 0.2));
  if (stage >= 3) parts.push(dot(0, 0.66, 0.38, 0.065, AMBER));
  if (stage >= 4) parts.push(E(-0.55, 0.1, 0.35, 0.1, 0.09, 0.15, SNOW, 5, 3), dot(-0.6, 0.2, 0.43, 0.04, SNOW), dot(-0.5, 0.2, 0.43, 0.04, SNOW), dot(-0.55, 0.11, 0.51, 0.025, COAL));
  return mergeGeometries(parts);
}

// ---- hares, owls, ducks, the reindeer ---------------------------------------------------------------------------------------------------------------------
export function owlGeometry() {
  const BROWN = 0x8a6844; const PALE = 0xe6d6b4;
  return mergeGeometries([
    E(0, 0.3, 0, 0.21, 0.28, 0.18, BROWN, 7, 4), E(0, 0.27, 0.09, 0.15, 0.22, 0.11, PALE), E(0, 0.64, 0.01, 0.2, 0.18, 0.17, BROWN, 7, 4), C(0, 0.61, 0.2, 0.035, 0.09, AMBER, Math.PI * 0.8),
    ...both((s) => [E(s * 0.075, 0.65, 0.14, 0.085, 0.085, 0.045, PALE), dot(s * 0.075, 0.65, 0.18, 0.047, AMBER), dot(s * 0.075, 0.65, 0.222, 0.024, COAL), C(s * 0.13, 0.83, 0, 0.05, 0.13, BROWN, 0, -s * 0.45),
      E(s * 0.19, 0.3, -0.02, 0.05, 0.2, 0.12, 0x6d5136, 5, 3), E(s * 0.08, 0.025, 0.07, 0.04, 0.03, 0.07, CARROT, 4, 2)]),
  ]);
}
/** the mother (a mallard's green head) or one of her yellow ducklings */
export function duckGeometry(baby = false) {
  const body = baby ? 0xf4cf48 : 0x9a7a52; const head = baby ? 0xf8da62 : 0x2f7a52;
  return mergeGeometries([
    E(0, 0.14, -0.02, 0.16, 0.13, 0.24, body), C(0, 0.2, -0.27, 0.07, 0.14, body, -FWD * 0.7), E(0, 0.34, 0.17, 0.095, 0.095, 0.1, head), E(0, 0.24, 0.14, 0.07, 0.09, 0.07, head, 5, 3),
    box(0, 0.32, 0.29, 0.075, 0.035, 0.1, CARROT), ...both((s) => [dot(s * 0.07, 0.37, 0.23, 0.018, COAL), E(s * 0.14, 0.16, -0.05, 0.04, 0.08, 0.15, baby ? 0xe6bd34 : 0x71553a, 5, 3)]),
  ]);
}
export function reindeerGeometry(stride = 0) {
  const HIDE = 0xa8774a; const LEG = 0x6e4a2e; const ANT = 0x5c4028;
  const leg = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) => [box(x, 0.45, z + 0.09 * k, 0.1, 0.65, 0.1, LEG, -0.22 * k), box(x, 0.07, z + 0.17 * k, 0.11, 0.12, 0.13, DARK)];
  return mergeGeometries([
    E(0, 0.92, -0.05, 0.28, 0.3, 0.56, HIDE, 7, 4), E(0, 1.0, 0.3, 0.2, 0.24, 0.24, WHITE), E(0, 1.28, 0.48, 0.13, 0.34, 0.14, HIDE, 6, 3, 0.5), E(0, 1.58, 0.68, 0.14, 0.13, 0.21, HIDE), dot(0, 1.55, 0.88, 0.055, DARK),
    E(0, 1.05, -0.58, 0.09, 0.1, 0.07, WHITE, 5, 3), ...leg(-0.15, 0.32, stride), ...leg(0.15, 0.32, -stride), ...leg(-0.15, -0.4, -stride), ...leg(0.15, -0.4, stride),
    ...both((s) => [dot(s * 0.11, 1.63, 0.76, 0.028, COAL), C(s * 0.16, 1.68, 0.56, 0.05, 0.17, HIDE, 0, -s * 0.9), box(s * 0.14, 1.9, 0.57, 0.04, 0.42, 0.04, ANT, -0.2, -s * 0.4), box(s * 0.29, 1.99, 0.53, 0.035, 0.22, 0.035, ANT, 0, -s * 1.2), box(s * 0.19, 1.93, 0.68, 0.03, 0.2, 0.03, ANT, 0.8)]),
  ]);
}

// ---- small animals -------------------------------------------------------------------------------------------------------------------------------------
export function squirrelGeometry() {
  const FUR = 0xc2692c;
  return mergeGeometries([
    E(0, 0.2, 0, 0.12, 0.17, 0.13, FUR), E(0, 0.19, 0.08, 0.08, 0.12, 0.07, WHITE, 5, 3), E(0, 0.43, 0.05, 0.105, 0.095, 0.105, FUR), E(0, 0.4, 0.14, 0.05, 0.04, 0.05, WHITE, 4, 2), dot(0, 0.42, 0.19, 0.018, DARK), dot(0, 0.27, 0.17, 0.045, 0x7a4a24),
    E(0, 0.15, -0.18, 0.075, 0.13, 0.08, FUR, 5, 3), E(0, 0.36, -0.25, 0.1, 0.16, 0.095, FUR), E(0, 0.57, -0.19, 0.085, 0.11, 0.09, FUR), E(0, 0.65, -0.1, 0.05, 0.05, 0.07, 0xe29a58, 5, 3),
    ...both((s) => [C(s * 0.065, 0.55, 0.03, 0.035, 0.11, FUR, 0, -s * 0.2), dot(s * 0.065, 0.46, 0.125, 0.022, DARK), E(s * 0.09, 0.04, 0.04, 0.045, 0.035, 0.1, FUR, 4, 2), E(s * 0.055, 0.26, 0.14, 0.025, 0.025, 0.055, FUR, 4, 2)]),
  ]);
}
export function mouseGeometry() {
  const FUR = 0x9a949e;
  return mergeGeometries([
    E(0, 0.13, -0.05, 0.14, 0.13, 0.17, FUR), E(0, 0.26, 0.07, 0.11, 0.1, 0.11, FUR), C(0, 0.24, 0.2, 0.065, 0.11, FUR, FWD), dot(0, 0.24, 0.26, 0.025, PINK), C(0, 0.12, -0.3, 0.02, 0.3, PINK, -FWD),
    ...both((s) => [E(s * 0.1, 0.38, 0.04, 0.075, 0.075, 0.02, FUR), E(s * 0.1, 0.38, 0.062, 0.048, 0.048, 0.008, PINK, 5, 3), dot(s * 0.055, 0.29, 0.165, 0.022, COAL), box(s * 0.1, 0.22, 0.2, 0.13, 0.006, 0.006, DARK, 0, s * 0.18)]),
  ]);
}
/** a round little bird, head up or down: body, breast, head, beak, tail, thin legs; a crest, a mask or a cap as asked */
function birdParts(/** @type {{ body: number, breast: number, head?: number, wing?: number, beak?: number, crest?: number, mask?: number, down?: boolean, wings?: boolean }} */ o) {
  const hy = o.down ? 0.2 : 0.34; const hz = o.down ? 0.19 : 0.12; const head = o.head ?? o.body; const wing = o.wing ?? o.body; const beak = o.beak ?? 0x3a3a44;
  const parts = [
    E(0, 0.19, 0, 0.105, 0.11, 0.15, o.body, 6, 3, -0.3), E(0, 0.165, 0.06, 0.082, 0.085, 0.09, o.breast), E(0, hy, hz, 0.088, 0.085, 0.088, head), C(0, hy - 0.01, hz + 0.11, 0.03, 0.09, beak, FWD),
    box(0, 0.2, -0.2, 0.07, 0.022, 0.2, wing, 0.35), ...both((s) => [dot(s * 0.062, hy + 0.02, hz + 0.058, 0.017, COAL), box(s * 0.045, 0.05, 0.01, 0.014, 0.11, 0.014, 0x4a3426),
      o.wings ? box(s * 0.19, 0.27, -0.02, 0.24, 0.02, 0.13, wing, 0, s * 0.5) : E(s * 0.095, 0.2, -0.03, 0.025, 0.065, 0.12, wing, 5, 3, -0.3)]),
  ];
  if (o.crest !== undefined) parts.push(C(0, hy + 0.1, hz - 0.03, 0.042, 0.13, o.crest, -0.5));
  if (o.mask !== undefined) parts.push(E(0, hy - 0.01, hz + 0.052, 0.058, 0.05, 0.045, o.mask, 5, 3));
  return parts;
}
export const cardinalGeometry = (wings = false) => mergeGeometries(birdParts({ body: 0xcf2430, breast: 0xe0404a, crest: 0xcf2430, mask: DARK, beak: CARROT, wings }));
export const crowGeometry = (wings = false) => mergeGeometries(birdParts({ body: 0x232844, breast: 0x2c3254, beak: 0x555a68, wings }));
export const jayGeometry = (down = false) => mergeGeometries(birdParts({ body: 0x2f6fe0, breast: 0xf0f4fa, wing: 0x2152b8, crest: 0x2f6fe0, down }));
export const chickadeeGeometry = () => mergeGeometries(birdParts({ body: 0x8a93a8, breast: 0xf4efe4, head: 0x1c1d24, mask: 0xf4f4f0, wing: 0x5c6478 }));
/** clinging upright to a trunk in front of it (+z), the stiff tail braced under; `peck` throws the head at the bark */
export function woodpeckerGeometry(peck = false) {
  const BK = 0x20233a; const hz = peck ? 0.11 : 0.02; const hy = peck ? 0.43 : 0.47;
  return mergeGeometries([
    E(0, 0.23, 0, 0.1, 0.2, 0.1, BK), E(0, 0.21, 0.06, 0.07, 0.15, 0.06, 0xf6f6f2), E(0, hy, hz, 0.085, 0.085, 0.085, BK), C(0, hy, hz + 0.14, 0.025, 0.15, 0xc9c2b0, FWD), C(0, hy + 0.11, hz - 0.02, 0.055, 0.15, RED, -0.5),
    box(0, 0.02, 0.01, 0.07, 0.2, 0.03, BK, -0.25), ...both((s) => [dot(s * 0.062, hy + 0.01, hz + 0.055, 0.02, 0xf6f6f2), E(s * 0.09, 0.24, -0.02, 0.025, 0.15, 0.07, 0x151728, 5, 3)]),
  ]);
}

// ---- the village cats, the ice lanterns, the little things -----------------------------------------------------------------------------------------------
/** a slate village cat, sitting or loafed: pointed ears, amber eyes, a pale muzzle and chest, the tail round its side */
export function villageCatGeometry(loaf = false) {
  const FUR = 0x41445c; const PALE = 0x9a9db4; const hy = loaf ? 0.3 : 0.62; const hz = loaf ? 0.24 : 0.12;
  const body = loaf
    ? [E(0, 0.18, -0.07, 0.22, 0.18, 0.3, FUR, 7, 4), E(0, 0.12, 0.18, 0.12, 0.1, 0.08, PALE, 5, 3), E(0.2, 0.07, -0.18, 0.07, 0.06, 0.18, FUR, 5, 3), E(0.2, 0.065, 0.07, 0.06, 0.055, 0.15, FUR, 5, 3)]
    : [E(0, 0.21, -0.08, 0.19, 0.21, 0.22, FUR, 7, 4), E(0, 0.37, 0.05, 0.12, 0.2, 0.12, FUR), E(0, 0.36, 0.13, 0.075, 0.14, 0.055, PALE), E(0.2, 0.06, -0.12, 0.07, 0.055, 0.17, FUR, 5, 3), E(0.19, 0.06, 0.13, 0.055, 0.05, 0.15, FUR, 5, 3),
      ...both((s) => [E(s * 0.065, 0.14, 0.14, 0.038, 0.15, 0.04, FUR, 5, 3), E(s * 0.065, 0.035, 0.17, 0.05, 0.035, 0.065, PALE, 5, 3)])];
  return mergeGeometries([...body, E(0, hy, hz, 0.15, 0.125, 0.12, FUR, 7, 4), E(0, hy - 0.045, hz + 0.095, 0.07, 0.045, 0.045, PALE, 5, 3), dot(0, hy - 0.025, hz + 0.14, 0.018, PINK),
    ...both((s) => [C(s * 0.09, hy + 0.14, hz - 0.01, 0.062, 0.14, FUR, 0, -s * 0.28), C(s * 0.088, hy + 0.13, hz + 0.018, 0.03, 0.08, PINK, 0, -s * 0.28), dot(s * 0.058, hy + 0.022, hz + 0.106, 0.027, AMBER), dot(s * 0.058, hy + 0.022, hz + 0.132, 0.012, COAL)])]);
}
/** an ice lantern on the snow: an open ring of pale blue ice with a candle flame standing out of it */
export function iceLanternGeometry() {
  return mergeGeometries([
    paint(new THREE.CylinderGeometry(0.2, 0.25, 0.3, 5, 1, true).translate(0, 0.15, 0), 0x9cc8f0), paint(new THREE.CircleGeometry(0.2, 5).rotateX(-FWD).translate(0, 0.28, 0), 0xd8ecff),
    C(0, 0.37, 0, 0.06, 0.18, 0xffb02e, 0, 0, 3),
  ]);
}
/** a low heap of snow (the mouse's ridge and the lip of its hole) */
export const moundGeometry = () => paint(new THREE.SphereGeometry(1, 6, 3, 0, Math.PI * 2, 0, FWD).scale(0.24, 0.14, 0.24), SNOW);
export const bowlGeometry = () => mergeGeometries([paint(new THREE.CylinderGeometry(0.17, 0.12, 0.1, 8, 1, true).translate(0, 0.05, 0), 0x3a64c0), paint(new THREE.CircleGeometry(0.14, 8).rotateX(-FWD).translate(0, 0.07, 0), 0x8a5a34)]);
