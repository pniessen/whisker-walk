// Shapes for the online side of src/game/ (cloud save, colony, rooms, crossing, co-walk events).
// Type-only: no runtime effect. Imported from JSDoc as import('../types/gamenet.js').X.
import type * as THREE from 'three';
import type { WalkSession } from './session.js';
import type { EventMsg, PresenceProfile, StateMsg, Stray, Transport } from './net.js';
import type { ColonyPartner, ColonyTrade } from './save.js';

export type Cloud = ReturnType<typeof import('../cloud.js').createCloud>;
export type GetCloud = () => Cloud | null;
export type GetPsecret = () => string | null;
export type Progression = ReturnType<typeof import('../progression.js').createProgression>;
/** The cat's public profile push: resolves (never rejects), false when it failed. */
export type PushProfile = () => Promise<unknown>;

/** What a thrown RPC or room error may carry. */
export type RpcError = { code?: unknown; message?: unknown } | null | undefined;
/** An RPC's raw answer: the status word itself, or an object that carries it. */
export type RpcAnswer = string | { status?: unknown } | null | undefined;

// ---- cloudsync.js / catsync.js / onlinedelete.js / homebasecloud.js ----

/** A list of other players' ids (met, hidden). */
export interface IdList { all?(): unknown[]; has(id: string): boolean; add(id: string): unknown }

/** What goes up to the cloud save row. */
export interface CloudPayload {
  save: import('./save.js').State;
  savedAt: number;
  album?: unknown;
  cat?: { id: string };
  social?: { met: unknown[]; blocked: unknown[] };
}

/** previewLoad's `preview`, as confirmLoad takes it back. The payload is the cloud's, so untrusted. */
export interface CloudPreview {
  code: string;
  secret: string;
  payload: { save: import('./save.js').Untrusted; album?: import('./save.js').Untrusted; cat?: { id?: unknown }; social?: { met?: unknown; blocked?: unknown } };
}

/** The four values of the cat key (src/catkey.js snapshotKeyState). */
export interface KeyState { id?: string | null; secret?: string | null; code?: string | null; linkSecret?: string | null }

export type CatReason = 'open' | 'push' | 'pull';

/** The kept base (catsync.js readBase). */
export interface SyncBase {
  rev: number | null;
  pending: boolean;
  sig: string | null;
  base: object | null;
  at: number;
  pulledAt: number;
  code: string | null;
  sent: SentPush[];
}
export interface SentPush { rev: number; sig: string }

export type SaveStore = Pick<Storage, 'getItem' | 'setItem'>;
export interface CloudLink { code: string; secret: string }
/** A cloud payload read back: untrusted. */
export type CloudRead = import('./save.js').Untrusted;

export interface CatSyncDeps {
  tools: Parameters<typeof import('../catmerge.js').useSaveTools>[0] & {
    sanitizeSave: typeof import('../progression.js').sanitizeSave;
    note: typeof import('../diagnostics.js').note;
    saveIsNewer: typeof import('../saveformat.js').saveIsNewer;
    updateLine: typeof import('../saveformat.js').updateLine;
  };
  storage: SaveStore;
  getCloud: GetCloud;
  readLink: () => CloudLink | null;
  progression: Progression;
  compose: (opts: { album?: boolean }) => CloudPayload;
  atHome?: () => boolean;
  toast?: (line: string) => void;
  onApplied?: () => void;
  setStatus?: (word: string) => void;
  now?: () => number;
  timeoutMs?: number;
}

export interface OnlineDeleteDeps {
  MP: boolean;
  pid: string;
  getCloud: GetCloud;
  getPsecret: GetPsecret;
  sync: { deleteCloudSave(): Promise<string>; unlink(): void };
  progression: Progression;
}

export interface HomebaseCloudDeps {
  MP: boolean;
  pid: string;
  getCloud: GetCloud;
  getPsecret: GetPsecret;
  onlineAllowed: () => boolean;
  pushProfileNow: PushProfile;
  blockList: ReturnType<typeof import('../blocklist.js').createBlockList>;
}

// ---- colonysync.js ----

