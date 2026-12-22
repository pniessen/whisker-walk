// What game/walk.js hands its startWalk slices (game/walk*.js), one entry per parameter name. Type-only.
import type * as THREE from 'three';
import type { WalkSession } from './session.js';
import type { Save } from './save.js';
import type { WalkTier } from './walkdeps.js';

/** The place's built record (pack.world.build): only what the slices read. */
export interface WalkArea {
  floors?: readonly import('../floors.js').Floor[];
  ground?: ReturnType<typeof import('../ground.js').groundOf>;
  name: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: { x: number; z: number; r: number }[];
  waters?: import('./water.js').WaterShape[];
  spawn: { x: number; z: number };
  /** The cat's first heading (its rotation.y; 0 faces -z). Railway Halt looks east down the line. */
  spawnFace?: number;
  pois: { x: number; z: number; y?: number; group?: string }[];
  collectibles: { id: string; x: number; z: number; y?: number }[];
  perches: unknown[];
  puddles: { x: number; z: number; r: number; y?: number }[];
  critterSpawns: { type: string; x: number; z: number }[];
  scenics?: { id: string; x: number; z: number }[];
  holidaySpots?: import('./holidaydecor.js').Area['holidaySpots'];
  rests?: { x: number; z: number }[];
  strips?: readonly import('./strips.js').Strip[];
  strays?: boolean;
  strayCap?: number;
  strayHomes?: import('./net.js').StrayHome[];
  evening?: boolean;
  hides?: unknown[];
  traversal?: unknown;
  tippables?: unknown[];
  knockables?: unknown[];
  yarnSpots?: unknown[];
  waterFx?: import('./water.js').WaterHandle[];
  skyDusk: { top: number; horizon: number; warm?: number | null };
  duskLight?: NonNullable<Parameters<typeof import('../render/dusk.js').applyDusk>[0]['areaData']['duskLight']>;
  groundBounce?: number;
  skyBirdY?: number;
  cameraGround?: unknown;
  kittenHome?: { x: number; z: number };
  raceCourse?: { x: number; z: number }[];
  restSpot?: (x: number, z: number) => { x: number; z: number } | null;
  life?: (deps: Record<string, unknown>) => AreaLife | null | undefined;
}

/** The area's own life on a walk (WalkArea.life), or NO_AREA_LIFE. */
export type AreaLife = WalkSession['areaLife'] & { musician?: { group: THREE.Object3D } | null };

/** A walk picked up again: the note walkresume.js read back. */
export interface ResumeNote {
  v: number; at: number; tries: number; areaId: string; seed: number; stamp: string; dusk: boolean; duskActive: boolean;
  x: number; z: number; yaw: number; startPoints: number; discoveries: number; greeted: number;
  clanPaid: { friend: number; boop: number; patrol: number }; carried: number; collected: string[]; scenics: string[];
  goals: { id: string; progress: number; done: boolean }[]; paid: [string, number][]; enemies: { scuffled: string[]; forgiven: string[] };
  guide?: GuideNote | null; away?: ReturnType<typeof import('../awayfights.js').sanitizeAway>; job?: JobNote | null;
}
/** The guided first walk's part of the note. */
export interface GuideNote { step: number; did: Record<string, boolean>; name: string | null; gift: number }
/** The place job's part of the note. */
export interface JobNote { id: string; done?: boolean; index?: number; state?: Record<string, unknown> }

/** The place's pack as the slices use it (world/areas.js). */
export interface WalkPack {
  world: { build(scene: THREE.Scene, opts: object): WalkArea; GRASS_HOOKS?: import('./render.js').GrassHooks; setFairGlow(area: WalkArea, level: number): void; SUNSET_GLOW: number };
  life: Partial<typeof import('../world/birthdaygathering.js')>;
}

/** This walk's lesson as setupCast builds it (game/guidewalk.js carries it on). */
export interface WalkLesson { kind: string; finished: boolean; skipped: boolean; heldGoals: unknown; heading?: number; [k: string]: unknown }

export type Progression = ReturnType<typeof import('../progression.js').createProgression>;
export type SessionStore = { get(): WalkSession; isCurrent(s: unknown): boolean };

