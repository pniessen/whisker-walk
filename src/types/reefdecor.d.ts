// Shapes of the Reef's seabed decor plan (src/world/reefdecor.js) and what draws it (src/world/reefdecorparts.js).

/** A spot's colour story: a habitat zone, or 'open' sand. */
export type DecorZone = 'kelp' | 'coral' | 'flats' | 'deep' | 'open';
/** The families the scatter places (DECOR_SALT also has 'sand', which only the patches of the floor use). */
export type DecorFamily = 'arch' | 'pile' | 'wood' | 'fan' | 'head' | 'sponge' | 'anem' | 'grass' | 'star' | 'urchin' | 'shell' | 'dollar' | 'pebble' | 'ripple';
/** An item's footprint: a plain radius, or an object with one and extra fields for the item. */
export type DecorFoot = number | { r: number; extra?: object };
/** What scatterFamily takes beside the family. */
export interface DecorFamilyOptions { n: number; sep?: number; rad: number; lo: number; hi: number; foot: DecorFoot | ((rng: () => number) => DecorFoot); placed?: DecorPlaced[] | null; edge?: number }
/** A big thing already placed: its spot and footprint. */
export interface DecorPlaced { x: number; z: number; f: number }
/** One patch centre of a family. */
export interface DecorPatch { x: number; z: number; half: number; zone: DecorZone; fam: DecorFamily; pyaw: number }
/** One placed item. */
export interface DecorItem extends DecorPatch { r: number; yaw: number; c: number; s: number; t: number }
/** The whole plan: every family's items, and the seagrass beds' centres. */
export type DecorPlan = Record<DecorFamily, DecorItem[]> & { grassPatches: DecorPatch[] };
