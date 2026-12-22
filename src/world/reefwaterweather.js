// =============================================================================
// THE REEF: BEAUTY PASS 8 ("water and weather": the sand the current has combed). Lives in the lazy story stage (made once a walk by reeflife.js).
// The biggest thing on the screen in this world is the seabed (half of every walk picture), and it was smooth cream with a net of light on it. Under real
// shallow water, sand is never smooth: the sway of the surface above combs it into WAVE RIPPLES, long crests that fork and wander, with a soft lit side and
// a shaded side to each, finer little ripples riding on the broad ones, and the odd pale shell grit caught in a trough. So this pass reshapes the surface
// of the existing seabed in its own fragment shader (the ground's caustic material, chained on): the surface normal is tilted by the ripple field and the
// colour follows it (crests a touch lighter, troughs a touch darker, zero mean so the overall brightness is the same as before).
// No new mesh, triangle, draw call, light or collider. The crest lines run across the way the water's swell runs and bend slowly with where you stand
// (a pure function of the world position, so the same place is always the same sand). Fades out at 34 m, before the pattern could shimmer.
// A weather mark rides on the same shader: while the clock runs, a slow broad swell of light passes over the crests (the sun through the moving surface);
// under reduced motion it holds on one pleasant still frame. Lite rung: nothing (the sand stays as it was). Low rung: one set of ripples, not two.
// Draws no random number and reads no clock.
// =============================================================================

/** The look of the combed sand (one place for the numbers; test/reef.contract.test.js reads it). */
export const SAND_RIPPLE = Object.freeze({ wave: 0.11, fine: 0.05, tilt: 0.55, shade: 0.085, reach: 34 });

/** @param {string} rung @returns {number} 0 none, 1 one set of ripples, 2 two sets */
export const rippleSets = (rung) => (rung === 'lite' ? 0 : rung === 'low' ? 1 : 2);

const GLSL = (/** @type {number} */ sets) => `
  float rwH(vec2 p, float t) {
    // the swell runs (0.8, 0.6) and the crest lines lean with where you stand
    vec2 q = p * 0.9;
    float bend = sin(q.x * 0.19 + 1.1) * 0.9 + sin(q.y * 0.15 - 0.6) * 0.8 + sin((q.x + q.y) * 0.07) * 1.2 + sin(q.x * 0.52 + q.y * 0.31) * 0.55 + sin(q.y * 0.61 - q.x * 0.23 + 1.7) * 0.45;
    float s = (q.x * 0.8 + q.y * 0.6) * (1.0 + 0.12 * sin(q.y * 0.21 + 0.7)) / ${SAND_RIPPLE.wave.toFixed(2)} + bend * 2.4;
    float fork = sin(dot(q, vec2(-0.6, 0.8)) * 0.31 + bend) ;
    s += fork * 1.3;
    float ph = fract(s / 6.28318);
    // an uneven ripple: a long gentle back and a short steep face
    float h = ph < 0.72 ? sin(ph / 0.72 * 3.14159) * 0.9 : -sin((ph - 0.72) / 0.28 * 3.14159) * 0.55;
    h = h - 0.17;
    return h;
  }
  float rwF(vec2 p) {
    float s = (p.x * 0.5 - p.y * 0.87) / ${SAND_RIPPLE.fine.toFixed(2)} + sin(p.y * 0.8) * 1.4 + sin(p.x * 0.6 + 2.0) * 1.1;
    return sin(s);
  }`;

/** Chain the combed-sand look onto the ground material (the caustic shader already on it). @param {import("three").Material} mat @param {{ rung?: string, reducedMotion?: boolean }} [o] */
export function combSand(mat, { rung = 'high', reducedMotion = false } = {}) {
  const sets = rippleSets(rung);
  if (!sets || mat.userData.sandCombed) return false;
  mat.userData.sandCombed = true;
  const prior = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey;
  const swell = { value: reducedMotion ? 1.3 : 0 };
  mat.userData.swellTime = swell;
  mat.onBeforeCompile = (/** @type {import("three").WebGLProgramParametersWithUniforms} */ sh, /** @type {import("three").WebGLRenderer} */ r) => {
    prior?.(sh, r);
    sh.uniforms.uRS = swell;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uRS;\n${GLSL(sets)}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float rwK = 1.0 - smoothstep(${(SAND_RIPPLE.reach * 0.5).toFixed(1)}, ${SAND_RIPPLE.reach.toFixed(1)}, length(vCW - cameraPosition));
      float rwFlat = 1.0 - smoothstep(0.55, 1.15, vCW.y); // (the dune crests are swept bare)
      rwK *= (0.35 + 0.65 * rwFlat) * (0.5 + 0.5 * smoothstep(-0.6, 0.7, sin(vCW.x * 0.21 + 1.0) * sin(vCW.z * 0.17 - 2.0) + 0.5 * sin(vCW.x * 0.07 + vCW.z * 0.09)));
      vec2 rwP = vCW.xz;
      float rwE = 0.045;
      float rwH0 = rwH(rwP, uRS);
      vec2 rwG = vec2(rwH(rwP + vec2(rwE, 0.0), uRS) - rwH0, rwH(rwP + vec2(0.0, rwE), uRS) - rwH0) / rwE;
      float rwFine = 0.0;
      ${sets > 1 ? `float rwF0 = rwF(rwP); rwFine = rwF0; rwG += vec2(rwF(rwP + vec2(rwE, 0.0)) - rwF0, rwF(rwP + vec2(0.0, rwE)) - rwF0) / rwE * 0.03;` : ''}
      vec3 rwN = (viewMatrix * vec4(-rwG.x * ${SAND_RIPPLE.tilt.toFixed(2)} * 0.28 * rwK, 0.0, -rwG.y * ${SAND_RIPPLE.tilt.toFixed(2)} * 0.28 * rwK, 0.0)).xyz;
      normal = normalize(normal + rwN);
      float rwSwell = 0.5 + 0.5 * sin(dot(rwP, vec2(0.6, -0.8)) * 0.22 + uRS * 0.5);
      float rwTone = (rwH0 * ${SAND_RIPPLE.shade.toFixed(3)} + rwFine * 0.012 + 0.07) * rwK;
      diffuseColor.rgb *= 1.0 + rwTone * (0.85 + 0.3 * rwSwell * step(0.0, rwH0));`);
  };
  mat.customProgramCacheKey = () => `${typeof key === 'function' ? key.call(mat) : 'reef-ground'}|ww${sets}`;
  mat.needsUpdate = true;
  return true;
}

/** The pass's life. @param {{ scene: import("three").Object3D, rung?: string, reducedMotion?: boolean }} o */
export function createReefWaterWeather({ scene, rung = 'high', reducedMotion = false }) {
  const ground = scene.getObjectByName('reef:ground');
  const on = !!ground && combSand(ground.material, { rung, reducedMotion });
  const swell = ground?.material?.userData?.swellTime ?? null;
  let clock = 0;
  return {
    on,
    sets: on ? rippleSets(rung) : 0,
    update(/** @type {number} */ dt) {
      clock += Math.max(0, dt);
      if (swell && !reducedMotion) swell.value = clock;
    },
    dispose() { if (ground?.material?.userData) ground.material.userData.sandCombed = false; },
  };
}
