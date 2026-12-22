// LAKE AND FEN AT DUSK: THE TURF (a beauty pass, the ground's surface). The lawn was one flat green with a sandy rim and a bluer fen. This adds the ground's own texture in the lawn's fragment shader: no triangle,
// no draw, no light, no collider, no clock (the ground does not move, so reduced motion shows the same frame). What it paints, all from world position so nothing repeats or slides:
//   * the turf: clumps and blade grain, patches of clover-yellow, moss-green and dry straw, dark gaps between tussocks, brown leaf and needle litter in the thin places;
//   * the worn trail edges: packed earth that breaks up raggedly into the turf, with grit, along every trail (the trail's own soft edge lies over it);
//   * the lake shore: a wet dark band at the waterline, then pale grit and round pebbles in the sand;
//   * the fen: black peat mud between the tussocks, wet and glossy round every pool, straw-coloured dead sedge, damp moss;
//   * trodden bare earth round the fire.
// The fine grain fades with distance (no shimmer). LOW keeps the big shapes and drops the fine grain; LITE (bare, rung 7+) leaves the lawn as it was.
// Part of the lazy stage (lakefenstageb.js chains addGround, lakefenground.js, which calls installTurf).
import * as THREE from 'three';
import * as P from './lakefenplan.js';

const NSEG = 10, NPOOL = 7, NISLE = P.LAKE.islands.length;
const FUNCS = /* glsl */ `
uniform vec4 uSegs[${NSEG}];
uniform float uHalf[${NSEG}];
uniform vec4 uLake;
uniform vec3 uIsles[${NISLE}];
uniform vec3 uPools[${NPOOL}];
uniform vec3 uFire;
uniform float uFine;
varying vec2 vTurfXZ;
float tHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x), mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float tFbm(vec2 p){ return 0.5 * tNoise(p) + 0.27 * tNoise(p * 2.03 + 7.1) + 0.15 * tNoise(p * 4.01 + 3.3) + 0.08 * tNoise(p * 8.07 + 1.7); }
float tSegGap(vec2 p){
  float best = 1e3;
  for (int i = 0; i < ${NSEG}; i++) {
    vec2 a = uSegs[i].xy, b = uSegs[i].zw, ab = b - a;
    float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
    best = min(best, length(p - (a + ab * t)) - uHalf[i]);
  }
  return best;
}
// small round pebbles: one chance per cell, a lit top and a dark underside; returns lightness in .x, coverage in .y
vec2 tPebbles(vec2 p, float cell, float chance){
  vec2 g = p / cell, i = floor(g), f = fract(g);
  float h = tHash(i + 3.7);
  if (h > chance) return vec2(0.0);
  vec2 c = vec2(0.3 + 0.4 * tHash(i + 9.1), 0.3 + 0.4 * tHash(i + 5.3));
  float r = 0.17 + 0.17 * tHash(i + 1.9);
  vec2 d = (f - c) / vec2(1.0, 0.8);
  float k = length(d);
  float cov = 1.0 - smoothstep(r * 0.82, r, k);
  float lit = 1.0 + 0.5 * (0.5 - (f.y - c.y)) - 0.6 * smoothstep(r * 0.5, r, k);
  return vec2(lit * (0.8 + 0.5 * tHash(i + 2.2)), cov);
}
`;

