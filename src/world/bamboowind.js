// Bamboo Mist beauty pass: wind and motion. A breeze, never a storm: the grove's tall things lean and spring back in slow gusts that travel across the place (from the south-west, one gust about every
// ten seconds), the leafy crowns flutter a little more than the stalks that carry them, the bark rings ride with their culms, and the reeds nod. All of it is a small vertex sway in the shader of the meshes that
// ALREADY stand there (the culms and the bark rings, the leaf sprays and crowns, the reeds): no new triangle, no new draw call, no collider moved (the sway is nil near the ground, where the colliders and
// the cat are), no light. The clock is the life's own dt, summed; under reduced motion it never runs and the grove holds one gently leaning frame. LOW sways the crowns and the stalks and leaves the reeds;
// LITE (the bare rung) changes nothing at all. Part of the lazy stage (bamboostageb.js wraps the life hook). No random number.
import * as THREE from 'three';

/** Which meshes sway and how: `amp` metres at 10 m up (grows with the square of height), `from` the height the sway starts, `flutter` the extra shiver of hanging leaves, `speed` a multiplier on the gust's pace. */
export const WIND = Object.freeze({
  meshes: Object.freeze({
    'bamboo:culms': { amp: 0.3, from: 1.0, flutter: 0, speed: 1, crown: false, lin: true },
    'bamboo-rb:bark': { amp: 0.3, from: 1.0, flutter: 0, speed: 1, crown: false, lin: true },
    'bamboo-bp:culms': { amp: 0.3, from: 1.0, flutter: 0, speed: 1, crown: false, lin: true },
    'bamboo-bp:leaves': { amp: 0.3, from: 1.0, flutter: 0.05, speed: 1, crown: true, lin: true },
    'bamboo:leaves': { amp: 0.3, from: 1.0, flutter: 0.04, speed: 1, crown: true, lin: true },
    'bamboo:reeds': { amp: 0.09, from: 0.15, flutter: 0, speed: 1.6, crown: false, lin: false },
  }),
  /** Meshes the LOW rung leaves still. */
  lowStill: Object.freeze(['bamboo:reeds']),
  /** The still frame's clock (a gust half-way through its lean). */
  stillT: 7.5,
  /** Direction the gusts travel (unit, x and z): from the south-west towards the north-east. */
  dir: Object.freeze([0.8, -0.6]),
});

/** The sway's offset, in metres, for a point at height `y` at (x, z) at time `T` (the shader does the same sums; a test reads this one). */
export function swayAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y, /** @type {number} */ T, /** @type {{ amp: number, from: number, speed: number, lin: boolean }} */ o) {
  const k = Math.max(0, y - o.from) / 10, bend = (o.lin ? k : k * k) * o.amp, ph = (x * WIND.dir[0] + z * WIND.dir[1]) * 0.1, t = T * o.speed;
  const g = 0.45 + 0.55 * Math.sin(t * 0.6 - ph) * Math.sin(t * 0.23 - ph * 0.4 + 1) + 0.2 * Math.sin(t * 1.7 - ph * 2.5);
  return { dx: WIND.dir[0] * bend * g, dz: WIND.dir[1] * bend * g };
}

/** Clones `mat` with the sway in its vertex shader. `u` holds the shared clock. */
function swayMaterial(/** @type {THREE.Material} */ mat, /** @type {typeof WIND.meshes[keyof typeof WIND.meshes]} */ o, /** @type {{ value: number }} */ u) {
  const m = mat.clone();
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWindT = u;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uWindT;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float t = uWindT * ${o.speed.toFixed(2)};
  float k = max(transformed.y - ${o.from.toFixed(2)}, 0.0) / 10.0;
  float bend = ${o.lin ? 'k' : 'k * k'} * ${o.amp.toFixed(3)};
  float ph = (transformed.x * ${WIND.dir[0].toFixed(2)} + transformed.z * ${WIND.dir[1].toFixed(2)}) * 0.1;
  float g = 0.45 + 0.55 * sin(t * 0.6 - ph) * sin(t * 0.23 - ph * 0.4 + 1.0) + 0.2 * sin(t * 1.7 - ph * 2.5);
  transformed.x += ${WIND.dir[0].toFixed(2)} * bend * g;
  transformed.z += ${WIND.dir[1].toFixed(2)} * bend * g;
  ${o.flutter > 0 ? `float fl = ${o.flutter.toFixed(3)} * smoothstep(1.0, 4.0, transformed.y);
  transformed.x += fl * sin(uWindT * 2.3 + transformed.x * 3.1 + transformed.z * 2.3);
  transformed.z += fl * sin(uWindT * 1.9 + transformed.z * 3.7 + transformed.y * 1.3);
  transformed.y += fl * 0.5 * sin(uWindT * 2.7 + transformed.x * 2.1 + transformed.y * 1.7);` : ''}
}`);
  };
  m.customProgramCacheKey = () => `bamboo-wind-${o.lin ? 'l' : 'q'}${o.amp}-${o.from}-${o.flutter}-${o.speed}`;
  return m;
}

/** Puts the sway on the standing meshes in `scene`. `level` is the tier's share (1 all, 0.5 LOW, 0 LITE: nothing). Returns { update(dt), count, dispose() }. */
export function createWind(/** @type {THREE.Object3D} */ scene, /** @type {number} */ level, /** @type {boolean} */ still) {
  /** @type {{ value: number }} */ const u = { value: WIND.stillT };
  /** @type {THREE.Material[]} */ const made = [];
  if (level > 0) {
    for (const o of [...scene.children]) {
      const spec = /** @type {Record<string, typeof WIND.meshes[keyof typeof WIND.meshes]>} */ (WIND.meshes)[o.name];
      if (!spec || !(/** @type {THREE.Mesh} */ (o)).isMesh) continue;
      if (level < 1 && WIND.lowStill.includes(o.name)) continue;
      const mesh = /** @type {THREE.Mesh} */ (o);
      if (Array.isArray(mesh.material)) continue;
      const m = swayMaterial(mesh.material, spec, u);
      mesh.material = m; made.push(m);
    }
  }
  /** @type {number} */ let T = WIND.stillT;
  return {
    count: made.length,
    /** The clock now (a test reads it). */
    time: () => u.value,
    update(/** @type {number} */ dt) { if (still || !made.length || !(dt > 0)) return; T += Math.min(dt, 0.1); u.value = T; },
    dispose() { for (const m of made) m.dispose(); },
  };
}
