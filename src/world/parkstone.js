import * as THREE from 'three';

// City Park beauty pass: the landmark and the walls. The fountain's basin and spire, and the four stone seats of the seat wall
// (the Sure Claws trial), were each one flat grey fill. This paints a real stone build into those same surfaces, in the fragment
// shader, from where each point sits on the solid: courses of dressed blocks with staggered joints and a little shadow in each
// bed, every block its own tone, speckle and blotches, rain streaks running down from the lip and the top edge, damp and moss
// at the foot. No triangle, no mesh and no draw call is added; the shapes, the colliders and the perches are untouched.
// Where the walk's quality is the low tier the stone keeps its old flat look (nothing is patched), so low and lite draw as before.
// The pattern is fixed by position, never by time or by Math.random: the same build gives the same stone, and reduced motion
// has nothing to hold still.

export const STONE_KEY = 'park-stone-v1';

// [course height, blocks round (lathe) / 0, base y (a box's half height), mode 0 lathe 1 box]
// [coping above y, vertical joints 1/0, moss height, block length (box)]
export const STONE_LOOKS = Object.freeze({
  basin: Object.freeze({ a: [0.14, 24, 0.2, 0], b: [0.475, 1, 0.3, 0.6] }),
  spire: Object.freeze({ a: [0.39, 12, 0.5, 0], b: [99, 0, 0.0, 0.6] }),
  seat: Object.freeze({ a: [0.2, 4, 0.5, 1], b: [99, 1, 0.34, 0.5] }),
});

const VERT = {
  head: `
varying vec3 vSP;
varying vec3 vSN;`,
  body: `
vSP = position;
vSN = normal;`,
};

const FRAG_HEAD = `
varying vec3 vSP;
varying vec3 vSN;
uniform vec4 uStoneA;
uniform vec4 uStoneB;
float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// value noise whose x repeats every P cells, so a lathe's seam never shows
float sNoise(vec2 p, float P) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, P), x1 = mod(i.x + 1.0, P);
  return mix(mix(sHash(vec2(x0, i.y)), sHash(vec2(x1, i.y)), f.x), mix(sHash(vec2(x0, i.y + 1.0)), sHash(vec2(x1, i.y + 1.0)), f.x), f.y);
}
vec3 stoneTone() {
  vec3 n = normalize(vSN);
  float px = max(length(fwidth(vSP)), 1e-4);
  float ch = uStoneA.x, N = uStoneA.y, base = uStoneA.z;
  bool box = uStoneA.w > 0.5;
  float top = step(0.75, n.y);
  float cu, bl, P;
  float salt = 0.0;
  if (box) {
    bl = uStoneB.w;
    float u = abs(n.x) > abs(n.z) ? vSP.z : vSP.x;
    salt = dot(n, vec3(1.3, 2.1, 3.7));
    cu = u / bl;
    P = 1.0e4;
  } else {
    float r = max(length(vSP.xz), 0.06);
    cu = atan(vSP.z, vSP.x) / 6.2831853 * N;
    bl = 6.2831853 * r / N;
    P = N;
  }
  float v = vSP.y + (box ? base : -base);
  bool cope = !box && vSP.y > uStoneB.x;
  float rowF = cope ? 9.0 : floor(v / ch);
  float stag = mod(rowF, 2.0) * 0.5 + 0.17 * sHash(vec2(rowF, 5.0 + salt));
  float cuo = cu + (uStoneB.y > 0.5 ? stag : 0.0);
  float cell = floor(cuo);
  float cellN = box ? cell : mod(cell, N);
  float h = sHash(vec2(cellN * 1.7 + salt, rowF));
  float h2 = sHash(vec2(rowF * 3.1 + salt, cellN + 11.0));
  // joint distances in metres: the head joint beside the block, the bed joint under it
  float fu = fract(cuo);
  float dHead = uStoneB.y > 0.5 ? min(fu, 1.0 - fu) * bl : 9.0;
  float dv = v - rowF * ch;
  float dBed = cope || top > 0.5 ? 9.0 : min(dv, ch - dv);
  float jw = 0.013;
  float cover = clamp(jw / (px * 1.6), 0.0, 1.0);
  float jd = min(dHead, dBed);
  float mortar = (1.0 - smoothstep(jw * 0.5, jw * 0.5 + px * 1.2 + 0.004, jd)) * cover;
  float tone = 0.88 + 0.24 * h;
  vec3 tint = vec3(1.0 + 0.07 * (h2 - 0.5), 1.0, 1.0 - 0.09 * (h2 - 0.5));
  float fine = 1.0 - smoothstep(0.012, 0.05, px);
  float k = N > 0.5 ? N : 12.0;
  float blotch = sNoise(vec2(cu * 2.0 + salt * 7.0, v * 6.0), k * 2.0);
  float speck = sNoise(vec2(cu * 9.0 + salt * 7.0, v * 30.0), k * 9.0);
  tone *= 1.0 + (blotch - 0.5) * 0.22 + (speck - 0.5) * 0.2 * fine;
  // a soft shadow in the bed under each block, a faint lit edge on its top
  if (dBed < 8.0) {
    float below = smoothstep(0.0, 0.035, dv);
    float above = smoothstep(ch - 0.05, ch - 0.012, dv);
    tone *= mix(0.9, 1.0, below) * (1.0 + 0.05 * above);
  }
  // rain streaks running down from the lip / the top edge
  float vTop = box ? (uStoneA.z * 2.0 - v) : uStoneB.x - vSP.y;
  float streakN = sNoise(vec2(cu * 5.0 + salt * 3.0, v * 1.3), k * 5.0);
  float streak = smoothstep(0.62, 0.9, streakN) * (1.0 - smoothstep(0.0, 0.9, vTop)) * (1.0 - top);
  tone *= 1.0 - 0.22 * streak * (0.5 + 0.5 * fine);
  // damp and moss at the foot
  float hAbove = box ? v : vSP.y;
  float mossH = uStoneB.z;
  float edge = sNoise(vec2(cu * 6.0 + salt * 5.0, hAbove * 9.0), k * 6.0);
  float moss = (1.0 - smoothstep(0.0, mossH, hAbove - 0.06 + (edge - 0.5) * 0.12)) * (1.0 - top);
  vec3 col = tint * tone;
  col = mix(col, vec3(0.62, 0.78, 0.44) * tone, moss * 0.7);
  col *= mix(1.0, 0.8, moss * 0.5);
  col *= 1.0 - 0.38 * mortar;
  // a worn, sun-bleached top
  col *= 1.0 + 0.05 * top;
  return col * 1.055;
}`;

