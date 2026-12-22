// Skyreach, the FAR VIEW and the AIR (beauty pass). Made once a walk by skyreachlife.js, beside the rest of the place's life.
// Real places like this exist: seen from a high ridge above a sea of cloud, the far peaks stand up out of the cloud in layers, each range paler and bluer than
// the one in front (air scatters light, so distance is haze), their sunward faces warm and their lee faces cool; belts of mist lie between them;
// and slow cloud shadows slide over the land below the cloud deck.
//   * RANGES: three rings of peaks, 150 / 190 / 235 m from the middle of the two islands, each its own colour (atmospheric perspective baked into vertex colours,
//     because the fog of the place ends at 130 m and would otherwise wipe all three to one cream). One merged mesh, one draw call, no fog, no light.
//   * MIST: two soft belts of haze between the ranges (alpha fades to nothing at foot and top, warm on the sun side). One mesh that turns very slowly round the
//     place (clock-driven; held still under reduced motion). One draw call.
//   * CLOUD SHADOWS: soft dim patches sliding over the grass, the path and the cloud sea, in the materials' own shader (no mesh, no triangles).
// Seeded (hash01 only), scenery only: no collider, no light, nothing under the cat's feet that is not already there. LOW: one belt of mist and one shadow layer;
// LITE (no shadow pass) and the rungs below it: none of it.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './skyreachplan.js';

export const FAR = Object.freeze({
  centre: Object.freeze({ x: 20, z: 0 }), // the middle of the two islands
  segs: 128, // ridge samples round each ring
  rings: Object.freeze([
    // r: metres from the centre; top/low: the ridge's height range above the sea; base/lit/lee/snow: colours (near is bluer and deeper, far is pale)
    { r: 150, low: 10, top: 27, base: 0x6f86b8, lit: 0xa9bbdc, lee: 0x566fa6, snow: 0xf4f1ee, peaks: 17 },
    { r: 190, low: 13, top: 34, base: 0x93a6cf, lit: 0xc7d3ea, lee: 0x7f93c2, snow: 0xf7f3ee, peaks: 14 },
    { r: 235, low: 16, top: 40, base: 0xb8c4e0, lit: 0xdde4f2, lee: 0xa4b3d6, snow: 0xfaf6f0, peaks: 12 },
  ]),
  mistSegs: 64, // samples round each belt of mist
  mistSpeed: 0.004, // radians a second: the mist turns once in about half an hour
  sun: Object.freeze({ x: -36, z: -24 }), // the walk's sun (render/rig.js), horizontal part
  haze: 0xf1e6d2, // where a range's foot dissolves
  shadowLayers: 2,
  shadowStill: 41, // the clock a still (reduced motion) frame is drawn at
});

const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ k) => a.clone().lerp(b, k);

/** A ring's ridge: peaks of different heights and widths, each a rounded pyramid, over a low rolling base. Returns the height above the sea at each sample. @param {number} ring */
export function ridgeHeights(ring) {
  const R = FAR.rings[ring];
  const n = FAR.segs;
  const peaks = [];
  for (let k = 0; k < R.peaks; k++) {
    peaks.push({
      at: ((k + 0.15 + hash01(k, ring, 5) * 0.7) / R.peaks) * n,
      h: R.low + (R.top - R.low) * (0.35 + 0.65 * hash01(k, ring, 6) ** 1.3),
      w: n / R.peaks * (0.7 + 0.9 * hash01(k, ring, 7)),
    });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    let h = R.low * 0.55 + R.low * 0.25 * Math.sin(i * 0.37 + ring * 2);
    for (const p of peaks) {
      let d = Math.abs(i - p.at);
      d = Math.min(d, n - d); // round the ring
      if (d < p.w) h = Math.max(h, R.low * 0.4 + (p.h - R.low * 0.4) * (1 - d / p.w) ** 1.25);
    }
    out.push(h + (hash01(i, ring, 8) - 0.5) * R.low * 0.22); // a little broken rock on every slope
  }
  return out;
}

