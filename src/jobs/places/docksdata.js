// =============================================================================
// PLACE JOBS, THE DOCKS: WHERE THINGS ARE (task 20). Pure numbers: no THREE, no imports. x east, z south; the Docks' bounds are x +-38, z +-40.
// Read with src/world/docks.js (the layout, the three climb chains A, B and C, the two bridges, the barges) and test/jobsdocks.test.js, which
// walks every point here: reachable on foot from the spawn (0, -34), clear of the colliders, and each height on a real perch.
// =============================================================================

// ---- D1: Old Salty's sardine ---------------------------------------------------------------------------------------
// Old Salty sits on the crane cab's roof (chain C's top perch, y 5.4), a little to the side of where a climbing cat stands.
export const CAB = Object.freeze({ x: -17.0, y: 5.4, z: -13.0 });
export const SALTY = Object.freeze({ x: -16.35, y: 5.46, z: -12.45 });
export const FIRST_CRATE = Object.freeze({ x: -19.6, z: -16.6 }); // chain C's first hop: the sparkle that says where the climb begins
export const SALTY_EDGE = Object.freeze({ x: -17.65, y: 5.46, z: -13.7 }); // the cab roof's south-west edge, above the crates
export const SALTY_PACE = Object.freeze({ x: -17.5, y: 5.46, z: -12.0 });
export const SHED = Object.freeze({ x: 6.5, z: -23.5 }); // the fish-market shed (a low warehouse; gulls wheel over it)
export const YARD = Object.freeze({ x: 6.0, z: -32.0 });
export const MARKET_GOAL = Object.freeze({ x: 11.0, z: -31.5 }); // step 1's spot: far enough from the spawn that it is a walk, not a step // the cobbles south of it, where the fishmonger works
export const MONGER = Object.freeze({ x: 9.6, z: -29.2 });
export const SARDINE_CRATE = Object.freeze({ x: 7.5, z: -28.2 });
export const SARDINE_ITEM = Object.freeze({ x: 6.8, z: -28.7 });
export const STACK = Object.freeze({ x: 6.4, z: -30.4, r: 0.8 }); // a crate stack: hide one
export const BARROW = Object.freeze({ x: 8.4, z: -31.3, r: 0.7 }); // a wheelbarrow: hide two
// Solid footprints (circles, like the area's own colliders) of the yard props while a step has them out: the crate stack's two stacks of crates
// (it stands turned 0.35 rad, crates at +-0.42 along its x), the barrow and the sardine crate. Each leaves the cat room beside it.
export const YARD_COLLIDERS = Object.freeze([
  { x: STACK.x + Math.cos(0.35) * 0.42, z: STACK.z - Math.sin(0.35) * 0.42, r: 0.45 },
  { x: STACK.x - Math.cos(0.35) * 0.42, z: STACK.z + Math.sin(0.35) * 0.42, r: 0.45 },
  { x: BARROW.x, z: BARROW.z, r: 0.5 },
  { x: SARDINE_CRATE.x, z: SARDINE_CRATE.z, r: 0.4 },
].map((c) => Object.freeze(c)));
export const MONGER_YAWS = Object.freeze([-1.7, 1.9]); // guarding the crate and the approach to it, facing the cat coming up from the yard, then looking away
export const D1_RETRY = Object.freeze({ x: 4.2, z: -33.4 });
export const SAFE_SPOT = Object.freeze({ x: 5.0, z: -30.3, r: 0.9 }); // right behind the crate stack as the fishmonger sees it: the hide
export const D1_PATH = Object.freeze([ // chain C, ground to cab (docks.js perches; one hop each)
  { x: -19.6, y: 1.3, z: -16.6 }, { x: -20.2, y: 2.6, z: -14.9 }, { x: -18.4, y: 4.0, z: -13.6 }, { x: -17.0, y: 5.4, z: -13.0 },
]);

