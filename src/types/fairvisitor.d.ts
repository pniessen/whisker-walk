// Shapes the Fairground visitors' way code (src/fairvisitorway.js) works on.
import type { XZ } from './render.js';

/** A point on a visitor's way, with the heading along it. */
export interface WayPoint extends XZ { hx: number; hz: number }
/** A watch spot beside the loop: where it is, and where its way leaves the loop. */
export interface VisitorSpot extends XZ { taken: boolean; exit: XZ & { s: number } }
/** The visitors' loop (fairvisitorbase.js closedLine). */
export interface VisitorLoop { length: number; at: (s: number, out: WayPoint, round?: boolean) => WayPoint }
/** One visitor, as far as the way code reads and writes it. */
export interface VisitorState extends XZ {
  mode: string; s: number; u: number; side: number; pace: number; next: number; until: number; yaw: number;
  spot: VisitorSpot | null; moving: boolean; waiting: boolean; away: boolean; roundWay: number;
}
/** The way code's environment. */
export interface VisitorWayEnv {
  loop: VisitorLoop; list: VisitorState[]; spots: VisitorSpot[]; free: (x: number, z: number) => boolean;
  rng: () => number; P: WayPoint; Q: WayPoint;
}
