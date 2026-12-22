// =============================================================================
// SUNSET SAVANNA: WIND AND MOTION. A breeze crosses the plain from the south-west, and what stands there answers it, each in its own time: the flat acacia crowns heave and settle, the grass tufts and reed
// clumps lean and spring back (a pale swell runs over their tips as a gust passes), the gazelle ribbon ripples between its poles and the two pole pennants stream. All of it is a small vertex sway in the
// shader of meshes that already exist (each vertex carries `aSway`, 0 where it is fixed, 1 at a free tip), so no collider, perch or job spot moves and it costs no draw and no triangle. Extra: a few dry
// acacia leaves and grass seeds drift past the cat on the breeze (one instanced draw, at most 400 triangles). Everything is a pure function of the walk's second; reduced motion hides the drift and holds one pleasant, gently
// leaning frame. LOW halves the sway and the drift, LITE has neither. Draws no random number and reads no clock.
// =============================================================================
import * as THREE from 'three';
import { ACACIAS, RIBBON_LINE as R, SAVANNA_BOUNDS as B, savannaColliders } from './savannaplan.js';
import { decorColliders } from './savannadecor.js';
import { hash01 } from './hashmath.js';

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** The breeze's heading (a unit vector over the ground, towards the north-east: the grass leans away from the south-west). */
export const WIND_DIR = Object.freeze({ x: 0.9, z: -0.436 });
/** The walk second the reduced-motion frame stands at, and its lean. */
export const STILL_T = 9;
export const STILL_AMP = 0.55;
/** The pennants and the ribbon: the pole at `x1`/`x2`, `len` a pennant's length, `y` its middle; the ribbon hangs `hang` below the line at `RIBBON_Y`. */
export const CLOTH = Object.freeze({ len: 1.5, tall: 0.5, y: 2.0, ribbonY: 1.7, hang: 0.15, segs: 40, pennantSegs: 4 });
/** How many drifting bits at each setting, and the box (metres) round the cat they live in. */
export const DRIFT = Object.freeze({ high: 64, low: 32, lite: 0, box: 26, top: 2.6 });

/** 1 on the full setting, 0.5 on LOW, 0 on LITE. */
export function swayScale(/** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ tier) {
  if (!tier) return 1;
  if (tier.name === 'lite') return 0;
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
}

/** How freely the point (x, y, z) of mesh `name` moves: 0 fixed .. 1 free. Crowns by how far out from their trunk (the middle holds, the rim moves); grass and reeds by height; cloth by how far along it is. */
export function swayWeight(/** @type {string} */ name, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (name === 'savanna:leaf') {
    /** @type {typeof ACACIAS[number] | null} */ let best = null;
    let bd = 99;
    for (const a of ACACIAS) { const d = Math.hypot(x - a.x, z - a.z); if (d < bd) { bd = d; best = a; } }
    return best && bd < 7 ? 0.3 + 0.7 * clamp01(bd / (2.8 * best.s)) : 0;
  }
  if (name === 'savanna:tuft' || name === 'savanna:decorsoft') return y < 0.12 ? 0 : clamp01((y - 0.1) / 1.0) ** 1.3;
  if (name === 'savanna:pole') {
    const nearLine = Math.abs(z - R.z1) < 0.25;
    if (!nearLine) return 0;
    for (const px of [R.x1, R.x2]) { // a pennant: fixed at its pole, free at its tip
      if (y > CLOTH.y - 0.25 && y < CLOTH.y + 0.25 && x > px + 0.1 && x < px + CLOTH.len + 0.15) return clamp01((x - px - 0.1) / CLOTH.len) ** 1.1;
    }
    if (Math.abs(y - CLOTH.ribbonY) < 0.02 + CLOTH.hang && y > CLOTH.ribbonY - CLOTH.hang - 0.02 && y <= CLOTH.ribbonY + 0.02 && x > R.x1 + 0.12 && x < R.x2 - 0.12) { // the ribbon: fixed at both poles, freest mid-way, hem freer than top
      const u = (x - R.x1) / (R.x2 - R.x1), hem = (CLOTH.ribbonY - y) / CLOTH.hang;
      return clamp01(Math.sin(Math.PI * u) * 0.5 + 0.3 * hem * Math.sin(Math.PI * u)) * Math.min(1, (x - R.x1 - 0.12) * 3, (R.x2 - 0.12 - x) * 3);
    }
  }
  return 0;
}

/** The gust, 0..1, at walk second t: a slow swell and a quicker flutter on it. Pure. */
export function windAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.73 + 1.1)); }

/** The uniforms every swaying mesh shares (the life drives them). */
export function windUniforms() { return { uWindT: { value: STILL_T }, uWindAmp: { value: 0 } }; }

