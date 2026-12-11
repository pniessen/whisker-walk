// Shapes inside world/docksdressing.js. Type-only: no runtime effect. Imported from JSDoc as import('../types/docksdressing.js').X.
import type { CLUSTERS, BOATS, SKYLINE, GULL_SPOTS, FLOAT_GULLS, GLINT_PUDDLES } from '../world/docksdressing.js';
import type * as THREE from 'three';
/** A point or direction: [x, y, z]. */
export type V3 = [number, number, number];
/** A point as the corner lists build it. */
export type Pt = number[];
/** One face of a hull or wall: its corners, then the direction it faces. */
export type Face = Pt[];
/** Positions and colours being collected for one merged mesh. */
export interface Buf { pos: number[]; col: number[] }
/** The hash stream of a cluster: k to 0..1. */
export type Hash = (k: number) => number;
export type Cluster = (typeof CLUSTERS)[number];
export type Boat = (typeof BOATS)[number];
export type SkyPiece = (typeof SKYLINE)[number];
export type GullSpot = (typeof GULL_SPOTS)[number] | (typeof FLOAT_GULLS)[number];
export type Puddle = (typeof GLINT_PUDDLES)[number];
export type Parts = THREE.BufferGeometry[];
