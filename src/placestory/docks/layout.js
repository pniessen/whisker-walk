// Where "Where Does the Supper Go?" has its things: pure numbers on the Docks (x east, z south; the canal is |z| <= 3.5). Everything is
// clear of the area's colliders, the moored boats and the jobs' notice zones (test/dockstory.rules.test.js, test/jobsnoticezones.test.js).
const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// Chapter 1: the plate by the last market stall, and the grey cat's way: along the south quay, over the main bridge, east along the
// north quay to the upturned rowboat. `look`: a corner where it flicks an ear and looks back.
export const PLATE = pt(22.3, -10.9);
/** @type {readonly { x: number, z: number, look?: number }[]} */
export const PATH = Object.freeze([
  { x: 22.9, z: -10.6 }, { x: 21.4, z: -6.4 }, { x: 18, z: -5.5 }, { x: 8.6, z: -5.5 }, { x: 3.4, z: -7.4 }, { x: 0.9, z: -7.3, look: 0 },
  { x: 0.8, z: 7.1, look: 1 }, { x: 3.4, z: 7 }, { x: 6, z: 6 }, { x: 25.4, z: 6, look: 2 }, { x: 31.3, z: 5.9 },
].map((p) => Object.freeze(p)));

// A little stack of crates by each corner (the story's own), and the one she hides behind there. The Docks' own barrels near the way
// hide her too.
export const CRATES = Object.freeze([pt(6.4, -7.6), pt(1.8, 1.4), pt(21.2, 6.9)]);
// the main bridge's deck stands this high: what the story puts on it stands on it (the rails run along x = ±2.5)
export const deckY = (/** @type {number} */ x, /** @type {number} */ z) => (Math.abs(x) < 2.5 && Math.abs(z) < 6.5 ? 0.2 : 0);
export const COVERS = Object.freeze([...CRATES, pt(11.5, -6.2), pt(27.5, 7.6)]);

// Chapter 2: the old cat by its upturned rowboat, and where she may sit.
export const OLD = pt(32.4, 7.1);
export const ROWBOAT = pt(34.1, 7.9);
export const SIT = pt(30.6, 6.9);
export const SUPPER_PLATE = pt(31.8, 6.5);

// Chapter 3: the punt. The steps stand at x 28.3: the one stretch free of the moored boats on BOTH banks. `punt` x, z: where the boat
// lies; `land`: the dry spot she is set down on (none at the barge: she stays aboard).
export const STEPS_X = 28.3;
// The ids go by z (`north` is +z, as the Docks' own notes call that bank); the NAMES she reads go by the compass, where north is -z
// (ui/minimapmath.js).
export const MOORINGS = Object.freeze({
  north: Object.freeze({ name: 'the south steps', x: STEPS_X, z: 2.2, land: pt(STEPS_X, 4.7), along: 'z' }),
  south: Object.freeze({ name: 'the north steps', x: STEPS_X, z: -2.2, land: pt(STEPS_X, -4.7), along: 'z' }),
  barge: Object.freeze({ name: 'the old barge', x: 20.2, z: 0, land: null, along: 'x' }),
});
export const PUNT = Object.freeze({ speed: 1.4, seatY: 0.32, reach: 2.3 });
export const DECK = pt(18.9, 0); // the barge's new little deck, where something washes up

// The things in the canal: they bob out past the east barge's bow and drift east, slowly enough for a nine-year-old to watch one
// come (the east barge stops them starting any further up). `lane`: how far past mid-canal they ride, toward
// the far side from the punt.
export const DRIFT = Object.freeze({ from: 18.8, to: 36, every: 28, catchR: 1.05, wider: 0.07, slow: 0.7 });
export const THINGS = Object.freeze({
  blanket: Object.freeze({ speed: 0.65, lane: 0 }),
  supper: Object.freeze({ speed: 0.75, lane: 0.9 }),
});

// How near she must be.
export const R = Object.freeze({ start: 7, old: 1.8, step: 2.3 });
