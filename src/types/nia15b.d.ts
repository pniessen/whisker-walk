// Shapes shared by the fight camera, the ground and their neighbours.
import type * as THREE from 'three';

export interface Vec3 { x: number; y: number; z: number }
export interface XZ { x: number; z: number }

/** The ground a map walks on (src/ground.js): FLAT_GROUND or createGround's. */
export interface Ground {
  readonly flat: boolean;
  y(x: number, z: number): number;
  ceil(x: number, z: number): number;
  canStep(ax: number, az: number, bx: number, bz: number): boolean;
  slide(px: number, pz: number, pos: XZ): boolean;
  sameLevel(ax: number, az: number, bx: number, bz: number): boolean;
  gradient(x: number, z: number, out: XZ): XZ;
  tilt(x: number, z: number, yaw: number, out: Tilt): Tilt;
  stacked?: boolean;
  focus?(y: number, x: number, z: number): void;
  focusY?(): number;
}
export interface Tilt { pitch: number; roll: number }

/** A tree's solids as its Group tags them (builder.js TREE_OCCLUDER), in its own frame. */
export type TreeSolid = { t: 'cyl'; r: number; y0: number; y1: number } | { t: 'ell'; y: number; r: number; ry: number };
export interface PineStand { shapes: TreeSolid[]; trees: { x: number; y?: number; z: number; scale: number }[] }
/** A placed, padded solid in world space. */
export interface CylSolid { x: number; z: number; r: number; y0: number; y1: number }
export interface EllSolid { x: number; y: number; z: number; r: number; ry: number }
export type PlacedSolid = (CylSolid & { t: 'cyl'; p: number }) | (EllSolid & { t: 'ell'; p: number });
/** One tree findOccluders found; obj is null for a stand's tree. */
export interface Occluder { obj: THREE.Object3D | null; stand?: THREE.Object3D; index?: number; x: number; z: number; R: number; top: number; shapes: PlacedSolid[] }

/** The pair the fight camera frames (clanfight's cameraSubject). */
export interface FightSubject { mid: XZ; axis: XZ; me: FightSpot[]; it: FightSpot[]; path?: FightSpot[] }
export interface FightSpot { x: number; z: number; y?: number }
export interface CamView { pos: Vec3; look: Vec3 }
/** A chosen fight view as chooseFightView finishes it. */
export interface FightView extends CamView { yaw: number; ring: number; clear: boolean; blockers: Occluder[]; brushed: number; clutter?: Occluder[]; unhidden?: number }

/** An area record as the straycast reads it (groundOf's last overload is where its `Area` type comes from). */
export interface AreaRecord { ground?: Ground | null; strays?: boolean; bounds: Bounds; core?: Bounds; keepOut?: object }
export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }

export interface Disc extends XZ { r: number }
/** A round farm pond (the only waters inWater counts) and its decks. */
export interface FarmWater extends Disc { kind: string; decks?: readonly Bounds[] }
export interface Posed extends XZ { yaw: number }

/** A name tag's screen rect in CSS px (y down). */
export interface TagRect { l: number; t: number; r: number; b: number }
export interface TagEntry { rect: TagRect; depth: number; sub?: boolean; top?: boolean }
export interface TagDecision { hide: boolean; dropSub: boolean; lift: number; frame?: number; tag?: THREE.Object3D | null }
export interface BudgetEntry { d: number; range: number; keep?: boolean }
/** fitOnRender's pooled entry for one tag in one frame. */
export interface GlueEntry extends TagEntry { rect: TagRect & { depth: number; k: number }; sub: boolean; top: boolean; tag: THREE.Object3D | null }
/** nametag's per-renderer declutter state. */
export interface TagGlue {
  frame: number | undefined;
  cur: GlueEntry[]; last: GlueEntry[]; curPool: GlueEntry[]; lastPool: GlueEntry[];
  curDec: Map<GlueEntry, TagDecision>; lastDec: Map<GlueEntry, TagDecision>;
  byTag: WeakMap<THREE.Object3D, TagDecision>; hud: TagRect[]; hudPool: TagRect[]; hudAt: number;
}
/** A tag sprite as callers hold it (some as a plain Object3D child). */
export type TagSprite = THREE.Object3D & { material?: THREE.SpriteMaterial };

