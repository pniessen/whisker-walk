import * as THREE from 'three';
import { buildCat } from './cat/model.js';
import { FLAT_GROUND, leanOnGround } from './ground.js';
import { animateCat } from './cat/animator.js';

// The lost-kitten quest chain, spread across multiple solo walks (a co-walk
// kitten would desync the shared canon — main.js only ever wires this up
// when roomSeed === undefined). Stage 0: paw-print trail leads to the spot.
// Stage 1: the kitten (Mochi) is there, scared, and needs comforting — once
// comforted she follows. Stage 2: a transient stage set at the end of the
// "meet" walk, promoted to 3 at that same walk's summary (endWalk). Stage 3:
// Mochi lives at the area spawn and can be nuzzled on any walk, in any area.
export const KITTEN_SPOT = { x: -18, z: -6 };
const CROSSROADS = { x: 0, z: 0 };
const WANDER_RADIUS = 3; // strictly < the 4-unit cap the brief allows
const FOLLOW_SPEED = 2.4;
const FOLLOW_STOP_DIST = 1.1;
const PROMPT_RANGE = 2;

// kittenPlan(stage, areaId) — pure. Stage >= 2 means Mochi already lives at
// home base and wanders near the spawn of WHATEVER area you're walking in
// (the brief's "home (kitten hangs out near spawn)" case) — checked first so
// it isn't accidentally gated behind the neighborhood-only check below.
// Stages 0/1 (trail/meet) are neighborhood-only: a lost kitten's trail
// wouldn't plausibly show up across town in the park.
export function kittenPlan(/** @type {number} */ stage, /** @type {string} */ areaId) {
  if (stage >= 2) return { kind: 'home' };
  if (areaId !== 'neighborhood') return null;
  if (stage === 0) return { kind: 'trail' };
  if (stage === 1) return { kind: 'meet' };
  return null;
}

function disposeGroup(/** @type {THREE.Object3D} */ group) {
  group.traverse((node) => {
    const o = /** @type {THREE.Mesh} */ (node);
    o.geometry?.dispose();
    if (o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
    }
  });
}

// trail: 5 paw-print pairs (a pair per step, mimicking two paws landing side
// by side) walking from the crossroads toward KITTEN_SPOT. Purely visual —
// no kitten mesh yet, matching scent.js's flat-decal idiom (CircleGeometry,
// rotated flat, MeshBasicMaterial).
function createTrail(/** @type {THREE.Scene} */ scene, /** @type {ReturnType<typeof import('./ground.js').createGround>} */ ground) {
  const group = new THREE.Group();
  const dx = KITTEN_SPOT.x - CROSSROADS.x;
  const dz = KITTEN_SPOT.z - CROSSROADS.z;
  const len = Math.hypot(dx, dz) || 1;
  const dirX = dx / len;
  const dirZ = dz / len;
  const perpX = -dirZ;
  const perpZ = dirX;
  for (let i = 1; i <= 5; i++) {
    const k = i / 6;
    const cx = CROSSROADS.x + dx * k;
    const cz = CROSSROADS.z + dz * k;
    for (const side of [-1, 1]) {
      const decal = new THREE.Mesh(
        new THREE.CircleGeometry(0.06, 8),
        new THREE.MeshBasicMaterial({ color: 0x241a12, transparent: true, opacity: 0.7 })
      );
      decal.rotation.x = -Math.PI / 2;
      const px = cx + perpX * 0.12 * side;
      const pz = cz + perpZ * 0.12 * side;
      decal.position.set(px, ground.y(px, pz) + 0.02, pz);
      group.add(decal);
    }
  }
  scene.add(group);

  // advanced: mirrors meet's `following` guard — once the trail has been
  // investigated, promptAt goes permanently null for the rest of this walk
  // so E-mashing at the same spot can't re-fire the advance (and, paired
  // with main.js now dispatching on the walk's fixed plan kind rather than
  // the live stage, can't skip straight through the meet/nuzzle branches).
  let advanced = false;

  return {
    group,
    update() {},
    promptAt(/** @type {{ x: number, z: number }} */ catPos) {
      if (advanced) return null;
      return Math.hypot(catPos.x - KITTEN_SPOT.x, catPos.z - KITTEN_SPOT.z) < PROMPT_RANGE
        && ground.sameLevel(catPos.x, catPos.z, KITTEN_SPOT.x, KITTEN_SPOT.z)
        ? 'E — investigate the tiny mew'
        : null;
    },
    interact() {
      if (advanced) return null;
      advanced = true;
      return 'advanced';
    },
    dispose() {
      scene.remove(group);
      disposeGroup(group);
    },
  };
}

