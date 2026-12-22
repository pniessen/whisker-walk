// Red Rock Desert's undergrowth: the nature kit pieces it uses, gathered in one module that redrockdesertundergrowth.js imports lazily (so the meadow code stays in this one chunk, not in the
// shared kit chunks other worlds download). The kit's own files are named one by one (never the natureplant.js door) for the same reason.
export { makeFlowers } from './natureplantflora.js';
export { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
export { tierName } from './natureplantbase.js';
