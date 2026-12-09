// Shapes for the networking, diagnostics, gate-crossing, stray-cat, colony-panel and audio modules.
// Type-only: no runtime effect. Imported from JSDoc as import('./types/net.js').X.

// ---- rooms / presence / messages (net.js) ----

/** What a cat publishes into the room's presence (its profile). Extra fields ride along. */
export interface PresenceProfile {
  playerId: string;
  walkOn?: number;
  [field: string]: any;
}

/** A state broadcast: ~8 Hz, pos is [x, z]. */
export interface StateMsg {
  v: 1;
  id: string;
  pos: [number, number];
  yaw: number;
  pose: string;
  speed: number;
  area?: string;
  [field: string]: any;
}

/** A world event broadcast (meow, walk-on, border-cross...). `type` picks the rest. */
export interface EventMsg {
  v: 1;
  id: string;
  type: string;
  from?: string;
  to?: string;
  via?: string;
  seed?: number;
  ok?: boolean;
  [field: string]: any;
}

/** A canned-phrase chat message. */
export interface ChatMsg {
  v: 1;
  id: string;
  phraseId: string;
  [field: string]: any;
}

export type BroadcastKind = 'state' | 'event' | 'chat';
export type BroadcastPayload = StateMsg | EventMsg | ChatMsg;

export interface RateLimit { burst: number; perSec: number }
export interface RateLimits { state: RateLimit; meow: RateLimit; event: RateLimit; chat: RateLimit }

export interface TokenBucket {
  take(key: string): boolean;
  forget(key: string): void;
}

/** What createNet hands a transport's join(). */
export interface TransportHandlers {
  onRoster(list: PresenceProfile[]): void;
  onBroadcast(kind: string, payload: any): void;
  /** The host sent this cat away (private rooms). */
  onRemoved?(): void;
}

export interface JoinResult { ok: boolean; roster: PresenceProfile[] }

export interface Transport {
  join(code: string, profile: PresenceProfile, handlers: TransportHandlers): Promise<JoinResult | undefined>;
  updateProfile?(profile: PresenceProfile): Promise<void>;
  send(kind: string, payload: any): void;
  /** The host registers a new room's code with the server before joining it. Absent when there is no server. */
  open?(code: string): Promise<RoomAccess>;
  /** The host sends a cat away; true when it went through. */
  kick?(targetId: string): Promise<boolean>;
  leave(): Promise<void>;
}

/** What a private room asks of the server (src/cloud.js's coop_room_* RPCs, through game/rooms.js). */
export interface RoomAccess { ok: boolean; status: string; topic?: string }
export interface RoomApi {
  open(code: string): Promise<RoomAccess>;
  join(code: string): Promise<RoomAccess>;
  kick(code: string, targetId: string): Promise<RoomAccess>;
  leave(code: string): Promise<unknown>;
}

export interface NetOptions { now?: () => number }

export interface Net {
  join(roomCode: string, profile: PresenceProfile): Promise<{ ok: boolean; roster: PresenceProfile[] }>;
  leave(): Promise<void>;
  updateProfile(profile: PresenceProfile): Promise<void>;
  /** The host sends a cat away; false when it did not go through. */
  kick(targetId: string): Promise<boolean>;
  sendState(state: StateMsg): void;
  sendEvent(event: EventMsg): void;
  sendChat(msg: ChatMsg): void;
  onState(fn: (msg: StateMsg) => void): () => void;
  onEvent(fn: (msg: EventMsg) => void): () => void;
  onChat(fn: (msg: ChatMsg) => void): () => void;
  onRoster(fn: (roster: PresenceProfile[]) => void): () => void;
  onSameCat(fn: () => void): () => void;
  /** This device was sent away by the host. */
  onRemoved(fn: () => void): () => void;
  isHost(): boolean;
}

export interface FakeHub { transport(): Transport }

// ---- diagnostics.js ----

export interface DiagWhere { source?: string; line?: number; tag?: string }

export interface DiagEntry {
  time: number;
  kind: string;
  message: string;
  source: string;
  line: number;
  count: number;
}

export interface DiagMemoryReading { time: number; geometries: number; textures: number; programs: number }

/** A renderer's `info`, as far as the diagnostics read it. */
export interface RendererInfo {
  memory?: { geometries?: number; textures?: number };
  programs?: unknown[] | null;
}

export type DiagSink = (entry: DiagEntry) => void;

export interface DiagnosticsOptions { capacity?: number; now?: () => number; /** the reports' tap times (src/telemetry.js) */ clock?: () => number }

export interface Diagnostics {
  note(kind?: string, err?: unknown, where?: DiagWhere): DiagEntry | null;
  noteMemory(info?: RendererInfo | null): void;
  crumb(name: unknown): void;
  crumbs(): string[];
  /** One play or speed event for the reports (src/telemetry.js): a content id or a small object of ids and numbers. */
  track(name: string, detail?: unknown): void;
  /** The reports' tap: gets every track(), crumb and note kind, with the time; the ones made before it was set first. */
  setTap(fn: DiagTap | null | undefined): void;
  setSink(fn: DiagSink | null | undefined): void;
  setEarlier(list: DiagEntry[]): void;
  earlier(): DiagEntry[];
  entries(): DiagEntry[];
  memory(): DiagMemoryReading[];
  readonly total: number;
  readonly version: number;
  clear(): void;
}

