// =============================================================================
// HARVEST HOLLOW: THE PLAN (slice 1: the place). The numbers of the walkable hollow: pure data and pure functions (no THREE, no clock, no Math.random).
// hollow.js and hollowparts.js draw from these; test/hollow.contract.test.js reads them. North is -z, east is +x.
// =============================================================================

export const HOLLOW_NAME = 'Harvest Hollow';
export const HOLLOW_BOUNDS = Object.freeze({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 });
export const HOLLOW_SPAWN = Object.freeze({ x: 0, z: 26 });
