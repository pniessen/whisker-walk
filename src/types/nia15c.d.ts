// Shapes for critters, traversal, net's fake hub, the house walls, the teleport gates, the clan and rival cats,
// camera zoom, fx and the pad navigator. Type-only: no runtime effect. Imported as import('./types/nia15c.js').X.
import type * as THREE from 'three';

export interface XZ { x: number; z: number }
export interface XYZ { x: number; y: number; z: number }
export interface Disc { x: number; z: number; r: number }
export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }

/** What these modules ask of src/ground.js. */
export interface Ground {
  flat?: boolean;
  y(x: number, z: number): number;
  ceil(x: number, z: number): number;
  canStep(ax: number, az: number, bx: number, bz: number): boolean;
  slide(px: number, pz: number, out: XZ): unknown;
  sameLevel(ax: number, az: number, bx: number, bz: number): boolean;
  tilt(x: number, z: number, yaw: number, out: { pitch: number; roll: number }): unknown;
  pit?(look: XYZ, y: number, x: number, z: number): boolean;
}

// ---- critters.js ----

export interface CritterDef {
  type: string;
  x: number;
  z: number;
  x2?: number;
  z2?: number;
  standOff?: { x?: number; z?: number };
  labelAs?: string;
}
export type PeopleKit = ReturnType<typeof import('../people/index.js').createPeopleKit>;
export type Person = import('./people.js').Person;
export interface Critter {
  id: string;
  type: string;
  def: CritterDef;
  group: THREE.Group;
  figure?: THREE.Object3D;
  spottable: boolean;
  fleeing: boolean;
  phase: number;
  cooldown: number;
  waved: boolean;
  meowWaveT: number;
  anchor: THREE.Vector3;
  anchorHome: THREE.Vector3;
  anchorTo: THREE.Vector3 | null;
  drawT: number;
  patrolSpan: THREE.Vector3;
  hidden?: boolean;
  moment?: { target: THREE.Vector3; t: number };
  trail?: boolean;
  caughtUntil?: number;
  stalkClose?: boolean;
  tagged?: boolean;
  startleT?: number;
  hideAt?: THREE.Vector3 | null;
  people?: Person[];
  gazes?: unknown[];
  dismayT?: number;
  scratch?: { t: number; away: number; sc: unknown; waited: number } | null;
  scratchState?: unknown;
  poseMode?: string;
  childMode?: string;
  marker?: THREE.Object3D;
}
export interface CritterArea { colliders?: Disc[]; waters?: Parameters<typeof import('../world/water.js').waterClearance>[0] }
export interface CritterOpts {
  fleeScale?: number;
  rng?: () => number;
  motionRng?: () => number;
  ground?: Ground;
  hides?: XZ[];
  onHide?: (c: Critter) => void;
  reducedMotion?: boolean;
  people?: typeof import('../people/index.js').createPeopleKit;
  camera?: THREE.Camera;
  lodNear?: () => number;
  area?: CritterArea | null;
  spawnFireflies?: boolean;
  trailButterflies?: boolean;
}

// ---- traversal.js ----

export interface RailSeg { x0: number; z0: number; y0: number; dx: number; dz: number; dy: number; len: number; u0: number; tx: number; tz: number; grade: number }
export interface RailEnd { x: number; z: number; y: number; inX: number; inZ: number }
export interface CrossingSpec { id: string; kind: string; width?: number; reach?: number; follow?: boolean; requires?: string | null; points: readonly XYZ[] }
export interface Crossing { readonly id: string; readonly kind: string; readonly width: number; readonly reach: number; readonly requires: string | null; readonly follow: boolean; readonly length: number; readonly segs: readonly RailSeg[]; readonly ends: readonly RailEnd[] }
export type HopKind = 'leap' | 'climb' | 'drop';
export interface HopSpec { id: string; from: XZ; to: XZ; requires?: string | null; mark?: unknown }
export interface Hop { id: string; kind: HopKind; x0: number; z0: number; y0: number; x1: number; z1: number; y1: number; dist: number; dy: number; requires: string | null; mark: unknown; apex: number }
export interface TraversalSpec { crossings?: readonly CrossingSpec[]; gaps?: readonly HopSpec[]; climbs?: readonly HopSpec[]; drops?: readonly HopSpec[] }
export interface Traversal { readonly crossings: readonly Crossing[]; readonly hops: readonly Hop[] }
export interface TraversalCtx { ground: Ground; bounds?: Bounds | null; colliders: readonly Disc[]; wet?: ((x: number, z: number) => boolean) | null }
export interface RailPoint extends XYZ { tx: number; tz: number; grade: number }
/** A crossing or hop as a caller may hold it (src/traversallive.js keeps only what it reads). */
export type CrossingLike = Pick<Crossing, 'id' | 'kind' | 'length'> & Partial<Pick<Crossing, 'width' | 'reach' | 'requires' | 'follow' | 'segs'>> & { ends: readonly RailEnd[] };
export type HopLike = Pick<Hop, 'id' | 'dist' | 'x0' | 'z0' | 'x1' | 'z1'> & Partial<Pick<Hop, 'y0' | 'y1' | 'dy' | 'requires' | 'mark' | 'apex'>> & { kind: string };
export interface Mount { crossing: CrossingLike | null; end: number; u: number }
export interface Spot { hop: HopLike | null; look: boolean }
export interface HopPlan { hop: HopLike | null; sx: number; sz: number; crouch: number; land: number; hang: number; air: number; total: number }
export interface HopPose extends XYZ { phase: string | null; s: number; onGround: boolean; tau: number }

