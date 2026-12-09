// Shapes of the Woods' scatter lists (src/world/woods.js).
/** A place on the ground. */
export interface Spot { x: number; z: number }
/** A tree's place and size. */
export interface TreeSpot extends Spot { scale: number }
/** A forest-floor bit: moss, a mushroom, a bluebell patch, a foxglove. */
export interface FloorBit extends Spot { s: number; a?: number }
/** A round thing the cat cannot walk through. */
export interface Collider extends Spot { r: number }
