// SUNSET SAVANNA: ground litter (grass tufts, logs, stones, termite mounds, bones, flowers, reeds), drawn from savannadecor2plan.js.
// Decoration only: no colliders, no save, no clock, no random. Two merged buckets (solid ones cast shadows, soft ones do not) = two draws.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import { strataRock, barkTube, rungOf } from './savannarock.js';
import { SAVANNA_DECOR, SAVANNA_DECOR_PALETTE as C } from './savannadecor2plan.js';

/** @typedef {import('./savannakit.js').Kit} Kit */
/** @typedef {import('./savannakit.js').Mats} Mats */

/** Adds every decoration item to the kit. */
export function addDecor(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const rung = rungOf(kit);
  for (const d of SAVANNA_DECOR) {
    const { x, z } = d, s = d.size, yaw = hash01(x, z, 21) * 6.28, jit = hash01(x, z, 22) * 2 - 1;
    /** @param {THREE.BufferGeometry} g @param {number} hex */
    const solid = (g, hex) => kit.put('decor', M.paint, paint(g, hex, jit));
    /** @param {THREE.BufferGeometry} g @param {number} hex */
    const soft = (g, hex) => kit.put('decorsoft', M.paint, paint(g, hex, jit), { noCast: true });
    if (d.kind === 'grass-tuft' || d.kind === 'reed-clump') {
      const reed = d.kind === 'reed-clump', n = reed ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const a = hash01(x, z, 30 + i) * 6.28, r = 0.12 * s * (i ? 1 : 0), lean = 0.08 + hash01(x, z, 40 + i) * 0.14, h = Math.min(reed ? 99 : 1.1, (reed ? 1.3 : 0.7) * s * (0.8 + 0.3 * hash01(x, z, 50 + i))); // (a tuft never stands taller than 1.1 m: the cat's ears stay clear)
        const g = new THREE.ConeGeometry(reed ? 0.05 : 0.06, h, 3, 1, true);
        g.translate(0, h / 2, 0);
        soft(place(g, x + Math.cos(a) * r, 0, z + Math.sin(a) * r, { pitch: Math.cos(a) * lean, roll: Math.sin(a) * lean }), reed ? C.reedSage : C.strawTuft);
      }
    } else if (d.kind === 'dry-log') {
      if (rung === 'lite') solid(place(new THREE.CylinderGeometry(0.13 * s, 0.16 * s, 1.7 * s, 6, 1), x, 0.14 * s, z, { roll: Math.PI / 2, yaw }), C.dryBark);
      else kit.put('decor', M.paint, place(barkTube({ len: 1.7 * s, r0: 0.16 * s, r1: 0.13 * s, n: rung === 'low' ? 5 : 8, rings: rung === 'low' ? [0, 1] : [0, 0.5, 1], salt: Math.round(x * 5 + z), dark: 0x5a4632, light: 0xb4a07e, ridge: 0.1, flare: 0, twist: 0.05, broken: 0.12 }).translate(0, -0.85 * s, 0), x, 0.14 * s, z, { roll: Math.PI / 2, yaw }));
    } else if (d.kind === 'small-stone') {
      if (rung === 'lite') solid(blob(x, 0.12 * s, z, 0.4 * s, 71, { detail: 0, squash: 0.55 }), C.dustStone);
      else kit.put('decor', M.paint, strataRock({ x, z, r: 0.42 * s, h: 0.26 * s, salt: 71 + Math.round(jit * 9), hex: C.dustStone, w: 7, hs: 4, ledge: 0.03, cracks: 0, lichen: 0.35, rung }));
    } else if (d.kind === 'termite-mound') {
      if (rung === 'lite') solid(blob(x, 0.35 * s, z, 0.6 * s, 73, { detail: 1, squash: 1.1 }), C.dustMound);
      else kit.put('decor', M.paint, strataRock({ x, z, r: 0.6 * s, h: 0.75 * s, salt: 73 + Math.round(jit * 9), hex: C.dustMound, w: 10, hs: 6, ledge: 0.045, cracks: 2, lichen: 0.1, flat: 1.1, rung }));
    } else if (d.kind === 'bone') {
      const g = new THREE.CylinderGeometry(0.035 * s, 0.035 * s, 0.55 * s, 5, 1);
      soft(place(g, x, 0.04, z, { roll: Math.PI / 2, yaw }), C.boneIvory);
      for (const k of [-1, 1]) soft(place(new THREE.SphereGeometry(0.06 * s, 5, 3), x + Math.cos(yaw) * k * 0.27 * s, 0.05, z - Math.sin(yaw) * k * 0.27 * s), C.boneIvory);
    } else if (d.kind === 'flower-patch') {
      for (let i = 0; i < 5; i++) {
        const a = hash01(x, z, 60 + i) * 6.28, r = (0.15 + hash01(x, z, 65 + i) * 0.35) * s;
        soft(place(new THREE.SphereGeometry(0.07 * s, 5, 3), x + Math.cos(a) * r, 0.22 * s, z + Math.sin(a) * r), C.bloomDust);
        soft(place(new THREE.CylinderGeometry(0.01, 0.01, 0.22 * s, 3, 1), x + Math.cos(a) * r, 0.11 * s, z + Math.sin(a) * r), C.reedSage);
      }
    }
  }
}

/** Colliders for the solid-looking litter (mounds, logs, stones: the cat must not stand inside them); grass, reeds, bones and flowers are soft and have none. */
export function decorColliders() {
  const R = { 'termite-mound': 0.55, 'dry-log': 0.75, 'small-stone': 0.35 };
  return SAVANNA_DECOR.filter((d) => d.kind in R).map((d) => ({ x: d.x, z: d.z, r: Math.round(R[/** @type {keyof typeof R} */ (d.kind)] * d.size * 100) / 100 }));
}