/** fairpals: one pigeon or sparrow. */
export interface Bird { i: number; hx: number; hz: number; x: number; z: number; y: number; st: number; t: number; dx: number; dz: number; fx: number; fz: number; ax: number; az: number; sparrow: boolean; away: number; peck?: number }

/** dencats: a placed adult, a little one, and what disposeTree walks. */
export interface DenCatDef { name: string; breed: string; wear?: { slot?: unknown; id?: unknown } | null; home: XZ; moment: { act: string; spot: string }; look?: unknown }
export interface DenEntry { name: string; group: THREE.Group; yaw: number; footprint: number; tag: THREE.Sprite | null; moment: DenCatDef['moment']; phase: number; purr: number }
export interface DenLittle { name: string; queen: string; breed: string; group: THREE.Group; body: THREE.Group; tag: THREE.Sprite | null; phase: number }
export type Disposable = { dispose?(): void } | null | undefined;
export type DrawnNode = THREE.Object3D & { geometry?: THREE.BufferGeometry; material?: THREE.MeshBasicMaterial | THREE.MeshBasicMaterial[] };

/** leadwait: what the leader has been told to do. */
export interface GoOrder { kind: 'go'; path: XZ[]; i: number; speed: number; standoff: number }
export interface LeadOrder { kind: 'lead'; path: XZ[]; i: number; speed: number; ahead: number; near: number; standoff: number; line: XZ[]; cum: number[]; at: number; childAt: number }
export type LeadOrderAny = { kind: 'sit' } | GoOrder | LeadOrder | { kind: 'approach'; standoff: number; speed: number; budget: number };

/** fairshow: her cat as its readCat copies it. */
export interface ShowPlayer { inWater?: unknown; speed?: number }
export interface ShowSession { perched?: { y?: number } | null; pounceTime?: number; carry?: { mouth?: { held?: unknown } | null } | null }

/** roofslife: the fields of the built Rooftops record its life reads (world/roofs.js). */
export interface RoofsArea {
  skySunset: { top: number; horizon: number }; skyDusk: { top: number; horizon: number };
  roofPuddles?: THREE.Mesh<THREE.BufferGeometry, THREE.Material> | null; stringLights?: Parameters<typeof import('../world/roofslights.js').setLights>[0] | null;
  bus?: THREE.Object3D | null; skyGlow?: THREE.Mesh | null; markGlow?: THREE.Mesh<THREE.BufferGeometry, THREE.Material> | null;
  eveningLights?: { windows?: THREE.MeshStandardMaterial | null; bulbs?: THREE.MeshStandardMaterial | null } | null;
  birdPerches?: unknown; washSway?: { uWashT: { value: number }; uWashAmp: { value: number } } | null;
  smokePots?: Parameters<typeof import('../world/roofsair.js').createRoofsSmoke>[1];
  jobFlags?: { guideAway: boolean; lookUp?: XZ | null };
  sleepers?: THREE.Object3D[];
  anchors?: { discoveries?: Record<string, Vec3> };
  clockTower?: { focus: Vec3; redraw(minutes: Parameters<Parameters<typeof import('../world/clockhands.js').createClockTicker>[0]['apply']>[0]): void } | null;
}
/** roofslife: walk.js's life context, or a picture page's. */
export interface RoofsCtx {
  scene: THREE.Scene; sun: THREE.Light; fill: THREE.Light; critters?: unknown; visits?: number; reducedMotion?: boolean; guideStore?: unknown;
  log?: { count(key: string): number; mark(key: string): void } | null;
  progression?: { state?: Parameters<typeof import('../catstats/held.js').walkedId>[0] } | null;
  doc?: Document | null; audio?: Parameters<typeof import('../world/roofssound.js').createRoofsSound>[0] | null;
  viewYaw?: { get: () => number; set: (v: number) => void } | null; now?: () => Date; tier?: { name?: string; shadows?: boolean } | null;
}

/** fairlive: the Groups world/fair.js built to move. */
export interface FairRides {
  merryGoRound: { turn: THREE.Object3D; horses: THREE.Object3D[]; musicBoxDrum: THREE.Object3D };
  wheel: { turn: THREE.Object3D; gondolas: THREE.Object3D[] };
  teacups: { turn: THREE.Object3D; cups: THREE.Object3D[] };
  boat: { swing: THREE.Object3D };
  coaster: { cars: THREE.Object3D[] };
  helterSkelter: { slideMeshes?: THREE.Object3D[] | null };
}
