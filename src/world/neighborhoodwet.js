// =============================================================================
// WORN PAVEMENTS AND A WET SHEEN ON THE PUDDLES (Neighborhood beauty NBH-3). The leaf litter was already there.
// Wear is colour only: the four pavement strips get paler worn lines where feet cross in front of each door and darker stained
// seams and chipped-edge patches, written into the vertex colour they already carry (0 meshes, 0 triangles). The two puddles
// (builder.puddle's static discs: they stay discs, never a createWater rig, see neighborhood.js) get one extra noCast mesh on a
// rainy walk: a soft sky-coloured sheen that brightens while the walk's rain falls and fades dry again after it, and a faint
// ring ripple that runs only while it rains (a steady ring under reduced motion). A clear walk builds nothing and looks as before.
// Nothing here draws a random number of the walk's: the wear is a pure function of where a vertex stands. No text.
// =============================================================================
import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';

export const WEAR_LOOK = Object.freeze({
  // pale worn line at a door: half-width along the strip (m), how much lighter at its heart
  reach: 1.1, pale: 0.14,
  // stained seam across the strip (a share of the vertex rows) and chipped edge (a share of the edge vertices), how much darker
  seamShare: 0.22, seam: 0.16, chipShare: 0.3, chip: 0.2,
});

export const SHEEN_LOOK = Object.freeze({
  sky: 0xbcd4ea, sheen: 0.3, ring: 0.45, lift: 0.006, segments: 16,
  riseSec: 3, dryTau: 30, ringSec: 2.4, steadyRing: 0.35,
});

const hash = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => {
  const h = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

/**
 * Wears the strips. `pavements` is neighborhood.js's keyed set ('z-1' runs along z at x -3.2, 'x1' along x at z 3.2, ...);
 * `lots` each start [x, z]: the door of a lot stands on its side of the street, so its worn line is where the strip nearest
 * it is crossed. Multiplies the colour already there, in place.
 * @param {Record<string, THREE.Mesh>} pavements
 * @param {readonly { 0: number, 1: number }[]} lots
 */
export function wearPavements(pavements, lots) {
  const L = WEAR_LOOK;
  for (const [key, mesh] of Object.entries(pavements)) {
    const alongZ = key[0] === 'z';
    const side = Number(key.slice(1));
    const doors = lots.filter((l) => (alongZ ? Math.sign(l[0]) === side : Math.sign(l[1]) === side && Math.abs(l[1]) < 20)).map((l) => (alongZ ? l[1] : l[0]));
    const geo = mesh.geometry;
    const pos = geo.attributes.position;
    const col = geo.attributes.color;
    if (!col) continue;
    mesh.updateMatrix();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix);
      const along = alongZ ? v.z : v.x;
      const across = (alongZ ? v.x : v.z) - side * 3.2; // -0.6..0.6 from the strip's middle
      const towardLot = (across * side) / 0.6; // +1 at the edge nearest the houses
      let pale = 0;
      for (const d of doors) pale = Math.max(pale, Math.exp(-(((along - d) / L.reach) ** 2)));
      const row = Math.round(along * 0.64);
      const colId = Math.round(across * 5);
      const seam = hash(row, side + (alongZ ? 0 : 7), 1) < L.seamShare ? L.seam * (0.6 + 0.4 * hash(row, colId, 3)) : 0;
      const edge = Math.abs(across) > 0.5 ? (hash(row, colId + side * 11, 2) < L.chipShare ? L.chip : 0) : 0;
      const k = (1 + L.pale * pale * (0.7 + 0.3 * towardLot)) * (1 - seam - edge);
      col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
    }
    col.needsUpdate = true;
  }
}

/** The sheen's brightness for a wetness 0..1 (0 = today's look). */
export const sheenLevel = (/** @type {number} */ wet) => SHEEN_LOOK.sheen * Math.min(1, Math.max(0, wet));

