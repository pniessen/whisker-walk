// Shapes src/pushthrough.js builds and keeps: the cat flaps and the cat-sized hedge gaps.
import type * as THREE from 'three';
import type { XZ } from './render.js';

/** One row of propsFor(areaId).flaps. */
export interface PushFlap extends XZ { id: string; kind: string; rotY: number; width: number }
/** One flap or gap on this walk, as createPushThroughs lists it. */
export interface PushEntry { id: string; kind: string; group: THREE.Group; swing: number; vel: number; pushed: boolean }
/** One push worth a sound; `by` is the mover's index. */
export interface PushEvent { id: string; kind: string; by: number }
/** What buildGate and buildHedge hand back: the moving pieces. */
export interface PushParts { swingers: THREE.Group[]; hedges: THREE.Group[]; spin: { lean: number; flutter: number }[] }
/** An entry's pieces and its geometry (ax, az along the frame; nx, nz the way through). */
export interface PushRig extends PushParts, XZ { half: number; lastPush: number; ax: number; az: number; nx: number; nz: number }
/** What is remembered of one mover: where it was, and its last definite side of each entry. */
export interface PushMoverRecord extends XZ { frame: number; sides: Int8Array }
