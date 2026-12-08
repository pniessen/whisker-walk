// The den's Upstairs rooms, start-up side: catalogue rows and spot ids only, no art and no words (the words are
// src/upstairswords.js, the art src/world/upstairs*.js and src/world/playroom*.js, both lazy). Imports nothing, so
// den.js and the save code can read it at no cost.
//
// THE SAVE (owner's decision 1a, 2026-12-07): no new key. A room is a den item with no spot ('room1' in den.owned),
// its pieces are den items, and its six spots are more keys of den.placed. THE IDS ARE APPEND-ONLY, like DEN_ITEMS:
// every one is somebody's bought room or piece.
//
// Prices (decision 2a): rooms 800 / 1,600 / 2,400; room 1's six pieces 80 to 160 (720 in all). Rooms 2 and 3 are not
// built yet (decision 4: ask the children first), so they have a price on their door and no id here.
/** @typedef {import('./types/save.js').DenItem} DenItem */
/** @typedef {import('./types/save.js').DenSpot} DenSpot */

// The three doors on the landing, in order (decision 3a). Only room 1 is a real room yet.
export const ROOM_ORDER = Object.freeze(['room1', 'room2', 'room3']);
export const ROOM_PRICES = Object.freeze({ room1: 800, room2: 1600, room3: 2400 });

/** @type {Record<string, DenItem>} */
export const ROOM_ITEMS = Object.freeze({
  room1: Object.freeze({ name: 'The Playroom', price: ROOM_PRICES.room1, room: true }),
});

// Room 1's six pieces: placed only on room 1's spots (`forRoom`). The Travelling Cart's den pieces may stand there too.
/** @type {Record<string, DenItem>} */
export const PLAYROOM_ITEMS = Object.freeze({
  kickerfish: Object.freeze({ name: 'Kicker Fish', price: 80, forRoom: 'room1' }),
  toymobile: Object.freeze({ name: 'Hanging Mobile', price: 100, forRoom: 'room1' }),
  tunnelmaze: Object.freeze({ name: 'Tunnel Maze', price: 120, forRoom: 'room1' }),
  ropebridge: Object.freeze({ name: 'Rope Bridge', price: 120, forRoom: 'room1' }),
  climbwall: Object.freeze({ name: 'Climbing Wall', price: 140, forRoom: 'room1' }),
  ballpit: Object.freeze({ name: 'Ball Pit', price: 160, forRoom: 'room1' }),
});

// Room 1's six spots, in the Playroom's own frame (a 10 x 10 room centred on the origin, open to the south like the den;
// src/world/playroom.js). Two metres apart at least, 1.3 m clear of the walls, and every spot north of the camera wedge
// or beside it (test/upstairs.test.js checks both, and the flood-fill with the widest piece in every spot).
/** @type {readonly DenSpot[]} */
export const PLAYROOM_SPOTS = Object.freeze([
  Object.freeze({ id: 'p1-a', x: -3.4, z: -3.4 }),
  Object.freeze({ id: 'p1-b', x: 0, z: -3.6 }),
  Object.freeze({ id: 'p1-c', x: 3.4, z: -3.4 }),
  Object.freeze({ id: 'p1-d', x: -3.5, z: 0 }),
  Object.freeze({ id: 'p1-e', x: 3.5, z: 0 }),
  Object.freeze({ id: 'p1-f', x: 0, z: -0.8 }),
]);

/** spot id -> the room it is in */
export const ROOM_OF_SPOT = Object.freeze(Object.fromEntries(PLAYROOM_SPOTS.map((s) => [s.id, 'room1'])));