// cat-beauty B3: a kitten is not a small cat. Half size as before, but her
// head is KITTEN_LOOK.head bigger for her body (eyes and ears with it) and her
// tail shorter, the proportions that read as "baby" at a glance. She wears
// nothing, so no accessory fit is at stake; the animator never writes the
// head's or the tail's scale.
export const KITTEN_LOOK = Object.freeze({ size: 0.5, head: 1.28, tail: 0.75 });
export function kittenProportions(/** @type {THREE.Group} */ group) {
  group.scale.multiplyScalar(KITTEN_LOOK.size);
  const { head, tail } = group.userData.parts;
  head.scale.multiplyScalar(KITTEN_LOOK.head);
  tail.scale.multiplyScalar(KITTEN_LOOK.tail);
  return group;
}

// meet: the kitten sits at KITTEN_SPOT and mews (onMew, caller-supplied so
// this module stays audio-free) until comforted; after interact() she
// follows the cat, lerping in at FOLLOW_SPEED and stopping at
// FOLLOW_STOP_DIST, facing her movement direction the same way strays.js
// faces theirs (atan2 + PI).
function createMeet(/** @type {THREE.Scene} */ scene, /** @type {(() => void) | undefined} */ onMew, /** @type {ReturnType<typeof import('./ground.js').createGround>} */ ground) {
  const group = kittenProportions(buildCat('calico', undefined, { kitten: true }));
  group.position.set(KITTEN_SPOT.x, ground.y(KITTEN_SPOT.x, KITTEN_SPOT.z), KITTEN_SPOT.z);
  scene.add(group);

  let following = false;
  let mewTimer = 6 + Math.random() * 3;
  let prevX = group.position.x;
  let prevZ = group.position.z;

  return {
    group,
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number }} */ catPos, /** @type {number} */ t, /** @type {boolean} */ reducedMotion) {
      if (!following) {
        mewTimer -= dt;
        if (mewTimer <= 0) {
          onMew?.();
          mewTimer = 6 + Math.random() * 3;
        }
        animateCat(group, 'requestPet', t, 0, reducedMotion);
        return;
      }
      const dx = catPos.x - group.position.x;
      const dz = catPos.z - group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > FOLLOW_STOP_DIST) {
        const step = Math.min(dist - FOLLOW_STOP_DIST, FOLLOW_SPEED * dt);
        const nx = dx / dist;
        const nz = dz / dist;
        const px = group.position.x;
        const pz = group.position.z;
        group.position.x += nx * step;
        group.position.z += nz * step;
        if (!ground.flat) {
          ground.slide(px, pz, group.position);
          group.position.y = ground.y(group.position.x, group.position.z);
        }
        group.rotation.y = Math.atan2(nx, nz) + Math.PI;
        leanOnGround(group, ground); // R7: into the slope; flat ground writes nothing
        const moveX = group.position.x - prevX;
        const moveZ = group.position.z - prevZ;
        const moveDist = Math.hypot(moveX, moveZ);
        const speed = dt > 0 ? moveDist / dt : 0;
        group.userData.slopeGround = ground; animateCat(group, 'follow', t, speed, reducedMotion);
        prevX = group.position.x;
        prevZ = group.position.z;
      } else {
        animateCat(group, 'requestPet', t, 0, reducedMotion);
      }
    },
    promptAt(/** @type {{ x: number, z: number }} */ catPos) {
      if (following) return null;
      return Math.hypot(catPos.x - group.position.x, catPos.z - group.position.z) < PROMPT_RANGE
        && ground.sameLevel(catPos.x, catPos.z, group.position.x, group.position.z)
        ? 'E — comfort the kitten'
        : null;
    },
    interact() {
      if (following) return null;
      following = true;
      return 'advanced';
    },
    dispose() {
      scene.remove(group);
      disposeGroup(group);
    },
  };
}

