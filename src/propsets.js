// =============================================================================
// The curated prop set — the SINGLE HOME of every v21 Stream 3b prop id.
//
// v21 spec, "The id cost": the props builder.js and the area files make are
// anonymous geometry, and persisting "this specific thing" needs an identity.
// Only a curated set gets one, and this is it: the things a cat can carry,
// knock off a ledge, scratch, push through, drink / eat / nap at, the cover
// prey bolts for, the dog's yard, and the den's keep slots. Nothing else in
// the game mints a 3b id.
//
// AN ID MUST NEVER BE RENAMED OR REUSED ONCE SHIPPED. Saved marks key on it
// (state.marks, marks.js): a renamed id leaves every mark made on the old one
// pointing at nothing. Move a prop by changing its numbers under the same id;
// retire one by deleting its entry and never handing its id to anything else;
// add one with the next number for its kind. Ids are `<area>-<kind>-<n>`.
//
// ZERO IMPORTS, on purpose. This is data plus a few small functions, so every
// consumer (the save sanitizer included) can read it without pulling in THREE
// or a world builder. Nothing here checks placement: test/propsets.test.js
// does, against the REAL built areas and src/rivalclans.js — walkable ground,
// collider and water clearance, a real perch under every knockable, a clear
// opening in every flap, nothing crowding a POI or sitting on a rival's land.
//
// What each list means, for the code that reads it:
//   carryables  on the ground, picked up in the mouth.
//   knockables  standing at (x, y, z) on an existing, ungated perch: y is the
//               ledge's real top face, (x, z) at least 0.35 m off the perch
//               point the cat snaps to. A knock lands it at fallTo on the
//               ground and it stays there; fallTo.y is the height of the deck
//               or kerb it lands on, when that is not 0.
//   markables   (x, z) is the face of the post, trunk or bollard the claws
//               reach. A colliderless post or bollard is walked right up to.
//               A tree's (x, z) sits on its trunk, inside its collider, and
//               the cat comes at it from the side it faces: outward from the
//               trunk's centre through (x, z). `mesh: false` means the thing
//               being scratched is already in the world; `mesh: true` means
//               nothing stands there yet and the walk must put up a post (the
//               contest-band posts — no area but the docks has anything
//               standing on its rival's border). `nearBorder` is the one per
//               area inside the rival border's contest band.
//   flaps       a gate with a cat flap (`flap`) or a hedge with a gap (`gap`),
//               built by pushthrough.js. rotY is the panel's yaw exactly as
//               THREE's rotation.y, so the frame runs along the panel's local
//               x, i.e. world (cos rotY, -sin rotY). `width` is the opening.
//   rests       drink / eat / nap spots; `mesh: false` reuses what the room
//               already has (the den's bowls and hearth).
//   hides       the cover a fleeing mouse, rat or squirrel dives under — all
//               of them under something already there.
//   dogYard     the dog's lawn and its kennel. `exit`, only on a yard with a
//               fence, is the unit direction from the centre out through the
//               fence's opening: a chased cat is put out that way, never
//               through the fence (ruling R38).
//   keepSlots   where the den lays out what you carried home, newest first
//               into slot 0.
// =============================================================================

export const PROP_ID = Object.freeze(/^[a-z]{2,12}-[a-z]{2,12}-\d{1,2}$/);

export function isPropId(v) {
  return typeof v === 'string' && PROP_ID.test(v);
}

export const CARRY_KINDS = Object.freeze(['sock', 'toymouse', 'leaf', 'stick', 'pinecone', 'acorn', 'shell', 'driftwood', 'cap', 'rope', 'glove', 'ribbon']);
export const KNOCK_KINDS = Object.freeze(['cup', 'flowerpot', 'can', 'book', 'bucket']);
// The word a child would use for each knockable: the knock's award label is
// `the <noun> go over the edge 😼`, which the HUD shows after "You spotted ".
const KNOCK_NOUNS = Object.freeze({ cup: 'cup', flowerpot: 'flowerpot', can: 'can', book: 'book', bucket: 'bucket' });

// knockNoun(kind) → that word; anything else (an unknown kind, '__proto__',
// a number) is 'thing'. Own keys only.
export function knockNoun(kind) {
  return typeof kind === 'string' && Object.hasOwn(KNOCK_NOUNS, kind) ? KNOCK_NOUNS[kind] : 'thing';
}
export const REST_KINDS = Object.freeze(['drink', 'eat', 'nap']);

const QUARTER = Math.PI / 2;

