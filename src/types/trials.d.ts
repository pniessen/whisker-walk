// Shapes for skill trials (src/trials/*; docs/superpowers/specs/2026-12-03-skill-trials-design.md).
// Type-only: no runtime effect. Imported from JSDoc as import('../types/trials.js').X.

import type { Object3D } from 'three';
import type { HazardAudio, TumbleGround } from './trialhazards.js';

export interface TrialVec3 { x: number; y: number; z: number }

/** A hoop on the route: a sphere the cat's position must enter (inclusive radius `r`). */
export interface Hoop { x: number; y: number; z: number; r: number }

/** A hazard's cycle, in seconds: idle, then `tell`, then `active`, ending at `period`. `offset` is where in its cycle it is at t = 0. */
export interface HazardRhythm { period: number; tell: number; active: number; offset: number }

export type HazardKind = 'washing' | 'sleeper' | 'flock' | 'wave' | 'wind' | 'gulls';
export type HazardPhase = 'idle' | 'tell' | 'active';

export interface HazardSpec {
  kind: HazardKind;
  id: string;
  at: TrialVec3;
  radius: number;
  rhythm: HazardRhythm;
  /** The traversal gap it hangs over (washing over a return-k-* gap, the wave over the Pinnacle). */
  gap?: string;
  /** The traversal crossing it blows on (wind on the railing walk). */
  crossing?: string;
}

