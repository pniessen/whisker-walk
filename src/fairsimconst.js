// =============================================================================
// THE FAIRGROUND'S RIDES, AS NUMBERS (docs/superpowers/specs/2026-11-18-fairground-design.md,
// step 2). Where every ride is at a given time, which seat a jump reaches, and
// where a cat that gets off comes down. No THREE, no Math.random, no clock of
// its own: src/fairlive.js hands it the time and draws what it says.
//
// THE CLOCK. Every ride is a pure function of one number, T, in seconds:
// setTime(T) puts every seat where it is at T, and the same T gives the same
// fair on any device. (fairlive.js feeds it the time of day, so two devices
// agree with no messages.) Nothing accumulates from frame to frame.
//
// A SEAT is a perch record (src/climbing.js's shape: x, z, y, kind) that this
// file moves. While the walk's session.perched is one, fairlive.js carries
// the cat on it, as src/farmanimals.js carries her on a cow's back. Seats are
// NOT in the area's `perches`: which seat a jump reaches is jumpTarget's rule
// here, because a ride's rules are its own (a horse only from the platform, a
// coaster car only while the train is slow).
//
// NOTHING HERE CAN HOLD HER. Every seat has a way off at every moment
// (dismountSpot: free ground inside the bounds, clear of colliders, water and
// everything a ride sweeps over), except the helter-skelter's slide, which is
// over in a few seconds and ends on its mat.
// =============================================================================

export const TAU = Math.PI * 2;
export const frac = (x) => x - Math.floor(x);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// player.js's CAT_RADIUS (not imported: player.js loads THREE).
export const CAT_RADIUS = 0.35;

export const RIDE_IDS = Object.freeze(['mgr', 'wheel', 'cups', 'slide', 'coaster', 'boat']);