const SETS = {
  neighborhood: {
    carryables: [
      { id: 'neighborhood-sock-1', kind: 'sock', x: -7.9, z: 29.3 },          // on the mint house's front step
      { id: 'neighborhood-sock-2', kind: 'sock', x: 16.2, z: 12.5 },          // dropped in the lilac house's side yard
      { id: 'neighborhood-toymouse-1', kind: 'toymouse', x: -21, z: 12 },     // left out on a back lawn
      { id: 'neighborhood-toymouse-2', kind: 'toymouse', x: 30.5, z: 21.8 },  // by the playground benches
    ],
    knockables: [
      // A coffee cup somebody left on the blue car's roof (the cabin's top,
      // y 1.425); it lands on the pavement, 1 cm up.
      { id: 'neighborhood-cup-1', kind: 'cup', x: -3.42, z: 20, y: 1.425, fallTo: { x: -1.84, z: 20.2, y: 0.01 } },
      // A potted geranium on the lean-to porch roof.
      { id: 'neighborhood-flowerpot-1', kind: 'flowerpot', x: -8.6, z: 17.7, y: 1.3, fallTo: { x: -7.4, z: 18.3 } },
      // A library book forgotten at one end of the playground bench (seat top
      // y 0.54), clear of the middle where a perched cat sits; it falls off
      // the front of the seat.
      { id: 'neighborhood-book-1', kind: 'book', x: 32.37, z: 23.67, y: 0.54, fallTo: { x: 33.2, z: 24.14 } },
    ],
    markables: [
      { id: 'neighborhood-post-1', kind: 'post', x: 26, z: -28, nearBorder: false, mesh: false },   // the dog yard's corner post
      { id: 'neighborhood-tree-1', kind: 'tree', x: -19.65, z: 22, nearBorder: false, mesh: false }, // the squirrels' oak, street side
      { id: 'neighborhood-post-2', kind: 'post', x: 29.6, z: -34.1, nearBorder: true, mesh: true },  // on the rival border
    ],
    flaps: [
      // A garden gate carrying the west front fence (x -9, z 13..17) on south.
      { id: 'neighborhood-flap-1', kind: 'flap', x: -9, z: 11, rotY: QUARTER, width: 1.0 },
      // The hedge between the two east back gardens.
      { id: 'neighborhood-gap-1', kind: 'gap', x: 17, z: 22.5, rotY: 0, width: 1.2 },
    ],
    rests: [
      { id: 'neighborhood-drink-1', kind: 'drink', x: -18.5, z: -26, mesh: true }, // a birdbath in a back garden
      { id: 'neighborhood-eat-1', kind: 'eat', x: 7.9, z: -30.5, mesh: true },     // a dish on the peach house's step
      { id: 'neighborhood-nap-1', kind: 'nap', x: 7.9, z: 30, mesh: true },        // the brick house's warm doormat
    ],
    // Under the bushes beside both mouse runs, and the one a squirrel passes.
    hides: [{ x: -4, z: -12 }, { x: 9, z: 22 }, { x: 18, z: 4 }],
    // The shipped dog-yard fence, x 18..26, z -28..-20: a U open to the
    // north (+z), which is the way a chased cat goes out.
    dogYard: { x: 22, z: -24, r: 4, kennel: { x: 20.3, z: -26.3 }, exit: { x: 0, z: 1 } },
    keepSlots: [],
  },

  park: {
    carryables: [
      { id: 'park-stick-1', kind: 'stick', x: -6, z: 32.4 },         // under the north lawn tree
      { id: 'park-stick-2', kind: 'stick', x: 7.2, z: -6.8 },        // under the tree by the pond path
      { id: 'park-pinecone-1', kind: 'pinecone', x: 22.6, z: 22.8 }, // under the east tree
      { id: 'park-acorn-1', kind: 'acorn', x: 16.2, z: -4.4 },       // under the oak past the bend
    ],
    // A picnic left on the bench by the fountain path. It is the only perch in
    // the park every cat can climb that is not already a POI, a gold mouse's
    // or the fountain scenic's — so all three share it, along the seat (top
    // y 0.54). The middle stays clear for the perched cat: the cup at one end,
    // the book and the can at the other. The cup and the book fall off the
    // front of the seat, never back through the backrest; the can off the end.
    knockables: [
      { id: 'park-cup-1', kind: 'cup', x: -4.38, z: 14.32, y: 0.54, fallTo: { x: -3.96, z: 15.21 } },
      { id: 'park-book-1', kind: 'book', x: -3.75, z: 13.68, y: 0.54, fallTo: { x: -3.3, z: 14.6 } },
      { id: 'park-can-1', kind: 'can', x: -3.5, z: 13.68, y: 0.54, fallTo: { x: -2.9, z: 12.8, y: 0.01 } },
    ],
    markables: [
      { id: 'park-tree-1', kind: 'tree', x: -25.65, z: -14, nearBorder: false, mesh: false }, // west oak, east face
      { id: 'park-tree-2', kind: 'tree', x: 8, z: -37.65, nearBorder: false, mesh: false },   // south oak, north face
      { id: 'park-post-1', kind: 'post', x: -33.7, z: 31.4, nearBorder: true, mesh: true },   // on the rival border
    ],
    flaps: [
      // The park's south gate, across the path in from the street.
      { id: 'park-flap-1', kind: 'flap', x: 0, z: 41, rotY: 0, width: 1.0 },
      // The hedge along the quiet meadow's east side.
      { id: 'park-gap-1', kind: 'gap', x: 19, z: -30, rotY: QUARTER, width: 1.2 },
    ],
    rests: [
      { id: 'park-drink-1', kind: 'drink', x: 21, z: 14, mesh: true }, // a birdbath by the east flowerbed
      { id: 'park-eat-1', kind: 'eat', x: 9.5, z: 14, mesh: true },    // picnic leftovers on the lawn
      { id: 'park-nap-1', kind: 'nap', x: 16, z: -36, mesh: true },    // a sunny cushion in the meadow
    ],
    // The bushes on both mouse runs, and the one the west squirrel passes.
    hides: [{ x: -10, z: 26 }, { x: 4, z: -24 }, { x: -20, z: -6 }],
    // The park keeper's dog, on the open east lawn.
    dogYard: { x: 33, z: -18, r: 4, kennel: { x: 35, z: -20 } },
    keepSlots: [],
  },

  seaside: {
    carryables: [
      { id: 'seaside-shell-1', kind: 'shell', x: 23.2, z: 6 },             // at the sand line
      { id: 'seaside-shell-2', kind: 'shell', x: 22.8, z: -3 },            // at the sand line, south
      { id: 'seaside-driftwood-1', kind: 'driftwood', x: 23, z: 26 },      // washed up past the shoreline
      { id: 'seaside-driftwood-2', kind: 'driftwood', x: 23.5, z: -22 },   // washed up on the south beach
    ],
    // A beach picnic left on the north boardwalk bench, along its seat. The
    // bench is the one climbable seaside perch that is not a POI's, a gold
    // mouse's, or behind Sure Claws; staying near x 18 keeps all three 2 m off
    // the POI at (20, 14). The seat's top is y 0.54 and its backrest runs along
    // x 17.75, so they all fall forward, off the seat's front (+x), onto the
    // boardwalk (y 0.03). The middle stays clear for the perched cat: the
    // bucket at one end, the cup and the book at the other.
    knockables: [
      { id: 'seaside-bucket-1', kind: 'bucket', x: 17.95, z: 13.5, y: 0.54, fallTo: { x: 18.95, z: 13.4, y: 0.03 } },
      { id: 'seaside-cup-1', kind: 'cup', x: 17.92, z: 14.4, y: 0.54, fallTo: { x: 18.9, z: 14.3, y: 0.03 } },
      { id: 'seaside-book-1', kind: 'book', x: 18.05, z: 14.59, y: 0.54, fallTo: { x: 18.95, z: 14.85, y: 0.03 } },
    ],
    markables: [
      { id: 'seaside-post-1', kind: 'post', x: 20, z: 30, nearBorder: false, mesh: false },    // the north boardwalk lamp post
      { id: 'seaside-post-2', kind: 'post', x: 23.6, z: -14.5, nearBorder: false, mesh: true }, // an old mooring post at the sand line
      { id: 'seaside-post-3', kind: 'post', x: -28.6, z: 30.3, nearBorder: true, mesh: true },  // on the rival border
    ],
    flaps: [
      // The pier gate, across the deck over the water: the cat flap is the way
      // onto the pier (the sea either side seals it; Sea Legs swims round).
      { id: 'seaside-flap-1', kind: 'flap', x: 26.5, z: -10, rotY: QUARTER, width: 1.0 },
      // A hedge of beach grass on the north dunes.
      { id: 'seaside-gap-1', kind: 'gap', x: -18, z: 26, rotY: Math.PI / 4, width: 1.2 },
    ],
    rests: [
      { id: 'seaside-drink-1', kind: 'drink', x: 17.5, z: 8, mesh: true }, // a water bowl by the boardwalk
      { id: 'seaside-eat-1', kind: 'eat', x: 29, z: -10, mesh: true },     // a fish crate on the pier, past the gate
      { id: 'seaside-nap-1', kind: 'nap', x: 8, z: 34, mesh: true },       // a deckchair cushion on the sand
    ],
    // The grass tufts beside both mouse runs, and the one in the middle.
    hides: [{ x: 12, z: 20 }, { x: -14, z: 30 }, { x: 8, z: 2 }],
    // A beach-hut dog, on the south sand short of the cliff.
    dogYard: { x: -8, z: -25, r: 4, kennel: { x: -10, z: -27 } },
    keepSlots: [],
  },

  docks: {
    carryables: [
      { id: 'docks-rope-1', kind: 'rope', x: -21, z: 6 },     // a coil on the north quay
      { id: 'docks-rope-2', kind: 'rope', x: 25, z: -6.2 },   // a coil on the south quay
      { id: 'docks-cap-1', kind: 'cap', x: -12.5, z: -17.5 }, // a sailor's cap by the crane
      { id: 'docks-glove-1', kind: 'glove', x: 14.5, z: 9.8 }, // a work glove by the warehouse crates
    ],
    knockables: [
      // Somebody's tea, on the crate by the fish market, beside the fish
      // bucket. (It used to sit on a quayside bollard, but a bollard's top is
      // only 0.38 m across, so a perched cat stood right on it.)
      { id: 'docks-cup-1', kind: 'cup', x: 4.3, z: -19.9, y: 1.1, fallTo: { x: 4.9, z: -19.2 } },
      // A fish bucket on the same crate.
      { id: 'docks-bucket-1', kind: 'bucket', x: 3.7, z: -19.9, y: 1.1, fallTo: { x: 3, z: -19 } },
      // A paint can on the crate at the foot of the crane.
      { id: 'docks-can-1', kind: 'can', x: -19.6, z: -17, y: 1.3, fallTo: { x: -19.8, z: -18.3 } },
    ],
    markables: [
      { id: 'docks-bollard-1', kind: 'bollard', x: -30, z: -4.2, nearBorder: true, mesh: false }, // the south quay's west bollard, on the rival border
      { id: 'docks-bollard-2', kind: 'bollard', x: 30, z: 4.2, nearBorder: false, mesh: false },
      { id: 'docks-bollard-3', kind: 'bollard', x: -6, z: 4.2, nearBorder: false, mesh: false },
    ],
    flaps: [
      // A gate halfway over the plank bridge. The main bridge stays open, so
      // the flap is a shortcut and never the only way across.
      { id: 'docks-flap-1', kind: 'flap', x: -24, z: 1.5, rotY: 0, width: 1.0 },
      // Scrub grown up in the yard's north-east corner.
      { id: 'docks-gap-1', kind: 'gap', x: 31, z: 31, rotY: Math.PI / 4, width: 1.2 },
    ],
    rests: [
      { id: 'docks-drink-1', kind: 'drink', x: -6, z: 14.8, mesh: true }, // a water bowl by the grey warehouse
      { id: 'docks-eat-1', kind: 'eat', x: 8.5, z: -27.5, mesh: true },   // a fish crate behind the fish market
      { id: 'docks-nap-1', kind: 'nap', x: 12, z: 26.8, mesh: true },     // the north warehouse's doormat
    ],
    // In the cardboard box on the north quay (in reach of the alley rat and
    // the west mouse alike), among the market barrels, and among the barrels
    // past the west stall.
    hides: [{ x: -19, z: 6.8 }, { x: 11.5, z: -6.2 }, { x: -27.2, z: -20.5 }],
    // The critter dog's old spot, past the big warehouse.
    dogYard: { x: 30, z: 20, r: 4, kennel: { x: 32.5, z: 22 } },
    keepSlots: [],
  },

  // Appletree Farm (src/world/farm.js). The same counts as the other street
  // areas, with two differences, both the design's: there is NO DOG YARD (the
  // Farm's dog is a friend and never chases; it is built in a later step) and
  // NO markable is `nearBorder`, because the Farm has no rival border.
  farm: {
    carryables: [
      { id: 'farm-glove-1', kind: 'glove', x: 12.4, z: -8.4 },   // a work glove dropped by the tractor shed
      { id: 'farm-rope-1', kind: 'rope', x: -8.4, z: -12.5 },    // a coil of rope by the barn's west wall
      { id: 'farm-stick-1', kind: 'stick', x: 28.5, z: 26.4 },   // under an apple tree
      { id: 'farm-ribbon-1', kind: 'ribbon', x: -20, z: -16.5 }, // caught in the grass by the goat paddock
    ],
    // Left on the bench by the farmhouse door, along its seat (top y 0.54): a
    // milk pail at one end, a cup and a book at the other, the middle clear
    // for the perched cat. The backrest is on the house side, so all three
    // fall forward (+x) onto the grass.
    knockables: [
      { id: 'farm-bucket-1', kind: 'bucket', x: -16.05, z: 3.1, y: 0.54, fallTo: { x: -15.05, z: 3.0 } },
      { id: 'farm-cup-1', kind: 'cup', x: -16.08, z: 4.0, y: 0.54, fallTo: { x: -15.1, z: 3.9 } },
      { id: 'farm-book-1', kind: 'book', x: -15.95, z: 4.19, y: 0.54, fallTo: { x: -15.05, z: 4.45 } },
    ],
    markables: [
      { id: 'farm-post-1', kind: 'post', x: 2.6, z: 45, nearBorder: false, mesh: false },   // the farm gate's east post
      { id: 'farm-tree-1', kind: 'tree', x: 34.65, z: -14, nearBorder: false, mesh: false }, // the pasture's shade tree, west face
      { id: 'farm-post-2', kind: 'post', x: 26, z: 9.4, nearBorder: false, mesh: false },   // the pasture gate's hinge post
    ],
    flaps: [
      // The goat paddock's gate, across its gateway. The fences have no
      // colliders, so the flap is the proper way in and never the only one.
      { id: 'farm-flap-1', kind: 'flap', x: -23, z: -22.5, rotY: QUARTER, width: 1.0 },
      // A hedge across the track down to the pond.
      { id: 'farm-gap-1', kind: 'gap', x: -10, z: 31.5, rotY: QUARTER, width: 1.2 },
    ],
    rests: [
      { id: 'farm-drink-1', kind: 'drink', x: -12.2, z: 15.4, mesh: true }, // a water bowl out past the kennel
      { id: 'farm-eat-1', kind: 'eat', x: 11.6, z: 11.2, mesh: true },      // a dish by the milking shed door
      { id: 'farm-nap-1', kind: 'nap', x: -7.5, z: -8.6, mesh: true },      // a cushion in the sun by the barn
    ],
    // The mouth of the goats' shelter, behind the hay bales by the barn, and
    // under the bush at the orchard's corner (farm.js FARM_HIDES).
    hides: [{ x: -36, z: -30.6 }, { x: 7.5, z: -9.0 }, { x: 6.5, z: 21.5 }],
    dogYard: null,
    keepSlots: [],
  },

  // The Fairground (src/world/fair.js FAIR_REGISTRATION.propSet; test/fair.test.js
  // holds the two equal). The street areas' counts; like the Farm, NO DOG YARD
  // and NO markable is `nearBorder`: nothing at the Fairground chases the cat.
  fair: {
    carryables: [
      { id: 'fair-ribbon-1', kind: 'ribbon', x: 3.6, z: -13.5 },    // blown off a prize, by the path to the big wheel
      { id: 'fair-cap-1', kind: 'cap', x: 18.4, z: 7.4 },            // dropped by the coaster's steps
      { id: 'fair-toymouse-1', kind: 'toymouse', x: -9.6, z: 23.6 }, // a prize, behind the prize stall
      { id: 'fair-stick-1', kind: 'stick', x: -9.4, z: 42.2 },       // a candyfloss stick behind the candyfloss stall
    ],
    // On the first picnic table (top y 0.75): a drinks can at one end, a cup
    // and a book at the other, the middle clear for the perched cat. The can
    // and the cup fall off the north side past the bench, the book off the south.
    knockables: [
      { id: 'fair-can-1', kind: 'can', x: -21.5, z: 14.5, y: 0.75, fallTo: { x: -21.5, z: 13.25 } },
      { id: 'fair-cup-1', kind: 'cup', x: -20.62, z: 14.38, y: 0.75, fallTo: { x: -20.6, z: 13.2 } },
      { id: 'fair-book-1', kind: 'book', x: -20.48, z: 14.7, y: 0.75, fallTo: { x: -20.45, z: 15.85 } },
    ],
    markables: [
      { id: 'fair-post-1', kind: 'post', x: 3.3, z: 45, nearBorder: false, mesh: false },       // the gate's east post
      { id: 'fair-tree-1', kind: 'tree', x: -37.65, z: 9, nearBorder: false, mesh: false },     // the tree by the picnic lawn, east face
      { id: 'fair-post-2', kind: 'post', x: -10.62, z: -4.4, nearBorder: false, mesh: false },  // a bunting pole on the plaza's west side
    ],
    flaps: [
      // A little gate across the path to the bandstand.
      { id: 'fair-flap-1', kind: 'flap', x: -11.5, z: 30.5, rotY: QUARTER, width: 1.0 },
      // A hedge across the path up to the helter-skelter.
      { id: 'fair-gap-1', kind: 'gap', x: -27.2, z: -16.7, rotY: 0.2834, width: 1.2 },
    ],
    rests: [
      { id: 'fair-drink-1', kind: 'drink', x: -16.4, z: 9.6, mesh: true },  // a water bowl by the picnic lawn
      { id: 'fair-eat-1', kind: 'eat', x: 9.6, z: 36.6, mesh: true },       // a dish behind the popcorn stall
      { id: 'fair-nap-1', kind: 'nap', x: -30.4, z: 31.6, mesh: true },     // a cushion in the sun by the bandstand
    ],
    // Under the bush behind the bandstand, the bush behind the tents, and the
    // bush at the field's far corner (fair.js FAIR_HIDES).
    hides: [{ x: -29.5, z: 39.5 }, { x: 15, z: 13.6 }, { x: -36, z: -10.5 }],
    dogYard: null,
    keepSlots: [],
  },

  // The Market Square (src/world/marketplan.js MARKET_REGISTRATION.propSet; test/market.test.js
  // holds the two equal). Step 3: a drink at the fountain's south rim, a nap on the
  // baker's flour sacks (neither drawn), a bucket of flowers on the flower trestle
  // and a cafe cup on its third table to knock off, a lamp post's foot and the
  // noticeboard's post to mark, a paper bag's ribbon and a dropped glove to carry.
  // The hides are one at each stall's back (MARKET_HIDES: critters flee to them too).
  // No dog yard, no colony.
  market: {
    carryables: [
      { id: 'market-bag-1', kind: 'ribbon', x: -14.7, z: -10 },  // a paper bag's ribbon by the west barrow
      { id: 'market-glove-1', kind: 'glove', x: 6.5, z: -2.8 },   // a dropped glove by the east bench
    ],
    knockables: [
      { id: 'market-bucket-1', kind: 'bucket', x: 11.5, z: -2.5, y: 0.775, fallTo: { x: 10.1, z: -2.5, y: 0.01 } },
      { id: 'market-cup-1', kind: 'cup', x: -6.5, z: 17.3, y: 0.74, fallTo: { x: -5.6, z: 16.8 } },
      { id: 'market-pot-1', kind: 'flowerpot', x: 13.61, z: 9.27, y: 0.56, fallTo: { x: 12.74, z: 10.19, y: 0.01 } },
      { id: 'market-pot-2', kind: 'flowerpot', x: 13.48, z: 9.66, y: 0.91, fallTo: { x: 13.42, z: 10.51, y: 0.01 } },
      { id: 'market-pot-3', kind: 'flowerpot', x: 14.3, z: 10.04, y: 0.91, fallTo: { x: 14.1, z: 10.83, y: 0.01 } },
      { id: 'market-crock-1', kind: 'cup', x: -10.57, z: 14.11, y: 0.91, fallTo: { x: -9.56, z: 14.54, y: 0.01 } },
      { id: 'market-crock-2', kind: 'cup', x: -11.09, z: 14.59, y: 0.91, fallTo: { x: -10.74, z: 15.63, y: 0.01 } },
      { id: 'market-crock-3', kind: 'cup', x: -10.88, z: 13.85, y: 0.61, fallTo: { x: -10.15, z: 15.09, y: 0.01 } },
      { id: 'market-bones-1', kind: 'bucket', x: 15.38, z: -6.67, y: 0.75, fallTo: { x: 15.81, z: -6, y: 0.01 } },
    ],
    markables: [
      { id: 'market-post-1', kind: 'post', x: -8, z: -4.4, nearBorder: false, mesh: false },   // a lamp post's foot
      { id: 'market-post-2', kind: 'post', x: 5.35, z: 22.5, nearBorder: false, mesh: false }, // the noticeboard's post (its back, clear of the yarn ball by the board)
    ],
    flaps: [],
    rests: [
      { id: 'market-drink-1', kind: 'drink', x: 0, z: 3.8, mesh: false },        // the fountain's south rim
      { id: 'market-nap-1', kind: 'nap', x: -5.53, z: -12.08, mesh: false },     // the baker's flour sacks
    ],
    hides: [
      { x: -9.828300379790111, z: 4.531228950529762 },
      { x: -8.858245657354518, z: -8.41987426415539 },
      { x: 4.587054146420254, z: -11.387520313960367 },
      { x: 9.65965616882718, z: 9.858189596429026 },
      { x: 11.5, z: -2.5 },
      { x: 2.7, z: -16.4 },
      { x: -19.210791957555966, z: -3.3400062498889738 },
      { x: 15.60412209333018, z: 4.523099417346275 },
      { x: -14.260470524245614, z: 9.897331681527497 },
      { x: 12.08932317735897, z: -10.862609481190939 },
      { x: -6.3, z: 13.5 },
    ],
    dogYard: null,
    keepSlots: [],
  },

  // The Rooftops (src/world/roofsplan.js ROOFS_REGISTRATION.propSet; test/roofs.test.js
  // holds the two equal). The street areas' counts; NO DOG YARD, no markable is
  // `nearBorder`, and no strays: nothing up here chases the cat. Every prop stands
  // on one level, reached without Long Leap.
  roofs: {
    carryables: [
      { id: 'roofs-sock-1', kind: 'sock', x: -15.9, z: 24.5 },      // a sock off the washing line, in a back yard
      { id: 'roofs-cap-1', kind: 'cap', x: -6, z: 30.5 },           // a cap left on the garage roof
      { id: 'roofs-glove-1', kind: 'glove', x: -13.25, z: 18 },     // a roofer's glove on a back extension
      { id: 'roofs-rope-1', kind: 'rope', x: -10, z: -22 },         // a coil of rope on the warehouse roof
    ],
    // On the alley crates: a can on top of the stack, a cup on the second crate,
    // a book on the lone crate. Each falls south onto the alley (`y` is metres
    // above the ground there).
    knockables: [
      { id: 'roofs-can-1', kind: 'can', x: -18.3, z: 35.05, y: 1.1, fallTo: { x: -18.3, z: 36.4 } },
      { id: 'roofs-cup-1', kind: 'cup', x: -17.75, z: 35.15, y: 0.55, fallTo: { x: -17.4, z: 36.3 } },
      { id: 'roofs-book-1', kind: 'book', x: 9.4, z: 35, y: 0.6, fallTo: { x: 9.4, z: 36.4 } },
    ],
    markables: [
      { id: 'roofs-post-1', kind: 'post', x: -3, z: 44.5, nearBorder: false, mesh: false },    // the alley lamp post
      { id: 'roofs-post-2', kind: 'post', x: -2.3, z: 27, nearBorder: false, mesh: false },    // a washing post in a back yard
      { id: 'roofs-post-3', kind: 'post', x: 22.7, z: 22, nearBorder: false, mesh: false },    // another, further east
    ],
    flaps: [
      // A loose fence board at the alley's west end.
      { id: 'roofs-flap-1', kind: 'flap', x: -28, z: 42, rotY: QUARTER, width: 1.0 },
    ],
    rests: [
      { id: 'roofs-drink-1', kind: 'drink', x: -8, z: 42, mesh: true },   // a water bowl in the alley
      { id: 'roofs-eat-1', kind: 'eat', x: 22, z: 38, mesh: true },       // a dish at the alley's east end
      { id: 'roofs-nap-1', kind: 'nap', x: 14.5, z: 31.5, mesh: true },   // a cushion on the shed roof
      { id: 'roofs-nap-2', kind: 'nap', x: -10, z: 7.5, mesh: false },   // the warm chimney stack: the bricks are the bed
    ],
    // Behind the bins, on the garage roof by the fire escape, at the tank's foot.
    hides: [{ x: 14.5, z: 37 }, { x: -24, z: 30.5 }, { x: -26, z: -31.3 }],
    dogYard: null,
    keepSlots: [],
  },

  // The Moor: only its hides for now, three of the rabbit warren's burrows
  // (src/world/moor.js's WARREN_BURROWS 0, 2 and 4), the holes a fleeing
  // rabbit dives into. The rest of a Moor prop set is deferred: nothing to
  // carry, knock, mark or rest on yet.
  moor: {
    carryables: [],
    knockables: [],
    markables: [],
    flaps: [],
    rests: [],
    hides: [{ x: 37.34, z: -30.97 }, { x: 32.25, z: -28.97 }, { x: 31.44, z: -34.38 }],
    dogYard: null,
    keepSlots: [],
  },

  // The Pines and Swamp: only its hides for now, the three frog hides
  // (src/world/pines.js's FROG_HIDES), each 0.4 m off the east rim of a bog,
  // where a fleeing frog dives into the bog. The rest of a Pines prop set is
  // deferred: nothing to carry, knock, mark or rest on yet.
  pines: {
    carryables: [],
    knockables: [],
    markables: [],
    flaps: [],
    rests: [],
    hides: [{ x: -36.1, z: 16 }, { x: -40.6, z: 30 }, { x: -34.1, z: -22 }],
    dogYard: null,
    keepSlots: [],
  },

  // The Gorge: a nap in each of its five dens, at the den's back centre, on
  // the den's own floor (`mesh: false`: the den is the bed), and three hides:
  // the two mice's at the foot of the floor's walls, and the goat's on the
  // shoulder (src/world/gorge.js's GORGE_HIDES, in that order). The rest of a
  // Gorge prop set is deferred: nothing to carry, knock or mark yet.
  // Numbered by kind like every other id; in den order: denW1, denW2, denE,
  // the Lookout den and the clifftop den.
  gorge: {
    carryables: [],
    knockables: [],
    markables: [],
    flaps: [],
    rests: [
      { id: 'gorge-nap-1', kind: 'nap', x: -20, z: 7.3, mesh: false },
      { id: 'gorge-nap-2', kind: 'nap', x: -20, z: -32.7, mesh: false },
      { id: 'gorge-nap-3', kind: 'nap', x: 4, z: -44.7, mesh: false },
      { id: 'gorge-nap-4', kind: 'nap', x: 6.0, z: -10.2, mesh: false },
      { id: 'gorge-nap-5', kind: 'nap', x: 11.3, z: -42, mesh: false },
    ],
    hides: [{ x: -17.4, z: 38 }, { x: 1.4, z: -38 }, { x: 8, z: -12.5 }],
    dogYard: null,
    keepSlots: [],
  },

  den: {
    carryables: [],
    knockables: [],
    markables: [],
    flaps: [],
    // The bowls already on the floor (builder.petBowls at (4.6, 6.6): food on
    // the left, water on the right) and the hearth rug in front of the fire.
    rests: [
      { id: 'den-drink-1', kind: 'drink', x: 4.82, z: 6.6, mesh: false },
      { id: 'den-eat-1', kind: 'eat', x: 4.38, z: 6.6, mesh: false },
      { id: 'den-nap-1', kind: 'nap', x: -5.6, z: 6.4, mesh: false },
    ],
    hides: [],
    dogYard: null,
    // Laid out in front of the fire: four on the hearthstone (its top is
    // y 0.035), centre outwards, then four on the boards just east of it.
    keepSlots: [
      { x: -6.3, z: 7.45, y: 0.035 }, { x: -5.7, z: 7.45, y: 0.035 },
      { x: -6.9, z: 7.45, y: 0.035 }, { x: -5.1, z: 7.45, y: 0.035 },
      { x: -4.3, z: 7.6, y: 0 }, { x: -4.3, z: 6.95, y: 0 },
      { x: -3.7, z: 7.6, y: 0 }, { x: -3.7, z: 6.95, y: 0 },
    ],
  },

  // Lighthouse Point (src/world/lighthouseplan.js LIGHTHOUSE_REGISTRATION.propSet; test/lighthouse*.test.js): a bowl,
  // a dish and a cushion by the keeper's porch, drawn. Nothing to carry, knock or mark (its tippables are its own;
  // it has a mark area since its milestone 4, with nothing placed in it); no cover (its critters are gulls and crabs); no dog, no colony.
  lighthouse: {
    carryables: [],
    knockables: [],
    markables: [],
    flaps: [],
    rests: [
      { id: 'lighthouse-drink-1', kind: 'drink', x: -25.3, z: -8.8, mesh: true },  // a water bowl by the porch
      { id: 'lighthouse-eat-1', kind: 'eat', x: -26.6, z: -11.2, mesh: true },      // a dish below the porch
      { id: 'lighthouse-nap-1', kind: 'nap', x: -29.2, z: -10.2, mesh: true },      // a cushion at the cottage's north-east corner
    ],
    hides: [],
    dogYard: null,
    keepSlots: [],
  },
  // The Greenhouse (src/world/greenhouseplan.js GREENHOUSE_RESTS and GREENHOUSE_HIDES; test/greenhousegame.test.js holds the two
  // equal). Two catnip beds to nibble at (drawn by the area), a sunbeam on the hall's warm tiles and a cushion by the sunny bench to
  // nap on, a drink at the fountain's south rim. Cover for the frogs: the pond's far reeds, a hedge corner, the kitchen garden's bean
  // rows. Nothing to carry, knock or mark; no dog, no colony.
  greenhouse: {
    carryables: [],
    knockables: [],
    markables: [],
    flaps: [],
    rests: [
      { id: 'greenhouse-eat-1', kind: 'eat', x: -12, z: 11.5, mesh: false },
      { id: 'greenhouse-eat-2', kind: 'eat', x: 12, z: 11.5, mesh: false },
      { id: 'greenhouse-nap-1', kind: 'nap', x: -7.3, z: -8.8, mesh: false },
      { id: 'greenhouse-nap-2', kind: 'nap', x: -12, z: 25.4, mesh: true },
      { id: 'greenhouse-drink-1', kind: 'drink', x: 0, z: 17.7, mesh: false },
    ],
    hides: [{ x: -31.8, z: 13.2 }, { x: 3.5, z: 8.5 }, { x: 30, z: 11 }],
    dogYard: null,
    keepSlots: [],
  },
};

