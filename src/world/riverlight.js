// =============================================================================
// THE RIVER, BEAUTY PASS: LIGHT AND COLOUR OF THE NEAR WORLD. The marsh in a clear late morning: the game's sun low in the west-north-west (render/rig.js
// SUN_POSITION -36,15,-24), so everything that stands on the ground wants a soft shade on its far side (toward +x, +z) and a darker touch at its foot where it meets the ground.
// ONE merged mesh of round, soft-edged shade decals lying on the flat marsh (one draw call, no light, no shadow map, no collider, no new canvas). A decal is black with an alpha,
// so it darkens red, green and blue by the SAME factor: pink stays pink, green stays green, nothing turns grey, mauve or olive. About a fifth darker right at the foot, gone
// within a metre or two. Shade only under what casts it: each willow, alder and pine, the Old Willow, the two mossy boulders, the Sun-warmed Rocks and the fallen log. No sun patches.
// The same every build (hash01 and the world's own seeded lists, no Math.random, no clock); a still frame, so reduced motion holds it. LOW draws half, LITE none.
// Built by river.js next to the marsh dressing; river.js hands in the lists, so nothing here reads river.js (it imports this file).
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { waterGap } from './water.js';

/** The unit vector pointing away from the sun on the ground: shade falls this way (rig.js SUN_POSITION is at -36, -24). */
const AWAY = Object.freeze({ x: 36 / Math.hypot(36, 24), z: 24 / Math.hypot(36, 24) });
const LIFT = 0.015; // 1.5 cm over the flat marsh (the shade lies at the feet of trees and rocks, off the path ribbon); polygonOffset below stops flicker
/** The most decals one build draws (a cap the contract pins): 2 triangles each. */
export const MAX_DECALS = 200;

/** @typedef {{ x: number, z: number, scale: number }} Tree */
/** @typedef {{ x: number, z: number, r: number }} Rock */
/** @typedef {{ kind: 'crown' | 'foot' | 'rock' | 'log', x: number, z: number, r: number, ry: number, yaw: number, a: number }} Decal */
/** @typedef {{ willows: Tree[], alders: Tree[], pines: Tree[], oldWillow?: Tree | null, rocks?: Rock[], log?: { x: number, z: number, length: number, yaw: number } | null, waters?: readonly unknown[] }} Sites */

