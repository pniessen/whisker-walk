// Shapes the Farm parts, the Crystal Cave room and the Treehouse nook take (src/world/farmparts.js, caveroom.js, treehousenook.js).

/** The options bag of the Farm's box, cyl, ball and sheet. */
export interface PartOpts { yaw?: number; pitch?: number; roll?: number; sy?: number; c?: boolean; shade?: number; sides?: number; detail?: number }
/** A spot with a facing. */
export interface FarmSpot { x: number; z: number; yaw?: number }
/** A rectangle on the ground. */
export interface FarmRect { minX: number; maxX: number; minZ: number; maxZ: number }
/** The records farm.js hands to structures(). */
export interface FarmStructures { jetty: FarmRect; trough: FarmSpot; stand: FarmSpot; shelter: FarmSpot; well: FarmSpot; beds: readonly FarmRect[] }
/** One hay bale. */
export interface FarmBale { x: number; y?: number; z: number; yaw?: number; round?: boolean }

/** A rectangle with a tag (a cave's rooms). */
export interface CaveRect extends FarmRect { tag: string }
/** What caveRoom and caveTunnel read of a cave. */
export interface CaveLike { id: string; y: number; path: readonly (readonly number[])[]; rects: readonly CaveRect[] }
/** An r, g, b colour (a THREE.Color fits). */
export interface Rgb { r: number; g: number; b: number }
/** The liner's vertex arrays (mesher() in caveroom.js). */
export interface CaveMesher { pos: number[]; col: number[]; idx: number[]; parts: Record<string, number>; vert(x: number, y: number, z: number, c: Rgb): number; tri(part: string, a: number, b: number, c: number): void }
/** The baked crystal glow a room is tinted by. */
export interface CaveCrystals { spots: readonly { x: number; z: number }[]; color?: number }
/** One stretch of a room's outline: a straight line or a quarter-turn arc. */
export interface CaveSeg { line: boolean; x0: number; z0: number; x1: number; z1: number; nx: number; nz: number; cx: number; cz: number; a0: number; R: number; len: number; s0: number }
/** One station along the tunnel: its distance, centre, leftward direction and the vertex ids of its profile. */
export interface CaveStation { s: number; x: number; z: number; lx: number; lz: number; ids: number[] }
/** One moss mound on the tunnel's floor. */
export interface CaveMound { s: number; side: number; h: number; q: { x: number; y: number; z: number }; nx: number; nz: number; fx: number; fz: number; depth: number; rad: number; tint: number }
/** What caveRoom reads of a cave: no path (the camp den has none). */
export type CaveRoomLike = Omit<CaveLike, 'path'>;

/** The Treehouse nook's frame: the day's weights (dawn, noon, gold, night). */
export interface NookRhythm { dawn: number; noon: number; gold: number; night: number }
/** One frame handed to the nook: the rhythm of the day. */
export interface NookFrame { rh: NookRhythm; dusk?: number }
/** The cat as the nook sees her. */
export interface NookCat { x: number; y: number; z: number; ok: boolean }
/** How much a visitor is in the nook right now. */
export interface NookGate { visitor: number }
/** A window of time a rare event keeps to. */
export interface NookWindow { every: number; last: number }
/** The slot layout of the nook's point clouds. */
export interface NookLayout {
  art: number, dew: number, g: number, iAcorn: number, iBird: number, iBirdS: number, iChimeG: number, iChip: number;
  iClap: number, iCord: number, iDew: number, iFeather: number, iGlideM: number, iGlideS: number, iGlint: number, iGust: number;
  iHead: number, iJarG: number, iKeepG: number, iKeepS: number, iLady: number, iMote: number, iMoth: number, iMouse: number;
  iMugS: number, iNap: number, iNapG: number, iPolG: number, iPolS: number, iPuff: number, iRing: number, iShroom: number;
  iShroomG: number, iSpiderM: number, iSpiderS: number, iSpore: number, iStar: number, iStarG: number, iStarG2: number, iSteam: number;
  iStem: number, iTail: number, iTailM: number, iTubeM: number, iTubeS: number, iWebS: number, iWish: number, iWishM: number;
  iZ: number, m: number, nGust: number, nStar: number, nTailM: number, nWish: number, s: number;
  lite?: boolean;
}
/** One Points cloud the nook writes slots into (positions xyz, colours rgba). */
export interface NookPts { pos: ArrayLike<number> & { [i: number]: number }; col: ArrayLike<number> & { [i: number]: number } }
/** The art Points: slots with an atlas cell and a scale each. */
export interface NookArt extends NookPts { cell: { [i: number]: number }; scale: { [i: number]: number } }
/** What createNook is handed (treehousefest.js). */
export interface NookHandle {
  S: NookPts; M: NookPts; G: NookPts; A?: NookPts | null; sd?: number;
  V: ReturnType<typeof import('../world/treehousevillagers.js').createVillagers>; // the villagers in the round (the firefly keeper is number 4)
  put: (pts: NookPts, i: number, x: number, y: number, z: number, r: number, g: number, b: number, a?: number) => void;
  base: { s: number; m: number; g: number }; L: NookLayout; still: boolean;
  railAt: (li: number, p: number, off: number, out: { x: number; y: number; z: number }) => unknown;
  voice?: Record<string, (...a: number[]) => void> | null;
  bridgeAt?: (li: number, x: number, z: number, out: { p: number; d: number; y: number }) => unknown;
  ground?: { y?: (x: number, z: number) => number };
  windows?: readonly unknown[];
}
