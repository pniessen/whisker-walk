// Shapes for the Farm's animals (src/farm*.js) and the walk camera's tree fade (src/treefade.js).
import type * as THREE from 'three';
import type { XZ, XYZ, Disc, Bounds } from './render';

/** A skin's colour at a corner: a hex, or two hexes and how far between them. */
export type ColorFn = (x: number, y: number, z: number, u: number, v: number) => number | [number, number, number];
export type UvFn = (x: number, y: number, z: number, u: number, v: number) => readonly number[];
export type BulgeFn = (x: number, y: number, z: number) => number;
export type PointFn = (x: number, y: number, z: number) => number;
/** One cross-section handed to farmshapes.js's loft(). */
export interface LoftKey { y?: number; z?: number; w?: number; up?: number; down?: number; r?: number; nt?: number; nb?: number; pinch?: number }
export interface LoftOpts { around?: number; along?: number; level?: boolean; color?: number | ColorFn; uv?: UvFn | null; tipStart?: number; tipEnd?: number; bulge?: BulgeFn | null }
export interface AtOpts { mid?: number; nt?: number; nb?: number; pinch?: number }
export interface BallOpts { around?: number; rings?: number; color?: number | ColorFn; scale?: number[] | null }
export interface PutOpts { scale?: number[]; pre?: number[]; rot?: number[]; at?: readonly number[] }

export interface FarmArea {
  anchors: { hayloft: XZ; hayloftNest: XYZ; tractorNest: XZ; rafters: XYZ };
  colliders?: Disc[];
  bounds?: Bounds;
  waters?: import('./nia15b').FarmWater[];
  jobFlags?: { nest?: unknown };
}
export interface FarmAnimal { id: string; type: string; x: number; z: number; yaw: number; scale?: number; hidden?: boolean; moving?: boolean }
/** The parts farmanimals.js itself reaches (farmpose.js turns the rest). */
export interface FarmParts { mouth: THREE.Object3D }
export interface FarmView { a: FarmAnimal; group: THREE.Group; parts: FarmParts; phase: number; seed: number; k: { mooAt: number; stride?: number } }
export interface FarmPerch { ride?: string; y?: number }
export interface FarmSession { perched?: FarmPerch | null; pounceTime?: number; carry?: { mouth?: { held?: { id?: string } | null } } }
export interface FarmPlayer { speed?: number; zooming?: unknown; inWater?: unknown }

export type FadeShape = { t: 'cyl'; x: number; z: number; r: number; y0: number; y1: number; p: number } | { t: 'ell'; x: number; y: number; z: number; r: number; ry: number; p: number };
/** A marked part of a merged mesh (world/viewfade.js). */
export interface FadePart { update(dt: number, v: FadeView, v1: FadeView | null, reducedMotion?: boolean): unknown; warm(on: boolean): unknown; dispose(): void }
/** A tree, lamp or building the fade may act on (fightcam.js findOccluders, treefade.js findFadeOccluders). */
export interface FadeOccluder {
  obj: THREE.Object3D | null; x: number; z: number; R: number; top: number; shapes?: FadeShape[];
  box?: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
  near?: number; nearCat?: number; stand?: THREE.Object3D; index?: number; view?: FadePart;
}
export type FadeMesh = THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>;
/** A Group tree's fade state; meshes to windows are filled at its first fade. */
export interface FadeTree {
  occ: FadeOccluder; obj: THREE.Object3D; tree: boolean; op: number; swapped: boolean; winHidden: boolean;
  meshes: FadeMesh[]; originals: (THREE.Material | THREE.Material[])[]; clones: (THREE.Material | THREE.Material[])[];
  base: number[]; trunk: boolean[] | null; cache: Map<THREE.Material, THREE.Material>; windows: THREE.Object3D[];
}
/** One pine of a merged stand. */
export interface StandTree { occ: FadeOccluder; st: FadeStand; tree: boolean; index: number; op: number; clones: THREE.Material[] }
export interface FadeStand {
  group: THREE.Object3D; ok: boolean | null; meshes: THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>[];
  originals: THREE.Material[]; base: number[]; trunk: boolean[]; per: number[]; trees: StandTree[]; shown: string | null; applied: boolean;
}
export interface FadeView { cam: XYZ; far: XYZ; shy: XYZ; look: XYZ; dist: number }

/** A perf log row (src/perflogcore.js cleanRow): the start fields or the walk fields, by `kind`. */
export interface PerfRow {
  kind: string; time: string; device: string; build: string; memoryGB: number | null;
  app?: boolean; firstFrameS?: number | null; firstWalkS?: number | null; launch?: number | null;
  place?: string; rung?: number | null; tier?: string; medianMs?: number | null; p95Ms?: number | null; slowShare?: number | null; frames?: number | null;
  thermal?: unknown; lowPower?: boolean; draws?: number | null; triangles?: number | null; cpuMs?: number | null; cpuP95Ms?: number | null; drawMs?: number | null; gpuWaitMs?: number | null; pxRatio?: number | null;
}
/** Anything claiming to be a row, before it is cleaned. */
export type PerfRaw = Partial<Record<keyof PerfRow, unknown>> | null | undefined;

export type ReportKind = 'session' | 'walk' | 'step' | 'warn' | 'use';
/** What src/telemetry.js reportRow is handed; every field is checked there. */
export type ReportFields = Partial<Record<'build' | 'device' | 'memoryGB' | 'app' | 'place' | 'rung' | 'tier' | 'medianMs' | 'p95Ms' | 'slowShare' | 'thermal' | 'lowPower' | 'firstFrameS', unknown>>;
export type KeyStore = Pick<Storage, 'getItem' | 'setItem'>;

export interface Capsule { x1: number; z1: number; x2: number; z2: number; r: number }
export interface KeepOut { rects?: Bounds[]; capsules?: Capsule[]; margin?: number; onlyOn?: Bounds[] }
/** A deck is a strip (x1..halfW) or a rectangle (minX..maxZ), told apart by x1. */
export interface KeepOutDeck extends Bounds { x1: number; z1: number; x2: number; z2: number; halfW: number }
export interface KeepOutWater { id?: string; kind?: string; decks?: KeepOutDeck[] }
export interface KeepOutArea { keepOut?: KeepOut | null; bounds?: Bounds | null; waters?: KeepOutWater[] }
export type KeepOutShape = { kind: 'rect'; r: Bounds; margin: number } | { kind: 'capsule'; c: Capsule };

export type Walkable = (x: number, z: number) => unknown;
export type CanStep = ((ax: number, az: number, bx: number, bz: number) => unknown) | null;
export interface PathMemo { w?: number; h?: number; cell?: number; ok?: Int8Array }

export interface Vault { v: number; salt: string; iterations: number; wraps: { id: string; iv: string; key: string }[]; iv: string; data: string; digest: string }
export type RandomBytes = (n: number) => Uint8Array<ArrayBuffer>;

/** One hole of a secret tunnel, as written in src/tunnel.js's table. */
export interface TunnelRow {
  id: string; pair: string; x: number; z: number; faces: 'north' | 'south' | 'east' | 'west'; to: string; twin: string;
  look: keyof typeof import('../world/tunnelend.js').TUNNEL_SOLIDS; animal: string; foliage?: number;
}
export type TunnelEnd = Readonly<TunnelRow & { arrive: Readonly<{ x: number; z: number; yaw: number }> }>;
/** What the tunnels read of the save. */
export interface TunnelState { edition?: string; journal?: Record<string, unknown> }
export interface TunnelProgression { state?: TunnelState; recordSighting(id: string): unknown; addPoints(n: number): unknown }