// The yarn ball's two spots in every area, the den too (controls review,
// 2026-11-19: yarn lies around to find, no button). One ball a walk, at one of
// the two (yarnSpotFor below). `where` finishes the goal's how-line, "The yarn
// ball is {where}." Not a 3b prop: no id, nothing saved, never a mark. Placement
// is checked against the real built areas in test/yarnspots.test.js (walkable,
// clear of colliders and water, off decks and slopes, a prompt's width from
// every walk-up prop, clear of the spawn, the finds, the POIs, the rival's
// land and the dog's yard).
const YARN_SPOTS = {
  neighborhood: [
    { x: 32.1, z: 25.6, where: 'by the playground bench' },
    { x: 15.2, z: 19.8, where: 'in the lilac garden' },
  ],
  park: [
    { x: -6, z: 15.5, where: 'by the fountain bench' },
    { x: 6.4, z: 33, where: 'by the cardboard box' },
  ],
  seaside: [
    { x: -26, z: 18.6, where: 'by the big boulder' },
    { x: 20.4, z: 24.4, where: 'by the cardboard box' },
  ],
  docks: [
    { x: -1, z: 9.6, where: 'by a quay bench' },
    { x: 10.1, z: -19, where: 'by the cardboard box' },
  ],
  farm: [
    { x: 6.4, z: -5.8, where: 'by the hay bales' },
    { x: -9.5, z: 13, where: 'by the cardboard box' },
  ],
  fair: [
    { x: -3.6, z: 27.5, where: 'by the prize stall' },
    { x: -31, z: 13, where: 'on the picnic lawn' },
  ],
  roofs: [
    { x: -12, z: 37, where: 'in the back alley' },
    { x: -12, z: 31, where: 'on the garage roof' },
  ],
  // The Market Square (?market=1): its goal line named nowhere without these
  // ("The yarn ball is ."), found playing the real game in the fix wave.
  market: [
    { x: -5.2, z: 8, where: 'by the fountain bench' },
    { x: 5.5, z: 19.6, where: 'by the noticeboard' },
  ],
  woods: [
    { x: -2.5, z: 18, where: 'by the fallen log' },
    { x: 8.4, z: 23.4, where: 'by the big rock' },
  ],
  river: [
    { x: 6, z: 22, where: 'by the fallen log' },
    { x: -15.4, z: -23.3, where: 'by the big rock' },
  ],
  moor: [
    { x: -0.5, z: 36.2, where: 'by the old hawthorn' },
    { x: -16.4, z: -32.8, where: 'by the High Tor' },
  ],
  pines: [
    { x: 4.5, z: -30.5, where: 'beside the Lightning Stump' },
    { x: -13.4, z: 40.5, where: 'by the fallen pine' },
  ],
  gorge: [
    { x: -6.4, z: 6, where: 'by the stream' },
    { x: -11, z: -23.7, where: 'down by the stream' },
  ],
  lighthouse: [
    { x: 8.5, z: 33, where: 'by the upturned boat' },
    { x: -27.5, z: 1.5, where: 'by the garden wall' },
  ],
  greenhouse: [
    { x: 14.8, z: 20.6, where: 'by the cold frames' },
    { x: -28.5, z: 29.5, where: 'by the pond bench' },
  ],
  reef: [
    { x: 30, z: 20, where: 'on the open sand' },
    { x: -8, z: 2, where: 'by the sandy dunes' },
  ],
  crystal: [
    { x: 5, z: 12, where: 'on the smooth stone' },
    { x: -20, z: -8, where: 'by the crystal garden' },
  ],
  treehouse: [
    { x: -4, z: 19, where: 'on the leafy roots' },
    { x: 12, z: 10, where: 'under the far branches' },
  ],
  jungle: [
    { x: 8, z: 24, where: 'by the mossy stones' },
    { x: -22, z: 14, where: 'in the ferns' },
  ],
  snowville: [
    { x: 8, z: 22, where: 'in the fresh snow' },
    { x: -22, z: 12, where: 'by the cottages' },
  ],
  venice: [
    { x: 8, z: 12, where: 'by the well' },
    { x: -8, z: 18, where: 'by the lane' },
  ],
  hollow: [
    { x: -7, z: 15, where: 'in the fallen leaves' },
    { x: 14, z: -14, where: 'by the pumpkin patch' },
  ],
  savanna: [
    { x: -18, z: 22, where: 'by the dusty track' },
    { x: 18, z: -16, where: 'in the golden grass' },
  ],
  skyreach: [ // (the home island)
    { x: -6, z: 8, where: 'on the soft grass' },
    { x: 6, z: -8, where: 'by the cloud rim' },
  ],
  lakefen: [ // (Lantern Lake and Fen: the camp shore, south of the lake and the tents)
    { x: -16, z: 22, where: 'by the tents' },
    { x: 22, z: 16, where: 'on the east bank' },
  ],
  bonebrook: [
    { x: 6, z: 20, where: 'by the lakeside trail' },
    { x: -8, z: -8, where: 'by the dig path' },
  ],
  terraces: [
    { x: 8, z: 20, where: 'by the pool' },
    { x: -5, z: 17, where: 'on the stones' },
  ],
  dunes: [ // (Dune Oasis: the two spots pass the yarn test's rules; test/yarnspots.test.js)
    { x: -25, z: 15, where: 'on the warm sand' },
    { x: 21, z: 27, where: 'in the soft dune sand' },
  ],
  moon: [
    { x: -12, z: 6, where: 'on the open moon dust' },
    { x: 20, z: 0, where: 'on the flat grey plain' },
  ],
  den: [
    { x: -3.4, z: -5, where: 'by the cardboard box' },
    { x: 0, z: -6.4, where: 'under the sunny window' },
  ],
};

