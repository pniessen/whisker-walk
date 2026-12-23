// The open story step's one mark in the world: a soft tall column of pale light standing on the goal itself, the same rule in every world
// (play-tests 2026-12-21 to 12-23: "ferns and roots hide the goal", "no ring on the target"; play-fix 17 had a short one in three worlds only).
// It rises far above the plants, roots and roofs beside it (BEACON_HEIGHT; test/storyfindable.contract.test.js), is not swallowed by fog (its
// colour and strength are tuned to the world's sky and fog once, when it is made), grows a little wider far off so it never shrinks to a hair,
// and fades out as she comes near, where the Call rings on the ground at the thing take over. One draw. The cue engine (cuestory.js) owns it.
import * as THREE from 'three';

export const BEACON_HEIGHT = 30; // metres: over every story world's ferns, roots, roofs and rocks beside a goal
export const BEACON_NEAR = 5; // metres: nearer than this the column is gone (the ring at the thing shows the spot)
const FADE = 6; // metres over which it comes up past BEACON_NEAR

const lum = (/** @type {THREE.Color} */ c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/**
 * The column's colour and strength for a scene: pale and warm on a dark or misty sky, a deeper gold on a bright one
 * (a pale column on a white sky is not seen), a little stronger where the fog is thick.
 * @param {{ fog?: { color?: THREE.Color, far?: number } | null, background?: unknown } | null | undefined} scene
 */
export function beaconLook(scene) {
  const sky = scene?.fog?.color ?? (scene?.background instanceof THREE.Color ? scene.background : null);
  const bright = sky ? lum(sky) : 0.5;
  const thick = (scene?.fog?.far ?? 400) < 120;
  const color = bright > 0.62 ? 0xffc86a : 0xfff2cf;
  const opacity = Math.min(0.5, (bright > 0.62 ? 0.42 : 0.34) + (thick ? 0.08 : 0));
  return { color, opacity };
}

/** @param {{ fog?: { color?: THREE.Color, far?: number } | null, background?: unknown } | null | undefined} scene */
export function goalBeacon(scene) {
  const look = beaconLook(scene);
  const mat = new THREE.MeshBasicMaterial({ color: look.color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const obj = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 1, 12, 1, true).translate(0, 0.5, 0), mat);
  obj.name = 'cue:story-goal-light'; // ('cue:' keeps it out of the camera beat's sight test)
  obj.castShadow = false; obj.userData.noCast = true;
  obj.renderOrder = 2;
  obj.visible = false;
  return {
    obj,
    look,
    /**
     * Stand it on `at` (ground height `y`) for her at `cat`; null hides it.
     * @param {{ x: number, z: number } | null} at @param {number} y @param {{ x: number, z: number }} cat
     */
    place(at, y, cat) {
      if (!at) { obj.visible = false; return; }
      const d = Math.hypot(cat.x - at.x, cat.z - at.z);
      const k = Math.min(1, Math.max(0, (d - BEACON_NEAR) / FADE));
      obj.visible = k > 0;
      if (!obj.visible) return;
      mat.opacity = look.opacity * k;
      const w = Math.min(2.4, Math.max(1, d * 0.022));
      obj.position.set(at.x, y, at.z);
      obj.scale.set(w, BEACON_HEIGHT, w);
    },
    hide() { obj.visible = false; },
    dispose() { obj.removeFromParent(); obj.geometry.dispose(); mat.dispose(); },
  };
}