export interface WalkArgs {
  NO_GATES: typeof import('../world/gateway.js').NO_GATES;
  NO_TRAVERSAL: typeof import('../traversallive.js').NO_TRAVERSAL;
  active: ReturnType<typeof import('../customcats.js').activeCat>;
  addGatewayDressing: typeof import('../world/gateway.js').addGatewayDressing;
  ambient: ReturnType<typeof import('../render/ambient.js').createAmbient>;
  applyRemoteEvent: (session: WalkSession | null, ev: import('./net.js').EventMsg) => void;
  areaData: WalkArea;
  areaId: string;
  areaLife: AreaLife;
  arrive: { x: number; z: number; yaw: number } | null;
  audio: ReturnType<typeof import('../audio.js').createAudio>;
  awardStrayGreet: (session: WalkSession, stray: unknown) => void;
  balloons: ReturnType<typeof import('../render/partyballoons.js').createPartyBalloons>;
  /** null off the Pines; typed without it because every reader asks bdayOn or bdayPlan first */
  bdayLife: typeof import('../world/birthdaygathering.js');
  bdayOn: boolean;
  bdayPerClan: number;
  bdaySpeaker: ReturnType<typeof import('../birthday.js').speakerFor> | null;
  birthday: boolean;
  blockList: ReturnType<typeof import('../blocklist.js').createBlockList>;
  borderFoe: ReturnType<typeof import('../clancast.js').borderWarriorFor> | null;
  borderScars: ReturnType<Progression['intruderScars']>;
  buildMapLayer: typeof import('../ui/minimap.js').buildMapLayer;
  buildYarnBall: typeof import('../toy.js').buildYarnBall;
  buttonUses: { words(): boolean | Record<string, boolean> } | null;
  cameFrom: string | null;
  camera: THREE.PerspectiveCamera;
  campMarker: { x: number; z: number; color: unknown } | null;
  carry: { mouth: ReturnType<typeof import('../carry.js').createMouth>; items: ReturnType<typeof import('../carryables.js').createCarryables>; onDeck: (x: number, z: number) => boolean };
  cat: THREE.Group;
  catVoice: () => void;
  celebrateNewSkills: (ids?: string[]) => unknown;
  celebration: ReturnType<typeof import('../game/celebrate.js').createUnlockCelebration>;
  clanCats: ReturnType<typeof import('../clancats.js').createClanCats> | typeof import('../game/walkconsts.js').NO_CLAN_CATS;
  clanHome: ReturnType<typeof import('../clancast.js').clanHomeFor>;
  clanWalkable: ReturnType<typeof import('../world/clanground.js').clanWalkableFor>;
  collectibleMeshes: Map<string, THREE.Object3D>;
  colonyWalk: boolean;
  composerRig: ReturnType<typeof import('../game/composer.js').createComposerRig>;
  countsDusk: boolean;
  createClanFight: typeof import('../game/clanfight.js').createClanFight;
  createClouds: typeof import('../render/clouds.js').createClouds;
  createContactShadows: typeof import('../render/contactshadows.js').createContactShadows;
  createFairLive: typeof import('../fairlive.js').createFairLive;
  createFairShow: typeof import('../fairshow.js').createFairShow;
  createFarmAnimals: typeof import('../farmanimals.js').createFarmAnimals;
  createFightUi: typeof import('../ui/fightui.js').createFightUi;
  createFx: typeof import('../fx.js').createFx;
  createHomeCats: typeof import('../game/walkdencats.js').createHomeCats;
  createKittenEncounter: typeof import('../kitten.js').createKittenEncounter;
  createKnockables: typeof import('../knockables.js').createKnockables;
  createMarketLive: typeof import('../marketlive.js').createMarketLive;
  createMinimap: typeof import('../ui/minimap.js').createMinimap;
  createPartyBalloons: typeof import('../render/partyballoons.js').createPartyBalloons;
  createPawPrints: typeof import('../render/pawprints.js').createPawPrints;
  createPeopleKit: typeof import('../people/index.js').createPeopleKit;
  createPlayerMarks: typeof import('../render/playermarks.js').createPlayerMarks;
  createPushThroughs: typeof import('../pushthrough.js').createPushThroughs;
  createRace: typeof import('../race.js').createRace;
  createScent: typeof import('../scent.js').createScent;
  createSplash: typeof import('../render/splash.js').createSplash;
  createStripTiles: typeof import('../render/striptiles.js').createStripTiles;
  createTippables: typeof import('../tippables.js').createTippables;
  createToy: typeof import('../toy.js').createToy;
  createTraversalLive: typeof import('../traversallive.js').createTraversalLive;
  createWaterDressing: typeof import('../render/waterdress.js').createWaterDressing;
  createWeather: typeof import('../weather.js').createWeather;
  createYardDog: typeof import('../yarddog.js').createYardDog;
  critters: ReturnType<typeof import('../critters.js').createCritters>;
  decals: Omit<ReturnType<typeof import('../render/contactshadows.js').createContactShadows>, 'follow'> & { follow(object: THREE.Object3D, radius?: number): unknown };
  denCats: ReturnType<typeof import('../game/walkdencats.js').createHomeCats>;
  denShop: { setActive(on: boolean): void, paid?(): void } | null;
  dressing: ReturnType<typeof import('../world/borderpost.js').addBorderDressing> | null;
  duskActive: boolean;
  duskGround: THREE.Object3D[];
  duskLawn: { dispose(): void };
  duskLookNow: ReturnType<typeof import('../render/dusk.js').applyDusk> | null;
  duskMode: boolean;
  equipped: Save['equipped'];
  eveningLook: boolean;
  fairLive: ReturnType<typeof import('../fairlive.js').createFairLive> | typeof import('../fairnone.js').NO_FAIR;
  fairShow: ReturnType<typeof import('../fairshow.js').createFairShow> | null;
  farm: ReturnType<typeof import('../farmanimals.js').createFarmAnimals> | typeof import('../farmnone.js').NO_FARM;
  fill: THREE.HemisphereLight;
  fish: ReturnType<typeof import('../render/fishjump.js').createFishJumps>;
  gates: ReturnType<typeof import('../world/gateway.js').addGatewayDressing> | typeof import('../world/gateway.js').NO_GATES;
  getHomebase: () => { hide(): void };
  getIsTouch: () => boolean;
  getPendingRoom: () => { net: NonNullable<WalkSession['net']>; roster?: import('./net.js').PresenceProfile[] } | null;
  getSession: () => WalkSession;
  gifts: ReturnType<typeof import('../gifts.js').createGifts>;
  goals: ReturnType<typeof import('../goals.js').createGoals> | null;
  grass: ReturnType<typeof import('../render/grass.js').createGrass>;
  ground: ReturnType<typeof import('../ground.js').groundOf>;
  holdGoals: boolean;
  hop: (...args: unknown[]) => unknown;
  hud: ReturnType<typeof import('../ui/hud.js').createHud>;
  indoor: boolean;
  isDen: boolean;
  jobs: ReturnType<typeof import('../game/walkjobs.js').createWalkJobs>;
  kittenPlan: typeof import('../kitten.js').kittenPlan;
  knockables: ReturnType<typeof import('../knockables.js').createKnockables>;
  lesson: WalkLesson | null;
  lessonPlan: ReturnType<typeof import('../game/guidewalk.js').lessonFor>;
  lodNearFor: typeof import('../people/index.js').lodNearFor;
  log: ReturnType<typeof import('../discoveries.js').createDiscoveryLog>;
  market: ReturnType<typeof import('../marketlive.js').createMarketLive> | typeof import('../marketnone.js').NO_MARKET;
  music: ReturnType<typeof import('../music.js').createMusic>;
  myBorderIds: Set<string | null>;
  myScarKey: string | null;
  occluders: ReturnType<typeof import('../fightcam.js').findOccluders>;
  onScarsChanged: () => void;
  overlay: HTMLElement;
  ownedMovesNow: () => ReturnType<Progression['ownedMoves']>;
  pace: number;
  pack: WalkPack;
  paws: ReturnType<typeof import('../render/pawprints.js').createPawPrints>;
  picks: ReturnType<typeof import('../clanhomes.js').picksOf>;
  pid: string;
  player: ReturnType<typeof import('../player.js').createPlayer>;
  playerMarks: ReturnType<typeof import('../render/playermarks.js').createPlayerMarks>;
  progression: Progression;
  pushThroughs: ReturnType<typeof import('../pushthrough.js').createPushThroughs>;
  qualityAdapter: ReturnType<typeof import('../game/adaptquality.js').createQualityAdapter>;
  quest: ReturnType<typeof import('../quests.js').createQuest> | null;
  questGiver: { marker?: THREE.Object3D } | null;
  questObject: THREE.Object3D | null;
  raceCourse: typeof import('../race.js').raceCourse;
  rainPuddleSpots: typeof import('../weather.js').rainPuddleSpots;
  reducedMotion: boolean;
  remotes: ReturnType<typeof import('../remotecats.js').createRemoteCats>;
  renderer: THREE.WebGLRenderer;
  rests: ReturnType<typeof import('../rests.js').createRests>;
  resume: ResumeNote | null;
  rollWeather: typeof import('../weather.js').rollWeather;
  roomAtStart: ReturnType<WalkArgs['getPendingRoom']>;
  roomSeed: number | undefined;
  scene: THREE.Scene;
  scent: ReturnType<typeof import('../scent.js').createScent>;
  secrets: { list: unknown[]; update(...args: unknown[]): unknown };
  session: WalkSession;
  sessionStore: SessionStore;
  settings: ReturnType<typeof import('../settings.js').createSettings>;
  setupPatrolFights: typeof import('../game/walkfight.js').setupPatrolFights;
  shadows: ReturnType<typeof import('../render/shadowfit.js').createShadowFit>;
  soloSeed: number | undefined;
  splash: ReturnType<typeof import('../render/splash.js').createSplash>;
  startGrowthWatch: typeof import('../catstats/grow.js').startGrowthWatch;
  startView: ReturnType<typeof import('../camzoom.js').zoomView>;
  state: Progression['state'];
  strayCats: ReturnType<typeof import('../straycats.js').createStrayCats>;
  suitUp: boolean;
  sun: THREE.DirectionalLight;
  teleColliders: { x: number; z: number; r: number }[];
  tier: WalkTier & { strays: number; ambientScale?: number; envIntensity?: number; postFx?: boolean; keepFedCats?: boolean; label?: string; grassRadius?: number; grassSpacing?: number; shadowMinPart?: number };
  tippables: ReturnType<typeof import('../tippables.js').createTippables>;
  touchUI: { setVisible(on: boolean): void; setLabels?(words: unknown): void };
  toy: ReturnType<typeof import('../toy.js').createToy>;
  toyGhost: THREE.Object3D;
  traversalEventEffects: typeof import('../traversallive.js').traversalEventEffects;
  traversalLive: ReturnType<typeof import('../traversallive.js').createTraversalLive> | typeof import('../traversallive.js').NO_TRAVERSAL;
  traversalTally: typeof import('../traversallive.js').traversalTally;
  walkPois: { x: number; z: number; y?: number; group?: string }[];
  walkRng: () => number;
  walkStamp: string;
  wanderName: string | null;
  waterDress: ReturnType<typeof import('../render/waterdress.js').createWaterDressing>;
  weather: ReturnType<typeof import('../weather.js').createWeather>;
  welcome: string | null;
  wind: ReturnType<typeof import('../render/wind.js').createWind>;
  yarnSpot: { x: number; z: number; where: string } | null;
}

