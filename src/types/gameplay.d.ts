// Shapes for the play modules of src/game/ (avatar, interactions and interact*, photo, the places' events). Type-only.
import type * as THREE from 'three';
import type { WalkSession } from './session.js';
import type { Net, Stray, GateStatus, GateEnd } from './net.js';

export type Hud = ReturnType<typeof import('../ui/hud.js').createHud>;
export type Audio = ReturnType<typeof import('../audio.js').createAudio>;
export type Log = ReturnType<typeof import('../discoveries.js').createDiscoveryLog>;
export type Progression = ReturnType<typeof import('../progression.js').createProgression>;
export type Player = ReturnType<typeof import('../player.js').createPlayer>;
export type SaveState = Progression['state'];

/** The little of a walk session a caller has to hand over: the play modules read the rest as PlaySession. */
export type SessionArg = Pick<WalkSession, 'scene' | 'cat' | 'reducedMotion'>;

export interface Spot { x: number; z: number }
/** Beside something to get up to: where E takes the cat and the line it shows (game/interactprompts.js), or null. */
export type Lift = (cat: { x: number; y: number; z: number }) => { x?: number; y?: number; z?: number; line: string; then?: () => void } | null;
export interface Ground {
  flat?: boolean;
  lift?(x: number, z: number): number; // the drawn floors under her paws (src/floors.js)
  y(x: number, z: number): number;
  canStep(ax: number, az: number, bx: number, bz: number): boolean;
  sameLevel(ax: number, az: number, bx: number, bz: number): boolean;
}
export interface Perch { x: number; y: number; z: number; label?: string; requires?: string; ride?: unknown; swim?: boolean; pose?: string; vantage?: boolean }
export interface Collectible { id: string; x: number; z: number; y?: number; label: string }
export interface Scenic { id: string; x: number; z: number; label: string; gifts?: boolean }
export interface Moment { id: string; x: number; z: number; label: string }
export interface AreaData {
  name: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: { x: number; z: number; r: number }[];
  collectibles: Collectible[];
  scenics: Scenic[];
  moments: Moment[];
  puddles: { x: number; z: number; r: number }[];
  boxes?: Spot[];
  perches?: Perch[];
  anchors: { tinCans?: Spot[]; balloonField: { minX: number; maxX: number; minZ: number; maxZ: number }; farmhouseDoor: Spot };
}

export interface Critter { id: string; type: string; spottable?: boolean; fleeing?: boolean; scratched?: boolean; group: THREE.Group; def?: { labelAs?: string } }
export interface Ghost { playerId: string; petName: string; group: THREE.Object3D; hasGift?: boolean; foundGift?: StashedGift | null }
export interface Remote { playerId: string; petName: string; pose?: string; group: THREE.Object3D }
export interface StashedGift { area: string; spot: string; label: string }
export interface GiftEntry { spot: string }
export interface Secret { key: string; label: string; award: string; spotRange: number; group: THREE.Object3D }
/** An area's or the Farm's own animal, as spotted and photographed. */
export interface Animal { type: string; label?: string; range?: number; pos: THREE.Vector3 }
export interface Tippable { id: string; tipped?: boolean; prompt?: string; group: THREE.Object3D }
export interface Knockable { id: string; kind: string; group: THREE.Object3D }
export interface CarryItem { id: string; kind?: string; label?: string; job?: boolean; toy?: boolean; treat?: boolean; story?: boolean; reach?: number; onGround?: boolean; homeX?: number; homeZ?: number; mesh?: THREE.Object3D }
export interface Mouth { held: CarryItem | null; grip: number; dropped: Map<string, unknown> }
export interface Carry {
  mouth: Mouth;
  items: { list: CarryItem[]; hold(id: string, cat: THREE.Object3D): void; placeAt(id: string, x: number, z: number): void; showAt(id: string, x: number, z: number): void; nearest(pos: THREE.Vector3, reach: number, stepNear?: unknown): CarryItem | null; addHidden(item: { id: string; kind: string; x: number; z: number }): unknown };
  onDeck?: (x: number, z: number) => boolean;
}
export interface Toy {
  mesh: THREE.Object3D; active: boolean; held: boolean; claimed: boolean; idleTime: number; spot?: Spot | null;
  hold(): void; bat(from: THREE.Vector3): void; placeAt(spot: Spot): void;
  throwFrom(from: THREE.Vector3, dir: THREE.Vector3, speed: number): void; setPosition(p: THREE.Vector3): void;
}
export interface ClanMate { id: string; name: string; rank?: string; greeted?: boolean; booped?: boolean; patrolled?: boolean; buddy?: unknown; group: THREE.Object3D }
export interface DenCat { name: string; fed?: boolean; group: THREE.Object3D }
export interface DenLittle extends DenCat { queen: string }
export interface BorderDecal { index: number; ring: number; x: number; z: number }
export interface Markable { id: string; x: number; z: number }
export interface FarmAction { kind: string; job?: string }
export interface FairAction { kind: string; game?: string; again?: boolean }
export interface MarketAction { stall: string; prompt: string }
export interface RestSpot { kind: 'drink' | 'eat' | 'nap'; x: number; z: number }

