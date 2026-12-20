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

// The snow-star's own spots (Winter Lights), so it never takes an ornament's or a dreidel's place. Ground level, in the open (no bench,
// crop or prop over it) and clear of the decor, the jobs' troubles and things, the errand starts and the place stories, so walking to a
// star starts nothing and nothing hides it
// (test/holidaysnowstars.test.js proves each against the built place).
export const HOLIDAY_STAR_SPOTS = Object.freeze({
  neighborhood: Object.freeze([[9.5, 26], [-17, 33], [3.5, -31.5]]),
  park: Object.freeze([[14.5, -32], [-21.5, 21], [25, -22.5]]),
  farm: Object.freeze([[-11, -6.5], [22, 31], [34, -24]]),
  market: Object.freeze([[-13, -7], [-6.5, -18], [18, 5.5]]),
  house: Object.freeze([[12, 0.5], [19.5, 9], [23.5, 8]]), // the kitchen, the living room, the solarium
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
  // a dev-switch world (src/world/nightmarket.js): a string of lights across the arrival lane (move it when the place is drawn)
  nightmarket: Object.freeze([
    { points: [[-1.6, 3, 24.5], [1.6, 3, 24.5]], sag: 0.2 }, // across the gate lane, just inside the arch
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
  // a dev-switch world (src/world/canallock.js): a string of lights along the lock-keeper's cottage eaves (the garden side, north face, 2.4 m up the terrace)
  canallock: Object.freeze([
    { points: [[43.6, 5.0, 10.9], [48, 4.8, 10.9], [52.4, 5.0, 10.9]], sag: 0.25 },
  ]),
  // Rock Canyon (src/world/canyon.js, ?canyon=1): a string of lights across the entrance, wall to wall, over the arrival lane
  canyon: Object.freeze([
    { points: [[-50, 3.2, -5.6], [-50, 3.4, 0], [-50, 3.2, 5.6]], sag: 0.3 },
  ]),
  // Castle Hill (src/world/castlehill.js, ?castlehill=1): a string of lights across the gate's arch, pier to pier, on the passage's front face
  castlehill: Object.freeze([
    { points: [[-2, 8.4, 3.2], [2, 8.4, 3.2]], sag: 0.3 },
  ]),
  // a dev-switch world (src/world/clockbend.js): a string of lights across the arrival lane (move it when the place is drawn)
  clockbend: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // the return arch's lintel; the mine cart line's two platforms, from the lamp post (0.95 over the floor) to the bumper post
  crystal: Object.freeze([
    { points: [[-2.2, 3.6, 25.3], [0, 3.6, 25.3], [2.2, 3.6, 25.3]], n: 3, sag: 0.1 },
    { points: [[-32.85, 1.6, 23.3], [-34.3, 1.45, 22.9]], sag: 0.1 },
    { points: [[-32.85, 1.55, -15.3], [-34.3, 1.5, -14.9]], sag: 0.1 },
  ]),
  // one swag of its own across the gap from the Bookshop deck's north-east rail corner up to the far platform's south-east one. The bridge handrails and every deck's rails are lit through LINE_LIGHTS (a string on them would double the bulbs)
  treehouse: Object.freeze([
    { points: [[11.8, 3.95, -1.5], [10.4, 4.7, -2.4], [9, 5.35, -3.2]], sag: 0.25 },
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
  // a dev-switch world (src/world/floatingmarket.js): a string of lights across the arrival lane (move it when the place is drawn)
  floatingmarket: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // the Secret Garden: along the east and west walls
  garden: Object.freeze([
    { points: [[-9.4, 2.4, -8], [-9.4, 2.5, 0]], sag: 0.2 },
    { points: [[9.4, 2.4, -8], [9.4, 2.5, 0]], sag: 0.2 },
  ]),
  // the den's Upstairs (src/world/upstairs.js, playroom.js): along the landing's north wall, over its three doors; and along the Playroom's back wall
  upstairs: Object.freeze([
    { points: [[-6.8, 2.75, -3.8], [6.8, 2.75, -3.8]], sag: 0.2 },
  ]),
  playroom: Object.freeze([
    { points: [[-5.6, 2.7, -5.75], [5.6, 2.7, -5.75]], sag: 0.25 },
  ]),
  // Skyreach (?skyreach=1 prototype): one low swag across the path, just west of the updraft pad (the table wants a string for every area)
  skyreach: Object.freeze([
    { points: [[8.6, 2.4, -2.6], [8.6, 2.4, 2.6]], sag: 0.3 },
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
  // a dev-switch world (src/world/hollow.js): a string of lights across the cart lane, in sight of the arrival
  hollow: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // Lake and Fen at Dusk (src/world/lakefen.js): a string of lights across the camp trail where she arrives
  lakefen: Object.freeze([
    { points: [[1.8, 2.6, 28], [6.2, 2.6, 28]], sag: 0.2 },
  ]),
  // Sunset Savanna (src/world/savanna.js): a string of lights across the dusty arrival track
  savanna: Object.freeze([
    { points: [[-42.4, 2.6, 44.2], [-37.6, 2.6, 44.2]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/arches.js): a string of lights across the landing shelf, beside the spawn
  arches: Object.freeze([
    { points: [[-42.2, 2.6, 24], [-37.8, 2.6, 24]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/aurora.js): a string of lights across the arrival lane (move it when the place is drawn)
  aurora: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/venice.js): a string of lights between the two houses either side of the arrival lane
  venice: Object.freeze([
    { points: [[-4.7, 3.2, 18], [4.5, 3.2, 18]], sag: 0.35 },
  ]),
  // a dev-switch world (src/world/bonebrook.js): a string of lights up and over the dig tent's open front
  bonebrook: Object.freeze([
    { points: [[18.6, 0.5, -6.3], [18.6, 3.2, -4], [18.6, 0.5, -1.7]], sag: 0.04 },
  ]),
  // Dune Oasis (src/world/dunes.js): a string of lights between the two waymark cairns at the arrival, in front of her
  dunes: Object.freeze([
    { points: [[-3.4, 1.9, 30.6], [3.4, 1.9, 30.6]], sag: 0.35 },
  ]),
  // a dev-switch world (src/world/granite.js): a string of lights across the arrival lane (move it when the place is drawn)
  granite: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // the Great Wall (a dev-switch world, src/world/greatwall.js): a string across the Gate's arch (the wall's own lamps are the later slices'; the arch's posts are at x -50.5 and -45.5, the hill there is 0.4 m high)
  greatwall: Object.freeze([
    { points: [[-50.4, 4, 11.4], [-45.6, 4, 11.4]], sag: 0.2 },
  ]),
  // Andean Terraces (src/terracesflag.js, src/world/terraces.js): a string of lights across the arrival lane (move it when the place is drawn)
  terraces: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/fjord.js): a string of lights across the village spine, between the jetty and the lane
  fjord: Object.freeze([
    { points: [[-2.2, 2.6, 50], [2.2, 2.6, 50]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/sunreed.js): a string of lights across Market Lane, between the awnings of the middle pair of stalls
  sunreed: Object.freeze([
    { points: [[5.9, 2.25, 9], [10.1, 2.25, 9]], sag: 0.25 },
  ]),
  // a dev-switch world (src/world/windisle.js): a string of lights across the arrival lane (move it when the place is drawn)
  windisle: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // Alpine Village (a dev-switch world, src/world/alpine.js): a string across the lane between the two middle chalets, eave to eave (the ground is 3.2 m up there, on the slope)
  alpine: Object.freeze([
    { points: [[-2.0, 7.1, 17.5], [2.0, 7.1, 17.5]], sag: 0.3 },
  ]),
  // Tulip Polder (src/world/polder.js): a string of lights along the lifting bridge's north beam, tower to tower
  polder: Object.freeze([
    { points: [[4, 3.9, -16.6], [10, 3.9, -16.6]], sag: 0.35 },
  ]),
  // a dev-switch world (src/world/kettle.js): a string of lights across the hut's doorstep court
  kettle: Object.freeze([
    { points: [[-39.1, 2.6, 33], [-36.9, 2.6, 33]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/cenote.js): a string of lights across the arrival lane (move it when the place is drawn)
  cenote: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/chimneyvale.js): a string of lights across the arrival lane (move it when the place is drawn)
  chimneyvale: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/bamboo.js): a string of lights across the arrival lane (move it when the place is drawn)
  bamboo: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
  // Lavender Valley (src/world/lavender.js): a string of lights along the farmhouse's north eave, over the door the cart track ends at
  lavender: Object.freeze([
    { points: [[29.6, 4.0, -6.0], [34.4, 4.0, -6.0]], sag: 0.2 },
  ]),
  // Greece (src/world/silverleaf.js): a string of lights along the quay's rail (its top is 1.9 m up), between two of its posts
  silverleaf: Object.freeze([
    { points: [[8, 2.05, 39.8], [24, 2.05, 39.8]], sag: 0.3 },
  ]),
  // Wattle Creek (src/world/wattle.js): a string of lights along the homestead's veranda edge, between its end posts (the Station corner, on the way east)
  wattle: Object.freeze([
    { points: [[30.3, 2.3, 18.4], [30.3, 2.3, 21.6]], sag: 0.15 },
  ]),
  // a dev-switch world (src/world/kettlequay.js): a string of lights across the spice lane, wall to wall below its cloth roof
  kettlequay: Object.freeze([
    { points: [[-13.9, 3.2, 12], [-6.1, 3.2, 12]], sag: 0.2 },
  ]),
  // a dev-switch world (src/world/souk.js): a string of lights across the arrival lane (move it when the place is drawn)
  souk: Object.freeze([
    { points: [[-2.2, 2.6, 22], [2.2, 2.6, 22]], sag: 0.2 },
  ]),
});

// The palette of string `i` of an area's list: its own `palette`, else alternating by position (the first warm, the second bluewhite...).
export const PALETTES = Object.freeze(['warm', 'bluewhite']);
export const paletteOf = (/** @type {{ palette?: string }} */ str, /** @type {number} */ i) => str.palette ?? PALETTES[i % 2];

// TREE LIGHTS (lights-trees): a spiral of Winter Lights bulbs round the crown of a few background trees in an area, by name `TREE_LIGHTS`
// (a table beside WINTER_STRINGS, so the strings' table is not touched). One entry per area id, each tree
// { x, z, base, height, crownR, palette?, cone?, n? } in the area's own world frame (metres, y up from the ground the tree stands on):
//   * x, z       the trunk's foot, read off the built scene (scenery tree groups) or the area's plan (pines, firs, jungle trees, greenhouse spots);
//   * base       the crown's lowest height (where the first bulb of the spiral sits, a little above it), `height` the crown's height
//                from there (the spiral climbs to near the top), `crownR` its widest radius;
//   * cone       a conifer: the spiral narrows to the tip (pines, firs); otherwise it follows an ellipsoid;
//   * n          the bulbs, 25 to 40 (default by crown size); a tight triangle row sets 25 (the Woods)
//   * palette    'warm' or 'bluewhite'; without one the trees alternate warm, bluewhite... down the list (test/holidaytrees.test.js).
// Three to five trees an area, near the spawn, a path or a clearing where a child walking sees them, and never a Christmas decor tree (those
// have their own lights). The bulbs are the strings' bulb (one 8-triangle octahedron each), 25 to 40 a tree, half on the low rungs, and they
// are split over the place's three lit thirds from the low crown to the top, in the place's one glow mesh.
// An area without a row has no suitable tree (TREE_LIGHTS_NONE says why).
export const TREE_LIGHTS = Object.freeze({
  neighborhood: Object.freeze([
    { x: 6, z: 40, base: 1.25, height: 2.25, crownR: 1.73 },
    { x: -20, z: 22, base: 1.25, height: 2.25, crownR: 1.89 },
    { x: -32, z: 38, base: 1.38, height: 2.52, crownR: 1.92 },
  ]),
  park: Object.freeze([
    { x: -6, z: 34, base: 1.92, height: 2.88, crownR: 1.79 },
    { x: 12, z: 36, base: 2, height: 3.2, crownR: 1.32 },
    { x: 4.5, z: 27.3, base: 1.51, height: 2.79, crownR: 2.13 },
    { x: -24, z: 30, base: 2.12, height: 3.68, crownR: 3.12 },
    { x: 24, z: 24, base: 1.92, height: 2.88, crownR: 1.73 },
  ]),
  farm: Object.freeze([
    { x: 9, z: 38, base: 1.16, height: 2.44, crownR: 1.39 },
    { x: -17, z: 41, base: 1.46, height: 3.24, crownR: 1.89 },
    { x: 22, z: 38, base: 1.16, height: 2.44, crownR: 1.27 },
    { x: 9, z: 24, base: 1.26, height: 2.24, crownR: 1.3 },
    { x: 22, z: 24, base: 1.26, height: 2.24, crownR: 1.45 },
  ]),
  snowville: Object.freeze([
    { x: -8.4, z: 30.01, base: 0.9, height: 3.07, crownR: 0.95, cone: true, n: 25 },
    { x: -21.32, z: 30.13, base: 1.06, height: 3.61, crownR: 1.11, cone: true, n: 25 },
    { x: 15.95, z: 9.68, base: 0.85, height: 2.88, crownR: 0.89, cone: true, n: 25 },
  ]),
  fair: Object.freeze([
    { x: -13, z: 42, base: 1.46, height: 3.24, crownR: 1.73 },
    { x: 22, z: 41.5, base: 1.44, height: 3.56, crownR: 2.12 },
    { x: 34, z: 36.5, base: 1.6, height: 3.4, crownR: 2.41 },
  ]),
  woods: Object.freeze([
    { x: 34.1, z: 20.4, base: 1.58, height: 2.72, crownR: 1.77, n: 25 },
    { x: 41.4, z: 26.9, base: 2.08, height: 5.02, crownR: 1.73, n: 25 },
    { x: 32.1, z: 2.6, base: 1.36, height: 3.34, crownR: 1.05, n: 25 },
  ]),
  river: Object.freeze([
    { x: 47, z: 33.5, base: 1.51, height: 2.69, crownR: 1.65 },
    { x: 35.1, z: 44.6, base: 1.33, height: 2.67, crownR: 1.75 },
    { x: 36, z: 33.3, base: 1.6, height: 4, crownR: 1.28 },
    { x: 25.3, z: 48, base: 1.66, height: 3.04, crownR: 1.11 },
    { x: 36, z: 17.6, base: 1.1, height: 3.2, crownR: 0.89 },
  ]),
  moor: Object.freeze([
    { x: -2, z: 38, base: 2.15, height: 4.15, crownR: 3.15 },
    { x: 7.9, z: 10.7, base: 1.25, height: 2.25, crownR: 1.89 },
    { x: 19, z: -32.6, base: 1.19, height: 2.11, crownR: 1.58 },
    { x: 34, z: -41.6, base: 1.08, height: 2.82, crownR: 0.81 },
    { x: -31.2, z: -7.2, base: 1.37, height: 2.33, crownR: 1.97 },
  ]),
  pines: Object.freeze([
    { x: -33.2, z: 47.6, base: 2.16, height: 4.98, crownR: 1.99, cone: true },
    { x: -25.55, z: 20.71, base: 2.17, height: 5.01, crownR: 2, cone: true },
    { x: -16.2, z: 15.24, base: 1.65, height: 3.81, crownR: 1.52, cone: true },
    { x: -25.89, z: 11.78, base: 2.08, height: 4.8, crownR: 1.92, cone: true },
    { x: -12.24, z: 6.2, base: 1.61, height: 3.72, crownR: 1.49, cone: true },
  ]),
  jungle: Object.freeze([
    { x: 13.65, z: 34.86, base: 7.28, height: 5.58, crownR: 3.23 },
    { x: -14.15, z: 35.4, base: 6.15, height: 5.57, crownR: 3.22 },
    { x: 25.71, z: 26.27, base: 4.88, height: 4.17, crownR: 2.41 },
    { x: 36.09, z: 31.64, base: 5.8, height: 4.45, crownR: 2.58 },
    { x: 24.81, z: 4.48, base: 6.35, height: 4.88, crownR: 2.82 },
  ]),
  greenhouse: Object.freeze([
    { x: -20, z: 34, base: 2.35, height: 2.64, crownR: 1.39 },
    { x: 35, z: 29.5, base: 2.78, height: 3.12, crownR: 1.64 },
    { x: -36, z: 32.5, base: 3, height: 3.36, crownR: 1.76 },
    { x: -34.5, z: 12.5, base: 3.85, height: 4.32, crownR: 2.27 },
    { x: 36.5, z: 12, base: 2.57, height: 2.88, crownR: 1.51 },
  ]),
});
export const TREE_LIGHTS_NONE = Object.freeze({
  fjord: 'a meadow between bare rock walls: slice 1 plants no tree (its few firs are a later slice)',
  seaside: 'no trees on the strand: dunes, grass and a beach only',
  docks: 'no tree in the district (docks.js: not a tree or a fence), only quays and crates',
  market: 'a paved square: its one tree is the Christmas decor tree, which has its own lights',
  lighthouse: 'a bare headland and cove: no tree on it',
  moon: 'the lunar surface: no trees (the base, lander and rocket are lit instead: MOON_RIGS)',
  reef: 'under the sea: coral, no trees (the wreck and the seals are lit instead: REEF_RIGS)',
  crystal: 'a cave: crystal formations, no trees',
  roofs: 'rooftops over a street: no tree anywhere',
  garden: 'a walled garden: its fruit trees carry apples, not lights (the walls are strung instead: WINTER_STRINGS)',
  skyreach: 'two cloud islands of grass and a cloud rim: no trees (the prototype, ?skyreach=1)',
  den: 'a room: its two oaks stand outside the walk (z -18, the room is 16 m square)',
  house: 'indoors: a wonder tree in the nursery only, and the Christmas decor tree has its own lights',
  gorge: 'no room: the Gorge is 69,542 triangles built against its 70,000 row, so two trees at most',
  savanna: 'the acacias are flat crowns at 4 m and over, above a walking child\'s eye, and the wide plain is bare: its arrival track is strung instead (WINTER_STRINGS); a lit tree is for the life slice',
  arches: 'a dev-switch world (?arches=1): a red-rock desert with no tree at all (slickrock, fins and arches); its landing shelf is strung instead (WINTER_STRINGS)',
  hollow: 'a dev-switch world (?hollow=1): its autumn trees are bare-trunked red and gold crowns above a walking child\'s eye and the hollow keeps its own low warm light; lit trees are for a later slice',
  canallock: 'a dev-switch world (?canallock=1): its pollard willows are drooping grey-green curtains, no tree for bulbs; the one string on the cottage eaves (WINTER_STRINGS) is all it has',
  dunes: 'palms crown at 4 m and over, above a walking child\'s eye, and the dunes are bare sand: the arrival cairns are strung instead (WINTER_STRINGS); a lit tree is for the life slice',
  granite: 'a wild valley (on for everyone; ?granite=0 turns it off; src/graniteflag.js): its pines and six giants crown far above a walking child, and its wall and falls are no place for bulbs (the one string by the arrival, WINTER_STRINGS, is all it has)',
  greatwall: 'a misty wall walk (on for everyone since 2026-12-19; src/greatwallflag.js; ?greatwall=0 turns it off): its pines are tall hill trees above a walking child\'s eye and the rest is stone and sky; the Gate\'s arch is strung instead (WINTER_STRINGS)',
  bonebrook: 'a dev-switch world (?bonebrook=1): its tree ferns are low fronds at a walking child\'s height, not crowns, and the dig tent\'s open front is strung instead (WINTER_STRINGS)',
  terraces: 'stone terraces (Andean Terraces, src/terracesflag.js): they have no trees yet, only ichu tufts and a thatched store; the string of lights is across the arrival lane',
  sunreed: 'a riverbank village (a dev-switch world, ?sunreed=1): its date palms crown at 4 m and over, above a walking child\'s eye, and the sand is bare; Market Lane is strung instead (WINTER_STRINGS)',
  nightmarket: 'a lantern-lit night market of lanes and stalls (a dev-switch world, ?nightmarket=1): no tree stands in it but one pole with a ring of paper lanterns, and the lanes are strung with lanterns already (the one string by the gate, WINTER_STRINGS, is all it adds)',
  polder: 'a flat spring polder (a dev-switch world, ?polder=1): its poplars are 12 m rows and its pollard willows crown at 4 m, above a walking child\'s eye, and the rest is fields and water; the lifting bridge\'s beam is strung instead (WINTER_STRINGS)',
  silverleaf: 'a hillside harbour (a dev-switch world, ?silverleaf=1): its olives crown at 2 m and its cypresses are narrow spires, not crowns at a walking child\'s eye, and the rest is stone and open hill; the quay rail is strung instead (WINTER_STRINGS)',
  canyon: 'a sandstone canyon (a dev-switch world, ?canyon=1): no tree at all, only sand, rock walls and a little oleander at the spring; the entrance is strung instead, wall to wall (WINTER_STRINGS)',
  castlehill: 'a meadow round a hilltop castle (a dev-switch world, ?castlehill=1): its old trees stand at the meadow\'s edge, 5 to 7 m tall, far from the walk, and the apple tree is in the courtyard; the gate\'s arch is strung instead (WINTER_STRINGS)',
  wattle: 'a red-earth bush place (a dev-switch world, ?wattle=1): its blue gums crown at 8 m and over and its ghost gums at 3 m, above a walking child\'s eye, and the rest is open plain; the homestead veranda is strung instead (WINTER_STRINGS)',
  souk: 'a covered market lane and a tiled courtyard (a dev-switch world, ?souk=1): its four orange trees in pots are too few and too low for a string of bulbs, and the lane is roofed with slats (the one string by the gate, WINTER_STRINGS, is all it has)',
  treehouse: 'the one big old tree crowns at 15 m and over (the canopy overhead) and the forest rim stands outside the walk: no crown at a walking child\'s eye (its rails and bridges are lit instead: LINE_LIGHTS)',
  chimneyvale: 'a dev-switch world (?chimneyvale=1): its apricot and poplar orchard is a band at the far west edge (x -42 to -20), not near the arrival lane, so no lit tree yet (a later slice; move them when the place is drawn)',
});

// THE FAIRGROUND'S RIDES (lights-trees): where the Winter Lights bulbs go on the rides (src/world/holidaytrees.js draws them). Copied from
// fairrides.js (FERRIS, MGR, HELTER) and fair.js (HELTER_AT, HELTER_YAW) so this chunk never imports the Fairground; a test holds them equal.
export const FAIR_RIDES = Object.freeze({
  wheel: Object.freeze({ R: 6.3, half: 0.9 }), // the Ferris wheel's rim radius and half its width; its bulbs ride the turning group
  merryGoRound: Object.freeze({ canopyR: 5.0, canopyY: 3.7 }), // the canopy's scalloped edge, on the turning group
  helter: Object.freeze({ x: -33, z: -33, yaw: Math.PI / 4, baseR: 2.2, topR: 1.45, towerH: 7.0, doorA: Math.PI / 2, doorHalf: 0.34, doorH: 1.7 }),
});

// THE MOON (lights-trees): where the Winter Lights bulbs go on the Moon base. Copied from moonplan.js (DOME, LANDER, PAD, FAR_BEACON, SHED,
// OLD_DISH, ROCKET) so this chunk never imports the Moon's plan; a test holds them equal. The ground is flat (y 0) round all of them.
// The rocket's bulbs are in the rocket mesh's own frame (feet at y 0, axis x = z = 0), so they follow its lift, scale and launch.
export const MOON_RIGS = Object.freeze({
  dome: Object.freeze({ x: -34, z: 26, rimR: 8.2, rimY: 1.6, glassR: 8.4, glassY: 1.15, glassH: 5.4, arcs: 8, airlockHalf: 2.4, boardAngle: Math.PI, boardHalf: 0.3 }),
  lander: Object.freeze({ x: 0, z: 40, deckR: 2.05, deckY: 3.14, waistR: 2.3, waistY: 1.95 }),
  pad: Object.freeze({ x: 42, z: -34, r: 7.4, y: 0.18 }), // the landing lights: a ring just inside the pad's rim
  mast: Object.freeze({ x: 46, z: 0, h: 3.6, r: 0.4 }), // the Far Beacon's mast
  shed: Object.freeze({ x: 22.4, z: 40.2, w: 3.6, d: 6, h: 3.1 }), // the rover garage's roof edge
  dish: Object.freeze({ x: -44, z: 14, post: 4.8, bowl: 3.3 }),
  rocket: Object.freeze({ r: 1.12, y0: 1.7, y1: 10.2, noseY: 11.7, noseR: 0.95 }),
});

// LINE LIGHTS (lights-trees): bulbs along baked lines, for the places the owner asked to light generously (the Treehouse's rails and bridges, Snowville's
// cabin eaves, lamp swags, gate arch, ski gates and hearth ring). Each { name, pts: [[x, y, z], ...], step?, sag? }: a polyline in the area's own frame at the
// height the BULBS sit (just above a rail or on an eave), a bulb about every `step` metres (default 1; the low rungs half as many), sagging `sag` in the
// middle of each span. A line is lit low to high in the three thirds on its own. They sit beside WINTER_STRINGS (never inside it) and were baked from
// treehouseplan.js (DECKS, RAIL_H, BRIDGE_LINES), snowvilleplan.js (COTTAGES, LAMPS, ARCH, HEARTH) and snowvilleskisplan.js (GATES); a test recomputes them.
export const LINE_LIGHTS = Object.freeze({
  treehouse: Object.freeze([
    { name: 'th-bakery-n-0', pts: [[-12.5, 2.46, 6.5], [-5.5, 2.46, 6.5]] },
    { name: 'th-bakery-w-0', pts: [[-12.5, 2.46, 6.5], [-12.5, 2.46, 11.5]] },
    { name: 'th-bakery-e-0', pts: [[-5.5, 2.46, 6.5], [-5.5, 2.46, 7.55]] },
    { name: 'th-bakery-e-1', pts: [[-5.5, 2.46, 8.85], [-5.5, 2.46, 11.5]] },
    { name: 'th-bakery-s0', pts: [[-12.5, 2.46, 11.5], [-10.2, 2.46, 11.5]] },
    { name: 'th-bakery-s1', pts: [[-7.8, 2.46, 11.5], [-5.5, 2.46, 11.5]] },
    { name: 'th-books-n-0', pts: [[6, 3.86, -1.5], [7.05, 3.86, -1.5]] },
    { name: 'th-books-n-1', pts: [[8.35, 3.86, -1.5], [12, 3.86, -1.5]] },
    { name: 'th-books-w-0', pts: [[6, 3.86, -1.5], [6, 3.86, 0.45]] },
    { name: 'th-books-w-1', pts: [[6, 3.86, 1.75], [6, 3.86, 3.5]] },
    { name: 'th-books-e-0', pts: [[12, 3.86, -1.5], [12, 3.86, 3.5]] },
    { name: 'th-books-s0', pts: [[6, 3.86, 3.5], [7.8, 3.86, 3.5]] },
    { name: 'th-books-s1', pts: [[10.2, 3.86, 3.5], [12, 3.86, 3.5]] },
    { name: 'th-far-n-0', pts: [[5, 5.26, -8.2], [9, 5.26, -8.2]] },
    { name: 'th-far-w-0', pts: [[5, 5.26, -6.95], [5, 5.26, -3.2]] },
    { name: 'th-far-e-0', pts: [[9, 5.26, -8.2], [9, 5.26, -3.2]] },
    { name: 'th-far-s0', pts: [[5, 5.26, -3.2], [5.8, 5.26, -3.2]] },
    { name: 'th-far-s1', pts: [[8.2, 5.26, -3.2], [9, 5.26, -3.2]] },
    { name: 'th-crown-n-0', pts: [[-4, 6.66, -19], [4, 6.66, -19]] },
    { name: 'th-crown-w-0', pts: [[-4, 6.66, -19], [-4, 6.66, -13]] },
    { name: 'th-crown-e-0', pts: [[4, 6.66, -19], [4, 6.66, -13]] },
    { name: 'th-crown-s0', pts: [[-4, 6.66, -13], [-1.2, 6.66, -13]] },
    { name: 'th-crown-s1', pts: [[1.2, 6.66, -13], [4, 6.66, -13]] },
    { name: 'th-bridge0-a', pts: [[-4.71, 3.86, 7.49], [-2.66, 3.86, 6.26], [-0.48, 3.86, 5.47], [1.12, 3.86, 4.27], [2.79, 3.86, 3.02], [4.47, 3.86, 1.77], [6.14, 3.86, 0.52]] },
    { name: 'th-bridge0-b', pts: [[-4.09, 3.86, 8.51], [-2.14, 3.86, 7.34], [0.08, 3.86, 6.53], [1.83, 3.86, 5.23], [3.51, 3.86, 3.98], [5.18, 3.86, 2.73], [6.86, 3.86, 1.48]] },
    { name: 'th-bridge1-a', pts: [[4.49, 5.26, -7.29], [3.29, 5.26, -9.29], [2.09, 5.26, -11.18]] },
    { name: 'th-bridge1-b', pts: [[5.51, 5.26, -7.91], [4.31, 5.26, -9.91], [3.11, 5.26, -11.82]] },
  ]),
  snowville: Object.freeze([
    { name: 'sv-eave-baker', pts: [[7.51, 2.92, -1.17], [9.33, 2.92, 4.76]] },
    { name: 'sv-eave-west1', pts: [[-12.9, 2.68, 15.71], [-14.55, 2.68, 10.77]] },
    { name: 'sv-eave-west2', pts: [[-15.25, 2.68, 6.07], [-14.08, 2.68, 1.01]] },
    { name: 'sv-eave-east1', pts: [[7.63, 2.66, 11.74], [5.86, 2.66, 16.62]] },
    { name: 'sv-eave-north1', pts: [[-11, 2.76, -1.45], [-6.34, 2.76, -4.56]] },
    { name: 'sv-eave-gate1', pts: [[-20.25, 2.76, 23.91], [-19.09, 2.76, 19.25]] },
    { name: 'sv-eave-gate2', pts: [[14, 2.5, 22.41], [15.41, 2.5, 27]] },
    { name: 'sv-swag-1', pts: [[-3, 2.6, 23], [3, 2.53, 20]], sag: 0.3 },
    { name: 'sv-swag-2', pts: [[-3.5, 2.6, 14], [2.5, 2.6, 11]], sag: 0.3 },
    { name: 'sv-swag-3', pts: [[2.5, 2.6, 11], [7, 2.61, 3]], sag: 0.3 },
    { name: 'sv-swag-4', pts: [[-9, 2.6, 5], [-3.5, 2.6, 14]], sag: 0.3 },
    { name: 'sv-arch', pts: [[-2.2, 3.52, 26.5], [2.2, 3.52, 26.5]] },
    { name: 'sv-gate-0', pts: [[18.44, 2.8, -24.55], [16.9, 2.8, -25.67]], step: 0.5 },
    { name: 'sv-gate-1', pts: [[18.3, 3.48, -20.9], [16.84, 3.48, -22.12]], step: 0.5 },
    { name: 'sv-gate-2', pts: [[14.82, 2.92, -20.03], [13.28, 2.92, -21.15]], step: 0.5 },
    { name: 'sv-gate-3', pts: [[14.95, 3.07, -16.42], [13.39, 3.07, -17.5]], step: 0.5 },
    { name: 'sv-gate-4', pts: [[11.72, 2.14, -15.12], [9.96, 2.14, -15.82]], step: 0.5 },
    { name: 'sv-gate-5', pts: [[13.66, 2.27, -12.49], [11.78, 2.27, -12.23]], step: 0.5 },
    { name: 'sv-hearth', pts: [[1, 0.35, 3], [0.75, 0.35, 4.08], [0.06, 0.35, 4.95], [-0.94, 0.35, 5.44], [-2.06, 0.35, 5.44], [-3.06, 0.35, 4.95], [-3.75, 0.35, 4.08], [-4, 0.35, 3], [-3.75, 0.35, 1.92], [-3.06, 0.35, 1.05], [-2.06, 0.35, 0.56], [-0.94, 0.35, 0.56], [0.06, 0.35, 1.05], [0.75, 0.35, 1.92], [1, 0.35, 3]], step: 1.1 },
  ]),
});

// THE REEF (lights-trees): bulbs on the wreck itself (baked from reefwreckplan.js and reefplan.js: the high rail's top, the low rail either side of
// its boarding gap and the cabin's breach, a ring round the mast top, the yard, and one over each lit porthole; [x, y, z] in the Reef's frame; a test
// recomputes them) and a collar of bulbs on each swimming seal. The collar rides the seal: it is drawn at the seal's own pose each frame (the life
// publishes the poses as scene.userData.reefSeals). In the seal's frame the head is +z and the body runs back along -z.
export const REEF_RIGS = Object.freeze({
  wreck: Object.freeze({
    highRail: Object.freeze([[30.6, 4.35, -35.9], [31.4, 4.37, -35.9], [32.2, 4.39, -35.9], [33, 4.41, -35.9], [33.8, 4.43, -35.9], [34.6, 4.44, -35.9], [35.4, 4.46, -35.9], [36.2, 4.47, -35.9], [37, 4.48, -35.9], [37.8, 4.48, -35.9], [38.6, 4.47, -35.9], [39.4, 4.45, -35.9], [40.2, 4.43, -35.9]]),
    lowRail: Object.freeze([[34.1, 1.74, -30.1], [34.7, 1.76, -30.1], [39, 1.92, -30.1], [39.5, 1.94, -30.1], [40, 1.96, -30.1]]),
    mastRing: Object.freeze([[37.7, 7.99, -33.5], [37.58, 7.99, -33.22], [37.3, 7.99, -33.1], [37.02, 7.99, -33.22], [36.9, 7.99, -33.5], [37.02, 7.99, -33.78], [37.3, 7.99, -33.9], [37.58, 7.99, -33.78]]),
    yard: Object.freeze([[37.3, 6.52, -35.17], [37.3, 6.52, -34.5], [37.3, 6.52, -33.83], [37.3, 6.52, -33.17], [37.3, 6.52, -32.5], [37.3, 6.52, -31.83]]),
    portholes: Object.freeze([[30.4, 2.74, -36.1], [32.6, 2.79, -36.1], [35.4, 2.85, -36.1], [37.8, 2.87, -36.1], [39.6, 2.84, -36.1]]),
  }),
  seal: Object.freeze({ z: 0.45, r: 0.27, n: 12, bulbR: 0.045, bellR: 0.07 }),
});

// MORE MENORAHS, DREIDELS AND TABLES, in the places that have a bench, a table or a sill (lights-judaica). One entry per area id, and each
// kind is optional. A spot is { x, z, yaw, lx, ly, lz, s }: the furniture's (or wall's) own frame at (x, z) turned by yaw (a local point lands
// like builder.bench does, (lx cos + lz sin, -lx sin + lz cos)), the local offset lx and lz on it, `ly` the surface's height, `s` the scale.
//   menorahs: Hanukkah window only, the candles by nightOf, like every menorah (never task-gated).
//   dreidels: a small cluster (two dreidels and a stack of gelt) over the whole Winter Lights window; `sp` is its spread in metres.
//   tables:   a small table the decor draws itself where the area has none ({ x, y, z, yaw, w, d, h }: y is the floor under it).
// Benches: builder.bench (seat top 0.54, 1.6 wide, local +z the front). The Fairground's picnic tables (top 0.75, fairparts PICNIC),
// the potting bench (top 0.85), the keeper's cottage window (cottage frame, sill top 7.1 on its south wall), the Old House's parlour side table
// (top 0.62). test/holidaybling.test.js holds the lighthouse and the table spots to the area plans.
export const HOLIDAY_EXTRAS = Object.freeze({
  lighthouse: Object.freeze({ menorahs: Object.freeze([{ x: -33, z: -7, yaw: 0, lx: -0.4, ly: 7.1, lz: 2.6, s: 0.85 }]) }),
  treehouse: Object.freeze({
    tables: Object.freeze([{ x: -11.7, y: 1.4, z: 10.6, yaw: 0, w: 1.3, d: 0.6, h: 0.6 }]),
    menorahs: Object.freeze([{ x: -11.7, z: 10.6, yaw: 0, lx: -0.33, ly: 2.0, lz: 0, s: 0.7 }]),
    dreidels: Object.freeze([{ x: -11.7, z: 10.6, yaw: 0, lx: 0.3, ly: 2.0, lz: 0, s: 1, sp: 0.4 }]),
  }),
  seaside: Object.freeze({
    menorahs: Object.freeze([{ x: 18, z: -18, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 0.8 }]),
    dreidels: Object.freeze([{ x: 18, z: 14, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 1.4, sp: 0.8 }]),
  }),
  docks: Object.freeze({
    menorahs: Object.freeze([{ x: -2.4, z: 8.6, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 0.8 }]),
    dreidels: Object.freeze([{ x: 2.4, z: -8.6, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 1.4, sp: 0.8 }]),
  }),
  greenhouse: Object.freeze({ menorahs: Object.freeze([{ x: 22, z: 14, yaw: 0, lx: -1, ly: 0.85, lz: 0, s: 0.7 }]) }),
  fair: Object.freeze({
    menorahs: Object.freeze([{ x: -20.5, z: 25, yaw: 1.1, lx: 0, ly: 0.75, lz: 0, s: 0.8 }]),
    dreidels: Object.freeze([{ x: -21, z: 14.5, yaw: 0, lx: 0, ly: 0.75, lz: 0, s: 1.3, sp: 0.8 }]),
  }),
  park: Object.freeze({ dreidels: Object.freeze([{ x: -4, z: 14, yaw: 0.7, lx: 0, ly: 0.54, lz: 0.02, s: 1.4, sp: 0.8 }]) }),
  farm: Object.freeze({ dreidels: Object.freeze([{ x: -16, z: 3.6, yaw: Math.PI / 2, lx: 0, ly: 0.54, lz: 0.02, s: 1.4, sp: 0.8 }]) }),
  house: Object.freeze({ dreidels: Object.freeze([{ x: 10.5, z: 7.0, yaw: 0, lx: 0, ly: 0.62, lz: 0.1, s: 1, sp: 0.3 }]) }),
});