// ---- D2: the rat with the key ---------------------------------------------------------------------------------------
// The lamplit alley between warehouses W3 (west) and W2 (east): open x -19 .. -13 at z 16-17. Each hole is set into a wall; its search spot is
// where a cat can stand beside it (the search finds an item within 1.5 m).
// The key rat dashes from the road beside the spawn, over the main bridge, to the alley: the first thing the kid sees.
export const RUNNER_START = Object.freeze({ x: 6, z: -24 });
export const RUNNER_ROUTE = Object.freeze([{ x: 0.5, z: -24 }, { x: 0, z: -8 }, { x: 0, z: 9 }, { x: -12, z: 10.5 }, { x: -16.2, z: 13.2 }]);
export const CAN = Object.freeze({ x: -16.6, z: 14.6 });
export const HOLES = Object.freeze([
  { x: -21.42, z: 11.9, yaw: Math.PI / 2, out: { x: 1, z: 0 }, spot: { x: -20.0, z: 11.4 } }, // W3's east wall, at the alley mouth
  { x: -12.08, z: 16.7, yaw: -Math.PI / 2, out: { x: -1, z: 0 }, spot: { x: -13.0, z: 16.7 } }, // W2's west wall
  { x: -21.42, z: 18.4, yaw: Math.PI / 2, out: { x: 1, z: 0 }, spot: { x: -20.2, z: 18.7 } }, // W3's east wall, at the dark end: the key rat's
]);
// `stop`: it halts there for that many seconds, looking back (the alley mouth, then each end of the plank bridge).
export const RAT_PATH = Object.freeze([ // out of the alley, along the north quay, over the plank bridge (x -24), to the container yard
  { x: -20.7, z: 18.9 }, { x: -18.4, z: 14.2, stop: 2.5 }, { x: -19.2, z: 9.2 }, { x: -22.8, z: 6.8 },
  { x: -24.0, z: 4.0, stop: 2.5 }, { x: -24.0, z: -4.0, stop: 2.5 }, { x: -24.6, z: -6.2 }, { x: -26.4, z: -6.4 },
]);
export const RAT_HIDES = Object.freeze([{ x: -17.4, z: 16.9 }, { x: -19.0, z: 6.8 }, { x: -27.0, z: -8.3 }]); // the alley barrels, the cardboard box, the container's foot
export const CORNER = Object.freeze({ x: -26.4, z: -6.4 }); // the rat sits here, by the container
export const RAT_SPOTS = Object.freeze([CORNER, { x: -26.6, z: -11.4 }, { x: -29.0, z: -4.6 }]); // where it bolts to, round the container's east face
export const BARGE_QUAY = Object.freeze({ x: -15.9, z: -4.4 }); // the south quay's edge, three metres from the barge's cabin door
export const BOX_AT = Object.freeze({ x: -13.4, z: -4.7 }); // where the cosy box turns up
export const D2_RETRY = Object.freeze({ hunt: { x: -23.5, z: -5.5 }, follow: { x: -18.6, z: 15.3 } });

// ---- D3: the kitten on the roof ---------------------------------------------------------------------------------------
export const MOTHER = Object.freeze({ x: 1.5, z: -24.0 }); // on the bridge road, straight ahead of the spawn and close
export const MOTHER_MID = Object.freeze({ x: 0.2, z: -14.5 }); // she walks partway toward the warehouse and looks back
export const MOTHER_END = Object.freeze({ x: -0.2, z: -8.8 }); // she runs to the bridge's south end when the kitten is coming home
export const FOOT = Object.freeze({ x: 16.0, z: 7.6 }); // in front of chain A's crate stack
export const KITTEN_ROOF = Object.freeze({ x: 15.7, y: 5.3, z: 12.0 }); // on W1's parapet, beside the perch the climber lands on
export const KITTEN_LAND = Object.freeze({ x: 15.3, z: 8.4 }); // the foot of the crates, where it waits to be picked up
export const KITTEN_ROUTE = Object.freeze([{ x: 18.0, y: 3.95, z: 10.7 }, { x: 16.5, y: 2.45, z: 9.5, pause: 1.4 }, { x: 15.3, y: 0, z: 8.4 }]);
export const PARAPET = Object.freeze({ x: 17.0, y: 5.3, z: 12.1 }); // chain A's fourth perch
export const D3_RETRY = Object.freeze({ x: 14.9, z: 7.2 });

// ---- the cast ------------------------------------------------------------------------------------------------------------
// Old Salty: a big, scruffy, grey-brown tom (the Maine coon's size and ruff) with a nicked ear and a scratched brow (the cat builder's face scar).
export const SALTY_COAT = Object.freeze({ base: 0x7b6f61, belly: 0xb4a78f, accent: 0x453c33, scale: 1.4, stripes: true, fluffy: true, tufts: true, tailPlume: 1 });
export const SALTY_SCARS = Object.freeze([Object.freeze({ site: 'face', stage: 'full', side: 'l' })]);

// chain A, ground to parapet (docks.js perches): the glowing staircase up the warehouse
export const STAIRS_A = Object.freeze([
  { x: 16.2, y: 1.15, z: 9.2 }, { x: 16.2, y: 2.4, z: 9.2 }, { x: 18.0, y: 3.9, z: 10.4 }, { x: 17.0, y: 5.3, z: 12.1 },
]);

// The quest-giving villager stands at the warehouse crates (the first villager in the Docks' critterSpawns: never moved there). The kitten job walks her MESH to VILLAGER_AWAY
// for its length (an adopted figure, restored when the job is over) so the crates are clear.
export const VILLAGER_HOME = Object.freeze({ x: 14, z: 7 });
export const VILLAGER_AWAY = Object.freeze({ x: 27, z: 6 });
