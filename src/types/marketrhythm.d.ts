// Shapes the Market rhythm reads: the life context, the cat's place, and the sound hooks.
/** The cat's spot on the ground (the rhythm only reads x and z). */
export interface RhythmCat { x: number; z: number }
/** The sound hooks the rhythm calls (each optional: a silent walk passes none). */
export interface RhythmSound { crowd?: (level: number) => void; fiddle?: (dist: number) => void; voice?: (kind: string, dist: number) => void }
/** walk.js's life context, as the rhythm reads it. */
export interface RhythmCtx {
  reducedMotion?: boolean; tier?: { shadows?: boolean; name?: string; rung?: number } | null; season?: string; night?: boolean; dusk?: boolean;
  ground?: { y?: (x: number, z: number) => number } | null;
  [key: string]: unknown;
}
/** What the person-drawing helper takes for one sprite. */
export interface PersonLook { shirt: string; hair?: string; step?: number; arms?: string; bag?: boolean; crouch?: boolean }
/** A stallholder as the market's live layer leaves it on area.keepers[id].live (the rhythm reads its group, its state and its bones). */
export interface KeeperLive { group: import('three').Object3D; row?: { st?: { bubble?: unknown; cooing?: number | null; shooT: number; treatOut?: unknown; facing: number } }; person?: { bones?: Record<string, import('three').Object3D | undefined> } }
