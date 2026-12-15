// Shapes src/farmgoats.js takes and keeps: Appletree Farm's two goats.
import type { Collider, Spot } from './woods.js';
import type { FarmRect, FarmSpot } from './worldparts.js';

/** What the goats read of the cat each step. */
export interface GoatCat extends Spot { perched?: boolean; inWater?: boolean; jumping?: boolean }
/** Where a hop or a walk is headed (no y: the grass). */
export interface GoatTarget extends Spot { y?: number }
/** A raised spot a goat hops up to. */
export interface GoatHopSpot extends Spot { name: string; y: number }
/** A hop in the air: from, to, how far through (0..1) and how high. */
export interface GoatHop { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; t: number; h: number }
/** One leg of a goat's plan. */
export interface GoatLeg { kind: 'hop' | 'walk'; to: GoatTarget; spot?: GoatHopSpot }
/** One goat. */
export interface Goat extends Spot {
  id: string; type: string; look: string; y: number; yaw: number;
  mode: string; timer: number; plan: GoatLeg[]; spot: GoatHopSpot | null; goal: GoatHopSpot | null;
  hop: GoatHop | null; walked: number; moving: boolean; head: number;
  greetT: number; buttT: number; butted: boolean; copyIn: number;
  carry: unknown; script: ((goat: Goat, dt: number, cat: GoatCat) => void) | null;
  copied?: boolean; stuck?: number;
}
/** What createGoats is handed (farmsim.js). */
export interface GoatContext {
  A: { goatPaddock: FarmRect; goatStand: FarmSpot & { y: number }; goatRock: FarmSpot & { y: number } };
  rng: () => number;
  between: (a: number, b: number) => number;
  colliders: Collider[];
  events: { type: string; id: string }[];
  setNudge: (nudge: { dx: number; dz: number }) => void;
}
