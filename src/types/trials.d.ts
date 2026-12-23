// Shapes for skill trials (src/trials/*; docs/superpowers/specs/2026-12-03-skill-trials-design.md).
// Type-only: no runtime effect. Imported from JSDoc as import('../types/trials.js').X.

export interface TrialVec3 { x: number; y: number; z: number }

/** A hoop on the route: a sphere the cat's position must enter (inclusive radius `r`). */
export interface Hoop { x: number; y: number; z: number; r: number }

/** A hazard's cycle, in seconds: idle, then `tell`, then `active`, ending at `period`. `offset` is where in its cycle it is at t = 0. */
export interface HazardRhythm { period: number; tell: number; active: number; offset: number }

export type HazardKind = 'washing' | 'sleeper' | 'flock' | 'wave' | 'wind' | 'gulls' | 'sprinkler' | 'butt' | 'crosser' | 'racer';
export type HazardPhase = 'idle' | 'tell' | 'active';

export interface HazardSpec {
  kind: HazardKind;
  id: string;
  at: TrialVec3;
  radius: number;
  rhythm: HazardRhythm;
  /** The prop's body colour, where it is not the kind's own (the park's squirrels are brown birds-on-a-roof). */
  look?: number;
  /** The traversal gap it hangs over (washing over a return-k-* gap, the wave over the Pinnacle). */
  gap?: string;
  /** The traversal crossing it blows on (wind on the railing walk). */
  crossing?: string;
  /** Where a mover ends: the jogger's far side of the path, the squirrel's finish (a `racer` runs from `at` to `to` over the course's clock). */
  to?: TrialVec3;
}

/** The want moment (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 4): the skill's badge floats over `badge`, and near `at` the cat does a short "can't" (a crouch and wiggle), or a squirrel dashes past her (`dash`, from `at` to `to`). Gone once the skill is held. */
export interface Want {
  at: TrialVec3;
  radius: number;
  badge: TrialVec3;
  motion: 'crouch' | 'dash';
  /** A dash's finish. */
  to?: TrialVec3;
  /** The traversal gap whose "look" (she presses jump at its take-off without the skill) makes the badge pulse once. */
  look?: string;
}

/** What fails an attempt besides the clock: `ground` (feet on the ground below the course: the pilot's rule), `washed` (a wave carries her back to the sand), `clock` (only the clock). */
export type FailRule = 'ground' | 'washed' | 'clock';

/** One trial course: plain data in the lazy trial chunk. */
export interface Course {
  id: string;
  /** The skill id the course earns (src/skills.js). */
  skill: string;
  area: string;
  start: TrialVec3;
  /** The traversal moves (gap, climb, drop and crossing ids) the hoops lead through, in order, from `start` to the finale's take-off. */
  route?: string[];
  hoops: Hoop[];
  /** The clock, in seconds (about twice a careful adult's route time). */
  seconds: number;
  /**
   * The ground below the course, one height per leg, indexed by the attempt's `nextHoop`: her feet coming down to it
   * (grounded, feet at or under the height plus a hair, not on a crossing) fails the attempt. Per leg, because at the
   * Lighthouse the plateau is the ground below the tower's legs but the course itself on the legs over the plateau.
   */
  floors: number[];
  hazards: HazardSpec[];
  /**
   * What the cat does at once on a pass: take a long `gap` (the last hoop sits at its take-off), take a `crossing` (a line or
   * ridge) from its first end, or climb to a `perch` (the record at that x, z and y in the area's perches).
   */
  finale: { gap: string } | { crossing: string } | { perch: { x: number; z: number; y: number } } | { swim: { x: number; z: number } } | { run: { x: number; z: number } };
  /** What can fail her besides the clock; 'ground' where left out. */
  rule?: FailRule;
  /** The want moment, seen before she can do the skill. */
  want?: Want;
  /** What passing opens (badges and the keyed spot). Optional: the keys task is on hold. */
  key?: { gaps: string[]; spot: TrialVec3 };
}

/** What the runner hands the attempt each frame. */
export interface AttemptInput {
  pos: TrialVec3;
  /** The cat's feet are on something (not mid-hop, not mid-tumble). */
  grounded: boolean;
  /** The cat is below the course (the yard, the street, the plateau, the sea's edge). A fail only with `grounded`. */
  belowCourse: boolean;
  /** The id of a hazard whose active window hit the cat this frame, or null. */
  hazardHit: string | null;
}

export type AttemptState = 'running' | 'failed' | 'passed';
export type AttemptFailReason = 'ground' | 'time' | 'hazard';
/** What the fail card says: an attempt's reason, or 'washed' (a hazard hit on a course whose rule is `washed`). */
export type FailWords = AttemptFailReason | 'washed';

export interface AttemptStatus {
  status: AttemptState;
  /** Why it failed; null while running or once passed. */
  reason: AttemptFailReason | null;
  /** The hazard id when `reason` is 'hazard', else null. */
  hazard: string | null;
  /** Index of the next hoop to pass; equals `total` once all are passed. */
  nextHoop: number;
  /** Seconds left on the clock, never below 0. */
  timeLeft: number;
  /** The number of hoops. */
  total: number;
}

export interface Attempt {
  /** Advance the clock by `dt` seconds and judge this frame. Returns a fresh copy of the status. */
  step(dt: number, input: AttemptInput): AttemptStatus;
  /** Back to the start: running, hoop 0, the full clock ("Again"). Returns the fresh status. */
  reset(): AttemptStatus;
  /** The current status, without stepping (a copy). */
  snapshot(): AttemptStatus;
}

