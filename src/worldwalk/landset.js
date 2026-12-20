// The places and roads the 3-D land is shaped from. A place behind a ?switch (Sunset Savanna, ?savanna=0 turns it off) adds its terrace, its pull on the coast and its road to the
// land only when the switch is on in the address when the map loads, so with it off the land, the coast and every road are exactly as before.
import { LAYOUT, GATEWAYS } from '../worldmap.js';
import { savannaOn } from '../savannaflag.js';

const on = (/** @type {string} */ id) => id !== 'savanna' || savannaOn();
export const LAND_LAYOUT = Object.freeze(Object.fromEntries(Object.entries(LAYOUT).filter(([id]) => on(id))));
export const LAND_GATEWAYS = Object.freeze(GATEWAYS.filter((g) => on(g.to)));
