// CLOCKBEND beauty pass: thin grey smoke curls from five pots of the terrace's chimney crowd. The pots' places come from the SAME numbers drawTerrace uses (terracePot, below), so a curl always
// stands on a drawn pot. One InstancedMesh of soft puffs (smokepuffs.js), no shadow, no light, no collider; slow, grey, drifting with the world's wind and fading in the drizzle. No random number:
// every little change is hash01 of the chimney's own number. Reduced motion freezes it at one fixed frame; a low tier draws about half; the lite or bare tier none.
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { puffMesh, puffShape, writePuff } from './smokepuffs.js';
import { WIND_DIR } from '../render/winddir.js';

/** @typedef {import('./smokepuffs.js').Pos3} Pos3 */ /** @typedef {import('./smokepuffs.js').Puff} Puff */
/** @typedef {{ name?: string, rung?: number, shadows?: boolean, bare?: boolean }} Tier */

/** House `i` of the terrace: its middle (x) and the height of its eaves. Pure. */
export function terraceHouse(/** @type {number} */ i) {
  const T = P.TERRACE, w = (T.maxX - T.minX) / T.houses, x0 = T.minX + i * w, x1 = x0 + w - 0.12;
  return { cx: (x0 + x1) / 2, ht: 6.4 + hash01(i, 1, 910) * 2.2 };
}
/** Pot `k` (0..4) of house `i`: its place on the stack, its foot (y) and its height (h). Pure. */
export function terracePot(/** @type {number} */ i, /** @type {number} */ k) {
  const { cx, ht } = terraceHouse(i);
  return { x: cx - 0.55 + k * 0.275, z: P.TERRACE.minZ + 1.2, y: ht + 1.5, h: 0.45 + hash01(i, k, 913) * 0.2 };
}

export const TERRACE_SMOKE = Object.freeze({
  houses: Object.freeze([1, 4, 6, 9, 11]), pot: 2, perChimney: 6, lowPerChimney: 3, life: 12, rise: 0.36, drift: 0.3, size: Object.freeze([0.3, 1.1]), still: 5.5, color: 0xc8cacc, opacity: 0.4,
});
const [WX, WZ] = WIND_DIR;
const ramp = (/** @type {number} */ u) => { const k = u <= 0 ? 0 : u >= 1 ? 1 : u; return k * k * (3 - 2 * k); };

/** Puffs per chimney for `tier`: 0 for lite or bare, half for low. */
export function terraceSmokePerChimney(/** @type {Tier | null | undefined} */ tier) {
  if (tier && (tier.name === 'lite' || tier.bare || tier.shadows === false)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return TERRACE_SMOKE.lowPerChimney;
  return TERRACE_SMOKE.perChimney;
}

/** The chimneys that smoke: the top of each chosen pot. Pure. */
export function smokingPots() {
  return TERRACE_SMOKE.houses.map((i) => { const p = terracePot(i, TERRACE_SMOKE.pot); return { x: p.x, y: p.y + p.h, z: p.z }; });
}

/** Puff `i` of `n` over `pot` at walk second `t` into `out` (centre, radius s, alpha a). Pure. */
export function terracePuffAt(/** @type {Pos3} */ pot, /** @type {number} */ i, /** @type {number} */ n, /** @type {number} */ t, out = /** @type {Puff} */ ({})) {
  const { life, rise, drift, size } = TERRACE_SMOKE;
  const f = (((t / life + (i + 0.4 * hash01(i, n, 41)) / n) % 1) + 1) % 1, age = f * life;
  const curl = 0.18 * f * Math.sin(1.1 * age - 0.4 * t + pot.x * 2.4);
  const along = drift * age * (0.4 + 0.6 * f);
  out.x = pot.x + WX * along - WZ * curl;
  out.z = pot.z + WZ * along + WX * curl;
  out.y = pot.y + rise * age;
  out.s = size[0] + (size[1] - size[0]) * f * (2 - f);
  out.a = ramp(f / 0.12) * ramp((1 - f) / 0.5);
  return out;
}

/** The smoke over the terrace's chosen pots. update(t) takes walk seconds and allocates nothing. null where the tier draws none. */
export function createTerraceSmoke(/** @type {import('three').Object3D} */ parent, { reducedMotion = false, tier = null } = /** @type {{ reducedMotion?: boolean, tier?: Tier | null }} */ ({})) {
  const per = terraceSmokePerChimney(tier);
  if (!per) return null;
  const pots = smokingPots(), n = per * pots.length;
  const { mesh, fade } = puffMesh({ name: 'terraceSmoke', stream: 'terrace-smoke', count: n, color: TERRACE_SMOKE.color, opacity: TERRACE_SMOKE.opacity });
  const shapes = new Float32Array(n * 9);
  pots.forEach((p, c) => { for (let i = 0; i < per; i++) puffShape(p, i, shapes, (c * per + i) * 9); });
  const at = { x: 0, y: 0, z: 0, s: 0, a: 0 }, e = mesh.instanceMatrix.array, aFade = mesh.geometry.attributes.aFade;
  function draw(/** @type {number} */ t) {
    pots.forEach((p, c) => {
      for (let i = 0; i < per; i++) { terracePuffAt(p, i, per, t + c * 3.7, at); writePuff(e, c * per + i, shapes, at); fade[c * per + i] = at.a; }
    });
    mesh.instanceMatrix.needsUpdate = true;
    aFade.needsUpdate = true;
  }
  draw(TERRACE_SMOKE.still);
  parent.add(mesh);
  return {
    mesh,
    update(/** @type {number} */ t) { if (!reducedMotion) draw(t); },
    dispose() { parent.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); },
  };
}
