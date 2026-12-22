import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { withLocalUuids } from './localuuids.js';

// The Woods beauty pass: rock and bark, second round. Every oak trunk (the Great Oak and all the oaks; never the pale birches, which
// carry their own vertex-coloured bark) is painted with one warm bark map: long ridges with dark fissures that wander and break,
// a little grain. It goes on the trunk's OWN material: 0 new triangles, 0 new draw calls, no collider, no light, no motion (so
// reduced motion is the same still frame). The stones are left exactly as they were. Made under withLocalUuids (no Math.random draw).
// The map is darker than the plain trunk on average, so the trunk's colour is lifted by the map's own mean: the trunk is as bright as before.
// LITE (and bare) paint nothing.

export const RB = Object.freeze({ name: 'woods-rb:bark', across: 3, tile: Object.freeze({ w: 64, h: 128 }) });

/** @param {unknown} q the water.quality option: a name or a resolveQuality() tier */
export function rockBarkLevel(q) {
  const t = /** @type {{ name?: string, rung?: number, bare?: boolean, shadows?: boolean } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return 1;
  if (t.bare === true || t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 7) return 0;
  return 1; // painting costs nothing, so LOW keeps it
}

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * The bark map as plain numbers: tiling both ways. Returns the grey/tint per pixel (0..1) and its mean in linear light.
 * Eight ridges across; each ridge's edge wanders with height (whole sine turns, so it tiles), the fissure between two ridges
 * is deep where it runs and shallow where the bark has knit together again; ridges differ in tone from one stretch to the next.
 */
export function barkPixels() {
  const { w: W, h: Ht } = RB.tile, cols = 8, cw = W / cols, d = new Uint8Array(W * Ht * 4);
  let lin = 0;
  for (let y = 0; y < Ht; y++) for (let x = 0; x < W; x++) {
    const col = Math.floor(x / cw), ty = (y / Ht) * Math.PI * 2;
    const wob = (/** @type {number} */ c) => 1.5 * Math.sin(ty * 1 + hash01(c, 1, 601) * 6.28) + 0.9 * Math.sin(ty * 3 + hash01(c, 2, 602) * 6.28) + 0.4 * Math.sin(ty * 7 + hash01(c, 3, 603) * 6.28);
    const u = (((x - wob(col)) % cw) + cw) % cw; // across this ridge, 0 at its left fissure
    const c = Math.floor((x - wob(col) + W * 4) / cw) % cols; // the ridge this pixel truly sits on
    const seg = Math.floor(y / 29 + hash01(c, 5, 604) * 4) % 4; // a stretch of this ridge
    const knit = hash01(c, seg, 605) > 0.7 ? 0.45 : 1; // some stretches knit: a shallow fissure
    const edge = Math.min(u, cw - u); // distance to the nearer fissure
    const fiss = (1 - smooth(0.4, 1.9, edge)) * knit;
    // the ridge's own tone, a lit crown, and fine vertical grain
    const crown = smooth(0, cw / 2, edge) * 0.14;
    const tone = 0.74 + 0.2 * hash01(c, seg, 606) + crown + 0.12 * (hash01(x, Math.floor(y / 3), 607) - 0.5) + 0.06 * (hash01(x, y, 608) - 0.5);
    const v = Math.max(0.12, tone * (1 - 0.72 * fiss));
    const i = (y * W + x) * 4, r = Math.min(1, v * 1.0), g = Math.min(1, v * 0.97), b = Math.min(1, v * 0.92);
    d[i] = Math.round(255 * r); d[i + 1] = Math.round(255 * g); d[i + 2] = Math.round(255 * b); d[i + 3] = 255;
    lin += 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;
  }
  return { d, W, Ht, mean: lin / (W * Ht) };
}

/** The bark map as a tiling texture (doubled with a soft wrapping blow-up, so a fissure's edge is not a hard square). */
function barkTexture(/** @type {Uint8Array} */ d, /** @type {number} */ W, /** @type {number} */ Ht) {
  const W2 = W * 2, H2 = Ht * 2, o = new Uint8Array(W2 * H2 * 4);
  const at = (/** @type {number} */ xx, /** @type {number} */ yy, /** @type {number} */ k) => d[(((yy + Ht) % Ht) * W + ((xx + W) % W)) * 4 + k];
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const fx = (x - 0.5) / 2, fy = (y - 0.5) / 2, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    for (let k = 0; k < 4; k++) o[(y * W2 + x) * 4 + k] = Math.round((at(x0, y0, k) * (1 - tx) + at(x0 + 1, y0, k) * tx) * (1 - ty) + (at(x0, y0 + 1, k) * (1 - tx) + at(x0 + 1, y0 + 1, k) * tx) * ty);
  }
  const tex = new THREE.DataTexture(o, W2, H2, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(RB.across, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** The oak trunks in the scene: the first child of every tree group, an open cylinder on a plain (not vertex-coloured) bark material. */
export function oakTrunks(/** @type {THREE.Object3D[]} */ children) {
  const out = /** @type {THREE.Mesh[]} */ ([]);
  for (const g of children) {
    if (!(g instanceof THREE.Group) || !g.userData.canopy) continue;
    const t = g.children[0];
    if (t instanceof THREE.Mesh && t.geometry instanceof THREE.CylinderGeometry && t.material instanceof THREE.MeshStandardMaterial && !t.material.vertexColors && !t.material.map) out.push(t);
  }
  return out;
}

/**
 * Paints the bark map into every oak trunk's own material (after the trees are in the scene). Returns the trunks painted.
 * @param {THREE.Scene} scene
 * @param {{ quality?: unknown }} o
 */
export function addRockBark(scene, { quality }) {
  stripPaint = rockBarkLevel(quality) > 0; // the south strip's oaks follow the same tier
  if (!stripPaint) return [];
  return withLocalUuids('woods-rock-bark-uuids', () => {
    const trunks = oakTrunks(scene.children ?? []);
    if (!trunks.length) return trunks;
    for (const t of trunks) paintTrunk(t);
    return trunks;
  });
}

/** @type {{ map: THREE.DataTexture, lift: number } | null} */
let shared = null;
let stripPaint = true; // false once addRockBark has seen a LITE tier
/** The one bark map and its colour lift, made once (under its own uuid stream) and shared by the core's and the south strip's oaks. */
function sharedBark() {
  if (!shared) shared = withLocalUuids('woods-rock-bark-map', () => { const { d, W, Ht, mean } = barkPixels(); return { map: barkTexture(d, W, Ht), lift: 1 / Math.max(0.3, mean) }; });
  return shared;
}

/** Paints the shared bark map into one oak trunk's own material (once). */
function paintTrunk(/** @type {THREE.Mesh} */ t) {
  if (t.userData.barkPainted) return;
  const { map, lift } = sharedBark(), m = /** @type {THREE.MeshStandardMaterial} */ (t.material);
  m.map = map;
  m.color.multiplyScalar(lift); // the map's mean is below 1: lift the plain colour by it, so the trunk is as bright as it was
  m.needsUpdate = true;
  t.userData.barkPainted = lift;
}

/** Paints one freshly built tree group's oak trunk (the south strip builds its trees one by one, then frees them). Returns the group. */
export function paintOakBark(/** @type {THREE.Group} */ g) {
  if (!stripPaint) return g;
  for (const t of oakTrunks([g])) paintTrunk(t);
  return g;
}
