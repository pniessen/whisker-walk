// The chimney smoke over a set of pots (roofsair.js's header tells how it behaves). On its own so the Market, which
// only wants smoke, does not download the rest of the rooftop wind effects or the rooftops' plan.
import { hash01 } from './warehouselook.js';
import { puffMesh, puffShape, writePuff } from './smokepuffs.js';
import { downwind } from './roofswind.js';
import * as THREE from 'three';

/** @typedef {{ x: number, y: number, z: number }} Pos3 */ /** @typedef {Pos3 & { s: number, a: number }} Puff */
const TAU = Math.PI * 2;
const [WX, WZ] = downwind(); // the wind is frozen: read once

// --- the smoke ---------------------------------------------------------------

export const SMOKE = Object.freeze({ perPot: 7, life: 6, rise: 0.45, drift: 0.35, top: 3.2, size: Object.freeze([0.15, 0.55]), opacity: 0.35, color: 0xc6c2be });
const CURL = Object.freeze({ amp: 0.15, rate: 1.3, wave: 0.5 }); // m across the wind at the column's top; per s of age; per s of time
const FADE_IN = 0.1; // of a puff's life, fading in from nothing
const FADE_OUT = 0.4; // of a puff's life, fading out to nothing
const SPACING = 0.4; // of the gap between two puffs: how far each is shifted off the even spacing, at most
const SALT = Object.freeze({ curl: 71, spacing: 73 });

const ramp = (/** @type {number} */ u) => {
  const k = u <= 0 ? 0 : u >= 1 ? 1 : u;
  return k * k * (3 - 2 * k);
};

// Puff `i` of `pot`'s column at walk second `t`: out.x, .y, .z (its centre),
// .s (its radius) and .a (its alpha, 0..1: the shader's aFade). It rises,
// drifts downwind with a small curl and only grows (size[0] to size[1]); it
// fades in over the first FADE_IN of its life and out over the last
// FADE_OUT, so it is born and gone unseen. The puffs of a column are spread
// unevenly (each shifted off the even spacing by its own hash), so the column
// is no string of beads. Pure: the same column at the same time on every
// device.
/** @param {Pos3} pot @param {number} i @param {number} t */ export function puffAt(pot, i, t, out = /** @type {Puff} */ ({})) {
  const phase = (i + SPACING * hash01(pot.x + i, pot.z, SALT.spacing)) / SMOKE.perPot;
  const f = (((t / SMOKE.life + phase) % 1) + 1) % 1;
  const age = f * SMOKE.life;
  const curl = CURL.amp * f * Math.sin(CURL.rate * age - CURL.wave * t + hash01(pot.x, pot.z, SALT.curl) * TAU);
  out.x = pot.x + WX * SMOKE.drift * age - WZ * curl;
  out.z = pot.z + WZ * SMOKE.drift * age + WX * curl;
  out.y = pot.y + Math.min(SMOKE.top, SMOKE.rise * age);
  const [s0, s1] = SMOKE.size;
  out.s = s0 + (s1 - s0) * f * (2 - f); // swelling fast, then slower
  out.a = ramp(f / FADE_IN) * ramp((1 - f) / FADE_OUT);
  return out;
}

// The smoke over `pots` ([{ x, y, z }]): one InstancedMesh (roofsSmoke) of
// SMOKE.perPot puffs each, an icosahedron (20 triangles) with smooth normals.
// update(t) takes walk seconds and allocates nothing.
/** @param {THREE.Scene} scene @param {readonly unknown[]} pots each one a Pos3 (marketlife.js hands its chimneys as unknown[]) */ export function createRoofsSmoke(scene, pots,/** @type {{ reducedMotion?: boolean }} */ { reducedMotion = false } = {}) {
  const count = pots.length * SMOKE.perPot;
  const { mesh, fade } = puffMesh({ name: 'roofsSmoke', stream: 'roofs-smoke', count, color: SMOKE.color, opacity: SMOKE.opacity });
  const shapes = new Float32Array(count * 9);
  let n = 0;
  for (const pot of /** @type {readonly Pos3[]} */ (pots)) for (let i = 0; i < SMOKE.perPot; i++, n++) puffShape(pot, i, shapes, n * 9);
  const speed = reducedMotion ? 0.5 : 1;
  const at = { x: 0, y: 0, z: 0, s: 0, a: 0 };
  const e = mesh.instanceMatrix.array;
  const aFade = mesh.geometry.attributes.aFade;

  function update(/** @type {number} */ t) {
    const tt = t * speed;
    let k = 0;
    for (const pot of /** @type {readonly Pos3[]} */ (pots)) {
      for (let i = 0; i < SMOKE.perPot; i++, k++) {
        puffAt(pot, i, tt, at);
        writePuff(e, k, shapes, at);
        fade[k] = at.a;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    aFade.needsUpdate = true;
  }

  update(0);
  scene.add(mesh);
  return {
    mesh,
    update,
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