const GUST_FN = `
float wwGust(vec2 p) {
  float along = p.x * 0.9 - p.y * 0.436;
  float g = 0.5 + 0.5 * sin(uWindT * 0.6 - along * 0.085); // a swell about 74 m long that crosses the plain at about 7 m a second
  return g * g;
}`;

/** Gives `mesh` its `aSway` attribute and its own copy of the paint material, patched; `uniforms` are shared by every swaying mesh. Returns false when the mesh moves nothing. */
export function addSway(/** @type {THREE.Mesh} */ mesh, /** @type {ReturnType<typeof windUniforms>} */ uniforms) {
  const pos = mesh.geometry.attributes.position;
  const w = new Float32Array(pos.count);
  let any = false;
  for (let i = 0; i < pos.count; i++) { w[i] = swayWeight(mesh.name, pos.getX(i), pos.getY(i), pos.getZ(i)); if (w[i] > 0) any = true; }
  if (!any) return false;
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const crown = mesh.name === 'savanna:leaf', cloth = mesh.name === 'savanna:pole';
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;${GUST_FN}`)
      .replace('#include <color_vertex>', `#include <color_vertex>\n#ifdef USE_COLOR\n  ${crown || cloth ? '' : 'vColor.rgb *= 1.0 + 0.3 * wwGust(position.xz) * aSway * uWindAmp;'}\n#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec2 wd = vec2(0.9, -0.436);
  float gu = wwGust(transformed.xz);
  float ph = uWindT * ${crown ? '0.9' : cloth ? '3.1' : '1.7'} + transformed.x * ${cloth ? '1.3' : '0.37'} + transformed.z * 0.29;
  float lean = aSway * uWindAmp * (0.35 + 0.65 * gu);
  float flut = sin(ph) * ${crown ? '0.25' : '0.35'} + 0.65;
  ${cloth ? `transformed.xz += wd * lean * 0.12 * flut;
  transformed.y += sin(ph * 1.3 + transformed.x * 0.5) * aSway * uWindAmp * 0.07;
  transformed.z += sin(ph * 0.8 + 1.1) * aSway * uWindAmp * 0.1;` : crown ? `transformed.xz += wd * lean * 0.8 * flut;
  transformed.y += sin(ph * 0.7 + transformed.z * 0.4) * aSway * uWindAmp * 0.14;` : `transformed.xz += wd * lean * 0.5 * flut;
  transformed.xz += vec2(-wd.y, wd.x) * sin(ph * 1.4 + 2.0) * aSway * uWindAmp * 0.07;
  transformed.y -= lean * lean * 0.2;`}
}`);
  };
  mat.customProgramCacheKey = () => `savanna-sway-${mesh.name}`;
  mat.needsUpdate = true;
  mesh.material = mat;
  mesh.userData.wind = uniforms;
  return true;
}

// ---- the drifting bits: dry acacia leaves and pale grass seeds -------------------------------------------------------------------------------------
/** Where bit `i` is at walk second `t` for a cat at (cx, cz): written into `out` (x, y, z, spin). It rides the breeze across a box round the cat and wraps, so one is always in view; pure. */
export function driftPos(/** @type {number} */ i, /** @type {number} */ t, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {{ x: number, y: number, z: number, spin: number }} */ out) {
  const box = DRIFT.box, speed = 0.55 + hash01(i, 1, 91) * 0.7, bx = hash01(i, 2, 91) * box, bz = hash01(i, 3, 91) * box;
  const rx = bx + WIND_DIR.x * speed * t, rz = bz + WIND_DIR.z * speed * t;
  const wrap = (/** @type {number} */ v, /** @type {number} */ c) => c - box / 2 + (((v - (c - box / 2)) % box) + box) % box;
  const phase = hash01(i, 4, 91) * 6.28;
  out.x = wrap(rx + Math.sin(t * 0.8 + phase) * 0.6, cx);
  out.z = wrap(rz + Math.cos(t * 0.6 + phase) * 0.5, cz);
  out.y = 0.7 + hash01(i, 5, 91) * (DRIFT.top - 0.5) + Math.sin(t * 1.1 + phase * 2) * 0.25;
  out.spin = t * (1.5 + hash01(i, 6, 91) * 2) + phase;
}

const SOLIDS = [...savannaColliders(), ...decorColliders()]; // everything the cat cannot walk through: a drifting bit never passes through one
/** True where a bit at (x, z) is clear of every collider by 0.4 m (it may pass over water and the trail: it flies). */
export function driftClear(/** @type {number} */ x, /** @type {number} */ z) {
  for (let k = 0; k < SOLIDS.length; k++) { const c = SOLIDS[k]; if (Math.hypot(x - c.x, z - c.z) < c.r + 0.4) return false; }
  return true;
}

/** One dry leaf: a folded diamond (4 triangles) about 0.135 m long (12 to 15 cm with the instance scale). */
function leafGeometry() {
  const g = new THREE.BufferGeometry();
  const F = [0, 0.01, -0.0675], K = [0, 0.01, 0.0675], Rr = [0.025, 0, 0.006], L = [-0.025, 0, 0.006], C = [0, -0.008, 0.02]; // the two tips, the two edges and the fold
  const v2 = [...F, ...Rr, ...C, ...C, ...Rr, ...K, ...F, ...C, ...L, ...C, ...K, ...L];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v2), 3));
  g.computeVertexNormals();
  return g;
}

/** The wind's life: drives the shared uniforms and the drifting bits. `scene` holds the swaying meshes (the stage's draw patched them). */
export function createSavannaWind(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, shadows?: boolean, rung?: number } | null }} */ ctx) {
  const still = !!ctx.reducedMotion, scale = swayScale(ctx.tier);
  const winds = /** @type {ReturnType<typeof windUniforms>[]} */ ([]);
  for (const n of ['savanna:leaf', 'savanna:tuft', 'savanna:decorsoft', 'savanna:pole']) {
    const u = /** @type {ReturnType<typeof windUniforms> | undefined} */ (ctx.scene.getObjectByName(n)?.userData.wind);
    if (u) winds.push(u);
  }
  const setWind = (/** @type {number} */ t, /** @type {number} */ amp) => { for (const u of winds) { u.uWindT.value = t; u.uWindAmp.value = amp * scale; } };
  setWind(STILL_T, STILL_AMP);

  const rung = scale >= 1 ? 'high' : scale > 0 ? 'low' : 'lite';
  const n = DRIFT[rung];
  /** @type {THREE.InstancedMesh | null} */ let mesh = null;
  const dummy = new THREE.Object3D(), pos = { x: 0, y: 0, z: 0, spin: 0 };
  const paintBits = (/** @type {number} */ t, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ camX = cx, /** @type {number} */ camZ = cz) => {
    if (!mesh) return;
    for (let i = 0; i < n; i++) {
      driftPos(i, t, cx, cz, pos);
      dummy.position.set(pos.x, pos.y, pos.z);
      dummy.rotation.set(Math.sin(pos.spin * 0.7) * 0.8, pos.spin, Math.cos(pos.spin * 0.9) * 0.8);
      dummy.scale.setScalar(!driftClear(pos.x, pos.z) ? 0 : (0.9 + hash01(i, 7, 91) * 0.2) * clamp01((Math.min(Math.hypot(pos.x - camX, pos.z - camZ), Math.hypot(pos.x - cx, pos.z - cz) + 1) - 3.5) / 3)); // (a bit within 3.5 m of the camera shrinks away: never a big shard across the picture)
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  if (n > 0) {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: false, side: THREE.DoubleSide, color: 0xffffff });
    mesh = new THREE.InstancedMesh(leafGeometry(), mat, n);
    mesh.name = 'savanna:drift';
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.userData.noMerge = true; mesh.userData.noCast = true; mesh.userData.noContactShadow = true;
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const k = hash01(i, 8, 91); // dry olive and tawny leaves (none pale enough to read as paper or a flat patch)
      mesh.setColorAt(i, c.setHex(k < 0.5 ? 0x6e6a2c : 0x8f5e26));
    }
    ctx.scene.add(mesh);
    paintBits(STILL_T, B.minX + 12, B.maxZ - 10);
    if (still) mesh.visible = false; // (reduced motion: nothing hangs in mid-air; the sway, pennants and ground leaves stay)
  }
  const bounds = { x: 0, z: 0 };
  return {
    /** Moves the breeze on to walk second t (a held frame under reduced motion). */
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ camera) {
      if (still || scale === 0) return;
      setWind(t, 0.35 + 0.65 * windAt(t));
      bounds.x = cat?.x ?? 0; bounds.z = cat?.z ?? 0;
      paintBits(t, bounds.x, bounds.z, camera?.position?.x ?? bounds.x, camera?.position?.z ?? bounds.z);
    },
    /** What the wind shows now (a test reads it). */
    state: () => ({ t: winds[0]?.uWindT.value ?? 0, amp: winds[0]?.uWindAmp.value ?? 0, meshes: winds.length, drift: n }),
    /** Triangles the drift draws. */
    triangles: () => (mesh ? n * 4 : 0),
    mesh,
    dispose() {
      setWind(STILL_T, 0);
      if (mesh) { ctx.scene.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh.dispose(); }
    },
  };
}
