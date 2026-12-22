// Venice's wind and motion (stage b, part of the place's life): a gentle evening breeze off the lagoon, blowing up the lanes (toward -z). What already stands there moves a little, and nothing else changes:
//  * the washing over the lanes and the three pennants on the masts sway, each cloth in its own time, in slow gusts that travel along the street (a small vertex sway in the shader, hung from the pegs and the mast);
//  * the black rowing boats rock on the canal, each with its own beat (roll along the hull, a little pitch, a little heave), drawn about the boat's own centre;
//  (Round one's drifting leaves were taken out in round two: they read as plain orange squares.)
// The cloth, pennants, boats and the water bus's hull are ONE merged mesh (the 'wind' bucket of venicekit.js; the bus is tagged with no sway), replacing the 'boats' bucket: no new draw call, the same
// triangles but for the pennants' extra folds. Visual only: no collider, perch, job or hint moves. Reduced motion holds a pleasant still frame (the cloth and boats held at one easy moment); clock-driven, no per-frame garbage.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';

/** The held moment of the still frame (seconds on the wind clock). */
export const STILL_AT = 6.2;

const DECLS = 'uniform float uWindT; attribute vec2 aSway; attribute vec4 aBoat;';
const BODY = `
  float gust = 0.5 + 0.5 * sin(transformed.x * 0.17 - transformed.z * 0.23 - uWindT * 0.8);
  if (aSway.x > 0.0) {
    float b = aSway.x;
    if (aSway.y < 0.5) {
      transformed.z -= b * (0.05 + 0.13 * gust) - b * 0.045 * sin(uWindT * 1.9 + transformed.x * 2.3);
      transformed.x += b * 0.03 * sin(uWindT * 1.5 + transformed.x * 1.1 + 1.0);
    } else {
      float w = sin(transformed.x * 3.4 - uWindT * 3.2);
      transformed.z -= b * (0.04 + 0.05 * gust) + b * (0.07 + 0.11 * gust) * w;
      transformed.y += b * 0.045 * sin(transformed.x * 3.4 - uWindT * 3.2 + 1.2);
    }
  }
  if (aBoat.w > 0.0) {
    vec3 rel = transformed - vec3(aBoat.x, 0.05, aBoat.y);
    float ph = aBoat.x * 0.7 + aBoat.y * 1.3;
    float roll = aBoat.w * (0.045 * sin(uWindT * 0.9 + ph) + 0.015 * sin(uWindT * 1.7 + ph * 2.0));
    float pitch = aBoat.w * 0.03 * sin(uWindT * 0.7 + ph * 1.5 + 1.0);
    vec3 ax = vec3(cos(aBoat.z), 0.0, -sin(aBoat.z));
    vec3 cx = vec3(sin(aBoat.z), 0.0, cos(aBoat.z));
    transformed += roll * cross(ax, rel) + pitch * cross(cx, rel);
    transformed.y += aBoat.w * 0.012 * sin(uWindT * 1.1 + ph);
  }
`;

/** @param {THREE.Material} mat @param {{ value: number }} time */
function patch(mat, time) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindT = time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${DECLS}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${BODY}`);
  };
  mat.customProgramCacheKey = () => 'venice-wind';
  return mat;
}

/** The material of the merged wind mesh, its shadow material (so a shadow sways with what casts it) and the clock both read (`time.value`, seconds). */
export function windMaterials() {
  const time = { value: STILL_AT };
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), time);
  const lit = patch(litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 }), time);
  return { lit, depth, time };
}

/** Gives a piece for the 'wind' bucket the two attributes every piece of that mesh needs (no sway unless set): `sway` (hang weight 0..1, 0 cloth or 1 pennant) and `boat` (centre x, z, yaw, amount). */
export function tagWind(/** @type {THREE.BufferGeometry} */ g, /** @type {{ sway?: (x: number, y: number, z: number) => number, flag?: boolean, boat?: { x: number, z: number, yaw: number, amount: number } }} */ o = {}) {
  const n = g.attributes.position.count, p = g.attributes.position;
  const sway = new Float32Array(n * 2), boat = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    if (o.sway) { sway[i * 2] = o.sway(p.getX(i), p.getY(i), p.getZ(i)); sway[i * 2 + 1] = o.flag ? 1 : 0; }
    if (o.boat) boat.set([o.boat.x, o.boat.z, o.boat.yaw, o.boat.amount], i * 4);
  }
  g.setAttribute('aSway', new THREE.BufferAttribute(sway, 2));
  g.setAttribute('aBoat', new THREE.BufferAttribute(boat, 4));
  return g;
}
/** A piece that has not been tagged (the bus) is tagged with no sway. */
export const ensureWind = (/** @type {THREE.BufferGeometry} */ g) => (g.attributes.aSway ? g : tagWind(g));

/** The hanging cloth of the washing: still at the peg (the shape's top, y = 0), free at the hem. `tall` scales the shape. */
export const clothHang = (/** @type {number} */ tall) => (/** @type {number} */ _x, /** @type {number} */ y) => Math.min(1, Math.max(0, -y / (0.85 * tall))) ** 1.3;

/** A mast pennant: the same two-pointed cloth, its top and bottom edges cut every 0.38 m so it can ripple (11 triangles a side), 1.9 m long. */
export function pennant(back = false) {
  const along = [0, 0.38, 0.76, 1.14, 1.52, 1.9];
  const pts = [...along.map((x) => [x, (-0.12 * x) / 1.9]), [1.35, -0.4], ...[...along].reverse().map((x) => [x, -0.9 + (0.2 * x) / 1.9])];
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v))));
  if (!back) return g;
  const ix = /** @type {THREE.BufferAttribute} */ (g.index); // the other face of the same cloth: the same place, the winding turned over
  for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); }
  const nz = /** @type {THREE.BufferAttribute} */ (g.attributes.normal);
  for (let i = 0; i < nz.count; i++) nz.setZ(i, -1);
  return g;
}
/** The pennant's hang weight: free toward the tail. */
export const flagHang = (/** @type {number} */ x) => Math.min(1, Math.max(0, x / 1.9)) ** 1.1;


/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createVeniceWind(ctx) {
  const still = !!ctx.reducedMotion;
  const mesh = /** @type {THREE.Mesh | null} */ (ctx.scene.children.find((c) => c.userData.windTime) ?? null);
  const time = /** @type {{ value: number } | undefined} */ (mesh?.userData.windTime);
  let T = 0, gone = false;
  if (still && time) time.value = STILL_AT;
  return {
    leaves: 0, // round two took the drifting leaves out (they read as plain orange squares)
    triangles: 0,
    object: /** @type {THREE.Mesh | null} */ (null),
    update(/** @type {number} */ dt) {
      if (gone || still) return;
      T += Math.min(dt || 0, 0.1);
      if (time) time.value = T + STILL_AT;
    },
    dispose() { gone = true; },
  };
}
