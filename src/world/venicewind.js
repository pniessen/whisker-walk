// Venice's wind and motion (stage b, part of the place's life): a gentle evening breeze off the lagoon, blowing up the lanes (toward -z). What already stands there moves a little, and nothing else changes:
//  * the washing over the lanes and the three pennants on the masts sway, each cloth in its own time, in slow gusts that travel along the street (a small vertex sway in the shader, hung from the pegs and the mast);
//  * the black rowing boats rock on the canal, each with its own beat (roll along the hull, a little pitch, a little heave), drawn about the boat's own centre;
//  * a few plane-tree and lime leaves, 12 to 15 cm, drift down the lane and across the square and settle (the town's gardens and the lagoon's edge have both).
// The cloth, pennants, boats and the water bus's hull are ONE merged mesh (the 'wind' bucket of venicekit.js; the bus is tagged with no sway), replacing the 'boats' bucket: no new draw call, the same
// triangles but for the pennants' extra folds. Visual only: no collider, perch, job or hint moves. The leaves are one more small mesh, in the life; reduced motion holds a pleasant still frame (the cloth and boats
// held at one easy moment) and draws no leaves (nothing hangs in mid-air); LOW draws half the leaves, LITE none. Same seed, same leaves; clock-driven, no per-frame garbage.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';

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

// ---- the leaves ---------------------------------------------------------------------------------------------------------------------------------
/** Two drifts: up the lane from the promenade and up the square from its south edge (x range, the start z, how far they travel on toward -z). */
export const LEAF_ZONES = Object.freeze([Object.freeze({ x0: -1.1, x1: 1.1, z: 24.5, run: 11 }), Object.freeze({ x0: -2.6, x1: 2.6, z: -2.2, run: 11 })]);
export const LEAF_COUNT = 14;
const LEAF_COLOURS = [0xc79a3a, 0xa8652c, 0x8a8a3a, 0xd9b860, 0x9c5a2a];
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Where leaf `i` is at second `t`, written into `out` (x, y, z, yaw, roll, pitch, scale): it drifts down the street on the breeze, tumbling, and settles. No allocation. */
export function leafPose(/** @type {number} */ i, /** @type {number} */ t, /** @type {number[]} */ out) {
  const zone = LEAF_ZONES[i % LEAF_ZONES.length], period = 13 + hash01(i, 1, 91) * 5, cyc = t / period + hash01(i, 2, 92), n = Math.floor(cyc), u = cyc - n;
  const x0 = zone.x0 + (zone.x1 - zone.x0) * hash01(i, n, 93), a = t * 0.9 + i * 2.1;
  out[0] = x0 + Math.sin(t * 0.45 + i * 1.7) * 0.7;
  out[2] = zone.z - u * zone.run + Math.sin(a * 0.5) * 0.3;
  out[1] = Math.max(0.04, 4.6 - u * 4.9 + Math.sin(a) * 0.18 * (1 - u));
  out[3] = a * 0.8 + i;
  out[4] = Math.sin(a * 1.3) * 0.9 * (1 - u * 0.8);
  out[5] = Math.cos(a * 1.1 + i) * 0.7 * (1 - u * 0.8);
  out[6] = (0.9 + hash01(i, 4, 94) * 0.2) * smooth(0, 0.07, u) * (1 - smooth(0.93, 1, u));
  return out;
}

const LEN = 0.135, WID = 0.085;
const LEAF = /** @type {number[][]} */ ([[0, 0, 0], [0, 0, -LEN / 2], [-WID / 2, 0.006, -LEN * 0.05], [0, 0, LEN / 2], [WID / 2, 0.006, -LEN * 0.05]]); // the fold, the stalk end, the left, the tip, the right
const FAN = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1];

/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createVeniceWind(ctx) {
  const still = !!ctx.reducedMotion, rung = ctx.tier?.rung ?? 0;
  const mesh = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null} */ (ctx.scene.children.find((c) => c.userData.windTime) ?? null);
  const time = /** @type {{ value: number } | undefined} */ (mesh?.userData.windTime);
  const count = still || ctx.tier?.bare || rung >= 6 ? 0 : rung >= 3 ? LEAF_COUNT / 2 : LEAF_COUNT;
  let leaves = /** @type {THREE.Mesh | null} */ (null), pos = /** @type {Float32Array | null} */ (null);
  if (count) {
    pos = new Float32Array(count * 15);
    const col = new Float32Array(count * 15), nor = new Float32Array(count * 15), idx = [], c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      c.setHex(LEAF_COLOURS[Math.floor(hash01(i, 5, 95) * LEAF_COLOURS.length)]).offsetHSL(0, 0, (hash01(i, 6, 96) - 0.5) * 0.08);
      for (let v = 0; v < 5; v++) { col.set([c.r, c.g, c.b], (i * 5 + v) * 3); nor.set([0, 1, 0], (i * 5 + v) * 3); }
      for (const k of FAN) idx.push(i * 5 + k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(idx);
    leaves = new THREE.Mesh(g, litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
    Object.assign(leaves, { name: 'venice:leaves', frustumCulled: false, castShadow: false, receiveShadow: false });
    Object.assign(leaves.userData, { noContactShadow: true, noMerge: true });
    ctx.scene.add(leaves);
  }
  const pose = [0, 0, 0, 0, 0, 0, 0];
  let T = 0, gone = false;
  /** Writes the leaves for second `t`. */
  function place(/** @type {number} */ t) {
    if (!pos || !leaves) return;
    for (let i = 0; i < count; i++) {
      leafPose(i, t, pose);
      const [x, y, z, yaw, roll, pitch, s] = pose, cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
      for (let v = 0; v < 5; v++) {
        let px = LEAF[v][0] * s, py = LEAF[v][1] * s, pz = LEAF[v][2] * s, q;
        q = px * cr - py * sr; py = px * sr + py * cr; px = q; // roll, about the leaf's length
        q = py * cp - pz * sp; pz = py * sp + pz * cp; py = q; // pitch about x
        q = px * cy + pz * sy; pz = -px * sy + pz * cy; px = q; // yaw about y
        pos.set([x + px, y + py, z + pz], (i * 5 + v) * 3);
      }
    }
    leaves.geometry.attributes.position.needsUpdate = true;
  }
  if (!still) place(0.0); else if (time) time.value = STILL_AT;
  return {
    leaves: count,
    triangles: count * 4,
    object: leaves,
    update(/** @type {number} */ dt) {
      if (gone || still) return;
      T += Math.min(dt || 0, 0.1);
      if (time) time.value = T + STILL_AT;
      place(T);
    },
    dispose() {
      if (gone) return;
      gone = true;
      if (leaves) { ctx.scene.remove(leaves); leaves.geometry.dispose(); /** @type {THREE.Material} */ (leaves.material).dispose(); }
    },
  };
}