export type DiagTap = (name: string, detail: unknown, at: number) => void;

/** Anything with addEventListener (window in the game). */
export interface ErrorTarget {
  addEventListener(type: string, listener: (e: any) => void): void;
}

// ---- gatecross.js ----

export type GateKind = 'go' | 'buy' | 'short' | 'shut';

export interface GateStatus {
  kind: GateKind;
  to: string;
  name: string;
  price: number;
  need: number;
  line: string;
}

/** One gate end (or a border post): where it leads, plus whatever else the record carries. */
export interface GateEnd { id?: string; to: string; [field: string]: any }

export interface GatePromptOptions { inRoom?: boolean; isHost?: boolean }
export interface GatePrompt { text: string; kind: 'gate' | 'gate-info' | 'gate-buy' }

export interface GateOffer { name: string; price: number; points: number }

/** The walk's teleport-gate lookup (src/teleport.js). */
export interface TeleportLookup {
  ends(areaId: string): GateEnd[];
  areaOf(id: string): string | null | undefined;
}

export type WalkOnMove = 'set' | 'take' | 'override';

export interface WalkRoomContext {
  areaId?: string;
  selfId?: string | number;
  remoteIds?: Array<string | number>;
  catalog?: any;
  roomSeed?: number;
  tele?: TeleportLookup | null;
}

export interface ViaPlan {
  via: string;
  from: string;
  to: string;
  arrive: { x: number; z: number; yaw: number } | null;
}

export interface WalkOnDecision { via: string; to: string; seed: number }
export interface WalkOnAskReply { via: string; to: string | null }
export type WalkOnHaveVerdict =
  | { kind: 'no'; id: string | number }
  | { kind: 'go' }
  | { kind: 'wait'; waiting: Array<string | number> };

// ---- straycats.js ----

export type StrayPersonality = 'shy' | 'playful' | 'bold';
export type StrayState = 'idle' | 'wander' | 'greet' | 'cross';

/** A stray as createStrayCats builds it (and as the interactions read and write it). */
export interface Stray {
  id: string;
  homeId?: string | null;
  breed: string;
  name: string;
  personality: StrayPersonality;
  group: import('three').Group;
  tag: import('three').Object3D | null;
  cross: boolean;
  colony: boolean;
  wanderer: boolean;
  wanderRng: () => number;
  home: import('three').Vector3;
  roam: number | null;
  stand: any;
  target: import('three').Vector3 | null;
  state: StrayState;
  pose: string;
  timer: number;
  greeted: boolean;
  scurry: number;
  scurryDir: import('three').Vector3 | null;
  batCooldown: number;
  stuck?: number;
  lead?: StrayLead | null;
  [field: string]: any;
}

export type StrayLead = (stray: Stray, dt: number, catPos: any, holdSpot: (s: Stray, p: { x: number; z: number }) => { x: number; z: number }) => { pose?: string; speed?: number } | null | undefined;

export interface StrayNearestOptions {
  ungreetedOnly?: boolean;
  crossOnly?: boolean;
  excludeCross?: boolean;
  promptable?: boolean;
  where?: ((s: Stray) => boolean) | null;
}

/** A home (Gorge part 3, Snowville) as the caller gives it. */
export interface StrayHome {
  x: number;
  z: number;
  roam?: number;
  onlyOn?: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  name?: string;
  coat?: any;
  id?: string;
}

/** A legendary or wandering extra, with its own rng. */
export interface StrayExtra {
  name: string;
  rng: () => number;
  wanderer?: boolean;
  spot?: { x: number; z: number } | null;
}

/** A colony cat to cast: a stored spot (and what it wears). */
export interface StrayColonyCat {
  name: string;
  x: number;
  z: number;
  wear?: { slot: string; id: string } | null;
  [field: string]: any;
}

export interface StrayOptions {
  grudges?: string[];
  roomSeed?: number;
  colonyCats?: StrayColonyCat[];
  excludeNames?: string[];
  extras?: StrayExtra[];
  reducedMotion?: boolean;
  collarFor?: (name: string) => string | null | undefined;
  colonyAvoid?: any[];
  ground?: any;
  homes?: StrayHome[];
}

export interface StrayUpdateOptions {
  catSpeed?: number;
  stalking?: boolean;
  toy?: any;
}