const BODY = /* glsl */ `
{
  vec2 p = vTurfXZ;
  float vd = length(vViewPosition);
  float fine = uFine * (1.0 - smoothstep(10.0, 34.0, vd));
  float mid = tFbm(p * 0.9 + 13.0);
  float big = tFbm(p * 0.21 + 2.0);
  float grain = tNoise(p * 11.0) * 0.55 + tNoise(p * 27.0 + 4.0) * 0.45;
  vec3 col = diffuseColor.rgb;
  float L = dot(col, vec3(0.3, 0.59, 0.11));
  // ---- turf: clumps, patches of clover, moss and straw, dark gaps and litter
  col *= 0.84 + 0.3 * mid;
  col = mix(col, col * vec3(1.32, 1.14, 0.62), smoothstep(0.56, 0.74, big) * 0.9);   // sun-bleached, clover-yellow
  col = mix(col, col * vec3(0.66, 0.9, 0.78), smoothstep(0.44, 0.26, big) * 0.85);   // damp, mossy and deep
  float strawy = smoothstep(0.66, 0.8, tFbm(p * 0.34 + 51.0));
  col = mix(col, vec3(L * 1.55, L * 1.4, L * 0.85), strawy * 0.4);                      // dry straw
  float gaps = smoothstep(0.3, 0.14, tNoise(p * 4.3 + 8.0));
  col *= 1.0 - 0.2 * gaps * (0.4 + 0.6 * fine);                                       // shadow between the clumps
  float litter = smoothstep(0.5, 0.7, tFbm(p * 0.62 + 77.0)) * (1.0 - smoothstep(0.55, 0.75, big));
  float streak = 0.55 * tNoise(p * 13.0 + 2.0) + 0.45 * tNoise(p * 5.0 + 9.0);          // thin streaks: needles and dead leaves
  col = mix(col, vec3(L * 1.6, L * 1.15, L * 0.7) * (0.6 + 0.6 * streak), litter * (0.2 + 0.5 * smoothstep(0.35, 0.8, streak)) * 0.75);
  col *= 1.0 + (grain - 0.5) * 0.55 * fine;                                           // blade grain
  // ---- the fen: peat mud between the tussocks, dead sedge, wet round every pool
  float fen = smoothstep(-17.0, -23.0, p.y);
  float poolWet = 0.0;
  for (int i = 0; i < ${NPOOL}; i++) poolWet = max(poolWet, 1.0 - smoothstep(0.0, 1.5, length(p - uPools[i].xy) - uPools[i].z));
  float mud = smoothstep(0.5, 0.58, tFbm(p * 0.5 + 31.0) + poolWet * 0.35);
  col = mix(col, col * vec3(0.8, 0.9, 1.05), fen * 0.5);
  col = mix(col, vec3(0.085, 0.07, 0.055) * (0.7 + 0.6 * grain), fen * mud * 0.92);       // black wet peat
  col = mix(col, col * vec3(0.55, 0.62, 0.62) + 0.01, poolWet * (1.0 - mud) * fen * 0.6); // sodden edge
  float sedge = tNoise(p * 4.5 + 6.0) * smoothstep(0.35, 0.65, tFbm(p * 0.8 + 5.0));
  col = mix(col, vec3(L * 1.5, L * 1.45, L * 0.85), fen * (1.0 - mud) * smoothstep(0.3, 0.62, sedge) * 0.5); // dead sedge straw
  // ---- the shore: wet dark waterline, then pale grit and pebbles
  // distance to the REAL shore: the lake's rectangle less its round holes of land (the capes and Reed Island), so it follows the curve and leaves no straight edge
  vec2 rc = vec2((uLake.x + uLake.y) * 0.5, (uLake.z + uLake.w) * 0.5), rh = vec2((uLake.y - uLake.x) * 0.5, (uLake.w - uLake.z) * 0.5), rq = abs(p - rc) - rh;
  float sd = length(max(rq, 0.0)) + min(max(rq.x, rq.y), 0.0);
  for (int i = 0; i < ${NISLE}; i++) sd = max(sd, -(length(p - uIsles[i].xy) - uIsles[i].z));
  float onShore = step(0.001, sd) * (1.0 - smoothstep(0.6, 1.3, sd));
  float wet = onShore * (1.0 - smoothstep(0.02, 0.45 + 0.35 * mid, sd));
  col = mix(col, col * vec3(0.7, 0.66, 0.62), wet * 0.7);
  vec2 pb = tPebbles(p + vec2(3.1, 1.7), 0.16, 0.4);
  vec2 pb2 = tPebbles(p * 1.7 + vec2(8.3, 2.9), 0.16, 0.35);
  float gritZone = onShore * (1.0 - smoothstep(0.4, 1.1, sd)) * step(0.15, sd);
  vec3 stone = vec3(L * 1.32, L * 1.26, L * 1.22);
  col = mix(col, stone * pb.x, pb.y * gritZone * fine * 0.85);
  col = mix(col, stone * 0.7 * pb2.x, pb2.y * gritZone * fine * 0.8);
  col *= 1.0 + (grain - 0.5) * 0.35 * onShore * fine;
  // ---- the worn trail edges: packed earth breaking up into the turf, with grit
  float g = tSegGap(p);
  float rag = tFbm(p * 2.6 + 19.0);
  float wear = (1.0 - smoothstep(0.0, 1.0, g + (rag - 0.5) * 0.9)) * step(-0.4, g);
  col = mix(col, vec3(L * 2.35, L * 1.75, L * 1.0) * (0.78 + 0.45 * grain), wear * (0.5 + 0.4 * (1.0 - fine * 0.5)));
  float gap2 = smoothstep(0.1, 0.9, g + (rag - 0.5) * 0.6) * (1.0 - smoothstep(0.9, 1.5, g));
  col *= 1.0 - 0.18 * gap2;                                                            // the shaded rim of the turf above the edge
  vec2 pg = tPebbles(p * 1.3 + vec2(1.1, 6.5), 0.14, 0.3);
  col = mix(col, vec3(L * 1.3, L * 1.2, L * 1.02) * pg.x, pg.y * wear * fine * 0.55);
  // ---- trodden bare earth round the fire
  float fd = length(p - uFire.xy);
  float burnt = (1.0 - smoothstep(uFire.z * 1.5, uFire.z * 3.3 + (rag - 0.5) * 1.8, fd));
  col = mix(col, vec3(L * 2.1, L * 1.5, L * 0.95) * (0.7 + 0.5 * grain), burnt * 0.85);
  col = mix(col, vec3(0.08, 0.07, 0.065), (1.0 - smoothstep(uFire.z * 1.0, uFire.z * 1.9 + (rag - 0.5), fd)) * 0.8);
  diffuseColor.rgb = col;
}
`;

