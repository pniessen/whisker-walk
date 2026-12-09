// Shapes handed between the Rooftops beauty (roofsbeauty.js), the Pines beauty (pinesbeauty.js) and the Reef eel ride (reefrideeel.js) and their callers.
import type * as THREE from 'three';

/** A point or a colour as three numbers. */
export type Vec3 = readonly number[];
/** A triangle soup: `v` adds one vertex (x, y, z, normal, colour). */
export interface TriSoup { v(x: number, y: number, z: number, n: Vec3, color: Vec3): void }
/** A tree spot of the Pines. */
export interface PinesTree { x: number; z: number; scale: number }
/** A fit rule: can something go at (x, z)? */
export type FitRule = (x: number, z: number) => boolean;
/** What pinesBeauty takes. */
export interface PinesBeautyArgs { trees: readonly PinesTree[]; ok: FitRule; okTall: FitRule; okEdge: FitRule; paths: readonly (readonly number[])[] }
/** A fairy ring: its centre and the toadstool spots. */
export interface FairyRing { x: number; z: number; pts: [number, number][] }
/** A flat roof block. */
export interface FlatRoof { id: string; x0: number; x1: number; z0: number; z1: number; y: number }
/** What roofsBeauty takes. */
export interface RoofsBeautyArgs {
  roofs: readonly unknown[];
  put: (geo: THREE.BufferGeometry, color: number) => unknown;
  clear: (roof: FlatRoof, x: number, z: number, r: number, avoid: unknown) => boolean;
  avoid: unknown;
}
/** A point on the eel's spine. */
export interface EelPoint { x: number; y: number; z: number; r: number }
/** The eel's den spot. */
export interface EelSpot { id: number; x: number; z: number; yaw: number }
/** The eel's pose. */
export interface EelPoseIn { blink: number; nod?: number; sway?: number }
/** A coat: top and bottom colour, and an optional per-vertex mottle. */
export interface EelCoat { top: Vec3; bot: Vec3; mot?: (k: number, i: number, w: number) => Vec3 }
/** One ring of a tube writes its centre here. */
export interface TubeOut { x: number; y: number; z: number }
/** The soup's own pieces the reef life hands in. */
export interface EelDeps {
  tube: (soup: object, spine: (s: number, o: TubeOut) => void, rad: (s: number) => number[], rings: number, sides: number, m: ArrayLike<number>, col: EelCoat) => void;
  ellipsoid: (soup: object, m: ArrayLike<number>, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, col: EelCoat, rings?: number, sides?: number) => void;
  bodyMatrix: (x: number, y: number, z: number, yaw: number, pitch: number, roll: number, size: number) => ArrayLike<number>;
  eelSpine: (e: EelSpot, pose: EelPoseIn, s: number, out?: Partial<EelPoint>) => unknown;
}