/** One trial course: plain data in the lazy trial chunk. */
export interface Course {
  id: string;
  skill: 'long-leap';
  area: 'roofs' | 'lighthouse';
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
  /** The long gap the cat takes at once on a pass; the last hoop sits at its take-off. */
  finale: { gap: string };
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

/** What the walk hands the live runner's input: the page (keys), the window and the navigator (game pads), as the story card takes them; `touch` drops the key hints. */
export interface TrialInput { doc?: Document; win?: Window; nav?: Navigator; touch?: boolean }

/** The walk's traversal (traversallive.js) as the runner reads it: `busy` mid-hop or on a crossing, the hop and crossing under way. */
export interface TrialTraversal {
  busy: boolean;
  hop?: { id: string; kind?: string; x0?: number; y0?: number; z0?: number; x1?: number; y1?: number; z1?: number } | null;
  crossing?: { id: string } | null;
  /** The hop's phase ('crouch', 'air', 'land', 'done'), 'crossing', 'look' or null. */
  phase?: string | null;
  /** The hop's progress `s` (0 in the crouch, 1 from touchdown), or the share of a crossing walked. */
  progress?: number;
  /** Her speed along a crossing in m/s (0 in a hop or a look, null otherwise). */
  speed?: number | null;
  /** Clears the move under way (a hop, a crossing, a look) and leaves the runtime usable: the runner's "cancel". */
  dispose?(): void;
}

/** One placed move of the area's traversal data (src/traversal.js): the finale's gap is found by id. */
export interface TrialGap { id: string; kind: string; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }

/** The player (src/player.js) as the runner holds her: in the tumble, and put back at the start. */
export interface TrialPlayer {
  perchY: number;
  speedFactor?: number;
  hopY?: number;
  halt(): void;
  setViewYaw?(yaw: number): void;
  /** Starts (or, with null, ends) the perch climb drawn as a jump (climbarc.js): the runner's settle ends it. */
  startClimb?(arc: null): void;
}

/** The cat (her avatar group) as the runner moves her: player.position is the same Vector3. */
export interface TrialCat {
  position: TrialVec3 & { set?(x: number, y: number, z: number): unknown };
  rotation: { y: number; z: number };
}

/** The walk's audio (src/audio.js) as far as the runner and the hazards call it; every call is optional. */
export interface TrialAudio extends HazardAudio { chime?(): void; collectArp?(): void }

/** createTrialRunner's options (src/trials/index.js), built by src/trials/hookup.js runnerOpts. */
export interface TrialRunnerOpts {
  /** The walk's scene: the start marker, the hoops and the hazards' props go in it, and only while the runner lives. */
  scene: Object3D | null;
  /** The walk's HUD (ui/hud.js): a replay pass's toast. The clock ring and the cards go in the page's #hud element. */
  hud: { toast?(line: string): void } | null;
  cat: TrialCat;
  traversal: TrialTraversal;
  /** The area's traversal data (areaData.traversal), for the finale's gap; null where the area has none. */
  trav: { hops: readonly TrialGap[] } | null;
  player: TrialPlayer | null;
  /** The walk's camera, for the near hoops' fade (race.js NEAR_FADE); null in a test. */
  camera: { position: TrialVec3 } | null;
  audio: TrialAudio | null;
  areaId: string;
  /** The save's state now (progression.state): read when it matters, since a pass or a load changes it. */
  state(): unknown;
  ground: TumbleGround;
  reducedMotion: boolean;
  input: TrialInput;
  /** A pass that earns the skill: walk.js writes it (progression.recordSkillUnlocks) and celebrates it. */
  onPass(id: string): void;
  /** The trial skill to offer now, or null (a replay, or nothing ready). */
  offerDue: string | null;
  /** The walk's clock, in seconds played. */
  now(): number;
  /** A quiet moment to offer (hookup.js quietMoment over the live walk, solo only): the pop-up waits while false. */
  quiet(): boolean;
  /** Calls `fn` when the walk is paused (the pause card, a crossing card); returns the unsubscribe. */
  onPause(fn: () => void): () => void;
  /** Presses the walk's jump where she stands (traversallive.js jump): the finale's Long Leap. True when the traversal took it. */
  jump(): boolean;
  /** A solo walk now (false once cat two has joined): an attempt or an offer under way ends quietly. Absent: always solo. */
  solo?(): boolean;
  /** Notes an error the trial survives (an onPass that throws): the walk's note (diagnostics). */
  note?(where: string, err: unknown): void;
  /** Takes her off any perch and ends a drawn perch climb (session.perched, perchHold, climbT): at the start and the finale's leap. */
  settle?(): void;
}

/** Where the runner is: no course here (or nothing ready or held), the marker alone, the pop-up, an attempt (running, the tumble, the fail card), the finale's Long Leap. */
export type TrialPhase = 'off' | 'idle' | 'offer' | 'running' | 'tumble' | 'failed' | 'finale';

/** The live runner on the session (session.trial). */
export interface TrialRunner {
  update(dt: number): void;
  /** True while an attempt runs (the tumble and the fail card included) and through the finale: the walk pauses goals, prompts and finds. */
  readonly busy: boolean;
  readonly phase: TrialPhase;
  /** The card's answer, as its buttons, keys and pad give it: true is Yes! or Again, false is Not now or Stop. Ignored with no card up. */
  choose(yes: boolean): void;
  /** A pad or touch action while the card is up (main.js onAction, before the walk's): 'pounce' (A) answers Yes! / Again, 'meow' (B) Not now / Stop. True when the card took it. */
  answer(name: string): boolean;
  dispose(): void;
}

/** The walk session as src/game/trialhook.js and src/trials/hookup.js read and write it (src/game/session.js has the whole list). */
export interface TrialWalk {
  scene: Object3D | null; cat: TrialCat; ground: TumbleGround; reducedMotion?: boolean; walkTime?: number;
  traversal: TrialTraversal & { jump?(ctx: { cat: unknown; player: unknown; session: unknown }): boolean };
  /** The area's data: its `traversal` (src/traversal.js) holds the finale's gap. */
  areaData?: object | null;
  /** Photo mode, and a dog or rival chasing her: no offer then. */
  cameraMode?: boolean; chasing?: unknown;
  storyCard?: { isOpen?(): boolean } | null;
  fight?: unknown; clanFight?: { uiShowing?: string | null } | null;
  /** The place job (src/jobs/live.js): active while it runs, done once paid, over once its finish box has gone. */
  job?: { active?: boolean; done?: boolean; over?: boolean } | null;
  findCard?: unknown; crossing?: unknown; walkingOn?: unknown;
  /** The perch she is on, the one a jump put her on with the stick held, and a drawn perch climb's time left (game/session.js). */
  perched?: unknown; perchHold?: unknown; climbT?: number;
  trial?: TrialRunner | null; trialWake?: (() => void) | null;
}

/** What walk.js hands startTrials (src/game/trialhook.js). */
export interface TrialHookCtx {
  sessionStore: { isCurrent(s: unknown): boolean };
  progression: { readonly state: unknown };
  areaId: string;
  roomSeed?: number;
  hud: { toast?(line: string): void } | null;
  player?: (TrialPlayer & { engaged?: boolean }) | null;
  overlay?: { classList?: { contains(c: string): boolean }; querySelector?(q: string): unknown } | null;
  celebration?: { pending?: number } | null;
  /** The walk's audio and camera, handed on to the runner (TrialRunnerOpts). */
  audio?: TrialAudio | null;
  camera?: { position: TrialVec3 } | null;
  /** A touch screen (walk.js getIsTouch at the start): the cards show no key hints. */
  touch?: boolean;
  note: (where: string, err: unknown) => void;
  onPass(id: string): void;
  /** The chunk's loader (trialhook.js loadTrials); a test hands in a stand-in. */
  load?: () => Promise<{ createTrialRunner(opts: TrialRunnerOpts): TrialRunner; runnerOpts(session: TrialWalk, ctx: TrialHookCtx, solo: () => boolean): TrialRunnerOpts }>;
}
