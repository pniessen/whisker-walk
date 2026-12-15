// =============================================================================
// THE CRYSTAL CAVE, WING C: LUMI'S CART ON A WALK (milestone C4). The little wooden cart (a lantern on its hook) rolls along the old track by world/pathride.js (the spec cart:
// 1.0 to 3.0 m/s). It halts on the platform at each end for a few seconds, then rolls to the rubber bumper and back the way it came. Stand near it while it waits: "Hop on Lumi's
// cart". She sits in it (the walk's sit pose) and the stick only nudges its speed; the action button again, anywhere, is "Hop off", onto the nearest of the precomputed free spots
// (the platforms' and the line's east side: a test floods each). A walk that ends while she rides sets her down on a PLATFORM.
//
// HOW IT HOOKS IN (the river boat's way, crystalriverlive.js): on its first frame the live swaps the walk's `session.fair` for a copy with its own update, late, jump, pawKind and
// groundSpot, which hand over to whatever fair was there (the boat's) while she is not on the cart; puts `session.perched` on the seat record, sets the player's perchY and
// carries the camera. CO-WALK: `session.fair.riding = { id: 'crystal-cart' }`. One seat. Nothing is saved but one journal count (cccart on the first ride of a walk). Reduced motion
// adds nothing: the cart still moves, and its lantern halo holds still. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { createPathRide } from './pathride.js';
import { createCrystalRide, SEAT_FRAME } from './crystalride.js';
import * as C from './crystalcartplan.js';
import * as D from './crystalcartparts.js';
import { crystalY } from './crystalplan.js';
import './crystalcartwords.js';

export { SEAT_FRAME };
const START_DWELL = 3; // the cart waits this long at the north platform when the cave opens
/** @typedef {{ perchY?: number, inputActive?: boolean, inputDirection: () => { x: number, z: number } }} Rider */

// createCartLive(ctx) -> { promptAt, interact, update, hooks, install, state, credit, spottable, dispose }
// ctx: { scene, ground, player, reducedMotion, tier, progression }
/** @param {{ scene: THREE.Object3D, ground?: { y: (x: number, z: number) => number } | null, player?: Rider | null, reducedMotion?: boolean, tier?: unknown, progression?: { recordSighting?: (id: string) => unknown } | null }} ctx */
export function createCartLive(ctx) {
  const { scene, reducedMotion = false } = ctx;
  const ground = ctx.ground;
  /** @type {(x: number, z: number) => number} */
  const gy = (x, z) => (ground ? ground.y(x, z) : crystalY(x, z));
  const objs = /** @type {THREE.Object3D[]} */ ([]);
  /** @param {THREE.Object3D} o */
  const add = (o) => { scene.add(o); objs.push(o); return o; };

  add(D.drawTrack());
  add(D.drawPlatformLamps());
  const cart = D.drawCart();
  add(cart.group);

  const start = { ...createPathRide(C.TRACK_PATH, C.CART_SPEC, 0), dwell: START_DWELL, stop: 'north', lastStop: 0 };
  const spot = { type: C.SPOT.type, label: phrase('crystal.wc.cart.name'), pos: new THREE.Vector3(start.x, gy(start.x, start.z) + C.SPOT.up, start.z), range: C.SPOT.range };
  /** @param {ReturnType<typeof createPathRide>} ride */
  const tangent = (ride) => (ride.dir < 0 ? ride.heading + Math.PI : ride.heading); // the cart never turns round: it rolls back the way it came

  /** @param {number} t @param {ReturnType<typeof createPathRide>} ride */
  function place(t, ride) {
    const h = tangent(ride);
    const fx = Math.sin(h) * 0.6, fz = Math.cos(h) * 0.6;
    const ya = gy(ride.x - fx, ride.z - fz), yb = gy(ride.x + fx, ride.z + fz);
    cart.group.position.set(ride.x, gy(ride.x, ride.z) + C.CART.lift, ride.z);
    cart.group.rotation.set(-Math.atan2(yb - ya, 1.2), h, 0);
    cart.halo.material.opacity = reducedMotion ? 0.5 : 0.45 + 0.1 * Math.sin(t * 2.3);
    spot.pos.set(ride.x, cart.group.position.y + C.SPOT.up, ride.z);
  }

  // the seat, the walk's hooks and the action button (crystalride.js, shared with the boat)
  const api = createCrystalRide(ctx, {
    gy, objs, start, spec: C.CART_SPEC, path: C.TRACK_PATH, hop: C.HOP_SPOTS, rest: C.PLATFORM_SPOTS, seatY: Math.max(0.05, C.CART.seatY + C.CART.lift), back: 0, reach: C.CART.reach,
    rideId: 'crystal-cart', journal: 'cccart', boardLine: () => phrase('crystal.wc.cart.board'), offLine: () => phrase('crystal.wc.cart.off'), chain: true, after: place,
  });
  return Object.assign(api, { spottable: [spot] });
}
