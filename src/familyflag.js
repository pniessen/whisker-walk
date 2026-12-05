// DEFAULT: OFF (a build constant: true only in the private family build, vite --mode family).
// Whether this is the private family build (vite --mode family, vite.config.js). A literal false in
// every other build (the define), so what hangs on it is dropped from the public bundle; in plain
// Node, where nothing defines it, it reads false. Holds no family data: only the flag.
// @ts-ignore build-time define, not declared (globals.d.ts is off limits)
export const IS_FAMILY = typeof __PRIVATE_FAMILY__ !== 'undefined' && __PRIVATE_FAMILY__ === true;
// The family's own house as a place (docs/family-private.md): in CATALOG.areas only in the family build, open from the start,
// free, both editions, a town place on the world map (worldmap.js). Empty in every other build (IS_FAMILY is a literal false).
export const FAMILY_AREAS = IS_FAMILY ? Object.freeze({ family: Object.freeze({ name: 'Our House', price: 0, requires: Object.freeze({ area: 'neighborhood', walks: 0 }) }) }) : Object.freeze({});