/** The walk session as the chat wiring reads it (more of each rig than main.js's WalkSession names). */
export type ChatSession = Omit<WalkSession, 'net' | 'strayCats' | 'ghosts' | 'remotes'> & {
  net?: (NonNullable<WalkSession['net']> & { sendChat(msg: import('./net.js').ChatMsg): void }) | null;
  strayCats: ReturnType<typeof import('../straycats.js').createStrayCats>;
  ghosts: { list: unknown[]; nearest(pos: THREE.Vector3, maxDist: number): { petName: string; breed: string; group: THREE.Object3D } | null };
  remotes: { list: { playerId: string; petName: string }[] };
};

/** What walkrival.js hands setupPatrolFights (game/walkfight.js). */
export type PatrolDeps = Pick<WalkArgs, 'progression' | 'hud' | 'audio' | 'log' | 'player' | 'onScarsChanged' | 'areaId' | 'areaData' | 'picks' | 'state' | 'roomSeed' | 'soloSeed' | 'resume' | 'walkStamp' | 'pid' | 'cat' | 'active' | 'ground' | 'pace' | 'reducedMotion' | 'clanWalkable' | 'clanCats' | 'myScarKey' | 'ownedMovesNow' | 'camera'> & {
  NO_CLAN_CATS: typeof import('../game/walkconsts.js').NO_CLAN_CATS;
  catDims: typeof import('../cat/model.js').catDims;
};
/** The session as the away fight's gates read it. */
export type PatrolSession = WalkSession;

