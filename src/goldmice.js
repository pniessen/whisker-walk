import * as THREE from 'three';
import { litMaterial } from './render/materials.js';
import { FLAT_GROUND } from './ground.js';

export const MOUSE_REACH = 3; // metres: E by a golden mouse answers this near (catching it by walking in is 1.0; cuetakes.js offer)

// Forty-two hidden golden mice: three in each of thirteen areas, and three more on
// the island in the Pines' lake, which is part of the Pines walk. Placed at parkour
// destinations using the perch coordinates that actually ship in
// src/world/*.js (see task-4.2-report.md for the chain math) rather than the v11 spec's
// original coordinates, which Task 4.2 moved. Per area: two mice sit on
// real perch chain steps (reachable only by climbing), one sits hidden at
// ground level among props, off the main paths.
export const GOLD_MICE = {
  neighborhood: [
    // top of the rooftop chain — "king of the roof" ridge perch
    { id: 'gm-neigh-1', x: -11.5, z: 15.5, y: 4.1 },
    // top of the billboard crate-stack chain — "billboard lookout"
    { id: 'gm-neigh-2', x: 7, z: -14, y: 3.3 },
    // hidden at ground level behind the cardboard box at (-18, 8)
    { id: 'gm-neigh-3', x: -18.5, z: 8.4, y: 0 },
    // on the nest post over the garden shed, the Spring Paws trial's keyed perch (src/world/neighborhood.js, 4.7 m up: one Spring Paws spring from the shed)
    { id: 'gm-neigh-4', x: 26.2, z: 2.8, y: 4.7 },
  ],
  park: [
    // first step of the oak chain — the bench
    { id: 'gm-park-1', x: 3, z: 26, y: 0.58 },
    // top of the oak chain — "oak branch lookout": ground -> bench 0.58 ->
    // branch 2.1. Out on the oak's low limb, 0.6 m from the trunk on the far
    // side from the bench, under the canopy: at the perch's own (4.5, 27.3) it
    // sat inside the trunk and the canopy, hidden from every side. A cat on
    // the branch perch is 0.6 m away and 0.7 m above it, inside checkFind's
    // 1.0 / 0.9; the bench (2.6 m off) and the grass (1.4 m under) are not.
    { id: 'gm-park-2', x: 4.95, z: 27.69, y: 1.4 },
    // hidden at ground level among the bushes at (-35, -20)
    { id: 'gm-park-3', x: -35.3, z: -20.4, y: 0 },
    // on the drey seat, the Sure Claws trial's keyed perch (src/world/park.js, 2.9 m up across the longer reach)
    { id: 'gm-park-4', x: 9.9, z: 27.9, y: 2.9 },
    // at the squirrels' acorn stash by the fountain, the finish of the Long Zoomies race (src/trials/courses/park.js finale)
    { id: 'gm-park-5', x: 3.3, z: 23.4, y: 0 },
  ],
  seaside: [
    // first step of the dune chain — "overlook boulder"
    { id: 'gm-sea-1', x: -28, z: 18, y: 0.72 },
    // top of the dune chain — "dune ledge"
    { id: 'gm-sea-2', x: -29, z: 19, y: 1.9 },
    // hidden at ground level among the rocks at (-32, -10)
    { id: 'gm-sea-3', x: -32.3, z: -10.4, y: 0 },
    // by the seal's rock in the deep water, past the shallows: the Sea Legs trial's swim (src/trials/courses/seaside.js SWIM_GOAL)
    { id: 'gm-sea-4', x: 29.5, z: 4.2, y: 0 },
  ],
  // v18 Task 2.6 — The Old Docks. Same discipline the note at the top of this
  // file records: these three were placed AFTER src/world/docks.js's perch
  // array existed, by reading the shipped coordinates off it, not authored
  // from a sketch and fixed up later. Every number below appears verbatim in
  // that file's `perches`, and test/climbing.test.js BFSes the real array to
  // prove the hop counts.
  //
  // None of the three is in or across the canal: the Docks stays fully
  // playable WITHOUT Sea Legs (see docks.js's header). Sea Legs shipped in the
  // v19 collider wave, but the invariant is unchanged and still load-bearing —
  // the ability is a shortcut, never a key, so no golden mouse may sit behind
  // water.
  docks: [
    // top of the warehouse roof chain — "the high roof tank", y 6.2, the
    // highest standable point in the game and five hops from the ground
    // (crate -> crate top -> fire-escape landing -> parapet -> tank).
    { id: 'gm-docks-1', x: 18.6, z: 13.6, y: 6.2 },
    // top of the dock crane chain — "crane cab", four hops
    // (crate -> container -> crane deck -> cab roof).
    { id: 'gm-docks-2', x: -17.0, z: -13.0, y: 5.4 },
    // hidden at ground level in the dark alley between the two west
    // warehouses, among the barrels and the crate at (-15.6, 16.6). Nothing
    // there carries a collider, so the cat can walk right up to it.
    { id: 'gm-docks-3', x: -16.4, z: 17.6, y: 0 },
  ],
  // The Woods. The two climbing mice sit on the two chain tops in
  // src/world/woods.js's `perches`, at the same numbers, and none is across
  // the river except over a dry deck (Sea Legs is a shortcut, never a key).
  // woods.js keeps every tree and fern off all three.
  woods: [
    // top of the Great Oak chain: ground -> mossy boulder 0.72 -> branch 2.1.
    // Out on the branch, 0.75 m west of the perch at the trunk (9.6, 21.4):
    // at the trunk's own centre it would sit inside the trunk and the canopy,
    // hidden from every side. Here it faces the boulder and the scenic, and a
    // cat on the branch perch is still inside checkFind's 1.0 m.
    { id: 'gm-woods-1', x: 8.85, z: 21.4, y: 2.1 },
    // top of the Lookout Rocks chain on the lakeshore: rock 0.72 -> rock 1.9
    { id: 'gm-woods-2', x: -23, z: -27, y: 1.9 },
    // hidden at ground level among the three bushes round (-38, 30)
    { id: 'gm-woods-3', x: -38, z: 30, y: 0 },
  ],
  // The River and Marshes, the same shape as the Woods. The two climbing mice
  // sit on the two chain tops in src/world/river.js's `perches`, and none is
  // across the river except over a dry deck.
  river: [
    // top of the Old Willow chain: ground -> mossy boulder 0.72 -> branch 2.1.
    // Out on the limb, 0.75 m west of the perch at the trunk (-12.4, -23.1),
    // clear of the trunk and under the crown, for the same reason as the oak's.
    { id: 'gm-river-1', x: -13.15, z: -23.1, y: 2.1 },
    // top of the Sun-warmed Rocks chain: rock 0.72 -> rock 1.9
    { id: 'gm-river-2', x: 33, z: -27, y: 1.9 },
    // hidden at ground level among the three bushes round (-32, 40)
    { id: 'gm-river-3', x: -32, z: 40, y: 0 },
  ],
  // The Moor, the same shape again. The two climbing mice sit on the two chain
  // tops in src/world/moor.js's `perches`, and none is across the river except
  // over a dry deck.
  moor: [
    // top of the High Tor chain: ground -> grey boulder 0.72 -> tor pillar 1.9
    { id: 'gm-moor-1', x: -19, z: -35, y: 1.9 },
    // top of the Old Hawthorn chain: ground -> grey boulder 0.72 -> branch 2.1.
    // Out on the limb, 0.75 m west of the perch at the trunk (-2, 38), clear of
    // the trunk and in sight of the chase camera, as the Woods' oak mouse is.
    { id: 'gm-moor-2', x: -2.75, z: 38, y: 2.1 },
    // hidden at ground level among the three bushes round (-38, -42)
    { id: 'gm-moor-3', x: -38, z: -42, y: 0 },
  ],
  // The Pines and Swamp, the same shape again. The two climbing mice sit on
  // the two chain tops in src/world/pines.js's `perches`; the Frog Stones' is
  // in the deep swamp, reached dry over either of the Black Mire's decks.
  pines: [
    // top of the Lightning Stump chain: ground -> mossy boulder 0.72 -> stump 1.9
    { id: 'gm-pines-1', x: 3, z: -29, y: 1.9 },
    // top of the Frog Stones chain: ground -> mossy boulder 0.72 -> tall stone 1.9
    { id: 'gm-pines-2', x: -38, z: -16, y: 1.9 },
    // hidden at ground level among the three bushes round (30, -42)
    { id: 'gm-pines-3', x: 30, z: -42, y: 0 },
    // The island (src/world/island.js), reached over the bridge: the same
    // shape again, so these belong to the Pines too.
    // top of the Old Ash chain: ground -> mossy boulder 0.72 -> limb 2.1. Out
    // on the limb, 0.3 m past the perch at (28, 29.5), clear of the trunk.
    { id: 'gm-pines-4', x: 28, z: 29.8, y: 2.1 },
    // top of the Watch Rock chain: low rock 0.72 -> watch rock 1.9
    { id: 'gm-pines-5', x: 38, z: 28, y: 1.9 },
    // hidden at ground level among the three bushes round (21.5, 35)
    { id: 'gm-pines-6', x: 21.5, z: 35.2, y: 0 },
  ],
  // The Gorge (src/world/gorge.js). Its y values are heights above the ground
  // under each mouse (part 1, R4): createGoldMice adds the ground. One is
  // deep in a cave, one up a chain, and one in the Pine Highlands' bed of
  // needles, the reward for the hanging bridge or the scramble (it was in the
  // Lookout den until 2026-12-06; the id is the same).
  gorge: [
    // at the back of the Echo Cave's chamber, on the floor (ground 0)
    { id: 'gm-gorge-1', x: -29.5, z: 33.5, y: 0 },
    // top of the Summit Rock chain, on the clifftop (ground 12): boulder 0.72 -> pillar 1.9
    { id: 'gm-gorge-2', x: 25, z: -24, y: 1.9 },
    // at the edge of the bed of pine needles on the Pine Highlands (ground 9)
    { id: 'gm-gorge-3', x: -32.4, z: -40.5, y: 0 },
  ],
  // Appletree Farm (src/world/farm.js), the same shape as the street areas: two
  // on the tops of perch chains, at the perches' own numbers, and one hidden
  // on the ground. None is in the pond.
  farm: [
    // in the hayloft, four hops up the hay bales and in at the hay door
    { id: 'gm-farm-1', x: 0.3, z: -12.8, y: 3.0 },
    // on the goats' jumping stand in the paddock: rock 0.72 -> stand 1.5
    { id: 'gm-farm-2', x: -30.5, z: -27, y: 1.5 },
    // hidden at ground level between the two vegetable beds
    { id: 'gm-farm-3', x: -24.4, z: 18.9, y: 0 },
    // on the hayloft door's ledge, the end of the Fence Runner run (src/world/farm.js HAY_DOOR_WEST, 3.0 m up, level dashes along the fence line then two climbs)
    { id: 'gm-farm-4', x: -6.5, z: -18, y: 3.0 },
  ],
  // The Fairground (src/world/fair.js FAIR_REGISTRATION.goldMice; test/fair.test.js
  // holds the two lists equal): two on perch chains, one hidden on the ground.
  fair: [
    // at the top of the helter-skelter: five landings up the stairs inside, then the gallery (6 hops)
    { id: 'gm-fair-1', x: -34.65, z: -33.43, y: 7 },
    // on the toffee apple stall's striped roof: counter 0.9 -> roof 2.32 (2 hops)
    { id: 'gm-fair-2', x: -5.7, z: 15.5, y: 2.32 },
    // hidden at ground level between the two tents behind the stalls
    { id: 'gm-fair-3', x: 11.2, z: 20.2, y: 0 },
  ],
  // The Rooftops (src/world/roofsplan.js ROOFS_REGISTRATION.goldMice; test/roofs.test.js
  // holds the two lists equal). `y` is metres above the ground under each mouse,
  // and none needs Long Leap: two up climbs, one hidden low.
  roofs: [
    // on the water tank's lid: one climb up from the warehouse roof, on the tank's west side
    { id: 'gm-roofs-1', x: -26.8, z: -33.6, y: 0 },
    // on the clock tower's lantern stage, a corner below the vane: up the tower's climbs
    { id: 'gm-roofs-2', x: 27.6, z: -15.4, y: 0 },
    // hidden in a back yard, in the nook between bunker-4 and the party wall west of it
    { id: 'gm-roofs-3', x: -14.3, z: 21.7, y: 0 },
    // on the chimney nook, the Tightrope Tail line's far end (src/world/roofsnookplan.js; test/trials.contract.test.js holds the two equal)
    { id: 'gm-roofs-4', x: 28, z: 11.2, y: 0 },
  ],
  // The Market Square (src/world/marketplan.js MARKET_REGISTRATION.goldMice; test/market.test.js
  // holds the two lists equal): one up on an awning, one on a crate stack's top, one hidden low.
  market: [
    // on the cheese stall's awning, by its middle: up its crates (0.95), then onto the awning (2 hops)
    { id: 'gm-market-1', x: 7.29, z: -10.31, y: 2.32 },
    // on the apples on top of stack-e, the east crate stack: one hop off the cobbles
    { id: 'gm-market-2', x: 16.34, z: 12.97, y: 1.04 },
    // hidden low at the foot of the west shop fronts, tucked at the end of the handcart there
    { id: 'gm-market-3', x: -20.5, z: -4.3, y: 0 },
  ],
  // The Old House (src/world/housethings.js HOUSE_GOLD_MICE; test/housethings.test.js
  // holds the two lists equal). `y` is the height over the ground there, so 0 on a ledge.
  house: [
    // on the library's west bookcase, where the corner leap lands her
    { id: 'gm-house-1', x: -13.6, z: 5.6, y: 0 },
    // on the bedroom wardrobe, where the leap from the shelf lands her
    { id: 'gm-house-2', x: -6.8, z: -15.6, y: 0 },
    // on the cellar floor between the barrels and the crates
    { id: 'gm-house-3', x: 27.0, z: -0.7, y: 0 },
    // on the secret wonder room's cat tree, at the crown: three hops up from the floor with no skills
    { id: 'gm-house-4', x: 48.99, z: -11.35, y: 0 },
    // on the east wing's kids' top bunk, one hop up from the lower bunk
    { id: 'gm-house-5', x: 47.35, z: 5.7, y: 0 },
  ],
  // Lighthouse Point (src/world/lighthouseplan.js LIGHTHOUSE_GOLD; test/lighthousegold.test.js holds the two lists
  // equal). `y` is the height over the ground there: none needs Long Leap, Sea Legs or Spring Paws.
  lighthouse: [
    // on the gallery, on the sea side opposite the lamp room's door: the top of the stair
    { id: 'gm-light-1', x: -25.19, z: -18.84, y: 0 },
    // in the sea cave's back nook, behind the lantern, on the floor
    { id: 'gm-light-2', x: -14.6, z: -21.3, y: 0 },
    // on the high pool ledge, one climb up from the pools' west side
    { id: 'gm-light-3', x: 6, z: 12, y: 0.72 },
  ],
  // The Moon (src/world/moonplan.js MOON_GOLD; test/moongold.test.js holds the two lists equal). `y` is the height over the dust.
  // None needs a bound or the cave: the lander's deck (one hop in low gravity), Earthrise Rock's top ledge, the Sample Pit's floor.
  moon: [
    { id: 'gm-moon-1', x: 0, z: 40.6, y: 3 },
    { id: 'gm-moon-2', x: -2, z: -46, y: 3 },
    { id: 'gm-moon-3', x: 30.8, z: -9.6, y: 0 },
    { id: 'gm-moon-4', x: 44, z: 36, y: 3 }, // the Old Relay Station's tower ledge (wing E stub, X0)
  ],
  // The Greenhouse (src/world/greenhouseplan.js GREENHOUSE_GOLD; test/greenhousegold.test.js holds the two equal), none needing a
  // skill: the potting shed's roof (ground -> pot stack -> rain barrel -> roof, three hops), the hall's north-west corner behind
  // the banana plants (on foot), and the fallen willow log by the pond (one hop, 0.8 m). `y` is metres over the ground.
  greenhouse: [
    { id: 'gm-green-1', x: 29.5, z: 17, y: 2.4 },
    { id: 'gm-green-2', x: -11.2, z: -16.9, y: 0 },
    { id: 'gm-green-3', x: -34, z: 20, y: 0.8 },
  ],
  // The Reef (milestone R3: the final spots; src/world/reeffindsplan.js REEF_GOLD holds the same three, test/reefgold.test.js; `y` is metres over the seabed): one on the sand behind
  // the Sunken Boat, and two at float height in bubble columns (1.9 m and 2.0 m: reachable only by floating, floatY inside checkFind's window).
  reef: [
    { id: 'gm-reef-1', x: -36, z: -30, y: 0 },
    { id: 'gm-reef-2', x: 14, z: -4, y: 1.9 },
    { id: 'gm-reef-3', x: 20, z: 6, y: 2.0 },
    // gm-reef-4 is in the Sealab's bunk room (R14, on foot, no skill; src/world/reeflabplan.js BUNK_SPOT); gm-reef-5 is on the galleon cabin's floor since R16
    // (src/world/reeffindsplan.js REEF_GOLD holds the same five): open sand for now.
    { id: 'gm-reef-4', x: 2.4, z: -37.1, y: 0 },
    { id: 'gm-reef-5', x: 31.6, z: -33.4, y: 0 },
  ],
  // The Crystal Cave (milestone C3: the final spots, on the floor and all on foot: under the Rose arch, by the stepping crystal at the pool, behind the Heart; src/world/crystalfindsplan.js CRYSTAL_GOLD holds the same three, test/crystalfinds.test.js; bounds are 72 x 64 m).
  crystal: [
    { id: 'gm-crystal-1', x: -28, z: 4, y: 0 },
    { id: 'gm-crystal-2', x: 14, z: -4, y: 0 },
    { id: 'gm-crystal-3', x: 26, z: -26, y: 0 },
    // wing C stubs (milestone X0; placed in C2): the mushroom grotto's floor (on foot) and the forge's shelf (one hop, within perch reach).
    { id: 'gm-crystal-4', x: 25, z: 12, y: 0 },
    { id: 'gm-crystal-5', x: -25, z: 19.5, y: 1.0 }, // C2: on the forge's stone shelf (src/world/crystalgrottoplan.js SHELF), one hop of 1.0 from the floor
    // second story (C7 placed them): the Echo Deep's hall floor and Tink's nest ledge (lifted one hop of 0.9 in C7), in the south-west pocket the hall will fill
    { id: 'gm-crystal-6', x: -28, z: -26, y: 0 },
    { id: 'gm-crystal-7', x: -31, z: -28, y: 0.9 },
  ],
  // Snowville (milestone V3; src/world/snowvillefindsplan.js SNOWVILLE_GOLD holds the same three, test/snowvillefinds.test.js; bounds 80 x 72 m): on the snow behind the baker's house, in the pond-side stump's
  // hollow, and by the sled hill's rock. The first two are on foot; V5 drew the hill rock (src/world/snowvillewingplan.js HILL_ROCK, 1.0 m, one hop from the snow beside it) and lifted the last onto it. Not in KEEP_OUT (it already holds their places).
  snowville: [
    { id: 'gm-snowville-1', x: 16, z: -1, y: 0 },
    { id: 'gm-snowville-2', x: -26, z: -4, y: 0 },
    { id: 'gm-snowville-3', x: 26, z: -26, y: 1.0 }, // V5: on the hill rock, one hop (y is metres over the snow under it)
  ],
  // The Treehouse village (milestone T3; src/world/treehousefindsplan.js TREEHOUSE_GOLD holds the same three, test/treehousefinds.test.js; bounds 64 x 64 m): on the roots (ground), on the far platform
  // (the deck's own ground, 4.2 m up) and on the crown deck by the bell (5.6 m up), so two are climbed by the flights of stairs (y is metres over the deck under each). Not in KEEP_OUT (it already holds their places).
  treehouse: [
    { id: 'gm-treehouse-1', x: -5.5, z: -2.5, y: 0 },
    { id: 'gm-treehouse-2', x: 6.2, z: -5.6, y: 0 },
    { id: 'gm-treehouse-3', x: 1.4, z: -13.2, y: 0 },
  ],
  // The Jungle lodge (milestone J3; src/world/junglefindsplan.js JUNGLE_GOLD holds the same three, test/junglefinds.test.js; bounds 88 x 76 m): on the veranda boards, under the giant leaf by the river and on the
  // canopy walk's hill: J5 drew the low branch there (src/world/junglewingplan.js BRANCH, 1.0 m, one hop from the ground beside it) and lifted the third onto it. The first two are on foot. Not in KEEP_OUT (it already holds their places).
  jungle: [
    { id: 'gm-jungle-1', x: -3.4, z: 17.2, y: 0 },
    { id: 'gm-jungle-2', x: 6.2, z: -3.8, y: 0 },
    { id: 'gm-jungle-3', x: 26, z: -26, y: 1.0 }, // J5: on the canopy walk's low branch, one hop (y is metres over the ground under it)
  ],
};

