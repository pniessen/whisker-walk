// What game/walkevents.js is handed (all of it is main.js's own: its HUD, audio, log, tips and the session store).
import type { WalkSession } from './session.js';
import type { createHud } from '../ui/hud.js';
import type { createAudio } from '../audio.js';
import type { createHaptics } from '../haptics.js';
import type { createDiscoveryLog } from '../discoveries.js';
import type { createTips } from '../game/tips.js';
import type { createProgression } from '../progression.js';
import type { createEmitter } from '../events.js';
import type { pauseSoundOf } from '../game/walk.js';

/** A card that hears the pointer lock come and go (the crossing card, the find card). */
export interface LockListener { onLockChange(locked: boolean): void }

export interface WalkEventsDeps {
  sessionStore: { get(): WalkSession | null };
  hud: ReturnType<typeof createHud>;
  haptics: ReturnType<typeof createHaptics>;
  audio: ReturnType<typeof createAudio>;
  progression: ReturnType<typeof createProgression>;
  log: ReturnType<typeof createDiscoveryLog>;
  tips: ReturnType<typeof createTips>;
  overlay: HTMLElement;
  getIsTouch: () => boolean;
  pauseSound: () => ReturnType<typeof pauseSoundOf>;
  handleTouchAction: (name: string) => void;
  getCrossing: () => LockListener | null;
  getFindCard: () => LockListener | null;
  bus?: ReturnType<typeof createEmitter>;
}
