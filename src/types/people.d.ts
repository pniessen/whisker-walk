// The people kit (src/people/): a person's spot, look, body, figure and the shapes the gaze, scratch and bumps pass around. Types only.
import type * as THREE from 'three';
import type { bodyDims } from '../people/look.js';

export type PersonKind = 'child' | 'older' | 'adult';
export interface Garment { kind: string; color: number; color2?: number }
/** The spot a person stands on, and any part of their look dressed by hand. */
export interface PersonDef {
  x?: number;
  z?: number;
  kind?: string;
  sex?: string;
  height?: number;
  girth?: number;
  skin?: number;
  hairStyle?: string;
  /** A name in look.js HAIR, or a colour. */
  hairColor?: string | number;
  top?: Partial<Garment>;
  bottom?: Partial<Garment>;
  shoes?: number;
  hat?: Garment | null;
  glasses?: boolean;
  /** A winter scarf's colour (none: no scarf). */
  scarf?: number;
  /** Mittens' colour (none: bare hands). */
  mittens?: number;
  /** Held in the right hand (src/people/carry.js). */
  carry?: Held | null;
  /** A cheek mark's colour. */
  facePaint?: number | null;
  /** A pair's child, dressed by hand: what it holds, and its own overrides. */
  carryKid?: Held | null;
  kid?: Partial<PersonDef>;
}
export interface Held { kind: string; color: number }
export type BodyDims = ReturnType<typeof bodyDims>;
/** What bodyDims reads of a look. */
export interface BodyOf { height: number; kind: string; sex: string; girth: number }
export interface PersonLook extends BodyOf {
  skin: number;
  hairStyle: string;
  hair: number;
  top: Garment;
  bottom: Garment;
  shoes: number;
  hat: Garment | null;
  glasses: boolean;
  scarf?: number;
  mittens?: number;
  carry: Held | null;
  facePaint: number | null;
  seed: number;
  dims: BodyDims;
}

export type JointName =
  | 'root' | 'pelvis' | 'chest' | 'neck' | 'head' | 'eyeL' | 'eyeR' | 'mouth'
  | 'upperArmL' | 'forearmL' | 'handL' | 'upperArmR' | 'forearmR' | 'handR'
  | 'thighL' | 'shinL' | 'footL' | 'thighR' | 'shinR' | 'footR';
/** A bone of a built figure: every one hangs from its parent bone, or the figure. */
export type Joint = THREE.Bone & { parent: THREE.Object3D };
export type Detail = 'near' | 'far';
export interface Person {
  figure: THREE.Group;
  mesh: THREE.SkinnedMesh;
  look: PersonLook;
  bones: Record<JointName, Joint>;
  skeleton: THREE.Skeleton;
  geometries: Record<Detail, THREE.BufferGeometry>;
  detail: Detail;
  inView: boolean;
  /** Kept the far figure however near (index.js). */
  holdFar: boolean;
  rest: Record<string, THREE.Vector3>;
  target: { rot: Float32Array; pelvis: Float32Array };
  stats: { nearTris: number; farTris: number; joints: number };
  setDetail(d: string): void;
  dispose(): void;
}

/** One part of a person before the merge (parts.js). */
export interface PersonPart { geo: THREE.BufferGeometry; tag: string; joint: string }
/** A hair shell's shape (shapes.js HAIR_STYLES). */
export interface HairStyle { top?: number; front: number; side: number; back: number; thick?: number; flare?: number; reach?: number }

export interface PoseSpec { mode?: string; t?: number; walked?: number; reducedMotion?: boolean }
export interface GazeOpts { target?: THREE.Vector3 | null; reducedMotion?: boolean; near?: boolean | null; turnBody?: boolean }

/** A tapered capsule, base to tip. */
export interface EarCapsule { a: THREE.Vector3; b: THREE.Vector3; r0: number; r1: number }
/** Her head and body, world space (reach.js catVolumes). */
export interface CatVolumes {
  head: THREE.Sphere;
  headFlat: number;
  body: { a: THREE.Vector3; b: THREE.Vector3; r: number };
  ears: EarCapsule[];
  earN: number;
}
export interface ScratchOpts { headTop?: THREE.Vector3 | null; volumes?: CatVolumes | null; mayPlan?: boolean }

export interface BumpCircle { x: number; z: number; r: number }
/** The legs' frames in a held pose (pose.js legPose). */
export interface LegPose {
  pelvis: number[];
  pelvisRot: number[];
  thighL: number[];
  thighR: number[];
  shinL: number[];
  shinR: number[];
}
