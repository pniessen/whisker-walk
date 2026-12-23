// Place jobs (src/jobs/): the recipe's shapes, what a step effect and a finish scene are handed, and the actors. Types only.
// Recipes are plain data checked by recipe.js at run time; these shapes list what the live code reads of them.
import type * as THREE from 'three';
import type { createCueSounds } from '../jobs/cuesound.js';
import type { createSparkle } from '../jobs/sparkle.js';
import type { createWatcher } from '../jobs/watcher.js';
import type { createWatcherLive } from '../jobs/watcherlive.js';

/** A spot on the ground. */
export interface XZ { x: number; z: number }
/** A spot that may carry its own height (a ledge, a roof, a branch). */
export interface JobPoint { x: number; z: number; y?: number }
export interface XYZ { x: number; y: number; z: number }
/** A walkTo target: the places' own walkers read more of the point than where it is. */
export interface WalkTarget extends JobPoint {
  /** a named way from the actor's own `routes` */
  route?: string;
  via?: readonly XZ[];
  /** how long to stop here, and what to look at on the way (one place's routes) */
  pause?: number;
  look?: JobPoint;
  lead?: boolean;
  point?: JobPoint;
  lift?: number;
  vanish?: boolean;
  then?: JobPoint;
  append?: boolean;
}

/** Any node met while walking a prop's tree: the mesh members are there on meshes only. */
export type JobNode = THREE.Object3D & { isMesh?: boolean; isGroup?: boolean; geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };

/** The acts of a cue's actor (recipe.js ACTS). */
export interface JobCueActor { who: string; act: string; to?: JobPoint }
/** A step's hand-off or beacon: what is seen and heard, and the options its effects read. */
export interface JobCue {
  glint?: boolean;
  plume?: { from?: JobPoint | null; [option: string]: unknown };
  sight: string;
  at: JobPoint;
  sound?: string;
  soundAt?: JobPoint;
  actor?: JobCueActor;
  fx?: string[];
  /** shared effects' options (fx.js, showcues.js) */
  shaft?: ShaftAt | ShaftAt[];
  shaftScale?: number;
  shaftBoost?: number;
  stairs?: XYZ[];
  pools?: (XZ & { r?: number })[];
  ringAt?: JobPoint;
  spot?: (JobPoint & { h?: number })[];
  spotHeight?: number;
  beckon?: string;
  path?: JobPoint[];
  perches?: JobPoint[];
  thought?: { who: string; picture: string };
}
/** One target of a 'shaft', with its own look when it is one of a list. */
export interface ShaftAt extends JobPoint { scale?: number; height?: number; boost?: number; grad?: number; goneNear?: number; distBoost?: number }

/** An actor in a recipe (cast, step actors, a mover's actor): `type` picks the factory, the rest are its options. */
export interface JobActorSpec { type?: string; who?: string; critter?: string; [option: string]: unknown }

/** What every actor factory is handed besides its own options. */
export interface JobActorCtx {
  scene?: THREE.Scene;
  /** the people factory, or a function that makes one (createPersonActor swaps it for the factory) */
  people?: unknown;
  reducedMotion?: boolean;
  groundY?: (x: number, z: number) => number;
}

/** The options an actor factory takes from a recipe, whichever type it is. */
export interface JobActorOpts { at?: JobPoint; yaw?: number; scale?: number }

/** The options the places' own actor factories read from a recipe (each reads its few). */
export interface PlaceActorOpts extends JobActorOpts {
  /** Which options a type needs is up to its own factory; the recipes pass them. */
  at: JobPoint & { y?: number };
  farX?: number;
  fuss?: XZ;
  meet?: XZ;
  find?: (k: JobKit | undefined) => THREE.Object3D | null | undefined;
  adopt?: boolean;
  duck?: 'drake' | 'hen' | 'duckling';
  aura?: number;
  bag?: boolean;
  breed?: string;
  camera?: boolean;
  cheese?: boolean;
  coat?: object;
  color?: number;
  cx?: number;
  cz?: number;
  cycle?: [string, number][];
  dress?: object;
  eyes?: boolean;
  faceOnLook?: boolean;
  filled?: number;
  flag?: boolean;
  foot?: XZ;
  from?: XZ;
  gaze?: JobPoint;
  glass?: boolean;
  glasses?: boolean;
  hat?: boolean;
  height?: number;
  hidden?: boolean;
  hold?: (on: boolean) => void;
  hole?: JobPoint;
  index?: number;
  itemId?: string;
  wait?: number;
  key?: boolean;
  look?: string;
  loop?: JobPoint[];
  mode?: string;
  mum?: boolean;
  name?: string;
  of?: string;
  out?: JobPoint;
  path?: JobPoint[];
  peek?: boolean;
  phase?: number;
  pins?: number;
  place?: string;
  pose?: string;
  radius?: number;
  reachTo?: JobPoint;
  role?: string;
  route?: JobPoint[];
  routes?: Record<string, JobPoint[]>;
  paces?: Record<string, number>;
  run?: number;
  sandwich?: boolean;
  bite?: number;
  scars?: unknown;
  sit?: boolean;
  sleeping?: boolean;
  slot?: number;
  speed?: number;
  stay?: boolean;
  style?: object;
  tower?: boolean;
  turn?: number;
}

