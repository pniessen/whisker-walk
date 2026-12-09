// The Old House's furniture builders (houseparts.js, housewingparts.js): the Piece they draw on and the footprint they get.
import type * as THREE from 'three';

/** The surface of houseparts.js's Piece that a builder uses (the class itself is not exported). */
export interface HousePiece {
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, look: string, skip?: string[] | null): void;
  prim(geo: THREE.BufferGeometry, look: string, x: number, y: number, z: number, turn?: ((g: THREE.BufferGeometry) => unknown) | null): void;
  cyl(r0: number, r1: number, y0: number, y1: number, seg: number, look: string, x: number, z: number, turn?: ((g: THREE.BufferGeometry) => unknown) | null): void;
}
/** What a builder is told of its piece: the footprint size (and the rest of the placed record). */
export interface HouseDims { w: number; d: number; h: number; [k: string]: unknown }
export type HouseBuilder = (p: HousePiece, f: HouseDims) => void;
