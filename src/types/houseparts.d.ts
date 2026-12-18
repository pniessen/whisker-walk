// Shapes the Old House parts (src/world/houseparts.js) pass between their builders.
import type { houseSections, activePlan } from '../world/houseplan.js';

/** One wall section (houseSections). */
export type Section = ReturnType<typeof houseSections>[number];
/** The plan's rooms and stairs. */
export type Room = ReturnType<typeof activePlan>['rooms'][number];
export type Stair = ReturnType<typeof activePlan>['stairs'][number];
/** A hole in a wall: [u0, u1] along the run, [y0, y1] up. */
export interface Hole { u0: number; u1: number; y0: number; y1: number; kind: string; glass?: boolean }
/** A piece of furniture as the builders read it. */
export interface Fixture {
  id?: string; kind: string; x: number; z: number; w: number; d: number; h: number;
  r?: number; rotY: number; look?: string; level?: string; nocast?: boolean; ledge?: boolean; room?: string;
}
/** A wall frame (wallFrame): the run axis, the axis across, and the point mapper. */
export interface WallFrame {
  run: string; across: string; fixed: number; lo: number; hi: number;
  pt: (u: number, y: number, v: number) => number[];
  normal: (sign: number) => number[];
}
