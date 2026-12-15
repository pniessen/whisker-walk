// Tilly's errand of the day on a walk (src/world/snowvillejoblive.js): what createSnowErrandLive is handed. Types only.
import type * as THREE from 'three';

/** The save, as the errand reads and writes it (the story's step, the postcard album, the journal pages). */
export interface SnowErrandProgression {
  state?: { snowville?: { album?: number; step?: number; candles?: number; [key: string]: unknown } };
  addPoints?: (n: number) => unknown;
  recordSighting?: (id: string) => unknown;
}

/** createSnowErrandLive(ctx): see the comment above it. */
export interface SnowErrandCtx {
  scene: THREE.Object3D;
  reducedMotion?: boolean;
  progression?: SnowErrandProgression | null;
  log?: { count(key: string): number; awardOnce(type: string, key: string, label?: string): number } | null;
  audio?: { chime?: () => unknown } | null;
  roomSeed?: unknown;
  visits?: number;
  /** world/snowvillelife.js's createTilly result, read for her place */
  tilly?: { tilly?: { x: number; z: number } | null } | null;
  /** tells the room an errand is done */
  send?: (ev: unknown) => unknown;
  jobSet?: boolean;
}
