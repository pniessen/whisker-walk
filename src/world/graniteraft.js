// Granite Valley slice 2: the meadow float. A small log raft rides the river from the falls pool to the camp's end (about 40 m, at 1.2 m/s about 35 s) on the Crystal boat's pure path ride (world/pathride.js, 0.6 to 2.0 m/s) with the
// shared seat, leap and "Hop off" (world/crystalride.js, game/rideleap.js). It waits at each end (a long dwell) so a child can hop on, and "Hop off" puts her on the nearest of the precomputed free spots (graniteplan.js HOP_OFF,
// which a contract row floods). A walk that ends while she rides sets her down at the pool bank or the camp's end. Nothing is saved (no journal count: progression is not passed on). No random number, no clock.
import * as THREE from 'three';
import { SPECS, createPathRide, pathLength, withStops } from './pathride.js';
import { createCrystalRide } from './crystalride.js';
import * as P from './graniteplan.js';
import * as L from './graniteliveplan.js';
import { drawRaft } from './granitegadgets.js';

export const RAFT_LINES = Object.freeze({ board: 'Hop on the log raft', off: 'Hop off' });
export const RAFT_DWELL = 90; // seconds it waits at each end
const pts = L.RAFT_PATH.map((p) => ({ x: p.x, z: p.z }));
/** The raft's spec: the boat's, but along an open path that bounces at its ends, waiting at both. */
export const RAFT_SPEC = withStops({ ...SPECS.boat, id: /** @type {'boat'} */ ('boat'), loop: false, bumpers: true }, [{ name: 'pool', s: 0, dwell: RAFT_DWELL }, { name: 'camp', s: pathLength(pts), dwell: RAFT_DWELL }]);
export const RAFT_PATH = Object.freeze(pts);

/** @param {{ scene: THREE.Scene, ground?: { y: (x: number, z: number) => number } | null, player?: { perchY?: number, inputActive?: boolean, inputDirection(): { x: number, z: number } } | null, reducedMotion?: boolean }} ctx */
export function createRaftLive(ctx) {
  const { scene, reducedMotion = false } = ctx;
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ctx.ground ? ctx.ground.y(x, z) : 0);
  const raft = drawRaft();
  scene.add(raft.root);
  const start = { ...createPathRide(RAFT_PATH, RAFT_SPEC, 0), stop: 'pool', dwell: RAFT_DWELL, lastStop: 0, v: 0 }; // waiting at the pool when the walk begins
  const live = createCrystalRide({ scene, reducedMotion, player: ctx.player ?? null, progression: null }, {
    gy, objs: [raft.root], start, spec: RAFT_SPEC, path: RAFT_PATH, hop: L.RAFT_HOPS, rest: L.RAFT_HOP_REST, seatY: L.RAFT.seatY, back: L.RAFT.back, reach: L.RAFT.reach,
    rideId: 'granite-raft', journal: 'none', boardLine: () => RAFT_LINES.board, offLine: () => RAFT_LINES.off, chain: false,
    after(clock, ride) {
      const bob = reducedMotion ? 0 : 0.015 * Math.sin(clock * 1.7);
      raft.root.position.set(ride.x, gy(ride.x, ride.z) + L.RAFT.lift + bob, ride.z);
      raft.root.rotation.y = ride.heading;
    },
  });
  live.update(0, 0, null, null, null); // put it in place before the first frame
  return live;
}
