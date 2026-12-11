// Shapes the Reef's seal ride (world/reefsealride.js) reads: the seals' ride hooks, the player and the walk's session.
import type { Object3D } from 'three';

/** Where a swimming seal is now (world/reefsealslive.js `ride.pose`). */
export interface SealPose { x: number; y: number; z: number; yaw: number; size: number }
/** The seals' ride hooks (world/reefsealslive.js `ride`): who holds each swimmer, and the ridden one's steering. */
export interface SealRideSim {
  count: number;
  pose(i: number): SealPose;
  near(c: { x: number; y: number; z: number }, reach: number): number;
  hold(i: number, who: string): boolean;
  release(i: number, who?: string): boolean;
  steer(i: number, ix: number, iz: number, dt: number): void;
}
/** The walk's player, as the ride reads it. */
export interface SealPlayer { perchY?: number; inputActive?: boolean; inputDirection: () => { x: number; z: number }; clearFloat?: () => void; halt?: () => void }
/** The mounts' copy of `session.fair` the ride wraps (method syntax: each hook takes the walk's own arguments). */
export interface SealFair {
  update?(...a: unknown[]): unknown;
  late?(...a: unknown[]): unknown;
  jump?(...a: unknown[]): unknown;
  pawKind?(...a: unknown[]): unknown;
  groundSpot?(...a: unknown[]): unknown;
  riding?: { id?: string; rideId?: string } | null;
}
/** The walk's session, as the ride reads and writes it. */
export interface SealSession { cat?: Object3D; perched?: unknown; perchHold?: unknown; leaping?: boolean; idleTime?: number; fair?: SealFair | null }
/** What a frame hook hands the ride. */
export interface SealWho { cat: Object3D; player: SealPlayer; session: SealSession }
/** A partner's claim on a seal. */
export interface SealEvent { kind?: string; seal: number }
/** createSealRide's context (world/reef.js). */
export interface SealRideCtx {
  ride: SealRideSim;
  reefY: (x: number, z: number) => number;
  player?: SealPlayer | null;
  say?: (s: string) => void;
  log?: { awardOnce?: (kind: string, key: string, text: string) => unknown } | null;
  progression?: { recordSighting?: (page: string) => void } | null;
  sendEvent?: (ev: SealEvent) => void;
  reducedMotion?: boolean;
}
