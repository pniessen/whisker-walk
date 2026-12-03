// Shapes for skill trials (src/trials/*; docs/superpowers/specs/2026-12-03-skill-trials-design.md).
// Type-only: no runtime effect. Imported from JSDoc as import('../types/trials.js').X.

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
