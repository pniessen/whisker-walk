// =============================================================================
// THE CRYSTAL CAVE, WING C: THE RIVER BOAT ON A WALK (milestone C1). The little boat (a lantern on its bow) runs round the river's closed path by world/pathride.js (the
// spec boat: 0.6 to 2.0 m/s, always moving, pausing at the two docks). Stand on a dock while it waits: "Hop in the little boat". She sits in it (the walk's sit pose) and the
// stick only nudges its speed; the action button again, anywhere, is "Hop off", onto the nearest of the precomputed free spots (the docks' and the banks': a test floods each).
// A walk that ends while she rides sets her down on a DOCK. The same file draws the river, the falls, the docks and the boat, and runs the flow, the fall's streaks and the spray.
//
// HOW IT HOOKS IN (the Reef's way, reefridelive.js): the walk gives an area life no player and no stick, so on its first frame the life swaps the walk's `session.fair` for a
// copy with its own update, late, jump, pawKind and groundSpot, puts `session.perched` on the seat record (pose 'requestPet', speedFactor 0, `perchHold` every frame), sets the
// player's perchY to the seat's height and carries the camera. CO-WALK: `session.fair.riding = { id: 'crystal-boat' }` (src/remotecats.js). One seat. Nothing is saved but one
// journal count (ccboat on the first ride of a walk; ccfalls when she first stands in sight of the fall). Reduced motion freezes the flow, the fall and the bob (the boat still
// moves); LOW keeps half the spray. Draws no random number (seeded streams) and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { mulberry32 } from '../rng.js';
import { createPathRide, posAt, pathLength } from './pathride.js';
import { createCrystalRide, SEAT_FRAME } from './crystalride.js';
import * as R from './crystalriverplan.js';
import * as D from './crystalriverparts.js';
import './crystalriverwords.js';

export { SEAT_FRAME };
export const FALL_SIGHT = 16; // she has "seen the falls" within this many metres of the sheet