// FNV-1a, the same hash rng.js's seedFromCode uses (this file imports nothing).
function hashText(text) {
  let h = 0x811c9dc5;
  for (const ch of text) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// yarnSpotsFor(areaId) -> that area's two spots, fresh copies ([] for an
// unknown area). Own keys only.
export function yarnSpotsFor(areaId) {
  const list = typeof areaId === 'string' && Object.hasOwn(YARN_SPOTS, areaId) ? YARN_SPOTS[areaId] : [];
  return list.map((p) => ({ ...p }));
}

// yarnSpotFor(areaId, key, spots) -> today's spot, or null. `key` is the day
// ('2026-11-19') on a walk alone, or the room's seed on a walk together, so
// two players in one room find it in the same place. A hash, never a draw
// from the walk's seeded stream (that stream's draw count is shared). `spots`
// is the area's own list when it hands one (the Old House), else this table's.
export function yarnSpotFor(areaId, key, spots = yarnSpotsFor(areaId)) {
  if (!spots.length) return null;
  return spots[hashText(`${areaId}|${String(key)}`) % spots.length];
}

const deepFreeze = (v) => {
  if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) deepFreeze(v[k]);
    Object.freeze(v);
  }
  return v;
};
deepFreeze(SETS);
deepFreeze(YARN_SPOTS);

