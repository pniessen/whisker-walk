// The two little pure helpers the Lighthouse beauty passes share (they used to be copied into each detail file): a smoothstep clamped to 0..1, and a seeded hash 0..1 (no random number, no clock).
export const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Whether a walk in room `seed` is the 1-in-n one for the rare thing keyed (a, b). Pure; no seed, no walk. */
export const walk = (seed, a, b, n) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * a + b) * n) === 0;
/** A day-span of the clock, 0..1: eased in over f hours from a, eased out over f hours to b. Pure. */
export const span = (h, a, b, f) => { const x = ((h % 24) + 24) % 24; return x >= a && x < b ? sst((x - a) / f) * sst((b - x) / f) : 0; };
