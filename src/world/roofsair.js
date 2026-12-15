// =============================================================================
// WHAT THE WIND MOVES ON THE ROOFTOPS (Rooftops step 3, Task 5): the washing
// sways and three chimneys smoke, all from one wind (roofsplan.js ROOFS_WIND,
// which the weathervane shows).
//
// THE WASHING (S4) sways in the vertex shader of the cloth material the build
// already has (makeWashMaterial, an onBeforeCompile patch as
// render/rustle.js's heather). Each cloth vertex carries `aSway` (vec3): its
// drop under its line along the line's horizontal normal on the downwind
// side, and a phase (swayAttribute). The shader moves it out by k times that
// drop and lifts it a little (a swing, not a stretch):
//     k = rest + amp * (0.5 + 0.5 sin(flutter t + phase)) * (0.7 + 0.3 sin(gust t))
// so nothing on the line moves, the hem moves the most, always downwind, and
// never by more than 0.45 of its drop. The life writes walk seconds into
// uWashT once a frame; with no amplitude (reduced motion) it holds a still
// downwind lean of `rest`. washSwayAt is the same offset on the CPU, for the
// tests. No mesh, no allocation per frame; the drawn rest pose is the build's.
//
// THE SMOKE (S3) is one InstancedMesh of puffs, seven over each smoking pot
// (roofsplan.js SMOKE_POTS), always drawn (S12). Each puff is a pure function
// of its pot, its number and the walk's time (puffAt): it rises, drifts
// downwind with a small curl, grows, fades out and is gone, then is born
// again at the pot, fading in. Soft wisps, not stones: smooth normals, a pale
// thin colour, the rim of each puff faded in its fragment shader (an
// onBeforeCompile patch, so its facets vanish), its fade per instance
// (aFade), and each puff turned and squashed its own fixed way (puffShape).
// Made inside withLocalUuids, so it draws nothing on Math.random. Under
// reduced motion it runs at half speed.
//
// THE SMOKE RING (Rooftops step 5, Task 5, R6) is the warm chimney's moment:
// one flat torus over its pot (roofsplan.js SMOKE_POTS[0]) that the moments
// (roofsmoments.js) puff while she sits still by the stack or naps there. A
// puff rises RING.rise, grows to RING.grow times, drifts RING.drift downwind
// and fades out over RING.time (ringAt: eased out, every part one way), then
// the ring is hidden until the next. Twice as long under reduced motion.
// =============================================================================
import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { puffShape } from './smokepuffs.js';
import { downwind } from './roofswind.js';

/** @typedef {{ x: number, y: number, z: number }} Pos3 */ /** @typedef {Pos3 & { s: number, a: number }} Puff */ /** @typedef {{ y: number, scale: number, opacity: number, drift: number }} Ring */
const TAU = Math.PI * 2;
const [WX, WZ] = downwind(); // the wind is frozen: read once

// --- the washing -------------------------------------------------------------

export const WASH = Object.freeze({ amp: 0.3, rest: 0.12, flutter: 1.9, gust: 0.12 });

