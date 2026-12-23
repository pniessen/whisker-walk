// The walk session as src/main.js reads and writes it (the full field list, with who sets each, is src/game/session.js).
// Only what main.js touches is typed here, and each rig keeps to the calls main.js makes on it.
import type * as THREE from 'three';
import type { createFx } from '../fx.js';
import type { CatLook } from './save.js';
import type { PresenceProfile, StateMsg, EventMsg, ChatMsg } from './net.js';
/** A per-frame helper: main.js calls update() on it and uses nothing else. */
export interface FrameRig { update(...args: unknown[]): unknown; dispose?(): void }
/** The soft bumps (people) player.update keeps her out of. */
export type Bumps = { x: number; z: number; r: number }[];
/** The corner map's inputs main.js mutates every frame. */
export interface MapFrame { race: WalkSession['race'] | null; quest: WalkSession['quest']; scenics: unknown; visitedScenics: unknown; remotes: { x: number; z: number; color: number }[]; camp: unknown; posts: unknown; ladder?: boolean; guide?: { x: number; z: number } | null; cuePin?: { x: number; z: number; still?: boolean } | null; start?: { x: number; z: number } | null }
export interface WalkSession {
  /** Settings "Fights: Buttons", read at walk start: the fight is the panel, not the dance. */
  fightButtons?: boolean;
  scene: THREE.Scene;
  areaData: { bounds: { minX: number; maxX: number; minZ: number; maxZ: number }; colliders: unknown[]; scenics: unknown; waters: unknown[] };
  areaId: string;
  areaLife: FrameRig & { settle?(pos: unknown, camera: unknown): void };
  tier?: { name?: string; label?: string };
  ground: { flat?: boolean; y: (x: number, z: number) => number };
  reducedMotion?: boolean;
  deviceStill?: boolean;
  weather: FrameRig & { condition: string; rainbowVisible: boolean; rainbowPos: { x: number; z: number } };
  cat: THREE.Group;
  pose: unknown;
  playerId?: string;
  net?: { sendEvent(ev: object): void; sendState(...args: unknown[]): void; onRoster(fn: (roster: PresenceProfile[]) => void): () => void; onState(fn: (msg: StateMsg) => void): () => void; onEvent(fn: (msg: EventMsg) => void): () => void; onChat(fn: (msg: ChatMsg) => void): () => void } | null;
  remotes: FrameRig & { list: { playerId: string; petName: string; local?: boolean; water: { placed: boolean }; group: THREE.Object3D; speed: number; breed: string; look: CatLook | null }[]; placed: { group: THREE.Object3D; breed: string; look: CatLook | null }[] };
  remoteToy: { pos: [number, number]; ownerId?: string; at: number };
  toy: FrameRig & { mesh: THREE.Object3D; active: boolean; held: boolean; claimed?: boolean; spot?: { x: number; z: number } | null; retrieve(): void; placeAt(spot: { x: number; z: number }): void; setPosition(pos: THREE.Vector3): void };
  toyGhost: THREE.Object3D;
  carry: { items: FrameRig; mouth?: { held?: { id?: string; kind: string; toy?: boolean } | null; grip?: number } };
  fx: ReturnType<typeof createFx>;
  clanFight: { key(k: string): unknown; abort(): void; startFight(): void; backOff(): void; answer(move?: unknown): void; wouldChallenge?(s: unknown): boolean; uiShowing?: string | null; cameraSubject?: unknown; update(...args: unknown[]): unknown; afterCamera?(): void };
  clanCats: FrameRig; strayCats: FrameRig; denCats: FrameRig; kittenEnc: FrameRig & { group?: unknown; promptAt(pos: { x: number; z: number }): string | null; interact(): unknown };
  intruders: FrameRig & { anchor?: THREE.Object3D | null; setScars(visit: unknown, scars: unknown): void; dropHolder(id: string): void };
  rival: FrameRig & { borderMarks?: unknown; patrolPos?: unknown; chaseNow?(): unknown; foe?: { setScars(visit: unknown, scars: unknown): void } | null };
  fair: FrameRig & { late(...args: unknown[]): unknown; riding?: unknown; show?: { bumps?: Bumps } };
  /** the place story running on this walk (src/placestory/), or null */
  story?: ReturnType<typeof import('../placestory/host.js').createPlaceStory>;
  farm: FrameRig; market?: FrameRig; job?: { update(...args: unknown[]): unknown; afterCamera(...args: unknown[]): unknown; active?: boolean; done?: boolean; over?: boolean } | null;
  winterLights?: import('../game/winterlights.js').WinterLights | null; winterLit?: number | null;
  find: import('./foundwear.js').Find; holidayFinds?: { update(...args: unknown[]): unknown; handle(...args: unknown[]): boolean; restore(log: unknown): void; dispose?(): void } | null;
  goldMice: FrameRig & { checkFind(pos: THREE.Vector3, y: number): { id: string } | null; remove(id: string): void };
  critters: FrameRig & { bumps?: Bumps }; dog: FrameRig; ghosts: FrameRig; knockables: FrameRig; tippables: FrameRig; pushThroughs: { update(...args: unknown[]): { by: number; kind: string }[] };
  traversal: FrameRig & { late(...args: unknown[]): unknown; busy: boolean }; secrets: FrameRig; scent: FrameRig & { trailTo?(from: THREE.Vector3, to: { x: number; z: number }, opts?: { maxDist?: number; rand?: () => number }): unknown };
  ambient: FrameRig; balloons: FrameRig; clouds: FrameRig; decals: FrameRig; fish: FrameRig; grass: FrameRig; paws: FrameRig;
  shadows: FrameRig; stripTiles: FrameRig & { settle(x: number, z: number): void }; skyLife: FrameRig; water: FrameRig; waterDress: FrameRig; wind: FrameRig;
  rustle?: FrameRig;  treeFade?: FrameRig & { prewarm(fn: () => void): void }; birthday?: FrameRig | null; fightCam?: (FrameRig & { weight?: number; view?: unknown; cuts?: number }) | null;
  splash: FrameRig & { track(...args: unknown[]): void };
  chatBubbles?: FrameRig; chatWheel?: { openFromKeyboard?: () => void; closeFromKeyboard?: () => void };
  sendPhrase(...args: unknown[]): void;
  storyCard?: { open(): void; isOpen?(): boolean; isPending?(): boolean; update(...args: unknown[]): unknown; dispose?(): void } | null;
  trial?: import('./trials.js').TrialRunner | null; trialWake?: (() => void) | null; tallyFeat?: ((type: string) => void) | null; wants?: { update(dt: number): void; dispose(): void } | null;
  trialStory?: { holdOffer(): boolean; failed(): void } | null; storyLooking?: boolean;
  findCard?: unknown; crossing?: import('./gamenet.js').CrossState | null;
  goals?: { goals: { id?: string; duo?: boolean; done?: boolean }[]; note(type: string): unknown };
  quest?: { state?: string } | null; questGiver?: { marker?: THREE.Object3D } | null;
  race: FrameRig & { state: string; currentRing: number; finishLabel: string; timeMs: number; pay?: (log: import('../errands/pay.js').PayLog) => number };
  /** The walk's errands (src/errands/index.js, ?jobs=1); race is session.race then. */
  /** The world errands started this walk, as list rows (src/errands/index.js fills it; goals.js goalRows reads it). */
  errandRows?: { id: string; text: string; type: string; target: number; progress: number; done: boolean }[] | null;
  cueTakes?: { update(dt: number): void; dispose(): void } | null; errands?: { update(dt: number, t?: number): void; dispose(): void; hop?: { aim(): { x: number; z: number; y?: number } | null } | null } | null;
  raceDate: string; raceRingShown: number | null;
  minimap?: { show(): void; hide(): void; update(...args: unknown[]): void; mode?: string; setMode?(mode: string): void } | null; minimapShown: boolean | null;
  campMarker?: unknown; postMarkers?: unknown; scenicsVisited: unknown;
  prompt?: unknown; chasing?: boolean; perched?: boolean; cameraMode?: boolean; walkingOn?: unknown;
  started?: boolean; healthy?: boolean; resumeTries?: number; wasZooming?: boolean;
  discoveryCount: number; rankTitle?: string; chatHintPending?: boolean; tKeyTold?: boolean; slowmoTime: number; freezeTime: number; moveLines?: string[] | null;
  zoomTrailAccum: number; netSendAccum: number; climbAccum: number;
  // ── Fields the walk side reads and writes (every name in src/game/session.js is here; each starts undefined) ──
  // Walk identity and mode
  duskMode?: boolean; duskActive?: boolean; countsDusk?: boolean; useComposer?: boolean; walkStamp?: string; soloSeed?: number; roomSeed?: number;
  resumed?: boolean; birthdayVisit?: boolean; storyOn?: boolean; colonyWalk?: boolean; clanHome?: unknown; startPoints?: number; startLifetime?: number; catsGreeted?: number;
  walkTime?: number; cameFrom?: string | null; backName?: string | null; arrivedVia?: unknown; gates?: unknown; kittenPlanKind?: string | null;
  // Lazily loaded modules and per-walk helpers
  jobsMod?: unknown; swimMod?: unknown; minimapKit?: { createMinimap: (...args: unknown[]) => unknown; buildMapLayer: (...args: unknown[]) => unknown } | null;
  duskLawn?: FrameRig & { dispose(): void }; hints?: unknown; lesson?: { kind: string; open?: boolean; skipped?: boolean; tutorial?: { step: number }; stray?: { group: { position: { x: number; z: number } } } } | null; roleWalk?: unknown; greetCue?: { dot: { x: number; z: number } | null; update(dt: number): void; dispose(): void } | null;
  awayFights?: unknown; enemies?: unknown; rests?: FrameRig; playerMarks?: FrameRig & { dispose(): void }; gifts?: FrameRig; collectibleMeshes?: Map<string, THREE.Object3D>;
  // The cat's pose, timers and lifts (game/avatar.js, interactions.js, clanfight.js)
  ofWalk?: () => unknown; swim?: number; glimpseHold?: boolean; idleTime?: number; boxTime?: number; perchHold?: unknown; pounceTime?: number; pounceCooldown?: number;
  climbT?: number; leapArc?: { dx: number; dy: number; dz: number; apex?: number } | null; leaping?: boolean; drawOff?: unknown; landTime?: number; stepPhase?: number; stretchTime?: number; sniffTime?: number; autoSniffAt?: number;
  rest?: { kind: string; t: number } | null; slopeTilt?: { pitch: number; roll: number }; rideTilt?: { pitch: number; roll: number } | null;
  lookAt?: unknown; notice?: { at: unknown; until: number; kind: string } | null; autoTrot?: { to: unknown; left: number } | null; jobLies?: { x: number; z: number } | null; cueAsk?: (() => void) | null; cuePin?: { x: number; z: number; place: string | null; still?: boolean } | null; cueRoute?: { pinFor(pos: { x: number; z: number }, pin: { x: number; z: number }): { x: number; z: number } | null } | null;
  fight?: unknown; fightPose?: unknown; fightLift?: number; hopLift?: number; fightPitch?: number; fightRoll?: number; fightGait?: number;
  // Clan, farm and crossing state
  clanBuddy?: { id: string } | null; clanPaid?: unknown; farmObjective?: boolean; homeCue?: { tick(dt: number): void } | null; crossLed?: boolean;
  walkOnAnswer?: { via: string; at: number; pending: boolean } | null; walkOnWatch?: (() => void) | null;
  // Yarn, boops and the room (netevents.js, yarnshare.js, interactions.js)
  walk?: { carried: number; carryCap: number }; batCount?: number; batReady?: boolean; yarnSpot?: { x: number; z: number; where: string } | null;
  yarnStuck?: number; yarnCheck?: number; yarnGrace?: number; together?: boolean; yarnAlone?: number; rally?: { count: number; lastId: string; at: number } | null;
  pendingBoop?: { withId: string; until: number } | null; incomingBoop?: { fromId: string; until: number } | null; tagChain?: unknown; groomTimers?: Map<string, number>; duetWindow?: unknown;
  petName?: string; isBlocked?: (id: string) => boolean; netOffs: (() => void)[];
  // Hints, prompts and the Ready card
  balkedPuddles?: Set<unknown>; questObject?: unknown; questTrailAt?: number; noseNextAt?: number; whiskerNextAt?: number; findNoseAt?: number;
  lastPromptKind?: string | null; momentTimer?: number; activeMoment?: { m: unknown; timeLeft: number } | null;
  welcome?: string; portrait?: string; startLines?: string[] | null; arrivalLine?: string | null;
}