const TEX = 64;
/** The one shared picture: a soft round spot, even in the middle and fading smoothly to nothing over the outer third (alpha only; the decal's own alpha sets the strength). */
function makeTexture() {
  const data = new Uint8Array(TEX * TEX * 4).fill(0);
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const d = Math.hypot((x + 0.5) / TEX - 0.5, (y + 0.5) / TEX - 0.5) * 2; // 0 in the middle, 1 on the edge
      const u = Math.min(1, Math.max(0, (1 - d) / 0.65)), a = u * u * (3 - 2 * u); // a flat middle, a soft long edge
      data[(y * TEX + x) * 4 + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(data, TEX, TEX, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/** Every decal of the full set, in order: trees (crown shade, foot touch), the Old Willow, rocks, the log. The same every time. */
export function planRiverLight(/** @type {Sites} */ s) {
  /** @type {Decal[]} */ const out = [];
  const waters = s.waters ?? [];
  // Shade stays on land: a decal is shrunk until it clears the water's edge, and dropped if that leaves it too small to read.
  const add = (/** @type {Decal} */ d) => {
    if (out.length >= MAX_DECALS) return;
    let gap = Infinity;
    for (const w of waters) gap = Math.min(gap, waterGap(w, d.x, d.z));
    const reach = Math.max(d.r, d.ry);
    if (gap < reach) {
      const k = (gap - 0.1) / reach;
      if (k * Math.min(d.r, d.ry) < 0.45) return;
      d = { ...d, r: d.r * k, ry: d.ry * k };
    }
    out.push(d);
  };
  const yaw = Math.atan2(AWAY.z, AWAY.x); // a decal's long side lies along the line of the sun
  /** @param {Tree} t @param {number} crown the crown's radius at scale 1 @param {number} i */
  const tree = (t, crown, i) => {
    const sc = t.scale;
    const wob = 0.9 + hash01(t.x, t.z, 601 + i) * 0.2;
    // the shade of the crown: a round pool a little long away from the sun, mostly under the crown, soft at its edge
    add({ kind: 'crown', x: t.x + AWAY.x * 0.45 * sc, z: t.z + AWAY.z * 0.45 * sc, r: crown * 1.2 * sc * wob, ry: crown * 0.95 * sc * wob, yaw, a: 0.17 });
    // the foot: a darker touch where the trunk meets the ground
    add({ kind: 'foot', x: t.x + AWAY.x * 0.1 * sc, z: t.z + AWAY.z * 0.1 * sc, r: 0.95 * sc, ry: 0.95 * sc, yaw: 0, a: 0.13 });
  };
  s.willows.forEach((t, i) => tree(t, 1.6, i));
  s.alders.forEach((t, i) => tree(t, 1.7, 100 + i));
  s.pines.forEach((t, i) => tree(t, 1.3, 200 + i));
  if (s.oldWillow) tree(s.oldWillow, 1.6, 300);
  (s.rocks ?? []).forEach((r) => {
    add({ kind: 'rock', x: r.x + AWAY.x * 0.3 * r.r, z: r.z + AWAY.z * 0.3 * r.r, r: r.r * 2.0, ry: r.r * 1.6, yaw, a: 0.2 });
  });
  if (s.log) {
    const l = s.log;
    // the log lies along its own heading (x = sin yaw, z = cos yaw); its shade lies beside it, on the far side from the sun
    const hx = Math.sin(l.yaw), hz = Math.cos(l.yaw);
    add({ kind: 'log', x: l.x + AWAY.x * 0.3, z: l.z + AWAY.z * 0.3, r: l.length * 0.62, ry: 0.8, yaw: Math.atan2(hz, hx), a: 0.18 });
  }
  return out;
}

/** Which of the plan's decals a quality rung draws: all; half on LOW (every second pair, a tree's crown and foot together); none on LITE and bare. */
export function lightForRung(/** @type {Decal[]} */ full, /** @type {'full' | 'low' | 'none'} */ quality) {
  if (quality === 'none') return [];
  if (quality === 'full') return full;
  return full.filter((_, i) => Math.floor(i / 2) % 2 === 0);
}

/** The decals as one geometry: a quad each (position, uv, rgba colour: black, the alpha is the strength). */
function decalGeometry(/** @type {Decal[]} */ list) {
  const n = list.length;
  const pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), col = new Float32Array(n * 16), idx = new Uint16Array(n * 6);
  list.forEach((d, i) => {
    const cs = Math.cos(d.yaw), sn = Math.sin(d.yaw);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([qx, qz], k) => {
      const lx = qx * d.r, lz = qz * d.ry, o = i * 4 + k;
      pos.set([d.x + lx * cs - lz * sn, LIFT, d.z + lx * sn + lz * cs], o * 3);
      uv.set([(qx + 1) / 2, (qz + 1) / 2], o * 2);
      col.set([0, 0, 0, d.a], o * 4);
    });
    idx.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2], i * 6);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/** The rung a tier names: 'none' for LITE and bare, 'low' for LOW, else 'full'. @param {unknown} tier */
export function rungOf(tier) {
  const t = /** @type {{ bare?: boolean, rung?: number, name?: string } | string | null | undefined} */ (tier);
  const name = typeof t === 'string' ? t : t?.name;
  if (typeof t === 'object' && t && (t.bare === true || (t.rung ?? 0) >= 7)) return 'none';
  if (name === 'lite' || name === 'bare') return 'none';
  if (name === 'low' || (typeof t === 'object' && t && (t.rung ?? 0) >= 3)) return 'low';
  return 'full';
}

/** Builds the one shade mesh and adds it to the scene (nothing when the rung draws none). @param {THREE.Object3D} scene @param {Sites} sites @param {unknown} tier */
export function createRiverLight(scene, sites, tier) {
  const list = lightForRung(planRiverLight(sites), rungOf(tier));
  const info = { decals: list.length, triangles: list.length * 2, draws: list.length ? 1 : 0, sites: list.map((d) => ({ kind: d.kind, x: d.x, z: d.z, r: Math.max(d.r, d.ry) })) };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  if (list.length) {
    const mat = new THREE.MeshBasicMaterial({ map: makeTexture(), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mesh = new THREE.Mesh(decalGeometry(list), mat);
    mesh.name = 'river:light';
    mesh.renderOrder = 2;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
    scene.add(mesh);
  }
  return { info, mesh };
}
