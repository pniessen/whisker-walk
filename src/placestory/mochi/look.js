// Mochi's collar and its beads (design 4.2 rule 9): a red collar once she has her first bead, and one bead for each lesson,
// in that lesson's colour. The collar is the cat model's own (cat/model.js buildCollar), taken off a throwaway cat, so it sits
// on the neck as every cat's does. She wears nothing before the first bead.
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';

// One colour per lesson, in the order of the flags (Up, Hush, Brave, Sniff, Zoom, Hello); the stat each one teaches.
export const BEAD_COLORS = Object.freeze([0xf2a33a, 0x6f8fd8, 0xe05a4a, 0x59b88a, 0xe8d24a, 0xe58ab8]);
const SPREAD = 0.034; // between beads, along the throat
const CHARM = [0, -0.095, -0.10]; // where a collar's charm hangs (cat/model.js COLLAR_CHARM)

const free = (/** @type {THREE.Object3D} */ o) => o.traverse((n) => {
  const m = /** @type {THREE.Mesh} */ (n);
  m.geometry?.dispose?.();
  for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat?.dispose?.();
});

/** @param {THREE.Object3D} kitten her group (cat/model.js, kittenProportions) @returns {{ set(n: number): void, rim(i: number, on: boolean): void, count(): number, dispose(): void }} */
export function createCollar(kitten) {
  /** @type {THREE.Object3D | null} */ let collar = null;
  /** @type {THREE.Mesh[]} */ let beads = [];
  const set = (/** @type {number} */ n) => {
    if (n <= 0) return;
    if (!collar) {
      const tmp = buildCat('calico', { collar: 'collar', head: null, face: null, neck: null, body: null, back: null, feet: null }, { kitten: true });
      const found = /** @type {THREE.Object3D | undefined} */ (tmp.userData.parts?.head?.userData?.collar);
      const head = /** @type {THREE.Object3D | undefined} */ (kitten.userData.parts?.head);
      if (!found || !head) { free(tmp); return; }
      found.removeFromParent(); // (the throwaway cat is freed; the collar's own geometry stays)
      free(tmp);
      collar = found; head.add(collar); head.userData.collar = collar;
    }
    while (beads.length < n && beads.length < BEAD_COLORS.length) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: BEAD_COLORS[beads.length], roughness: 0.35 }));
      collar.add(bead);
      beads.push(bead);
    }
    beads.forEach((b, i) => b.position.set(CHARM[0] + (i - (beads.length - 1) / 2) * SPREAD, CHARM[1], CHARM[2]));
  };
  // a gold rim round bead i: the First it came from was done without a tumble (slice 2)
  const rim = (/** @type {number} */ i, /** @type {boolean} */ on) => {
    const bead = beads[i];
    if (!on || !bead || bead.userData.rim) return;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.007, 6, 14), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.3, metalness: 0.6 }));
    bead.add(ring); bead.userData.rim = ring;
  };
  return {
    set, rim, count: () => beads.length,
    dispose() { for (const b of beads) { b.removeFromParent(); free(b); } beads = []; if (collar) { collar.removeFromParent(); free(collar); collar = null; } },
  };
}
