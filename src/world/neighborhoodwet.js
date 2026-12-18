// =============================================================================
// WORN PAVEMENTS AND WET PUDDLES (Neighborhood beauty NBH-3, second pass: readable at the cat's own distance).
// The pavement strips keep their meshes and draw calls; each gets its own clone of the cobble material with a small shader
// patch that works from where the fragment stands in the world (a pure function of position: no random number, no texture).
// Dry: darker, smoother patches where feet go (in front of each door, and where the strip meets the other street's kerbs),
// a few paler replaced slabs with a dark joint, and a few cracked ones. In the rain: the same stone goes darker and glossier
// as `wetPavements` eases its wetness up (and back down after), worn patches a touch more. The two puddles (builder.puddle's
// static discs: they stay discs, never a createWater rig, see neighborhood.js) get one extra noCast mesh on a rainy walk:
// dark water with a soft sky reflection, a darker damp ring around it, and a faint ring ripple (a steady ring under reduced
// motion). A clear walk builds no mesh. No text.
// =============================================================================
import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';

export const WEAR_LOOK = Object.freeze({
  // foot-worn patch: half-width along the strip (m), how much darker at its heart, how much smoother (roughness taken off)
  // (`flatten` pulls the setts and the joints between them toward one tone, `level`, which is what a polished path looks like)
  reach: 1.6, dark: 0.28, smooth: 0.2, flatten: 0.8, level: 0.5,
  // slabs (m): one slab's length along the strip and width across it; the share replaced (paler) and the share cracked
  slabLen: 0.6, slabWide: 0.3, replacedShare: 0.05, crackedShare: 0.05,
  // where the strip meets the other street's kerb (m along it, either side of the crossing)
  crossing: 4.4,
  // in the rain: the stone's colour and roughness kept, and what worn patches lose on top
  wetColor: 0.66, wetRough: 0.85, wetWorn: 0.12,
});

export const SHEEN_LOOK = Object.freeze({
  sky: 0xc4d9ec, deep: 0x1f3141, damp: 0x1a252e, sheen: 1, ring: 0.5, reach: 1.75, segments: 24, lift: 0.006,
  water: 0.9, dampAlpha: 0.45, riseSec: 3, dryTau: 30, ringSec: 2.4, steadyRing: 0.35,
});

const MAX_AT = 16; // wear spots a strip's shader can hold
const FAR = 1e4;

/**
 * Wears the strips (see the head of this file). `pavements` is neighborhood.js's keyed set ('z-1' runs along z at x -3.2,
 * 'x1' along x at z 3.2, ...); `lots` each start [x, z]: the door of a lot stands on its side of the street, so its worn
 * patch is where the strip nearest it is crossed. Gives each strip its own clone of the material.
 * @param {Record<string, THREE.Mesh>} pavements
 * @param {readonly { 0: number, 1: number }[]} lots
 */