/** @typedef {{ perchY?: number, inputActive?: boolean, inputDirection(): { x: number, z: number } }} RiverPlayer */
/** @typedef {{ scene: THREE.Scene, ground?: { y: (x: number, z: number) => number } | null, player?: RiverPlayer | null, reducedMotion?: boolean, tier?: { name?: string, shadows?: boolean, rung?: number } | null, progression?: { recordSighting?: (id: string) => unknown } | null }} RiverCtx */
// createRiverLive(ctx) -> { promptAt, interact, update, hooks, install, state, credit, dispose }
// ctx: { scene, ground, colliders, player, reducedMotion, tier, progression }
/** @param {RiverCtx} ctx */
export function createRiverLive(ctx) {
  const { scene, reducedMotion = false } = ctx;
  const ground = ctx.ground;
  /** @param {number} x @param {number} z */
  const gy = (x, z) => (ground ? ground.y(x, z) : 0);
  const low = !!ctx.tier && (ctx.tier.name === 'low' || ctx.tier.shadows === false || (ctx.tier.rung ?? 0) >= 3);
  /** @type {THREE.Object3D[]} */ const objs = [];
  /** @template {THREE.Object3D} T @param {T} o @returns {T} */
  const add = (o) => { scene.add(o); objs.push(o); return o; };

  add(D.drawWater());
  add(D.drawCliff());
  add(D.drawSheet());
  add(D.drawDocks());
  add(D.drawDockLamps());
  const boat = D.drawBoat();
  add(boat.group);
  const flow = D.dashes(D.DASHES, 0.14, 0.5, 0xe6fcff, 0.7, 'cr:flow', true);
  add(flow.mesh);
  const streaks = D.dashes(D.STREAKS, 0.1, 1.5, 0xffffff, 0.8, 'cr:streaks', false);
  add(streaks.mesh);
  const sprayN = low ? D.SPRAY.low : D.SPRAY.high;
  const spray = add(D.drawSpray(sprayN));
  const sprayPos = spray.geometry.attributes.position;

  // seeded phases (never Math.random)
  const rng = mulberry32(0x72697672);
  const dashPh = Array.from({ length: D.DASHES }, (_, i) => ({ s: (i / D.DASHES) * pathLength(R.CENTRE.map((p) => ({ x: p.x, z: p.z }))), off: (rng() - 0.5) * 1.6 }));
  const streakPh = Array.from({ length: D.STREAKS }, (_, i) => ({ z: (i + 0.5) / D.STREAKS - 0.5 + (rng() - 0.5) * 0.06, ph: rng() }));
  const sprayPh = Array.from({ length: sprayN }, () => ({ z: rng() - 0.5, ph: rng(), dx: rng() * 1.2 }));
  const centreLen = pathLength(R.CENTRE);
  const F = R.FALLS;
  const y0 = gy(36, F.z);

  const start = createPathRide(R.BOAT_PATH, R.BOAT_SPEC, R.STOPS[0].s - 6);
  let sawFalls = false;

  /** @param {number} t @param {ReturnType<typeof createPathRide>} ride */
  function place(t, ride) {
    const bob = reducedMotion ? 0 : 0.02 * Math.sin(t * 1.7);
    boat.group.position.set(ride.x, gy(ride.x, ride.z) + R.WATER_LIFT + bob, ride.z);
    boat.group.rotation.y = ride.heading;
    boat.halo.material.opacity = reducedMotion ? 0.5 : 0.45 + 0.1 * Math.sin(t * 2.3);
  }

  /** @param {number} t */
  function animate(t) {
    // the flow's dashes ride the centreline at 0.9 m/s (still under reduced motion)
    for (let i = 0; i < D.DASHES; i++) {
      const ph = dashPh[i];
      const s = reducedMotion ? ph.s : (ph.s + t * 0.9) % centreLen;
      const p = posAt(R.CENTRE, s, ph.off * 0.5);
      flow.put(i, p.x, gy(p.x, p.z) + R.WATER_LIFT + 0.015, p.z, p.heading);
    }
    for (let i = 0; i < D.STREAKS; i++) {
      const k = streakPh[i];
      const u = reducedMotion ? k.ph : (k.ph + t * 0.55) % 1;
      streaks.put(i, F.x - 0.04, y0 + F.top * (1 - u) + 0.3, F.z + k.z * F.w * 0.9);
    }
    for (let i = 0; i < sprayN; i++) {
      const k = sprayPh[i];
      const u = reducedMotion ? 0.35 + k.ph * 0.3 : (k.ph + t * 0.4) % 1;
      sprayPos.setXYZ(i, F.x - 0.5 - k.dx * 1.1 * u, y0 + 0.25 + Math.sin(u * Math.PI) * 1.3, F.z + k.z * F.w * 1.3);
    }
    sprayPos.needsUpdate = true;
  }

  // the seat, the walk's hooks and the action button (crystalride.js, shared with the cart); she sits on the back bench, 0.3 m behind the boat's middle
  return createCrystalRide(ctx, {
    gy, objs, start, spec: R.BOAT_SPEC, path: R.BOAT_PATH, hop: R.HOP_SPOTS, rest: R.DOCK_SPOTS, seatY: Math.max(0.05, R.BOAT.seatY + R.WATER_LIFT), back: 0.3, reach: R.BOAT.reach,
    rideId: 'crystal-boat', journal: 'ccboat', boardLine: () => phrase('crystal.wc.boat.board'), offLine: () => phrase('crystal.wc.boat.off'), chain: false,
    after(clock, ride, catPos) {
      place(clock, ride);
      animate(clock);
      if (!sawFalls && catPos && Math.hypot(catPos.x - F.x, catPos.z - F.z) <= FALL_SIGHT) {
        sawFalls = true;
        try { ctx.progression?.recordSighting?.('ccfalls'); } catch { /* a stand-in save */ }
      }
    },
  });
}
