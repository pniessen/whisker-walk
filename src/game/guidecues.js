// The first walk's world cues, a lazy module (the guide walk loads it as it begins): the goal ring on a spot, the treasure she
// sits by, the home base's arrival. Nothing here shows a word.
import * as THREE from 'three';
import { STEP } from '../tutorial.js';
import { turnToward } from '../placestory/longdry/viewturn.js';
import { TRAIL_COLOR, flat } from './guidewalkkit.js';

export const GROUND_RING_LIFT_M = 0.05; // the ring: this far over the ground it stands on

// The flat ring on the ground under the guide while the child is asked to
// walk to her. A child of her group, so it goes with her and is freed with
// the scene; it casts nothing and no shadow sweep sees it (added after them).
export function groundRing() {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.8, 28),
    new THREE.MeshBasicMaterial({ color: TRAIL_COLOR, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = GROUND_RING_LIFT_M; // above her own group's origin, which stands on the ground
  ring.userData.contactDecal = true;
  ring.userData.noCast = true;
  return ring;
}



export const TREASURE_NEAR_M = 3; // the child this near the treasure: the leader does not walk on, and the ring shows

// The goal ring, standing in the scene on a spot. Null with no scene.
export function markSpot(session, x, z) {
  if (!session?.scene) return null;
  const ring = groundRing();
  const g = session.ground;
  ring.position.set(x, (g && !g.flat && typeof g.y === 'function' ? g.y(x, z) : 0) + GROUND_RING_LIFT_M, z);
  session.scene.add(ring);
  return ring;
}
export function dropRing(ring) {
  if (!ring) return;
  ring.parent?.remove(ring);
  ring.geometry.dispose();
  ring.material.dispose();
}

// Step 4 (every frame, any step): she sits by the treasure and looks at it (a pounce as she gets there); it wears the goal ring.
function dropTreasure(rt) { dropRing(rt.tring); rt.tring = null; rt.atTreasure = false; rt.unlook?.(); }
export function treasureCue(rt, child) {
  const { session, e } = rt;
  const t = rt.target;
  if (rt.tut.step !== STEP.follow || !t || !session.collectibleMeshes.has(t.id ?? '')) { if (rt.atTreasure) dropTreasure(rt); return; }
  if (rt.atTreasure) return;
  const there = e.leader.order === 'lead' && e.leader.arrived;
  if (!there && flat(child, t) >= TREASURE_NEAR_M) return;
  rt.atTreasure = true;
  rt.relead = false;
  e.coming = false;
  e.leader.sit();
  // She looks at the treasure, not the child: her `step` is handed the treasure's spot as the one to look at.
  const step = e.leader.step;
  e.leader.step = (dt) => step(dt, t);
  rt.unlook = () => { e.leader.step = step; };
  if (there) e.leader.pose('pounce', 0.9);
  rt.tring = markSpot(session, t.x, t.z);
}

// The home base: the view turns once to the cat who led her there, and the next goal's yarn ball wears the goal ring.
export function arrivalCues(rt, session, child, viewer) {
  turnToward(viewer, child, rt.e?.leader.pos ?? rt.camp);
  const toy = session.toy;
  if (toy?.mesh?.visible && !toy.claimed) rt.yarnRing = markSpot(session, toy.mesh.position.x, toy.mesh.position.z);
}
// Each tick of the camp walk: she has touched the ball, the ring goes.
export function yarnTick(rt, session) {
  if (!rt.yarnRing || !session.toy?.claimed) return;
  dropRing(rt.yarnRing);
  rt.yarnRing = null;
}
