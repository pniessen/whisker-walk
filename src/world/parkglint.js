import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './hashmath.js';

// City Park beauty round (docs/beauty-backlog.md, PRK-3): a slow sparkle on the Park's two waters, the duck pond and the
// fountain's basin, the way the Docks canal got its glints (docksbeauty.js). ONE merged mesh (parkGlint) of small soft
// two-triangle diamonds lying flat on the water, added over the water (additive,
// noCast, no depth write). Each star fades up and down on its own slow clock, so the sparkle drifts about the surface rather
// than blinking in step; reduced motion holds the clock at one fixed moment (the stars stay, they do not move).
// It is small, sparse and warm on purpose: the fountain's water has its specular turned down to a third (parkfountain.js
// FOUNTAIN_WATER) because a bright reflection once bloomed white from a low camera, so the strongest vertex here stays well
// under the bloom threshold and nothing touches that material. The scatter is a fixed hash01 draw (no Math.random), so every
// walk and both co-walkers see the same glints. A day look: render/dusk.js hides anything flagged dayOnly, and the low tier
// builds half as many.

export const GLINT_POND = Object.freeze({ x: -14, z: 2, rMin: 0.8, rMax: 6.0, y: 0.06, count: 34 }); // the pond is r 7 at y 0.02
export const GLINT_BASIN = Object.freeze({ x: 0, z: 20, rMin: 0.95, rMax: 2.0, y: 0.635, count: 16 }); // BASIN_WATER r 2.29, top 0.62
export const GLINT = Object.freeze({
  size: Object.freeze({ min: 0.1, max: 0.24 }), // a star's long half-axis, metres
  strength: 0.42, // the vertex colour at a star's centre at full twinkle: bloom starts at 1.1
  warm: Object.freeze([1.0, 0.93, 0.75]),
  frozen: 0.37, // the clock's fixed moment under reduced motion
  period: Object.freeze({ min: 3.5, max: 8 }), // seconds per twinkle
});
export const GLINT_TRIS = 2; // a diamond: the Park sits 17 triangles under its 40k row with the most holiday decor on
const SHADER_KEY = 'park-glint-v1';

/** The stars of one water disc: centre, half-axes, yaw, phase and rate. Same on every call. */
export function glintSpots(/** @type {{ x: number, z: number, rMin: number, rMax: number, y: number, count: number }} */ w, /** @type {number} */ salt, /** @type {number} */ count = w.count) {
  /** @type {{ x: number, y: number, z: number, hx: number, hz: number, yaw: number, phase: number, rate: number }[]} */ const out = [];
  for (let i = 0; i < count; i++) {
    const h = (/** @type {number} */ s) => hash01(i * 1.7 + salt, w.x + w.z, 800 + s);
    // an even spread over the annulus: the radius by area, the angle by the golden turn plus a little jitter
    const t = (i + 0.5 + (h(1) - 0.5) * 0.7) / count;
    const r = Math.sqrt(w.rMin * w.rMin + t * (w.rMax * w.rMax - w.rMin * w.rMin));
    const a = i * 2.39996 + h(2) * 0.6;
    const hx = GLINT.size.min + (GLINT.size.max - GLINT.size.min) * h(3) * h(3);
    out.push({ x: w.x + Math.cos(a) * r, y: w.y, z: w.z + Math.sin(a) * r, hx, hz: hx * (0.3 + 0.15 * h(4)), yaw: h(5) * Math.PI,
      phase: h(6) * Math.PI * 2, rate: (Math.PI * 2) / (GLINT.period.min + (GLINT.period.max - GLINT.period.min) * h(7)) });
  }
  return out;
}

/** Every glint for a tier: the pond's then the basin's; the low tier keeps half of each. */
export function parkGlints(/** @type {{ name?: string } | undefined} */ tier) {
  const low = tier?.name === 'low';
  return [...glintSpots(GLINT_POND, 11, low ? GLINT_POND.count / 2 : GLINT_POND.count), ...glintSpots(GLINT_BASIN, 29, low ? GLINT_BASIN.count / 2 : GLINT_BASIN.count)];
}

// The twinkle: 0 most of the time, a soft rise to 1 and back (sin^3 of the rising half), per star, from one clock.
const patch = (/** @type {{ uniforms: Record<string, unknown>, vertexShader: string }} */ shader, /** @type {{ uGlintTime: { value: number } }} */ uniforms) => {
  shader.uniforms.uGlintTime = uniforms.uGlintTime;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 aGlint;\nuniform float uGlintTime;')
    .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\n{ float s = max(0.0, sin(aGlint.x + uGlintTime * aGlint.y)); vColor.rgb *= s * s * s; }\n#endif');
};

// Called once from build(). `tier` is the walk's quality record (undefined in a bare build: the high-tier look);
// `reducedMotion` freezes the clock. Returns the mesh.
export function addParkGlint(/** @type {THREE.Scene} */ scene, /** @type {{ name?: string } | undefined} */ tier, /** @type {boolean} */ reducedMotion = false) {
  const spots = parkGlints(tier);
  const pos = new Float32Array(spots.length * 4 * 3), col = new Float32Array(spots.length * 4 * 3), gl = new Float32Array(spots.length * 4 * 2);
  /** @type {number[]} */ const index = [];
  const [wr, wg, wb] = GLINT.warm;
  spots.forEach((s, n) => {
    const b = n * 4, c = Math.cos(s.yaw), si = Math.sin(s.yaw);
    const put = (/** @type {number} */ v, /** @type {number} */ lx, /** @type {number} */ lz) => {
      const k = GLINT.strength;
      pos.set([s.x + lx * c - lz * si, s.y, s.z + lx * si + lz * c], v * 3);
      col.set([wr * k, wg * k, wb * k], v * 3);
      gl.set([s.phase, s.rate], v * 2);
    };
    put(b, s.hx, 0); put(b + 1, 0, s.hz); put(b + 2, -s.hx, 0); put(b + 3, 0, -s.hz);
    index.push(b, b + 1, b + 3, b + 1, b + 2, b + 3);
  });
  return withLocalUuids('park-glint', () => {
    const uniforms = { uGlintTime: { value: /** @type {number} */ (GLINT.frozen) } };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aGlint', new THREE.BufferAttribute(gl, 2));
    geo.setIndex(index);
    geo.computeBoundingSphere();
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
    mat.onBeforeCompile = (shader) => patch(shader, uniforms);
    mat.customProgramCacheKey = () => SHADER_KEY;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'parkGlint';
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false; // the two waters are far apart and the mesh is tiny
    mesh.userData = { noCast: true, noMerge: true, dressing: true, dayOnly: true, glint: uniforms };
    // wrapped well before float precision matters (parkfountain.js does the same)
    if (!reducedMotion) mesh.onBeforeRender = () => { uniforms.uGlintTime.value = (performance.now() / 1000) % 3600; };
    scene.add(mesh);
    return mesh;
  });
}
