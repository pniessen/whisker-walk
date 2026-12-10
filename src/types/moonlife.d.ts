// The life context the Moon's walk hands createMoonLife (src/world/moonlife.js): walk.js's life context plus the Moon's area pieces (world/moon.js).
// Fields it only passes on to the Moon's other lives are `unknown` here: those lives say what they read.
import type * as THREE from 'three';
import type { createMoonSound } from '../world/moonsound.js';

export interface MoonLifeCtx {
  scene: THREE.Scene;
  reducedMotion?: boolean;
  tier?: { shadows?: boolean } | null;
  progression: { state: object };
  ground?: { y: (x: number, z: number) => number };
  colliders?: readonly unknown[];
  perches?: unknown;
  log?: unknown;
  audio?: (NonNullable<Parameters<typeof createMoonSound>[0]> & { fanfare?: () => unknown, stopAmbient?: () => unknown }) | null;
  doc?: Document;
  win?: Window;
  clock?: unknown;
  pads?: unknown;
  roomSeed?: unknown;
  visits?: unknown;
  boundOn?: unknown;
  stages?: { drawn: Record<string, boolean>, pending: string[], stop?: () => void } | null;
  sendEvent?: unknown;
  jf?: { quiet?: boolean } | null;
}

/** A moving thing the Moon's life reads where it is (her position, a camera's). */
export interface MoonXZ { x: number; z: number }

/** What the Moon's life reads and writes on the walk's session each frame. */
export interface MoonSession {
  hopLift: number;
  pounceTime?: number;
  perched?: boolean;
  cat?: THREE.Object3D;
  fx?: { burst: (at: THREE.Vector3, color: number, n: number, o: { ttl: number, gravity: number, speed: number, size: number }) => void };
  collectibleMeshes?: Map<string, THREE.Object3D>;
  goldMice?: { list: { group?: THREE.Object3D }[] };
}
