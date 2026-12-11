// Shapes inside world/gorge.js. Type-only: no runtime effect. Imported from JSDoc as import('../types/gorge.js').X.
import type * as THREE from 'three';
import type { GORGE_CAVES, MASSES } from '../world/gorgeshape.js';
/** An axis-aligned box on the ground plan. */
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
/** A round thing on the ground plan (a tor, a tree). */
export interface Disc { x: number; z: number; r: number }
export type Cave = (typeof GORGE_CAVES)[number];
export type CaveId = 'glitter' | 'echo' | 'snug';
export type Mass = (typeof MASSES)[number];
/** One of the chamber's four walls, walked as a perimeter. */
export interface Wall { x: number; z: number; dx: number; dz: number; len: number; nx: number; nz: number }
/** A point on a wall, with its normal into the cave and its direction along it. */
export interface WallPt { x: number; z: number; nx: number; nz: number; tx: number; tz: number }
/** A paint rule: world position, up-ness and the corner's colour to a per-channel multiplier. */
export type Mul = (x: number, y: number, z: number, ny: number, r: number, g: number, bl: number) => readonly number[];
/** A crystal cluster's or fleck's spot on the chamber's wall. */
export interface Spot { x: number; z: number; y: number; nx: number; nz: number; wx: number; wz: number }
/** What a walk hands the Gorge's life: the fields this file reads, and the rest passed on to createGorgeLife. */
export interface LifeCtx {
  scene: THREE.Object3D; sun: unknown; fill: unknown; ground: unknown;
  dusk?: boolean; reducedMotion?: boolean;
  weather?: { setSheltered: (on: boolean) => void; condition?: string } | null;
  audio?: { setAmbientMix: (mix: { high: number; cave: number }) => void } | null;
}
