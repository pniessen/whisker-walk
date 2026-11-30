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
