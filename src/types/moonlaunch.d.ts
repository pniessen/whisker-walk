// What the Launch Complex on a walk (src/world/moonlaunchlive.js) is handed by the Moon's life (src/world/moonlife.js). Type-only.
import type * as THREE from 'three';
import type { createMoonSound } from '../world/moonsound.js';

export interface MoonLaunchCtx {
  scene: THREE.Scene;
  reducedMotion?: boolean;
  progression?: {
    state?: { moon?: object, unlocked?: { accessories?: string[] }, equipped?: { collar?: string | null } },
    addPoints?: (n: number) => unknown,
    recordSighting?: (id: string) => unknown,
  } | null;
  log?: { awardOnce: (type: string, key: string, label: string) => unknown } | null;
  ground?: { y: (x: number, z: number) => number };
  tier?: unknown;
  audio?: Parameters<typeof createMoonSound>[0];
  doc?: Document | null;
  win?: Window | null;
  clock?: (() => number) | null;
  pads?: () => Gamepad[];
  pip?: { dance?: () => unknown, beep?: () => unknown } | null;
  sky?: { setReply?: (stamp: number, level: number) => unknown } | null;
}