// ---- net.js ----

export interface HubEntry { profile: import('./net.js').PresenceProfile; handlers: import('./net.js').TransportHandlers }
export type HubRoom = Map<string, HubEntry>;

// ---- housewalls.js ----

export interface WallSection { id: string; owner?: string; x0: number; z0: number; x1: number; z1: number; base: number; height: number; stub: number }
export interface WallView { cam: XYZ; look: XYZ; paws: XYZ; cat: XYZ; cutaway?: boolean; lidOn?: boolean }
export interface SinkFractions { fraction(id: string): number }
export interface LidPiece { x0: number; z0: number; x1: number; z1: number; y0: number; y1: number; half: number; thick: number }
export interface Lid { owner?: string; pieces: readonly LidPiece[] }

// ---- teleport.js ----

export type Facing = 'north' | 'south' | 'east' | 'west';
export type TeleEnd = ReturnType<typeof import('../gateways.js').gatewayEnd> & { kind: string; suit: 'space' | 'dive' | null; wake: boolean; edition: string; needWalks: number; own: boolean };
export interface TeleCatalog { areas?: object }
export interface TeleState { edition?: string; walks?: Record<string, number> }

// ---- clancats.js ----

export type CastMember = import('./clancast.js').CastMember;
export interface SeatSpot { x: number; y?: number; z: number; face?: number }
export interface CampLayout { cx?: number; cz?: number; seats: { leader: SeatSpot & { y: number }; deputy: SeatSpot; elders: SeatSpot[]; kits: SeatSpot[] } }
export interface ClanBuddy { target: THREE.Object3D; seconds: number; remote: boolean; mark: number; attached: boolean; armed: { camp: boolean; edge: boolean } }
export interface ClanCat {
  id: string;
  name: string;
  rank: string;
  clan: string;
  slot: number;
  group: THREE.Group;
  tag: THREE.Sprite | null;
  home: THREE.Vector3;
  state: string;
  greeted: boolean;
  booped: boolean;
  patrolled: boolean;
  buddy: ClanBuddy | null;
  camp: boolean;
  face: number;
  wanderRng: () => number;
  timer: number;
  pose: string;
  target: unknown;
  hold: number;
  resume: string | null;
  kitSeat: number;
  hopFrom: unknown;
  hopTo: unknown;
  hopT: number;
  at: number;
  trail: XZ[] | null;
  skirt: unknown;
  lost: boolean;
  lostLeg: boolean;
  homeTries: number;
  lead?: ClanLead | null;
  staged?: boolean;
  tagEntry?: { d: number; range: number; keep: boolean };
}
export type ClanLead = (cat: ClanCat, dt: number, catPos: THREE.Vector3, holdStep: (c: ClanCat, p: XZ, px: number, pz: number) => XZ) => { pose?: string; speed?: number; lift?: number; staged?: boolean } | null | undefined;

// ---- rivalcats.js ----

export interface PatrolSession { cameraMode?: unknown; chasing?: boolean; fight?: unknown; lesson?: { open?: boolean } | null; traversal?: { busy?: boolean } | null }
export interface PatrolStage { pose: string; x: number; z: number; y: number; pitch: number; roll: number; face?: XZ | null }

// ---- fx.js ----

export interface PopupOpts { merge?: string | null; value?: number; mergeText?: (total: number) => string }
export interface ParticleOpts { ttl?: number; gravity?: number; speed?: number; size?: number }

// ---- gamepadnav.js ----

/** Any control the pad can land on (the fields are read only where the element has them). */
export type PadEl = HTMLElement & { disabled?: boolean; type?: string };
export interface PadLayer { querySelectorAll(selectors: string): Iterable<Element>; id?: string }
export interface PadMap { zoom(dir: number): void; pan(dx: number, dy: number): void; view?: { x: number; y: number; w: number; h: number } | null; scale?(): number }
/** 'up' | 'down' | 'left' | 'right' (src/gamepad.js passes it as a string). */
export type PadDir = string;
