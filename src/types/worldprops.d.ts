// Shapes shared by the beach dressing, the Market, the rocks and the plants (src/world/beachdress.js, market.js, rocks.js, plants.js).
import type * as THREE from 'three';
import type { Bounds, Disc, XZ } from './render.js';

/** An x, z point with an optional radius, as the prop lists hold them. */
export interface PropSpot extends XZ { r?: number; y?: number }
/** A world area's record, as far as the beach dressing reads it. */
export interface BeachArea { bounds: Bounds; spawn: XZ; pois?: XZ[]; collectibles?: XZ[]; scenics?: XZ[]; boxes?: XZ[]; tippables?: XZ[]; perches?: XZ[] }
/** One planned beach prop: a kind, a spot, a reach, and the few numbers each kind adds. */
export interface BeachItem extends Disc { kind: string; salt: number; big?: boolean; yaw?: number; tilt?: number; branch?: boolean; tide?: boolean; L: number; rad: number }
/** A planned prop before its salt is filled in (the umbrella, castles, bucket and spade carry none). */
export type BeachDraft = Omit<BeachItem, 'salt' | 'L' | 'rad'> & { salt?: number; L?: number; rad?: number };
/** The ground plane the beach paint samples: a plane mesh with its segment counts. */
export interface GroundMeshLike { geometry: THREE.BufferGeometry & { parameters: { width: number; height: number; widthSegments: number; heightSegments: number } }; material: THREE.MeshStandardMaterial; matrix: THREE.Matrix4; updateMatrix(): void }
/** An [x, y, z] corner or point. */
export type Vec3 = number[];
/** A triangle of three Vec3. */
export type Tri3 = Vec3[];

/** A Gorge ground shape: a flat or ramped rectangle (see world/gorgeshape.js). */
export interface RockShape extends Bounds { y0: number; y1: number; along: string | null; kind: string }
/** A cave or den ceiling's cap: the shape plus the top of the rock it was cut from. */
export interface RockCap extends RockShape { top: number }
/** One side of a solid column, with the breakpoints and crest flag the rock builder fills in. */
export interface RockEdge { axis: string; at: number; dir: number; t0: number; t1: number; onFrame: boolean; ts: number[]; crest?: boolean }
/** Flat positions, colours and normals of one mesh, still being filled. */
export interface RockBin { pos: number[]; col: number[]; nor: number[] }
/** The finished typed arrays of one mesh (col is null for the ledge tops). */
export interface RockArrays { pos: Float32Array; col: Float32Array | null; nor: Float32Array }
/** A scatter spot on the rock: a point, and the wall's normal where it has one. */
export interface RockSpot extends XZ { y: number; nx: number; nz: number }
/** A scree spot: a point and the wall's normal. */
export type RockFloorSpot = XZ & { nx: number; nz: number };
/** The same with every number but x and z left out, as the cave crystals take it. */
export type RockSpotLoose = XZ & Partial<RockSpot>
/** A rock recolour: (x, y, z, rgb, recess, foot) to rgb. */
export type RockTint = (x: number, y: number, z: number, rgb: number[], recess: number, foot: number) => number[];
/** What rockTerrain takes: the ground records, a seed and the switches. */
export interface RockOptions { walks: readonly RockShape[]; masses: readonly RockShape[]; ceilings: readonly RockShape[]; seed?: number; relief?: boolean; keep?: readonly Disc[]; dressing?: boolean; mouths?: readonly XZ[]; tint?: RockTint | null; tintKey?: string }
/** The mesh arrays rockArrays returns. */
export interface RockBuilt { rockFaces: RockArrays; ledgeTops: RockArrays; lips: RockArrays; shellTris: Record<string, number>; dressing: Record<string, number>; conformPasses: number }
/** rockArrays' arguments with the defaults filled in. */
export interface RockArgs { walks: readonly RockShape[]; masses: readonly RockShape[]; ceilings: readonly RockShape[]; seed: number; relief: boolean; keep: readonly Disc[]; dressing: boolean; mouths: readonly XZ[]; tint: RockTint | null }
/** What createRockRelief takes. */
export interface RockReliefArgs { walks: readonly RockShape[]; masses: readonly RockShape[]; ceilings: readonly RockShape[]; seed?: number; keep?: readonly Disc[] }
/** One vertex's move from the relief field. */
export interface RockMove { dx: number; dy: number; dz: number; recess: number; foot: number }
/** The finished dressing arrays and counts. */
export interface RockDress { rock: RockBin; lip: RockBin; lipStones: number; footBoulders: number }
/** What rockDressing takes: the records, the seed, the cave mouths, the relief field and the rock colour. */
export interface RockDressArgs { walks: readonly RockShape[]; masses: readonly RockShape[]; ceilings: readonly RockShape[]; seed: number; mouths: readonly XZ[]; field: { at(x: number, y: number, z: number): RockMove; rockAt(x: number, y: number, z: number): boolean }; rockColour: (x: number, y: number, z: number, recess: number, foot?: number) => number[] }

// ---- the Market (world/market.js) ----
/** The options one kit piece takes. */
export interface KitOpts { color?: number | null; cell?: number | null; noCast?: boolean; tag?: Record<string, unknown> | null; own?: boolean }
/** A kit: pieces by bucket (a material and whether it casts), one merged mesh each. */
export interface Kit { put(key: string, mat: THREE.MeshStandardMaterial, geo: THREE.BufferGeometry, matrix: THREE.Matrix4 | null, opts?: KitOpts): void; meshes(): THREE.Mesh[] }
/** A world spot of a lantern bulb, and its size. */
export interface LanternSpot extends XYZ3 { s?: number }
export interface XYZ3 { x: number; y: number; z: number }
/** The parts library and the materials the build hands every drawing function. */
export type MarketParts = Record<string, THREE.BufferGeometry> & { awningSheet(cell: number): THREE.BufferGeometry; dispose(): void };
export type MarketMats = Record<string, THREE.MeshStandardMaterial>;
/** The shared geometries, materials and lists a drawing function takes out of the build's bag. */
export interface MarketBag {
  PARTS: MarketParts; M: MarketMats; paint: THREE.MeshStandardMaterial;
  barrel: THREE.BufferGeometry; wheel: THREE.BufferGeometry; tyre: THREE.BufferGeometry; disc: THREE.BufferGeometry; quad: THREE.BufferGeometry; sack: THREE.BufferGeometry;
  lanterns: LanternSpot[]; poles: XYZ3[]; chimneys: XYZ3[]; basketKit: Kit; packKit: Kit; litKit: Kit; winLit: THREE.MeshStandardMaterial;
}
/** What the fountain and ground drawing read of the react geometry. */
export interface ReactGeo { fx: number; fz: number; c0: number; c1: number }
/** A stall's awning geometry. */
export interface MatrixOpts { yaw?: number; pitch?: number; roll?: number; sx?: number; sy?: number; sz?: number }
/** One stall's climbable props, the union of what plants, bric and butcher carry (world/marketplan.js STALL_PROPS). */
export interface StallProps { lz: number; lowOut: number; highOut: number; lowTop: number; highTop: number; outs: number[]; tops: number[]; blockOut: number; blockTop: number }
/** A stall's look row, with the one field only some rows carry. */
export type StallLookRow = { front?: number; [k: string]: unknown };
