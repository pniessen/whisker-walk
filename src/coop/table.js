// Which places couch play is ready in. A world in the registry (src/world/registry/<id>.js) is READY WITHOUT A ROW, so a new
// world is two-player from the start (test/coopworlds*.test.js runs the couch place checks over every one of them); only a
// solo one has a false row here, and its card says the same (features/worlds/<id>.json, the coop key; test/worldmanifest.test.js
// holds the two together). Every other place is "not ready" until its row says `true`, with its own tests;
// test/coopseam.test.js fails if a place in CATALOG.areas has neither, so a new place is not forgotten.
import { REGISTRY_IDS } from '../world/areas.js';

/** @type {Record<string, boolean>} */ export const COOP_READY = {
  neighborhood: true, // milestone 1: two pads, two cats, one shared camera (src/coop/index.js)
  woods: true, river: true, moor: true, pines: true, docks: true, den: true, // milestone 3: the open places (test/coopm3.test.js, test/coopbudget.test.js)
  farm: true, // M5(b): test/coopm5farm.test.js
  park: true, seaside: true, // M5(d): test/coopm5park.test.js, test/coopm5seaside.test.js
  fair: true, // M5(e): test/coopm5fair.test.js
  roofs: true, // M5(f): test/coopm5roofs.test.js
  gorge: true, // M5(c): test/coopm5gorge.test.js
  market: true, // M5(b): test/coopm5market.test.js
  house: true, // M5(d): test/coopm5house.test.js
  lighthouse: true, // M5(d): test/coopm5lighthouse.test.js
  greenhouse: true, moon: true, reef: true, crystal: true,
  snowville: true, treehouse: true, jungle: true,
  garden: false, // the Secret Garden (behind the den's flap) is a solo place for now
  skyreach: false, // the glide prototype (?skyreach=1): solo only
  upstairs: false, playroom: false, // the den's Upstairs (?upstairs=1): solo places, like the garden
  venice: true, // couch play for the gondola ride (test/coopm5venice.test.js)
  terraces: false, floatingmarket: false, // registry worlds held solo: cat two is pushed a few cm into a wall of round colliders on the way up
  piratecove: false, // registry world held solo: a stuck cat two can be hopped onto the level above cat one's
};

export const coopReady = (/** @type {string} */ areaId) => COOP_READY[areaId] ?? REGISTRY_IDS.includes(areaId);
