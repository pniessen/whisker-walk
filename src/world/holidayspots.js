// Where the holiday decor stands (H6): hand-placed data, one block per place, in the lazy `holidaydecor` chunk with its
// drawing (nothing here is read outside a holiday window). Pure: no three.js, no clock.
//
// Every spot sits on a wall, a sill, a roof edge or the lawn BESIDE the path, and no spot has a collider (a cat walks
// through decor; nothing here needs climbing, so the reach test with no skills is trivially met). The houses' frames are
// builder.house's: front door on local +z, windows at x -1.6 and +1.6 (pane 1.35 to 2.25 high), body 5 x 3 x 4, front
// gables with their rakes from (+-2.8, 2.8) up to (0, 5) at z 2.3. A yaw turns local +z the way three.js does: local
// (lx, lz) lands at (lx cos + lz sin, -lx sin + lz cos).
//
// Snowville (H8) is the last block below: a lit tree in the village square, a wreath on each cabin window, a menorah on a cabin
// sill and lights along the notice board. Its cabin table is copied from snowvilleplan.js COTTAGES (a test holds them equal, so
// this chunk never imports the village).

// Neighborhood: the eight lots (x, z), the two near-spawn front-gable houses that carry the strings and the windows.
export const NEIGHBORHOOD = Object.freeze({
  doors: Object.freeze([[-12, -30], [-12, -15], [-12, 15], [-12, 30], [12, -30], [12, -15], [12, 15], [12, 30]]),
  doorY: 1.3,
  treeWindow: Object.freeze({ x: 12, z: 30, lx: 1.6 }),
  menorahWindow: Object.freeze({ x: -12, z: 30, lx: -1.6 }),
});

// City Park: the fountain is at (0, 20) with its rim at r 2.6, y 0.7. There is no bandstand in the Park (the Fairground's is
// the only one), so the lights go round the fountain's rim.
export const PARK = Object.freeze({
  tree: Object.freeze({ x: -14.5, z: 17, s: 2.4 }),
  menorah: Object.freeze({ x: -9.2, z: 8.6, yaw: 0.64, s: 2.6 }), // the pond's east shore, facing the path
  ring: Object.freeze({ x: 0, z: 20, r: 2.68, y: 0.8, bulbs: 24 }),
});

// Appletree Farm. The farmhouse is at (-20, 8) turned east; the barn's big doors face +z at z -10.5.
export const FARM = Object.freeze({
  barn: Object.freeze({ x: 0, y: 1.4, z: -10.35, r: 0.75 }),
  tree: Object.freeze({ x: -15.8, z: 11, s: 1.7 }),
  house: Object.freeze({ x: -20, z: 8, yaw: Math.PI / 2 }),
  menorahLx: 1.6, // the right window (the left has the flower box)
  stockings: Object.freeze([-0.6, 0, 0.6]), // local x along the porch beam's front (z 2.8, hung from y 2.3)
});

// Market Square: every stall's plan (copied from marketplan.js STALLS: the test holds them equal, so the decor chunk never
// imports the Market's own chunk). [id, x, z, face x, face z, w, d]. The cafe has no counter and no wreath.
export const MARKET_STALLS = Object.freeze([
  ['fish', -11, 2, 0.9839, -0.1789, 3, 2],
  ['baker', -7, -10.5, 0.5547, 0.8321, 3, 2],
  ['cheese', 7, -10.5, -0.5547, 0.8321, 2.6, 1.8],
  ['milk', 8, 11.5, -0.5711, -0.8209, 2.2, 1.4],
  ['flowers', 12, 0, -1, 0, 2.6, 1.6],
  ['fruit', 0, -17, 0, 1, 3, 1.8],
  ['toys', -19, -6, 0.9536, 0.3011, 2.8, 1.8],
  ['plants', 15, 7, -0.9062, -0.4229, 2.6, 1.6],
  ['bric', -13, 12, 0.7348, -0.6783, 2.4, 1.6],
  ['butcher', 14, -9, -0.8412, 0.5408, 2.8, 1.8],
]);
export const MARKET = Object.freeze({
  tree: Object.freeze({ x: -4.5, z: -5.5, s: 1.5 }),
  // the dreidel-and-gelt stall: decor only, nothing bought, against the east edge, its counter facing west
  stall: Object.freeze({ x: 20.2, z: -13, yaw: -Math.PI / 2 }),
});

