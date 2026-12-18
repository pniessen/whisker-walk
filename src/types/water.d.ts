// Shapes of the water surface and its bank dressing (src/render/water.js, waterdress.js).
import type * as THREE from 'three';
import type { Bounds, Disc, XZ } from './render.js';

/** A dry disc cut out of a rect water. */
export type Island = Disc;
interface WaterBase { id?: string; shallow?: number; shores?: readonly string[]; islands?: readonly Island[]; decks?: readonly unknown[] }
export interface CircleWater extends WaterBase { kind: 'circle'; x: number; z: number; r: number }
export interface RectWater extends WaterBase, Bounds { kind: 'rect' }
/** One `waters` footprint record. */
export type WaterShape = CircleWater | RectWater;
/** A footprint as an area hands it to createWater, before `kind` is narrowed. */
export interface WaterRecord { id?: string; kind: string; shores?: readonly string[] }

/** A stretch of a water's outline, from a to b. */
export interface ShorePiece { ax: number; az: number; bx: number; bz: number; id?: string }

/** Shallow, deep and foam as [r, g, b] 0-255 sRGB. */
export interface RampColors { shallow: number[]; deep: number[]; foam: number[] }
/** A water's tint at one time of the evening. */
export interface EveningTint { mul: readonly number[]; glow: number }
export type Evening = 'sunset' | 'dusk' | null;

export interface WaterOptions {
  y?: number; color?: number; shores?: readonly string[]; quality?: string | { name?: string } | null; reducedMotion?: boolean;
  segments?: number; shelf?: number; foam?: number; foamStrength?: number; colors?: Partial<RampColors>; seed?: number;
  waters?: readonly WaterShape[]; glare?: number; specCap?: number; envIntensity?: number; style?: string;
  evening?: Record<string, EveningTint> | null; sparkle?: number;
}

/** What createWater returns. */
export interface WaterHandle {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  footprint: WaterShape;
  y: number;
  color: number;
  style: string;
  waters: readonly WaterShape[] | undefined;
  evening: Record<string, EveningTint> | null;
  tier: 'high' | 'low';
  animated: boolean;
  textures: { color: THREE.DataTexture; roughness: THREE.DataTexture | null; normal: THREE.DataTexture | null };
  rampSize: number[];
  update(dt?: number): void;
  dispose(): void;
}

/** What the bank dressing reads of a built area. */
export interface DressArea { bounds?: Bounds; colliders?: Disc[]; waters?: WaterShape[]; waterFx?: WaterHandle[] }
export interface DressOptions { areaId: string; areaData: DressArea; tier?: string | { name?: string } | null; reducedMotion?: boolean; keepOut?: Disc[]; evening?: Evening; debug?: boolean }
/** An area's own changes to the bank dressing (waterdress.js AREA_KNOBS). */
export interface Knobs { horizon?: number; step?: number; boxDead?: number; boxTaper?: number; light?: boolean; biteScale?: number; stoneEvery?: number; riffleEvery?: number; riffleJit?: number; rifflePerStop?: number; riffleLateral?: number; riffleClear?: number }

export interface Chain { pts: XZ[]; closed: boolean }
/** A rounded bank corner as authored (BANK_FILLETS). */
export interface FilletSpec { x: number; z: number; r: number; wx: number; wz: number }
export interface Fillet extends FilletSpec { fillY: number; fillTop: number; samples: { x: number; z: number; nx: number; nz: number }[] }

/** One sample along a bank: where it is, its arc length and the normal onto the land. */
export interface BankSample extends XZ { s: number; nx: number; nz: number; x0?: number; z0?: number; nx0?: number; nz0?: number; bite?: number; fillTop?: number; fillY?: number; fillet?: Fillet; k?: number }
/** A sample after biteChain: its true shore point, normal and bite are filled in. */
export interface BittenSample extends BankSample { x0: number; z0: number; nx0: number; nz0: number; bite: number; fillY: number }
export interface Sampled { samples: BankSample[]; closed: boolean; length: number }

/** One band vertex row: offset, y, colour, alpha, foam flag, swash metres. */
export type BandRow = [number, number, THREE.Color, number, number, number];
export interface RunCtx {
  seed: number; waterY: number; rows: number; foamC: THREE.Color; foamA?: number; noStones?: boolean;
  profile(p: BankSample, ctx: RunCtx): BandRow[];
  stoneSeed?: number; stoneEvery?: number; period?: number; fillY?: number; biteKind?: 'stream' | 'pond' | null;
  chainClosed?: boolean; chainLength?: number; fillets?: Fillet[] | null; undecked?: WaterShape[];
}
export interface BankCtx extends RunCtx { period: number; colors: { wet: number; damp: number; alpha?: number }; undecked: WaterShape[]; stoneSeed: number; fillY: number; wetC: THREE.Color; dampC: THREE.Color }
export interface SeaCtx extends RunCtx { fadeFrom?: number; fadeTo: number }
export interface RiffleCtx extends RunCtx { halfW: number }
export interface Run { samples: BankSample[]; closed: boolean; w: WaterShape; ctx: RunCtx; stone?: number }

/** A stone of the stones mesh; a riffle stone also has its water, its centre's y and the surface it breaks. */
export interface Stone extends XZ { r: number; spin: number; tone: number; y?: number; floor?: number; water?: string }
export interface TriSink { pos: number[]; col: number[]; tri(a: number[], b: number[], d: number[], hex: number, up?: boolean): void }

/** The area ground's grid, ready to sample. */
export interface GroundSampler {
  inv: THREE.Matrix4; nmat: THREE.Matrix3; width: number; height: number; ws: number; hs: number;
  attrs: [string, THREE.BufferAttribute][]; local: THREE.Vector3; nrm: THREE.Vector3;
}
export type GroundMesh = THREE.Mesh<THREE.PlaneGeometry, THREE.Material | THREE.Material[]>;
