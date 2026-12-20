// Shapes the Rooftops crossings and marks builder takes (src/world/roofsrossings.js), handed over by roofs.js.
/** A rectangle on the roofs: a house block, the terrace. */
export interface RoofRect { x0: number; x1: number; z0: number; z1: number }
/** A house block as roofs.js keys it by id (only the fields the marks use). */
export interface RoofBlock extends RoofRect { id: string; kind: string; y: number }
import type * as THREE from 'three';
/** The materials roofs.js builds (roofsMaterials() plus buildMaterials()'s own: the paint, the washing, the wall). */
export type RoofMats = ReturnType<typeof import('../world/roofsparts.js').roofsMaterials> & {
  paint: THREE.MeshStandardMaterial; cloth: THREE.MeshStandardMaterial; wall: THREE.Material;
};
/** The heights of the roof levels the crossings stand on. */
export interface RoofLevels { WAREHOUSE: number }
/** The context drawCrossings reads: the levels, the terrace, the cloth colours and the ridge tile colour. */
export interface CrossingContext { L: RoofLevels; TERRACE: RoofRect; CLOTHS: readonly number[]; RIDGE_TILE: number }
/** The context drawMarks reads: the terrace, the blocks, which house a position is by, and a house's look. */
export interface MarkContext { TERRACE: RoofRect; BLOCK: Record<string, RoofBlock>; houseAt: (x: number) => number; lookOf: (k: number) => { wall: number } }
