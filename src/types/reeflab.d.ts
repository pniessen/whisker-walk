// The drawing kit reeflabparts.js hands to reeflabhull.js (the hull file imports no three, so it takes this shape).
import type * as THREE from 'three';

/** The kit: `THREE` itself, the colour-and-tone helpers, the box and cylinder makers and the dome's numbers. */
export interface HullEnv {
  THREE: typeof THREE;
  tone: (g: THREE.BufferGeometry, hex: number) => THREE.BufferGeometry;
  bx: (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, ry?: number) => THREE.BufferGeometry;
  cy: (rt: number, rb: number, h: number, x: number, y: number, z: number, hex: number, seg?: number) => THREE.BufferGeometry;
  COL: { domeOut: number };
  dome: { x: number; z: number; r: number };
  domeWall: number;
  domeRise: number;
  floorY: number;
}
