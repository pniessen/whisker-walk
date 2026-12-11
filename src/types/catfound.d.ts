// The cat's found outfits (src/cat/found*.js), its back items (src/cat/backitems.js) and the lazy suit kit
// (src/cat/suitkit.js): what model.js hands their builders. Types only.
import type * as THREE from 'three';
import type { torsoRetarget } from '../cat/torso.js';

/** A colour a painter returns for a vertex: a hex, or a colour already made. */
export type Hex = number | THREE.Color;
/** A painter: the colour at a vertex (x, y, z). */
export type PaintAt = (x: number, y: number, z: number) => number;

/** Where a found face piece sits on the head (model.js addFoundFace). */
export interface FaceAt { k: number; x: number; y: number; z?: number; starZ: number; skull: number[] }
/** Hagrid's found hat's anchors (model.js addPrizeHead's). */
export interface HenHeadAt { k: number; y: number; rx: number; rz: number; ringY?: number }
/** Where a found neck piece goes round the neck (model.js addFoundNeck). */
export interface NeckAt { k: number; y: number; z: number; ringR: number; ringBack: number; tilt: number }
/** A found collar's ring and where its charm hangs (model.js buildCollar). */
export interface CollarAt { ringR: number; tubeR: number; charmPos: THREE.Vector3 }
/** A found collar's dressing of the collar group and its ring. */
export type CollarDress = (group: THREE.Group, ring: THREE.Mesh, at: CollarAt) => void;
/** A gingham (or striped, or net) cloth's tones and its band's and knot's. */
export interface Kerchief { cloth: readonly number[]; band: readonly number[]; knot: readonly number[]; net?: number; stripe?: number }

/** What model.js hands a feet item (found boots, the suit's boots). Methods, so model.js's own helpers fit. */
export interface FeetKit { plainPaw(leg: THREE.Object3D): THREE.Mesh; mat(colour: number): THREE.Material; PAW_Y: number }
/** What model.js hands a floating back item (foundbody.js FOUND_FLOATS). */
export interface FloatKit {
  onBack(x: number, y: number, z: number): ReturnType<typeof torsoRetarget>;
  floatOn(piece: THREE.Object3D, tie: THREE.Vector3): unknown;
  floatString(tie: THREE.Vector3, top: THREE.Vector3, r: number): THREE.Mesh;
  ball(r: number, color: number, sx?: number, sy?: number, sz?: number, wSeg?: number, hSeg?: number): THREE.Mesh;
  mat(colour: number): THREE.Material;
}

/** The outer surface a back item rests on: 'fur', 'shell' (a coat) or 'cape'. */
export type Cover = string;
/** A spot on the back (backitems.js backAnchor): the point, its outward normal, the forward tangent. */
export interface BackAnchor { at: THREE.Vector3; n: THREE.Vector3; fwd: THREE.Vector3 }
/** A vertex of a backitems.js grid: where, its colour, and which way its face points. */
export interface GridVert { p: THREE.Vector3; c: Hex; out?: THREE.Vector3 | null }
/** A back item's build options (backitems.js), `fx` the body's width factor. */
export interface BackOpts { bodyScale: readonly number[]; cover: Cover; simple: boolean; fx: number }
/** A row of a lathe: [t along the axis, radius, colour]. */
export type LatheRow = [number, number, Hex];
/** A wing's panel (backitems.js WINGS.fore / hind). */
export interface WingShape { len: number; from: number; to: number; shape: number[][] }

/** A frame on the suit's shell (suitkit.js Detail.frame): origin, out, toward the tail, across. */
export interface ShellFrame { p: THREE.Vector3; n: THREE.Vector3; az: THREE.Vector3; ax: THREE.Vector3 }
/** A rising bubble on the dive helmet (suitkit.js). */
export interface SuitBubble { from: number; count: number; cx: number; cy: number; cz: number; phase: number; period: number; base?: ArrayLike<number> }
/** What model.js hands the suit's body piece. */
export interface SuitBodyKit { coatShell(color: number | null, paint: () => number, segs: number[]): THREE.Mesh; look: string; simple: boolean; bodyScale: readonly number[] }
/** A found neck piece's builder (foundneck.js FOUND_NECKS). */
export type NeckBuild = (head: THREE.Object3D, a: NeckAt) => void;