/** What the E key would do now: `kind` picks the shape of `data`. */
export type Prompt =
  | { kind: 'bday-candles' | 'dig' | 'quest-accept' | 'quest-complete' | 'kitten' | 'area-life' | 'story' | 'race' | 'yarn-pick' | 'drop' | 'move'; data?: { interact?: () => void; line?: string } }
  | { kind: 'lift'; data: NonNullable<ReturnType<Lift>> }
  | { kind: 'collect'; data: Collectible }
  | { kind: 'knock'; data: Knockable }
  | { kind: 'tip'; data: Tippable }
  | { kind: 'tip-gnome'; data: Secret }
  | { kind: 'carry'; data: CarryItem }
  | { kind: 'farm'; data: FarmAction }
  | { kind: 'fair'; data: FairAction }
  | { kind: 'market'; data: MarketAction }
  | { kind: 'stray' | 'stray-gift' | 'stray-feed' | 'stray-wait'; data: Stray }
  | { kind: 'clan-greet' | 'clan-boop' | 'clan-patrol' | 'clan-bye'; data: ClanMate }
  | { kind: 'ghost'; data: Ghost }
  | { kind: 'den-cat'; data: DenCat }
  | { kind: 'den-little-feed'; data: DenLittle }
  | { kind: 'scratch'; data: Critter }
  | { kind: 'boop'; data: Remote }
  | { kind: 'mark'; data: Markable }
  | { kind: 'border-mark'; data: BorderDecal }
  | { kind: 'rest'; data: RestSpot }
  | { kind: 'gate' | 'gate-buy' | 'gate-info'; data: { end: GateEnd; status: GateStatus } }
  | { kind: 'border' | 'border-info'; data: { post: unknown; status: unknown } }
  | { kind: 'gift-leave'; data: Scenic };

