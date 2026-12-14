// Shapes inside game/guidewalk.js: the live lesson's running state (`rt`) and what it holds.
import type * as THREE from 'three';
import type { createTutorial } from '../tutorial.js';
import type { createLeader } from '../leadwait.js';
export interface GuideXY { x: number; z: number }
/** The walk session fields the guide reads and writes (the full list is src/game/session.js). */
export interface GuideSession {
  errandRows?: { id: string; text: string; type: string; target: number; progress: number; done: boolean }[] | null;
  lesson?: GuideLesson | null;
  areaData: { bounds: unknown; collectibles?: { id: string; x: number; z: number; y?: number }[] };
  ground?: { flat?: boolean; canStep: (ax: number, az: number, bx: number, bz: number) => boolean; y: (x: number, z: number) => number };
  cat: THREE.Object3D;
  camera?: THREE.Camera;
  scene?: THREE.Object3D;
  toy?: { mesh: THREE.Object3D; claimed?: boolean } | null;
  scent?: { trailTo?: (from: GuideXY, to: GuideXY, opts: object) => void };
  strayCats?: { setCalm?: (on: boolean) => void };
  clanCats?: unknown;
  hints?: { setBlocked?: (on: boolean) => void };
  goals?: { goals: unknown[]; [key: string]: unknown } | null;
  collectibleMeshes: Map<string, unknown>;
  walk: { carried: number; carryCap: number };
  prompt?: { kind: string; data?: unknown } | null;
  fx?: { burst: (...args: unknown[]) => void; popup?: (...args: unknown[]) => void };
  campMarker?: { pulse?: string } | null;
  quest?: { state?: string } | null;
  race?: { state?: string } | null;
  job?: unknown;
  reducedMotion?: boolean;
}
/** The lesson a walk starts with (lessonFor), plus what the guide adds while it runs. */
export interface GuideLesson {
  kind: string; resumed?: boolean; finished?: boolean; open?: boolean; skipped?: boolean; pace?: number; room?: boolean;
  heldGoals?: GuideSession['goals']; gift?: number; walkable?: (x: number, z: number) => boolean;
  stray: { name: string; group: THREE.Object3D; [key: string]: unknown };
  cat?: { name?: string; group: THREE.Object3D; [key: string]: unknown } | null;
  camp: { x: number; z: number; r?: number };
  tutorial: ReturnType<typeof createTutorial>;
}
/** A leading cat (escort): the leader, the way it is walked, and the child it is coming to. */
export interface GuideEscort {
  cat: unknown;
  leader: ReturnType<typeof createLeader>;
  way: (from: GuideXY, to: GuideXY) => GuideXY[];
  coming: false | { standoff: number; speed: number };
  replan: number;
  comeTo(child: GuideXY, opts?: { standoff?: number; speed?: number }): void;
  tick(dt: number, child: GuideXY): void;
  leadTo(dest: GuideXY, opts?: object): void;
  release(): void;
}
/** The running state of the live lesson: the first walk fills the first half, the camp walk the second, the finished first walk only kind to tut and idle. */
export interface GuideRt {
  kind: string; session: GuideSession; L: GuideLesson; name: string | null; wobble: () => number;
  e: GuideEscort; tut: ReturnType<typeof createTutorial>; idle?: boolean;
  last: GuideXY; moved: number; accum: number; trailIn: number; restIn: number; slow: boolean;
  target: (GuideXY & { id?: string }) | null; ring: THREE.Object3D | null; freeIn: number | null; demoIn: number | null;
  facts: { moved: number; active: boolean; guideDist: number; canFeed: boolean; hasTreasure: boolean };
  turns: number; stillS: number; outS: number; turnGap: number; relead: boolean; camp: { x: number; z: number; r?: number }; wayFrom: (from: GuideXY) => GuideXY[];
  atTreasure: boolean; tring: THREE.Object3D | null; unlook?: () => void; yarnRing: THREE.Object3D | null; viewed: boolean;
  t: number; hereFor: number; waited: number; arrived: boolean; done: boolean; chip: boolean; objective: boolean;
}
