// The Fair visitor child (src/fairvisitorchild.js): the shapes it is handed. Types only.
/** A cat the child keeps clear of: where she stands and how fast she goes. */
export interface ChildCat { x: number; z: number; speed?: number }
/** The grown-up visitor whose child it is: the fields the child's step reads and writes. */
export interface ChildVisitor {
  x: number; z: number; yaw: number;
  childX: number | null; childZ: number | null; childYaw: number | null; childSide: number | null; childAt: string | null;
  hello: number; mode: string; spot: { look: { x: number; z: number } } | null;
}
/** A visitor that has a child (a pair): its child fields are set. */
export type PairedVisitor = ChildVisitor & { childX: number; childZ: number; childYaw: number; childSide: number; childAt: string; spot: { look: { x: number; z: number } } };
export interface ChildEnv {
  colliders: Parameters<typeof import('../farmsim.js').clearance>[0];
  freeFor: (x: number, z: number, r: number) => boolean;
  wet: (x: number, z: number, r: number) => boolean;
  swept: (x: number, z: number) => boolean;
}