/** The walk session as the play modules read and write it on a running walk (src/game/session.js lists every field). */
export interface PlaySession extends SessionArg {
  cueAsk?: (() => void) | null;
  ofWalk?: () => unknown;
  deviceStill?: boolean;
  areaId: string;
  areaData: AreaData;
  ground?: Ground;
  fx: ReturnType<typeof import('../fx.js').createFx>;
  net?: (Pick<Net, 'isHost'> & { sendEvent(ev: object): void }) | null;
  playerId?: string;
  walkStamp: string;
  prompt?: Prompt | null;
  stepNear?: ReturnType<typeof import('../game/stepnear.js').stepNear>;
  lastPromptKind?: string | null;
  walk: { carried: number; carryCap: number };
  weather?: { isRaining?: () => boolean };
  // the cat's pose, timers and lifts
  perched?: Perch | null; perchHold?: Perch | null; rest?: { kind: string; t: number } | null; pose?: string;
  freezeTime: number; boxTime: number; pounceTime: number; pounceCooldown: number; climbT: number; landTime: number;
  idleTime: number; stepPhase: number; stretchTime: number; sniffTime: number; slowmoTime: number; momentTimer: number;
  drawOff?: unknown; slopeTilt?: { pitch: number; roll: number }; rideTilt?: { pitch: number; roll: number } | null; chasing?: unknown; glimpseHold?: boolean; cameraMode?: boolean;
  autoTrot?: { to?: Spot | null; left: number } | null; swim?: ReturnType<typeof import('../cat/reefswim.js').newSwim> | null; swimMod?: typeof import('../cat/reefswim.js') | null;
  lookAt?: THREE.Vector3 | null; notice?: { at: THREE.Vector3; until: number; kind: string } | null;
  fight?: unknown; fightPose?: string; fightLift?: number; hopLift?: number; fightPitch?: number; fightRoll?: number; fightGait?: number;
  activeMoment?: { m: Moment; timeLeft: number } | null;
  // creatures and other cats
  critters: {
    list: Critter[]; setFleeModifier(m: number): void; markStalked(pos: THREE.Vector3, stalking: boolean): void;
    catchAt(pos: THREE.Vector3): { type: string } | null; pounceCatch(pos: THREE.Vector3): { type: string; wasStalked?: boolean; def?: { labelAs?: string } } | null;
    playMoment(m: Moment): void; reactToMeow(pos: THREE.Vector3, opts: { far: boolean }): void;
    dismayNear(pos: THREE.Vector3, r: number): void; scratchHello?: (c: Critter) => void;
  };
  strayCats: ReturnType<typeof import('../straycats.js').createStrayCats>;
  clanCats: { list: ClanMate[]; nearest(pos: THREE.Vector3, r: number, o: { where: (c: ClanMate) => boolean }): ClanMate | null; greet(c: ClanMate, from: THREE.Vector3): void; boop(c: ClanMate, from: THREE.Vector3): void; startBuddy(c: ClanMate, cat: THREE.Object3D): boolean; endBuddy(c: ClanMate): { seconds: number }; markBeside?: (c: { id: string }) => void };
  denCats: { littles?: DenLittle[]; nearest(pos: THREE.Vector3, r: number): DenCat | null; pet(c: DenCat): void };
  clanBuddy?: ClanMate | null; clanHome?: unknown; catsGreeted: number;
  ghosts: { list: Ghost[]; nearest(pos: THREE.Vector3, r: number): Ghost | null; greet(g: Ghost, from: THREE.Vector3): void };
  remotes: { list: Remote[]; nearest(pos: THREE.Vector3, r: number): Remote | null };
  dog?: { spotPos?: Spot | null };
  rival: { borderMarks: { list: { x: number; z: number; ring: number }[]; setContested(index: number): void } };
  enemies?: { allowScuffle(name: string): boolean; wasForgiven(name: string): boolean; markForgiven(name: string): void };
  kittenEnc: { promptAt(pos: THREE.Vector3): string | null; interact(): void }; kittenPlanKind?: string | null;
  clanFight?: { uiShowing?: string | null };
  // co-walk
  pendingBoop?: { withId: string; until: number } | null; incomingBoop?: { fromId: string; until: number } | null;
  tagChain?: ReturnType<typeof import('../verbs.js').tagState> | null;
  groomTimers: Map<string, ReturnType<typeof import('../verbs.js').groomTimer>>;
  duetWindow?: { withId: string; until: number } | null;
  // places and things
  areaLife: { weak?: boolean; pace?: number; spottable?: Animal[]; promptAt?: (pos: THREE.Vector3) => string | null; interact?: () => void; holdsNose?: (pos: { x: number; z: number }) => boolean; lift?: Lift };
  trial?: import('./trials.js').TrialRunner | null;
  farm: { spottable?: Animal[]; jobs: { saucer: Spot; state: Record<string, string>; objective(): { target?: Spot } | null }; actionFor(): FarmAction | null; act(a: FarmAction): boolean; reactToMeow(pos: THREE.Vector3): void };
  fair: { hopOff?: { line: string } | null; games?: unknown; actionFor(): FairAction | null; act(a: FairAction): boolean; meow?: (pos: THREE.Vector3) => void; jump(o: { cat: THREE.Object3D; player: Player; session: PlaySession }): boolean; trick?(name: 'flip' | 'spin'): boolean };
  market: { actionFor(s: PlaySession): MarketAction | null; act(a: MarketAction, s: PlaySession, o: { dropHeld: () => unknown }): boolean };
  story?: { jump(): boolean; meow(pos: THREE.Vector3): void; offer(s: PlaySession, setPrompt: (text: string | null) => void): void };
  traversal?: { busy: boolean; speed: number; pose?: string | null; pressKind?(o: { cat: THREE.Object3D; player: Player; session: PlaySession }): string | null; jump(o: { cat: THREE.Object3D; player: Player; session: PlaySession }): boolean };
  job?: { active?: boolean; done?: boolean; hush?: (cat: Spot) => boolean; lift?: Lift } | null;
  errands?: { hop?: { aim(): { x: number; z: number; y?: number } | null } | null } | null;
  lesson?: WalkSession['lesson']; roleWalk?: { clanCatSays(role: string | undefined, id: string, name: string): string | null } | null;
  quest: { state?: string; target: Spot; texts: { offer: string; objective: string; done: string; prompt: string }; accept(): void; tryComplete(pos: THREE.Vector3): boolean };
  questGiver: Critter & { marker?: THREE.Object3D }; questObject?: THREE.Object3D | null; questTrailAt?: number;
  race: { state?: string; held?: boolean; promptAt(pos: THREE.Vector3): string | null; begin(): void };
  birthday?: { promptAt(pos: THREE.Vector3): unknown; blow(): void } | null;
  scenicsVisited?: Set<string> | null; farmObjective?: boolean;
  secrets: { list: Secret[] };
  tippables: { list: Tippable[]; tip(t: Tippable): boolean; nearest(pos: THREE.Vector3, r: number): Tippable | null };
  knockables?: { nearest(pos: THREE.Vector3, y: number, r: number): Knockable | null; knock(k: Knockable): boolean };
  rests?: { nearest(pos: THREE.Vector3, r: number): RestSpot | null };
  playerMarks: { list: { key: string; contested?: boolean }[]; sync(marks: ReturnType<Progression['marksIn']>): void };
  gifts: { list: GiftEntry[]; add(areaId: string, sc: Scenic): void; remove(entry: GiftEntry): void };
  goldMice?: { nearestUnfound(pos: THREE.Vector3, r: number, found: Set<string>): { dist: number; mouse: Spot } | null };
  collectibleMeshes: Map<string, THREE.Object3D>;
  balkedPuddles: Set<string>;
  scent: { nearestMound(pos: THREE.Vector3, r: number): { revealed?: boolean } | null; digAt(pos: THREE.Vector3): { id: string; x: number; z: number } | null; trailTo(from: THREE.Vector3, to: Spot, opts?: { maxDist?: number }): unknown };
  noseNextAt?: number; whiskerNextAt?: number;
  carry: Carry;
  toy: Toy;
  toyGhost: THREE.Object3D;
  batCount: number; batReady?: boolean; yarnStuck?: number; yarnCheck?: number; yarnSpot?: { where?: string } | null;
}

