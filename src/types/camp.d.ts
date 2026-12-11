// Shapes for world/camp.js: the clan camp's dressing records and the frame its two rock seats are built in.
import type * as THREE from 'three';

/** A spot on the ground. */
export interface Pt { x: number; z: number }
/** A round footprint. */
export interface Disc extends Pt { r: number }
/** One bramble clump of the ring: where, its scale, its height, its turn. */
export interface Clump extends Pt { s: number; h: number; rot: number; row?: number; gate?: boolean }
/** One point along a bramble cane, with its radius. */
export interface CanePoint { x: number; y: number; z: number; w: number }
/** A camp's bramble ring: its clumps and the canes woven along it. */
export interface Ring { clumps: Clump[]; canes: CanePoint[][] }
/** A triangle of a berry (or bud), three corners and its middle. */
export type Tri = THREE.Vector3[] & { mid?: THREE.Vector3 };
/** What the Highrock and the High Stone are drawn with: the pile's spot, the clan's rock and moss colours. */
export interface RockOpts { kill?: Pt | null; rock?: number | THREE.Color; moss?: number | THREE.Color }
/** The frame a leader's seat is built in (rockFrame): the rock's spot, the turn, and the triangle lists rockStones adds to. */
export interface RockFrame {
  ox: number; oz: number; top: number; away: number; bx: number; bz: number; side: number;
  toXZ: (u: number, v: number) => number[];
  pos: number[]; tints: number[]; tint: number; crk: number[];
  tri: (p: number[], q: number[], r: number[], c?: number[]) => void;
  moss?: (x: number, y: number, z: number, ny: number) => number;
}
/** The part of an area addCamp reads: its ground (y at x, z) and its colliders. */
export interface CampArea { ground?: { flat?: boolean; y: (x: number, z: number) => number } | null; colliders: Disc[] }