/** The calls the job makes on any actor (actors.js and the places' own). */
export interface JobActor {
  group: THREE.Object3D;
  voice?: string;
  type?: string;
  lookAt(p: JobPoint | null): void;
  faceTo(p: JobPoint | null): void;
  walkTo(p: WalkTarget, speed?: number): void;
  sit(): void;
  call(): void;
  act(name: string): void;
  update(dt: number): void;
  dispose(): void;
}

/** The extra moves some places' own actors have. Only the place that built the actor calls them. */
export interface PlaceMoves {
  // What only one place's actor has; only the place that built the actor calls it.
  mode: string; flying: boolean; shown: boolean;
  hang(p: JobPoint): void; perch(a: JobPoint | number, point?: JobPoint | null): void;
  goTo(p: JobPoint): void; flyTo(p: JobPoint, speed?: number): void; hoverAt(p: JobPoint): void; flyAway(p: JobPoint): void;
  release(): void; dropHat(p?: JobPoint): boolean | void; carry(): void; landed: boolean; setHat(on: boolean): void; setHeight(y: number): void; setGlow(v: number): void;
  setPins(n: number): void; showBall(on?: boolean): void; light(a?: boolean | number, on?: boolean): void; fill(): void;
  flock(cat: JobPoint): void; toss(to: JobPoint, done?: () => void): void; dropFlag(): void; dropCheese(): void;
  bolt(p: JobPoint): void; leave(): void; sniff(p: JobPoint): void; home(): void; show(): void; showFish(on: boolean): void;
  setFilled(n: number): void; place(a?: JobPoint | number, y?: number, z?: number): void; sink(): void; scatter(): void;
  hasHat: boolean; moving: boolean; poseT0: number; orbiting: boolean; dropGlasses(): void;
  placeAt(p: JobPoint): void;
  orbit(cx: number, cy: number, cz: number, r: number, rate?: number): void;
  unorbit(): void; rest(on: boolean): void; soften(): void; shine(): void;
}
/** An actor out of a cast or a step, as the place that named it reads it. */
export type PlacedActor = JobActor & PlaceMoves;

/** The job-wide cast (kindslive.js makeCast). */
export interface JobCast { actors: Map<string, PlacedActor>; all: PlacedActor[]; dispose(): void }

/** An actor factory as registerActor keeps it. Written as a method so that a place may ask for the options it reads. */
export type ActorFactory = { make(actorCtx: JobActorCtx, opts: PlaceActorOpts, k?: JobKit): unknown }['make'];

/** Something in the world the cat can pick up (the walk's carry items). */
export interface JobItem { id: string; kind?: string; mesh?: THREE.Object3D; onGround?: boolean; holder?: unknown; lift?: number }
/** A world's own creature a job drives (areaData.jobFlags.<name>): each actor reads only the fields its world draws. */
export interface WorldFlag {
  have: boolean; flap: number; base?: { pip?: unknown } | null; job?: { dispose?: () => void } | null;
  on: boolean; x: number; y: number; z: number; yaw: number; yawNow: number; look: number; up: number; scale: number;
  n: number; pts: JobPoint[]; size: number; glow: number; to: XZ | null;
  fx: number; fz: number; walking: boolean; hat: boolean; arm: number; ax: number; az: number; wave: boolean; flying: boolean;
  [slot: number]: WorldFlag | undefined;
}

