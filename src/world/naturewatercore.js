// SHARED NATURE KIT, water and drift: the common parts (docs/nature-kit/water.md). Every builder here is `makeX(options)` and returns { object, update(t, cat), dispose() }.
// One option vocabulary for all of them: seed, tier ('high' | 'low' | 'lite', or the walk's own tier object), reducedMotion, y (the water or ground height) and colours as hex numbers.
// LOW draws about half, LITE (and the bare rung) draws nothing. Seeded only (mulberry32, hash01): never Math.random. Motion is a pure function of the walk's clock `t`; reduced motion
// ignores the clock and holds one pleasant still frame. Nothing here makes a light or a collider; everything a builder draws is ONE merged mesh (two at the most), rewritten in place.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';

/** @typedef {'high' | 'low' | 'lite'} Tier */
/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ seed?: number, tier?: string | { name?: string, bare?: boolean, rung?: number } | null, quality?: string | null, reducedMotion?: boolean }} KitBase */
/** @typedef {{ object: THREE.Object3D, update: (t: number, cat?: XZ | null) => void, dispose: () => void }} Built */

/** The tier a builder draws at: a word, or the walk's tier object ({ name, bare, rung }). Anything unknown is 'high'. */
export function tierOf(/** @type {KitBase} */ o = {}) {
  const v = o.tier ?? o.quality ?? 'high';
  if (typeof v === 'string') return /** @type {Tier} */ (v === 'lite' || v === 'bare' ? 'lite' : v === 'low' ? 'low' : 'high');
  if (v.bare === true || v.name === 'lite' || (v.rung ?? 0) >= 5) return 'lite';
  return v.name === 'low' || (v.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** How many of `n` a tier draws: all, half (rounded up), none. */
export const countFor = (/** @type {number} */ n, /** @type {Tier} */ tier) => (tier === 'lite' ? 0 : tier === 'low' ? Math.ceil(n / 2) : n);

/** A seeded stream for one builder (the seed, plus a salt so two builders in one place differ). */
export const streamOf = (/** @type {number | undefined} */ seed, salt = 0) => mulberry32(((seed ?? 1) * 2654435761 + salt * 40503) >>> 0);

export const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const _c = new THREE.Color();
/** A hex colour as the [r, g, b] a vertex-colour attribute wants (linear, as the renderer's own colours are). Fills a fresh array: call it at build, not per frame. */
export const rgbOf = (/** @type {number} */ hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };

/** The nothing a LITE tier returns: an empty group that does the same three things. */
export function nothing(/** @type {string} */ name) {
  const object = new THREE.Group();
  object.name = name;
  return /** @type {Built} */ ({ object, update() {}, dispose() {} });
}

/** A tiny pure 1D value noise (hash of the integer lattice, smoothly joined): -1..1, seeded by `salt`. */
export function noise1(/** @type {number} */ x, /** @type {number} */ salt) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  const h = (/** @type {number} */ k) => { const s = Math.sin((k + salt * 17.13) * 12.9898) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  return h(i) * (1 - u) + h(i + 1) * u;
}

/** What a builder keeps to free: geometries and materials. */
export function bin() {
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {THREE.Material[]} */ const mats = [];
  return {
    geo: (/** @type {THREE.BufferGeometry} */ g) => { geos.push(g); return g; },
    mat: (/** @type {THREE.Material} */ m) => { mats.push(m); return m; },
    free() { for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); geos.length = 0; mats.length = 0; },
  };
}

/** The soft, unlit-by-shadow paint every builder shares: vertex colours (with alpha when `transparent`), lit by the place's own light, fogged, never in the shadow pass. */
export function paintMaterial(/** @type {{ transparent?: boolean, doubleSide?: boolean, emissive?: number, unlit?: boolean }} */ o = {}) {
  const m = new (o.unlit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ vertexColors: true, transparent: !!o.transparent, depthWrite: !o.transparent, side: o.doubleSide || o.transparent ? THREE.DoubleSide : THREE.FrontSide, forceSinglePass: !!o.transparent }); // (a flat ribbon's winding follows whichever way it runs: two-sided, drawn once)
  if (o.emissive && !o.unlit) /** @type {THREE.MeshLambertMaterial} */ (m).emissive.setHex(o.emissive);
  if (o.transparent) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; }
  return m;
}

/**
 * A mesh made of a fixed number of quads/triangles whose positions and colours the builder rewrites in place every frame (no allocation after this call).
 * `positions` and `colors` are the live typed arrays; `tris` is how many triangles are drawn right now (`setDrawRange`).
 */
export function liveMesh(/** @type {number} */ vertexCount, /** @type {Uint32Array | Uint16Array} */ index, /** @type {THREE.Material} */ material, /** @type {boolean} */ withAlpha, /** @type {string} */ name) {
  const positions = new Float32Array(vertexCount * 3), normals = new Float32Array(vertexCount * 3), colors = new Float32Array(vertexCount * (withAlpha ? 4 : 3));
  for (let i = 0; i < vertexCount; i++) normals[i * 3 + 1] = 1;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, withAlpha ? 4 : 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); // positions move: never culled by a stale sphere
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noContactShadow: true, noCast: true });
  return { mesh, geometry, positions, normals, colors, touch() { geometry.attributes.position.needsUpdate = true; geometry.attributes.color.needsUpdate = true; }, touchNormals() { geometry.attributes.normal.needsUpdate = true; } };
}

/** An index buffer for `quads` quads laid out as rows of `across` columns by `rows` rows of vertices (a strip grid): vertex (r, c) is r * across + c. */
export function gridIndex(/** @type {number} */ across, /** @type {number} */ rows) {
  const out = new Uint32Array((across - 1) * (rows - 1) * 6);
  let k = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < across - 1; c++) {
      const a = r * across + c, b = a + 1, d = a + across, e = d + 1;
      out[k++] = a; out[k++] = d; out[k++] = b; out[k++] = b; out[k++] = d; out[k++] = e;
    }
  }
  return out;
}

/** Counts a built object's triangles and mesh draws (the test and the picture page read this). */
export function inspect(/** @type {THREE.Object3D} */ object) {
  let tris = 0, draws = 0;
  object.traverse((o) => {
    const m = /** @type {THREE.Mesh | THREE.InstancedMesh} */ (o);
    if (!m.isMesh) return;
    draws++;
    const g = m.geometry, per = g.index ? g.index.count : g.attributes.position.count;
    const range = g.drawRange.count === Infinity ? per : Math.min(per, g.drawRange.count);
    tris += (range / 3) * ((/** @type {THREE.InstancedMesh} */ (m)).isInstancedMesh ? /** @type {THREE.InstancedMesh} */ (m).count : 1);
  });
  return { tris: Math.round(tris), draws };
}
