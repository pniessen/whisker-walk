// The life context the Moon's walk hands createMoonLife (src/world/moonlife.js): walk.js's life context plus the Moon's area pieces (world/moon.js).
// Fields it only passes on to the Moon's other lives are `unknown` here: those lives say what they read.
import type * as THREE from 'three';
import type { createMoonSound } from '../world/moonsound.js';

export interface MoonLifeCtx {
  scene: THREE.Scene;
  reducedMotion?: boolean;
  tier?: { shadows?: boolean } | null;
  progression: { state: object };
  ground?: { y: (x: number, z: number) => number };
  colliders?: readonly unknown[];
  perches?: unknown;
  log?: unknown;
  audio?: (NonNullable<Parameters<typeof createMoonSound>[0]> & { fanfare?: () => unknown, stopAmbient?: () => unknown }) | null;
  doc?: Document;
  win?: Window;
  clock?: unknown;
  pads?: unknown;
  roomSeed?: unknown;
  visits?: unknown;
  boundOn?: unknown;
  stages?: { drawn: Record<string, boolean>, pending: string[], stop?: () => void } | null;
  sendEvent?: unknown;
  jf?: { quiet?: boolean } | null;
}

/** A moving thing the Moon's life reads where it is (her position, a camera's). */
export interface MoonXZ { x: number; z: number }

/** What the Moon's life reads and writes on the walk's session each frame. */
export interface MoonSession {
  hopLift: number;
  pounceTime?: number;
  perched?: boolean;
  cat?: THREE.Object3D;
  fx?: { burst: (at: THREE.Vector3, color: number, n: number, o: { ttl: number, gravity: number, speed: number, size: number }) => void };
  collectibleMeshes?: Map<string, THREE.Object3D>;
  goldMice?: { list: { group?: THREE.Object3D }[] };
}

/** What build() leaves for moonlate.js to draw a late stage the same way (world/moon.js `ctl.env`). */
export interface MoonLateEnv {
  B: unknown;
  wingOpts: { lite: boolean, low: boolean };
  decor: (kit: ReturnType<typeof import('../world/moonparts.js').createKit>, M: ReturnType<typeof import('../world/moonparts.js').moonMaterials>, has: Record<string, boolean>) => void;
}

/** The Old Relay Station's state while the walk lasts (moonlate.js stationBegin). */
export interface MoonLateStation {
  rings: unknown[];
  said: boolean;
  fader: ReturnType<typeof import('../world/moonfade.js').createFader> | null;
  live: { update: (dt: number, t: number, catPos: MoonXZ | null | undefined) => void, group: THREE.Object3D, dispose: () => void } | null;
}

/** The Moon life's own state that moonlate.js reads and writes (`L` in world/moonlife.js). Fields it only passes on are `unknown`. */
export interface MoonLateL {
  scene: THREE.Scene;
  audio?: unknown; log?: unknown; send?: unknown; perches?: unknown; tier?: unknown; spot?: unknown;
  reducedMotion: boolean;
  stages: { drawn: Record<string, boolean>, pending: string[], env?: MoonLateEnv } | null;
  /** The area's collider list (walk.js's own, which moonlate.js adds rings to and takes them out of). */
  colliders: unknown[];
  closed: Set<string>;
  rings: Map<string, unknown[]>;
  said: Set<string>;
  slots: Record<string, { set(r: unknown): void, real: unknown }>;
  spottable: unknown[];
  base: { notice: (id: string) => void, refresh?: () => void };
  deep: { refresh?: () => void };
  mk: Record<'star' | 'launch' | 'jump' | 'bound' | 'rover' | 'job', () => unknown> & { robots: () => { spottable: unknown[] } };
  /** Set (moonlife.js) before the rings close, so before any stage is applied. */
  fader: ReturnType<typeof import('../world/moonfade.js').createFader>;
  st?: MoonLateStation | null;
}

/** What the idle ring's schedule reads of the Moon's lives (moonlate.js createIdle; moonlife.js hands them in). The marks it only compares are `unknown`. */
export interface MoonIdleParts {
  base: { state: { record: { step: unknown, cells: unknown }, carrying?: number | null, pip: unknown, beat: unknown }, goalNow: () => { x: number, z: number, g: { kind: string } }, finds: number, calls: number, autoCall: (first: boolean) => void };
  launch: { state: { carryingCard: unknown, flight: unknown, reply: unknown, open: unknown } };
  star: { state: { open: unknown } };
  job: { state: { taken: unknown, next: unknown, glove: unknown, done: unknown } };
  rover: { riding: unknown };
  jump: { last?: unknown };
  deep: { state: { finale: number | null } };
  progression?: { state?: { moon?: { scope?: number, stamp?: number } } } | null;
  finale: number;
}