/** The storage the resume note lives in. */
export type NoteStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
/** game/walkresume.js pickUpWalk's arguments. */
export interface PickUpDeps {
  storage: NoteStorage;
  data: ResumeNote;
  startWalkWhenReady: (opts: { duskMode: boolean; areaOverride: string; resume: ResumeNote }) => unknown;
  progression: Progression;
  getSession: () => unknown;
  reload: () => void;
  note?: (tag: string, err: unknown) => void;
}

/** What the pause / Ready? card reads off a walk session. */
export interface CardSession {
  started?: boolean; resumed?: boolean; areaId?: string; welcome?: string; portrait?: string; storyOn?: boolean; rankTitle?: string;
  lesson?: { kind?: string; finished?: boolean; skipped?: boolean } | null;
  net?: object | null; arrivedVia?: unknown; backName?: string | null;
}
/** game/walkcards.js pauseCardHtml's options. */
export interface PauseCardOpts {
  welcome?: string | null; touch: boolean; portrait?: string | null; mode?: 'ready' | 'back' | 'paused'; skip?: boolean; oneLine?: boolean;
  sound?: ReturnType<typeof import('../game/pausebits.js').pauseSoundOf>; view?: { step: number; max: number } | null;
  room?: boolean; note?: string | null; back?: string | null; story?: boolean;
  extras?: { text: string; done?: boolean; target: number; progress: number }[] | null; premise?: string | null; extrasLabel?: string; rank?: string;
}
/** What a walk banked (walk.js bankWalk), as the summary lines read it. */
export interface BankedWalk { isRecord: boolean; streak: { count: number; bonus: number }; mochiArrived: boolean; broughtHome: string | null; winterLines?: string[] }