export interface StrayCats {
  strays: Stray[];
  setCalm(v: unknown): void;
  pickGuide(): Stray | null;
  standAt(stray: Stray, x: number, z: number, yaw?: number): boolean;
  setLead(stray: Stray, fn: StrayLead | null): boolean;
  nearest(pos: import('three').Vector3, maxDist: number, opts?: StrayNearestOptions): Stray | null;
  greet(stray: Stray, fromPos: { x: number; z: number }): void;
  turnHostile(stray: Stray, fromPos: import('three').Vector3): void;
  forgive(stray: Stray, fromPos?: { x: number; z: number } | null): void;
  dispose(): void;
  reactToMeow(pos: import('three').Vector3, opts?: { far?: boolean }): number;
  update(dt: number, t: number, catPos: import('three').Vector3 | null | undefined, opts?: StrayUpdateOptions): void;
}

// ---- ui/colonypanel.js ----

/** colonySync.status(): the pairing state the panel reads. */
export interface PairingStatus {
  mode: string;
  invite?: any;
  joining?: any;
  lastError?: any;
  [field: string]: any;
}

export interface PairingUi { busy?: boolean; error?: string | null; hasPetName?: boolean; code?: string }
export interface PairingPollOptions { tab?: string | null; visible?: boolean; inWalk?: boolean }
export interface ConfirmClickInput { confirmId?: number | null; id?: number; shownAt?: number; now?: number; detail?: number }

export interface TradesUi { give?: string | null; want?: string | null; confirmId?: number | null; busy?: boolean; error?: string | null }

/** rooms.getState(): null outside a room. */
export interface RoomState {
  code?: string;
  roster?: any[];
  isHost?: boolean;
  pair?: boolean;
  starting?: boolean;
}

/** renderColonyHtml's input bag; the colony is read defensively, so any part may be missing. */
export interface ColonyPanelInput {
  colony?: Partial<import('./save.js').Colony> | null;
  me?: string;
  members?: number;
  now?: number;
  status?: PairingStatus | null;
  owned?: string[];
  catalog?: any;
  pairing?: PairingUi;
  trades?: TradesUi;
  clanRoles?: any;
  clanName?: string;
  alliesName?: string;
  edition?: any;
  /** the stray whose card is open (its stored name), or null */
  openCat?: string | null;
}

export interface TradesPanelInput {
  colony?: Partial<import('./save.js').Colony> | null;
  me?: string;
  owned?: string[];
  catalog?: any;
  state?: TradesUi;
}

export interface PartnerWalkInput {
  status?: PairingStatus | null;
  colony?: Partial<import('./save.js').Colony> | null;
  room?: RoomState | null;
}

export interface NewsLines { lines?: string[]; any?: boolean }

// ---- audio.js ----

export interface MeowParams {
  dur: number;
  f: number[];
  peakAt: number;
  f1: number[];
  f2: number[];
  vib: number;
  vd: number;
  breath: number;
  amp: number;
}

export interface MeowParamOptions { volume?: number; pitch?: number; rate?: number; gain?: number }

/** createAudio's option bag. */
export interface AudioOptions { contextFactory?: () => any }

/** A cat's own voice: multipliers on pitch, speed and loudness. */
export interface MeowVoice { pitch?: number; rate?: number; gain?: number }

export interface AmbientMix { high?: number; cave?: number }
export interface AmbientLayer { stop(): void; mix?(m: AmbientMix): void }
export interface AmbientOptions { dusk?: boolean; rain?: boolean }
export interface PlayBufferOptions { rate?: number; volume?: number }
export interface TuneNote { freq: number; at: number; [field: string]: any }

export interface AudioApi {
  getContext(): any;
  getMaster(): any;
  playBuffer(audioBuffer: any, opts?: PlayBufferOptions): void;
  setMuted(v: unknown): void;
  isMuted(): boolean;
  setVolume(v: number): void;
  cluck(volume?: number, pitch?: number): void;
  crow(volume?: number, pitch?: number): void;
  meow(volume?: number, pitch?: number, voice?: MeowVoice, kind?: string): void;
  setVoiceHook(fn: (() => void) | null | undefined): void;
  trill(volume?: number, pitch?: number): void;
  purr(duration?: number): void;
  bell(): void;
  chime(): void;
  moo(volume?: number): void;
  bleat(volume?: number): void;
  peep(volume?: number): void;
  tick(volume?: number): void;
  creak(volume?: number): void;
  musicBoxNote(freq: number, volume?: number): void;
  calliope(freq: number, chord?: number[], volume?: number, beat?: number): void;
  crowdMurmur(volume?: number): void;
  rideBell(volume?: number): void;
  playTune(notes: TuneNote[], volume?: number): number;
  bark(): void;
  hiss(volume?: number): void;
  shutter(): void;
  collectArp(): void;
  zoomWind(): void;
  pounceWhoosh(): void;
  waterSplash(kind: string): void;
  firework(volume?: number): void;
  landThump(): void;
  step(): void;
  fanfare(): void;
  unlockFanfare(): void;
  whiskerPing(closeness?: number): void;
  findChime(): void;
  startAmbient(areaKey: string, opts?: AmbientOptions): void;
  setAmbientMix(m: any): void;
  stopAmbient(): void;
}