export const KNOWN_GOLD = new Set(Object.values(GOLD_MICE).flat().map((m) => m.id));
export const GOLD_TOTAL = KNOWN_GOLD.size; // 76 (the Old House's cat tree crown joined in the wing's M3); 75 (the Old House's top bunk joined in the wing's M2); 74 (the Jungle's three joined in J3; 71 (the Treehouse's three joined in T3; 68 (Snowville's three joined in V3; 65 (the Moon's relay tower stub joined in X0; 64 (the Crystal Cave's two wing C stubs joined in X0; 62 (the Reef's two Sealab/galleon mice joined in R10; 60 was nineteen areas x three, and the island's three; 57 before the Crystal Cave, 54 before the Reef, 51 before the Greenhouse, 48 before the Moon)

// Every golden mouse a player can reach. (Legacy Edition used to leave out the clan territories' mice; it is retired, so
// the counter shows them all. The arguments are kept for the callers; the save's `golden` list is never filtered.)
export function goldForEdition() {
  return new Set(KNOWN_GOLD);
}

// Returns { group, material } rather than just the group: all 3 child
// meshes share this single litMaterial instance, so disposeMouse below
// needs a direct handle on it (not a traverse-and-guess) to dispose it
// exactly once per mouse, matching the fx.js/skylife.js dispose pattern
// instead of leaking it on removal.
function buildMouse() {
  const g = new THREE.Group();
  const mat = litMaterial(0xf2c14e, { emissive: 0x9a7a20 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mat);
  g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 6), mat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.01, 0.14);
  g.add(nose);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.22), mat);
  tail.position.set(0, -0.02, -0.17);
  g.add(tail);
  return { group: g, material: mat };
}