/** The parts of the walk session the jobs read and write. */
export interface JobSession {
  cat: THREE.Object3D;
  playerId?: string;
  net?: { sendEvent(ev: object): void } | null;
  scent?: { trailTo(from: XZ, to: XZ, opts: { color: number; rand: () => number }): unknown };
  notice?: { at: JobPoint; until: number; kind: string } | null;
  autoTrot?: unknown;
  /** where a job item she put down lies (kindslive.js; listed in game/session.js) */
  jobLies?: XZ | null;
  perched?: unknown;
  sniffTime?: number;
  rest?: unknown;
  pounceTime?: number;
  fair?: { riding?: unknown };
  carry?: {
    mouth?: { held?: { id?: string; kind?: string; job?: unknown; label?: string } | null; grip?: number };
    items?: {
      list?: JobItem[];
      addHidden?(item: { id: string; kind: string; x: number; z: number; label: string; mesh?: THREE.Object3D | null }): { mesh?: THREE.Object3D } | null | undefined;
      placeAt?(id: string, x: number, z: number, y?: number): void;
      showAt?(id: string, x: number, z: number): void;
      take?(id: string): void;
      hold?(id: string, cat: unknown): void;
    };
  };
  remotes?: { list?: { group: THREE.Object3D }[] };
  race?: { group?: THREE.Object3D; promptAt?: (...args: unknown[]) => unknown } | null;
  critters?: { list?: { type?: string; group?: THREE.Object3D; hidden?: boolean; spottable?: boolean }[] } | null;
  areaData?: { boxes?: XZ[]; colliders?: (XZ & { r?: number })[]; jobFlags?: Record<string, WorldFlag> & { restoreFolk?: () => void, borrowFolk?: () => void }; moments?: { id: string }[] };
  /** The area's own life (the savanna's herds answer `leader(species)`: where the front animal of that herd stands). */
  areaLife?: { leader?: (species: number) => XZ } | null;
  kittenEnc?: unknown;
  clanCats?: { list?: { slot: number; group?: THREE.Object3D }[] };
  dog?: { group?: THREE.Object3D; update?: (dt: number, ...rest: unknown[]) => void };
  job?: { canClaim?: boolean } | null;
  glimpseHold?: boolean;
  chasing?: unknown;
}

/** What a step, its kind and its effects are handed (live.js builds it, kindslive.js and the places read it). */
export interface JobKit {
  /** ?cues=1: the cue language's state (live.js sets it from the `cue` option) */
  cue?: boolean;
  camera?: THREE.Camera | null;
  session: JobSession;
  player?: { setViewYaw?(yaw: number): void; speed?: number; canFloat?: boolean } | null;
  cues: ReturnType<typeof createCueSounds>;
  sparkle: ReturnType<typeof createSparkle>;
  scene: THREE.Scene;
  reduced: boolean;
  groundY: (x: number, z: number) => number;
  actorCtx: JobActorCtx;
  note?: (where: string, err: unknown) => void;
  now: () => number;
  seed: number;
  saved: () => { found?: number[]; at?: number };
  resumed?: boolean;
  glance?: (stops: JobRecipe['glimpse'], back?: NonNullable<JobRecipe['glimpse']>[number]) => boolean;
  cast?: JobCast;
}

/** The cat this frame, as live.js builds it for the step machines, movers and watchers. */
export interface JobCat {
  x: number;
  y?: number;
  z: number;
  speed?: number;
  stalking?: boolean;
  running?: boolean;
  high?: boolean;
  water?: string;
  carrying?: string | null;
}
/** The cat a mover reacts to (movers.js). */
export interface MoverCat extends XZ { speed?: number; running?: boolean; stalking?: boolean; pounced?: boolean; interacted?: boolean }

/** A mover's state (movers.js): which fields are there depends on the mover's type. */
export interface MoverState {
  stopLeft?: number;
  x: number;
  z: number;
  mode: string;
  i?: number;
  v?: number;
  done?: boolean;
  started?: boolean;
  lost?: boolean;
  caught?: boolean;
}

/** One frame's facts for the step machines (kinds.js). */
export interface JobFacts {
  cat?: JobCat;
  dropped?: JobPoint | null;
  pounced?: boolean;
  interacted?: boolean;
  seen?: boolean;
  mover?: MoverState | null;
  items?: { found?: number[] } | null;
  repeat?: { shown?: boolean; pressed?: number | null } | null;
  secs?: number;
  /** a job item she put down: where it lies, y = hers as she did */
  dropped?: JobPoint | null;
}

/** One step of a recipe. The optional members are read by the kind or effect that asks for them. */
export interface JobStep {
  glance?: NonNullable<JobRecipe['glimpse']>;
  kind: string;
  where: JobPoint & { r: number };
  handoff: JobCue;
  beacon: JobCue;
  notice: XYZ;
  state: string;
  stamp: string;
  kidSays: string;
  retry?: XZ;
  fx?: string[];
  actors?: JobActorSpec[];
  actor?: JobActorSpec;
  watcher?: Parameters<typeof createWatcher>[0] & { actor?: JobActorSpec };
  mover?: { type: 'follow' | 'lead' | 'flee' | 'race'; speed?: number; actor?: JobActorSpec; [option: string]: unknown };
  /** a search step's things to find */
  items: JobPoint[];
  /** a repeat step's order, and its targets when the recipe places them itself */
  order: number[];
  points?: JobPoint[];
  /** a carry step's item, and a reach step's `holding` */
  item?: string;
  holding?: string;
  /** carry: the height its item lies at, when that is above the ground (a ridge). */
  itemY?: number;
  /** reach: how far under where.y still counts (default 0.3). */
  below?: number;
  grab?: boolean;
  itemKind: string;
  itemAt: JobPoint;
  autoDrop?: boolean;
  big?: number;
  failOnLose?: boolean;
  hold?: number;
  sniff?: { at: XZ; r?: number };
  trotWet?: (x: number, z: number) => boolean;
  trotVia?: XZ[];
  /** the repeat show's columns (showcues.js) */
  showHeight?: number;
  colors?: number[];
  /** a search step's hand-over: a found item goes in her mouth and counts once given to actor `who` */
  give?: { who: string; item: string; kind: string; r: number };
}

