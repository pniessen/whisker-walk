// Shapes of the strip tiles (src/render/striptiles.js, tilesplit.js; the arithmetic is src/world/strips.js).
import type * as THREE from 'three';
import type { Bounds, XZ } from './render.js';

export interface Tile extends Bounds { index: number }
export interface Layer { id: string; show: number; hide: number }

/** The small things of one tile, by kind. */
export interface Tussock extends XZ { s: number; h: number }
export interface Cattail extends XZ { h: number }
export interface Marigold extends XZ { s: number }
export interface Pebble extends XZ { r: number }
export interface SmallLayer { reed?: XZ[]; tussock?: Tussock[]; cattail?: Cattail[]; marigold?: Marigold[]; stone?: Pebble[] }

/** The three flat arrays the small things are written into. */
export interface TriWriter {
  pos: Float32Array; nor: Float32Array; col: Float32Array;
  readonly count: number;
  reset(): void;
  normal(x: number, y: number, z: number): void;
  colour(r: number, g: number, b: number): void;
  vertex(x: number, y: number, z: number): void;
}
/** One small kind, whatever its item's own shape (a method, so each kind's narrower item fits). */
export interface SmallKind { triangles: number; write(w: TriWriter, item: XZ, i: number, seed: number): void }

export interface StripTree extends XZ { kind: string; scale?: number }

interface StripBase { areaId: string; id: string; tiles: readonly Tile[]; layers?: readonly Layer[]; layerIds?: readonly string[] }
/** A frozen core's stream: its things are already in the scene. */
export interface CoreStrip extends StripBase { prebuilt: true }
/** A strip that grows: its tiles are built from their content. */
export interface GrownStrip extends StripBase {
  prebuilt?: false;
  content(index: number): { trees: StripTree[]; small: SmallLayer };
  buildTree(tree: StripTree, opts: { wind?: unknown }): THREE.Object3D;
}
export type Strip = CoreStrip | GrownStrip;

export interface Occluder { obj: THREE.Object3D | null }

export interface TreeRecord { g: THREE.Object3D; occ: Occluder[]; geos: number; mats: number; meshes: number; casters: number; triangles: number }
/** What one built slot of a grown strip holds. */
export type LiveSlot =
  | { trees: TreeRecord[]; mesh?: undefined; triangles?: undefined }
  | { trees?: undefined; mesh: THREE.Mesh | null; triangles: number };

export interface StandInPart { pos: number[]; nor: number[]; col: number[]; index: number[] }
export interface Rising { obj: THREE.Object3D; t: number; sx: number; sy: number; sz: number }

export interface StripTilesOptions {
  strips?: readonly Strip[];
  wind?: { remove?(object: THREE.Object3D): unknown } | null;
  treeFade?: () => { add(occluder: Occluder): unknown; remove(object: THREE.Object3D | null): unknown } | null | undefined;
  decals?: { addStatic(object: THREE.Object3D): unknown; removeStatic(object: THREE.Object3D): unknown } | null;
  occluders?: Occluder[] | null;
  tier?: () => { shadowMinPart?: number } | null | undefined;
  reducedMotion?: boolean;
  now?: (() => number) | null;
  frameTriangles?: number;
  frameMs?: number;
  compile?: (() => void) | null;
}

export type Runs = ReturnType<typeof import('../render/runs.js').createRuns>;
/** What one core stream has of the scene, by slot key. */
export interface CoreRecord {
  trees: Map<string, THREE.Object3D[]>;
  runs: Map<string, Runs[]>;
  meshes: { mesh: THREE.Mesh; runs: Runs }[];
  proxies: Map<unknown, StandInPart[]>;
  triangles: Map<unknown, number>;
}
