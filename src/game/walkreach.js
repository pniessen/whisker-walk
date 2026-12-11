// The parts of a walk that start-up never needs (see walkextras.js, which loads this): what E does on a 'lift' prompt or with nothing
// to do, and where a thing that is put down rests. All are handed to start-up through lazyhooks.js.
import * as THREE from 'three';
import { hooks } from '../lazyhooks.js';
import { FLAT_GROUND } from '../ground.js';
import { bus } from '../events.js';
import { bestPerch } from '../climbing.js';
import { placeBudget } from '../placephysics.js';

// The height a thing put down at (x, z) rests at: the top of whatever is DRAWN there, within SURFACE_UP of the ground (a porch slab, a deck, a step),
// so it never lies hidden under it. Cats and see-through things are not floors. Run only when something is put down.
const SURFACE_UP = 0.8;
const ray = new THREE.Raycaster();
const rayFrom = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
export function restingY(/** @type {import('three').Object3D | null | undefined} */ scene, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ base, /** @type {import('three').Object3D[]} */ skip = []) {
  const meshes = /** @type {import('three').Object3D[]} */ ([]);
  const gather = (/** @type {import('three').Object3D & { isMesh?: boolean, isInstancedMesh?: boolean, isSkinnedMesh?: boolean, material?: { transparent?: boolean } }} */ o) => {
    if (!o.visible || o.userData?.breed !== undefined || skip.includes(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.material?.transparent) meshes.push(o);
    for (const c of o.children) gather(c);
  };
  for (const c of scene?.children ?? []) gather(c);
  if (!meshes.length) return base;
  scene?.updateMatrixWorld?.();
  ray.set(rayFrom.set(x, base + SURFACE_UP, z), DOWN);
  ray.far = SURFACE_UP;
  const hit = ray.intersectObjects(meshes, false)[0];
  return hit ? Math.max(base, hit.point.y) : base;
}

// A job's own thing never goes inside something solid, where it could be neither seen nor reached: it lands at her paws instead.
export function dropSpot(/** @type {import('../types/gameplay.js').PlaySession} */ session, /** @type {{ job?: unknown } | null | undefined} */ item, /** @type {number} */ x, /** @type {number} */ z) {
  const solid = item?.job && session.areaData?.colliders?.some((/** @type {{ x: number, z: number, r: number }} */ c) => c.r > 0 && Math.hypot(c.x - x, c.z - z) < c.r);
  return solid ? { x: session.cat.position.x, z: session.cat.position.z } : { x, z };
}

// The 'lift' prompt (jobs/lift.js and the like): E climbs or hops to a spot, however the way up goes. `then` is what happens there.
// Every lift aims at its perch's own spot, so a rule that asks "is she on that perch" (the telescope, the bicycle's basket) says yes.
export function liftCat(/** @type {import('../types/gameplay.js').PlaySession} */ session, /** @type {{ x?: number, y?: number, z?: number, then?: () => void }} */ t,
  /** @type {import('../types/gameplay.js').Player} */ player, /** @type {(s: import('../types/gameplay.js').PlaySession, from: THREE.Vector3, to: THREE.Vector3) => void} */ jump, /** @type {() => void} */ voice) {
  const { x, z } = t;
  if (x !== undefined && z !== undefined) {
    const ground = /** @type {import('../types/gameplay.js').Ground & { focus?: (y: number, x: number, z: number) => void }} */ (session.ground ?? FLAT_GROUND);
    const lie = () => (ground.flat ? 0 : ground.y(x, z));
    ground.focus?.(t.y ?? lie(), x, z);
    const up = (t.y ?? lie()) - lie();
    const perch = up > 0.25 ? { x, z, y: up } : null;
    const drawn = session.cat.position.clone();
    session.perched = perch;
    session.perchHold = perch && player.inputActive ? perch : null;
    player.perchY = perch?.y ?? 0;
    player.halt();
    session.cat.position.set(x, lie() + (perch?.y ?? 0), z);
    jump(session, drawn, session.cat.position);
    voice();
    bus.emit('guide:did', { what: 'pounce' });
  }
  t.then?.();
}

// What E says where the rooftops' jump button would make a move (traversallive.js pressKind): E makes it too.
const MOVE_PROMPTS = /** @type {Readonly<Record<string, string>>} */ ({ climb: 'E — climb up', leap: 'E — jump across', drop: 'E — hop down' });
export function moveLine(/** @type {import('../types/gameplay.js').PlaySession} */ session, /** @type {import('../types/gameplay.js').Player} */ player) {
  const move = session.traversal?.pressKind?.({ cat: session.cat, player, session });
  return move && Object.hasOwn(MOVE_PROMPTS, move) ? MOVE_PROMPTS[move] : null;
}

// E with no prompt beside something to get up on: do it rather than answer "nothing". -> whether she hopped.
export function hopIfAny(/** @type {import('../types/gameplay.js').PlaySession} */ session, /** @type {import('../types/gameplay.js').Player} */ player,
  /** @type {Parameters<typeof placeBudget>[0]} */ state, /** @type {() => void} */ pounceOrClimb) {
  if (session.cameraMode || session.freezeTime > 0 || session.chasing || session.perched || session.rest || player.canFloat) return false;
  const kind = session.traversal?.pressKind?.({ cat: session.cat, player, session });
  if (!kind) {
    const next = bestPerch(session.areaData?.perches ?? [], session.cat.position, player.perchY, session.perched,
      placeBudget(state, session.areaId), { state, ground: session.ground ?? FLAT_GROUND });
    if (!next || next.y <= player.perchY + 0.2) return false;
  } else if (kind === 'busy' || kind === 'look') return false;
  pounceOrClimb();
  return true;
}

hooks.rest = restingY;
hooks.spot = dropSpot;
hooks.move = moveLine;
hooks.lift = liftCat;
hooks.hop = hopIfAny;
