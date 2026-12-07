// Found outfits (src/foundwear/): the walk's one find and what its helpers read and write. Types only.
import type * as THREE from 'three';
import type { WalkSession } from './session.js';

/** A hiding spot (src/foundwear/spots/): `y` is metres above the ground under it. */
export interface FindSpot { id: string; x: number; z: number; y?: number; look: string }
/** What a find is: one outfit, or the coin pouch. */
export type FindItem = { kind: 'wear'; id: string } | { kind: 'pouch' };
/** A mesh, or anything else in the scene, told apart by isMesh. */
export type MaybeMesh = THREE.Mesh | (THREE.Object3D & { isMesh?: false });
/** A partner's cat as the find reads it (remotecats.js entries). */
export interface FindRemote { water?: { placed?: boolean }; toPos?: { x: number; z: number }; playerId?: string; petName?: string }
/** The find's inputs for one frame (boot/walkframe.js reuses one object). */
export interface FindFrame { x: number; z: number; pawsY: number; camera?: THREE.Camera | null; remotes?: FindRemote[] | null; busy?: boolean }
export interface FindArrival { by: 'me' | 'partner'; playerId?: string | null; petName?: string | null }
export interface Find {
  spot: FindSpot | null;
  item: FindItem | null;
  worldY: number;
  taken: boolean;
  group?: THREE.Group;
  update(dt: number, t: number, frame: FindFrame): FindArrival | null;
  take(): void;
  dispose(): void;
}
/** What grantFind gave. */
export type FindGrant =
  | { kind: 'wear'; id: string; by: 'me' | 'partner'; petName?: string }
  | { kind: 'pouch'; points: number; by: 'me' | 'partner'; petName?: string };
/** The walk as the Twitchy Nose trail reads it (live.js tickFindNose). */
export type FindNoseSession = Pick<WalkSession, 'find' | 'scent' | 'idleTime' | 'walkTime' | 'findNoseAt' | 'autoSniffAt' | 'prompt' | 'perched' | 'cameraMode' | 'fight' | 'rest' | 'chasing' | 'freezeTime' | 'cat' | 'sniffTime'>;
/** The walk as a pick-up reads it (play.js). */
export type FindBusySession = Pick<WalkSession, 'started' | 'fight' | 'crossing' | 'clanFight' | 'findCard' | 'trial'>;
export type FindArrivalSession = Pick<WalkSession, 'find' | 'fx' | 'cat'>;
