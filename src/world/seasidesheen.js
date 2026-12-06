// SEA-1 (docs/beauty-backlog.md): the wet sand's sheen and the thin lace a
// little wave leaves behind it. The surf strip (render/waterdress.js) and the
// painted wrack lines (beachdress.js) were already there; this is only a
// fragment-shader patch on the existing 'wet-sand' mesh: 0 meshes, 0
// triangles, no textures, no random draws.
//
// Both effects MULTIPLY the sand's own colour, so dusk (which retints the
// vertex colours) and rain (which darkens the material) carry them along.
// The wave's period is the surf strip's (SEA_SWASH_S there). Low tier and
// reduced motion keep the one still picture (uSheenWave = 0).

export const SHEEN_PERIOD_S = 6.5;

// u is x moved by the same wandering edge as wetness() (seasidewet.js):
// the sand is soaked from about u 22.9 to the water.
const FRAG = /* glsl */`
{
  float z = vSheenAt.y;
  float u = vSheenAt.x + 0.32 * sin(z * 0.33 + 1.3) + 0.16 * sin(z * 0.91);
  float wave = sin(uSheenWave + z * 0.27);
  // long pools of shine lying along the shore, swelling as each wave goes by
  float pool = sheenNoise(vec2(u * 2.6, z * 0.6));
  float gloss = smoothstep(22.7, 23.5, u) * smoothstep(0.42, 0.78, pool) * (0.72 + 0.28 * wave);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(1.55, 1.9, 2.6), gloss);
  // two broken, wavy lines of left-behind foam; the nearer one slides and fades
  float wig = 0.09 * sin(z * 2.1) + 0.14 * (sheenNoise(vec2(z * 1.3, 4.0)) - 0.5);
  float a = (1.0 - smoothstep(0.02, 0.075, abs(u - (23.9 - 0.14 * wave) - wig))) * (0.65 + 0.35 * wave);
  float b = (1.0 - smoothstep(0.012, 0.05, abs(u - 23.3 + wig))) * (0.45 - 0.25 * wave);
  float lace = max(a, b) * smoothstep(0.28, 0.52, sheenNoise(vec2(z * 2.4, u * 5.0)));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(2.7, 2.9, 3.1), lace);
}
`;

const HEAD = /* glsl */`
uniform float uSheenWave;
varying vec2 vSheenAt;
float sheenHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
float sheenNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sheenHash(i), sheenHash(i + vec2(1.0, 0.0)), f.x),
             mix(sheenHash(i + vec2(0.0, 1.0)), sheenHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

/**
 * Patch the wet-sand mesh's material and, when it moves, hang the wave clock on
 * the sea handle's update (walk.js drives it with the area's other water).
 * @param {import('three').Mesh} mesh the 'wet-sand' band
 * @param {{ update(dt?: number): void }} sea the createWater handle
 * @param {{ quality?: string | { name?: string }, reducedMotion?: boolean }} opts
 */
export function addWetSheen(mesh, sea, { quality = 'high', reducedMotion = false } = {}) {
  const wave = { value: 0 };
  const low = (typeof quality === 'string' ? quality : quality?.name) === 'low';
  const base = /** @type {import('three').MeshStandardMaterial} */ (mesh.material);
  const copy = base.clone.bind(base);
  /** @param {import('three').MeshStandardMaterial} mat */
  const patch = (mat) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSheenWave = wave;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSheenAt;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSheenAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>${HEAD}`)
        .replace('#include <color_fragment>', `#include <color_fragment>${FRAG}`);
    };
    mat.customProgramCacheKey = () => 'seaside-wet-sheen';
    // Dusk and rain put a clone on the mesh, and a plain clone drops the patch.
    // (Cloned from the unpatched copier, so a clone of a clone keeps its own colour.)
    mat.clone = function clone() {
      const c = copy().copy(this);
      patch(c);
      return c;
    };
  };
  patch(base);
  mesh.userData.sheenWave = wave;
  if (low || reducedMotion) return;
  const update = sea.update.bind(sea);
  let elapsed = 0;
  sea.update = (dt = 0) => {
    update(dt);
    elapsed += dt;
    wave.value = ((elapsed / SHEEN_PERIOD_S) % 1) * Math.PI * 2;
  };
}
