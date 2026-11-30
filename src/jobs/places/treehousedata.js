// =============================================================================
// PLACE JOBS, THE TREEHOUSE VILLAGE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; north is -z; y is the deck's height (ground 0, Crown deck 5.6).
// Read with src/world/treehouseplan.js (the decks, stairs and bridges), treehousefolk.js (the swings) and treehousecritters.js (the owl), and test/jobstreehouse.test.js, which holds every number
// here equal to the world's own and walks every point on foot (the stairs and bridges are real ground: no hop and no skill is needed anywhere on the way).
// =============================================================================
const P = (x, z) => Object.freeze({ x, z });

export const SPAWN = P(0, 25); // the roots, facing north
export const CROWN_Y = 5.6;

// STEP 1: the children are at the swings under the Bookshop deck's front edge (treehousefolk.js KIDS: x 7.3 and 8.6, z 3.55). The job's one kid stands on the ground in front of them, runs a few
// steps toward the cat (22 m away from the spawn), points up at the Bell Tower and runs on to the foot of the Bakery's ladder-stair, where the climb begins, and waits there pointing up; the painted pair sits out.
export const KID_HOME = P(8.4, 5.6);
export const KID_OUT = P(3.2, 15);
export const KID_FOOT = P(-9, 18.2); // south of the ladder-stair's foot (treehouseplan.js STAIRS 'bakery-front' begins at z 15.9)
export const LISTEN_WHERE = Object.freeze({ x: KID_FOOT.x, z: KID_FOOT.z + 2.2, r: 2 }); // she meets the child from the south, from the roots (the stair is behind the child)

// STEP 2: the way up is the Bakery's ladder-stair, the Bakery deck, the landing, the branch walk, the Bookshop deck, the stairs to the far platform and the rope bridge, then the stairs to the Crown deck.
export const KITE_AT = P(-3.15, -17.45); // the kite lies on the Crown deck in the pocket west of the Bell Tower, tail fluttering over the rail
export const STAIR_TOP = P(0.6, -13); // the far-crown flight's top (treehouseplan.js STAIRS 'far-crown')
export const REACH_WHERE = Object.freeze({ x: 0.9, z: -13.7, y: CROWN_Y, r: 1.5 });

// STEP 3: the sleepy owl on her ledge on the Bell Tower's front (treehousecritters.js OWL) turns her head: along the front toward the table, at the stairs' top, and toward the pocket's side.
export const OWL_AT = Object.freeze({ x: 1.05, y: 9.004, z: -15.915 });
export const OWL_REST_YAW = 0.35; // treehousecritters.js OWL.yaw
export const OWL_YAWS = Object.freeze([1.25, 0.25, -0.9]); // away from the pocket, at the stairs' top, along the front toward the pocket
export const HUT = Object.freeze({ x: 0, z: -17.7, r: 1.7 }); // the Bell Tower: she cannot see round it
export const SNEAK_WHERE = Object.freeze({ x: -2.9, z: -17.1, r: 1 });
export const SNEAK_RETRY = P(4.4, -8.6); // the rope bridge's middle where the stairs begin: 8 m from the owl, out of her reach

// STEP 4 and 5: the kite in her mouth, down the way she came (the same stairs and bridges), to the child waiting at the stair's foot.
export const DELIVER = Object.freeze({ x: KID_FOOT.x, z: KID_FOOT.z, r: 2, y: 0 });
