// The den's painted north door, opened (paw sink B: the Upstairs, src/upstairsflag.js). With the switch on it gets a
// little brass sign, "Upstairs", and a warm line of light under it, and walking into it goes up to the landing
// (src/world/upstairs.js) the way the hidden flap goes to the garden (denflap.js). With the switch off nothing here is
// drawn and the den is exactly as it was: buildUpDoor returns null.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { upstairsOn } from '../upstairsflag.js';
import { DEN_DOOR } from './dencosy.js';
import { signTexture } from './signtex.js';
import { upWord } from '../upstairswords.js';

// The door's face is at z -8.76 (dencosy.js DOOR_FACE); the cat stops at z -8 (the den's bounds), so the circle sits
// in the doorway, 0.6 wide: she has to walk right up to the door.
export const DEN_UP_DOOR = Object.freeze({ x: DEN_DOOR.x, z: -8.5, r: 0.62 });
// Where she lands on the landing (upstairs.js UP_SPAWN), and the way back (upstairs.js UP_DOWN_HOP).
export const DEN_UP_HOP = Object.freeze({ via: 'den-door', from: 'den', to: 'upstairs', arrive: Object.freeze({ x: -5, z: 0.8, yaw: 0 }), get name() { return upWord('upstairs'); } });
const inDoor = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - DEN_UP_DOOR.x, z - DEN_UP_DOOR.z) <= DEN_UP_DOOR.r;

/** Draws the sign and the light under the door; null with the switch off. @param {THREE.Object3D} scene */
export function buildUpDoor(scene) {
  if (!upstairsOn()) return null;
  const map = signTexture([`${upWord('upstairs')} ↑`], { w: 256, h: 80, bg: '#b8862e', fg: '#3a2410' });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.03), map ? new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.3 }) : litMaterial(0xb8862e));
  sign.position.set(DEN_DOOR.x, 1.62, -8.73);
  sign.userData.noCast = true;
  scene.add(sign);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(DEN_DOOR.w - 0.1, 0.03, 0.02), litMaterial(0xffd98a, { emissive: 0xffb84a, emissiveIntensity: 0.8 }));
  glow.position.set(DEN_DOOR.x, 0.02, -8.74);
  glow.userData.noCast = true;
  scene.add(glow);
  return { sign, glow };
}

/** The den's life with the Upstairs door added: the flap's life first, then the door's walk-on. */
/** @param {{ update: (dt: number, t: number, pos?: { x: number, z: number }) => void, dispose: () => void }} life @param {ReturnType<typeof buildUpDoor>} rig @param {{ hop?: (o: { via: string, hopPlan: object }) => unknown }} [ctx] */
export function withUpDoor(life, rig, ctx = {}) {
  if (!rig) return life;
  let gone = false;
  return {
    ...life,
    /** @param {number} dt @param {number} t @param {{ x: number, z: number }} [pos] */
    update(dt, t, pos) {
      life.update(dt, t, pos);
      if (!pos || gone || !inDoor(pos.x, pos.z)) return;
      gone = true;
      Promise.resolve(ctx.hop?.({ via: DEN_UP_HOP.via, hopPlan: DEN_UP_HOP })).then((r) => { if (r !== 'walked') gone = false; }); // refused or failed: she can try again
    },
  };
}
