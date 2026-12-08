// The den's hidden cat flap: a small round-topped door low in the west wall, behind the ivy pot by the
// bookcase (the owner's design, 2026-12-06). It is only noticed when the cat gets close, sniffing along the wall
// or brushing past: the ivy stirs and a tiny warm glow shows the first time. Walking into it goes to the Secret
// Garden (src/world/garden.js); the garden's own flap comes back here.
//
// Nothing is saved (the first PR of the garden): "found" is this page's memory. Once she has used the flap the
// ivy stays parted and the glow stops, the way a thing you know about stops needing a sign.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';

const mat = (color, extra) => litMaterial(color, extra);
// The den's flap: low in the west wall behind the ivy pot by the bookcase. The cat can stand no further west than
// x -8 (the den's bounds), so the circle is centred in the wall and 0.78 wide: she has to be right at the ivy.
export const DEN_FLAP = Object.freeze({ x: -8.7, z: -1.7, r: 0.78 });
// The ivy pot that hides it: a small solid circle beside the flap.
export const DEN_IVY = Object.freeze({ x: -8.25, z: -0.95, r: 0.3 });
// The glow shows, and the ivy stirs, when she is this close.
export const DEN_FLAP_NOTICE = 2.4;
// Where she lands in the garden, and the plan for the walk-on (game/walk.js walkOn's hopPlan): the garden's own landing is GARDEN_SPAWN.
export const DEN_HOP = Object.freeze({ via: 'den-flap', from: 'den', to: 'garden', arrive: Object.freeze({ x: -7, z: 5.5, yaw: 0 }), name: 'The Secret Garden' });
/** Is (x, z) inside the circle of a flap? */
export const inFlap = (flap, x, z) => Math.hypot(x - flap.x, z - flap.z) <= flap.r;

let found = false; // she has been through it on this page
export const flapFound = () => found;
export const forgetFlap = () => { found = false; }; // tests

// The pot's collider and the data the camera rule reads (a low pot with a trailing plant: well under the wedge).
export const IVY_FIXTURE = Object.freeze({
  id: 'ivy-flap', x: DEN_IVY.x, z: DEN_IVY.z, h: 0.9,
  colliders: Object.freeze([{ x: DEN_IVY.x, z: DEN_IVY.z, r: DEN_IVY.r }]),
});

/** Draws the flap, its ivy and its glow into `scene`; returns the handles the life moves. */
export function buildFlap(scene) {
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.5), mat(0x4a3626));
  door.position.set(-8.86, 0.21, DEN_FLAP.z);
  scene.add(door);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.25, 8, 0, Math.PI), mat(0x4a3626, { side: THREE.DoubleSide }));
  top.rotation.y = Math.PI / 2;
  top.position.set(-8.85, 0.42, DEN_FLAP.z);
  scene.add(top);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.34, 8), mat(0xb0644a));
  pot.position.set(DEN_IVY.x, 0.17, DEN_IVY.z);
  scene.add(pot);
  // the ivy: a curtain of leaf clumps from the pot up the wall and across the flap; it sways as one group
  const ivy = new THREE.Group();
  ivy.position.set(-8.75, 0, DEN_FLAP.z);
  const leafMat = mat(0x4a7f3a);
  const leaves = [];
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 4), i % 3 ? leafMat : mat(0x5f9446));
    leaf.scale.set(0.45, 1, 1.15);
    leaf.position.set(0.02 * (i % 2), 0.12 + (i % 5) * 0.2, -0.45 + i * 0.15);
    ivy.add(leaf);
    leaves.push(leaf);
  }
  scene.add(ivy);
  const fall = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 4), mat(0x4a7f3a));
  fall.scale.set(1, 1.5, 1);
  fall.position.set(DEN_IVY.x, 0.55, DEN_IVY.z);
  scene.add(fall);
  // the glow: a tiny warm point in the door's gap, hidden until she is near
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), mat(0xffe08a, { emissive: 0xe8b84a, transparent: true, opacity: 0 }));
  glow.position.set(-8.78, 0.3, DEN_FLAP.z + 0.05);
  glow.visible = false;
  scene.add(glow);
  return { ivy, leaves, glow, fall };
}

/** The den's life: the ivy stirs and the glow shows near the flap; the flap itself goes to the garden. */
/** @param {ReturnType<typeof buildFlap>} rig @param {{ reducedMotion?: boolean, hop?: (o: { via: string, hopPlan: object }) => unknown }} [ctx] */
export function createFlapLife(rig, ctx = {}) {
  const still = !!ctx.reducedMotion;
  let gone = false;
  let wake = 0; // 0..1: how much the wall has been noticed
  return {
    update(dt, t, pos) {
      if (!pos) return;
      const d = Math.hypot(pos.x - DEN_FLAP.x, pos.z - DEN_FLAP.z);
      const near = d < DEN_FLAP_NOTICE ? 1 - d / DEN_FLAP_NOTICE : 0;
      wake += (near - wake) * Math.min(1, dt * 3);
      rig.ivy.rotation.x = still ? 0 : Math.sin(t * 5) * 0.12 * wake;
      rig.fall.scale.x = 1 - (found ? 0.5 : 0) * 0.6; // once found, the ivy is held aside
      rig.glow.visible = !found && wake > 0.15;
      if (rig.glow.visible) rig.glow.material.opacity = still ? 0.8 : 0.45 + 0.4 * Math.sin(t * 3) * wake;
      if (!gone && inFlap(DEN_FLAP, pos.x, pos.z)) {
        gone = true;
        found = true;
        Promise.resolve(ctx.hop?.({ via: DEN_HOP.via, hopPlan: DEN_HOP })).then((r) => { if (r !== 'walked') gone = false; }); // refused or failed: she can try again
      }
    },
    dispose() {},
  };
}
