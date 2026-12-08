// Carrying, lifted out of createInteractions: pick up the yarn ball or a carryable in the mouth, put it down
// (the one local drop path, whoever lets go), and the rain loosening the grip. Also the two read-only helpers the
// prompt scan shares: is the cat or its load over a raised deck, and is the yarn ball within reach.
//
// One factory over the hud and the player; nothing here assigns an outer binding.

import * as THREE from 'three';
import { FLAT_GROUND } from '../ground.js';
// Renamed on import: `drop` reads better as putDown beside pickUp.
import { pick as pickUp, drop as putDown, tickRain, carryLabel } from '../carry.js';
import { JOB_WORDS } from '../farmwords.js';
/** @typedef {import('../types/gameplay.js').PlaySession} PlaySession */
/** @typedef {import('../types/gameplay.js').CarryItem} CarryItem */

// v21 3b: how close a thing on the ground must be to pick it up in the mouth.
export const CARRY_REACH = 1.2;

// v21 3b ruling R42 — is the cat, or the thing in its mouth, over a raised
// deck (the seaside pier, the Docks bridges)? A drop is placed at ground
// height, which is under those boards. `s.carry.onDeck(x, z)` is the walk's
// own deck test (walk.js passes it in, the way it passes isWalkable to the
// rival and the dog), so this module never imports the world builder. A
// carry without one (a stand-in test session, the den) has no decks. The
// mouth point is where carryables.update last put the held mesh: at a deck's
// edge the cat can stand on the sand with its mouth over the boards.
/** @param {PlaySession} s */
export function overDeck(s) {
  const onDeck = s.carry?.onDeck;
  if (typeof onDeck !== 'function') return false;
  const c = s.cat?.position;
  if (c && onDeck(c.x, c.z)) return true;
  const held = s.carry.mouth?.held;
  const at = !held ? null
    : held.toy ? s.toy?.mesh?.position
      : s.carry.items?.list.find((it) => it.id === held.id)?.mesh?.position;
  return !!at && Number.isFinite(at.x) && Number.isFinite(at.z) && onDeck(at.x, at.z);
}

const _yarnFrom = new THREE.Vector3(); // where a put-down yarn ball leaves the mouth

// Is this device's yarn ball lying within carry reach, slow enough to pick up
// (toy.js idleTime: slow and on the ground)? Not one in a mouth, not one that
// is a co-walker's (inactive here).
/** @param {PlaySession} s @param {import('three').Vector3} catP */
export function yarnInReach(s, catP) {
  const toy = s?.toy;
  if (!toy?.active || toy.held || !(toy.idleTime > 0)) return false;
  const p = toy.mesh.position;
  return Math.hypot(p.x - catP.x, p.z - catP.z) <= CARRY_REACH;
}

