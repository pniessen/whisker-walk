// =============================================================================
// PLACE JOBS, THE ROOFTOPS: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south, y the height of the roof it stands on.
// The Rooftops' bounds are x -46..46, z -50..46; the spawn (4, 41) is in the back alley, facing north. Read with src/world/roofsplan.js (LEVELS, ROOFS_TRAVERSAL, the blocks)
// and test/jobsroofs.test.js, which holds every number here to the plan's own and floods the walk. No step needs the Long Leap: the whole way is climbs, planks, ridges and drops.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => Object.freeze({ x, y, z });
const list = (/** @type {{ x: number, y: number, z: number }[]} */ ...pts) => Object.freeze(pts.map((p) => Object.freeze(p)));

export const SPAWN = Object.freeze({ x: 4, z: 41 });
// The white guide pigeon waits in the alley, 4.7 m ahead of the spawn (the same spot the flock's own guide waits on). The Rooftops' flock guide sits out on a job walk (the job's one stands in).
export const GUIDE_START = P(5.5, 0, 36.5);

// STEP 1, the first roof: bin lid, then the shed's roof, the way the first-roof tour goes (bin-up, shed-up). She is done when she is on the shed roof.
export const SHED_ROOF = Object.freeze({ x: 14.5, y: 2.0, z: 31.5, r: 2.3 });
export const ROUTE_SHED = list(P(14.5, 0.9, 35.2), P(13.4, 2.0, 30.2));

// STEP 2, the way to the clock tower, perch by perch (never more than 12 m between two). Each is the roof the cat lands on after the move named beside it.
// The guide's path begins where step 1 left it (the shed's far end) and ends on the clock tower's first ring, beside the belfry's climb.
export const TOWER_PATH = list(
  P(13.4, 2.0, 30.2), //                       the shed roof, plank-3's near end 2.6 m east of it
  P(16.0, 3.6, 18.6), //                       over plank-3 (shed -> ext-10)
  P(16.75, 5.1, 14.4), //                      out-10-up: the drainpipe onto the outrigger
  P(17.0, 6.6, 9.6), //                        roofTerrace-up: the back window's sill onto the flat roof
  P(19.9, 8.1, 7.5), //                        stack-20-up: the chimney stack
  P(28.0, 8.1, 7.5), //                        ridge-6: along the ridge
  P(32.5, 9.6, 7.0), //                        cornerShop-up: the corner shop's roof
  P(34.0, 9.6, -2.0),
  P(34.0, 9.6, -10.0),
  P(33.5, 11.1, -16.5), //                     warehouse-up: the warehouse roof
  P(31.0, 11.1, -23.0),
  P(21.0, 11.1, -22.5),
  P(22.5, 12.6, -19.0), //                     tower-1-up: the clock tower's first ring
  P(25.0, 12.6, -20.5), //                     beside belfry-up
);
export const TOWER_FOOT = TOWER_PATH[TOWER_PATH.length - 1];
export const TOWER_RETRY = Object.freeze({ x: 20.6, z: -22.0 }); // warehouse level, by tower-1's climb: where a failed follow puts her back (it never fails; the field is required)

// STEP 3, the belfry (y 14.1): the climb (belfry-up) lands at (26, -19.5); the lost chick sits on the south strip beside it. The guide hops up to the belfry's edge and calls.
export const BELFRY_Y = 14.1;
export const BELFRY_UP = Object.freeze({ from: Object.freeze({ x: 26, z: -20.5 }), to: Object.freeze({ x: 26, z: -19.5 }) });
export const CHICK_START = P(24.3, BELFRY_Y, -19.5);
export const GUIDE_BELFRY = P(27.2, BELFRY_Y, -19.6);
export const STAIR_BELFRY = list(P(26, 12.6, -20.5), P(26, BELFRY_Y, -19.5));

// STEP 4, home: the guide flies on ahead across the warehouse roof (resting on the roof's own peck spots) to the pigeon loft (y 12.6), and the chick follows the cat.
// Home is on the loft's roof, 2.3 m in from its south edge (the loft is x -36..-30, z -48..-43); the cat climbs loft-up (-33, -41.6 -> -33, -43.5) to bring it there.
export const LOFT_Y = 12.6;
export const LOFT_UP = Object.freeze({ from: Object.freeze({ x: -33, z: -41.6 }), to: Object.freeze({ x: -33, z: -43.5 }) });
export const CHICK_HOME = Object.freeze({ x: -33, z: -45.3 });
export const GUIDE_LOFT = P(-35.5, LOFT_Y, -43.6); // one of the loft's own perches
export const ROUTE_HOME = list(
  P(20.5, 11.1, -25.0),
  P(9.0, 11.1, -25.5),
  P(1.0, 11.1, -28.0),
  P(-7.0, 11.1, -30.5),
  P(-14.5, 11.1, -33.0),
  P(-21.5, 11.1, -38.5),
  P(-26.0, 11.1, -39.5),
  P(-31.0, 11.1, -40.5), //                    the loft's foot, a hop from loft-up
  GUIDE_LOFT,
);
export const HOME_RETRY = Object.freeze({ x: -14.5, z: -33.0 });

