// =============================================================================
// THE COBBLES' CHARACTER (Market beauty pass, MKT-1). Shader work on the ground's own material: no triangle, mesh,
// draw, collider or keep-out is added. Over the one tiled cobble texture it paints
//   * warmer and cooler stones in broad patches (smooth value noise, a few metres across), a darker worn lane
//     from each stall's front toward the fountain where feet go, and lighter swept ground round the paved ring;
//   * a few child-chalk marks (a hopscotch, a paw, an arrow; no words): pale strokes with a grainy break-up,
//     drawn from distance functions in the fragment, so they cost no geometry at all;
//   * three shallow puddles, near the fountain and the fish stall: darker, with a soft sky tint and a glossier
//     finish. On the low tier a puddle is only a flat darker patch; under reduced motion its sheen is still.
// Every place is a fixed number (puddle turns come from hash01): the build draws nothing at random.
// The tone, cloud and season of marketreact.js (addSquareLife) still apply on top of all of it.
// =============================================================================
import { STALLS, FOUNTAIN, fromStall } from './marketplan.js';
import { hash01 } from './warehouselook.js';

// Chalk marks: x, z, yaw (rad), r (the mark's reach, m), colour. Each sits on free cobbles, 0.9 m and more from every solid
// and out of every treat stall's watch zone and hide (test/market.test.js checks the reach, not just the centre).
export const COBBLE_CHALK = Object.freeze([
  Object.freeze({ kind: 'hop', x: 2.0, z: 8.5, yaw: 0.5, r: 1.5, color: [0.95, 0.95, 0.9] }),
  Object.freeze({ kind: 'paw', x: -10.5, z: -3.5, yaw: 0.4, r: 0.45, color: [0.96, 0.66, 0.76] }),
  Object.freeze({ kind: 'arrow', x: 6.0, z: -4.5, yaw: Math.atan2(4.5, -6), r: 0.75, color: [0.7, 0.86, 0.93] }),
]);

// Puddles: x, z and the two radii (m), turned by hash01.
export const COBBLE_PUDDLES = Object.freeze([
  [-6.0, -1.5, 1.0, 0.65], // west of the fountain
  [6.5, -2.5, 0.95, 0.6], // east of the fountain
  [-11.0, 6.5, 0.9, 0.6], // beside the fish stall
].map(([x, z, rx, rz], i) => Object.freeze({ x, z, rx, rz, yaw: hash01(i, 3, 91) * Math.PI })));

const LANE_FROM = 1.3; // m out from a counter's front
const LANE_TO = 6.4; // m from the fountain's middle, where the paved ring begins
// the worn lanes: from in front of each stall toward the fountain
export const COBBLE_LANES = Object.freeze(STALLS.filter((s) => s.w > 0).map((s) => {
  const a = fromStall(s, 0, s.d / 2 + LANE_FROM);
  const dx = FOUNTAIN.x - a.x;
  const dz = FOUNTAIN.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  const k = Math.max(0, len - LANE_TO) / len;
  return Object.freeze({ ax: a.x, az: a.z, bx: a.x + dx * k, bz: a.z + dz * k });
}));

const f = (/** @type {number} */ n) => n.toFixed(3);
const v2 = (/** @type {number} */ x, /** @type {number} */ z) => `vec2(${f(x)}, ${f(z)})`;

const HEAD = /* glsl */`
uniform float uCbOn;
uniform float uCbR;
float cbPud = 0.0;
float cbH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
float cbN(vec2 p) {
  vec2 i = floor(p);
  vec2 q = fract(p);
  q = q * q * (3.0 - 2.0 * q);
  return mix(mix(cbH(i), cbH(i + vec2(1.0, 0.0)), q.x), mix(cbH(i + vec2(0.0, 1.0)), cbH(i + vec2(1.0, 1.0)), q.x), q.y);
}
vec2 cbLoc(vec2 p, vec2 c, float yaw) {
  vec2 d = p - c;
  float s = sin(yaw);
  float k = cos(yaw);
  return vec2(k * d.x + s * d.y, -s * d.x + k * d.y);
}
float cbBox(vec2 p, vec2 h) {
  vec2 q = abs(p) - h;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float cbSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0));
}
float cbStroke(float d, float w) { return 1.0 - smoothstep(w * 0.55, w, d); }
float cbHop(vec2 p) {
  float s = 0.45;
  float d = 1e3;
  for (int i = 0; i < 5; i++) {
    float hw = (i % 2 == 0) ? s * 0.5 : s;
    vec2 c = vec2((float(i) - 2.0) * s, 0.0);
    d = min(d, abs(cbBox(p - c, vec2(s * 0.5, hw))));
    if (i % 2 == 1) d = min(d, cbSeg(p, c - vec2(s * 0.5, 0.0), c + vec2(s * 0.5, 0.0)));
  }
  return cbStroke(d, 0.045);
}
float cbPaw(vec2 p) {
  float pad = length((p - vec2(0.0, -0.04)) / vec2(0.16, 0.13));
  float t = min(min(length(p - vec2(-0.17, 0.15)), length(p - vec2(-0.06, 0.24))), min(length(p - vec2(0.06, 0.24)), length(p - vec2(0.17, 0.15))));
  return max(1.0 - smoothstep(0.85, 1.0, pad), 1.0 - smoothstep(0.065, 0.085, t));
}
float cbArrow(vec2 p) {
  float d = min(cbSeg(p, vec2(-0.6, 0.0), vec2(0.6, 0.0)), min(cbSeg(p, vec2(0.6, 0.0), vec2(0.35, 0.2)), cbSeg(p, vec2(0.6, 0.0), vec2(0.35, -0.2))));
  return cbStroke(d, 0.05);
}
`;

