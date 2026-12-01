// The walk session as src/main.js reads and writes it (the full field list, with who sets each, is src/game/session.js).
// Only what main.js touches is typed here, and each rig keeps to the calls main.js makes on it.
import type * as THREE from 'three';
import type { createFx } from '../fx.js';
import type { CatLook } from './save.js';
/** A per-frame helper: main.js calls update() on it and uses nothing else. */
export interface FrameRig { update(...args: unknown[]): unknown }
/** The soft bumps (people) player.update keeps her out of. */
export type Bumps = { x: number; z: number; r: number }[];
/** The corner map's inputs main.js mutates every frame. */
export interface MapFrame { race: WalkSession['race'] | null; quest: WalkSession['quest']; scenics: unknown; visitedScenics: unknown; remotes: { x: number; z: number; color: number }[]; camp: unknown; posts: unknown; ladder?: boolean }
export interface WalkSession {
  scene: THREE.Scene;
  areaData: { bounds: { minX: number; maxX: number; minZ: number; maxZ: number }; colliders: unknown[]; scenics: unknown; waters: unknown[] };
  areaId: string;
  areaLife: FrameRig;
  tier?: { name?: string; label?: string };
  ground: { flat?: boolean; y: (x: number, z: number) => number };
  reducedMotion?: boolean;
  weather: FrameRig & { condition: string; rainbowVisible: boolean; rainbowPos: { x: number; z: number } };
  cat: THREE.Group;
  pose: unknown;
  playerId?: string;
  net?: { sendEvent(ev: object): void; sendState(...args: unknown[]): void } | null;
  remotes: FrameRig & { list: { water: { placed: boolean }; group: THREE.Object3D; speed: number; breed: string; look: CatLook | null }[]; placed: { group: THREE.Object3D; breed: string; look: CatLook | null }[] };
  remoteToy: { pos: [number, number] };
  toy: FrameRig & { mesh: THREE.Object3D; active: boolean; held: boolean };
  toyGhost: THREE.Object3D;
  carry: { items: FrameRig };
  fx: ReturnType<typeof createFx>;
  clanFight: { key(k: string): void; abort(): void; uiShowing?: string; cameraSubject?: unknown; update(...args: unknown[]): unknown };
  clanCats: FrameRig; strayCats: FrameRig; denCats: FrameRig; kittenEnc: FrameRig; intruders: FrameRig; rival: FrameRig;
  fair: FrameRig & { late(...args: unknown[]): unknown; riding?: unknown; show?: { bumps?: Bumps } };
  farm: FrameRig; market?: FrameRig; job?: { update(...args: unknown[]): unknown; afterCamera(...args: unknown[]): unknown } | null;
  find: FrameRig; holidayFinds?: { update(...args: unknown[]): unknown; handle(...args: unknown[]): boolean };
  goldMice: FrameRig & { checkFind(pos: THREE.Vector3, y: number): { id: string } | null; remove(id: string): void };
  critters: FrameRig & { bumps?: Bumps }; dog: FrameRig; ghosts: FrameRig; knockables: FrameRig; tippables: FrameRig; pushThroughs: { update(...args: unknown[]): { by: number; kind: string }[] };
  traversal: FrameRig & { late(...args: unknown[]): unknown }; secrets: FrameRig; scent: FrameRig;
  ambient: FrameRig; balloons: FrameRig; clouds: FrameRig; decals: FrameRig; fish: FrameRig; grass: FrameRig; paws: FrameRig;
  shadows: FrameRig; skyLife: FrameRig; water: FrameRig; waterDress: FrameRig; wind: FrameRig;
  rustle?: FrameRig; stripTiles?: FrameRig; treeFade?: FrameRig; birthday?: FrameRig; fightCam?: FrameRig;
  splash: FrameRig & { track(...args: unknown[]): void };
  chatBubbles?: FrameRig; chatWheel?: { openFromKeyboard?: () => void; closeFromKeyboard?: () => void };
  sendPhrase(...args: unknown[]): void;
  storyCard?: { open(): void; update(...args: unknown[]): unknown };
  findCard?: unknown; crossing?: unknown;
  goals?: { goals: { id?: string; duo?: boolean; done?: boolean }[]; note(type: string): unknown };
  quest?: { state?: string } | null; questGiver?: { marker?: THREE.Object3D } | null;
  race: FrameRig & { state: string; currentRing: number; finishLabel: string; timeMs: number };
  raceDate: string; raceRingShown: number | null;
  minimap?: { show(): void; hide(): void; update(...args: unknown[]): void } | null; minimapShown: boolean | null;
  campMarker?: unknown; postMarkers?: unknown; scenicsVisited: unknown;
  prompt?: unknown; chasing?: unknown; perched?: boolean; cameraMode?: boolean; walkingOn?: unknown;
  started?: boolean; healthy?: boolean; resumeTries?: number; wasZooming?: boolean;
  discoveryCount: number; rankTitle?: string; chatHintPending?: boolean; tKeyTold?: boolean; slowmoTime: number; freezeTime: number; moveLines?: string[] | null;
  zoomTrailAccum: number; netSendAccum: number; climbAccum: number;
}
