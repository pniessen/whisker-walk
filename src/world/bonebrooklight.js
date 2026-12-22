// =============================================================================
// BONEBROOK VALLEY, beauty pass "light and color": where the sun lands and where it does not, on the biggest surface of every view, the ground. A warm valley of tree ferns and pale stone
// under a low sun from the north-west: so every tree fern and conifer holds a soft pool of cool shade on its lee side (south-east) and a darker touch where its trunk meets the earth, with a
// few leaf-shaped dapples of shade and flecks of warm sun spilling round it (they fall across the paths beside it too); the tent, the museum frame, the nest, the lookout, the rib feet
// and the stepping stones each sit in a faint shade of their own; and the open stretches of path hold long warm pools of sunlight, spaced unevenly. A shaded patch keeps its colour (the
// multiplier is a shade of blue-green: green stays green, sand stays sand) and is never more than 10% darker, however many overlap (lightPlan is sampled by the test); the warm light is
// added in small amounts. ONE shared soft-edged decal mesh for the shade (multiplied over what is there) and ONE for the light (added): two draw calls, a few hundred triangles, no new
// light, no shadow map, no texture file (the soft disc and the dapple are written into one small DataTexture), no collider. Seeded only (hash01): the same valley every walk.
// Clock: the dapples breathe a little (the leaves move); reduced motion holds one frame. The sun's strength is read from the walk's own sun, so dusk dims the warm light with it.
// LOW draws about half of what it adds (every tree keeps its contact and crown shade; the dapples, flecks and pools thin out); LITE draws none.
// Part of the lazy stage (bonebrookstageb.js loads it); it lives in the life's group, which the world takes out whole.
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './bonebrookplan.js';
import { bigPlants } from './bonebrookgreen.js';
import { tierName } from './natureplantbase.js';
import { SUN_INTENSITY } from '../render/rig.js';

/** @typedef {{ x: number, z: number, rx: number, rz: number, yaw: number, s: number, half: 0 | 1, phase: number, shim: number, tint?: readonly number[], glade?: boolean }} Decal (`tint`: what a multiplying decal multiplies by, the shade's own when absent; `glade`: part of a sunlit glade) */

export const LIGHT = Object.freeze({
  lift: 0.1, // metres above the ground (over the path's own lift and the brook)
  shadeTint: Object.freeze([0.83, 0.89, 0.98]), // what shade multiplies by at full strength: a cooler version of whatever lies there (12% darker by luminance)
  sunTint: Object.freeze([0.09, 0.066, 0.017]), // what warm light adds at full strength (linear)
  glowTint: Object.freeze([1, 0.97, 0.7]), // the sunlit glades: the same ground, golden (a little warm light is added over it, so the brightness stays: the colour does the work)
  maxDark: 0.1, // no point is ever more than this much darker than unshaded
  maxTris: 500,
  lee: Object.freeze([0.83, 0.55]), // the way shade falls: away from the sun (it stands to the north-west, rig.js)
});

const SOFT = (/** @type {number} */ d) => { const t = d >= 1 ? 0 : 1 - d; return t * t * (3 - 2 * t); };
const LEAF_LOBES = Object.freeze([[-0.28, -0.12, 0.5], [0.3, 0.18, 0.46], [0.04, 0.4, 0.38], [-0.08, -0.46, 0.34], [0.5, -0.3, 0.28]]);
/** How strong the soft disc (half 0) or the leafy dapple (half 1) is at (u, v) in -1..1 across it (0 at and past the edge). */
export function decalFalloff(/** @type {0 | 1} */ half, /** @type {number} */ u, /** @type {number} */ v) {
  const edge = SOFT(Math.hypot(u, v) * 0.97);
  if (half === 0) return SOFT(Math.hypot(u, v));
  let f = 0;
  for (const [cx, cz, r] of LEAF_LOBES) f = Math.max(f, SOFT(Math.hypot(u - cx, v - cz) / r));
  return Math.min(1, f * 1.1) * Math.min(1, edge * 4);
}

const SHADE_SCALE = 0.72;
const lightRung = (/** @type {Parameters<typeof tierName>[0]} */ tier) => tierName(tier);
const ang = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) => hash01(x, z, salt) * Math.PI * 2;

/**
 * Every decal of the valley, by kind. `rung` 'low' thins the optional ones to about half of the whole; 'lite' has none.
 * @param {'high' | 'low' | 'lite'} [rung]
 * @returns {{ shade: Decal[], sun: Decal[] }}
 */
