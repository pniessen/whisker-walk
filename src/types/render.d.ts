// Shapes shared by the per-frame render helpers (src/render/).
import type * as THREE from 'three';

export interface XZ { x: number; z: number }
export interface XYZ { x: number; y: number; z: number }
/** A keep-out or collider circle on the ground. */
export interface Disc { x: number; z: number; r: number }
export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }
/** What the render helpers ask of src/ground.js. */
export interface Ground { flat?: boolean; y: (x: number, z: number) => number }
/** A row of an area's `waters`. */
export interface Water extends Bounds { id?: string; kind?: string }
/** A canopy leaves fall from (ambient.js findTrees); a lamp globe has no `r`, and the moths never read it. */
export interface Tree extends XYZ { r: number }
/** One drifting point's pose, filled in place each frame. */
export interface Mote extends XYZ { rot: number; squash: number; scale: number }
/** What ambientmotion.js's createMotion is handed by ambient.js. */
export interface MotionCtx {
  kind: string;
  cap: number;
  buf: { mode: Uint8Array; age: Float32Array; life: Float32Array; bx: Float32Array; by: Float32Array; bz: Float32Array; p0: Float32Array; p1: Float32Array; p2: Float32Array; p3: Float32Array; anchor: Int16Array; alpha: Float32Array };
  st: { focus: THREE.Vector3; wx: number; wz: number; wet: number };
  rand: () => number;
  anchors: Tree[];
  shore: Bounds | null;
  canal: Bounds | null;
  bounds: Bounds;
  colliders: Disc[];
  ground: Ground;
  kept: (x: number, z: number) => boolean;
  setColour: (i: number, hex: number) => void;
}
/** The adaptive quality rung memory kept per device (render/adaptive.js). */
export interface AdaptMemory { rung: number; steppedAt: number; walks: number; waitDays: number; retrying: boolean }
/** One puff of a cloud (render/clouds.js); only a horizon bank's puffs carry st, sq and lift. */
export interface Puff { x: number; z: number; r: number; yaw: number; st?: number; sq?: number; lift?: number }
export interface Cloud { v: number; u0: number; speed: number; base: number; yaw: number; scale: number; puffs: Puff[] }
export interface Bank { bearing: number; dist: number; swing: number; phase: number }
/** What the iOS shell reports about the device, before it is sanitized (render/deviceprofile.js). */
export interface DeviceRaw { model?: unknown; memoryGB?: unknown; thermal?: unknown; lowPower?: unknown; haptics?: unknown }
/** A box shadow decal's footprint (render/contactshadows.js). */
export interface Footprint { x: number; z: number; halfX: number; halfZ: number }
/** A ground that can also say how it slopes. */
export interface SlopedGround extends Ground { gradient: (x: number, z: number, out: XZ) => unknown }
/** What a traverse() callback meets: any object, which may be a mesh. */
export interface MeshNode extends THREE.Object3D { isMesh?: boolean; isInstancedMesh?: boolean; material?: THREE.Material | THREE.Material[]; geometry?: THREE.BufferGeometry }
/** Where a player's mark goes (render/playermarks.js); only a scratch has a face and a prop kind. */
export interface MarkSpot { x: number; z: number; y?: number; face?: XZ; propKind?: string }
/** The wading state splash.js reads and advances, one per cat. */
export interface WaterState { mode: string; shook?: boolean; entered?: boolean; entryPending?: boolean; fxClock: number; ringClock: number; wadeRingClock?: number; wadeMoving?: boolean }
/** A world-space vertex with its colour (render/standins.js). */
export interface Vert extends XYZ { r: number; g: number; b: number }
/** A flat patch of ground grass keeps off (render/grass.js flatFootprints); a capsule has no x, z of its own. */
export type GrassFootprint =
  | { kind: 'disc'; x: number; z: number; r: number }
  | { kind: 'capsule'; x?: number; z?: number; x1: number; z1: number; x2: number; z2: number; r: number }
  | { kind: 'strip'; x: number; z: number; ux: number; uz: number; halfW: number; halfL: number };
/** What grass reads of a built area. */
export interface GrassArea { bounds?: Bounds; colliders?: Disc[]; boxes?: XZ[]; waters?: Water[]; groundBounce?: number }
export interface GrassHooks { tint?: ((x: number, z: number) => ArrayLike<number>) | null; bare?: ((x: number, z: number) => boolean) | null; shade?: ((material: import('three').Material) => void) | null }
/** How one area's tufts look (render/grass.js GRASS_STYLES). */
export interface GrassStyle { color: number | null; hMin: number; hMax: number; width: number; warm: number; sway: number; reach: number; ground: number; hue: number; flowers: number; density?: ((x: number, z: number) => number) | null; bare?: ((x: number, z: number) => boolean) | null }