/** The deps bag interactprompts.js's rungs take: what createInteractions has in scope. */
export interface PromptDeps {
  /** couch play: this ladder is asked for cat two (src/coop/acts.js); what cat one sees is left alone */
  second?: boolean;
  progression: Omit<Progression, 'feedColonyCat' | 'colonyMembers' | 'hasGrudge'> & Partial<Pick<Progression, 'feedColonyCat' | 'colonyMembers' | 'hasGrudge'>>; log: Log; hud: Hud; audio: Audio; player: Player; pid: string;
  setPrompt: (text: string | null) => void;
  prefetchArea: (id: string) => void;
  spendablePoints: () => number;
  outsider(name: string, key: string): string;
  livesElsewhere(colony: unknown, name: string, areaId: string): boolean;
  restInReach(s: PlaySession, catP: THREE.Vector3): RestSpot | null;
  markableToScratch(s: PlaySession, catP: THREE.Vector3): Markable | null;
  borderDecalToScent(s: PlaySession, catP: THREE.Vector3): BorderDecal | null;
  openScenicNear(s: PlaySession, catP: THREE.Vector3): Scenic | null;
  claimFoundGift(s: PlaySession, holder: { foundGift?: StashedGift | null; group: THREE.Object3D }, who: string): void;
  maybeScuffle(s: PlaySession, stray: Stray, catP: THREE.Vector3): void;
  getSession: unknown; getIsTouch: unknown; colonySync: unknown; askCrossing: unknown; askGate: unknown; askGateBuy: unknown; catVoice: unknown; petNameFor: unknown; MP: unknown; getCloud: unknown; getPsecret: unknown;
  canFeedStray: unknown;
  prefetchNearGates(s: PlaySession, catP: THREE.Vector3): void;
  updateSenses(s: PlaySession, catP: THREE.Vector3): void;
}

/** The calls other modules make on what the play factories hand back: method form, so a whole walk session is accepted. */
export interface PlayCalls {
  updateAvatar(s: SessionArg, dt: number, t: number): void;
  updateMoments(s: SessionArg, dt: number): void;
  updateInteractions(s: SessionArg): void;
  handleInteract(s: SessionArg): void;
  tickCarryRain(s: SessionArg, dt: number): void;
  updateSenses(s: SessionArg, catP: THREE.Vector3): void;
  snapPhoto(s: SessionArg): void;
  findPhotoSubject(s: SessionArg): { key: string; label: string; pos: THREE.Vector3 } | null;
}

type StrayCare = ReturnType<typeof import('../game/straycare.js').createStrayCare>;
/** What createInteractions hands back. */
export interface InteractionCalls extends Pick<PlayCalls, 'updateInteractions' | 'handleInteract' | 'tickCarryRain' | 'updateSenses'> {
  doMeow: () => void;
  doPounceOrClimb: () => void;
  doCameraToggle: () => void;
  doHopIfAny: () => boolean;
  handleTouchAction: (name: string) => void;
  setPrompt: (text: string | null) => void;
  awardStrayGreet: StrayCare['awardStrayGreet'];
  endClanPatrol: StrayCare['endClanPatrol'];
  canFeedStray: StrayCare['canFeedStray'];
}
