// Shapes the Lighthouse's rare surprise (world/lighthousewonders.js) is drawn with (lighthousealive.js hands both in each frame).

/** The camera's place and axes, each [x, y, z]. */
export interface WonderView { cam: number[]; right: number[]; up: number[]; fwd: number[] }
/** Writes one triangle (positions [x,y,z], colours [r,g,b]); false once the pool is full. */
export type WonderEmit = (a: number[], b: number[], c: number[], ca: number[], cb: number[], cc: number[]) => boolean;