// disposeMouse(mo) — disposes every child mesh's own geometry (the body
// sphere, nose cone, and tail box are each unique) plus the one shared
// material, exactly once. Called only after the group has already been
// removed from the scene (both by remove() below and, at end-of-walk, by
// endWalk's own scene-wide traversal running before session.goldMice.dispose()),
// so nothing here risks a double-dispose of a still-rendered mesh.
function disposeMouse(mo) {
  for (const child of mo.group.children) {
    child.geometry?.dispose();
  }
  mo.material.dispose();
}

// createGoldMice(scene, areaId, foundIds) — spawns every GOLD_MICE[areaId]
// mouse whose id isn't already in foundIds (a Set, e.g.
// new Set(progression.state.golden)). An unknown areaId (or one with no
// entry) spawns nothing rather than throwing, so a den/future area is safe
// to call this with before it gets its own golden mice.
//
// Gorge part 1: `ground` (FLAT_GROUND by default). A mouse's y is metres above
// the ground at its own x, z, so it rests at worldY = ground.y(x, z) + y; on
// flat ground worldY is y itself.
//
// Review S2: `rng` draws each mouse's bob phase (Math.random by default). A
// walk passes a per-walk stream of the gold mice's own (game/walk.js), never
// walkRng; the bob is personal and local, so co-walkers need not agree on it.
export function createGoldMice(scene, areaId, foundIds, { ground = FLAT_GROUND, rng = Math.random } = /** @type {any} */ ({})) {
  const list = /** @type {(ReturnType<typeof buildMouse> & { id: string, x: number, y: number, z: number, worldY: number, phase: number, called?: boolean })[]} */ ([]);
  for (const m of GOLD_MICE[areaId] ?? []) {
    if (foundIds.has(m.id)) continue;
    const { group, material } = buildMouse();
    const worldY = ground.flat ? m.y : ground.y(m.x, m.z) + m.y;
    group.position.set(m.x, worldY, m.z);
    scene.add(group);
    list.push({ id: m.id, x: m.x, y: m.y, z: m.z, worldY, group, material, phase: rng() * Math.PI * 2 });
  }

  // remove(id) — despawns one mouse: pulls it out of the scene, disposes
  // its geometry/material via disposeMouse (the single shared helper —
  // dispose() below routes through this same function per-mouse rather
  // than duplicating the cleanup), then drops it from list.
  function remove(id) {
    const idx = list.findIndex((mo) => mo.id === id);
    if (idx === -1) return;
    scene.remove(list[idx].group);
    disposeMouse(list[idx]);
    list.splice(idx, 1);
  }

  return {
    list,
    update(t) {
      for (const mo of list) {
        mo.group.position.y = mo.worldY + Math.sin(t * 2 + mo.phase) * 0.05;
      }
    },
    // checkFind(catPos, pawsWorldY) → the mouse within 1.0 horizontally and
    // 0.9 vertically of (catPos, pawsWorldY), or null. pawsWorldY is the
    // ground under the cat plus player.perchY (just perchY on flat ground),
    // compared against the mouse's resting worldY (not its bobbing mesh y) so
    // the gate stays stable frame to frame; ground mice on flat ground sit at
    // y 0, which matches player.perchY's default (grounded, unperched) value.
    checkFind(catPos, pawsWorldY) {
      for (const mo of list) {
        const h = Math.hypot(mo.x - catPos.x, mo.z - catPos.z);
        if (h < 1.0 && Math.abs(pawsWorldY - mo.worldY) < 0.9) return mo;
        if (mo.called && h < MOUSE_REACH && Math.abs(pawsWorldY - mo.worldY) < 0.9) return mo; // E by it, a step away (cuetakes.js offer)
        mo.called = false;
      }
      return null;
    },
    // v18 Whisker Sense ('whisker-sense') — the nearest mouse the player has
    // NOT found yet, within maxDist horizontally, as { mouse, dist }, or null.
    //
    // `foundIds` is the LIVE found set (new Set(progression.state.golden)),
    // re-read by the caller each ping rather than captured here. Belt and
    // braces on purpose: createGoldMice already declines to spawn a found
    // mouse and remove() pulls one the moment it is caught, so `list` is
    // unfound-only by construction — but "already-found mice never ping" is
    // the ability's one hard rule, and a rule that holds only because two
    // other code paths happen to be correct is a rule waiting to break. A
    // mouse recorded as found by any route (this walk's catch, a save
    // restored mid-session, a future remote find) is skipped here on its own
    // account.
    //
    // Distance is horizontal only — the same measure checkFind uses — so a
    // mouse on a rooftop still pings from the pavement below it, which is
    // precisely the hint the player needs to know there is something up there.
    nearestUnfound(pos, maxDist, foundIds) {
      /** @type {(typeof list)[number] | null} */ let best = null;
      let bestD = maxDist;
      for (const mo of list) {
        if (foundIds && typeof foundIds.has === 'function' && foundIds.has(mo.id)) continue;
        const d = Math.hypot(mo.x - pos.x, mo.z - pos.z);
        if (d < bestD) {
          bestD = d;
          best = mo;
        }
      }
      return best ? { mouse: best, dist: bestD } : null;
    },
    remove,
    dispose() {
      for (const mo of [...list]) remove(mo.id);
    },
  };
}
