// Shapes for world/reeflabhull.js: the small drawing kit reeflabparts.js hands in, the footprint box, and the loft's ring points.
import type * as THREE from 'three';

type Geo = THREE.BufferGeometry;
/** What hullParts is handed (reeflabparts.js's hull()): three, the kit's tone/bx/cy, the lab's colours, the dome's circle and heights. */
export interface HullEnv {
  THREE: typeof THREE;
  tone: (geo: Geo, hex: number) => Geo;
  bx: (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, ry?: number) => Geo;
  cy: (rt: number, rb: number, h: number, x: number, y: number, z: number, hex: number, seg?: number) => Geo;
  COL: { readonly domeOut: number };
  dome: { readonly x: number; readonly z: number; readonly r: number };
  domeWall: number;
  domeRise: number;
  floorY: number;
}
/** The building's footprint (reeflabplan.js's LAB_BUILD). */
export interface HullBox { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number }
/** One point of the rounded footprint: place, outward normal, and which corner's arc it closes (0 for none). */
export interface RingPt { x: number; z: number; nx: number; nz: number; edge: number }
/** A ring point lifted to a height (one row of the loft). */
export interface LoftPt extends RingPt { y: number }
