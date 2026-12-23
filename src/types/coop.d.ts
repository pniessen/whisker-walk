// The walk session as the couch chunk (src/coop/index.js) reads and writes it: only the fields it touches.
// The full list of a session's fields is src/game/session.js; fields filled in after the walk starts are optional here.
import type * as THREE from 'three';
import type { groundOf } from '../ground.js';
import type { createRemoteCats } from '../remotecats.js';
type Bumps = { x: number; z: number; r: number }[];
export interface CoopSession {
  scene: THREE.Scene;
  cat: THREE.Object3D;
  areaId: string;
  areaData: CoopArea;
  areaLife?: PlaceLife | null;
  ground: ReturnType<typeof groundOf>;
  remotes: ReturnType<typeof createRemoteCats>;
  reducedMotion?: boolean;
  started?: boolean;
  net?: unknown;
  cameraMode?: boolean;
  prompt?: unknown;
  idleTime: number;
  traversal?: { busy?: boolean };
  fair: { riding?: { id?: string; rideId?: string } | null; hopping?: unknown; show?: { bumps?: Bumps }; friendSeat?: (seat: (() => RideSpot | null) | null) => void; sim?: ReturnType<typeof createFairSim>; env?: unknown; meow?: (pos: THREE.Vector3) => void };
  fx: { burst: (pos: THREE.Vector3, color: number, count: number) => void };
  critters?: { bumps?: Bumps; reactToMeow?: (pos: THREE.Vector3, opts: { far: boolean }) => void; catchAt?: (pos: THREE.Vector3) => Critter | null; pounceCatch?: (pos: THREE.Vector3) => Critter | null };
  collectibleMeshes: Map<string, THREE.Object3D>;
  // the rest of what the finds, the rides, the fights and the split view reach
  walk: { carried: number; carryCap: number };
  hopLift?: number; // a ride of the place (Skyreach's glide) lifts cat one this far
  farm: { secondStep?: (dt: number, cat: FarmCat) => void; secondAction?: (cat: FarmCat) => FarmAction | null; secondAct: (action: FarmAction, cat: FarmCat) => unknown; reactToMeow?: (pos: THREE.Vector3) => void };
  carry: { mouth: Mouth; items: { list: (CarryItem & { mesh?: THREE.Object3D; homeX: number; homeZ: number })[]; nearest: (pos: THREE.Vector3, reach: number) => CarryItem | null; hold: (id: string, on?: THREE.Object3D) => void; placeAt: (id: string, x: number, z: number) => void } };
  scent: { nearestMound?: (pos: THREE.Vector3, reach: number) => { revealed?: boolean } | null; sniff: (pos: THREE.Vector3, range: number) => unknown; digAt: (pos: THREE.Vector3) => { id: string } | null; trailTo: (from: THREE.Vector3, to: XZ, opts: { maxDist: number }) => unknown };
  goldMice?: { checkFind: (pos: THREE.Vector3, y: number) => { id: string } | null; remove: (id: string) => void; nearestUnfound: (pos: THREE.Vector3, range: number, found: Set<string>) => { dist: number } | null };
  strayCats?: { reactToMeow?: (pos: THREE.Vector3, opts: { far: boolean }) => number };
  clanFight?: ClanFightLike;
  perched?: XYZ | null;
  drawOff?: XYZ;
  tier?: { shadowMinPart?: number };
  stripTiles?: { setSecond?: (x: number, z: number) => void };
  ambient?: { setSecond?: (cam: THREE.Camera, pos: THREE.Vector3) => void };
  treeFade?: { setSecond?: (cam: THREE.Camera, look: XYZ) => void };
  grass?: { view?: (i: number, cam: THREE.Camera | null) => void };
  clouds?: { view?: (cam: THREE.Camera | null) => void };
  weather?: { view?: (cam: THREE.Camera | null) => void };
  minimapKit?: MinimapKit | null;
  race?: unknown;
  quest?: unknown;
  scenicsVisited?: unknown;
  campMarker?: unknown;
  postMarkers?: unknown;
  /** the open job's or story's step: the gold pin (cueladder.js) */
  cuePin?: XZ | null;
  /** the way round for the second cat (cueroute.js via placestory/cuestory.js): her own pin from where she stands, or null (then the shared pin) */
  cueRoute?: { pinFor(pos: XZ, pin: XZ): XZ | null } | null;
}