// Patch the cloth material so its vertices sway by their aSway. Returns the
// uniforms, kept on material.userData.wash for the life (and the tests) to find.
export function makeWashMaterial(/** @type {THREE.Material} */ material) {
  const uniforms = {
    uWashT: { value: 0 },
    uWashAmp: { value: WASH.amp },
    uWashRest: { value: WASH.rest },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 aSway;
uniform float uWashT;
uniform float uWashAmp;
uniform float uWashRest;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float wk = uWashRest + uWashAmp * (0.5 + 0.5 * sin(${WASH.flutter.toFixed(3)} * uWashT + aSway.z)) * (0.7 + 0.3 * sin(${WASH.gust.toFixed(3)} * uWashT));
  transformed.xz += aSway.xy * wk;
  transformed.y += length(aSway.xy) * wk * wk * 0.5;
}`);
  };
  material.customProgramCacheKey = () => 'roofs-wash-v1';
  material.userData.wash = uniforms;
  return uniforms;
}

// The horizontal normal of a line running along (dx, dz), on its downwind
// side: [nx, nz], unit.
export function downwindSide(/** @type {number} */ dx, /** @type {number} */ dz) {
  const l = Math.hypot(dx, dz) || 1;
  const [nx, nz] = [-dz / l, dx / l];
  return nx * WX + nz * WZ >= 0 ? [nx, nz] : [-nx, -nz];
}

// Adds `aSway` to a (non-indexed or indexed) geometry: (nx * depth, nz *
// depth, phase), depth = max(0, lineY - y). `nx = nz = 0` gives a piece that
// never moves (the bicycle's tyres in the same bucket).
/** @param {THREE.BufferGeometry} geometry @param {{ lineY: number, nx: number, nz: number, phase: number }} line */ export function swayAttribute(geometry, { lineY, nx, nz, phase }) {
  const p = geometry.attributes.position;
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const depth = Math.max(0, lineY - p.getY(i));
    a[i * 3] = nx * depth;
    a[i * 3 + 1] = nz * depth;
    a[i * 3 + 2] = phase;
  }
  geometry.setAttribute('aSway', new THREE.BufferAttribute(a, 3));
  return geometry;
}

// The shader's offset on the CPU. `sway` is one vertex's aSway as { x, z,
// phase } (its first, second and third component); `out` gets the offset
// { x, y, z } at walk second `t` with amplitude `amp`.
/** @param {{ x: number, z: number, phase: number }} sway @param {number} t @param {number} amp */ export function washSwayAt(sway, t, amp, out = /** @type {Pos3} */ ({})) {
  const k = WASH.rest + amp * (0.5 + 0.5 * Math.sin(WASH.flutter * t + sway.phase)) * (0.7 + 0.3 * Math.sin(WASH.gust * t));
  const depth = Math.hypot(sway.x, sway.z);
  out.x = sway.x * k;
  out.z = sway.z * k;
  out.y = depth * k * k * 0.5;
  return out;
}

// --- the smoke: roofssmoke.js (its own module, for the Market) --------------------

export { SMOKE, puffAt, createRoofsSmoke } from './roofssmoke.js';
export { puffShape }; // smokepuffs.js: the Farm's chimney uses it too

// --- the smoke ring (Rooftops step 5) ----------------------------------------

export const RING = Object.freeze({ time: 3.2, rise: 1.4, grow: 2.4, opacity: 0.75, drift: 0.5, every: 7 });
const RING_COLOR = 0xd8d4cc;
export const RING_TILT = (35 * Math.PI) / 180;

// A puff's look at `u` (0 at the pot, 1 gone) into `out`: its height over the
// pot, its scale, its opacity and how far downwind it has gone. Eased out (it
// leaves the pot briskly and slows); y, scale and drift only grow, the
// opacity only falls, and it stays visible most of the way. Pure.
/** @param {number} u */ export function ringAt(u, out = /** @type {Ring} */ ({})) {
  const k = u <= 0 ? 0 : u >= 1 ? 1 : u;
  const e = 1 - (1 - k) * (1 - k);
  out.y = RING.rise * e;
  out.scale = 1 + (RING.grow - 1) * e;
  out.opacity = RING.opacity * (1 - k * k);
  out.drift = RING.drift * e;
  return out;
}

// The ring over `pot` ({ x, y, z }): one mesh (roofsRing), a torus of 320
// triangles (fix wave, M3: 5 x 14 sides read as a flat slab), casting
// nothing, hidden between puffs. puff(eye) starts one (again from the pot if
// one is still rising), lying flat, or with `eye` (the camera's position at
// the puff) tilted RING_TILT toward it, turned about the up axis to face it,
// so the camera sees the hole; update(dt) takes the frame's seconds and
// allocates nothing.
/** @param {THREE.Scene} scene @param {Pos3} pot */ export function createSmokeRing(scene, pot,/** @type {{ reducedMotion?: boolean }} */ { reducedMotion = false } = {}) {
  const mesh = withLocalUuids('roofs-ring', () => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.045, 8, 20),
      new THREE.MeshBasicMaterial({ color: RING_COLOR, transparent: true, opacity: RING.opacity, depthWrite: false }),
    );
    m.name = 'roofsRing';
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData.noCast = true;
    m.rotation.order = 'YXZ'; // turned to face the camera, then tilted toward it
    m.rotation.x = Math.PI / 2; // the torus's hole points up
    m.visible = false;
    return m;
  });
  const time = RING.time * (reducedMotion ? 2 : 1);
  const at = { y: 0, scale: 1, opacity: 0, drift: 0 };
  let age = -1; // seconds into the puff; < 0 between puffs

  function place() {
    ringAt(age / time, at);
    mesh.position.set(pot.x + WX * at.drift, pot.y + at.y, pot.z + WZ * at.drift);
    mesh.scale.setScalar(at.scale);
    mesh.material.opacity = at.opacity;
  }

  scene.add(mesh);
  return {
    mesh,
    puff(eye = /** @type {{ x: number, z: number } | null} */ (null)) {
      age = 0;
      const dx = eye ? eye.x - pot.x : 0;
      const dz = eye ? eye.z - pot.z : 0;
      if (dx * dx + dz * dz > 1e-8) {
        mesh.rotation.y = Math.atan2(dx, dz); // its local +z toward the camera
        mesh.rotation.x = Math.PI / 2 + RING_TILT; // the hole's top side leans toward it
      } else {
        mesh.rotation.y = 0;
        mesh.rotation.x = Math.PI / 2;
      }
      mesh.visible = true;
      place();
    },
    update(/** @type {number} */ dt) {
      if (age < 0) return;
      age += dt;
      if (age >= time) {
        age = -1;
        mesh.visible = false;
        return;
      }
      place();
    },
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
