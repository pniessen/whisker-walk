// The Reef ride sim's shapes (src/world/reefride.js).
export interface RideCircle { x: number; z: number; r: number }
export interface RideRect { minX: number; maxX: number; minZ: number; maxZ: number }
export interface RideGround { canStep: (ax: number, az: number, bx: number, bz: number) => boolean }
export interface RideEnv { colliders?: RideCircle[]; keepOut?: RideRect[]; bounds?: RideRect; ground?: RideGround | null; groundY?: (x: number, z: number) => number; ceil?: (x: number, z: number) => number }
export interface RideInput { x: number; z: number; lift?: number }
export interface RideSeat { x: number; y: number; z: number }
export interface RideSpec { id: string; radius: number; maxSpeed: number; accel: number; brake: number; turn: number; seatY: number; seats: number; seatsAt: readonly RideSeat[] }
export interface RideState { kind: string; x: number; z: number; yaw: number; speed: number; touch: boolean; hold: number; y: number }
