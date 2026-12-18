// Shapes the holiday decor (src/world/holidaydecor.js) passes around. Types only: nothing here is loaded at run time.
import type * as THREE from 'three';

export interface Xyz { x: number; y: number; z: number }
/** A hand-placed menorah or dreidel spot (holidayspots.js HOLIDAY_EXTRAS). */
export interface Spot { x: number; z: number; yaw: number; lx: number; ly: number; lz: number; s: number; sp?: number }
/** A dreidel spot: `sp` is the spread of the little group. */
export interface Cluster extends Spot { sp: number }
export interface Table extends Xyz { yaw: number; w: number; d: number; h: number }
export interface Extras { menorahs?: readonly Spot[]; dreidels?: readonly Cluster[]; tables?: readonly Table[] }
export interface StringSpec { points: number[][]; n?: number; sag?: number; palette?: string }
/** A place's own spots (its built data's `holidaySpots`). */
export interface Own {
  strings?: StringSpec[];
  trees?: (Xyz & { s: number; yaw?: number })[];
  wreaths?: (Xyz & { yaw?: number; r?: number })[];
  stockings?: (Xyz & { yaw?: number })[];
  menorahs?: (Xyz & { yaw?: number; s?: number })[];
}
/** One tagged bulb's range in a glow mesh: g is its third (1 to 3) or 't' (a tree bead or the star). */
export interface BulbRange { g: number | 't'; start: number; count: number; lit: number[]; y: number }
/** What dress() returns: the meshes, the finds, the lit thirds and the running ripple. */
export interface Decor {
  meshes: THREE.Mesh[];
  items: { kind: string; x: number; y: number; z: number }[];
  bling: object[];
  set: { christmas: boolean; hanukkah: boolean; night: number; mixed?: boolean; toys?: boolean };
  lit: number | null;
  ripple: { shown: number } | null;
}
/** The built place's data, as far as the decor reads it. */
export interface Area {
  holidaySpots?: Own | null;
  house?: { sectionMeshes?: Map<string, THREE.Object3D> } | null;
  rides?: { coaster?: { track?: { points?: Xyz[] } }; wheel?: { turn?: THREE.Object3D }; merryGoRound?: { turn?: THREE.Object3D } } | null;
}
