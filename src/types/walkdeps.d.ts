// Shapes the walk hands to the world layers (strictNullChecks typing of their optional deps).
/** The graphics tier a layer reads: its name, shadows on/off, and rung. */
export interface WalkTier { name?: string; shadows?: boolean; rung?: number }
import type * as THREE from 'three';
/** A partner cat as the lives read it from the walk's remotes list. */
export interface LiveRemote { playerId?: string; group?: THREE.Object3D; lookAt?: unknown; [key: string]: unknown }
/** The walk session as the lives read it (every field optional: a headless walk has none). */
export interface LiveSession {
  cat?: THREE.Object3D | null;
  remotes?: { list?: LiveRemote[] };
  carry?: { mouth?: { held?: { treat?: boolean; story?: boolean; id?: string }; [key: string]: unknown } };
  hopLift: number; landTime: number; idleTime: number; sniffTime: number; pounceTime: number;
  tippables?: { list?: LiveEntry[] }; knockables?: { list?: LiveEntry[] }; rest?: unknown;
  lookAt?: unknown; wasZooming?: boolean; perched?: boolean; swimming?: boolean;
}
/** The walk's player as the lives read it. */
export interface LivePlayer { perchY: number; speed: number; stalking: boolean; swimming: boolean }
/** A tippable or knockable the session lists (the lives read its flag and its group). */
export interface LiveEntry { kind?: string; id?: string; tipped?: boolean; anim: number; group?: THREE.Object3D; down?: boolean }
