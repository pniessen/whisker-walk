// Granite Valley beauty pass: a small, faint rainbow stands in the spray at the foot of the falls, over the pool, by day. One transparent non-casting mesh (3 colour bands x 16 segments = 96 triangles; LOW 8 segments = 48),
// vertex colours only, no light, no collider, no random number, no clock (the caller's t). Hidden at dusk, when the falls glow orange. LITE/bare draws none. Reduced motion holds one fixed, pleasant strength.
// This is not the weather's after-rain rainbow (a sky-wide thing): only a little bow over the water, standing in the mist plates.
import * as THREE from 'three';
import * as P from './graniteplan.js';

export const BOW = Object.freeze({ x: P.FALLS.x, z: P.FALLS.z + 5.4, y: -0.1, r: 3.6, band: 0.4, segs: 16, lowSegs: 8, base: 0.3, swing: 0.07, held: 0.32 });
const COLS = [0xff9a8c, 0xf2e59a, 0x9ad8a8, 0x9ab4ff]; // outer red, yellow, green, inner violet-blue (4 edges of 3 bands)

/** The strength of the bow at time t (held at one fixed value under reduced motion). */
export function bowStrength(/** @type {number} */ t, /** @type {boolean} */ reduced) {
  return reduced ? BOW.held : BOW.base + BOW.swing * Math.sin(t * 0.45);
}

/** The bow's geometry: an arch of three flat bands (segs per band), as indexed vertex-coloured triangles. */
export function bowGeometry(/** @type {number} */ segs) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  for (let e = 0; e < 4; e++) {
    c.setHex(COLS[e]);
    for (let s = 0; s <= segs; s++) {
      const a = Math.PI * s / segs, r = BOW.r - e * BOW.band;
      pos.push(Math.cos(a) * r, Math.sin(a) * r, 0);
      col.push(c.r, c.g, c.b);
    }
  }
  const w = segs + 1;
  for (let b = 0; b < 3; b++) for (let s = 0; s < segs; s++) { const i = b * w + s, j = i + w; idx.push(i, i + 1, j, i + 1, j + 1, j); } // facing +z (south, where the cat comes from)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** @param {{ scene: THREE.Object3D, reducedMotion: boolean, dusk: boolean, low?: boolean, bare?: boolean }} o */
export function createFallsBow({ scene, reducedMotion, dusk, low = false, bare = false }) {
  if (dusk || bare) return { mesh: null, update() {}, dispose() {} };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: bowStrength(0, reducedMotion), depthWrite: false });
  const mesh = new THREE.Mesh(bowGeometry(low ? BOW.lowSegs : BOW.segs), mat);
  mesh.name = 'granite:falls-bow';
  mesh.position.set(BOW.x, BOW.y, BOW.z);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noCast = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    mesh,
    update(/** @type {number} */ t) { if (!reducedMotion) mat.opacity = bowStrength(t, false); },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); },
  };
}
