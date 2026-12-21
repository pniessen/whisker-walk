// Shapes of the knockable props (src/knockables.js): the curated entry, the live item, its private fall.
import type * as THREE from 'three';

/** One curated knockable (propsFor(areaId).knockables): where it stands on its ledge and where it lands. */
export interface KnockSpec { id: string; kind: string; x: number; z: number; y: number; fallTo: { x: number; z: number; y?: number } }

/** One knockable on a walk: its meshes, whether it is down, and the seconds of fall still to play. */
export interface KnockEntry { id: string; kind: string; group: THREE.Group; decal: THREE.Mesh; down: boolean; anim: number }

/** Its curated fall, kept off the public shape. */
export interface KnockMotion { x: number; z: number; ledgeWorldY: number; from: THREE.Vector3; to: THREE.Vector3; yaw: number; tip: number }
