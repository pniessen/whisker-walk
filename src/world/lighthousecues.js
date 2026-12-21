import * as THREE from 'three';
import { callRings } from '../cuesigns.js';
import { createCueSounds } from '../jobs/cuesound.js';
import { KEEPER_DOOR } from './lighthouseplan.js';

// THE KEEPER'S KITTEN ERRAND, THE CUE LANGUAGE (?cues=1; lighthousecats.js builds this only with the flag on, so with it off nothing here exists).
// Three small helps from the audit (docs/guidance-audit-2026-12.md, Lighthouse H2, H3, H5), made only of the shared marks and sounds:
//   * H5 lead it home: while the kitten follows, Call rings and a soft "come here" call from the cottage door, and the door stands open with the lamp lit
//     (the cottage's own warm glass colour as a glow in the doorway and a warm fan on the step; the lamp stays lit once the kitten is home);
//   * H3 find the kitten: its mew comes from where it is (the positional "mew" cue voice: panned and fading with distance);
//   * H2 the offer: the mother runs from her pacing spot to the garden gate and back (a path that skirts the cottage).
// Draws no random number and reads no clock.
export const GATE = Object.freeze({ x: -33.4, z: -2.2 }); // the garden wall's gap (lighthouseplan.js GARDEN_WALLS)
export const WAIT = Object.freeze({ x: -28.4, z: -7.7 }); // where she waits on the porch while it follows
export const RUN_SECONDS = 6;
export const RUN_SPEED = 4.2;
const VIA = Object.freeze({ x: -28.4, z: -3.6 }); // a bend east of the cottage's corner, so the run never cuts through the wall
const DOOR_X = -29.43; // just outside the door's frame (lighthouseparts.js drawCottage)
const LIT_BY = 1.2; // seconds to light and to dim

/** How far along the run to the gate (0 at her spot, 1 at the gate) at `u` of the way through the run (0..1): out, then back. */
export const runK = (/** @type {number} */ u) => (u <= 0 || u >= 1 ? 0 : u < 0.5 ? u * 2 : 2 - u * 2);

/** Her place on the run: from `from` over the bend to the gate (k 0..1), written into `out`. */
export function runPoint(/** @type {{ x: number, z: number }} */ from, /** @type {number} */ k, out = { x: 0, z: 0 }) {
  const a = Math.hypot(VIA.x - from.x, VIA.z - from.z), b = Math.hypot(GATE.x - VIA.x, GATE.z - VIA.z);
  const d = k * (a + b);
  if (d <= a) { const f = a ? d / a : 1; out.x = from.x + (VIA.x - from.x) * f; out.z = from.z + (VIA.z - from.z) * f; return out; }
  const f = b ? (d - a) / b : 1;
  out.x = VIA.x + (GATE.x - VIA.x) * f; out.z = VIA.z + (GATE.z - VIA.z) * f;
  return out;
}

export function createKeeperCues(/** @type {{ scene: THREE.Object3D, ground: { y(x: number, z: number): number }, audio: unknown, reducedMotion?: boolean }} */ { scene, ground, audio, reducedMotion = false }) {
  const sounds = createCueSounds(/** @type {Parameters<typeof createCueSounds>[0]} */ (audio));
  const doorY = ground.y(KEEPER_DOOR.x, KEEPER_DOOR.z);
  let calling = false;
  const rings = callRings(() => (calling ? { x: KEEPER_DOOR.x, y: doorY, z: KEEPER_DOOR.z } : null), { reduced: reducedMotion, job: true });
  scene.add(rings.obj);
  // the lamp: the cottage's own warm glass colour (lighthouseparts.js M.glow), as additive glow in the doorway and on the step
  const warm = () => new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.5).rotateY(Math.PI / 2), warm());
  doorway.position.set(DOOR_X, doorY + 1.5, KEEPER_DOOR.z);
  const fan = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.9).rotateX(-Math.PI / 2), warm());
  fan.position.set(DOOR_X + 1.15, doorY + 0.06, KEEPER_DOOR.z);
  const lamp = new THREE.Group();
  lamp.name = 'lighthouse:doorlamp';
  for (const m of [doorway, fan]) { m.userData.noMerge = true; m.userData.noCast = true; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; lamp.add(m); }
  lamp.visible = false;
  scene.add(lamp);

  let lit = 0; let t = 0; let callAt = 0;
  const dir = new THREE.Vector3();
  return {
    get lit() { return lit; },
    /** The kitten's mew, from where it is. */
    mew: (/** @type {{ x: number, z: number }} */ at) => { sounds.play('mew', at); },
    /** dt s; following: the kitten follows (the rings and the call); lampOn: the lamp is lit (following, or home); cat: her paws; camera: her view (the sounds' left and right). */
    update(/** @type {number} */ dt, /** @type {boolean} */ following, /** @type {boolean} */ lampOn, /** @type {{ x: number, z: number } | null} */ cat, /** @type {THREE.Camera | null | undefined} */ camera) {
      const step = dt > 0 ? dt : 0;
      t += step;
      calling = following;
      const to = lampOn ? 1 : 0;
      lit = Math.abs(to - lit) < 0.001 ? to : lit + Math.sign(to - lit) * Math.min(Math.abs(to - lit), step / LIT_BY);
      lamp.visible = lit > 0.001;
      const flick = reducedMotion ? 1 : 0.94 + 0.06 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
      /** @type {THREE.MeshBasicMaterial} */ (doorway.material).opacity = 0.85 * lit * flick;
      /** @type {THREE.MeshBasicMaterial} */ (fan.material).opacity = 0.4 * lit * flick;
      let yaw = 0;
      if (camera?.getWorldDirection) { camera.getWorldDirection(dir); yaw = Math.atan2(-dir.x, -dir.z); }
      if (following && t >= callAt) { callAt = t + 5; sounds.play('call', KEEPER_DOOR); }
      rings.update(step, cat);
      if (cat) sounds.update(cat, yaw);
    },
    dispose() {
      sounds.dispose();
      rings.dispose();
      scene.remove(lamp);
      for (const m of [doorway, fan]) { m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
    },
  };
}
