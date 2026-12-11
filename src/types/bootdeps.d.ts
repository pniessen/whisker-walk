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
import type { pauseCardFor, pauseSoundOf } from '../game/walk.js';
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
import type { createMusic } from '../music.js';
import type { createButtonUses } from '../ui/buttonwords.js';
import type { createCloudSync } from '../game/cloudsync.js';
import type { createRooms } from '../game/rooms.js';
import type { createAreaLoader } from '../game/areaload.js';
import type { createAlbum } from '../album.js';
import type { createBlockList } from '../blocklist.js';
import type { createCatVoice } from '../boot/wiring.js';
import type { setUpRenderer } from '../boot/rendersetup.js';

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
  clock: import('three').Timer;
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

type CloudSync_ = ReturnType<typeof createCloudSync>;
type Player_ = ReturnType<typeof createPlayer>;
type Settings_ = ReturnType<typeof createSettings>;
type Hud_ = ReturnType<typeof createHud>;
type Audio_ = ReturnType<typeof createAudio>;
type Progression_ = ReturnType<typeof createProgression>;
type Log_ = ReturnType<typeof createDiscoveryLog>;

export interface ControlsDeps {
  settings: Settings_;
  player: Player_;
  hud: Hud_;
  storage: Storage_;
  overlay: HTMLElement;
  getSession: () => Session;
  getDenShop: () => ReturnType<typeof createLazyDenShop>;
  getHomebase: () => ReturnType<typeof createHomeBase>;
  handleTouchAction: (name: string) => void;
  padBack: () => boolean | void;
  padHintsOn: (i: import('./padglue.js').PadInfo) => void;
  tvOffer: () => void;
}

// A thunk for something init() makes later: called only once init() has returned.
type Thunk = Function;

export interface SystemsDeps {
  MP: boolean;
  pid: string;
  storage: Storage_;
  getCloud: CloudSync_['getCloud'];
  getPsecret: CloudSync_['getPsecret'];
  log: Log_;
  hud: Hud_;
  audio: Audio_;
  samples: ReturnType<typeof createSamples>;
  catVoice: ReturnType<typeof createCatVoice>;
  progression: Progression_;
  settings: Settings_;
  cloudToast: (msg: string) => void;
  renderer: import('three').WebGLRenderer;
  camera: import('three').PerspectiveCamera;
  player: Player_;
  album: ReturnType<typeof createAlbum>;
  sessionStore: ReturnType<typeof createSessionStore<WalkSession>>;
  sync: CloudSync_['sync'];
  onlineAllowed: CloudSync_['onlineAllowed'];
  togetherAllowed: CloudSync_['togetherAllowed'];
  getIsTouch: () => boolean;
  getCrossing: () => ReturnType<typeof createCrossing> | null;
  getHomebase: () => ReturnType<typeof createHomeBase>;
  applyGoalResult: Thunk;
  noteGoal: Thunk;
  renderFrame: () => void;
  startWalkWhenReady: Thunk;
  resumeWalk: () => void;
}

export interface LifecycleDeps {
  MP: boolean;
  pid: string;
  coarse: boolean;
  envMap: ReturnType<typeof setUpRenderer>;
  overlay: HTMLElement;
  blockList: ReturnType<typeof createBlockList>;
  renderer: import('three').WebGLRenderer;
  camera: import('three').PerspectiveCamera;
  composerRig: ReturnType<typeof createComposerRig>;
  player: Player_;
  progression: Progression_;
  settings: Settings_;
  hud: Hud_;
  audio: Audio_;
  music: ReturnType<typeof createMusic>;
  log: Log_;
  touchUI: ReturnType<typeof createTouchUI>;
  catVoice: ReturnType<typeof createCatVoice>;
  haptics: ReturnType<typeof createHaptics>;
  album: ReturnType<typeof createAlbum>;
  getCloud: CloudSync_['getCloud'];
  sessionStore: ReturnType<typeof createSessionStore<WalkSession>>;
  getIsTouch: () => boolean;
  getHomebase: () => ReturnType<typeof createHomeBase>;
  getPendingRoom: ReturnType<typeof createRooms>['getPendingRoom'];
  clearPendingRoom: ReturnType<typeof createRooms>['clearPendingRoom'];
  pushProfileNow: ReturnType<typeof createRooms>['pushProfileNow'];
  startRoomTogether: ReturnType<typeof createRooms>['startRoomTogether'];
  awardStrayGreet: ReturnType<typeof createInteractions>['awardStrayGreet'];
  applyRemoteEvent: Thunk;
  colonySync: ReturnType<typeof createColonySync>;
  qualityAdapter: ReturnType<typeof createQualityAdapter>;
  denShop: ReturnType<typeof createLazyDenShop>;
  endClanPatrol: ReturnType<typeof createInteractions>['endClanPatrol'];
  rooms: ReturnType<typeof createRooms>['rooms'];
  tips: ReturnType<typeof createTips>;
  storage: Storage_;
  buttonUses: ReturnType<typeof createButtonUses>;
  areas: ReturnType<typeof createAreaLoader>;
  cloudToast: (msg: string) => void;
  sync: CloudSync_['sync'];
  handleTouchAction: (name: string) => void;
  resumeWalk: () => void;
  pauseSound: () => ReturnType<typeof pauseSoundOf>;
}

export interface GuidanceDeps {
  settings: Settings_;
  player: Player_;
  progression: Progression_;
  hud: Hud_;
  audio: Audio_;
  touchUI: ReturnType<typeof createTouchUI>;
  camera: import('three').PerspectiveCamera;
  overlay: HTMLElement;
  getSession: () => Session;
  getIsTouch: () => boolean;
  canFeedStray: ReturnType<typeof createInteractions>['canFeedStray'];
}
