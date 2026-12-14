// The shapes Dot the rover's pure driving sim (src/world/moonrover.js) reads: a collider circle, the walk's bounds, and the env one step is taken in.

/** A collider circle the rover's circle meets. */
export interface RoverCollider { x: number; z: number; r: number }

/** The walk's bounds the rover keeps inside. */
export interface RoverBounds { minX: number; maxX: number; minZ: number; maxZ: number }

/** The walk's ground, for the slope (none, or `flat`, is level): `gradient` writes the rise per metre in x and z into `out`. */
export interface RoverGround { flat?: boolean; gradient?: (x: number, z: number, out: { x: number, z: number }) => unknown }

/** What one step is taken in: the colliders, the bounds (the Moon's when left out) and the ground. */
export interface RoverEnv { colliders?: readonly RoverCollider[]; bounds?: RoverBounds; ground?: RoverGround | null }

/** A stick in the world: its length is how hard it is pushed, its direction the heading wanted. */
export interface RoverStick { x: number; z: number }