/** What createWalkTeardown is handed (all the lifecycle's own). */
export interface TeardownDeps {
  renderer: THREE.WebGLRenderer | null;
  camera: THREE.PerspectiveCamera;
  composerRig: WalkArgs['composerRig'];
  player: WalkArgs['player'];
  hud: WalkArgs['hud'];
  touchUI: WalkArgs['touchUI'];
  audio: WalkArgs['audio'];
  music: WalkArgs['music'];
  album: ReturnType<typeof import('../album.js').createAlbum> | null;
  denShop: WalkArgs['denShop'];
  sessionStore: { set(next: null): void };
  clearPendingRoom: () => void;
}
interface Disposable { dispose(): void }
/** The walk session as freeWalk takes it down: each rig's way out. */
export interface TeardownSession {
  greetCue?: Disposable | null;
  clanBuddy?: { id: string } | null; playerId?: string; netOffs?: (() => void)[]; rest?: unknown; chasing?: unknown;
  net?: { sendEvent(ev: object): void; leave(): unknown } | null;
  clanFight: { abort(): void }; cat: THREE.Group; scene: THREE.Scene; carry: { items: Disposable };
  fightCam?: Disposable | null; stripTiles?: Disposable; treeFade?: Disposable; story?: Disposable | null; job?: Disposable | null;
  weather: { dispose?(): void }; playerMarks?: Disposable; farm?: Disposable; fair?: Disposable; market?: Disposable; traversal?: Disposable;
  holidayFinds?: Disposable | null; cueTakes?: Disposable | null; storyCard?: Disposable | null; wants?: Disposable | null; trial?: Disposable | null; errands?: Disposable | null;
  birthday?: Disposable | null; chatBubbles?: { clear(): void }; chatWheel?: { destroy(): void }; minimap?: Disposable | null;
  fx: Disposable; skyLife: Disposable; duskLawn: Disposable; areaLife: Disposable; water: Disposable; waterDress: Disposable; wind: Disposable;
  grass: Disposable; paws: Disposable; balloons: Disposable; splash: Disposable; fish: Disposable; clouds: Disposable; ambient: Disposable;
  shadows: Disposable; decals: Disposable; knockables: Disposable; pushThroughs: Disposable; rests: Disposable; dog: Disposable;
  critters: Disposable; goldMice: Disposable; find: Disposable; rival: Disposable; kittenEnc: Disposable; race: Disposable;
  strayCats: Disposable; clanCats: Disposable; intruders: Disposable; remotes: Disposable; ghosts: Disposable; denCats: Disposable; gifts: Disposable;
}

/** What game/walknet.js wireNetHandlers is handed. */
export interface NetDeps {
  sessionStore: { get(): WalkSession | null };
  blockList: WalkArgs['blockList'];
  remotes: WalkArgs['remotes'];
  jobs: WalkArgs['jobs'];
  areaId: string;
  nowSec: () => number;
  hud: WalkArgs['hud'];
  applyRemoteEvent: WalkArgs['applyRemoteEvent'];
  settings: WalkArgs['settings'];
  mutedIds: Set<string>;
  chatRate: ReturnType<typeof import('../chat.js').createChatRateLimiter>;
  chatBubbles: ReturnType<typeof import('../chatbubble.js').createChatBubbles>;
}
/** The walk session as the room's handlers read it. */
export type NetSession = Omit<WalkSession, 'rival' | 'chatWheel' | 'remoteToy' | 'remotes'> & {
  rival: { foe?: { dropHolder(id: string): void } | null };
  chatWheel?: { refresh(): void };
  remoteToy: { ownerId: string; pos: number[]; at: number } | null;
  remotes: { list: { playerId: string; group: THREE.Object3D }[] };
};
