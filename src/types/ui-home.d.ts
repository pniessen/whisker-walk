// What the home base (src/ui/homebase.js) is handed, and the small shapes it and its neighbours pass around. Types only.
import type { createProgression } from '../progression.js';
import type { createAlbum } from '../album.js';
import type { createSettings } from '../settings.js';
import type { createRooms } from '../game/rooms.js';
import type { createCloudSync, createCloudToast } from '../game/cloudsync.js';
import type { createHomebaseCloud } from '../game/homebasecloud.js';
import type { createColonySync } from '../game/colonysync.js';
import type { createOnlineDelete } from '../game/onlinedelete.js';
import type { createNearby } from '../game/nearby.js';
import type { deviceMetPlayers } from '../metplayers.js';

export interface HomeBaseDeps {
  players?: { raw: Storage; saveKey: string } | null;
  progression: ReturnType<typeof createProgression>;
  album: ReturnType<typeof createAlbum>;
  onStartWalk: (opts: { duskMode: boolean }) => unknown;
  rooms: ReturnType<typeof createRooms>['rooms'];
  sync: ReturnType<typeof createCloudSync>['sync'];
  onlineDelete?: ReturnType<typeof createOnlineDelete> | null;
  cloud: ReturnType<typeof createHomebaseCloud>;
  settings: ReturnType<typeof createSettings>;
  onSettingsChange?: () => void;
  onTvChange?: ((on: boolean) => void) | null;
  onVisitDen?: () => unknown;
  onOpenDen?: ((o: { onWalkIn: () => void }) => void) | null;
  colonySync?: ReturnType<typeof createColonySync> | null;
  myId: string;
  toast?: ReturnType<typeof createCloudToast>;
  onCelebrate?: () => void;
  onBirthdaySong?: () => unknown;
  onAudioWake?: () => void;
  onCardsClosed?: () => void;
  haptics?: boolean;
  nearby?: ReturnType<typeof createNearby> | null;
  metPlayers?: ReturnType<typeof deviceMetPlayers> | null;
  getIsTouch?: () => boolean;
  reload?: () => unknown;
  family?: { tryCode: (normalized: string) => Promise<'no' | 'unlocked' | 'unsupported'> } | null;
  onWordsChange?: (() => void) | null;
  onMapSound?: ((kind: string) => void) | null;
}

/** One cat in a room's list. */
export interface RosterEntry { playerId?: string; petName?: string }
/** What a pairing or trade step answers. */
export interface StepResult { ok: boolean; status: string }
/** showNotice's extras (a step card). */
export interface NoticeOpts { title?: string; ok?: string; celebrate?: boolean; onClose?: () => void }
/** A friendships_of row and a profiles_by_ids / find_by_friend_code row: another device's words, so escape them. */
export interface FriendshipRow { a_id: string; b_id: string; greets: number }
export interface ProfileRow { player_id: string; pet_name?: string; breed?: string; last_seen: string }
/** A kept photo as the Album sheet reads it (album.js; a local load is not sanitized, so escape every field). */
export interface AlbumPhoto { label: string; area: string; date?: string; thumb: string }
/** What the perf readout reads of a walk (src/ui/perfhud.js). */
export interface PerfSession {
  scene: import('three').Object3D;
  tier?: { name?: string; label?: string; shadowMapSize?: number; normalMaps?: boolean };
  useComposer?: boolean;
  strayCats?: unknown;
}
/** The values one refresh of the perf readout draws. */
export interface PerfSnapshot {
  fps: number; frameMs: number; worstMs: number; workMs: number;
  tierName: string; quality: unknown; coarse: boolean;
  shadowMapSize: number; postFx: boolean; normalMaps: boolean;
  pixelRatio: number; bufferW: number; bufferH: number; strays: number; bare: boolean;
  adapt: string; device: string; build: string;
  frame: ReturnType<typeof import('../render/perfstats.js').createRenderCounter>['frame'];
}
/** The failure record's rows: this load's (diagnostics.js) and earlier loads' (crashlog.js). */
export interface DiagEntry { kind: string; message: string; source?: string; line?: number; count: number; time: number }
export interface EarlierEntry { kind: string; msg: string; file?: string; line?: number; count: number }
export interface MemoryReading { geometries: number; textures: number; programs: number }
export interface PerfDiagnostics { version: number; memory: () => MemoryReading[]; entries: () => DiagEntry[]; total: number; earlier?: () => EarlierEntry[] }
/** A milestone visit's celebration (progression.recordVisit's milestone). */
export interface VisitMilestone { visit: number; style: string; prize: { id: string; name?: string; isNew?: boolean } }
/** Where style C hangs: the cat's stage element, or a function giving its box. */
export type CelebrationAnchor = Element | (() => DOMRect | null | undefined) | null | undefined;
/** What the touch controls call back (src/ui/touchui.js). */
export interface TouchCallbacks {
  onMove: (vec: { x: number; z: number; mag: number } | null) => void;
  onOrbit: (dx: number, dy: number) => void;
  onAction: (name: string) => void;
  onZoom?: (dir: number) => void;
  onKick?: (on: boolean) => void;
}

/** The options and fixed helpers every part of the home screen reads (homebase.js's P). */
export interface HomeP extends Omit<HomeBaseDeps, 'haptics'> {
  players: { raw: Storage; saveKey: string } | null;
  onTvChange: ((on: boolean) => void) | null;
  onOpenDen: ((o: { onWalkIn: () => void }) => void) | null;
  onlineDelete: ReturnType<typeof createOnlineDelete> | null;
  nearby: ReturnType<typeof createNearby> | null;
  metPlayers: ReturnType<typeof deviceMetPlayers> | null;
  getIsTouch: () => boolean;
  reload: () => unknown;
  family: { tryCode: (normalized: string) => Promise<'no' | 'unlocked' | 'unsupported'> } | null;
  onWordsChange: (() => void) | null;
  onMapSound: ((kind: string) => void) | null;
  canBuzz: boolean;
  met: () => ReturnType<typeof deviceMetPlayers>;
  root: HTMLElement;
  reducedNow: () => boolean;
  homeVisible: () => boolean;
}

