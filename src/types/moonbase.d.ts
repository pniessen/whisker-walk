// What world/moonbaselive.js reads of the context world/moonlife.js hands it (createBaseLife).
import type * as THREE from 'three';
import type { MoonState } from './save.js';

/** The slice of the save the Moon base reads and writes (state.moon, and addPoints(0) as "persist now"). */
export interface MoonBaseProgression { state?: { moon?: Partial<MoonState> | null; [key: string]: unknown } | null; addPoints?(points: number): unknown }
/** Today's errand as the base's ring and board point at it (world/moonjoblive.js's goal()). */
export interface MoonJobGoal { x: number; y: number; z: number; icon?: string; line: string }
/** createBaseLife's context. */
export interface BaseLifeCtx {
  scene: THREE.Scene; reducedMotion?: boolean; ground?: { y: (x: number, z: number) => number } | null; colliders?: unknown; perches?: unknown;
  progression?: MoonBaseProgression | null; log?: unknown; audio?: { fanfare?: () => void; stopAmbient?: () => void; [key: string]: unknown } | null;
  cardCarried?: () => boolean; jobGoal?: () => MoonJobGoal | null; held?: Set<string> | null; jf?: { quiet?: boolean } | null; beaconHold?: () => boolean;
}
