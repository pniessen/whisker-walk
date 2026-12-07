// What main.js hands the four boot factories in src/boot/ (backwiring, devicelogs, overlayclicks, pagelife).
// Each is a bag of the game's own parts, named by the factory that makes it, plus a few small callbacks.
import type { WalkSession } from './session.js';
import type { createPlayer } from '../player.js';
import type { createSettings } from '../settings.js';
import type { createHaptics } from '../haptics.js';
import type { createDiscoveryLog } from '../discoveries.js';
import type { createProgression } from '../progression.js';
import type { createGuideWalk } from '../game/guidewalk.js';
import type { createFindCard } from '../game/findcard.js';
import type { createHomeBase } from '../ui/homebase.js';
import type { createLazyDenShop } from '../ui/denshoplazy.js';
import type { createCrossing } from '../game/crossing.js';
import type { createQualityAdapter } from '../game/adaptquality.js';
import type { safeStorage } from '../safestorage.js';
import type { startPerfLog } from '../perflog.js';
import type { pauseCardFor } from '../game/walk.js';

type Storage_ = ReturnType<typeof safeStorage>;
type Session = WalkSession | null;

export interface BackWiringDeps {
  overlay: HTMLElement;
  getSession: () => Session;
  getIsTouch: () => boolean;
  denShop: ReturnType<typeof createLazyDenShop>;
  player: ReturnType<typeof createPlayer>;
  findCard: ReturnType<typeof createFindCard>;
  crossing: ReturnType<typeof createCrossing>;
  homebase: ReturnType<typeof createHomeBase>;
  doCameraToggle: () => void;
  handleTouchAction: (name: string) => void;
  resumeWalk: () => void;
}

export interface DeviceLogsDeps {
  renderer: import('three').WebGLRenderer;
  settings: ReturnType<typeof createSettings>;
  storage: Storage_;
  qualityAdapter: ReturnType<typeof createQualityAdapter>;
  couchOn: () => boolean;
  getSession: () => Session;
  setPerfLog: (p: ReturnType<typeof startPerfLog>) => void;
  readyMs?: number;
}

export interface OverlayClicksDeps {
  canvas: HTMLCanvasElement;
  overlay: HTMLElement;
  getSession: () => Session;
  getIsTouch: () => boolean;
  crossing: ReturnType<typeof createCrossing>;
  findCard: ReturnType<typeof createFindCard>;
  guideWalk: ReturnType<typeof createGuideWalk>;
  progression: ReturnType<typeof createProgression>;
  settings: ReturnType<typeof createSettings>;
  player: ReturnType<typeof createPlayer>;
  homebase: ReturnType<typeof createHomeBase>;
  sync: { autoSync: () => unknown };
  resumeWalk: () => void;
  endWalk: () => void;
  takeCrossing: () => { clan?: unknown; picked?: unknown } | null | undefined;
  applySettings: () => void;
  setPauseMusic: (on: boolean) => void;
  pauseSound: () => Parameters<typeof pauseCardFor>[2];
  pullThenNews: () => unknown;
}

export interface PageLifeDeps {
  storage: Storage_;
  player: ReturnType<typeof createPlayer>;
  log: ReturnType<typeof createDiscoveryLog>;
  haptics: ReturnType<typeof createHaptics>;
  zoomBy: (dir: number) => void;
  snapPhoto: (session: WalkSession) => void;
  getSession: () => Session;
  getIsTouch: () => boolean;
}