/**
 * Gives a stone material the courses, joints, streaks and moss of the look `kind`. The material is not shared with anything else.
 * @param {THREE.MeshStandardMaterial} mat
 * @param {keyof typeof STONE_LOOKS} kind
 * @param {number} [halfHeight] a box stone's half height (its geometry is centred), which is where its courses start
 */
export function paintStone(mat, kind, halfHeight) {
  const look = STONE_LOOKS[kind];
  mat.userData.parkStone = kind;
  const uniforms = { uStoneA: { value: new THREE.Vector4(look.a[0], look.a[1], halfHeight ?? look.a[2], look.a[3]) }, uStoneB: { value: new THREE.Vector4(...look.b) } };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${VERT.head}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${VERT.body}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${FRAG_HEAD}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= stoneTone();');
  };
  mat.customProgramCacheKey = () => `${STONE_KEY}-${kind}`;
  mat.needsUpdate = true;
  return mat;
}

/** @param {THREE.Mesh} mesh @param {keyof typeof STONE_LOOKS} kind @param {number} [halfHeight] */
function dress(mesh, kind, halfHeight) {
  const m = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
  mesh.material = paintStone(m.clone(), kind, halfHeight);
  mesh.userData.noMerge = true;
}

// The four seat-wall stones: park.js plants them at these ground points (a Sure Claws trial course; src/trials/courses/park.js).
export const SEAT_STONES = Object.freeze([[4.7, 25], [6.4, 26], [6.5, 27.9], [9.65, 27.9]]);

/**
 * Called once from park.js's build(), after the fountain and the seat wall stand. `tier` is the walk's quality record (undefined in a bare
 * build, which gets the high-tier look); the low tier (and so lite) is left as it was.
 * @param {THREE.Object3D} scene
 * @param {{ name?: string } | string | undefined} tier
 * @returns {number} how many surfaces were painted
 */
export function addParkStone(scene, tier) {
  if (typeof tier === 'object' && tier?.name === 'low') return 0;
  let n = 0;
  const fountain = scene.children?.find((o) => o.getObjectByName?.('fountainBasin') && Math.abs(o.position.z - 20) < 1e-6);
  for (const [name, kind] of /** @type {const} */ ([['fountainBasin', 'basin'], ['fountainSpire', 'spire']])) {
    const mesh = /** @type {THREE.Mesh | undefined} */ (fountain?.getObjectByName(name));
    if (mesh) { dress(mesh, kind); n++; }
  }
  for (const [x, z] of SEAT_STONES) {
    const mesh = /** @type {THREE.Mesh | undefined} */ (scene.children?.find((o) => o.isMesh && Math.abs(o.position.x - x) < 1e-6 && Math.abs(o.position.z - z) < 1e-6));
    if (mesh) {
      const g = /** @type {THREE.BufferGeometry} */ (mesh.geometry);
      g.computeBoundingBox();
      const h = (g.boundingBox?.max.y ?? 1) - (g.boundingBox?.min.y ?? 0);
      dress(mesh, 'seat', h / 2);
      n++;
    }
  }
  return n;
}
