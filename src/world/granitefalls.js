// Granite Valley slice 2: the mist and the dusk glow. The falls and the mist are slice 1's two transparent meshes ('granite:falls', 'granite:mist'); this finds them in the scene and gives them their life:
// the mist breathes and drifts a little, and at dusk the falls turn deep orange-red with falling streaks (our own picture of the winter-evening fire-fall that real valleys have; the postcard says so in slice 3).
// REDUCED MOTION holds the glow, the mist and the drone still: the same orange at the same strength (never pulsing), the mist fixed, the streaks standing in their places. No Pillar cue is drawn while it plays
// (the cue language's soft-gold column would clash), none exists in this slice. No random number (seeded), no clock (the caller's t).
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import * as P from './graniteplan.js';
import * as L from './graniteliveplan.js';
import { createFallsBow } from './granitebow.js';

/** @param {{ scene: THREE.Object3D, reducedMotion: boolean, dusk: boolean, low?: boolean, bare?: boolean }} o */
export function createFallsLife({ scene, reducedMotion, dusk, low = false, bare = false }) {
  const bow = createFallsBow({ scene, reducedMotion, dusk, low, bare }); // a faint rainbow in the spray, by day only
  const falls = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('granite:falls'));
  const mist = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('granite:mist'));
  const fm = /** @type {THREE.MeshBasicMaterial | undefined} */ (falls?.material);
  const mm = /** @type {THREE.MeshBasicMaterial | undefined} */ (mist?.material);
  const was = { f: fm?.color.getHex() ?? 0xffffff, m: mm?.color.getHex() ?? 0xffffff, mo: mm?.opacity ?? 0.42, mx: mist?.position.x ?? 0 };
  const level = L.glowLevel(dusk);
  if (level > 0) { fm?.color.setHex(L.GLOW.falls); mm?.color.setHex(L.GLOW.mist); }
  // the falling streaks of the glow: thin orange-red strips down the sheet, an instanced mesh
  /** @type {THREE.InstancedMesh | null} */ let streaks = null;
  const N = level > 0 ? (low ? L.GLOW.streaks >> 1 : L.GLOW.streaks) : 0;
  const rnd = mulberry32(0x61a5);
  const ph = Array.from({ length: N }, () => ({ u: rnd(), x: (rnd() - 0.5) * P.FALLS.w * 0.86, len: 1.2 + rnd() * 1.8, rate: 0.12 + rnd() * 0.1 }));
  if (N) {
    streaks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 1), new THREE.MeshBasicMaterial({ color: 0xff5a22, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), N);
    streaks.name = 'granite:glow-streaks';
    streaks.frustumCulled = false;
    streaks.userData.noCast = true;
    streaks.castShadow = false;
    scene.add(streaks);
  }
  const dummy = new THREE.Object3D();
  function place(/** @type {number} */ t) {
    if (!streaks) return;
    const top = P.FALLS.top;
    ph.forEach((s, i) => {
      const u = reducedMotion ? s.u : (s.u + t * s.rate) % 1; // held where they stand under reduced motion
      dummy.position.set(P.FALLS.x + s.x, top * (1 - u) + 0.4, P.FALLS.z + 0.2);
      dummy.scale.set(1, s.len, 1);
      dummy.updateMatrix();
      streaks.setMatrixAt(i, dummy.matrix);
    });
    streaks.instanceMatrix.needsUpdate = true;
  }
  place(0);
  return {
    get glowing() { return level > 0; },
    get streakCount() { return N; },
    bow,
    update(/** @type {number} */ t) {
      bow.update(t);
      if (reducedMotion) return; // glow, mist and streaks stay exactly as set
      if (mm && mist) { mm.opacity = was.mo * (0.92 + 0.08 * Math.sin(t * 0.6)); mist.position.x = was.mx + Math.sin(t * 0.23) * 0.35; }
      if (level > 0 && fm) fm.opacity = 0.88 * L.glowPulse(t, false);
      place(t);
    },
    dispose() {
      bow.dispose();
      fm?.color.setHex(was.f);
      mm?.color.setHex(was.m);
      if (mm) mm.opacity = was.mo;
      if (mist) mist.position.x = was.mx;
      if (streaks) { scene.remove(streaks); streaks.geometry.dispose(); /** @type {THREE.Material} */ (streaks.material).dispose(); }
    },
  };
}
