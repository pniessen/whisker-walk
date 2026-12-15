// The shapes src/player.js hands between its closure and its helpers (types only; no runtime).
import type * as THREE from 'three';
import type { createWaterState } from '../waterstate.js';
import type { createCameraRig } from '../playercamera.js';
import type { FLAT_GROUND } from '../ground.js';

export interface ZoomFlags { charging: boolean; zooming: boolean; time: number; idle?: number; banked?: boolean }
export interface ZoomTuning { chargeTime: number; holdTime: number }
export interface HopArc { height: number; time: number }
export interface ClimbArc { dx: number; dy: number; dz: number; dur: number; apex: number }
export interface TouchVec { x: number; z: number; mag: number }
export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Collider { x: number; z: number; r: number }
export interface FloatState { lift: number; vel: number; kick: boolean; cfg: { max: number; rise: number; sink: number } | null; row: { floatMax: number; rise: number; sink: number } | null }

/** What stepPlayer reads and writes: getters over createPlayer's lets, plus the shared objects. */
export interface PlayerStepState {
  readonly enabled: boolean;
  readonly avatar: THREE.Object3D | null;
  readonly swim: boolean;
  readonly pace: number;
  readonly ground: typeof FLAT_GROUND;
  readonly touchMove: TouchVec | null;
  readonly inputYaw: number | null;
  readonly yaw: number;
  readonly pitch: number;
  readonly zoomTune: ZoomTuning;
  zoom: ZoomFlags;
  /** The floor she last stood on, and on which walk ground (stacked floors: the Gorge, couch play). */
  floorY?: number;
  floorOn?: unknown;
  keys: Set<string>;
  velocity: THREE.Vector3;
  waterState: ReturnType<typeof createWaterState>;
  fl: FloatState;
  hop: { arc: HopArc | null; time: number };
  climbS: { arc: ClimbArc | null; time: number };
  climbOff: { x: number; y: number; z: number };
  rig: ReturnType<typeof createCameraRig>;
}

/** The player members stepPlayer and attachListeners touch. */
export interface PlayerStepApi {
  locked: boolean; carried: boolean; perchY: number; speedFactor: number; water: string; swimming: boolean; wading: boolean; inWater: boolean; shaking: boolean;
  readonly inputActive: boolean; readonly kickHeld: boolean; readonly stalking: boolean; readonly engaged: boolean;
}

export interface PlayerCtl { enabled(): boolean; touchMode(): boolean; look(dx: number, dy: number): void }
export interface WalkArea { bounds?: unknown; colliders?: readonly unknown[] | null; waters?: readonly unknown[] | null }
