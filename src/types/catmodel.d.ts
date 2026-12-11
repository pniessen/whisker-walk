// Shapes shared by the cat's model and animator (src/cat/).
import type * as THREE from 'three';
import type { lookToStyle } from '../customcats.js';
import type { FOUND_BODY } from '../cat/foundbody.js';

/** A flat array of numbers that is written in place: a number[] or a typed array (a buffer attribute's). */
export interface NumArray { [i: number]: number; readonly length: number }
/** A lying tail's curve (torso.js SIT_TAIL, NAP_TAIL, lyingTail): each pivot's bend down and turn, and how long the links are. */
export interface TailCurve { pivotX: ArrayLike<number>; pivotY: ArrayLike<number>; stretch?: number }
/** A three.js object that may be a mesh (what a traverse() or a children[] lookup meets). */
export type CatNode = THREE.Object3D & { isMesh?: boolean; isSprite?: boolean; geometry?: THREE.BufferGeometry };
/** The cat's underside mesh (model.js undersideGeometry): belly, chest and ruff merged, so its geometry is indexed. */
export type Underside = THREE.Mesh<THREE.BufferGeometry & { index: THREE.BufferAttribute }>;
/** A rig part whose children may be meshes (the body, whose cape takes its sit cloth: animator.js wearClothes). */
export interface RigNode extends THREE.Object3D { children: RigNode[]; geometry?: THREE.BufferGeometry }
/** A garment's cloth laid over the haunch (model.js userData.drape.fit, animator.js layCloth). */
export interface ClothFit { geo: THREE.BufferGeometry; pos: ArrayLike<number>; nor: ArrayLike<number>; rest: { pos: ArrayLike<number>; nor: ArrayLike<number> } }
/** A STYLE row (model.js STYLE, customcats.js lookToStyle, a clan coat): its colours, and every other look field as the row has it. */
export type StyleRow = ReturnType<typeof lookToStyle> & { base: number; belly: number; accent: number };
/** A further patch built into a marking's geometry (model.js patchGeometry `more`). */
export interface MorePatch { dir: readonly number[]; halfX: number; halfZ: number; rings: number; seg: number }
/** One patch of a marking (model.js addMarking): a direction on the host sphere and its size. */
export interface Patch { dir: readonly number[]; halfX: number; halfZ: number; rings?: number; seg?: number; more?: MorePatch[]; twist?: number; uuidKey?: string }
/** A marking's patch authored as a point in its host's parent's space (model.js queue): turned into a Patch by dirOn. */
export type PatchAt = Omit<Patch, 'dir'> & { at: readonly number[] };
/** How the torso sits in the pose that goes with a fold (model.js SEAM_POSES). */
export interface SeamPose { dy?: number; z?: number; pitch?: number; lift?: boolean; hipsIn?: boolean; hipsOut?: number; scale?: readonly number[] }
/** A found cape or coat (foundbody.js FOUND_BODY): only a cape has an accent, only a coat may have a hood and its trim. */
export type FoundBody = (typeof FOUND_BODY)[keyof typeof FOUND_BODY] & { accent?: number; hood?: boolean; trim?: number };
