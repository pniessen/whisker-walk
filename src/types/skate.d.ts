// What the skateboard (src/skate/) reads and writes of a walk.
import type * as THREE from 'three';

/** The walk's `session.fair`: a ride's hooks over whatever was there. */
export interface SkateFair {
  update?(dt: number, t: number, args: unknown): void;
  jump?(...a: unknown[]): boolean;
  /** The kickflip (the meow button) and the spin (the camera button): true when the skateboard took the press. */
  trick?(name: 'flip' | 'spin'): boolean;
  pawKind?(...a: unknown[]): string | null;
  canBoard?(...a: unknown[]): boolean;
  groundSpot?(...a: unknown[]): unknown;
  riding?: { id: string } | null;
  late?(dt: number, t: number, args: unknown): void;
  /** The Fairground's visitors, as soft bumps. */
  show?: { bumps?: { x: number; z: number; r: number }[] };
  hopOff?: { line: string; interact(): unknown } | null;
}
export interface SkateSession {
  cat: THREE.Object3D;
  fair?: SkateFair | null;
  perched?: unknown;
  perchHold?: unknown;
  leaping?: boolean;
  idleTime?: number;
  fx?: { burst(at: unknown, colour: number, n: number): void } | null;
  fight?: unknown;
  chasing?: unknown;
  freezeTime?: number;
  walkingOn?: unknown;
  /** The skateboard's lean, read by game/avatar.js while she rides. */
  rideTilt?: { pitch: number; roll: number } | null;
  /** The co-walkers (src/remotecats.js), for their boards. */
  remotes?: { list: import('../skate/boardguests.js').Guest[]; placed?: import('../skate/boardguests.js').Guest[] } | null;
  traversal?: { busy?: boolean } | null;
  critters?: { bumps?: { x: number; z: number; r: number }[] } | null;
  strayCats?: { strays?: { group: THREE.Object3D }[] } | null;
  clanCats?: { list?: { group: THREE.Object3D }[] } | null;
}
/** The place's own life, as the walk calls it. */
export interface SkateHostLife {
  update?(...a: unknown[]): void;
  dispose?(): void;
  promptAt?(p: unknown): string | null;
  interact?(): unknown;
}
export interface SkatePlayer {
  perchY?: number;
  halt?(): void;
  inputActive?: boolean;
  inputDirection(): { x: number; z: number };
}
