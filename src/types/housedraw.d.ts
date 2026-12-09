// Shapes house.js (the Old House's drawing) hands between its own helpers. The plan rows themselves are untyped data in houseplan.js.
import type * as THREE from 'three';
import type { partsKit } from '../world/houseparts.js';
import type { createWind } from '../render/wind.js';

export type Kit = ReturnType<typeof partsKit>;
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Level { id: string; y: number }
/** A plan room: its rectangle, its level and zone. */
export interface Room extends Rect { id: string; level: string; zone?: string }
export interface Stair { from: string; to: string; x0: number; x1: number; z0: number; z1: number; width: number }
export type Pt3 = number[];
/** A furniture row of the plan (the fields the drawing reads). */
export interface Furn { id: string; room: string; level: string; kind: string; x: number; z: number; w: number; d: number; h: number; r: number; rotY: number; ledge?: boolean }
export interface Zone { id: string; wing?: boolean }
export interface Lamp { x: number; z: number; room: string }
/** A glow pool of drawGlow: where, how wide, how bright, what colour, and the room it is cut to. */
export interface GlowPool { x: number; y: number; z: number; r: number; k: number; c: number[]; clip?: Rect }
export interface HopRow { x0: number; y0: number; z0: number; x1: number; z1: number }
export interface GateEnd { id: string }
/** The optional plan rows buildPlan reads that houseplan.js's own Old House plan does not carry (a plan is plain data, every row past the walls optional). */
export interface HousePlanExtra {
  name?: string; kittenHome?: { x: number; z: number }; atlas?: { name: string; pattern: (x: number, y: number) => number[]; picture?: boolean }[];
  lawn?: unknown; shell?: unknown; holidaySpots?: unknown; strayHomes?: readonly unknown[]; things?: Record<string, unknown>;
  dress?: (scene: THREE.Object3D, opts: object) => unknown;
}
export type Wind = ReturnType<typeof createWind>;
/** What the walk hands a house's life each frame (createHouseLife passes them on). */
export interface LifeArgs {
  scene: THREE.Object3D; reducedMotion: boolean; log: unknown; audio: unknown; toy: unknown; dusk: unknown; now: unknown; rain: unknown; mood: unknown;
  sun: unknown; fill: unknown; tier: unknown; holidayDecor: unknown; jobActive: unknown;
}
export interface Crossing { id: string; segs: { len: number; grade: number; dx: number; dz: number; dy: number; x0: number; y0: number; z0: number }[]; width: number; ends: { x: number; z: number }[] }
export interface MarkSpot { x: number; y: number; z: number; nx: number; nz: number; yaw: number }