// home: Mochi lives at home base now — she wanders a gentle, bounded circle
// (radius WANDER_RADIUS, comfortably inside the brief's 4-unit cap) around
// the area's spawn point.
function createHome(/** @type {THREE.Scene} */ scene, /** @type {{ x: number, z: number }} */ spawn, /** @type {ReturnType<typeof import('./ground.js').createGround>} */ ground) {
  const group = kittenProportions(buildCat('calico', undefined, { kitten: true }));
  group.position.set(spawn.x, ground.y(spawn.x, spawn.z), spawn.z);
  scene.add(group);

  let localT = 0;
  let prevX = group.position.x;
  let prevZ = group.position.z;

  return {
    group,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {boolean} */ reducedMotion) {
      if (group.userData.jobHeld) return; // a place job (src/jobs/places/house.js) has adopted her: it walks and turns her, and she goes on from where her circle is when it lets go
      localT += dt;
      const ang = localT * 0.25;
      const px = group.position.x;
      const pz = group.position.z;
      group.position.x = spawn.x + Math.cos(ang) * WANDER_RADIUS;
      group.position.z = spawn.z + Math.sin(ang) * WANDER_RADIUS;
      if (!ground.flat) {
        ground.slide(px, pz, group.position);
        group.position.y = ground.y(group.position.x, group.position.z);
      }
      group.rotation.y = ang + Math.PI / 2;
      leanOnGround(group, ground); // R7: into the slope; flat ground writes nothing
      const moveX = group.position.x - prevX;
      const moveZ = group.position.z - prevZ;
      const moveDist = Math.hypot(moveX, moveZ);
      const speed = dt > 0 ? moveDist / dt : 0;
      group.userData.slopeGround = ground; animateCat(group, 'follow', t, speed, reducedMotion);
      prevX = group.position.x;
      prevZ = group.position.z;
    },
    promptAt(/** @type {{ x: number, z: number }} */ catPos) {
      return !group.userData.noNuzzle && Math.hypot(catPos.x - group.position.x, catPos.z - group.position.z) < PROMPT_RANGE
        && ground.sameLevel(catPos.x, catPos.z, group.position.x, group.position.z)
        ? 'E — nuzzle Mochi'
        : null;
    },
    interact() {
      return 'nuzzle';
    },
    dispose() {
      scene.remove(group);
      disposeGroup(group);
    },
  };
}

// createKittenEncounter(scene, plan, spawn, { onMew, ground }) — plan is a non-null
// result from kittenPlan (main.js only calls this when the plan isn't
// null, mirroring goldMice's own no-op-stub-otherwise pattern). `ground` is
// the walk's (src/ground.js): Mochi and her trail stand on it, she stops at
// rims, and her prompt is only offered on her own level (R9, R10).
export function createKittenEncounter(/** @type {THREE.Scene} */ scene, /** @type {{ kind: string }} */ plan, /** @type {{ x: number, z: number }} */ spawn, { onMew, ground = FLAT_GROUND } = /** @type {any} */ ({})) {
  if (plan.kind === 'trail') return createTrail(scene, ground);
  if (plan.kind === 'meet') return createMeet(scene, onMew, ground);
  return createHome(scene, spawn, ground);
}