/** One geometry for all the puddles: a flat fan per disc, `aPud` = (x / r, z / r, ring phase). @param {readonly { x: number, z: number, r: number, y?: number }[]} puddles */
export function sheenGeometry(puddles) {
  const S = SHEEN_LOOK.segments;
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const pud = [];
  /** @type {number[]} */ const index = [];
  puddles.forEach((p, n) => {
    const base = pos.length / 3;
    const at = (/** @type {number} */ u, /** @type {number} */ w) => { pos.push(p.x + u * p.r * 0.97, (p.y ?? 0) + 0.02 + SHEEN_LOOK.lift, p.z + w * p.r * 0.97); pud.push(u * 0.97, w * 0.97, (n * 0.37) % 1); };
    at(0, 0);
    for (let s = 0; s < S; s++) at(Math.cos((s / S) * Math.PI * 2), Math.sin((s / S) * Math.PI * 2));
    // wound to face up
    for (let s = 0; s < S; s++) index.push(base, base + 1 + ((s + 1) % S), base + 1 + s);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aPud', new THREE.Float32BufferAttribute(pud, 3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * The sheen for a rainy walk (null on a clear one, a sunset, or without a scene). `weather` is the walk's own (weather.js:
 * `condition`, `isRaining()`); its wetness eases toward 1 while it rains and back to 0 after. Returns { mesh, update(dt), dispose() }.
 * @param {THREE.Scene | undefined} scene
 * @param {readonly { x: number, z: number, r: number, y?: number }[]} puddles
 */
export function addPuddleSheen(scene, puddles, { weather = /** @type {{ condition?: string, isRaining?: () => boolean } | undefined} */ (undefined), reducedMotion = false, tier = /** @type {{ name?: string } | undefined} */ (undefined) } = {}) {
  if (!scene || weather?.condition !== 'rain' || !puddles.length) return null;
  return withLocalUuids('neighborhood:puddlesheen', () => {
    const L = SHEEN_LOOK;
    const uniforms = { uWet: { value: 0 }, uT: { value: /** @type {number} */ (L.steadyRing) }, uSky: { value: new THREE.Color(L.sky) }, uRing: { value: tier?.name === 'low' ? 0 : L.ring } };
    const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aPud;\nvarying vec3 vPud;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPud = aPud;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPud;\nuniform float uWet;\nuniform float uT;\nuniform vec3 uSky;\nuniform float uRing;')
        .replace('#include <color_fragment>', `#include <color_fragment>
float pd = length(vPud.xy);
float edge = 1.0 - smoothstep(0.7, 0.97, pd);
float film = (0.35 + 0.65 * smoothstep(0.1, 0.8, pd)) * edge;
float rr = fract(uT + vPud.z) * 0.8;
float ring = exp(-pow((pd - rr) / 0.07, 2.0)) * (1.0 - fract(uT + vPud.z)) * uRing;
diffuseColor.rgb = uSky * (film * ${L.sheen.toFixed(3)} + ring * edge) * uWet;
diffuseColor.a = 1.0;`);
    };
    mat.customProgramCacheKey = () => 'puddle-sheen-v1';
    const mesh = new THREE.Mesh(sheenGeometry(puddles), mat);
    mesh.name = 'puddleSheen';
    mesh.renderOrder = -0.4;
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.userData = { noCast: true, noMerge: true, dressing: true, wet: 0 };
    scene.add(mesh);
    return {
      mesh,
      update(/** @type {number} */ dt) {
        const raining = !!weather.isRaining?.();
        const goal = raining ? 1 : 0;
        const wet = /** @type {number} */ (mesh.userData.wet);
        const next = Math.abs(goal - wet) < 1e-3 ? goal : wet + (goal - wet) * Math.min(1, dt / (raining ? L.riseSec : L.dryTau));
        mesh.userData.wet = next;
        uniforms.uWet.value = sheenLevel(next) / L.sheen; // 0 dry .. 1 in the rain; the film's strength is SHEEN_LOOK.sheen, the ring rides the same wetness
        mesh.visible = next > 0;
        if (raining && !reducedMotion) uniforms.uT.value = (uniforms.uT.value + dt / L.ringSec) % 1;
      },
      dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); },
    };
  });
}