type State = import('./save.js').State;
type RoomState = ReturnType<ReturnType<typeof createRooms>['rooms']['getState']>;
/** The cloud sheet's state, drawn and changed by catlogin.js. */
export interface CloudSheetState { busy: boolean; error: string | null | undefined; status: string | null; preview: unknown; bringing: { name: string } | null; bringOpen?: boolean; hopEntry?: boolean; moreOpen?: boolean }

/** The table the home screen's parts add their functions to (H), so one part reaches another. */
export interface HomeShared {
  // homeflair.js
  party: ReturnType<typeof import('../ui/party.js').createHomeParty>;
  partyOn: () => boolean;
  playBirthdaySong: () => void;
  armSong: () => void;
  syncParty: () => void;
  syncFlair: () => void;
  // homecolony.js
  settingsAdv: ReturnType<typeof import('../settingsadvanced.js').createSettingsAdvanced>;
  playerPetNames: Map<string, string>;
  noteRoomArrivals: () => void;
  kitNow: () => NonNullable<typeof import('../ui/sheetseam.js').sheets.kit>;
  renderWalkTogether: () => string;
  nearbyCodeLine: (code: string) => string;
  nearbyRowsHtml: () => string;
  renderFriendCode: () => string;
  renderPlayerPets: () => string;
  renderStrayFriends: () => string;
  wantPlayerPets: () => void;
  loadPlayerPets: () => Promise<void>;
  syncPairingPoll: () => void;
  noteColonyPairing: (status: import('./net.js').PairingStatus) => void;
  runPairing: (step: () => Promise<StepResult>, afterOk?: (res: StepResult) => void) => Promise<void>;
  runTrade: (step: () => Promise<StepResult>) => Promise<void>;
  // homecloudsheets.js
  cl: CloudSheetState;
  bringHere: () => void;
  passportHtml: (s: State) => string;
  roleUi: { page: number };
  renderRole: () => string;
  showRoleStep: () => boolean;
  catApi: import('./ui-dressing.js').CatLoginApi;
  loadCatlogin: () => Promise<typeof import('../ui/catlogin.js') | null>;
  renderSync: () => string;
  onlineDeleteBlocked: () => string | null;
  // homesettingsview.js
  renderControls: () => string;
  openFresh: (back: boolean) => Promise<unknown>;
  playerList: () => ReturnType<typeof import('../players.js').listPlayers>;
  switchPlayerTo: (id: string) => void;
  // homecards.js
  utcToday: () => string;
  closeNews: (markSeen: boolean) => void;
  showNews: (html: unknown, seen?: object | null) => boolean;
  closeNotice: (seen?: boolean) => void;
  showNotice: (text: unknown, opts?: NoticeOpts) => boolean;
  confirmCard: ReturnType<typeof import('../ui/confirmcard.js').createConfirmCard>;
  // homenearby.js
  removeNearbyCard: () => void;
  syncNearbyCard: () => void;
  needName: (why?: string) => void;
  joinNearby: (code: string, btn: (HTMLElement & { disabled?: boolean }) | null) => Promise<void>;
  syncNearby: () => void;
  // homemoments.js
  momentStore: () => Storage | null;
  closeClanMoment: (seen: boolean) => void;
  showMovedNotice: () => boolean;
  showClanMoment: (opts?: { force?: boolean }) => boolean;
  celebration: ReturnType<typeof import('../ui/visitcelebration.js').createVisitCelebration>;
  visitOpen: () => boolean;
  syncCelebration: () => void;
  heroStage: () => Element | null;
  closeWelcome: () => void;
  showVisit: (result: { milestone?: { prize?: { id: string } }; visits?: unknown } | null | undefined, opts?: { onClosed?: ((reason?: string) => void) | null }) => unknown;
  // homenav.js
  walkDoor: ReturnType<typeof import('../ui/walkmaphook.js').createWalkMapDoor>;
  dropMapPan: () => void;
  attachWorldMap: (s: State) => void;
  revealMapCard: () => void;
  ensureDressing: () => ReturnType<typeof import('../ui/dressingroomview.js').createDressingRoom>;
  availableSheets: () => string[];
  openDen: () => void;
  haveCatHtml: (roomState: RoomState) => string;
  haveCat: () => void;
  startAs: () => string | null;
  startRowHtml: (roomState: RoomState) => string;
  setSheet: (id: string | null) => void;
  sheetBack: () => void;
  depth: () => number;
  back: () => boolean;
  // homemenu.js
  syncMapHint: () => void;
  renderSheetBody: (id: string, s: State, colonyStatus: import('./net.js').PairingStatus, roomState: RoomState) => string;
  // homerender.js
  render: () => void;
  noteDenVisit: () => void;
  ownTap: (e: import('./domevent.js').TargetEvent<PointerEvent>) => boolean;
  dropStoryCard: () => void;
  pickClan: (id: string) => void;
}

/** What each part's factory is handed. */
export interface HomeCtx { P: HomeP; H: HomeShared; S: ReturnType<typeof import('../ui/homebasestate.js').createHomeState> }
/** What the tap and form handlers read: the options, the shared functions and the state, in one. */
export type HomeHandlerCtx = HomeP & HomeShared & Pick<HomeCtx, 'S'>;
