// THE OLD HOUSE, THE CAT'S THINGS (beauty pass HSE-2). Pure rows, no THREE: the little things a cat's family leaves about,
// in houseplan.js's piece shape without the level (houseplan.js gives each its room's, as it does the wing's rows). All of
// them are still, low and walked over (r 0, so no collider, perch, path or spot changes), drawn into their room's one
// walked-over mesh (houseparts.js flatsMesh, houseparts toys in housetoys.js), except the scratching post, a solid piece that
// throws no shadow. The two wear marks (`armwear`, `doorwear`) share their host piece's footprint on purpose: they are
// drawn on it. Everything else lies clear of every piece, doorway and stair (test/house.contract.test.js, HSE-2 rows).
const N = Math.PI;
const row = (/** @type {string} */ id, /** @type {string} */ room, /** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rotY, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h, /** @type {number} */ r, look = /** @type {string | null} */ (null), extra = /** @type {{ nocast?: boolean }} */ ({})) => ({ id, room, kind, x, z, rotY, w, d, h, r, look, ...extra });

export const TOY_ROWS = Object.freeze([
  // the hall: a feather wand and a felt mouse on the runner, to one side of the way through
  row('hall-wand', 'hall', 'toy', 0.4, 4.1, 0.25, 0.5, 0.25, 0.05, 0, 'wand'),
  row('hall-mouse', 'hall', 'toy', -0.36, 8.3, 2.4, 0.44, 0.18, 0.08, 0, 'mouse'),
  // the living room: a scratching post by the sofa's west end
  row('living-post', 'livingroom', 'scratchpost', 16.4, 3.4, 0, 0.36, 0.36, 0.6, 0.2, null, { nocast: true }),
  // the parlour: pulled threads down the outer arm of the second wing chair
  row('parlour-armwear', 'parlour', 'armwear', 11.0, 8.5, 2.11, 0.85, 0.85, 0.65, 0),
  // the bedroom: a cat bed with a dent, by the bed's foot
  row('bedroom-catbed', 'bedroom', 'catbed', -1.0, -10.2, 0, 0.5, 0.5, 0.14, 0),
  // the kitchen: a bowl, a water dish and a few spilled pieces, by the counter's east end; scratches on the pantry door's foot
  row('kitchen-bowl', 'kitchen', 'bowl', 12.5, -7.05, 0, 0.2, 0.2, 0.07, 0, 'food'),
  row('kitchen-dish', 'kitchen', 'bowl', 12.9, -7.05, 0, 0.18, 0.18, 0.05, 0, 'water'),
  row('kitchen-kibble', 'kitchen', 'bowl', 12.7, -6.6, 0.3, 0.4, 0.12, 0.03, 0, 'kibble'),
  row('kitchen-doorwear', 'kitchen', 'doorwear', 13.65, -1.6, -N / 2, 1.2, 0.5, 0.5, 0),
]);
