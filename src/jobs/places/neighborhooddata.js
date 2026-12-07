// The Neighbourhood's job (hood seed): where things are. Plain numbers, no THREE. Every point was checked against src/world/neighborhood.js (the spawn at (0, 45) faces -z, up the main street).
// The bird feeder is the job's own little prop (the area has none: its feeder-raid moment points inside a house); the mailbox, the crate stack and the billboard are the area's.

export const FEEDER = Object.freeze({ x: -4.4, z: 38.5 }); // a post on the verge, 7 m up the street from the spawn, left of the road
export const FEEDER_STAND = Object.freeze({ x: -4.4, z: 37.3 }); // where the bag is put down: the foot of the post, the cat's side
export const FEEDER_COLLIDER = Object.freeze({ x: FEEDER.x, z: FEEDER.z, r: 0.3 });
export const SQUIRREL_START = Object.freeze({ x: -2, z: 38.5 }); // at the road's edge, 2.4 m right of the feeder as the spawn sees it (not behind it), holding the bag, facing the spawn
export const LISTEN = Object.freeze({ x: -4.4, z: 37.2, r: 3.4 }); // closing to here wakes the squirrel (its wake range is 4.5 m)

// The squirrel's run, on the ground, down the west verge (clear of the lots' colliders at x -12, the blue car at (-4, 20), the porch roof at (-9, 17.5) and the billboard at (7, -14))
// to the north foot of the billboard's crates. (The crates stand in the corner of the house at (12, -15)'s collider, so the cat reaches them only from the north side.)
// A point with `stop` is where it halts and looks back until she catches up.
export const RUN = Object.freeze([
  { x: -2, z: 38.5 },
  { x: -2.9, z: 36 },
  { x: -6.4, z: 32.5 },
  { x: -6.4, z: 24 },
  { x: -6.4, z: 12, stop: 1.5 },
  { x: -6.0, z: 0 },
  { x: -5.0, z: -10.5, stop: 1.2 },
  { x: 2.0, z: -10.2 },
  { x: 9.0, z: -11.4 },
]);
export const RUN_HIDES = Object.freeze([{ x: -8, z: 8 }, { x: -4, z: -12 }, { x: -6.4, z: 24 }]); // the tree at (-8, 8), the bush at (-4, -12), and a bend
export const FOOT = Object.freeze({ x: 9.0, z: -11.4 }); // the run's end, 2.6 m from the crates at (9.4, -14)
export const RETRY_FOLLOW = Object.freeze({ x: -1.5, z: 41 });

// The billboard chain (neighborhood.js perches): ground -> crate top y 1.1 -> crate top y 2.0 -> the lookout at (7, -14) y 3.3. The squirrel sits on the board's north post top (7, -12.3), y 3.3,
// the end of the board nearest the cat as she comes up the street, so it is in the picture (the board's top edge, y 4.2, is out of frame from the crate foot).
export const LOOKOUT = Object.freeze({ x: 7, z: -14, y: 3.3, r: 2 });
export const CLIMB = Object.freeze([{ x: 9.4, y: 1.1, z: -13.6 }, { x: 9.4, y: 2.0, z: -14.4 }, { x: 8.2, y: 2.8, z: -13.2 }, { x: 7.0, y: 3.3, z: -12.3 }]);
export const STAIRS = Object.freeze([{ x: 9.4, y: 1.1, z: -14 }, { x: 9.4, y: 2.0, z: -14 }, { x: 7, y: 3.3, z: -14 }]); // the chain the cat climbs (the glowing steps)
export const SQUIRREL_TOP = CLIMB[3];
export const RETRY_REACH = Object.freeze({ x: 11.2, z: -10.2 });
export const BAG_AT = Object.freeze({ x: 10.0, z: -11.0 }); // where the squirrel tosses the bag: the ground by the crates
export const SQUIRREL_AWAY = Object.freeze([{ x: 9.4, y: 2.0, z: -14.4 }, { x: 9.4, y: 1.1, z: -13.6 }, { x: 11.6, y: 0, z: -10.2 }, { x: 19, y: 0, z: -8.6 }, { x: 20, z: -8 }]); // down the crates, then off to the tree at (20, -8)

