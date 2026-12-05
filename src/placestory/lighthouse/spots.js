// Pebble on Gull Rock: where things are. Plain data, over Lighthouse Point's ground (world/lighthouseplan.js: the plateau is 6
// high and ends at x -40; Gull Rock is a flat top of 1.9 m round (-45.5, -30); the long gap leaps between (-39.65, -30) and
// (-43.9, -30), so the posts stand clear of that line). test/pebblestory.test.js checks every spot on the real plan.
export const TOP = 6; // the plateau's and the rock's height
export const POST_H = 0.8; // the line runs from post top to post top
export const NEAR_POST = Object.freeze({ x: -39.4, z: -31.4 });
export const FAR_POST = Object.freeze({ x: -45, z: -31.4 });
export const PEBBLE_AT = Object.freeze({ x: -46.1, z: -29.4 });
export const BISCUIT_AT = Object.freeze({ x: -39.3, z: -32.7 });
export const LAY_AT = Object.freeze({ x: -38.6, z: -30.7 }); // where the right rope waits by the near post
export const PORCH = Object.freeze({ x: -28, z: -7 }); // the paw prints start here
export const LIP = Object.freeze({ x: -39.2, z: -31.9 }); // and end here
export const BLANKET_AT = Object.freeze({ x: -26, z: -6.4 });
export const SPLASH_AT = Object.freeze({ x: -42.3, y: 0, z: -31.4 });

// The three coils: by the upturned boat, by the cottage wall, at the back of the cave. Plain coils of rope lie at all three
// places already, so these have red-bound ends.
export const COILS = Object.freeze([
  Object.freeze({ id: 'frayed', big: true, furry: true, x: 3.4, z: 29 }),
  Object.freeze({ id: 'short', big: false, furry: false, x: -32.5, z: -10.8 }),
  Object.freeze({ id: 'sound', big: true, furry: false, x: -14.8, z: -19.4 }),
]);
export const RIGHT = 'sound';

export const TAKE_R = 0.9; // m: beside a coil or the blanket
export const NEAR_R = 1.5; // by the near post
export const FAR_R = 1.2; // by the rock's post
export const PEBBLE_R = 1.1; // beside her
export const SEEN_R = 15; // on the plateau this near her, she has been seen
export const SHOW_R = 48; // the two cats are drawn within this (as world/lighthousecats.js)
export const OFFER_WAIT = 4; // s of looking before the course's offer may open
export const PULLS = 3;