// ---- roofs-kite (the snagged kite) ----------------------------------------------------------------------------------------
// The kite is caught on the chimney stack at x 10 (disc r 0.6 at the ridge, y 8.1). The way up: the outrigger's back window onto the flat roof terrace (roofTerrace-up),
// the stack at x 20 (stack-20-up), along ridge-5. The gust blows it downwind (west) along ridge-4 to the stack at x 5, where it stays; from there a drop to the flat house,
// whose front eave (z 3) looks down to the pavement.
export const KITE_STACK = P(10, 8.1, 7.5);
// noticed from up on the roof terrace (from below the stack is behind a wall); step 1 then takes her up onto the ridge
export const KITE_NOTICE = Object.freeze({ x: 17, z: 10.4 });
export const KITE_LISTEN = Object.freeze({ x: 19.9, z: 7.6, r: 1.6 });
export const KITE_REACH = Object.freeze({ x: 10.8, z: 7.5, y: 8.1, r: 1.5 });
export const KITE_RETRY = Object.freeze({ x: 17, z: 10.4 });
export const KITE_STAIRS = list(P(16.75, 5.1, 15.4), P(17, 6.6, 11.2), P(19.9, 8.1, 7.6));
export const KITE_RUN = list(P(10, 8.1, 7.5), P(8.4, 8.1, 7.5), P(6.8, 8.1, 7.5), P(5, 8.1, 7.5)); // the gusts' hops, the last on the stack
export const EAVE = Object.freeze({ x: 2.5, z: 3.7, y: 6.6, r: 1.3 });
export const KITE_CHILD = P(2.5, -4, 1.8); // on the pavement below the flat house's front

// ---- roofs-chimneys (follow-the-leader) ------------------------------------------------------------------------------------
export const CHIMNEY_STACKS = list(P(-30, 8.1, 7.5), P(-20, 8.1, 7.5), P(0, 8.1, 7.5));
export const CHIMNEY_ORDER = Object.freeze([1, 0, 2]);
export const CHIMNEY_LISTEN = Object.freeze({ x: -20, z: 7.5, r: 3 });
export const WARM_STACK = P(-10, 8.1, 7.5); // ROOFS_DISCOVERIES.chimney
export const LEADER_PATH = list(P(0, 8.1, 7.5), P(-3.4, 8.1, 7.5), P(-6.8, 8.1, 7.5), P(-10, 8.1, 7.5));
export const LEADER_RETRY = Object.freeze({ x: 2.5, z: 7.5 });

// ---- roofs-long-leap (the Long Leap job; docs/superpowers/specs/2026-12-09-long-leap-job-design.md) ------------------------------
// The thimble lies on the lantern roof, across the long-lantern gap from the tank's rim; the guide pigeon leads her down the warehouse and west over the three side-return leaps
// to the Long Leap course's start on ext-7, where the trial's own marker waits. Nothing here needs the skill until the trial's finale. The numbers are roofsplan.js's (the tank, the lantern, ext-k).
export const THIMBLE = P(-19, 12.6, -34); // the lantern roof's middle (roofsplan.js place('lantern'))
export const LL_RIM = Object.freeze({ x: -25, y: 12.6, z: -34, r: 1.4 }); // the tank's rim: the take-off of long-lantern
export const LL_NOTICE = Object.freeze({ x: -26, z: -29.8 }); // on the warehouse roof at the tank's foot, in front of its crate climb: the lantern roof is in view and the take-off's own spot is not a notice zone
export const LL_GUIDE_START = P(-12.5, 11.1, -33.5); // the warehouse roof, east of the lantern: the pigeon flies in over the lantern roof from here
export const LL_DROP = P(-19.8, 12.6, -35.2); // where it lands on the lantern roof to let the thimble fall
export const LL_PERCH = P(-26.3, 12.6, -32.9); // then it flies back over the gap to the tank's rim
// The way down and west, perch by perch (never more than 12 m between two): off the tank, over the warehouse (clear of the clock tower's rings), the way the pigeon job goes down
// to the back extensions, then the three side-return leaps west (return-9-west, return-8-west, return-7-west) to ext-7, the trial's start.
export const LL_PATH = list(
  LL_PERCH,
  P(-26, 11.1, -30.5), //                      the tank's crate climb (tank-down), onto the warehouse roof
  P(-15, 11.1, -28),
  P(-4, 11.1, -26),
  P(7, 11.1, -24.5),
  P(18, 11.1, -23.5),
  P(24.5, 11.1, -23.2),
  P(31, 11.1, -23),
  P(33.5, 11.1, -16.5), //                     warehouse-down, onto the corner shop
  P(34, 9.6, -10),
  P(34, 9.6, -2),
  P(32.5, 9.6, 7), //                          cornerShop-down, onto the ridge's end
  P(28, 8.1, 7.5),
  P(19.9, 8.1, 7.5),
  P(17, 6.6, 9.6), //                          stack-20-down, onto the flat roof
  P(16.75, 5.1, 14.4), //                      roofTerrace-down, onto the outrigger
  P(16, 3.6, 18.6), //                         out-10-down, onto ext-10
  P(15.4, 3.6, 18),
  P(13.1, 3.6, 18), //                         return-9-west
  P(10.4, 3.6, 18),
  P(8.1, 3.6, 18), //                          return-8-west
  P(5.4, 3.6, 18),
  P(3.1, 3.6, 18), //                          return-7-west
  P(1.75, 3.6, 18), //                         ext-7: the trial's start
);
export const LL_START = LL_PATH[LL_PATH.length - 1]; // the Long Leap course's start (src/trials/longleap-roofs.js)