// The Old House (world frame, the parlour is the ground-level room x 4..14, z 2..12): the fireplace on the east wall (its
// mantel's front face is at x 13.46, top 1.3), a small tree in the north-east corner, a menorah on the sill of the south
// window at x 5.7 (wall section parlour-s-0, sill 0.9).
export const HOUSE = Object.freeze({
  mantel: Object.freeze({ x: 13.43, y: 1.24, zs: Object.freeze([6.5, 6.8, 7.2, 7.5]), yaw: -Math.PI / 2 }),
  tree: Object.freeze({ x: 13.2, z: 3.3, s: 0.55 }),
  sill: Object.freeze({ section: 'parlour-s-0', x: 5.7, y: 0.92, z: 11.78, yaw: 0, s: 0.75 }),
});

// The errand's finds (H7): hand-placed ground spots, four a place (three in the Old House), of which a walk shows at most two (an
// ornament in the Christmas window, a dreidel or a gelt coin in the Hanukkah window). Ground level, on open ground a cat reaches on
// foot from the spawn with no skill, none within 15 m of the spawn, none on a collider, collectible, golden mouse or found-outfit
// spot of its place, and well clear of the decor (test/holidayfinds.test.js proves each against the built place).
export const HOLIDAY_FIND_SPOTS = Object.freeze({
  neighborhood: Object.freeze([[-7, 3], [20, 22], [-20, 12], [-14, -38]]),
  park: Object.freeze([[8, 22], [-18, 26], [-5.5, 12], [16, -16]]),
  farm: Object.freeze([[-9, 14], [10, 14], [-3, -4], [9, -18]]),
  market: Object.freeze([[5, -3], [9, 3], [-15, 5], [3, -13]]),
  house: Object.freeze([[11.5, -6], [7, -6], [12.5, -3.5]]), // the kitchen, on the ground level
});

// Snowville (H8). Cabins: [id, x, z, yaw, w, d, h, dy] with dy the snow's height at the door (rounded), so a wall piece does not
// float or sink. A cabin's door is local +z; its two front windows sit at local x +-0.32 w, y 0.55 h, on the front wall at z d/2.
// The village square is flat ground (y 0), so the tree needs no height. The notice board stands at (-9.5, 11) turned 0.5.
export const SNOWVILLE = Object.freeze({
  cabins: Object.freeze([
    Object.freeze(['baker', 11, 1, -1.272, 6, 4.6, 2.7, 0.04]),
    Object.freeze(['west1', -16, 14, 1.893, 5, 4, 2.5, 0]),
    Object.freeze(['west2', -17, 3, 1.344, 5, 4, 2.5, 0]),
    Object.freeze(['east1', 9, 15, -1.92, 5, 4, 2.5, -0.02]),
    Object.freeze(['north1', -10, -5, 0.588, 5.4, 4, 2.6, -0.02]),
    Object.freeze(['gate1', -22, 21, 1.326, 4.6, 4, 2.4, 0.18]),
    Object.freeze(['gate2', 17, 24, -1.272, 4.6, 4, 2.4, -0.08]),
  ]),
  menorahCabin: 'baker', // on the right window's sill (local +x), which the snow already caps
  tree: Object.freeze({ x: 0.5, z: 13, s: 1.5 }),
  board: Object.freeze({ x: -9.5, z: 11, yaw: 0.5, y: 2.42, half: 1.1 }), // a string just above the board's snow cap (WINTER_STRINGS.snowville)
});

