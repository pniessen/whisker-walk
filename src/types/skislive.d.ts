import type * as THREE from 'three';

/** The walk's hook table (session.fair): each hook may be missing; the live hands over to what was there. */
export type SkiHooks = Record<string, ((...a: unknown[]) => unknown) | null | undefined>;
/** The slice of the walk's session the live Snowville skis read and write. */
export interface SkiSession {
  cat?: THREE.Object3D;
  perched?: unknown;
  perchHold?: unknown;
  leaping?: boolean;
  idleTime?: number;
  ground?: { y: (x: number, z: number) => number };
  remotes?: { list?: { seatId?: string; group?: THREE.Object3D }[] };
  fx?: { burst?: (at: THREE.Vector3, colour: number, n: number) => void };
  fair?: (SkiHooks & { riding?: { id: string } | null }) | null;
}
/** The slice of the player the skis use. */
export interface SkiPlayer { perchY: number; inputActive?: boolean; inputDirection: () => { x: number; z: number } }
/** The cat's position as the prompt sees it. */
export interface SkiPoint { x: number; y?: number; z: number }
/** The hook arguments the walk gives update and late. */
export interface SkiHookArgs { cat: THREE.Object3D; player: SkiPlayer; session: SkiSession }
/** What the skis need of the walk's audio (all optional). */
export interface SkiAudio { chime?: () => void; fanfare?: () => void }
/** What the skis need of the progression (all optional). */
export interface SkiProgression { state?: { unlocked?: { accessories?: string[] } }; recordFoundWear?: (id: string) => unknown; addPoints?: (n: number) => void }
/** What the small-life sounds need of the walk's audio (all optional). */
export interface SmallAudio { getContext?: () => unknown; isMuted?: () => boolean; getMaster?: () => AudioNode | null | undefined }