export function lightPlan(rung = 'high') {
  /** @type {Decal[]} */ const shade = [];
  /** @type {Decal[]} */ const sun = [];
  if (rung === 'lite') return { shade, sun };
  const low = rung === 'low';
  const [lx, lz] = LIGHT.lee;
  const trees = bigPlants();
  const radius = (/** @type {import('./bonebrookgreen.js').BigPlant} */ p) => (p.kind === 'fern' ? 0.55 * p.crown : 1.0 * p.crown);
  trees.forEach((p, i) => {
    const R = radius(p), cx = p.x + p.lean[0], cz = p.z + p.lean[1];
    // the pool of shade under the crown, thrown to the lee side, and the darker touch where the trunk stands in the earth
    shade.push({ x: cx + lx * R * 0.4, z: cz + lz * R * 0.4, rx: R * 2.0, rz: R * 1.6, yaw: ang(p.x, p.z, 71), s: 0.62, half: 0, phase: 0, shim: 0 });
    const r0 = p.kind === 'fern' ? 0.65 + p.trunk * 0.12 : 0.8 * p.crown;
    shade.push({ x: p.x + lx * r0 * 0.18, z: p.z + lz * r0 * 0.18, rx: r0, rz: r0 * 0.9, yaw: ang(p.x, p.z, 72), s: 0.7, half: 0, phase: 0, shim: 0 });
    if (low && i % 4 !== 0) return;
    for (let k = 0; k < 2; k++) {
      const a = ang(p.x, p.z, 80 + k), d = R * (0.45 + 0.75 * hash01(p.x, p.z, 82 + k)), r = 0.5 + 0.45 * hash01(p.x, p.z, 84 + k);
      shade.push({ x: cx + Math.cos(a) * d + lx * R * 0.3, z: cz + Math.sin(a) * d + lz * R * 0.3, rx: r * 1.3, rz: r * 1.1, yaw: a, s: 0.5, half: 1, phase: hash01(p.x, p.z, 86 + k), shim: 1 });
      const a2 = a + 2.4 + k, d2 = R * (0.85 + 0.6 * hash01(p.x, p.z, 88 + k)), r2 = 0.32 + 0.22 * hash01(p.x, p.z, 90 + k);
      sun.push({ x: cx + Math.cos(a2) * d2 + lx * R * 0.2, z: cz + Math.sin(a2) * d2 + lz * R * 0.2, rx: r2 * 1.3, rz: r2, yaw: a2, s: 0.8, half: 1, phase: hash01(p.x, p.z, 92 + k), shim: 1 });
    }
  });
  // what stands on the ground besides the trees: a faint shade on the lee side of each
  const prop = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ s, yaw = 0, lee = 0.2) =>
    shade.push({ x: x + lx * rx * lee, z: z + lz * rx * lee, rx, rz, yaw, s, half: 0, phase: 0, shim: 0 });
  prop(P.TENT.x + 0.4, P.TENT.z, 3.6, 3.1, 0.55);
  prop(P.FRAME.x, P.FRAME.z, 3.4, 2.3, 0.5);
  prop(P.NEST.x, P.NEST.z, 2.4, 2.1, 0.5);
  prop(P.LOOKOUT.x + 0.4, P.LOOKOUT.z - 0.3, P.LOOKOUT.r * 1.4, P.LOOKOUT.r * 1.25, 0.45);
  for (const a of P.ribArches()) for (const sgn of [-1, 1]) prop(a.x + Math.cos(a.yaw) * a.r * sgn, a.z - Math.sin(a.yaw) * a.r * sgn, 0.85, 0.75, 0.5);
  for (const t of P.STEPPING_STONES) prop(t.x, t.z, 0.85, 0.75, 0.45, 0, 0.1);
  // long pools of warm light on the open stretches of path, spaced unevenly and clear of the trees' shade
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, yaw = Math.atan2(-dz, dx);
    let t = 1 + 3 * hash01(ax, az, 100), n = 0;
    while (t < len - 1) {
      const x = ax + dx * t, z = az + dz * t, h = hash01(x, z, 101);
      const shaded = trees.some((p) => Math.hypot(x - p.x, z - p.z) < radius(p) * 1.2 + 1);
      if (!shaded && Math.hypot(x - P.CROSSROADS.x, z - P.CROSSROADS.z) > 2.5 && !(low && n++ % 2)) {
        sun.push({ x: x + (hash01(x, z, 102) - 0.5) * g.w * 0.3, z, rx: 1.5 + 1.7 * h, rz: g.w * (0.42 + 0.14 * hash01(x, z, 103)), yaw, s: 0.45 + 0.4 * hash01(x, z, 104), half: 0, phase: 0, shim: 0 });
      }
      t += 3.2 + 4.6 * hash01(x, z, 105);
    }
  }
  // wide warm glades of sun on the open ground between the crowns (light needs nothing to cast it; shade does): clear of every tree's shade and of the story points
  for (let i = 0, made = 0; i < 160 && made < 24; i++) {
    const x = -27 + 54 * hash01(i, 1, 110), z = -21 + 46 * hash01(i, 2, 110), rx = 3.4 + 2.6 * hash01(i, 3, 110), rz = 2.4 + 1.8 * hash01(i, 4, 110);
    if (P.brookGap(x, z) < 1 || trees.some((p) => Math.hypot(x - p.x, z - p.z) < radius(p) * 1.5 + rx * 0.6) || shade.some((d) => d.tint && Math.hypot(x - d.x, z - d.z) < 6)) continue;
    if (Math.hypot(x - P.TENT.x, z - P.TENT.z) < 5 || Math.hypot(x - P.FRAME.x, z - P.FRAME.z) < 5 || Math.hypot(x - P.NEST.x, z - P.NEST.z) < 4 || Math.hypot(x - P.LOOKOUT.x, z - P.LOOKOUT.z) < 6) continue;
    if (!(low && made++ % 2)) {
      const yaw = hash01(i, 5, 110) * Math.PI, k = 0.7 + 0.3 * hash01(i, 6, 110);
      shade.push({ x, z, rx, rz, yaw, s: k, half: 0, phase: 0, shim: 0, tint: LIGHT.glowTint, glade: true });
      sun.push({ x, z, rx: rx * 0.8, rz: rz * 0.8, yaw, s: k * 0.45, half: 0, phase: 0, shim: 0, glade: true });
    } else made++;
  }
  for (const d of shade) if (!d.tint) d.s *= SHADE_SCALE; // (the one number that keeps the deepest overlap at the 10% limit: the test samples the whole valley)
  return { shade, sun };
}

