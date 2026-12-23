// Shapes for the fights, stray care, hints, hop codes and small walk helpers in src/game/ (type-only).
import type * as THREE from 'three';
import type { createFight } from '../fight.js';
import type { FightBeat, FightRound } from './clanfight.js';
import type { XZ } from './render.js';

/** A cat's fight dims (src/cat/model.js catDims). */
export interface FightDims { top: number; backY: number; pinnedBackY: number; hindZ: number; pivotY: number; poseTop?: Readonly<Record<string, number>> }
export type FightWho = 'me' | 'it';
/** createFight's state with the two calls it adds to it. */
export type FightRun = ReturnType<typeof createFight> & { step(dt: number): FightRound[]; answer(button: string): FightRound[] };
/** A spot the fight camera keeps in view; `y` is how far a cat's top rises there. */
export interface FightSpot extends XZ { y?: number }
/** One reach sample, relative to a cat's own anchor. */
export interface ReachSample { along: number; side: number; y: number }
/** What the fight camera is handed (clanfight.js fightReach, plus the walk-over's path). */
export interface FightSubject { mid: XZ; axis: XZ; me: FightSpot[]; it: FightSpot[]; path?: XZ[] }
/** A cat's staged spot and tilt. */
export interface FightPlaced extends XZ { y: number; pitch: number; roll: number }
/** The controller's view of a fight that clanfightstage.js reads (`act` is also written). */
export interface StagerCtx {
  flow?: unknown;
  intruders: { stage(visit: string | null, st: { pose: string; x: number; z: number; y: number; face: XZ | null; pitch?: number; roll?: number }): unknown };
  fx: { burst(at: { x: number; y: number; z: number }, color: number, count: number, opts?: object): unknown; slash?(at: { x: number; y: number; z: number }, yaw: number): unknown };
  audio: { landThump(): unknown; hiss(): unknown };
  actions: boolean;
  scars: boolean;
  reducedMotion: boolean;
  ground: (x: number, z: number) => boolean;
  T: { y(x: number, z: number): number } | null;
  onMyLevel: (x: number, z: number) => boolean;
  onLevelOf: (x: number, z: number, at: XZ) => boolean;
  readonly spot: XZ;
  readonly foeAt: XZ;
  readonly fight: ReturnType<typeof createFight>;
  readonly dims: { me: FightDims; it: FightDims };
  readonly faceFar: XZ | null;
  readonly myYaw: number;
  readonly visit: string | null;
  act: FightBeat | null;
}

/** A clan cat as the away fight leads it (clancats.js list entries). */
export interface AwayCat { id: string; name: string; clan: string; rank: string; buddy?: unknown; lead?: unknown; state?: string; group: THREE.Object3D }
/** The walk session fields the away foes read. */
export interface AwaySession { cat: THREE.Object3D; fight?: unknown }
/** clancats.js's keep-it-on-clan-ground step, handed to a lead function. */
export type HoldStep = (cat: unknown, spot: XZ, px: number, pz: number) => unknown;

/** The walk session fields the stray-cat verbs read and write. */
export interface StraySession {
  areaId: string;
  walkStamp: string;
  playerId?: string;
  cat: THREE.Object3D;
  clanPaid?: { friend: number; boop: number; patrol: number };
  clanBuddy?: unknown;
  net?: { sendEvent(ev: object): unknown } | null;
  colonyWalk?: boolean;
  catsGreeted: number;
  strayCats: ReturnType<typeof import('../straycats.js').createStrayCats>;
  enemies?: { wasForgiven(name: string): boolean } | null;
  fx?: { burst(at: THREE.Vector3, color: number, count: number): unknown };
  lesson?: { open?: unknown } | null;
}

/** The walk session fields the hints and the paw badge read. */
export interface TipsSession {
  stepNear?: unknown;
  areaId: string;
  areaData: { bounds?: unknown; perches?: unknown[]; boxes?: XZ[] };
  cat: THREE.Object3D;
  traversal?: { update?: unknown; busy?: boolean; pressKind?(ctx: object): string | null } | null;
  fair?: { update?: unknown; hopOff?: unknown; pawKind?(cat: THREE.Object3D, player: unknown, session: unknown): string | null } | null;
  story?: { paw?(): string | null | undefined; noClimb?(): unknown; busy?(): unknown } | null;
  chasing?: unknown;
  ground?: unknown;
  perched?: unknown;
  errands?: { hop?: { aim(): unknown } | null } | null;
  fight?: unknown;
  find?: { taken?: boolean; spot?: XZ | null } | null;
  net?: unknown;
  remotes?: { list?: unknown[] };
  cameraMode?: unknown;
  carry?: { mouth?: { held?: unknown } };
  toy?: { held?: unknown; active?: boolean; claimed?: boolean; mesh?: THREE.Object3D } | null;
  batCount?: number;
  boxTime?: number;
  prompt?: unknown;
  rest?: unknown;
  idleTime?: number;
  clanFight?: { uiShowing?: string | null } | null;
  critters?: { update?: unknown; list?: { hidden?: boolean; type?: string; group: THREE.Object3D }[] };
  strayCats?: { update?: unknown; strays?: { group: THREE.Object3D }[] };
  quest?: { state?: string } | null;
  questGiver?: unknown;
  job?: { active?: boolean; done?: boolean; over?: boolean } | null;
  hints?: unknown;
  storyCard?: { isOpen?(): boolean; isPending?(): boolean } | null;
}
/** The facts src/hints.js asks about, written in place by tips.js walkFacts. */
export interface WalkFacts {
  t?: number; walkNo?: number; looked?: boolean;
  place?: string; findNear?: boolean; room?: boolean; stalking?: boolean; perched?: boolean; camera?: boolean; inWater?: boolean;
  carrying?: boolean; yarnHeld?: boolean; toy?: boolean; yarnNear?: boolean; bats?: number; inBox?: boolean; idleOpen?: number;
  challenge?: boolean; canJump?: boolean; critterNear?: boolean; strayFar?: boolean; nearBox?: boolean; helpInView?: boolean;
  card?: boolean;
}
/** A hint the engine asks to be shown. */
export interface HintShown { id: string; slots?: object; ring?: string }

/** One effect the tutorial script asks for (src/tutorial.js). */
export interface TutorialFx { t: string; n?: number; step?: number }
/** A cat that can be led, and the cats module that owns it (straycats.js, clancats.js). */
export interface EscortCat { group: THREE.Object3D }
export type LeadFn = (cat: EscortCat, dt: number, catPos: XZ | undefined, hold: (...args: unknown[]) => void) => unknown;
export interface EscortOwner { setLead(cat: EscortCat, fn: LeadFn | null): unknown }

/** The card for one new ability (src/skills.js entries, or a caller's own words). */
export interface UnlockSkill { name?: string; effect?: string; feat?: unknown; kicker?: string }

/** The cloud's four hop calls (src/cloud.js). */
export interface HopCloud {
  hopOpen(code: string, secret: string): Promise<{ status: string; hop?: unknown; waiting?: unknown }>;
  hopAnswer(code: string, secret: string, accept: boolean): Promise<string>;
  hopJoin(hop: string): Promise<{ status: string; ticket?: unknown }>;
  hopPoll(ticket: string | null): Promise<{ status: string; code?: unknown }>;
}
/** What onChange is handed at every change of a hop. */
export interface HopView { phase: string; hop?: string | null; code?: string; error?: string }
