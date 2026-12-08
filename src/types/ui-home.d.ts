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
