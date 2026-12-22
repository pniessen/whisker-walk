// =============================================================================
// THE REEF: LIGHT AND COLOUR, the soft dark where things stand on the sand. No new mesh, no new draw call, no triangle: the seabed's own material learns a
// handful of round soft spots (a uniform list, the ground shader's own world position), one under each of the biggest coral clumps and rocks and under the spawn
// arch's two pillars. Under the thing and right at its foot the sand is 20% darker (and the moving net of light on it is 25% fainter); the dark fades out softly over the next half metre or so and is gone.
// It multiplies the sand's colour by ONE number in red, green and blue, so the sand keeps its own colour (never grey, mauve or olive). Because it is worked out per
// pixel from the real world position, it lies exactly on the dune (an earlier try with laid fans was half buried by the ground's coarse 3 m triangles).
// Seeded and fixed: the spots are the plan's own scatter (reefplan.js), no random number, no clock; nothing moves (reduced motion is the same still picture).
// The fog and the caustic light work after it, so the shade thins with distance like the sand does. Rungs: full 30 spots; LOW half; LITE none (no change at all).
// =============================================================================

import { Vector4 } from 'three';
import * as P from './reefplan.js';

export const SHADE = Object.freeze({ max: 30, dark: 0.2, reach: 2.05, hold: 1.15, net: 0.25, minSize: 0.55 });

/** The spots, biggest first: { x, z, r (where the dark is gone, metres), h (where it starts to fade: the foot) }. */
export function shadeSpots() {
  const out = P.scatterCoral()
    .filter((k) => k.s >= SHADE.minSize)
    .sort((a, b) => b.s - a.s || a.x - b.x)
    .map((k) => ({ x: k.x, z: k.z, r: k.s * SHADE.reach, h: k.s * SHADE.hold }));
  for (const sx of [-1, 1]) out.push({ x: P.ARCH.x + (sx * P.ARCH.w) / 2, z: P.ARCH.z, r: 1.8, h: 0.9 });
  return out.slice(0, SHADE.max);
}

/** The spots one rung keeps ('full' all, 'half' every other one, 'none' none). */
export const spotsFor = (/** @type {string} */ rung) => (rung === 'none' ? [] : rung === 'half' ? shadeSpots().filter((_, i) => i % 2 === 0) : shadeSpots());

/** Teaches the seabed's material (made by reefparts.js's causticGround) the spots. Returns how many it took; with none it changes nothing. */
export function applyReefShade(/** @type {import('three').MeshStandardMaterial | undefined} */ mat, /** @type {string} */ rung = 'full') {
  const spots = spotsFor(rung);
  if (!mat || !spots.length) return 0;
  const n = spots.length;
  const list = spots.map((s) => new Vector4(s.x, s.z, s.r, s.h));
  const before = mat.onBeforeCompile;
  const on = { value: 1 }; // (1; a picture page sets 0 to show the sand without it)
  mat.onBeforeCompile = (/** @type {import('three').WebGLProgramParametersWithUniforms} */ sh, /** @type {import('three').WebGLRenderer} */ renderer) => {
    before?.call(mat, sh, renderer);
    sh.uniforms.uShade = { value: list };
    sh.uniforms.uShadeOn = on;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec4 uShade[${n}];\nuniform float uShadeOn;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float reefSw = 0.0;
      for (int i = 0; i < ${n}; i++) {
        float d = length(vCW.xz - uShade[i].xy);
        reefSw = max(reefSw, 1.0 - smoothstep(uShade[i].w, uShade[i].z, d)) * uShadeOn;
      }
      diffuseColor.rgb *= 1.0 - ${SHADE.dark.toFixed(2)} * reefSw;`)
      .replace('#include <lights_fragment_begin>', `totalEmissiveRadiance *= 1.0 - ${SHADE.net.toFixed(2)} * reefSw; // (the rock stands in the light's way: the bright net fades in its shade too)
      #include <lights_fragment_begin>`);
  };
  const key = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${key ? key() : ''}+shade${n}`;
  mat.userData.reefShade = n; mat.userData.reefShadeOn = on;
  mat.needsUpdate = true;
  return n;
}