const EMPTY = deepFreeze({
  carryables: [], knockables: [], markables: [], flaps: [], rests: [], hides: [], dogYard: null, keepSlots: [],
});

// propsFor(areaId) -> that area's set, as a fresh deep copy every call (a
// caller may mutate it freely). Own keys only: '__proto__', 'constructor', a
// number or null get the empty set, never a throw.
export function propsFor(areaId) {
  const set = typeof areaId === 'string' && Object.hasOwn(SETS, areaId) ? SETS[areaId] : EMPTY;
  return structuredClone(set);
}

export function allPropIds() {
  const ids = new Set();
  for (const set of Object.values(SETS)) {
    for (const list of [set.carryables, set.knockables, set.markables, set.flaps, set.rests]) {
      for (const p of list) ids.add(p.id);
    }
  }
  return ids;
}

// The frame either side of a flap's opening, as collider circles: r 0.3,
// every 0.45 m from the opening's edge out to the frame's end (total length
// width + 2.4, i.e. 1.2 m of frame a side), so no circle reaches into the
// middle `width`. Six circles for any width. [] for anything that is not a
// flap with a finite position, yaw and width.
const FRAME_R = 0.3;
const FRAME_STEP = 0.45;
const FRAME_SIDE = 1.2;

export function frameColliders(flap) {
  const { x, z, rotY, width } = flap ?? {};
  if (![x, z, rotY, width].every(Number.isFinite) || width < 0) return [];
  const ax = Math.cos(rotY);
  const az = -Math.sin(rotY);
  const half = width / 2;
  const out = [];
  for (let k = 0; FRAME_R + k * FRAME_STEP <= FRAME_SIDE + 1e-9; k++) {
    const s = half + FRAME_R + k * FRAME_STEP;
    out.push({ x: x - ax * s, z: z - az * s, r: FRAME_R }, { x: x + ax * s, z: z + az * s, r: FRAME_R });
  }
  return out;
}
