// The Park's job-set jobs (B2 batch A: park-feathers, park-butterfly): where things are. Plain numbers, no THREE. test/jobsbatcha.test.js holds every point to the real Park (src/world/park.js) and walks it.
// (park.js keeps the picnic's own numbers, copied from the world; these are new.)
const PT = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const list = (/** @type {{ x: number, z: number, stop?: number }[]} */ ...pts) => Object.freeze(pts.map((p) => Object.freeze(p)));

// ---- park-feathers: a girl at the fountain making a feather crown, two feathers on the lawn and the pond shore, the third in the fountain's spray ------------------------------------------------
export const GIRL = PT(2.6, 17.2); // (a step off the fountain's 3 m basin collider at (0, 20))
export const LISTEN_GIRL = Object.freeze({ x: 3.4, z: 15.4, r: 2.4 });
export const FEATHER_A = PT(-7, 18.5); // the western lawn, by the path's bench
export const FEATHER_B = PT(-8.5, 12.8); // the pond's north-east shore, 4 m clear of the water (the premise's shore spot (-14, 10) is 20 m from the fountain rim: the spots must lie within 15 m)
export const FEATHERS = Object.freeze([FEATHER_A, FEATHER_B]);
export const SEARCH_WHERE = Object.freeze({ x: -9.8, z: 14, r: 8 });
export const RIM = Object.freeze({ x: 2.8, z: 22.2, y: 0.75 }); // the fountain-edge lookout perch (park.js perches)
export const RIM_WHERE = Object.freeze({ x: RIM.x, z: RIM.z, y: RIM.y, r: 1.5 });
export const RIM_RETRY = PT(4.5, 19.2);
export const GIRL_FEET = Object.freeze({ x: 3.6, z: 16.4, r: 1.6 });
export const CROWN_SLOTS = 5; // two feathers in it already, three bare gaps
export const FEATHER_COLOURS = Object.freeze([0x5b86c9, 0xdcd6c8, 0xe8b84a]); // a jay's blue, a dove's grey, a golden one

// ---- park-butterfly: an old woman on the bench by the path, a blue butterfly that leads along the path past the pond to the meadow, the hat in the long grass ------------------------------------
export const WOMAN = PT(-3.2, 12.6); // by the bench at (-4, 14), on the walk fountain -> pond bend
export const LISTEN_WOMAN = Object.freeze({ x: -1.8, z: 11.4, r: 2.4 });
export const BUTTERFLY_START = PT(-2.6, 13.4);
// The butterfly's way: the park's own gravel walks (fountain -> bend (-4, 4) -> (-8, -18) -> meadow (12, -30)), each leg short enough to read; it waits ("stop") at each bend.
export const BUTTERFLY_PATH = list(
  { x: -2.6, z: 13.4 }, { x: -3.3, z: 8.5, stop: 1.2 }, { x: -4, z: 4, stop: 1.2 }, { x: -5.2, z: -2.6 }, { x: -6.4, z: -9.2, stop: 1.2 }, { x: -7.6, z: -15.8 },
  { x: -3, z: -21, stop: 1 }, { x: 2, z: -24 }, { x: 7, z: -27, stop: 1 }, { x: 10.8, z: -30.2 },
);
export const BUTTERFLY_END = BUTTERFLY_PATH[BUTTERFLY_PATH.length - 1];
export const HAT_AT = PT(10, -31); // in the long grass of the meadow, 1 m from where the butterfly stops
export const BENCH_WOMAN = PT(13.3, -26.9); // the woman waits by the meadow bench at (14, -28)
export const WOMAN_VIA = list(...BUTTERFLY_PATH.slice(2, 9).map((p) => ({ x: p.x, z: p.z })), { x: 12.2, z: -28.4 }); // she walks the same gravel, a few steps behind
export const RETRY_FOLLOW = PT(-1.2, 12);
export const HAT_WHERE = Object.freeze({ x: HAT_AT.x, z: HAT_AT.z, r: 1.2 });
export const WOMAN_WHERE = Object.freeze({ x: BENCH_WOMAN.x, z: BENCH_WOMAN.z, r: 1.6 });

// How the props sit on the people (in the person's own frame, metres): the crown held up in front of the girl, the hat on the old woman's head.
export const CROWN_HELD = Object.freeze({ at: Object.freeze([0.14, 0.92, -0.3]), tilt: -0.55 });
export const HAT_HEAD = Object.freeze([0, 1.55, 0]);
