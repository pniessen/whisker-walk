// MANGROVE BOARDWALK: HOW THE WATER LOOKS (stage b). Still water at sunset: the peach and rose of the sky on it wherever she looks out across it, darker under the trees, the mangroves and their
// roots mirrored in it (soft and broken by slow ripples), every lit lantern doubled as a wobbling streak, a few floating leaves, and now and then the rings where a fish touched the surface.
// Close to the walk, looking down, it is green-brown and clear, so the roots and the muddy floor show through. One shader on one flat plane: the trees' and roots' places are baked once into a
// small map (red: the crowns overhead, green: how near the walk, blue: the roots and shoals low over the water), so no reflection costs a triangle. The clock is the life's own (`setWaterClock`).
import * as THREE from 'three';
import * as P from './mangroveboardwalkplan.js';
import { lineGap } from './mangroveboardwalktrees.js';

export const MAP_SPAN = 300; // m: the map covers the world, the far shore included
const MAP_N = 256, LAMPS_MAX = 24;
export const WATER_TINT = Object.freeze({
  skyLow: 0xf2cfa2, skyHigh: 0xe7a06e, rose: 0xe59a92, // the sky's horizon peach, its higher orange and the rose between, as the water mirrors them
  body: 0x55583a, deep: 0x2c3420, // the water itself, looking down: green-brown, and darker under the trees
  canopy: 0x2f3b24, root: 0x3a3224, leaf: 0x8a7a34, // the mirrored crowns, the mirrored roots, a floating leaf
});

/** @typedef {{ x: number, z: number, r: number, k?: number }} Spot */

