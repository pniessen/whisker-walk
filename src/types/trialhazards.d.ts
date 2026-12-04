// Shapes for a trial's live hazards, their props and the tumble (src/trials/hazards.js, roofsprops.js,
// lighthouseprops.js, tumble.js). Type-only: no runtime effect. Imported from JSDoc as import('../types/trialhazards.js').X.

import type { Object3D } from 'three';
import type { HazardPhase, HazardSpec, TrialVec3 } from './trials.js';

export interface FlatDir { x: number; z: number }

/**
 * The traversal's current hop, as the runner hands it to hits(): the live hop object (traversallive.js `traversal.hop`:
 * its `id` is the gap's, climb's or drop's id; x0/y0/z0 the take-off, x1/y1/z1 the landing) plus `s`, its progress
 * (`traversal.progress`: 0 in the crouch, rising through the air, 1 from touchdown).
 */
export interface TrialHop {
  id: string;
  kind?: string;
  s: number;
  x0?: number; y0?: number; z0?: number;
  x1?: number; y1?: number; z1?: number;
}

/** What a prop is told each frame: the hazard's phase, how far into it (0..1), the attempt's time, and a burst's progress (0..1, or -1 for none). */
export interface HazardPose { phase: HazardPhase; u: number; t: number; burst: number }

/** One hazard's prop: a group in the scene, posed each frame. */
export interface HazardProp {
  root: Object3D;
  pose(p: HazardPose): void;
  /** The way a hit knocks her (a flat unit vector), when the prop knows better than "away from the hazard". */
  knock?(cat: TrialVec3, out: FlatDir): FlatDir;
}

/** A place's props for its hazards (by hazard id), and how to take them all away. */
export interface HazardPropSet { props: Map<string, HazardProp>; dispose(): void }

export interface HazardPropOpts { reducedMotion?: boolean }

/** The game's audio object (src/audio.js createAudio), as far as the hazards call it; every call is optional. */
export interface HazardAudio {
  zoomWind?(): void;
  trill?(volume?: number, pitch?: number): void;
  waterSplash?(kind: string): void;
  pounceWhoosh?(): void;
}

export interface HazardsOpts {
  scene: Object3D;
  /** The area's data; unused by the pilot (the props are placed from the course's own numbers). */
  area?: unknown;
  /** The area's life; unused by the pilot (its birds wander, so the trial brings its own still flocks). */
  life?: unknown;
  audio?: HazardAudio | null;
  reducedMotion?: boolean;
  /** Reserved: the pilot's rhythms run on the attempt's clock alone, so "Again" replays exactly the same rhythm. */
  seed?: number;
}

/** The runner's extra facts for hits(): her speed in m/s (traversal.speed on a crossing). */
export interface HazardHitCtx { speed?: number }

export interface Hazards {
  /** Pose every prop for the attempt's time t (seconds since the attempt started or restarted); plays each tell's sound once. */
  update(t: number): void;
  /** The id of the first hazard that hits her this frame, or null. Call once a frame, after update(t). */
  hits(cat: TrialVec3, hop: TrialHop | null, crossing: string | null, ctx?: HazardHitCtx): string | null;
  /** A hazard's phase at the last update ('active' too while a flock's landing burst is on); 'idle' for an unknown id. */
  phaseOf(id: string): HazardPhase;
  /** The way the hazard `id` knocks her when it hits (a flat unit vector), for the tumble's `away`. */
  knock(id: string, cat: TrialVec3): FlatDir;
  /** Each hazard's prop root, by hazard id (read-only: for tests and the runner's camera). */
  readonly props: ReadonlyMap<string, Object3D>;
  readonly specs: readonly HazardSpec[];
  dispose(): void;
}

/** The ground the tumble lands on (src/ground.js: groundOf(area)). */
export interface TumbleGround { y(x: number, z: number): number }

/** The cat the tumble moves: the player's avatar group (player.position is the same Vector3). */
export interface TumbleCat { position: TrialVec3 & { set?(x: number, y: number, z: number): unknown }; rotation?: { z: number } }

export interface Tumble {
  /** Start a fall from `from`, drifting along `away` (a flat direction) if given. */
  start(from: TrialVec3, away?: FlatDir | null): void;
  /** Advance by dt seconds; true once she is grounded (and on every later call). */
  update(dt: number): boolean;
  readonly active: boolean;
  /** Where she lands (on the ground). */
  readonly to: TrialVec3;
  /** Her height over the ground under her now (0 once landed): what the runner writes to player.perchY. */
  readonly perchY: number;
  /** The fall's length in seconds. */
  readonly duration: number;
}