/** The three ranges as one geometry with vertex colours: each peak's sunward slope lit, its lee slope cool, snow near the tops, the foot dissolving into haze. */
export function rangesGeometry() {
  const n = FAR.segs;
  const sunAz = Math.atan2(FAR.sun.z, FAR.sun.x);
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const colr = [];
  /** @type {number[]} */ const idx = [];
  const haze = col(FAR.haze);
  FAR.rings.forEach((R, ring) => {
    const hs = ridgeHeights(ring);
    const base = col(R.base);
    const lit = col(R.lit);
    const lee = col(R.lee);
    const snow = col(R.snow);
    const first = pos.length / 3;
    // three rows: the foot (in the haze), the middle, the ridge
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const h = hs[i % n];
      const slope = hs[(i + 1) % n] - hs[(i + n - 1) % n]; // rising one way, falling the other
      // which way a face looks: with the ring turning anticlockwise (a growing), a rising slope faces back along it; the sun's bearing decides which is lit
      const toSun = Math.cos(a - sunAz);
      const facing = THREE.MathUtils.clamp(-slope * 0.09 * (toSun >= 0 ? -1 : 1) + toSun * 0.3, -1, 1);
      const face = mix(lee, lit, 0.5 + 0.5 * facing);
      const rows = [
        { y: -4, c: mix(base, haze, 0.8) },
        { y: h * 0.55, c: mix(base, face, 0.55 + 0.25 * (h / R.top)) },
        { y: h, c: mix(face, snow, THREE.MathUtils.smoothstep(h, R.top * 0.62, R.top * 0.95) * 0.9) },
      ];
      for (const row of rows) {
        pos.push(FAR.centre.x + Math.cos(a) * R.r, P.SEA_Y + row.y, FAR.centre.z + Math.sin(a) * R.r);
        colr.push(row.c.r, row.c.g, row.c.b);
      }
    }
    for (let i = 0; i < n; i++) {
      for (let r = 0; r < 2; r++) {
        const a = first + i * 3 + r;
        const b = first + (i + 1) * 3 + r;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  return g;
}

/** Two belts of mist, one in front of each of the two nearer ranges: a ring wall whose alpha is 0 at its foot and top and soft in between, with a billowy upper edge, warm on the sun side. Ring by ring, nearer first (LOW draws the first). */
export function mistGeometry() {
  const n = FAR.mistSegs;
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const colr = [];
  /** @type {number[]} */ const idx = [];
  const sunAz = Math.atan2(FAR.sun.z, FAR.sun.x);
  const cool = col(0xe9eef8);
  const warm = col(0xfff0d6);
  for (let ring = 0; ring < 2; ring++) {
    const R = FAR.rings[ring];
    const first = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const toSun = Math.max(0, Math.cos(a - sunAz));
      const c = mix(cool, warm, toSun * 0.8);
      const billow = 0.5 + 0.5 * Math.sin(i * 0.9 + ring * 3) * Math.sin(i * 0.23 + ring) + 0.35 * (hash01(i % n, ring, 31) - 0.5);
      const top = R.low * (0.55 + 0.7 * billow);
      const x = FAR.centre.x + Math.cos(a) * (R.r - 10);
      const z = FAR.centre.z + Math.sin(a) * (R.r - 10);
      for (const [y, al] of [[-4, 0], [top * 0.35, 0.78], [top * 0.8, 0.55], [top * 1.15, 0]]) {
        pos.push(x, P.SEA_Y + y, z);
        colr.push(c.r, c.g, c.b, al);
      }
    }
    for (let i = 0; i < n; i++) {
      for (let r = 0; r < 3; r++) {
        const p = first + i * 4 + r;
        const q = first + (i + 1) * 4 + r;
        idx.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4));
  g.setIndex(idx);
  return g;
}

// The cloud shadows: slow soft patches, written into the grass, path, pads and cloud sea's own shader. Two layers moving a little differently.
const SHADOW_VERT = `#include <begin_vertex>
  vSkyXZ = (modelMatrix * vec4(transformed, 1.0)).xz;`;
const SHADOW_FRAG = `#include <color_fragment>
  {
    vec2 q = vSkyXZ * 0.085;
    float t = uSkyT;
    float c = sin(q.x * 1.0 + t * 0.075 + sin(q.y * 0.9 + t * 0.021)) + sin(q.y * 1.3 - t * 0.055 + sin(q.x * 0.7 - t * 0.015)) + 0.8 * sin((q.x + q.y) * 0.8 + t * 0.06);
    #if SKY_SHADOW_LAYERS > 1
    c += 0.9 * sin(q.x * 1.9 - q.y * 0.6 - t * 0.032) * sin(q.y * 1.5 + t * 0.026);
    #endif
    float cloudK = smoothstep(0.2, 0.85, c * 0.5);
    float sh = 1.0 - 0.4 * cloudK;
    diffuseColor.rgb *= vec3(sh * 0.97, sh * 0.99, sh + (1.0 - sh) * 0.1);
    totalEmissiveRadiance *= sh;
  }`;

/** Put the cloud shadows into a material. Returns the shared clock uniform. @param {THREE.Material} mat @param {{ value: number }} clock @param {number} layers */
export function shadeWithClouds(mat, clock, layers) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer);
    shader.uniforms.uSkyT = clock;
    shader.defines = { ...(shader.defines || {}), SKY_SHADOW_LAYERS: layers };
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', SHADOW_VERT).replace('void main() {', 'varying vec2 vSkyXZ;\nvoid main() {');
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', SHADOW_FRAG).replace('void main() {', 'uniform float uSkyT;\nvarying vec2 vSkyXZ;\nvoid main() {');
  };
  const key = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => `${key.call(mat)}|skyshade${layers}`;
  mat.needsUpdate = true;
}

/** The far view for a walk. @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { shadows?: boolean, name?: string } | null }} ctx @returns {{ update: (clock: number) => void, dispose: () => void, meshes: THREE.Mesh[] }} */
export function createFarView(ctx) {
  const { scene, reducedMotion = false, tier = null } = ctx;
  const none = tier?.shadows === false; // the lite rung and below: nothing of this
  const half = tier?.name === 'low';
  const clock = { value: reducedMotion ? FAR.shadowStill : 0 };
  if (none) return { update() {}, dispose() {}, meshes: [] };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const ranges = new THREE.Mesh(rangesGeometry(), mat);
  ranges.name = 'skyreach:ranges';
  if (half) ranges.geometry.setDrawRange(0, Math.floor(((ranges.geometry.index?.count ?? 0) * 2) / 3)); // the two nearer ranges (ring by ring, nearest first)
  const mistMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const banks = new THREE.Mesh(mistGeometry(), mistMat);
  banks.name = 'skyreach:mist';
  if (half) banks.geometry.setDrawRange(0, Math.floor((banks.geometry.index?.count ?? 0) / 2)); // the nearer belt only
  for (const m of [ranges, banks]) { m.userData.noCast = true; m.frustumCulled = false; m.renderOrder = -1; scene.add(m); }
  banks.position.set(FAR.centre.x, 0, FAR.centre.z);
  banks.geometry.translate(-FAR.centre.x, 0, -FAR.centre.z);
  banks.renderOrder = 0; // after the ranges, so the mist lies over them
  const layers = half ? 1 : FAR.shadowLayers;
  /** @type {THREE.Material[]} */ const shaded = [];
  for (const name of ['skyreach:grass', 'skyreach:path', 'skyreach:pads', 'skyreach:sea']) {
    const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(name));
    if (m && !Array.isArray(m.material)) { shadeWithClouds(m.material, clock, layers); shaded.push(m.material); }
  }
  return {
    meshes: [ranges, banks],
    update(/** @type {number} */ t) {
      if (reducedMotion) return;
      clock.value = t;
      banks.rotation.y = -t * FAR.mistSpeed;
    },
    dispose() {
      for (const m of [ranges, banks]) { scene.remove(m); m.geometry.dispose(); }
      mat.dispose();
      mistMat.dispose();
    },
  };
}
