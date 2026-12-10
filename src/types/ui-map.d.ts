// Shapes of the corner map (ui/minimap.js, minimapmath.js) and the world map's pan (ui/mapframe.js, mappan.js).
import type { Bounds, Disc, XZ, GrassFootprint } from './render.js';

/** A view of the world map, in board units. */
export interface MapView { x: number; y: number; w: number; h: number }
/** The drawn world; one without x/y starts at 0 0. */
export interface MapWorld { x?: number; y?: number; w: number; h: number }
export interface MapBox { w: number; h: number }
/** A circle a tap can land on; `next` carries the "where next" ring. */
export interface MapTarget { x: number; y: number; r: number; next?: boolean }
export interface MapPanOpts { world?: MapWorld; targets?: readonly MapTarget[]; focus?: readonly number[] | null; view?: MapView | null; onView?: (v: MapView) => void }
export interface MapPanApi { view: MapView | null; detach(): void; pan(dxPx: number, dyPx: number): void; zoom(dir: string): void; scale(): number }

/** Where the cat is and the camera's yaw, as the corner map is told each frame. */
export interface MiniView { cx: number; cz: number; heading: number }
/** The same, with how it is being drawn. */
export interface DiscView extends MiniView { mode: string; radiusM: number; radiusPx: number }
/** Pixels from the disc centre. */
export interface MapUV { u: number; v: number }
export interface MapMarker extends XZ { kind: string; n?: number; dim?: boolean; filled?: boolean; color?: number | string; pulse?: string; faces?: string; still?: boolean }
/** What mapMarkers reads of a walk's frame. */
export interface MiniFrame {
  camp?: (XZ & { color: number | string; pulse?: string }) | null;
  posts?: readonly (XZ & { faces: string })[] | null;
  ladder?: boolean;
  race?: { state: string; rings: readonly XZ[]; currentRing: number; pad?: XZ | null } | null;
  quest?: { state: string; target: XZ } | null;
  scenics: readonly (XZ & { id: string })[];
  visitedScenics: { has(id: string): boolean };
  remotes: readonly (XZ & { color: number | string })[];
  guide?: XZ | null;
  cuePin?: (XZ & { still?: boolean }) | null;
}

/** A deck as an area records it: a rect has only the min/max keys, a strip only its ends and halfW (told apart by x1). */
export interface MapDeckRecord extends Bounds { x1: number; z1: number; x2: number; z2: number; halfW: number }
export type MapDeck = ({ kind: 'strip'; x1: number; z1: number; x2: number; z2: number; halfW: number }) | (Bounds & { kind?: undefined });
/** A water as an area records it: a circle has x, z, r; a rect has the min/max keys. */
export interface MapWaterRecord extends Disc, Bounds { kind: string; islands?: readonly Disc[]; decks?: readonly MapDeckRecord[] }
export type MapWater = (({ kind: 'circle'; islands?: undefined } & Disc) | ({ kind: 'rect'; islands?: Disc[] } & Bounds)) & { decks: MapDeck[] };
export interface MapShape extends Bounds { tone?: string }
/** What buildMapLayer reads of a built area; `waters` are MapWaterRecord and `colliders` are Disc (the co-op session types them as unknown). */
export interface MapAreaData {
  mapGround?: number; groundBounce?: number; bounds?: Bounds; waters?: readonly unknown[]; mapShapes?: readonly MapShape[];
  mapVersion?: number; caves?: readonly { mouth: XZ }[]; colliders?: readonly unknown[];
}
/** The world shapes the corner map draws. */
export interface MapLayer {
  ground: string; edge: Bounds | undefined; water: MapWater[]; paths: Extract<GrassFootprint, { kind: 'strip' }>[]; rock: MapShape[];
  mapVersion: number; caves: XZ[]; blocks: Disc[]; trees: Disc[]; refresh?: () => void;
}
export interface MinimapOpts { areaId: string; layer?: MapLayer | null; mode?: string; onToggle?: () => void; getIsTouch?: () => boolean }
