// Shapes src/world/treehousewinglive.js reads: the context world/treehouse.js hands createWing.
import type * as THREE from 'three';

/** A place on the ground, and how high (a cat, a bell rope, the supper table). */
export interface WingPoint { x: number; y?: number; z: number }

/** A supper begun in the room, as a partner's device sends it. */
export interface WingSupperEvent { kind?: string; elapsed?: number }

/** createWing's context: the scene, Nutmeg, the village light, the save and the walk's journal. */
export interface WingCtx {
  scene: THREE.Scene;
  nutmeg: Pick<ReturnType<typeof import('../world/treehouselife.js').createNutmeg>, 'step' | 'halos'>;
  light?: { setGlow(x: number, y: number, z: number, intensity: number): void } | null;
  progression?: {
    state?: { treehouse?: unknown; unlocked?: { accessories?: string[] }; equipped?: { collar?: string | null } };
    addPoints?: (n: number) => void;
    recordSighting?: (id: string) => void;
  } | null;
  log?: { awardOnce(type: string, key: string, text: string): unknown; count?: (key: string) => number; mark?: (key: string) => void } | null;
  audio?: { chime?: () => void } | null;
  tier?: { shadows?: boolean; name?: string; rung?: number } | null;
  reducedMotion?: boolean;
  send?: (ev: { kind: string; elapsed: number }) => void;
}