export function wearPavements(pavements, lots) {
  const L = WEAR_LOOK;
  const f2 = (/** @type {number} */ n) => n.toFixed(2);
  for (const [key, mesh] of Object.entries(pavements)) {
    const alongZ = key[0] === 'z';
    const side = Number(key.slice(1));
    const at = lots.filter((l) => (alongZ ? Math.sign(l[0]) === side : Math.sign(l[1]) === side && Math.abs(l[1]) < 20)).map((l) => (alongZ ? l[1] : l[0]));
    for (const s of [-1, 1]) at.push(s * L.crossing);
    while (at.length < MAX_AT) at.push(FAR);
    const mat = /** @type {THREE.MeshStandardMaterial} */ (withLocalUuids(`neighborhood:wear:${key}`, () => /** @type {THREE.MeshStandardMaterial} */ (mesh.material).clone())); // draws no Math.random
    const uniforms = { uWearAt: { value: at.slice(0, MAX_AT) }, uAxis: { value: alongZ ? 0 : 1 }, uSide: { value: side }, uWet: { value: 0 } };
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vWP;
uniform float uWearAt[${MAX_AT}];
uniform float uAxis;
uniform float uSide;
uniform float uWet;
float wH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float wN(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wH(i), wH(i + vec2(1.0, 0.0)), f.x), mix(wH(i + vec2(0.0, 1.0)), wH(i + vec2(1.0, 1.0)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float wAl = uAxis < 0.5 ? vWP.z : vWP.x;
float wCr = (uAxis < 0.5 ? vWP.x : vWP.z) - uSide * 3.2;
float wOn = (1.0 - smoothstep(0.58, 0.62, abs(wCr))) * (1.0 - smoothstep(0.03, 0.05, vWP.y));
float wFoot = 0.0;
for (int i = 0; i < ${MAX_AT}; i++) wFoot = max(wFoot, exp(-pow((wAl - uWearAt[i]) / ${f2(L.reach)}, 2.0)));
float wWorn = smoothstep(0.2, 0.8, wFoot * (0.7 + 0.6 * wN(vec2(wAl * 2.3, wCr * 7.0)))) * wOn;
vec2 wCell = vec2(wAl / ${f2(L.slabLen)}, (wCr + 0.6) / ${f2(L.slabWide)});
vec2 wId = floor(wCell) + vec2(uSide * 13.0, uAxis * 29.0);
vec2 wF = fract(wCell);
float wR = wH(wId);
float wJoint = 1.0 - smoothstep(0.0, 0.05, min(min(wF.x, 1.0 - wF.x) * ${f2(L.slabLen)}, min(wF.y, 1.0 - wF.y) * ${f2(L.slabWide)}));
float wRep = step(wR, ${L.replacedShare.toFixed(3)}) * wOn;
float wAng = wH(wId + 7.7) * 3.1416;
vec2 wP = (wF - 0.5) * vec2(${f2(L.slabLen)}, ${f2(L.slabWide)});
vec2 wD = vec2(cos(wAng), sin(wAng));
float wCrk = (1.0 - smoothstep(0.012, 0.03, abs(dot(wP, vec2(-wD.y, wD.x)) + 0.012 * sin(dot(wP, wD) * 30.0)))) * (1.0 - smoothstep(0.17, 0.25, abs(dot(wP, wD))));
wCrk *= step(${L.replacedShare.toFixed(3)}, wR) * step(wR, ${(L.replacedShare + L.crackedShare).toFixed(3)}) * wOn;
float wLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
diffuseColor.rgb *= mix(1.0, ${f2(L.level)} / max(wLum, 0.15), ${f2(L.flatten)} * wWorn);
diffuseColor.rgb *= (1.0 - ${f2(L.dark)} * wWorn) * mix(vec3(1.0), vec3(1.04, 0.98, 0.9), wWorn);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.2 + vec3(0.03, 0.03, 0.025), wRep);
diffuseColor.rgb *= 1.0 - 0.3 * wRep * wJoint;
diffuseColor.rgb *= 1.0 - 0.45 * wCrk;
diffuseColor.rgb *= mix(vec3(1.0), vec3(${f2(L.wetColor)}) * vec3(0.93, 0.98, 1.06) * (1.0 - ${f2(L.wetWorn)} * wWorn), uWet);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor *= (1.0 - ${f2(L.smooth)} * wWorn) * mix(1.0, ${f2(L.wetRough)}, uWet);`);
    };
    mat.customProgramCacheKey = () => 'pavement-wear-v2';
    mesh.material = mat;
    mesh.userData.wearUniforms = uniforms;
  }
}

/** Wets or dries the strips: 0 = dry as worn, 1 = rain-dark and glossy. @param {Record<string, THREE.Mesh>} pavements @param {number} wet */
export function wetPavements(pavements, wet) {
  for (const mesh of Object.values(pavements)) {
    const u = /** @type {{ uWet: { value: number } } | undefined} */ (mesh.userData.wearUniforms);
    if (u) u.uWet.value = Math.min(1, Math.max(0, wet));
  }
}

/** The sheen's strength for a wetness 0..1 (0 = no sheen). */
export const sheenLevel = (/** @type {number} */ wet) => SHEEN_LOOK.sheen * Math.min(1, Math.max(0, wet));

/** One geometry for all the puddles: a flat fan per disc reaching past the rim (for the damp ring), `aPud` = (x / r, z / r, ring phase). @param {readonly { x: number, z: number, r: number, y?: number }[]} puddles */
export function sheenGeometry(puddles) {
  const S = SHEEN_LOOK.segments;
  const R = SHEEN_LOOK.reach;
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const pud = [];
  /** @type {number[]} */ const index = [];
  puddles.forEach((p, n) => {
    const base = pos.length / 3;
    const at = (/** @type {number} */ u, /** @type {number} */ w) => { pos.push(p.x + u * p.r * R, (p.y ?? 0) + 0.02 + SHEEN_LOOK.lift, p.z + w * p.r * R); pud.push(u * R, w * R, (n * 0.37) % 1); };
    at(0, 0);
    for (let s = 0; s < S; s++) at(Math.cos((s / S) * Math.PI * 2), Math.sin((s / S) * Math.PI * 2));
    // wound to face up
    for (let s = 0; s < S; s++) index.push(base, base + 1 + ((s + 1) % S), base + 1 + s);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aPud', new THREE.Float32BufferAttribute(pud, 3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * The puddles' wet look for a rainy walk (null on a clear one, a sunset, or without a scene). `weather` is the walk's own
 * (weather.js: `condition`, `isRaining()`); its wetness eases toward 1 while it rains and back to 0 after, and `onWet(wet)` hears
 * it (neighborhood.js darkens the pavements with it). Returns { mesh, update(dt), dispose() }.
 * @param {THREE.Scene | undefined} scene
 * @param {readonly { x: number, z: number, r: number, y?: number }[]} puddles
 */
export function addPuddleSheen(scene, puddles, { weather = /** @type {{ condition?: string, isRaining?: () => boolean } | undefined} */ (undefined), reducedMotion = false, tier = /** @type {{ name?: string } | undefined} */ (undefined), onWet = /** @type {((wet: number) => void) | undefined} */ (undefined) } = {}) {
  if (!scene || weather?.condition !== 'rain' || !puddles.length) return null;
  return withLocalUuids('neighborhood:puddlesheen', () => {
    const L = SHEEN_LOOK;
    const uniforms = {
      uWet: { value: 0 }, uT: { value: /** @type {number} */ (L.steadyRing) }, uRing: { value: tier?.name === 'low' ? 0 : L.ring },
      uSky: { value: new THREE.Color(L.sky) }, uDeep: { value: new THREE.Color(L.deep) }, uDamp: { value: new THREE.Color(L.damp) },
    };
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aPud;\nvarying vec3 vPud;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPud = aPud;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPud;\nuniform float uWet;\nuniform float uT;\nuniform float uRing;\nuniform vec3 uSky;\nuniform vec3 uDeep;\nuniform vec3 uDamp;')
        .replace('#include <color_fragment>', `#include <color_fragment>
float pd = length(vPud.xy);
float inside = 1.0 - smoothstep(0.84, 0.97, pd);
float damp = smoothstep(0.7, 1.0, pd) * (1.0 - smoothstep(1.0, ${L.reach.toFixed(2)}, pd));
float up = smoothstep(-0.8, 0.9, dot(vPud.xy, vec2(-0.55, 0.83)));
float cloud = 0.5 + 0.5 * sin(vPud.x * 3.1 + vPud.y * 1.7 + vPud.z * 6.0);
float refl = (0.04 + 0.3 * up) * (0.8 + 0.2 * cloud) + 0.14 * smoothstep(0.4, 0.95, pd);
float rr = fract(uT + vPud.z) * 0.8;
float ring = exp(-pow((pd - rr) / 0.07, 2.0)) * (1.0 - fract(uT + vPud.z)) * uRing;
vec3 water = mix(uDeep, uSky, min(1.0, refl + ring));
diffuseColor.rgb = mix(uDamp, water, inside);
diffuseColor.a = max(inside * ${L.water.toFixed(2)}, damp * ${L.dampAlpha.toFixed(2)}) * uWet;`);
    };
    mat.customProgramCacheKey = () => 'puddle-sheen-v2';
    const mesh = new THREE.Mesh(sheenGeometry(puddles), mat);
    mesh.name = 'puddleSheen';
    mesh.renderOrder = -0.4;
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.userData = { noCast: true, noMerge: true, dressing: true, wet: 0 };
    scene.add(mesh);
    return {
      mesh,
      update(/** @type {number} */ dt) {
        const raining = !!weather.isRaining?.();
        const goal = raining ? 1 : 0;
        const wet = /** @type {number} */ (mesh.userData.wet);
        const next = Math.abs(goal - wet) < 1e-3 ? goal : wet + (goal - wet) * Math.min(1, dt / (raining ? L.riseSec : L.dryTau));
        mesh.userData.wet = next;
        uniforms.uWet.value = sheenLevel(next) / L.sheen; // 0 dry .. 1 in the rain, the ring ripple rides the same wetness
        mesh.visible = next > 0;
        onWet?.(next);
        if (raining && !reducedMotion) uniforms.uT.value = (uniforms.uT.value + dt / L.ringSec) % 1;
      },
      dispose() { onWet?.(0); scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); },
    };
  });
}
