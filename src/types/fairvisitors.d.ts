// Shapes src/fairvisitors.js reads: the Fairground's record (world/fair.js), as far as the visitors use it, and the cat.

/** A place on the ground. */
export interface XZ { x: number; z: number }

/** The anchors the visitors walk by: their loop, the watch spots, and the sights worth watching. */
export interface FairVisitorAnchors {
  visitorLoop: XZ[];
  visitorWatch?: XZ[];
  merryGoRound?: XZ; wheel?: XZ; teacups?: XZ; helterSkelter?: XZ; coasterPlatform?: XZ; duckPool?: XZ; bandstand?: XZ;
}

/** The area record, as far as the visitors read it. */
export interface FairVisitorArea {
  anchors: FairVisitorAnchors;
  colliders?: { x: number; z: number; r: number }[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Its waters: only circles are read (x, z, r). */
  waters?: { kind: string; x: number; z: number; r: number }[];
}

/** The cat, as the visitors see her: where she is, and how fast she goes. */
export interface FairVisitorCat { x: number; z: number; y?: number; speed?: number }

/** What the visitors tell the show. */
export interface FairVisitorEvent { type: 'visitor-hello'; n: number }