export const RIDE = Object.freeze({
  // ---- the merry-go-round ----
  MGR_TURN: 13,        // seconds for one turn of the platform
  MGR_BOB: 3.25,       // seconds for a horse to rise and fall (a quarter of a turn)
  MGR_DRUM: 4,         // seconds for one turn of the music box's drum
  MGR_DECK_R: 4.1,     // where the cat stands on the platform: outside the outer horses, inside the rim
  MGR_DECK_SPOTS: 16,  // close enough together that one is always in reach of a cat beside the ride
  // A jump's reach, in metres. From the ground she reaches the platform; a
  // horse is reached from the platform or from another horse. The platform's
  // reach is measured out from the ring of standing places (MGR_DECK_R), so
  // it is the same wherever the ride has turned to: a cat up to about 1.3 m
  // short of where the plinth stops her gets on, at every moment, onto the
  // standing place nearest her. (It was 1.6 to the nearest standing place,
  // which reached only from the last half metre: fair-jumps, 2026-11-20.)
  REACH_DECK: 2.3,
  REACH_HORSE: 2.75,
  // A hop to a seat ahead (the way the ride turns) is preferred by this much,
  // so hopping again and again works round the ride instead of to and fro.
  AHEAD: 0.6,
  // ---- the big wheel ----
  WHEEL_TURN: 56,      // seconds for one turn: slow enough to hop in as a gondola comes by
  // From the boarding deck (or the ground beside it) into the gondola passing
  // the bottom, and between the gondola at the top and the lookout: straight-
  // line distances, so a gondola is in reach only while it is passing.
  REACH_GONDOLA: 2.3,
  REACH_LOOKOUT: 3.0,
  GONDOLA_STEP_UP: 1.3, // a gondola higher above her than this has gone by
  // ---- the teacups ----
  CUPS_TURN: 18,       // seconds for one turn of the floor
  CUPS_SPIN: 4.5,      // seconds for one turn of a cup ON the floor, the other way (so 6 s a turn as the world sees it)
  REACH_CUP: 2.6,      // from the ground beside the ride into a cup passing the edge
  WOBBLE_TIME: 3,      // seconds of a sway in her walk after she gets out
  // ---- the helter-skelter ----
  SLIDE_TIME: 4.6,     // seconds from the gallery to the mat
  MAT_AHEAD: 0.78,     // the mat's middle, this far beyond the end of the chute (world/fairrides.js lays it there)
  MAT_Y: 0.1,          // the mat's top
  SLIDE_SWEEP: 0.9,    // nobody lands this near the low end of the chute
  // ---- the caterpillar coaster ----
  // The train stands 12 s (it was 6 until 2026-11-20: a child who had just
  // missed it waited too long for the next); the run round the track is the
  // same 40 s as before, so the lap is 52.
  COASTER_LAP: 52,     // seconds from leaving the station to leaving it again
  COASTER_WAIT: 12,    // of which the train stands in the station this long
  CLOCK_JUMP: 5,       // seconds: a bigger step than this in the clock is not a frame
  COASTER_GO: 0.4,     // ...unless she sits down in it: then it leaves this long after (see departNow)
  COASTER_LIFT: 2.3,   // m/s up the hill, clanking
  COASTER_G: 3.4,      // how much of the hill's height comes back as speed (a real coaster's is 9.8)
  COASTER_TOP: 7.0,    // m/s, the fastest it is ever asked to go: about a cat's own run and a bit
  COASTER_PUSH: 2.0,   // m/s2, the most it speeds up...
  COASTER_BRAKE: 2.0,  // ...and the most it slows down
  REACH_CAR: 2.9,      // from the platform, or the ground beside the track, into a car
  REACH_PLATFORM: 4.5, // from any car of the standing train out onto the platform (the head car is furthest)
  CAR_STEP_UP: 1.6,
  BOARD_SPEED: 3.0,    // she can hop in while the train stands or goes slower than this
  PLATFORM_SPEED: 0.6, // and out onto the platform only while it is as good as stopped
  TRACK_SWEEP: 1.3,    // nobody lands this near the track's centre line
  // The station's plaza side: the ground in front of the deck as far out as
  // the foot of its steps (this far west of the deck's edge), the steps and
  // the platform. While the train can be boarded, a jump from anywhere there
  // puts her in the car nearest her, one press, as a child expects.
  STATION_FRONT: 2.0,
  // ...but no further than this (flat): from the foot of the steps to the end
  // car of a standing train, and never down the line to a train coming in or
  // leaving, however slowly.
  STATION_CAR: 5.8,
  // the camera that follows the train: behind and above, eased
  CHASE_BACK: 5.4, CHASE_UP: 2.7, CHASE_TURN: 0.7, CHASE_MOVE: 0.3, CHASE_LOOK: 0.15,
  // ---- the Viking boat ----
  // One lap: still for BOAT_WAIT (the time to climb aboard), the swing builds over
  // BOAT_UP, holds for BOAT_HOLD, and settles over BOAT_DOWN. Gentle on purpose.
  BOAT_WAIT: 6, BOAT_UP: 7, BOAT_HOLD: 9, BOAT_DOWN: 7,
  BOAT_PERIOD: 4.8,    // seconds for one full swing there and back
  BOAT_AMP: 0.5,       // radians at the top of the ride (about 29 degrees)
  BOAT_AMP_SMALL: 0.2, // and with reduced motion
  BOAT_CALM: 0.06,     // she can climb aboard while the swing is under this much of its height
  BOAT_EARS: 0.8,      // ears go back past this much of the reach of the swing
  BOAT_ZONE_X: 3.6, BOAT_ZONE_Z: 4.6, // from this far round the stage, a jump boards
  BOAT_SWEEP_X: 2.8, BOAT_SWEEP_Z: 5.1, // nobody lands this near the path of the hull
  // ---- the jump and the paw ----
  // How much further a JUMP reaches than the paw's 'up' says (src/game/tips.js
  // asks with none). The paw is redrawn four times a second and a seat keeps
  // moving, so a jump pressed the moment the paw said 'up' still finds the
  // seat it promised: at the fastest boardable seat (a slowing train, 3 m/s)
  // a quarter of a second is 0.75 m, and every seat here is reached by its
  // nearest point, which moves less.
  JUMP_SLACK: 0.6,
  // ---- getting off ----
  LAND_MARGIN: 0.1,    // clear of every collider by the cat's radius and this
  BOUNDS_MARGIN: 0.5,
  WATER_MARGIN: 0.4,
});

// A seat is a perch record: x, z, y are where the cat's paws are; `fair`
// marks it ours; `pose` is how she is drawn on it (game/avatar.js): sitting
// up, however long she stays (on a cow's back she would curl up and nap; on a
// ride she is wide awake).
export function makeSeat(id, rideId, seatKind, index, more) {
  return { id, rideId, seatKind, index, x: 0, y: 0, z: 0, yaw: 0, kind: 'prop', ride: 'fair', fair: true, pose: 'perch', ...more };
}

// The angles of the search for a landing spot: straight on first, then
// alternately either side, round to straight back.
export const FAN = (() => {
  const out = [0];
  for (let k = 1; k <= 8; k++) { out.push((k * TAU) / 16); if (k < 8) out.push((-k * TAU) / 16); }
  return Object.freeze(out);
})();
export const FAN_AHEAD = 7; // the first seven: straight on, and up to 67.5 degrees either side