export interface ColonySyncDeps {
  MP: boolean;
  pid: string;
  getCloud: GetCloud;
  getPsecret: GetPsecret;
  pushProfileNow?: PushProfile;
  progression: Progression;
  onChange?: () => void;
  onTradesApplied?: (trades: ColonyTrade[]) => void;
}

// ---- rooms.js / roomaccess.js / lobby.js ----

export type RoomCall = 'coopRoomOpen' | 'coopRoomJoin' | 'coopRoomKick' | 'coopRoomLeave';
export type RoomCloud = Partial<Record<RoomCall, (...args: (string | null)[]) => Promise<{ status?: unknown; topic?: string } | null | undefined>>>;
export interface RoomApiDeps { getCloud: () => RoomCloud | null; pid: string; getPsecret: GetPsecret }

export interface ProfilePusherDeps { MP: boolean; pid: string; progression: Progression; getCloud: GetCloud; getPsecret: GetPsecret }

/** One roster member, as far as the lobby rules read it. */
export interface RosterEntry { playerId?: string; proto?: number }
/** A lobby event as the rules read it. */
export type LobbyEvent = { type?: string; id?: string; area?: string; dusk?: unknown; seed?: number } | null | undefined;
/** Somebody's Start. */
export interface Proposal { from: string; area: string; dusk: boolean; seed: number }

export interface RoomWalkOpts { duskMode: boolean; roomSeed: number; areaOverride?: string }

export interface RoomsDeps {
  MP: boolean;
  pid: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  progression: Progression;
  getCloud: GetCloud;
  getPsecret: GetPsecret;
  getSession: () => unknown;
  startWalk: (opts: RoomWalkOpts) => unknown;
  colonySync?: { status(): { mode: string }; pull(opts?: { freshPick?: boolean }): unknown };
  toast?: (text: string) => void;
  createTransport?: (() => Transport) | null;
  onlineAllowed?: () => boolean;
  getIsTouch?: () => boolean;
  prefetchArea?: (area: string) => void;
}

// ---- yarnshare.js ----

/** A co-walker's ball as last heard. */
export interface RemoteToy { ownerId?: string; pos: [number, number]; at: number }
/** The walk session as the yarn sharing reads it (its remoteToy may be null). */
export type YarnSession = Omit<WalkSession, 'remoteToy'> & { remoteToy?: RemoteToy | null };

// ---- denlive.js ----

export type DenMaterial = THREE.Material & { map?: THREE.Texture | null };
export type DenPiece = THREE.Object3D & { geometry?: THREE.BufferGeometry; material?: DenMaterial | DenMaterial[] };
export interface DenSession {
  areaData?: { furniture?: { place(spotId: string, itemId: string | null, opts: { prepare: (mesh: THREE.Object3D) => void }): { added?: THREE.Object3D | null; removed?: THREE.Object3D | null; removedPerches: unknown[] } } };
  decals?: { removeStatic?(piece: THREE.Object3D): void; addStatic?(piece: THREE.Object3D): void };
  perched?: unknown;
  cat?: THREE.Object3D | null;
}

// ---- crossing.js ----

/** The host's wait for the room's answers. */
export interface CrossRoom { haves: EventMsg[]; ready: boolean; failed: boolean; done: boolean; off: () => void }
/** The crossing card that is up (session.crossing; crossing.js is its one writer). */
export interface CrossState {
  to: string;
  name: string;
  via: string;
  kind: 'gate' | 'post';
  endsHere?: boolean;
  asking?: 'buy';
  shownAt?: number;
  going?: boolean;
  room?: CrossRoom;
}
export interface CrossNet {
  isHost?(): boolean;
  sendEvent(ev: object): void;
  onRoster?(fn: (roster: PresenceProfile[]) => void): () => void;
  onState?(fn: (msg: StateMsg) => void): () => void;
}
export type CrossSession = WalkSession & { net?: CrossNet | null };
/** The walk's gates, as the "Get it?" card's yes opens one. */
export interface CrossGates { setOpen?(via: string, open: boolean): void }
/** A card's question as interactions.js hands it over. */
export interface CrossAsk {
  post?: { id: string };
  end?: import('./net.js').GateEnd & { id: string };
  status?: import('./net.js').GateStatus;
  card?: (extras: ReturnType<typeof import('../bordercross.js').crossExtras>) => string;
}
export type WalkOnAnswer = NonNullable<WalkSession['walkOnAnswer']>;