/** The uniforms, all of them plain numbers from the plan. */
export function turfUniforms(fine = 1) {
  const segs = P.PATHS.flatMap((g) => g.segs.map((s) => ({ s, half: g.w / 2 })));
  const L = P.LAKE;
  return {
    uSegs: { value: segs.map(({ s }) => new THREE.Vector4(s[0], s[1], s[2], s[3])) },
    uHalf: { value: segs.map((s) => s.half) },
    uLake: { value: new THREE.Vector4(L.minX, L.maxX, L.minZ, L.maxZ) },
    uIsles: { value: L.islands.map((d) => new THREE.Vector3(d.x, d.z, d.r)) },
    uPools: { value: P.POOLS.map((p) => new THREE.Vector3(p.x, p.z, p.r)) },
    uFire: { value: new THREE.Vector3(P.FIRE.x, P.FIRE.z, P.FIRE.r) },
    uFine: { value: fine },
  };
}
export const TURF_SEGMENTS = NSEG;

/** Adds the turf to a standard material's shader (chained after any shader it already had). Returns the uniforms. */
export function installTurf(/** @type {THREE.MeshStandardMaterial} */ material, fine = 1) {
  const uniforms = turfUniforms(fine);
  const prev = material.onBeforeCompile, prevKey = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (/** @type {import('three').WebGLProgramParametersWithUniforms} */ shader, /** @type {THREE.WebGLRenderer} */ renderer) => {
    prev?.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vTurfXZ;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTurfXZ = (modelMatrix * vec4(position, 1.0)).xz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FUNCS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${BODY}`);
  };
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|turf${fine > 0.5 ? 'f' : 'l'}`;
  material.needsUpdate = true;
  return uniforms;
}
