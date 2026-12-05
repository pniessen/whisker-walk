// =============================================================================
// LIGHTHOUSE POINT: THE SUN'S PATH AND THE WHITECAPS (beauty backlog LGT-1). A patch on the two seas' own water material:
// no mesh, no triangle, no texture, no draw call. It adds
//   THE SUN PATH: a band of broken gold flecks on the water between her camera and the low sun (the direction the sky's
//   sun glow stands in), so it follows her as a real reflection does;
//   WHITECAPS: short ragged white crests on the open water, well out from the shore (the shore's foam rows are
//   lighthousealive.js's), each coming and going on its own beat.
// Colour on flat water only: nothing here looks solid or covers anything. Every number comes from the shader's own seeded
// hash (no random stream is drawn from). Reduced motion holds the clock still, so both are shown, unmoving. The low water
// tier draws the path alone, and its clock stands still. The weather (lighthouseweather.js) calls `weather(state)`.
// =============================================================================

// the way to the low sun over the ground: render/rig.js SUN_POSITION's x and z (the sky's glow stands there too)
export const SHINE_SUN = Object.freeze({ x: -36, z: -24 });
export const SHINE_SEED = 0.317;
const KEY = 'whisker-water-lhshine';

const DECL = `
uniform float uShineT;
uniform float uShinePath;
uniform float uShineCap;
uniform float uShineShore;
uniform vec3 uShineGold;
uniform vec3 uShineFoam;
varying vec3 vShineW;
float shineHash(vec2 p) {
  p = fract(p * vec2(0.1234, 0.4567) + ${SHINE_SEED});
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}`;

const PATH = `
{
  vec2 sunDir = normalize(vec2(${SHINE_SUN.x.toFixed(1)}, ${SHINE_SUN.z.toFixed(1)}));
  vec2 side = vec2(-sunDir.y, sunDir.x);
  vec2 rel = vShineW.xz - cameraPosition.xz;
  float along = dot(rel, sunDir);
  float across = dot(rel, side);
  float wide = 2.0 + max(along, 0.0) * 0.17;
  float band = exp(-(across * across) / (wide * wide)) * smoothstep(4.0, 18.0, along);
  vec2 q = vec2(dot(vShineW.xz, sunDir) / 0.55, dot(vShineW.xz, side) / 1.5);
  q.y += shineHash(vec2(floor(q.x), 5.0)) + 0.35 * sin(q.x * 2.1); // (each row slid and bent, so no grid shows)
  q.x += 0.3 * sin(q.y * 2.7);
  vec2 cell = floor(q);
  float h = shineHash(cell);
  float twinkle = 0.5 + 0.5 * sin(uShineT * (1.4 + 2.2 * shineHash(cell + 7.0)) + h * 6.283);
  vec2 off = vec2(shineHash(cell + 3.0), shineHash(cell + 13.0)) - 0.5;
  float dash = smoothstep(0.5, 0.12, length((fract(q) - 0.5 - off * 0.4) * vec2(1.6, 0.9) * (0.8 + 1.1 * fract(h * 17.0))));
  float fleck = step(0.55, h) * dash * (0.35 + 1.3 * twinkle * twinkle * twinkle);
  fleck = mix(0.12, fleck, clamp(1.3 - max(fwidth(q.x), fwidth(q.y)), 0.0, 1.0)); // (far off, flecks smaller than a pixel become their average)
  outgoingLight += uShineGold * (band * (0.1 + fleck) * uShinePath);
}`;

const CAPS = `
{
  vec2 g = vShineW.xz / vec2(5.0, 7.0);
  vec2 cell = floor(g);
  float h = shineHash(cell + 31.0);
  float beat = fract(uShineT / (7.0 + 5.0 * shineHash(cell + 53.0)) + shineHash(cell + 71.0));
  float life = sin(3.14159 * clamp(beat / 0.5, 0.0, 1.0));
  vec2 mid = vec2(0.3 + 0.4 * shineHash(cell + 11.0), 0.3 + 0.4 * shineHash(cell + 23.0));
  vec2 d = (fract(g) - mid) * vec2(5.0, 7.0);
  d.x += 0.12 * sin(d.y * 4.0 + h * 40.0) - 0.12 * d.y * d.y; // (a ragged, bent crest, lying along the shore)
  float len = length(d / vec2(0.42 + 0.3 * beat, 0.8 + 1.5 * life));
  float open = smoothstep(7.0, 13.0, abs(vShineW.x - uShineShore));
  float cap = step(0.55, h) * life * open * smoothstep(1.0, 0.35, len) * (0.7 + 0.3 * sin(d.y * 11.0 + h * 20.0));
  outgoingLight = mix(outgoingLight, uShineFoam, clamp(cap * uShineCap, 0.0, 0.9));
}`;

/** Patches one sea's handle (render/water.js createWater). `shoreX` is its landward edge, `tone` and `night` lighthouseday.js's. */
export function addSeaShine(handle, /** @type {{ shoreX: number, tone?: number[], night?: number, reducedMotion?: boolean }} */ { shoreX, tone = [1, 1, 1], night = 0, reducedMotion = false }) {
  const { material } = handle;
  const low = handle.tier === 'low';
  const day = 1 - 0.7 * night;
  const base = { path: 0.62 * day, cap: low ? 0 : 0.85 };
  const uniforms = {
    uShineT: { value: 3.7 },
    uShinePath: { value: base.path },
    uShineCap: { value: base.cap },
    uShineShore: { value: shoreX },
    uShineGold: { value: [1.0 * tone[0], 0.66 * tone[1], 0.28 * tone[2]] },
    uShineFoam: { value: [0.72 * day * tone[0], 0.74 * day * tone[1], 0.76 * day * tone[2]] },
  };
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vShineW;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShineW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${DECL}\nvoid main() {`)
      .replace('#include <opaque_fragment>', `${low ? '' : CAPS}${PATH}\n#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `${KEY}-${low ? 'low' : 'high'}`;
  if (!reducedMotion && !low) {
    const update = handle.update;
    handle.update = (dt = 0) => { update.call(handle, dt); uniforms.uShineT.value += dt; };
  }
  handle.shine = {
    uniforms,
    /** a storm or fog takes the sun's path away; a storm whips up more white water */
    weather({ storm = 0, fog = 0 }) {
      uniforms.uShinePath.value = base.path * Math.max(0, 1 - storm) * (1 - 0.8 * fog);
      uniforms.uShineCap.value = base.cap * (1 + 0.5 * storm) * (1 - 0.5 * fog);
    },
  };
  return handle;
}