/** What cat two reads of the walk's area. */
export type CoopArea = {
  collectibles: Collectible[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: unknown[];
  waters?: unknown[];
  cameraGround?: ReturnType<typeof groundOf>;
  anchors?: { helterTop?: RideSpot; helterStairs?: RideSpot[] };
  scenics?: unknown[];
}

// ── The couch chunk's own shapes ──
import type { createMover, pickSecond } from '../coop/second.js';
import type { createFairSim } from '../fairsim.js';
import type { createMouth } from '../carry.js';
import type { createMinimap, buildMapLayer } from '../ui/minimap.js';
import type { createSplitRule } from '../coop/splitrule.js';

export type XZ = { x: number; z: number };
export type XYZ = { x: number; y: number; z: number };
export type Mover = ReturnType<typeof createMover>;
export type SecondPick = ReturnType<typeof pickSecond>;
export type SplitResult = ReturnType<ReturnType<typeof createSplitRule>['step']>;
export type SplitInfo = { gap: number; maxSep: number; sameLevel: boolean };

/** A browser Gamepad snapshot, or a copy of one with buttons masked out (booleans). */
export interface PadSnapshot {
  index: number;
  id?: string;
  connected?: boolean;
  mapping?: string;
  axes?: readonly number[];
  buttons?: readonly (boolean | number | { pressed?: boolean; value?: number })[];
}
export type PadEvent = { type: 'seat' | 'join' | 'back' | 'lost' | 'swap' | 'turn' | 'start' | 'groom' | 'leave' | 'hop'; slot: number; dir?: number };

/** The camera's lens, as the framing maths reads it. */
export type Lens = { pitch: number; lookY: number; fov: number; aspect: number };

export type ToastItem = { text: string | undefined; both?: string; slots: number[]; key?: string | null; merge: boolean };
export type WaitingToast = { key?: string | null; slot: number; at: number; text: string | undefined; both?: string; slots: number[]; found: boolean; merged?: boolean };

/** The start-up side's one slot for the chunk (src/coopseam.js). */
export interface CoopSeam {
  two: boolean;
  /** Cat two is in the walk and its pad can answer now (not merely carried, not lost). */
  mate: boolean;
  /** Cat two is in the walk and cat one has no pad (keys or touch): cat one's words follow its own input, not the pad's. */
  oneOwn?: boolean;
  /** The "controller went to sleep" card is up: no pad's B or Start walks on from under it. */
  lost: boolean;
  /** Both cats are in one picture, and couch play's camera frames it (not split). */
  shared?: boolean;
  poll: ((dt: number) => void) | null;
  pad: PadSnapshot | null | undefined;
  frame: ((dt: number) => void) | null;
  late: ((dt: number) => void) | null;
  second?: () => Mover['cam'] | null;
  secondPos?: () => THREE.Vector3 | null;
  /** Cat two's own player (its look), for the story step's gentle turn in a split screen (placestory/viewease.js). */
  secondPlayer?: () => Mover['player'] | null;
  fightHalf?: () => number;
  splitInfo?: SplitInfo;
  splitRes?: SplitResult | null;
  /** Cat two can play the place's story (src/coop/acts.js is in): it runs with two cats. */
  story?: boolean;
  /** The walk's prompt ladder and buttons (game/interactions.js), for cat two's own asking. */
  hands?: { scan: (over: Partial<import('./gameplay.js').PromptDeps>) => (s: import('./gameplay.js').PlaySession) => void; press: (s: object) => void; jump: () => void; hop: () => boolean };
  /** Metres from cat two to the goal line's target (null: the line has none), for its half of the split screen. */
  goalTwo?: number | null;
  /** Where a place's own goal mark stands (cuegoallive.js). */
  goalAt?: { x: number; z: number } | null;
  splitEnd?: (() => boolean) | null;
  chipHook?: ((slots: number[], text?: string) => void) | null;
}

/** A thing cat two can hold in its mouth (src/carry.js). */
export type CarryItem = { id: string; kind: string; label?: string; job?: boolean; toy?: boolean; treat?: boolean };
export type Mouth = Omit<ReturnType<typeof createMouth>, 'held' | 'dropped'> & { held: CarryItem | null; dropped: Map<string, object> };

/** One seat or perch of the Fairground's rides. */
export type RideSpot = import('../coop/rides.js').RideSpot;
export type RideCredit = { ride: (id: string) => void; lap: () => void };

export type Collectible = { id: string; x: number; z: number; y?: number; label?: string };
export type FarmCat = XZ & { fx: number; fz: number; perched: boolean; inWater: boolean };
export type FarmAction = { kind: string; job?: string };
/** What cat two's X would do here (src/coop/finds.js reach). */
export type Reach = { kind: 'collect' | 'dig' | 'carry' | 'drop' | 'farm'; item?: Collectible | CarryItem; action?: FarmAction; label?: string | null };
export type Critter = { type: string; def?: { labelAs?: string } };

/** A place's life, as cat two's seats read it (each place has only some of these). */
export interface PlaceLife {
  second?: (cat: XZ & { speed: number; heldId: string | null; release: (id: string) => void }, session: CoopSession) => void;
  promptAt?: (pos: XYZ) => string | null | undefined;
  interact?: () => unknown;
  spottable?: { type: string; pos: XYZ }[];
  sealRide?: { state?: { seal?: number }; credit: (ev: { kind: 'seal-in' | 'seal-out'; seal: number }) => string | null };
  rover?: { state?: { riding: boolean; seat: number }; sim?: XZ & { yaw: number }; groundSpot?: () => XZ | null };
  /** The found skateboards (src/skateflag.js, ?skate=1): null until they are down. */
  skate?: ReturnType<typeof import('../skate/boardlive.js').createBoardLive> | null;
}

export type MinimapKit = { createMinimap: typeof createMinimap; buildMapLayer: typeof buildMapLayer };

/** The walk's fight, as the couch wraps it (src/coop/fights.js). */
export interface ClanFightLike {
  update: (dt: number, session: unknown) => unknown;
  uiShowing?: string | null;
  engagedVisit?: unknown;
  wouldChallenge?: (session: unknown) => boolean;
  key: (k: string) => void;
}

/** What the finds, the fights and the chunk use of the walk's progression, log and audio. */
export type CoopProgression = {
  state: { golden?: string[]; petName?: string | null };
  recordGolden: (id: string) => boolean;
  recordSighting: (type: string) => unknown;
  /** a method, so the save's own narrower site type fits */
  scarCat?(key: string, site: string): unknown;
  catScars: (key: string) => unknown;
};
export type CoopLog = { award: (type: string, key: string, label: string) => number; awardOnce: (type: string, key: string, label: string) => number };
export type CoopAudio = { fanfare?: () => void; whiskerPing?: (k: number) => void };

/** What a seat file is handed (src/coop/seats.js). */
export interface SeatHost {
  life?: PlaceLife | null;
  session: () => CoopSession | null | undefined;
  log?: { awardOnce?: (type: string, key: string, label: string) => unknown };
  progression?: { recordSighting?: (type: string) => unknown };
  say?: (text: string) => void;
}
export type SeatPlayer = { perchY: number; halt?: () => void; clearFloat?: () => void };
export type SeatSource = { forCats: 'two'; promptAt: (pos?: XYZ | null) => string | null; interact: () => unknown };
export type Seat = {
  sources: SeatSource[];
  riding?: () => boolean;
  /** On a skateboard, or in the hop onto or off it. */
  onBoard?: boolean;
  /** A seat that takes her buttons (the skateboard's tricks), draws her its own way, or claims the action button over a find. */
  press?: (action: string) => boolean;
  stance?: string | null;
  over?: boolean;
  carry: (dt: number, body?: THREE.Object3D | null, player?: SeatPlayer | null) => boolean;
  release: (body?: THREE.Object3D | null, player?: SeatPlayer | null) => void;
};

/** What src/main.js hands the chunk (start, in src/coop/index.js). */
export interface CoopContext {
  nav?: { getGamepads?: () => Iterable<Gamepad | null> };
  doc?: Document | null;
  view?: () => { w: number; h: number };
  storage?: { getItem: (key: string) => string | null };
  profile?: () => string;
  enabled?: () => unknown;
  /** the walk's session (src/types/session.d.ts), read here as a CoopSession */
  getSession?: () => object | null | undefined;
  player: ReturnType<typeof import('../player.js').createPlayer>;
  camera: THREE.PerspectiveCamera;
  split?: () => boolean | null | undefined;
  getState?: () => Parameters<typeof pickSecond>[0] & Parameters<typeof import('../customcats.js').activeCat>[0];
  catalog: Parameters<typeof pickSecond>[1];
  progression?: CoopProgression;
  log?: CoopLog;
  audio?: CoopAudio;
  act?: (action: string) => void;
  couch?: (on: boolean, session?: unknown) => void;
  voice?: (pitch: number) => void;
  toast?: (text: string, points?: number, merge?: { merge: string; mergeText: () => string }) => void;
  resume?: () => void;
  canResume?: () => boolean;
  menuKind?: () => string;
  readyHost?: () => HTMLElement | null;
}

/** What the files of the couch chunk share (start, in src/coop/index.js, makes it); `w` is what changes (src/coop/run.js). */
export interface CoopKit {
  ctx: CoopContext;
  state: CoopState;
  w: ReturnType<typeof import('../coop/run.js').createRun>;
  hub: ReturnType<typeof import('../coop/padhub.js').createPadHub>;
  heading: ReturnType<typeof import('../coop/framing.js').createHeading>;
  splitCtl: ReturnType<typeof import('../coop/padsplit.js').createSplitControl>;
  doc: Document | null;
  cards: ReturnType<typeof import('../coop/cards.js').createCards> | null;
  hud: ReturnType<typeof import('../coop/hud.js').createCoopHud> | null;
  follows: ReturnType<typeof import('../coop/rules.js').createFollow>[];
  /** this chunk set that cat's move (so only this chunk clears it) */
  trotting: boolean[];
  toasts: ReturnType<typeof import('../coop/rules.js').createToastQueue>;
  fights: ReturnType<typeof import('../coop/fights.js').createFights>;
  groom: ReturnType<typeof import('../coop/verbs.js').createGroom>;
  tagGame: ReturnType<typeof import('../coop/verbs.js').createTag>;
  rides: ReturnType<typeof import('../coop/rides.js').createRides>;
  /** each cat was in the air last frame */
  air: boolean[];
  /** finds this walk by cat one and cat two */
  tally: number[];
  /** a line this chunk puts in a prompt slot */
  own: (string | null)[];
  /** each player's own pad picture */
  kinds: string[];
  /** where each cat stood last frame */
  prev: { a: THREE.Vector2; b: THREE.Vector2 };
  settings: { follow: boolean; outfit: number | undefined };
  nameOne: () => string;
  nameTwo: () => string;
}
export interface CoopState {
  pads: number; ready: boolean; couch: boolean; joined: boolean; following: boolean[]; seats: ({ index: number; lost: boolean } | null)[];
  owner: number; second: { key: string; name: string } | null; yaw: number; level: number; apart: number; leash: number; tight: boolean;
}
