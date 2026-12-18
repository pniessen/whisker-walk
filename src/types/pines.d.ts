// Shapes of the Pines' things (src/world/pines.js).
import type { XZ } from './render.js';

/** One pine of the stand: where, and how big. */
export interface PineTree extends XZ { scale: number }
/** One needle or cone on the floor: where, how big, which way it lies. */
export interface FloorBit extends XZ { s: number; a: number }
/** One blueberry bush: where and which way it faces. */
export interface Berry extends XZ { a: number }