/** A looping or one-shot cue sound that is playing. */
export type CueHandle = ReturnType<ReturnType<typeof createCueSounds>['play']> & { setLoud?: (v: number) => void; loudened?: boolean };

/** A step effect that is running. */
export interface RunningFx { name: string; fx: StepFx<unknown>; handle: unknown; left: number }

/** What kindslive.js keeps for the step that is running (enterKind), and what a step effect reads of it. */
export interface StepHandle {
  kind: string;
  step: JobStep;
  i: number;
  k: JobKit;
  all: PlacedActor[];
  fx: RunningFx[];
  actors: Map<string, PlacedActor>;
  lookers: PlacedActor[];
  pacers: { a: PlacedActor; pts: JobPoint[]; i: number }[];
  timers: { t: number; fn: () => void }[];
  keyHit: boolean;
  near: MoverCat;
  watcher: ReturnType<typeof createWatcher> | null;
  watcherLive: ReturnType<typeof createWatcherLive> | null;
  mover: { init(): MoverState; step(s: MoverState, cat: MoverCat, dt: number): MoverState } | null;
  moverState: MoverState | null;
  moverSpec: { type: 'follow' | 'lead' | 'flee' | 'race'; speed?: number; actor?: JobActorSpec };
  moverActor: PlacedActor | null;
  handoffHandle: CueHandle | null;
  beacon: { sparkleId: string; cueHandle: CueHandle | null } | null;
  /** a carry (or holding) step's item (only those steps' effects read it) */
  itemId: string;
  /** she has carried it in this step, and where she put it down since */
  had?: boolean;
  lies?: JobPoint | null;
  /** the search kind's own part */
  s: { found: Set<number>; shown: Set<number>; still: number[]; given: Set<number>; carry: number };
  /** the repeat kind's own part */
  r: { points: JobPoint[]; phase: 'show' | 'play' | 'dim'; j: number; t: number; at: number; latch: number; dwell: number; lit: number | null; pressLit: number; idle: number };
}

/** A step effect (registerStepFx): S is whatever its enter returns, handed back to update and exit. */
export interface StepFx<S> {
  enter(k: JobKit, step: JobStep, h: StepHandle): S;
  update?(handle: S, dt: number, cat: JobCat): void;
  exit?(handle: S): void;
}

/** What a finish scene (registerEnding) is handed: the walk's job ctx plus these (live.js beginEnding). */
export interface EndingCtx {
  note?: JobKit['note'];
  session: JobSession;
  scene: THREE.Scene;
  reduced: boolean;
  actorCtx: JobActorCtx;
  people?: unknown;
  groundY: (x: number, z: number) => number;
  sparkle: ReturnType<typeof createSparkle>;
  cues: ReturnType<typeof createCueSounds>;
  cast?: { get(who: string): PlacedActor | null; adopt(who: string): PlacedActor | null };
  camera?: THREE.Camera | null;
  /** A short look somewhere else (the opening glimpse's drift, no caption); never in a co-walk or a resumed walk. */
  glance?: JobKit['glance'];
}

/** A recipe as the live code runs it (recipe.js validateJob checks the whole shape). */
export interface JobRecipe {
  id: string;
  place: string;
  icon?: string;
  premise: string;
  finish: string;
  ending: string;
  steps: JobStep[];
  glimpse: { x: number; y: number; z: number; lookX: number; lookY: number; lookZ: number }[];
  cast?: JobActorSpec[];
  /** a seeded recipe: pure, returns the plain recipe this walk plays */
  resolve?: (seed: number) => JobRecipe;
  /** the place's walk count, put on a seeded recipe (index.js planJob) */
  visits?: number;
}

/** One part of a prop baked into one mesh: triangles as three [x, y, z] corners each, then where it sits. */
export interface MeshPart { tris: number[][][]; color?: number; at?: number[]; rot?: number[]; scale?: number[]; flat?: boolean }

/** A cat an ending poses for itself (not one of the cast). */
export interface PoseSpec {
  at: JobPoint; breed?: string; coat?: unknown; scars?: unknown; scale?: number; yaw?: number; t0?: number; pose?: string;
}

/** Anything that can say how high the ground is: the kit, the actor context, an ending's context. */
export interface Grounded { groundY?: (x: number, z: number) => number }
