// The Fairground's job (fair juggler): where things are. Plain numbers, no THREE. Every point was checked against src/world/fair.js (the spawn at (0, 47.8) faces -z, in under the gate and up the midway);
// test/jobsfair.test.js holds the helter-skelter numbers equal to the world's own and every point reachable on foot.
// The juggler of the job is the job's own figure (he stands in the cast and the fair's own juggler, who practises behind the east tents, is hidden for the walk: never two of him).

export const SPAWN = Object.freeze({ x: 0, z: 47.8 });
export const JUGGLER = Object.freeze({ x: 0, z: 38.5 }); // on the midway, between the candyfloss and the popcorn, 9 m up from the spawn, in the middle of the picture, facing the gate
export const LISTEN = Object.freeze({ x: 0, z: 41.2, r: 2.6 }); // walking up to within a few metres of him
export const PIN1 = Object.freeze({ x: -2.3, z: 30.5 }); // on the path's west edge between Tin Can Alley (-5.7, 34) and Prizes (-5.7, 26), 8 m straight down the midway from the juggler
export const PIN2 = Object.freeze({ x: -19, z: -2.5 }); // by the teacups (-26, 2), a few metres outside their fence
export const SEARCH_AT = Object.freeze({ x: PIN2.x, z: PIN2.z, r: 6 });

// The helter-skelter (world/fair.js: HELTER_AT (-33, -33), the door faces south-east). The last pin is on the gallery, a ring round the top of the tower at y 7.
export const HELTER = Object.freeze({ x: -33, z: -33 });
export const GALLERY = Object.freeze({ x: -34.65, z: -33.43, y: 7 }); // HELTER_TOP: the top perch, six hops from the ground
export const RAIL_PIN = Object.freeze({ x: -34.1, z: -33.7, y: 7.15 }); // the pin lies on the gallery floor beside the cat's landing
export const GULL = Object.freeze({ x: -33.6, z: -34.5, y: 7 }); // a gull on the gallery, beside the pin, calling
export const STAIRS = Object.freeze([ // the five landings and the top (HELTER_STAIRS, HELTER_TOP): the glowing steps up the inside
  Object.freeze({ x: -32.4, y: 1.2, z: -32.4 }), Object.freeze({ x: -33.42, y: 2.4, z: -32.26 }), Object.freeze({ x: -33.83, y: 3.6, z: -33.21 }),
  Object.freeze({ x: -33.03, y: 4.8, z: -33.85 }), Object.freeze({ x: -32.19, y: 6, z: -33.25 }), Object.freeze({ x: GALLERY.x, y: GALLERY.y, z: GALLERY.z }),
]);
export const RETRY_REACH = Object.freeze({ x: -28.8, z: -29.5 }); // outside the door, on the ground
export const MAT = Object.freeze({ x: -27.63, z: -31.87 }); // where the cat steps off the slide's mat (anchors.helterSlideOff): the pin lies here
export const SLIDE = Object.freeze([ // the slide's centre line, top to bottom, every sixth point of HELTER_SLIDE: the pin tumbles down it
  [-34.76, 6.8, -34.66], [-33.59, 6.54, -35.38], [-32.19, 6.28, -35.34], [-31.03, 6.02, -34.55], [-30.48, 5.77, -33.23], [-30.73, 5.51, -31.82], [-31.72, 5.25, -30.75],
  [-33.15, 4.99, -30.39], [-34.55, 4.73, -30.86], [-35.49, 4.47, -32.04], [-35.64, 4.21, -33.55], [-34.94, 3.96, -34.91], [-33.6, 3.7, -35.69], [-32.04, 3.44, -35.61],
  [-30.75, 3.18, -34.69], [-30.17, 2.92, -33.2], [-30.49, 2.66, -31.62], [-31.62, 2.4, -30.46], [-33.22, 2.14, -30.09], [-34.78, 1.89, -30.65], [-35.8, 1.63, -31.99],
  [-35.93, 1.37, -33.67], [-35.11, 1.11, -35.17], [-33.6, 0.85, -36], [-31.87, 0.59, -35.87], [-30.53, 0.32, -34.94], [-29.53, 0.15, -34], [-29.2, 0.14, -33.68],
]);

// The juggler's two walks. First (step 2) he hurries ahead of her down the midway and round the plaza's west side (the visitors' own loop) to the teacups and stands by the second pin, looking
// at it; then (step 3) on to the open field (rect x -22..-7, z -30..-14), looking up at the helter-skelter, where he waits for his pin. Clear of every stall, ride and the balloon cart.
export const WAIT = Object.freeze({ x: -15.4, z: -1.2 }); // beside the second pin, 3.7 m east of it
export const WALK1 = Object.freeze([{ x: 0, z: 30 }, { x: 0, z: 16 }, { x: -2.6, z: 9.6 }, { x: -7.45, z: 4.3 }, { x: -8.6, z: 0 }, { x: -12, z: -1.4 }]);
export const STAGE = Object.freeze({ x: -14, z: -20.5 });
export const STAGE_STAND = Object.freeze({ x: -12.6, z: -19.1, r: 1.7 }); // where the pin is put down: beside him, on his east side
export const WALK2 = Object.freeze([{ x: -14, z: -8 }, { x: -14, z: -14 }]);