/** @param {{ hud: import('../types/gameplay.js').Hud, player: import('../types/gameplay.js').Player }} deps */
export function createInteractCarry({ hud, player }) {
  // v21 3b — carry. Neither half pays, records a feat or touches the save; the
  // only trace is the mouth's own bookkeeping, which endWalk (walk.js) turns
  // into marks. The item must still be on the ground when E lands: the prompt
  // is a frame old by then. In a co-walk each half tells the others (Task 8;
  // netevents.js's applyRemoteCarry), so they see it in my mouth or where I
  // left it — world state only, never a mark or a point on their side.
  // The yarn ball (controls review, 2026-11-19) goes in the mouth like a
  // carryable, but it is the walk's toy, not a 3b prop: no carry-pick event
  // (a co-walker sees it in the state message's toy position instead), no
  // mark, nothing saved. Picking it up makes it this device's (claimed).
  function pickUpYarn(/** @type {PlaySession} */ s) {
    const toy = s.toy;
    if (!toy?.active || toy.held || !yarnInReach(s, s.cat.position)) return false;
    if (!pickUp(s.carry.mouth, { id: 'yarn', kind: 'yarn', toy: true })) return false;
    toy.hold();
    s.yarnStuck = 0;
    return true;
  }

  function pickUpCarryable(/** @type {PlaySession} */ s, /** @type {CarryItem | null | undefined} */ item) {
    if (!item?.onGround) return false;
    if (!pickUp(s.carry.mouth, item)) return false;
    s.carry.items.hold(item.id, s.cat);
    // (a job's own item is this device's alone: farmjobs.js)
    if (s.net && !item.job) s.net.sendEvent({ v: 1, id: s.playerId, type: 'carry-pick', itemId: item.id });
    return true;
  }

  // The one local drop path, whoever lets go (the player, or rain): set down
  // straight below the mouth, where carryables.update last put the held mesh,
  // so it lands in front of the cat and not hidden under its body. Kept inside
  // the area's bounds; if the mesh position is unusable, the cat's own spot.
  // Remembered against the item's home so a walk-end mark can say whether it
  // moved. The carry-drop is sent from here, not from the prompt, so a rain
  // slip reaches co-walkers too. Never over a raised deck (R42): the prompt
  // and the rain both hold off there already, and this refuses too, so an E
  // pressed on the frame the cat steps onto the pier keeps the thing held.
  function putDownCarried(/** @type {PlaySession} */ s, /** @type {{ kick?: boolean }} */ { kick = true } = {}) {
    if (overDeck(s)) return null;
    if (s.carry.mouth.held?.toy) return putDownYarn(s, kick);
    const item = s.carry.items.list.find((it) => it.id === s.carry.mouth.held?.id);
    const at = /** @type {THREE.Vector3} */ (item?.mesh?.position);
    const fromMouth = Number.isFinite(at?.x) && Number.isFinite(at?.z);
    let x = fromMouth ? at.x : s.cat.position.x;
    let z = fromMouth ? at.z : s.cat.position.z;
    const b = s.areaData?.bounds;
    if (b) {
      x = Math.min(b.maxX, Math.max(b.minX, x));
      z = Math.min(b.maxZ, Math.max(b.minZ, z));
    }
    const released = putDown(s.carry.mouth, x, z, item ? { x: item.homeX, z: item.homeZ } : null);
    if (released) {
      s.carry.items.placeAt(released.id, x, z);
      if (s.net && !released.job) s.net.sendEvent({ v: 1, id: s.playerId, type: 'carry-drop', itemId: released.id, pos: [x, z] });
    }
    return released;
  }

  // The yarn ball leaves the mouth with the little forward kick the old 🧶
  // button gave it (a ball to chase), from the mouth, kept in the bounds. A
  // rain slip just lets it fall where the mouth was.
  function putDownYarn(/** @type {PlaySession} */ s, /** @type {boolean} */ kick) {
    const toy = s.toy;
    const released = putDown(s.carry.mouth, 0, 0, null);
    if (!released || !toy) return released;
    const at = toy.mesh.position;
    const g = s.ground ?? FLAT_GROUND;
    const b = s.areaData?.bounds;
    let x = Number.isFinite(at.x) ? at.x : s.cat.position.x;
    let z = Number.isFinite(at.z) ? at.z : s.cat.position.z;
    if (b) {
      x = Math.min(b.maxX, Math.max(b.minX, x));
      z = Math.min(b.maxZ, Math.max(b.minZ, z));
    }
    const floor = g.flat ? 0 : g.y(x, z);
    if (kick) {
      _yarnFrom.set(x, Math.max(floor + 0.3, Number.isFinite(at.y) ? at.y : floor + 0.3), z);
      toy.throwFrom(_yarnFrom, player.forward(), 2.5);
    } else {
      toy.setPosition(_yarnFrom.set(x, floor, z));
    }
    s.batReady = true;
    return released;
  }

  // Falling rain loosens the grip (carry.js's tickRain). When the grip gives
  // out the item goes through the same putDownCarried the player's E uses, so
  // the carry-drop event goes out to co-walkers and the walk-end 'drop' mark
  // follows on its own. Nothing else happens: no points, no feat, no freeze.
  // While perched, swimming or over a raised deck the grip does not loosen at
  // all (the count simply resumes once the cat is back on solid ground): a
  // slip there could set the item inside a roof or car footprint, on the water
  // bed, or under the pier's boards (R42). Nor while the moves
  // (src/traversallive.js) are busy: on a crossing or mid-hop the floor
  // below her is an alley or a yard, not where she is. A walk without a
  // weather object (the den) or with a stub that lacks isRaining is dry.
  function tickCarryRain(/** @type {PlaySession} */ s, /** @type {number} */ dt) {
    const carry = s.carry;
    if (!carry?.mouth.held) return;
    if (s.perched || player.inWater || overDeck(s) || s.traversal?.busy || (carry.mouth.held.job && s.job?.active)) return; // (a place job's item stays in her mouth in the rain: no slip between its premise and its finish)
    const raining = s.weather?.isRaining?.() === true;
    if (!tickRain(carry.mouth, dt, raining)) return;
    const released = putDownCarried(s, { kick: false });
    if (released) hud.toast(`Slippery paws! You dropped the ${released.label ?? (released.job ? JOB_WORDS.goat.hat() : carryLabel(released.kind))}. 💧`);
  }

  return { pickUpYarn, pickUpCarryable, putDownCarried, tickCarryRain };
}
