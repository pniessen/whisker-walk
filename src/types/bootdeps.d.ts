// What main.js hands the boot factories in src/boot/.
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
import type { createAudio } from '../audio.js';
import type { createSamples } from '../samples.js';
import type { createHud } from '../ui/hud.js';
import type { createGamepad } from '../gamepad.js';
import type { createPerfHud } from '../ui/perfhud.js';
import type { createTouchUI } from '../ui/touchui.js';
import type { createTips } from '../game/tips.js';
import type { createInteractions } from '../game/interactions.js';
import type { createAvatarUpdater } from '../game/avatar.js';
import type { createSessionStore } from '../game/session.js';
import type { createComposerRig } from '../game/composer.js';
import type { createColonySync } from '../game/colonysync.js';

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
  beginDenWalk?: () => unknown;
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

export interface WalkFrameDeps {
  sessionStore: ReturnType<typeof createSessionStore<WalkSession>>;
  audio: ReturnType<typeof createAudio>;
  camera: import('three').PerspectiveCamera;
  clock: import('three').Clock;
  findCard: ReturnType<typeof createFindCard>;
  gamepad: ReturnType<typeof createGamepad>;
  hud: ReturnType<typeof createHud>;
  log: ReturnType<typeof createDiscoveryLog>;
  noteWalk: () => void;
  perfHud: ReturnType<typeof createPerfHud>;
  player: ReturnType<typeof createPlayer>;
  progression: ReturnType<typeof createProgression>;
  qualityAdapter: ReturnType<typeof createQualityAdapter>;
  renderFrame: () => void;
  tickCarryRain: ReturnType<typeof createInteractions>['tickCarryRain'];
  tips: ReturnType<typeof createTips>;
  touchUI: ReturnType<typeof createTouchUI>;
  updateAvatar: ReturnType<typeof createAvatarUpdater>['updateAvatar'];
  updateInteractions: ReturnType<typeof createInteractions>['updateInteractions'];
  updateMoments: ReturnType<typeof createAvatarUpdater>['updateMoments'];
  getIsTouch: () => boolean;
  getPerfLog: () => ReturnType<typeof startPerfLog> | null;
}

export interface FrameLoopDeps {
  renderer: import('three').WebGLRenderer;
  canvas: HTMLCanvasElement;
  overlay: HTMLElement;
  storage: Storage_;
  player: ReturnType<typeof createPlayer>;
  perfHud: ReturnType<typeof createPerfHud>;
  endWalk: () => void;
  noteWalk: () => void;
  getSession: () => Session;
  dropSession: () => void;
  getIsTouch: () => boolean;
}

export interface ColonyNewsDeps {
  progression: ReturnType<typeof createProgression>;
  homebase: ReturnType<typeof createHomeBase>;
  colonySync: ReturnType<typeof createColonySync>;
  pid: string;
  resuming: boolean;
  visit: import('./save.js').VisitResult | { visits: import('./save.js').VisitResult['visits']; milestone: null };
  getSession: () => Session;
}

export interface TvWiringDeps {
  settings: ReturnType<typeof createSettings>;
  hud: ReturnType<typeof createHud>;
  gamepad: ReturnType<typeof createGamepad>;
  homeClear: () => boolean;
  getHomebase: () => ReturnType<typeof createHomeBase>;
}

export interface CatVoiceDeps {
  getSession: () => Session;
  samples: ReturnType<typeof createSamples>;
  audio: ReturnType<typeof createAudio>;
}

export interface ResizeDeps {
  camera: import('three').PerspectiveCamera;
  renderer: import('three').WebGLRenderer;
  composerRig: ReturnType<typeof createComposerRig>;
}

export interface BusHapticsDeps {
  haptics: ReturnType<typeof createHaptics>;
  progression: ReturnType<typeof createProgression>;
  log: ReturnType<typeof createDiscoveryLog>;
  getSession: () => Session;
}
