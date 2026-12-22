// The farmhouse chimney smokes (docs/beauty-backlog.md FRM-4): a few slow puffs
// rising and drifting with the world's wind (render/grass.js WIND_DIR, which the
// grass and clouds use). One InstancedMesh (farmSmoke), no shadow, no collider,
// built by the Farm's life on the shared puffs (smokepuffs.js). Thin by day; at
// dusk a little thicker and warm-lit. Under reduced motion the column stands
// still. A low tier draws fewer puffs; the lite one none.
import { hash01 } from './warehouselook.js';
import { puffMesh, puffShape, writePuff } from './smokepuffs.js';
import { WIND_DIR } from '../render/winddir.js';

/** @typedef {import('./smokepuffs.js').Pos3} Pos3 */ /** @typedef {import('./smokepuffs.js').Puff} Puff */
/** @typedef {{ name?: string, rung?: number, shadows?: boolean }} Tier */
export const FARM_SMOKE = Object.freeze({
  puffs: 7, lowPuffs: 4, life: 8, rise: 0.34, drift: 0.28, size: Object.freeze([0.16, 0.5]),
  day: Object.freeze({ color: 0xdcd9d4, opacity: 0.42, emissive: 0x000000 }),
  dusk: Object.freeze({ color: 0xf2d2b4, opacity: 0.55, emissive: 0x4a2a18 }),
});
const [WX, WZ] = WIND_DIR;

const ramp = (/** @type {number} */ u) => {
  const k = u <= 0 ? 0 : u >= 1 ? 1 : u;
  return k * k * (3 - 2 * k);
};

// How many puffs `tier` draws.
export function farmSmokeCount(/** @type {Tier | null | undefined} */ tier) {
  if (tier && (tier.name === 'lite' || tier.shadows === false)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return FARM_SMOKE.lowPuffs;
  return FARM_SMOKE.puffs;
}

// Puff `i` of `n` over `pot` at walk second `t` into `out` (centre, radius s,
// alpha a): it rises, leans further downwind the older it is (the wind takes it
// as it slows), swells, fades in and then out. Pure.
/** @param {Pos3} pot @param {number} i @param {number} n @param {number} t */ export function farmPuffAt(pot, i, n, t, out = /** @type {Puff} */ ({})) {
  const { life, rise, drift, size } = FARM_SMOKE;
  const phase = (i + 0.4 * hash01(i, n, 41)) / n;
  const f = (((t / life + phase) % 1) + 1) % 1;
  const age = f * life;
  const curl = 0.12 * f * Math.sin(1.2 * age - 0.5 * t + i * 2.4);
  const along = drift * age * (0.4 + 0.6 * f);
  out.x = pot.x + WX * along - WZ * curl;
  out.z = pot.z + WZ * along + WX * curl;
  out.y = pot.y + rise * age;
  out.s = size[0] + (size[1] - size[0]) * f * (2 - f);
  out.a = ramp(f / 0.1) * ramp((1 - f) / 0.45);
  return out;
}

// The smoke over `pot` (the chimney's cap). update(t) takes walk seconds and
// allocates nothing. null where the tier draws none.
/** @param {import('three').Scene} scene @param {Pos3} pot @param {{ reducedMotion?: boolean, dusk?: boolean, tier?: Tier | null }} [opts] */
export function createFarmSmoke(scene, pot, { reducedMotion = false, dusk = false, tier = null } = {}) {
  const n = farmSmokeCount(tier);
  if (!n) return null;
  const look = dusk ? FARM_SMOKE.dusk : FARM_SMOKE.day;
  const { mesh, fade } = puffMesh({ name: 'farmSmoke', stream: 'farm-smoke', count: n, color: look.color, opacity: look.opacity });
  mesh.material.emissive.setHex(look.emissive);
  const shapes = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) puffShape(pot, i, shapes, i * 9);
  const at = { x: 0, y: 0, z: 0, s: 0, a: 0 };
  const e = mesh.instanceMatrix.array;
  const aFade = mesh.geometry.attributes.aFade;

  function draw(/** @type {number} */ t) {
    for (let i = 0; i < n; i++) {
      farmPuffAt(pot, i, n, t, at);
      writePuff(e, i, shapes, at);
      fade[i] = at.a;
    }
    mesh.instanceMatrix.needsUpdate = true;
    aFade.needsUpdate = true;
  }

  draw(0);
  scene.add(mesh);
  return {
    mesh,
    update(/** @type {number} */ t) { if (!reducedMotion) draw(t); },
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