/** Bakes the water's map: `crowns` (red) and `roots` (blue) are soft discs; green is how near the walk or the mud ribbon; the far shore's ring is all crowns except the open east. @param {Spot[]} crowns @param {Spot[]} roots */
export function waterMap(crowns, roots) {
  const data = new Uint8Array(MAP_N * MAP_N * 4), cell = MAP_SPAN / MAP_N;
  const toX = (/** @type {number} */ i) => (i + 0.5) * cell - MAP_SPAN / 2;
  for (let j = 0; j < MAP_N; j++) for (let i = 0; i < MAP_N; i++) {
    const x = toX(i), z = toX(j), o = (j * MAP_N + i) * 4, gap = Math.min(P.pathGap(x, z), lineGap(x, z, P.MUD_FLAT.ribbon));
    const ring = Math.hypot(x / 80, z / 60), east = x > 0 && Math.abs(Math.atan2(z, x)) < 0.42;
    data[o] = ring > 1 && !east ? 255 : 0;
    data[o + 1] = Math.round(255 * Math.min(1, Math.max(0, 1 - gap / 7))); // clamped: a Uint8 would wrap past 255
    data[o + 3] = 255;
  }
  const disc = (/** @type {Spot[]} */ spots, /** @type {number} */ ch) => {
    for (const s of spots) {
      const i0 = Math.max(0, Math.floor((s.x - s.r + MAP_SPAN / 2) / cell)), i1 = Math.min(MAP_N - 1, Math.ceil((s.x + s.r + MAP_SPAN / 2) / cell));
      const j0 = Math.max(0, Math.floor((s.z - s.r + MAP_SPAN / 2) / cell)), j1 = Math.min(MAP_N - 1, Math.ceil((s.z + s.r + MAP_SPAN / 2) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(toX(i) - s.x, toX(j) - s.z) / s.r;
        if (d >= 1) continue;
        const o = (j * MAP_N + i) * 4 + ch, v = Math.round(255 * (s.k ?? 1) * Math.min(1, (1 - d) * 2.2));
        if (v > data[o]) data[o] = v;
      }
    }
  };
  disc(crowns, 0);
  disc(roots, 2);
  const tex = new THREE.DataTexture(data, MAP_N, MAP_N, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const VERT = /* glsl */ `
varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform float uTime, uSpan;
uniform sampler2D uMap;
uniform vec3 uSkyLow, uSkyHigh, uRose, uBody, uDeep, uCanopy, uRoot, uLeaf, uLamp;
uniform vec3 uLamps[${LAMPS_MAX}];
uniform int uLampN;
varying vec3 vW;
#include <fog_pars_fragment>
vec4 at(vec2 p) { return texture2D(uMap, p / uSpan + 0.5); }
float hash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = vW.xz;
  float t = uTime;
  vec2 rip = vec2(sin(p.x * 1.3 + p.y * 0.5 + t * 0.8) + 0.6 * sin(p.x * 0.45 - p.y * 1.9 - t * 0.6), sin(p.y * 1.5 - p.x * 0.35 + t * 0.7) + 0.6 * sin(p.y * 0.6 + p.x * 1.7 + t * 0.5));
  vec3 toCam = cameraPosition - vW;
  float dist = max(length(toCam.xz), 0.001);
  vec3 v = normalize(toCam);
  vec2 away = -toCam.xz / dist, side = vec2(-away.y, away.x);
  float camH = max(toCam.y, 0.4);
  vec2 wob = side * (rip.x * 0.12 + rip.y * 0.06);
  vec4 here = at(p);
  float canopy = 0.0;
  for (int i = 0; i < 4; i++) { float h = 2.2 + float(i) * 1.5; canopy = max(canopy, at(p + away * min(dist * h / camH, 60.0) + wob * (1.0 + h)).r * (1.0 - float(i) * 0.1)); }
  float low = at(p + away * min(dist * 0.9 / camH, 20.0) + wob).b;
  float elev = clamp(v.y + rip.x * 0.012, 0.0, 1.0);
  vec3 sky = mix(uSkyLow, uRose, smoothstep(0.03, 0.22, elev));
  sky = mix(sky, uSkyHigh, smoothstep(0.2, 0.6, elev));
  vec3 refl = mix(sky, uCanopy, canopy * 0.88);
  refl = mix(refl, uRoot, low * 0.75);
  float fres = 0.05 + 0.95 * pow(1.0 - v.y, 4.0);
  vec3 body = mix(uBody, uDeep, here.r * 0.8);
  vec3 col = mix(body, refl, fres);
  col *= 1.0 - here.r * 0.3;
  float a = mix(mix(0.9, 0.5, here.g), 1.0, fres);
  for (int i = 0; i < ${LAMPS_MAX}; i++) {
    if (i >= uLampN) break;
    vec3 L = uLamps[i];
    vec2 toC = cameraPosition.xz - L.xy;
    float dc = max(length(toC), 0.001);
    vec2 c = L.xy + toC * (L.z / (L.z + camH)), dir = toC / dc, rel = p - c;
    float along = dot(rel, dir), across = dot(rel, vec2(-dir.y, dir.x)) + rip.x * 0.08 * (1.0 + abs(along));
    float k = exp(-across * across / (0.03 + dist * 0.0015)) * exp(-along * along / (0.6 + L.z * 0.5 + dist * 0.02));
    col += uLamp * k * 0.9;
    a = max(a, k);
  }
  vec2 drift = p + vec2(t * 0.05, t * 0.03), cell = floor(drift * 0.55), f = fract(drift * 0.55) - 0.5;
  float h = hash(cell);
  if (h < 0.035 && here.g < 0.85) {
    vec2 q = f - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.5;
    float ang = h * 180.0, cs = cos(ang), sn = sin(ang);
    vec2 r = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
    float leaf = 1.0 - smoothstep(0.85, 1.0, length(r / vec2(0.13, 0.06)));
    col = mix(col, uLeaf * (0.7 + h * 8.0), leaf);
    a = max(a, leaf);
  }
  vec2 fc = floor(p / 7.0);
  float fh = hash(fc + 11.0), ph = fract(t / (6.0 + fh * 9.0) + fh);
  vec2 fp = (fc + 0.2 + 0.6 * vec2(hash(fc + 2.0), hash(fc + 5.0))) * 7.0;
  float rr = ph * 1.6, dr = abs(length(p - fp) - rr);
  col += sky * 0.35 * (1.0 - smoothstep(0.0, 0.05, dr)) * (1.0 - ph) * step(0.45, fh) * (1.0 - here.r);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** The water's material: `map` from waterMap, `lamps` as [x, z, height over the water] for every lit lamp whose double the water shows. @param {THREE.Texture} map @param {[number, number, number][]} lamps */
export function waterMaterial(map, lamps) {
  const T = WATER_TINT, col = (/** @type {number} */ hex) => ({ value: new THREE.Color(hex) });
  const lampVecs = Array.from({ length: LAMPS_MAX }, (_, i) => new THREE.Vector3(...(lamps[i] ?? [0, 0, 1])));
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uSpan: { value: MAP_SPAN }, uMap: { value: null }, uLamps: { value: [] }, uLampN: { value: Math.min(LAMPS_MAX, lamps.length) },
      uSkyLow: col(T.skyLow), uSkyHigh: col(T.skyHigh), uRose: col(T.rose), uBody: col(T.body), uDeep: col(T.deep), uCanopy: col(T.canopy), uRoot: col(T.root), uLeaf: col(T.leaf), uLamp: col(P.LOOK.lantern),
    }]),
    vertexShader: VERT, fragmentShader: FRAG, fog: true, transparent: true,
  });
  mat.uniforms.uMap.value = map; // set after the merge, which would copy the texture and the vectors
  mat.uniforms.uLamps.value = lampVecs;
  return mat;
}

/** Moves the water's ripples, drifting leaves and fish rings on to the life's clock `t` (the life holds it still under reduced motion). @param {THREE.Scene} scene @param {number} t */
export function setWaterClock(scene, t) {
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('mangroveboardwalk:water'));
  const u = m && /** @type {THREE.ShaderMaterial} */ (m.material).uniforms;
  if (u?.uTime) u.uTime.value = t;
}