/** The fragment's colour chunk: the patches, the lanes, the chalk and the puddles' darkening. */
function colourChunk() {
  const lanes = COBBLE_LANES.map((l) => `    ${v2(l.ax, l.az)}, ${v2(l.bx, l.bz)}`);
  const chalk = COBBLE_CHALK.map((c) => {
    const fn = c.kind === 'hop' ? 'cbHop' : c.kind === 'paw' ? 'cbPaw' : 'cbArrow';
    const rgb = c.color.map(f).join(', ');
    return `  m = ${fn}(cbLoc(wp, ${v2(c.x, c.z)}, ${f(c.yaw)})) * (1.0 - smoothstep(${f(c.r)}, ${f(c.r + 0.3)}, length(wp - ${v2(c.x, c.z)})));
  c = mix(c, vec3(${rgb}), m * grain * 0.62);`;
  });
  const puddles = COBBLE_PUDDLES.map((p) => `  e = length(cbLoc(wp, ${v2(p.x, p.z)}, ${f(p.yaw)}) / ${v2(p.rx, p.rz)}) + edge;
  cbPud = max(cbPud, 1.0 - smoothstep(0.78, 1.0, e));`);
  const n = COBBLE_LANES.length;
  return `if (uCbOn > 0.0 && vCbW.y < 0.03) {
  vec2 wp = vCbW.xz;
  vec3 c = diffuseColor.rgb;
  // warmer and cooler stones, patch by patch, and a softer tone from stone to stone
  float n = cbN(wp * 0.21) * 0.65 + cbN(wp * 0.63 + 7.0) * 0.35;
  c *= mix(vec3(1.07, 1.01, 0.91), vec3(0.92, 0.98, 1.07), smoothstep(0.25, 0.75, n));
  c *= 0.95 + 0.1 * cbN(wp * 1.7);
  // lighter, swept ground round the paved ring
  float fd = length(wp - ${v2(FOUNTAIN.x, FOUNTAIN.z)});
  c *= 1.0 + 0.08 * smoothstep(5.2, 6.4, fd) * (1.0 - smoothstep(7.5, 10.5, fd));
  // the worn lanes: darker and a touch greyer where feet go
  const vec2 lane[${n * 2}] = vec2[${n * 2}](
${lanes.join(',\n')});
  float wear = 0.0;
  for (int i = 0; i < ${n}; i++) wear = max(wear, 1.0 - smoothstep(0.25, 0.95, cbSeg(wp, lane[i * 2], lane[i * 2 + 1])));
  c = mix(c, c * vec3(0.82, 0.81, 0.82), wear * (0.55 + 0.45 * cbN(wp * 2.3)));
  // child chalk, scuffed by the grain of the stones
  float grain = 0.4 + 0.6 * cbN(wp * 48.0);
  float m = 0.0;
${chalk.join('\n')}
  // puddles
  float e = 0.0;
  float edge = (cbN(wp * 2.6) - 0.5) * 0.3;
${puddles.join('\n')}
  c *= 1.0 - 0.5 * cbPud;
  c = mix(c, c * vec3(0.8, 0.93, 1.15), cbPud * 0.7);
  diffuseColor.rgb = c;
}`;
}

// What a puddle adds beyond the dark: a glossier finish and a soft sky tint with a slow shimmer (not on the low tier)
const sheenChunk = (/** @type {boolean} */ still) => `if (cbPud > 0.0) {
  float sh = ${still ? '0.5' : '0.5 + 0.5 * sin(uCbR * 0.7 + vCbW.x * 1.9 + vCbW.z * 1.3)'};
  totalEmissiveRadiance += vec3(0.26, 0.36, 0.5) * cbPud * uCbOn * (0.1 + 0.07 * sh);
}`;

/**
 * Patch the cobbles' material (after addSquareLife has patched it). Hangs the on/off switch on
 * material.userData.cobbles.on (a picture page turns it off for a "before"); the sheen's clock is the square's own
 * react.uMkR, which the life freezes under reduced motion.
 * @param {import('three').Material} material the ground's material
 * @param {{ uMkR: { value: number } }} react
 * @param {{ quality?: string | { name?: string }, reducedMotion?: boolean }} [opts] the walk's water options (quality, reducedMotion)
 */
export function addCobbleWear(material, react, { quality = 'high', reducedMotion = false } = {}) {
  const low = (typeof quality === 'string' ? quality : quality?.name) === 'low';
  const on = { value: 1 };
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey;
  material.userData.cobbles = { on, sheen: !low, still: reducedMotion };
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.uniforms.uCbOn = on;
    shader.uniforms.uCbR = react.uMkR;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCbW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCbW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vCbW;${HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${colourChunk()}`);
    if (!low) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.2, cbPud * uCbOn);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${sheenChunk(reducedMotion)}`);
    }
  };
  material.customProgramCacheKey = () => `${prevKey ? prevKey.call(material) : ''}|market-cobbles-v1-${low ? 'low' : reducedMotion ? 'still' : 'high'}`;
}
