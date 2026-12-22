import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { withLocalUuids } from './localuuids.js';

// Docks canal mist, the real shape: low banks of mist lying on the water (one merged mesh, soft-edged cloud sheets, no light,
// no collider, no shadow, one draw). Each bank is a flat sheet on the water plus two crossed upright curtains, 7-12 m long
// and up to 1.1 m high, so from the cat's eye (0.5 m) it reads as a ragged wall of fog rolling along the canal, not a dot.
// Placed from the same homes as the wisps (hash01 only, clear of lamps and bridges). Hidden by day (userData.duskFireflies,
// shown by render/dusk.js applyDusk). Reduced motion: the banks stand still at t = 0.
const AMP = 1.4;

let _cloud = /** @type {THREE.DataTexture | null} */ (null);
/** Soft ragged cloud: value noise, faded to nothing at the rim, and thinner towards the top of the curtain. */
function cloudTexture() {
  if (_cloud) return _cloud;
  const W = 128, H = 64; const data = new Uint8Array(W * H * 4);
  const noise = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ f, /** @type {number} */ s) => {
    const gx = x * f, gy = y * f; const ix = Math.floor(gx), iy = Math.floor(gy); const fx = gx - ix, fy = gy - iy;
    const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
    const h = (/** @type {number} */ a, /** @type {number} */ b) => hash01(((a % f) + f) % f, b, 0x4d15 + s);
    const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1);
    return (a + (b - a) * sm(fx)) + ((c + (d - c) * sm(fx)) - (a + (b - a) * sm(fx))) * sm(fy);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H; // v 0 = foot of the curtain
    const n = 0.5 * noise(u, v, 4, 1) + 0.3 * noise(u, v, 8, 2) + 0.2 * noise(u, v, 16, 3);
    const rim = Math.min(1, Math.min(u, 1 - u) * 5) * Math.min(1, (1 - v) * 3.2) * Math.min(1, 0.5 + v * 4);
    const a = Math.max(0, Math.min(1, (n - 0.3) * 2.6)) * rim;
    const k = (y * W + x) * 4;
    data[k] = 205; data[k + 1] = 216; data[k + 2] = 232; data[k + 3] = Math.round(255 * a);
  }
  _cloud = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  _cloud.wrapS = THREE.RepeatWrapping; _cloud.magFilter = THREE.LinearFilter; _cloud.minFilter = THREE.LinearFilter; _cloud.needsUpdate = true;
  return _cloud;
}

/**
 * The banks as one mesh, or null when there are no homes.
 * @param {{ x: number, z: number, ph: number, k: number }[]} homes
 */
export function buildMistBanks(homes) {
  if (!homes.length) return null;
  const pos = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const quad = (/** @type {number[][]} */ c) => {
    const b = pos.length / 3;
    c.forEach((p) => pos.push(p[0], p[1], p[2]));
    uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  homes.forEach((h, i) => {
    const L = 7 + 5 * hash01(i, 7, 0x3157), ht = 1.0 + 0.5 * h.k, hl = L / 2;
    const ca = Math.cos(0.18 * (i % 3 - 1)), sa = Math.sin(0.18 * (i % 3 - 1)); // each bank leans a little along the canal
    const at = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ w) => [h.x + u * ca - w * sa, y, h.z + u * sa + w * ca];
    quad([at(-hl, 0.04, 0), at(hl, 0.04, 0), at(hl, ht, 0), at(-hl, ht, 0)]); // upright curtain along the canal
    quad([at(-hl * 0.8, 0.04, -0.5), at(hl * 0.8, 0.04, 0.5), at(hl * 0.8, ht * 0.8, 0.5), at(-hl * 0.8, ht * 0.8, -0.5)]); // a second, crossed
    quad([at(-hl, 0.08, -1.1), at(hl, 0.08, -1.1), at(hl, 0.08, 1.1), at(-hl, 0.08, 1.1)]); // the sheet lying on the water
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: cloudTexture(), color: 0x7f92b0, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: true,
  }));
  mesh.name = 'docks:mistbank'; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true, duskFireflies: true });
  return mesh;
}

/** Builds the banks, adds them to the scene and returns the update(t) that rolls them along the canal. @param {THREE.Object3D} scene @param {{ x: number, z: number, ph: number, k: number }[]} homes @param {boolean} reducedMotion */
export function addMistBanks(scene, homes, reducedMotion) {
  return withLocalUuids('docks-mistbank', () => {
    const mesh = buildMistBanks(homes);
    if (!mesh) return null;
    const update = (/** @type {number} */ t) => { mesh.position.x = AMP * Math.sin(0.05 * t); };
    update(0);
    if (!reducedMotion) mesh.onBeforeRender = () => update(performance.now() / 1000);
    scene.add(mesh);
    return mesh;
  });
}
