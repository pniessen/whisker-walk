// Chimney smoke over the street houses (Neighborhood beauty pass): a thin curl rising from each house that has a chimney,
// leaning with the world's wind (render/grass.js WIND_DIR). One InstancedMesh (neighborhoodSmoke) for the whole street on the
// shared puffs (smokepuffs.js, as the Farm and the Rooftops use), no shadow, no collider, no light. Added by the area's life(),
// so the day build and its pins do not move. No random draws: hash01 only. A low tier draws half the puffs, the lite one none;
// under reduced motion the curl stands still in a gentle column. No text.
import { hash01 } from './warehouselook.js';
import { puffMesh, puffShape, writePuff } from './smokepuffs.js';
import { WIND_DIR } from '../render/grass.js';

/** @typedef {import('./smokepuffs.js').Pos3} Pos3 */ /** @typedef {import('./smokepuffs.js').Puff} Puff */
/** @typedef {{ name?: string, rung?: number, shadows?: boolean }} Tier */
export const STREET_SMOKE = Object.freeze({
  perChimney: 4, lowPerChimney: 2, life: 7, rise: 0.3, drift: 0.2, size: Object.freeze([0.1, 0.32]), cap: 4.95, still: 3.2,
  day: Object.freeze({ color: 0xe0ddd8, opacity: 0.4, emissive: 0x000000 }),
  dusk: Object.freeze({ color: 0xf2d6bc, opacity: 0.5, emissive: 0x3a2214 }),
});
const [WX, WZ] = WIND_DIR;
const ramp = (/** @type {number} */ u) => { const k = u <= 0 ? 0 : u >= 1 ? 1 : u; return k * k * (3 - 2 * k); };

// The chimney caps of `lots` (rows [x, z, color, roof, surface, look]) in world space, in row order.
/** @param {readonly (readonly unknown[])[]} lots @returns {Pos3[]} */
export function chimneyPots(lots) {
  /** @type {Pos3[]} */ const pots = [];
  for (const row of lots) {
    const look = /** @type {{ chimney?: number[] } | undefined} */ (row[5]);
    if (look?.chimney) pots.push({ x: /** @type {number} */ (row[0]) + look.chimney[0], y: STREET_SMOKE.cap, z: /** @type {number} */ (row[1]) + look.chimney[1] });
  }
  return pots;
}

// Puffs per chimney on `tier`: none on lite (or shadows off), half on low.
export function streetSmokeCount(/** @type {Tier | null | undefined} */ tier) {
  if (tier && (tier.name === 'lite' || tier.shadows === false)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return STREET_SMOKE.lowPerChimney;
  return STREET_SMOKE.perChimney;
}

// Puff `i` of `n` over `pot` at walk second `t` into `out`. Pure.
/** @param {Pos3} pot @param {number} i @param {number} n @param {number} t */
export function streetPuffAt(pot, i, n, t, out = /** @type {Puff} */ ({})) {
  const { life, rise, drift, size } = STREET_SMOKE;
  const f = ((((t / life) + (i + 0.3 * hash01(pot.x + i, pot.z, 53)) / n) % 1) + 1) % 1;
  const age = f * life;
  const curl = 0.08 * f * Math.sin(1.4 * age - 0.4 * t + i * 2.1);
  const along = drift * age * (0.4 + 0.6 * f);
  out.x = pot.x + WX * along - WZ * curl;
  out.z = pot.z + WZ * along + WX * curl;
  out.y = pot.y + rise * age;
  out.s = size[0] + (size[1] - size[0]) * f * (2 - f);
  out.a = ramp(f / 0.12) * ramp((1 - f) / 0.45);
  return out;
}

// The street's smoke over `pots`; update(dt) takes seconds since the last frame and allocates nothing. null where the tier draws none.
/** @param {import('three').Scene | null | undefined} scene @param {readonly Pos3[]} pots @param {{ reducedMotion?: boolean, dusk?: boolean, tier?: Tier | null }} [opts] */
export function addStreetSmoke(scene, pots, { reducedMotion = false, dusk = false, tier = null } = {}) {
  const n = streetSmokeCount(tier);
  if (!scene || !n || !pots.length) return null;
  const look = dusk ? STREET_SMOKE.dusk : STREET_SMOKE.day;
  const { mesh, fade } = puffMesh({ name: 'neighborhoodSmoke', stream: 'neighborhood-smoke', count: n * pots.length, color: look.color, opacity: look.opacity });
  mesh.material.emissive.setHex(look.emissive);
  mesh.userData = { noCast: true, dressing: true };
  const shapes = new Float32Array(n * pots.length * 9);
  pots.forEach((pot, p) => { for (let i = 0; i < n; i++) puffShape(pot, i, shapes, (p * n + i) * 9); });
  const at = { x: 0, y: 0, z: 0, s: 0, a: 0 };
  const e = mesh.instanceMatrix.array;
  const aFade = mesh.geometry.attributes.aFade;
  let clock = 0;
  function draw(/** @type {number} */ t) {
    pots.forEach((pot, p) => { for (let i = 0; i < n; i++) { streetPuffAt(pot, i, n, t, at); writePuff(e, p * n + i, shapes, at); fade[p * n + i] = at.a; } });
    mesh.instanceMatrix.needsUpdate = true;
    aFade.needsUpdate = true;
  }
  draw(reducedMotion ? STREET_SMOKE.still : 0);
  scene.add(mesh);
  return {
    mesh,
    update(/** @type {number} */ dt) { if (!reducedMotion) { clock += dt; draw(clock); } },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); },
  };
}