// =============================================================================
// Job set B2, batch A: THE DOG YARD AND THE GATE (neighborhood-glasses, neighborhood-gate). Plain numbers; test/jobsbatcha.test.js walks every one of them on the real Neighbourhood.
// =============================================================================
const PT = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- the glasses: Grandpa on the pavement by the yard's west fence, the glasses on the lawn, the world's yard dog dozing by his kennel ----------------------------------
export const YARD = Object.freeze({ x: 22, z: -24, r: 4, kennel: PT(20.3, -26.3) }); // propsets.js dogYard
// Where the world's dog lies (yarddog.js: 1 m from the kennel toward the middle of the lawn) and the way it faces there.
const KENNEL_TO_MIDDLE = Math.hypot(YARD.x - YARD.kennel.x, YARD.z - YARD.kennel.z);
export const DOG_AT = PT(YARD.kennel.x + ((YARD.x - YARD.kennel.x) / KENNEL_TO_MIDDLE), YARD.kennel.z + ((YARD.z - YARD.kennel.z) / KENNEL_TO_MIDDLE));
export const GRANDPA = PT(15.5, -22); // the pavement outside the west fence (x 18), holding up his empty hands
export const GLASSES_AT = PT(22.8, -23); // on the lawn, 3.1 m from the dog (the premise said (23.5, -22.5), 4 m: just outside a stalking cat's 4.2 m reach, so a rush was the only way to be seen)
export const LISTEN_GLASSES = Object.freeze({ x: 14.4, z: -21.5, r: 1.6 }); // west of Grandpa, 7.6 m from the dog: out of his reach (7 m) while he looks west
export const SNEAK_START = PT(22, -17.5); // the yard's open south side, out of the dog's reach (7 m)
export const SNEAK_GLASSES = Object.freeze({ x: GLASSES_AT.x, z: GLASSES_AT.z, r: 0.9 });
// The dog's two looks (the watcher's yaw is atan2(dx, dz)): south, along the lawn to where she comes from (he is awake, one eye open), and west, toward Grandpa and the fence (his head down, asleep).
export const DOG_LOOKS = Object.freeze([Math.atan2(SNEAK_START.x - DOG_AT.x, SNEAK_START.z - DOG_AT.z), Math.atan2(SNEAK_START.x - DOG_AT.x, SNEAK_START.z - DOG_AT.z) - Math.PI / 2]);
export const FENCE_TOP = Object.freeze({ x: 18, z: -24, y: 0.85 }); // the yard's west fence-top perch (neighborhood.js perches): the way out over the fence, an easy way
export const FENCE_RETRY = PT(19.8, -21.2); // on the lawn's south-west, away from the dog's nap
export const FENCE_WHERE = Object.freeze({ x: FENCE_TOP.x, z: FENCE_TOP.z, y: FENCE_TOP.y, r: 1.3 });
export const GRANDPA_FEET = Object.freeze({ x: 16.4, z: -22.4, r: 1.5 });

// ---- the gate: the boy outside the west front fence's gate with the cat flap, the key in the yard of the house at (-12, 15) ------------------------------------
export const FLAP = PT(-9, 11); // propsets.js neighborhood-flap-1 (the opening runs along z; the way through runs along x)
export const BOY = PT(-7.5, 11);
export const KEY_AT = PT(-10.9, 10.2); // (the premise said (-10.4, 12.5): that is inside the 3.4 m lot collider of the house at (-12, 15); the yard the flap opens on is the strip by the gate)
export const LISTEN_GATE = Object.freeze({ x: -6.6, z: 11, r: 2.4 });
export const INSIDE = Object.freeze({ x: -10.3, z: 11, r: 1.1 }); // just through the flap
export const GATE_RETRY = PT(-6.2, 9.4);
export const BOY_HAND = Object.freeze({ x: -7.9, z: 11, r: 1.5 });
