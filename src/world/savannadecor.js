// SUNSET SAVANNA: ground litter (grass tufts, logs, stones, termite mounds, bones, flowers, reeds), drawn from savannadecor2plan.js.
// Decoration only: no colliders, no save, no clock, no random. Two merged buckets (solid ones cast shadows, soft ones do not) = two draws.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import { termiteMound } from './savannakopje.js';
import { SAVANNA_DECOR, SAVANNA_DECOR_PALETTE as C } from './savannadecor2plan.js';

/** @typedef {import('./savannakit.js').Kit} Kit */
/** @typedef {import('./savannakit.js').Mats} Mats */

/** Adds every decoration item to the kit. */
export function addDecor(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {((kind: string, x: number, z: number) => boolean) | undefined} */ skip = undefined) {
  for (const d of SAVANNA_DECOR) {
    if (skip?.(d.kind, d.x, d.z)) continue; // (the first-view pass draws these itself)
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
      const g = new THREE.CylinderGeometry(0.13 * s, 0.16 * s, 1.7 * s, 6, 1);
      solid(place(g, x, 0.14 * s, z, { roll: Math.PI / 2, yaw }), C.dryBark);
    } else if (d.kind === 'small-stone') {
      solid(blob(x, 0.12 * s, z, 0.4 * s, 71, { detail: 0, squash: 0.55 }), C.dustStone);
    } else if (d.kind === 'termite-mound') {
      kit.put('decor', M.paint, termiteMound(x, z, s, C.dustMound)); // (painted per vertex: skirt, ribs and crown, savannakopje.js)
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