// ---- netevents.js ----

export interface NetEventsDeps {
  MP: boolean;
  getCloud: GetCloud;
  getPsecret: GetPsecret;
  log: ReturnType<typeof import('../discoveries.js').createDiscoveryLog>;
  hud: ReturnType<typeof import('../ui/hud.js').createHud>;
  audio: import('./net.js').AudioApi;
  samples: ReturnType<typeof import('../samples.js').createSamples>;
  catVoice: (pitch?: number) => void;
  applyGoalResult: (s: WalkSession, result: unknown) => void;
  getPartner?: () => ColonyPartner | null | undefined;
  onBorderCross?: (s: WalkSession, ev: EventMsg) => void;
  onWalkOn?: (s: WalkSession, ev: EventMsg) => void;
  onWalkOnAsk?: (s: WalkSession, ev: EventMsg) => void;
  onWalkOnHave?: (s: WalkSession, ev: EventMsg) => void;
  metPlayers?: { add(id: string): unknown } | null;
}

/** A visitor or patrol warrior a fight holds still (intruders, rival.foe). */
export interface HeldFoe {
  current?(): { visit: unknown; member: { name: string } } | null;
  hold(visit: unknown, holder: string, at: { x: number; z: number }): void;
  release(visit: unknown, holder: string): void;
}

type ListedProp = { id: string; kind: string; group: THREE.Object3D };

/** The walk session as a co-walker's events touch it. */
export type NetSession = WalkSession & {
  tippables: { list: ListedProp[]; tipById(id: string): unknown };
  knockables?: { list: ListedProp[]; knockById(id: string): unknown };
  secrets: { list: { key: string; group: THREE.Object3D }[] };
  scent: { digById(id: string): { id: string; x: number; z: number } | null | undefined };
  collectibleMeshes: Map<string, THREE.Object3D>;
  areaData: { collectibles: { id: string; x: number; z: number; label: string }[] };
  critters: { reactToMeow(pos: THREE.Vector3): unknown };
  farm?: { reactToMeow(pos: THREE.Vector3): unknown };
  duetWindow?: { withId: string; until: number } | null;
  batReady?: boolean;
  tagChain?: ReturnType<typeof import('../verbs.js').tagState> | null;
  goals?: { noteDuoRemote(goalId: string): unknown };
  areaLife?: { credit?(ev: object): unknown };
  job?: { credit?(step: { job: string; step: number; two?: boolean }): unknown } | null;
  intruders?: HeldFoe & { flee(visit: unknown): void };
  rival?: { foe?: HeldFoe | null };
  clanFight?: { hideChallengeFor?(visit: unknown): unknown; chasedOffTogether?(visit: unknown, name: string): unknown };
  clanCats?: { list?: ClanBuddyCat[]; startBuddy(cat: ClanBuddyCat, group: THREE.Object3D, opts: { remote: boolean }): unknown; endBuddy(cat: ClanBuddyCat): unknown };
  carry?: {
    items?: { list: { id: string; gone?: boolean }[]; hold(id: string, on: THREE.Object3D): unknown; placeAt(id: string, x: number, z: number): unknown };
    mouth?: { dropped?: Map<string, unknown> };
    onDeck?(x: number, z: number): boolean;
  };
  market?: { remotePick(remote: WalkSession['remotes']['list'][number], itemId: string): unknown };
  strayCats?: { strays?: Stray[] };
};

export interface ClanBuddyCat { id: string; buddy?: { target: unknown; attached?: boolean } | null }

/** A co-walker as takeHeldItemsWithRemotes reads one. */
export interface HeldRemote { playerId?: string; petName?: string; breed?: string; group: THREE.Object3D }
/** The walk's remote cats: the three calls it wraps. */
export interface HeldRemotes {
  list: HeldRemote[];
  upsert(...args: unknown[]): unknown;
  remove(...args: unknown[]): unknown;
  update(...args: unknown[]): unknown;
}
export interface HeldItems {
  list: { id: string; holder?: unknown; gone?: boolean }[];
  take(id: string): unknown;
  hold(id: string, on: THREE.Object3D): unknown;
}
