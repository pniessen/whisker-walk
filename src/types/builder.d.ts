// Shapes the cat-free builder (src/world/builder.js) passes around. Types only: nothing here runs.
import type * as THREE from 'three';

/** A point or a vector: [x, y, z]. */
export type Vec3 = number[];

/** A rectangle given by its centre and half-extents. */
export interface Rect {
  cx: number;
  cz: number;
  ex: number;
  ez: number;
}

/** The seeded hash a world builder threads through its parts: h(i) is a number in [0, 1). */
export type Hasher = (i: number) => number;

/** A facet's colour by facet number. */
export type FaceColor = (f: number) => THREE.Color;

/** What pieceKit hands back: boxes, solids and polygons collected for one merge. */
export interface Kit {
  box(w: number, h: number, d: number, x: number, y: number, z: number, hex: THREE.ColorRepresentation, opts?: { rz?: number; turn?: number }): void;
  solid(geo: THREE.BufferGeometry, x: number, y: number, z: number, hex: THREE.ColorRepresentation): void;
  poly(points: Vec3[], out: Vec3, hex: THREE.ColorRepresentation, turn?: number): void;
  merged(): THREE.BufferGeometry;
}

/** A rectangle given by its edges. */
export interface Bounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** A house's look (see DRESSED HOUSES in builder.js), after the defaults are merged in. */
export interface HouseLook {
  roof: 'pyramid' | 'frontGable' | 'sideGable';
  door: number;
  trim: number;
  shutters: number | null;
  flowerBox: boolean;
  entry: string;
  chimney: number[] | null;
  gable: number;
  roofHex: number;
  bareRoof?: boolean;
}

/** One horizonBand edge style row (EDGE_STYLES): the fields differ by style, so all are optional. */
export interface EdgeStyle {
  step: number;
  greens: number[];
  len: number;
  depth: number;
  hMin: number;
  hMax: number;
  rMin: number;
  rMax: number;
  wMin: number;
  wMax: number;
  blades: number;
  lift: number;
  gate: number;
  gateH: number;
  crowns: number[];
  trunk: number;
  tree: string;
  max: number;
  jitter?: number;
  arcs?: number[][];
  trees?: boolean | number[][];
  treeSkip?: number;
  greys: number[];
  cap: number;
  gorse: number;
  bloom: number;
  gorseH: number;
  treeShape: { trunk: number[]; r: number[]; ry: number; lean: number };
  sapling: { r: number; h: number; sides: number };
  tufts: number;
  post: number[];
  postH: number;
  rope: number;
  huts: [number, number][];
  trim: number;
  chair: number;
  chairRed: number;
}

/** A place on a ground's edge or far tree row where a piece goes. */
export interface EdgeSpot {
  x: number;
  z: number;
  yaw: number;
  kind: string;
  u: number | null;
  ox?: number;
  oz?: number;
  r?: number;
}

/** A spot to stay clear of (a gap in an edge): centre and radius. */
export interface Gap {
  x: number;
  z: number;
  r: number;
}

/** What horizonBand's `edge` option holds. */
export interface Edge {
  half: number;
  style: string;
  gaps?: readonly Gap[];
  props?: readonly { x: number; z: number; yaw?: number; kind: string }[];
  rect?: Rect | null;
  avoid?: number[][];
}

/** horizonBand's `sideTints`: a hex (or colour) for each side. */
export interface SideTints {
  north: THREE.ColorRepresentation;
  east: THREE.ColorRepresentation;
  south: THREE.ColorRepresentation;
  west: THREE.ColorRepresentation;
}

/** One triangle: three corners. */
export type Tri = number[][];

/** A rooftop row's arc: where along the perimeter (u) and how many blocks. */
export interface RooftopRow {
  from: number;
  to: number;
  count: number;
}

/** What house() takes as its `look`: any of a look's fields (the roof as a plain string, checked where it is used). */
export type HouseLookInput = Omit<Partial<HouseLook>, 'roof'> & { roof?: string };

// The water footprints, as waterClearance takes them.
type Waters = Parameters<typeof import('../world/water.js').waterClearance>[0];

// horizonBand's options (world/horizonband.js says what each one does).
export interface HorizonBandOptions {
  kind?: string;
  inner: number;
  outer: number;
  color?: THREE.ColorRepresentation;
  height?: number;
  wavelength?: number;
  salt?: number;
  flat?: number;
  ramp?: number;
  taper?: number;
  around?: number;
  outSegs?: number;
  blocks?: number;
  avoid?: Waters;
  headland?: { x: number; z: number; r: number; h?: number } | null;
  sideTints?: SideTints | null;
  rooftops?: (RooftopRow & { style?: string; height?: number; legacyHeight?: number }) | null;
  closeWater?: boolean;
  keepLow?: readonly { x1: number; z1: number; x2?: number; z2?: number; r: number }[];
  nearColor?: THREE.ColorRepresentation | null;
  edge?: (Omit<Edge, 'avoid'> & { avoid?: Waters }) | null;
  shoreLip?: { width: number; color: THREE.ColorRepresentation } | null;
  rect?: Rect | null;
  windowGap?: number;
}