// WINTER LIGHTS STRINGS: the steady strings of lights drawn in an area whenever the Winter Lights window is open (1 Dec to 6 Jan) and
// Settings is not Off, whatever holiday is chosen. One entry per area id; an area with an empty list draws none. The decor chunk
// (holidaydecor.js) reads this table, wire and bulbs, and lights the bulbs in thirds as the child earns sparks there.
//
// FORMAT: each string is { points: [[x, y, z], ...], n?, sag? }.
//   * Units are metres in the AREA's own world frame, the same x, y, z the area's plan and colliders use (x east, z south, y up from
//     the area's ground; a place with no flat ground, such as the Reef or the Moon, uses the surface the thing sits on).
//   * `points` is a polyline of at least two points. Each point is where the WIRE is, not the bulb: the bulbs hang 0.06 m below the wire
//     and are 0.2 m across, so keep the wire at least 0.3 m off any surface it runs along and off the ground.
//   * Height convention: y is the wire's height at that point's anchor. Give the real height of the thing the string is hung on
//     (an eave, an awning's front edge, a fence top, a post top, a rail), never a guessed round number; between two points the wire
//     sags `sag` metres in the middle (default 0.12; use 0.25 to 0.4 on a span over 4 m).
//   * `n` is the bulbs in each gap between two points (default: about one a metre; the first and last point carry no bulb). The low
//     quality rungs draw half as many.
//   * Choose anchors on real structures a cat can see from the path: eaves and rakes, awning edges, fence and post tops, rails, the
//     tops of lamp posts. Keep each point inside the area's bounds, off the spawn and clear of every collider's top. No string needs a
//     collider and none is reachable to climb: they are look-only. Two to five strings a place are plenty (the draw is one mesh whatever
//     the number; a place with no decor of its own pays one extra draw, the six decor places pay none).
//   * Water and space places: hang them as lanterns or glowing buoys strung on what is there (a rail, a mast, a pole).
export const WINTER_STRINGS = Object.freeze({
  // both rakes of the two front gables near the spawn (the bargeboards at z 32.36, eaves 2.74 up to the ridge 4.98)
  neighborhood: Object.freeze([
    { points: [[-14.78, 2.74, 32.36], [-12, 4.98, 32.36]], n: 8 },
    { points: [[-9.22, 2.74, 32.36], [-12, 4.98, 32.36]], n: 8 },
    { points: [[9.22, 2.74, 32.36], [12, 4.98, 32.36]], n: 8 },
    { points: [[14.78, 2.74, 32.36], [12, 4.98, 32.36]], n: 8 },
  ]),
  // along the top of the billboard (4.5 wide, its top edge at 4.2; the post tops are hidden behind the board), and the nearest lamp post's top out to its near corner
  park: Object.freeze([
    { points: [[4.24, 4.55, 37.04], [7.76, 4.55, 38.96]], sag: 0.15 },
    { points: [[2.1, 3.0, 40], [4.24, 4.55, 37.04]], sag: 0.2 },
  ]),
  // the barn's front gable rakes (eaves 4.2 up to the ridge 6.8, big doors at z -10.5) and the farmhouse's front gable
  farm: Object.freeze([
    { points: [[-6.05, 4.25, -10.35], [0, 6.8, -10.35]], n: 8 },
    { points: [[6.05, 4.25, -10.35], [0, 6.8, -10.35]], n: 8 },
    { points: [[-17.64, 2.74, 10.8], [-17.64, 4.98, 8], [-17.64, 2.74, 5.2]], n: 6 },
  ]),
  // the awning's front edge of the baker's, the cheese and the fruit stalls (2.2 m at the ends, a little lower in the middle)
  market: Object.freeze([
    { points: [[-7.54, 2.2, -8.34], [-6.17, 2.2, -9.25], [-4.8, 2.2, -10.17]], n: 3, sag: 0.08 },
    { points: [[5.02, 2.2, -10.14], [6.22, 2.2, -9.34], [7.43, 2.2, -8.53]], n: 3, sag: 0.08 },
    { points: [[-1.65, 2.2, -15.6], [0, 2.2, -15.6], [1.65, 2.2, -15.6]], n: 3, sag: 0.08 },
  ]),
  // the parlour's east wall, above the fireplace's mantel (1.3 high) and a long swag across the room's end
  house: Object.freeze([
    { points: [[13.6, 1.75, 5.9], [13.6, 1.75, 8.1]], sag: 0.15 },
    { points: [[13.6, 2.15, 4.4], [13.6, 2.15, 9.6]], sag: 0.35 },
  ]),
  // along the notice board, just above its snow cap
  snowville: Object.freeze([
    { points: [[-10.36, 2.42, 11.72], [-8.43, 2.42, 10.67]], n: 7, sag: 0.14 },
  ]),
  // the keeper's porch beam (porch roof 8.5, posts at x -27.5) and the east gable's rakes, then a half ring on the tower gallery's rail (gallery 13.5)
  lighthouse: Object.freeze([
    { points: [[-27.0, 8.3, -8.5], [-27.0, 8.3, -5.5]], sag: 0.15 },
    { points: [[-28.8, 8.6, -9.9], [-28.8, 10.3, -7], [-28.8, 8.6, -4.1]], n: 5 },
    { points: [[-17.76, 14.5, -17.55], [-19.55, 14.5, -15.76], [-22.0, 14.5, -15.1], [-24.45, 14.5, -15.76], [-26.24, 14.5, -17.55]], n: 3, sag: 0.05 },
  ]),
  // a swag between the two court lamps (the spawn looks through it) and the potting shed's south eave
  greenhouse: Object.freeze([
    { points: [[-5.5, 2.4, 26.5], [5.5, 2.4, 26.5]], sag: 0.3 },
    { points: [[24.4, 2.0, 19.15], [31.6, 2.0, 19.15]], n: 7, sag: 0.15 },
  ]),
  // the dome's wall rail (a ring 8.7 out at 1.15, the wire just above it) on the side that faces the lander; the landing lights' posts (lamps at 2.3)
  moon: Object.freeze([
    { points: [[-25.68, 1.5, 29.03], [-26.98, 1.5, 31.39], [-28.92, 1.5, 33.25], [-31.34, 1.5, 34.44], [-34.00, 1.5, 34.85], [-36.66, 1.5, 34.44], [-39.08, 1.5, 33.25], [-41.02, 1.5, 31.39], [-42.32, 1.5, 29.03]], sag: 0.04 },
    { points: [[-6, 2.2, 36], [6.5, 2.2, 33]], sag: 0.3 },
    { points: [[-6, 2.2, 36], [-6.5, 2.2, 46.5]], sag: 0.3 },
  ]),
  // the coral arch's lintel and the ladder beside it; the lab's front wall; the wreck's mast out to its bow and stern rails
  reef: Object.freeze([
    { points: [[-2.2, 3.6, 31.7], [0, 3.6, 31.7], [2.2, 3.6, 31.7]], n: 3, sag: 0.1 },
    { points: [[2.2, 3.5, 31.6], [4.6, 2.6, 32.2]], sag: 0.15 },
    { points: [[-0.2, 4.6, -29.5], [5, 4.6, -29.5], [10.2, 4.6, -29.5]], sag: 0.15 },
    { points: [[29.2, 2.6, -33], [33.3, 4.2, -33.2], [37.3, 6.6, -33.5], [41, 4.2, -33.2], [44.8, 2.5, -33]], sag: 0.3 },
  ]),
  // the return arch's lintel; the mine cart line's two platforms, from the lamp post (0.95 over the floor) to the bumper post
  crystal: Object.freeze([
    { points: [[-2.2, 3.6, 25.3], [0, 3.6, 25.3], [2.2, 3.6, 25.3]], n: 3, sag: 0.1 },
    { points: [[-32.85, 1.6, 23.3], [-34.3, 1.45, 22.9]], sag: 0.1 },
    { points: [[-32.85, 1.55, -15.3], [-34.3, 1.5, -14.9]], sag: 0.1 },
  ]),
  // the rope bridge's handrail (2.8 up, the rail 0.9 over it); the Bakery, Bookshop and Crown decks' front rails
  treehouse: Object.freeze([
    { points: [[-4.1, 3.95, 8.5], [1.8, 3.95, 5.2], [6.5, 3.95, 1.5]], sag: 0.2 },
    { points: [[-12.5, 2.6, 11.5], [-9, 2.6, 11.5], [-5.5, 2.6, 11.5]], sag: 0.15 },
    { points: [[6, 4.0, 3.5], [12, 4.0, 3.5]], sag: 0.2 },
    { points: [[-4, 6.8, -13], [0, 6.8, -13], [4, 6.8, -13]], sag: 0.15 },
  ]),
  // the lodge's front eave (the roof's edge 3.52 up at z 20) and west eave, and the spawn ring's stone tops
  jungle: Object.freeze([
    { points: [[-12.3, 3.4, 20.2], [-6, 3.4, 20.2], [0.3, 3.4, 20.2]], n: 5, sag: 0.2 },
    { points: [[-12.45, 3.4, 20.1], [-12.45, 3.4, 14], [-12.45, 3.4, 8.2]], sag: 0.15 },
    { points: [[-1.3, 1.95, 29.9], [-2, 1.65, 26.75], [0, 2.15, 26], [2, 1.65, 26.75], [1.3, 1.95, 29.9]], n: 3, sag: 0.1 },
  ]),
  // the nearest lamp post out to the billboard's top corner and down to the lemonade stand's corner post, a ring under the ice-cream cart's umbrella, and the first span of the pier between two posts
  seaside: Object.freeze([
    { points: [[20, 3.0, 30], [15, 4.55, 32.0]], sag: 0.2 },
    { points: [[20, 3.0, 30], [17.48, 2.05, 22.76]], sag: 0.25 },
    { points: [[18.58, 1.85, -4.6], [18.14, 1.85, -3.54], [17.08, 1.85, -3.1], [16.02, 1.85, -3.54], [15.58, 1.85, -4.6], [16.02, 1.85, -5.66], [17.08, 1.85, -6.1], [18.14, 1.85, -5.66], [18.58, 1.85, -4.6]], n: 2, sag: 0.04 },
    { points: [[30, 1.3, -11.8], [34, 1.3, -8.2]], n: 6, sag: 0.1 },
  ]),
  // under the north beam (z -6) either side of the lamp, and over the window
  den: Object.freeze([
    { points: [[-7.9, 3.1, -5.5], [-1.4, 3.1, -5.5]], sag: 0.2 },
    { points: [[1.4, 3.1, -5.5], [7.9, 3.1, -5.5]], sag: 0.2 },
    { points: [[-2.2, 2.8, -8.0], [2.2, 2.8, -8.0]], sag: 0.15 },
  ]),
  // across the canal from the lamp posts on its north quay to the ones on its south quay (the bridge is at x 0, the barges at x 14)
  docks: Object.freeze([
    { points: [[-12, 3.0, 8], [-12, 3.0, -8]], sag: 0.4 },
    { points: [[4, 3.0, 8], [4, 3.0, -8]], sag: 0.4 },
    { points: [[22, 3.0, 8], [22, 3.0, -8]], sag: 0.4 },
  ]),
  // between the camp tree and its neighbours: east, west, and the south tree across the camp's front
  woods: Object.freeze([
    { points: [[4.14, 2.5, -45.43], [8.41, 2.5, -45.63]], sag: 0.2 },
    { points: [[0.79, 2.7, -36.4], [3.24, 2.4, -44.73]], sag: 0.35 },
    { points: [[2.75, 2.3, -45.5], [-6.93, 2.3, -46.85]], sag: 0.4 },
  ]),
  // the camp alder out to the next alder east, and on to the one south of it
  river: Object.freeze([
    { points: [[8.42, 2.6, 3.08], [13.02, 2.6, 2.88]], sag: 0.2 },
    { points: [[13.88, 2.5, 3.64], [14.78, 2.5, 14.74]], sag: 0.45 },
  ]),
  // the camp: the thorn behind the leader's rock, over the rock (0.8) to the top of the den (0.9); the old hawthorn's low branch down to the boulder at its foot; a ring round the High Tor's pillar
  moor: Object.freeze([
    { points: [[-1.2, 2.0, -46.0], [-2.87, 1.15, -44.15], [-0.65, 1.25, -41.03]], sag: 0.2 },
    { points: [[-2.3, 2.7, 37.6], [-3.6, 1.1, 36.6]], sag: 0.1 },
    { points: [[-17.68, 1.5, -34.52], [-18.76, 1.5, -33.62], [-20.07, 1.5, -34.10], [-20.32, 1.5, -35.48], [-19.24, 1.5, -36.38], [-17.93, 1.5, -35.90], [-17.68, 1.5, -34.52]], n: 2, sag: 0.05 },
  ]),
  // the camp's tree over the leader's rock to the den's top; a ring round the lightning stump and the frog stone (pillars 1.9 high); along the fallen pine
  pines: Object.freeze([
    { points: [[-38.9, 2.4, 37.9], [-39.64, 1.15, 39.53], [-38, 1.25, 43]], sag: 0.2 },
    { points: [[4.32, 1.6, -28.52], [3.24, 1.6, -27.62], [1.93, 1.6, -28.10], [1.68, 1.6, -29.48], [2.76, 1.6, -30.38], [4.07, 1.6, -29.90], [4.32, 1.6, -28.52]], n: 2, sag: 0.05 },
    { points: [[-36.68, 1.6, -15.52], [-37.76, 1.6, -14.62], [-39.07, 1.6, -15.10], [-39.32, 1.6, -16.48], [-38.24, 1.6, -17.38], [-36.93, 1.6, -16.90], [-36.68, 1.6, -15.52]], n: 2, sag: 0.05 },
    { points: [[-14.97, 1.0, 39.7], [-13.03, 1.0, 44.3]], sag: 0.1 },
  ]),
  // tor to tor on the canyon floor along the west side (tops 1.1 to 1.4 high, the wire 0.35 above each top)
  gorge: Object.freeze([
    { points: [[-13.7, 1.75, 47.1], [-12.8, 1.75, 37.4], [-13.1, 1.75, 31.8]], sag: 0.3 },
    { points: [[-12.9, 1.45, -4.7], [-14.2, 1.55, 0.9]], sag: 0.15 },
    { points: [[-14, 1.35, -35.6], [-13.8, 1.35, -44.3]], sag: 0.3 },
  ]),
  // the bandstand's posts all round (not across the steps); the midway and its stalls already carry their own bunting and bulbs
  fair: Object.freeze([
    { points: [[-22.23, 3.0, 33.85], [-23.85, 3.0, 32.23], [-26.15, 3.0, 32.23], [-27.77, 3.0, 33.85], [-27.77, 3.0, 36.15], [-26.15, 3.0, 37.77], [-23.85, 3.0, 37.77], [-22.23, 3.0, 36.15]], n: 3, sag: 0.08 },
  ]),
  // the garages' fascia along the alley, from pier to pier, the alley lamp across to the garages, and the fire escape's outer rail
  roofs: Object.freeze([
    { points: [[-24, 2.5, 34.35], [-18, 2.5, 34.35], [-12, 2.5, 34.35], [-6, 2.5, 34.35], [0, 2.5, 34.35], [6, 2.5, 34.35], [11.5, 2.5, 34.35]], n: 5, sag: 0.18 },
    { points: [[-3, 3.0, 44.5], [-3, 2.6, 34.4]], sag: 0.25 },
    { points: [[-31.9, 1.4, 38.6], [-31.9, 4.2, 29.6]], sag: 0.05 },
  ]),
});
