// Shapes shared by the cat's part builders (src/cat/tufts.js, face.js, ruff.js, scarmesh.js, limbs.js, hen.js).
import type * as THREE from 'three';

/** What the part builders read of a cat's style row (model.js STYLE, customcats.js lookToStyle, a clan coat). */
export interface CatStyle {
  base: THREE.ColorRepresentation; belly: THREE.ColorRepresentation; accent: THREE.ColorRepresentation;
  scale?: number; stripes?: unknown; points?: boolean; patches?: boolean; cow?: boolean; fluffy?: boolean; tufts?: boolean;
  body?: readonly number[]; tailPlume?: number; tailFluff?: number; tagCollar?: unknown;
}
/** A cat's worn items by slot (model.js buildCat's `accessories`). */
export type CatWear = Partial<Record<'collar' | 'head' | 'face' | 'neck' | 'body' | 'back' | 'feet', string | null>>;

/** Fur collected in plain arrays (tufts.js), in a part's frame. */
export interface TuftOut { pos: number[]; nor: number[]; col: number[]; idx: number[] }
/** One root of a band: the root, the surface's normal, the fur's direction and its reach. */
export interface TuftStation { P: readonly number[]; N: readonly number[]; T: readonly number[]; r: number }
/** A root on the torso (tufts.js torsoTufts), with its undeformed unit direction `u`. */
export interface TorsoRoot { u: number[]; P: number[]; N: number[]; T: number[]; r: number }
export type FurKind = 'kitten' | 'short' | 'long' | 'fluffy';
export interface LockOpts {
  len: number; width: number; rise?: number; droop?: number; bend?: number; rings?: 2 | 3; closed?: boolean;
  colourAt: (t: number, into: number[]) => void; thick?: number; sink?: number; edgeShade?: number;
}
export interface BandOpts {
  len: number; mid?: number; edge?: number; closed?: boolean;
  colourAt: (j: number, k: number, into: number[]) => void; sink?: number; round?: number;
}
/** A lying tail's curve (torso.js SIT_TAIL, NAP_TAIL, lyingTail). */
export interface TailCurve { rotX: number; pivotX: readonly number[]; pivotY: readonly number[]; stretch?: number }
/** Where the bib's locks hang (ruff.js RUFF.FRINGE.LOCKS). */
export interface BibLockSpot { edge: number; spread: number; y: number; z: number; rise: number }

/** The whisker pads and chin in head space (model.js CAT_MUZZLE). */
export interface Muzzle { padAt: readonly number[]; padHalf: readonly number[]; chinAt: readonly number[]; chinHalf: readonly number[] }
/** A face scar's or a body scar's strips, collected (scarmesh.js layScar, layNick). */
export interface ScarOut { points: THREE.Vector3[]; normals: THREE.Vector3[]; under: THREE.Color[]; strips: number[]; units: number }
/** A point on a surface a scar is laid on. */
export interface ScarHit { point: THREE.Vector3; normal: THREE.Vector3; colour: THREE.Color }
/** One scar site's lines (scarmesh.js SCAR_LAYOUT, scarmark.js SCAR_MARKS). */
export interface ScarLines {
  dir: readonly number[]; ref: readonly number[]; toward: readonly number[] | 'out';
  slant: number; length: number; width: number; gap: number; single?: boolean;
}
/** What hangMesh is handed. */
export interface ScarMeshSpec {
  rest: ArrayLike<number>; restNormal: ArrayLike<number>; colours: ArrayLike<number>; under: ArrayLike<number>;
  strips: readonly number[]; split: number; earSplit: number; earKey: string | null;
}
/** A child of the head that may be a sphere (its geometry's parameters, when it has them). */
export type ParamMesh = THREE.Mesh<THREE.BufferGeometry & { parameters?: { radius?: number } }, THREE.MeshStandardMaterial>;
/** An ear a nick is laid on: a shell ear (backAt) or the old cone. */
export type EarMesh = THREE.Mesh<THREE.BufferGeometry & { parameters?: { radialSegments: number; radius: number; height: number } }, THREE.MeshStandardMaterial>;

/** A fold's arrays (limbs.js attachFolds, bakedFold). */
export interface Fold {
  pos: THREE.TypedArray; nor: THREE.TypedArray; box: THREE.Box3; paw: THREE.Vector3; pawRotX: number; lie?: boolean; col?: Float32Array;
}
/** One leg's shape in a fold (limbs.js fold()). */
export interface FoldShape { points: readonly (readonly number[])[]; radii: readonly number[]; paw: readonly number[]; pawRotX: number; flat: number }
/** A row of limbs.js FOLDS, read as one shape. */
export interface FoldSpec { crouch: boolean; drop?: number; ground?: boolean; lie?: boolean | 'front'; seamReach?: number; front?: FoldShape; hind?: FoldShape }
/** The seams' pose for a fold (limbs.js attachFolds `seam`). */
export interface FoldSeam { key: string; pose: (kind: string) => { matrix: ArrayLike<number>; scale: number[] } }

/** Hagrid's fight rig (henfight.js ensureRig). */
export interface HenRig {
  bodyGeo: THREE.BufferGeometry; winglessGeo: THREE.BufferGeometry; wings: THREE.Group[]; hipY: number[]; tailScale: number;
}
