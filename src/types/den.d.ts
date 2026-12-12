// Shapes inside the Den builders (world/den.js, world/dendetail.js). Types only: nothing here runs.
/** The flat-shaded mesh sink the den floor and wall paint is drawn into (sink() in world/dencosy.js). */
export interface DenSink {
  quad(a: number[], b: number[], c: number[], d: number[], n: number[], hex: number, shade?: number): void;
  tri(a: number[], b: number[], c: number[], n: number[], hex: number, shade?: number): void;
}
/** A wall plane: maps (u along the wall, h up, depth off the plane) to world; n faces the room. */
export interface WallPlane { at: (u: number, h: number, d: number) => number[]; n: number[] }
/** What a den furniture builder returns for one spot. */
export interface DenBuilt {
  mesh: import('three').Object3D;
  collider?: { x: number; z: number; r: number };
  perch?: { x: number; z: number; y: number; kind: string; [key: string]: unknown };
  perches?: { x: number; z: number; y: number; kind: string; [key: string]: unknown }[];
  box?: { x: number; z: number };
}