/** The part of the player the runner uses. */
export interface TrialPlayer { perchY: number; halt(): void; startClimb?(arc: unknown): void; setSwim?(v: boolean): void }
/** The part of the traversal runtime the runner uses. */
export interface TrialTraversal {
  busy: boolean;
  crossing?: { id: string } | null;
  hop?: { id: string } | null;
  progress?: number;
  speed?: number | null;
  /** The hop she is looking along (she pressed jump at a take-off she cannot use yet). */
  looking?: { id: string } | null;
  jump?(ctx: { cat: unknown; player: unknown; session: unknown }): boolean;
}

/** What the walk hands the live runner's input: the page (keys), the window and the navigator (game pads), as the story card takes them. */
export interface TrialInput { doc?: Document; win?: Window; nav?: Navigator }

/** createTrialRunner's options (src/trials/index.js), built by src/game/trialhook.js startTrials. */
export interface TrialRunnerOpts {
  scene: import('three').Object3D;
  hud?: unknown;
  cat: import('three').Object3D;
  /** The walk's player (player.js): a teleport sets perchY and halts. */
  player?: TrialPlayer | null;
  /** The walk session, handed back to the traversal's jump button. */
  session?: unknown;
  /** The walk's traversal (traversallive.js): `busy` mid-hop or on a crossing. */
  traversal: TrialTraversal;
  areaId: string;
  /** The save's state at load (progression.state). */
  state: unknown;
  ground: { y(x: number, z: number): number };
  /** The traversal hop of a gap id in this area (areaData.traversal.hops), for the finale. */
  hopOf?(id: string): { x0: number; z0: number; y0: number; x1: number; z1: number } | null;
  /** The traversal crossing of an id in this area (areaData.traversal.crossings), for a crossing finale. */
  crossingOf?(id: string): { ends: { x: number; y: number; z: number }[] } | null;
  /** The area's perches (areaData.perches), for a perch finale. */
  perches?: readonly { x: number; z: number; y: number }[];
  /** The courses of this place from its lazy file (src/trials/courses/<area>.js), beside the Long Leap ones. */
  extraCourses?: readonly Course[];
  reducedMotion: boolean;
  input: TrialInput;
  /** A pass that earns the skill: walk.js writes it (progression.recordSkillUnlocks) and celebrates it. */
  onPass(id: string): void;
  /** The trial skill (its id) to offer now, or null (a replay, or nothing ready). */
  offerDue: string | null;
  /** True while a place story wants the automatic offer to wait (the marker's offer is unaffected). */
  holdOffer?(): boolean;
  /** An attempt failed. */
  onFail?(): void;
  /** The walk's clock, in seconds played. */
  now(): number;
  /** A quiet moment to offer (trialhook.js quietMoment over the live walk, solo only): the pop-up waits while false. */
  quiet(): boolean;
}

/** The live runner on the session (session.trial). */
export interface TrialRunner {
  update(dt: number): void;
  /** True while an attempt runs: the walk pauses goals, prompts and the help ladder. */
  readonly busy: boolean;
  /** Beside a course's start: what E does there (game/interactprompts.js). */
  lift?(cat: { x: number; y: number; z: number }): { x?: number; y?: number; z?: number; line: string; then?: () => void } | null;
  dispose(): void;
}

/** The walk session as src/game/trialhook.js reads and writes it (src/game/session.js has the whole list). */
export interface TrialWalk {
  scene: import('three').Object3D; cat: import('three').Object3D; ground: { y(x: number, z: number): number }; reducedMotion?: boolean; walkTime?: number;
  areaData?: object | null;
  traversal: TrialTraversal;
  storyCard?: { isOpen?(): boolean } | null;
  fight?: unknown; clanFight?: { uiShowing?: string | null } | null;
  /** The place job (src/jobs/live.js): active while it runs, done once paid, over once its finish box has gone. */
  job?: { active?: boolean; done?: boolean; over?: boolean; recipe?: { steps?: readonly { offerOk?: boolean }[] } | null; run?: { index: number } | null } | null;
  findCard?: unknown; crossing?: unknown; walkingOn?: unknown;
  trial?: TrialRunner | null; trialWake?: (() => void) | null; tallyFeat?: ((type: string) => void) | null; wants?: { update(dt: number): void; dispose(): void } | null;
  /** The walk's climb state (src/game/interactactions.js): the perch she stands on, and the arc's seconds being drawn. */
  perched?: unknown; climbT?: number;
  /** What a place story asks of the course while it runs (src/placestory/lighthouse/). */
  trialStory?: { holdOffer(): boolean; failed(): void } | null;
}

/** What walk.js hands startTrials (src/game/trialhook.js). */
export interface TrialHookCtx {
  sessionStore: { isCurrent(s: unknown): boolean };
  progression: { readonly state: unknown };
  areaId: string;
  roomSeed?: number;
  hud: unknown;
  player?: (TrialPlayer & { engaged?: boolean; hopY?: number }) | null;
  overlay?: { classList?: { contains(c: string): boolean }; querySelector?(q: string): unknown } | null;
  celebration?: { pending?: number } | null;
  note: (where: string, err: unknown) => void;
  onPass(id: string): void;
  /** The chunk's loader (trialhook.js loadTrials); a test hands in a stand-in. */
  load?: () => Promise<{ createTrialRunner(opts: TrialRunnerOpts): TrialRunner; runnerOpts(session: TrialWalk, ctx: TrialHookCtx, solo: () => boolean, extraCourses?: readonly Course[]): TrialRunnerOpts; placeCourses?(areaId: string): Promise<readonly Course[]> }>;
}