/** How much darker than unshaded the plan makes the ground at (x, z) (0 to 1, by luminance). */
export function darkAt(/** @type {{ shade: Decal[] }} */ plan, /** @type {number} */ x, /** @type {number} */ z) {
  let keep = 1;
  for (const d of plan.shade) {
    const [r, g, b] = d.tint ?? LIGHT.shadeTint, k = 1 - (0.2126 * r + 0.7152 * g + 0.0722 * b); // (the luminance it takes away at full strength)
    const c = Math.cos(d.yaw), s = Math.sin(d.yaw), px = x - d.x, pz = z - d.z;
    const u = (px * c - pz * s) / d.rx, v = (px * s + pz * c) / d.rz;
    if (u * u + v * v < 1) keep *= 1 - k * d.s * decalFalloff(d.half, u, v);
  }
  return 1 - keep;
}

/** The soft disc (left half) and the leafy dapple (right half), one small texture: strength in the red channel. Same every time. */
export function createLightTexture() {
  const W = 128, H = 64, data = new Uint8Array(W * H * 4);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const half = px < 64 ? 0 : 1, u = (((px % 64) + 0.5) / 64) * 2 - 1, v = ((py + 0.5) / H) * 2 - 1, f = Math.round(255 * decalFalloff(/** @type {0 | 1} */ (half), u, v)), o = (py * W + px) * 4;
    data[o] = f; data[o + 1] = f; data[o + 2] = f; data[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** One geometry of flat quads (two triangles each), lying just above the ground. */
export function decalGeometry(/** @type {Decal[]} */ list, /** @type {readonly number[]} */ base) {
  const n = list.length * 6, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), aux = new Float32Array(n * 3);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  list.forEach((d, i) => {
    const c = Math.cos(d.yaw), s = Math.sin(d.yaw);
    corners.forEach(([u, v], k) => {
      const o = i * 6 + k, a = u * d.rx, b = v * d.rz;
      pos[o * 3] = d.x + a * c + b * s; pos[o * 3 + 1] = LIGHT.lift; pos[o * 3 + 2] = d.z - a * s + b * c;
      uv[o * 2] = ((u * 0.5 + 0.5) * 0.5 * 0.985 + 0.0075) + d.half * 0.5; uv[o * 2 + 1] = v * 0.5 * 0.985 + 0.5;
      col.set(d.tint ?? base, o * 3);
      aux[o * 3] = d.s; aux[o * 3 + 1] = d.phase; aux[o * 3 + 2] = d.shim;
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aTint', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aAux', new THREE.BufferAttribute(aux, 3));
  return g;
}

const VERT = [
  'attribute vec3 aTint; attribute vec3 aAux; varying vec2 vUv; varying vec3 vTint; varying vec3 vAux;',
  'void main() { vUv = uv; vTint = aTint; vAux = aAux; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
].join('\n');
const FRAG = [
  'uniform sampler2D uTex; uniform float uTime; uniform float uSun; uniform float uDirect; varying vec2 vUv; varying vec3 vTint; varying vec3 vAux;',
  'void main() {',
  '  float f = texture2D(uTex, vUv).r * vAux.x * (1.0 + vAux.z * 0.3 * sin(uTime * 1.3 + vAux.y * 6.2832));',
  '#ifdef SHADE',
  '  vec3 m = mix(vec3(1.0), vTint, clamp(f, 0.0, 1.0));',
  '  gl_FragColor = vec4(mix(m, pow(m, vec3(0.4545)), uDirect), 1.0);', // (drawn straight to the screen, the numbers are already in screen colour)
  '#else',
  '  gl_FragColor = vec4(vTint * f * uSun, 1.0);',
  '#endif',
  '}',
].join('\n');

/** The decals as two meshes in the scene (shade multiplied over the ground, light added to it). */
export function createLight(/** @type {{ scene: THREE.Scene, parent?: THREE.Object3D | null, tier?: Parameters<typeof tierName>[0], reducedMotion?: boolean }} */ ctx) {
  const rung = lightRung(ctx.tier);
  if (rung === 'lite') return { update() {}, dispose() {}, triangles: 0, drawCalls: 0, meshes: /** @type {THREE.Mesh[]} */ ([]), plan: lightPlan('lite') };
  const plan = lightPlan(rung), tex = createLightTexture(), home = ctx.parent ?? ctx.scene;
  const uniforms = { uTex: { value: tex }, uTime: { value: 1.7 }, uSun: { value: 1 }, uDirect: { value: 0 } };
  const make = (/** @type {'shade' | 'sun'} */ kind) => {
    const geo = decalGeometry(plan[kind], kind === 'shade' ? LIGHT.shadeTint : LIGHT.sunTint);
    const mat = new THREE.ShaderMaterial({
      uniforms, vertexShader: VERT, fragmentShader: FRAG, defines: kind === 'shade' ? { SHADE: '' } : {}, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
      blending: kind === 'shade' ? THREE.MultiplyBlending : THREE.AdditiveBlending, premultipliedAlpha: kind === 'shade', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `bonebrook:light-${kind}`;
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 1; mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
    mesh.onBeforeRender = (renderer) => { uniforms.uDirect.value = renderer.getRenderTarget() ? 0 : 1; };
    home.add(mesh);
    return mesh;
  };
  const meshes = [make('shade'), make('sun')].filter((m) => m.geometry.attributes.position.count > 0);
  /** @type {THREE.DirectionalLight | null} */ let sun = null;
  let seen = 0;
  const still = !!ctx.reducedMotion;
  return {
    meshes, plan,
    triangles: meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0),
    drawCalls: meshes.length,
    /** The walk's clock (seconds) and the sun's strength: dusk dims the warm light. */
    update(/** @type {number} */ t) {
      if (!still) uniforms.uTime.value = t;
      if (!sun && seen++ % 60 === 0) ctx.scene.traverse((o) => { if (!sun && /** @type {THREE.DirectionalLight} */ (o).isDirectionalLight) sun = /** @type {THREE.DirectionalLight} */ (o); });
      uniforms.uSun.value = sun ? Math.max(0, Math.min(1, sun.intensity / SUN_INTENSITY)) : 1;
    },
    dispose() { for (const m of meshes) { home.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } tex.dispose(); },
  };
}

/**
 * Adds the light pass to the world's life object (same object back, with `light` on it): it moves with its update and goes with its dispose.
 * @template {{ dispose: () => void }} T
 * @param {T} base
 */
export function withLight(base, /** @type {{ scene: THREE.Scene, tier?: Parameters<typeof tierName>[0], reducedMotion?: boolean }} */ ctx) {
  const life = /** @type {{ dispose: () => void, update: (...a: unknown[]) => void }} */ (/** @type {unknown} */ (base));
  const light = createLight({ ...ctx, parent: ctx.scene.getObjectByName('bonebrook:life') }), update = life.update, done = life.dispose;
  let clock = 0;
  life.update = (dt, t, cat, cam) => { update(dt, t, cat, cam); clock += Math.min(/** @type {number} */ (dt), 0.1); light.update(clock); };
  life.dispose = () => { light.dispose(); done.call(life); };
  Object.assign(life, { light });
  return base;
}
