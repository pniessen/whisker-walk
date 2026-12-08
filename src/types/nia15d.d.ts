// Shapes for the noImplicitAny pass over weather.js, clancats-moves.js and friends.
import type * as THREE from 'three';

export interface Spot { x: number; z: number }
export interface Box { minX: number; maxX: number; minZ: number; maxZ: number }

/** weather.js: a rain puddle, and what createWeather reads from its options. */
export interface PuddleSpot { x: number; z: number; r?: number; y?: number }
export interface QualityTier { name?: string }
export type WetMesh = THREE.Mesh & { material: THREE.MeshStandardMaterial };
export interface WeatherOpts {
  tier?: QualityTier | null; fill?: THREE.HemisphereLight | null; wet?: WetMesh[]; puddles?: PuddleSpot[];
  areaId?: string; state?: { clanPick?: { mine?: string | null }; placeStories?: Record<string, object> }; roomSeed?: number;
}
export type WeatherScene = Omit<THREE.Scene, 'fog' | 'background'> & { fog: THREE.Fog; background: THREE.Color & { isTexture?: boolean } };

/** clancats-moves.js: the ground with height, a walk-along, and the fields of a clan cat the movers use. */
export interface ClanGround { y(x: number, z: number): number }
export type StepCheck = (px: number, pz: number, x: number, z: number) => boolean;
export interface ClanBuddy {
  seconds: number; target: THREE.Object3D; armed: { camp?: boolean; edge?: boolean };
  attached?: boolean; mark: number; blockedAt?: number | null; remote?: unknown;
}
export interface ClanMover {
  group: THREE.Group; rank: string; state: string; timer: number; pose: string; wanderRng: () => number;
  home: Spot; target?: unknown; trail?: Spot[] | null; skirt?: unknown;
  lost?: boolean; lostLeg?: boolean; homeTries?: number; resume?: string | null; hold?: number;
  kitSeat: number; at: number; hopT: number; hopFrom: unknown; hopTo: unknown; buddy?: ClanBuddy | null;
}

/** fairsimrides.js: what the sim reads of the Fairground's built area, and the numbers it writes. */
export interface XYZ { x: number; y: number; z: number }
export interface Track { points: readonly XYZ[]; length: number; step: number }
export interface TrackPose extends XYZ { tx: number; ty: number; tz: number }
export interface RideAngles { boat: number; mgr: number; mgrDrum: number; mgrBob: Float64Array; wheel: number; cups: number; cupSpin: number }
export interface FairArea {
  rides: {
    merryGoRound: { group: THREE.Object3D; horses: THREE.Object3D[]; bob: number };
    wheel: { group: THREE.Object3D; gondolas: THREE.Object3D[]; hubY: number; radius: number };
    teacups: { group: THREE.Object3D; cups: THREE.Object3D[] };
    boat: { group: THREE.Object3D; seats: { y: number; z: number }[]; pivotY: number };
    helterSkelter: { slide: XYZ[]; top: XYZ };
    coaster: { track: Track; stationS: number; cars: THREE.Object3D[]; carGap: number };
  };
  colliders: { x: number; z: number; r: number }[];
  anchors: { wheelTopPlatform: XYZ; wheelStep: XYZ; helterSkelter: Spot; coasterPlatform: XYZ; coasterStation?: XYZ | null };
}

/** hints.js: the facts the walk gathers (game/tips.js builds them) and a row of the hint table. */
export interface HintFacts {
  walkNo: number; place?: string; t: number; bats?: number; looked?: boolean; stalking?: boolean; canJump?: boolean; perched?: unknown;
  findNear?: unknown; critterNear?: unknown; camera?: unknown; yarnNear?: unknown; yarnHeld?: unknown; toy?: unknown; strayFar?: unknown;
  nearBox?: unknown; inBox?: unknown; helpInView?: unknown; inWater?: unknown; carrying?: unknown; room?: unknown; challenge?: unknown;
}
export interface Hint { id: string; max: number; ring: string | null; soon?: boolean; when?: (f: HintFacts) => unknown; until?: (f: HintFacts) => unknown }

/** farmjobs.js: the anchors, the cat and the events of the Farm's jobs. */
export interface FarmJobAnchors {
  grainStoreHole: Spot; grainStoreHoleFront: Spot; grainStoreDoor: Spot; milkingShedDoor: Spot; farmhouseDoor: Spot; coopDoor: Spot;
  pastureGate: Spot; trough: Spot; scarecrow: Spot; tractorNest: Spot; rafters: Spot;
}
export interface FarmJobCat extends Spot { y?: number; hat?: unknown; perched?: unknown; inWater?: unknown; riding?: unknown }
export interface FarmJobEvent { type: string; job?: string; id?: string; n?: number; leg?: number; x?: number; z?: number }
export type FarmJobId = keyof typeof import('../farmjobids.js').JOB_STATES;
