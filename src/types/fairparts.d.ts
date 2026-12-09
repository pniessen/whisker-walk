// Shapes for world/fairparts.js: the kit of geometry lists every fairground builder pushes onto.
import type * as THREE from 'three';

/** Kit lists (solid, canvas, flags, bulbs, balloons, fence), each a list of painted geometries. */
export type Kit = Record<string, THREE.BufferGeometry[]>;
/** A stall, tent or sign spot: where on the ground, and which way it faces. */
export interface FairSpot { x: number, z: number, yaw?: number, star?: boolean }
/** A tin can spot: the shelf row it sits on, too. */
export interface TinSpot extends FairSpot { y: number }
/** A fence run from a to b, each [x, z]. */
export interface FenceRun { a: number[], b: number[] }
