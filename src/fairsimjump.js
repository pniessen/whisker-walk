// What a jump reaches on the fairground (split out of src/fairsim.js, review F).
// Reads the rides' numbers; moves nothing.
import { RIDE, wrap } from './fairsimconst.js';
import { buildMgr, buildWheel, buildCups, buildBoat, buildSlide, buildCoaster } from './fairsimrides.js';

// createJumpTarget({ mgr, wheel, cups, boat, slide, coaster }) → jumpTarget(cat, from, last, slack, taken)
/** @typedef {{ x: number, y?: number, z: number }} JumpPos */
/** @param {{ mgr: ReturnType<typeof buildMgr>, wheel: ReturnType<typeof buildWheel>, cups: ReturnType<typeof buildCups>, boat: ReturnType<typeof buildBoat>, slide: ReturnType<typeof buildSlide>, coaster: ReturnType<typeof buildCoaster> }} rides */
export function createJumpTarget({ mgr, wheel, cups, boat, slide, coaster }) {
  // ---- what a jump reaches -------------------------------------------------------
  const hit = { type: /** @type {string | null} */ (null), seat: /** @type {import('./coop/rides.js').RideSpot | null} */ (null), perch: /** @type {{ x: number, y: number, z: number } | null} */ (null) };
  /** @type {(type: string, seat?: import('./coop/rides.js').RideSpot | null, perch?: { x: number, y: number, z: number } | null) => typeof hit} */
  const answer = (type, seat = /** @type {import('./coop/rides.js').RideSpot | null} */ (null), perch = /** @type {{ x: number, y: number, z: number } | null} */ (null)) => { hit.type = type; hit.seat = seat; hit.perch = perch; return hit; };
  /** @type {(s: JumpPos, cat: JumpPos) => number} */
  const flat = (s, cat) => Math.hypot(s.x - cat.x, s.z - cat.z);
  /** @type {(s: { x: number, y: number, z: number }, o: JumpPos) => number} */
  const apart = (s, o) => Math.hypot(s.x - o.x, s.y - (o.y ?? 0), s.z - o.z);

  // The gondola nearest `at` that is within `reach` of it, or null.
  /** @param {JumpPos} at @param {number} reach @param {unknown} taken */
  function gondolaNear(at, reach, taken) {
    let best = /** @type {(typeof wheel.gondolas)[number] | null} */ (null);
    let bestD = reach;
    for (let i = 0; i < wheel.gondolas.length; i++) {
      const d = apart(wheel.gondolas[i], at);
      if (d < bestD && wheel.gondolas[i] !== taken) { best = wheel.gondolas[i]; bestD = d; }
    }
    return best;
  }

  // From one of the merry-go-round's seats: the best horse to hop to, or null.
  // `last` is the seat she hopped here from, which is not hopped straight back to.
  /** @param {{ x: number, z: number, a?: number }} from @param {unknown} last @param {unknown} taken */
  function nextHorse(from, last, taken) {
    let best = /** @type {(typeof mgr.horses)[number] | null} */ (null);
    let bestScore = Infinity;
    for (let i = 0; i < mgr.horses.length; i++) {
      const h = mgr.horses[i];
      if (h === from || h === last || h === taken) continue;
      const d = Math.hypot(h.x - from.x, h.z - from.z);
      if (d >= RIDE.REACH_HORSE) continue;
      const ahead = wrap(h.a - /** @type {number} */ (from.a)) > 1e-6;
      const score = d - (ahead ? RIDE.AHEAD : 0);
      if (score < bestScore) { best = h; bestScore = score; }
    }
    return best;
  }

  // In front of the coaster's station (STATION_FRONT): on the ground before
  // its deck, on its steps or on the platform, never higher.
  /** @param {JumpPos} cat */
  function atStation(cat) {
    const st = coaster.station;
    const p = coaster.platform;
    if (!st || !p || (cat.y ?? 0) > p.y + 0.05) return false;
    return cat.x >= st.minX - RIDE.STATION_FRONT && cat.x <= p.x + 0.05 && cat.z >= st.minZ && cat.z <= st.maxZ;
  }
  // The car of the train that is alongside the station's deck (`slack`
  // metres beyond either end of it) and nearest `cat`, or null.
  /** @param {JumpPos} cat @param {number} slack @param {unknown} taken */
  function stationCar(cat, slack, taken) {
    const st = coaster.station;
    let best = /** @type {(typeof coaster.cars)[number] | null} */ (null);
    let bestD = Infinity;
    for (let i = 0; i < coaster.cars.length; i++) {
      const c = coaster.cars[i];
      if (c === taken || c.z < st.minZ - slack || c.z > st.maxZ + slack || c.x < st.minX || c.x > st.maxX + 2) continue;
      const d = flat(c, cat);
      if (d < RIDE.STATION_CAR + slack && d < bestD) { best = c; bestD = d; }
    }
    return best;
  }

  // jumpTarget(cat, from, last, slack) → what the jump button does now, or null when
  // no ride has anything to say (the game's ordinary jump then runs).
  //   cat    { x, y, z }: where her paws are (y: metres above the ground)
  //   from   the perch she is on (a seat of ours, one of the area's, or null)
  //   last   the seat she last hopped from, or null
  //   slack  metres added to every reach onto a ride from outside it: 0 for
  //          the paw's badge, RIDE.JUMP_SLACK for the jump itself
  // The answer is ONE reused object: { type, seat, perch }.
  //   'board'   from the ground or an ordinary perch onto `seat`
  //   'hop'     from one seat to `seat`
  //   'static'  from a seat onto `perch`, one of the area's own perches
  //   'stay'    nothing in reach just now, and she stays where she is (waiting
  //             on the boarding deck or the lookout for the next gondola)
  //   'slide'   from the helter-skelter's gallery onto `seat`, the chute: the slide starts
  //   'off'     off the ride, to the ground
  /** @param {JumpPos} cat @param {(import('./coop/rides.js').RideSpot & { fair?: boolean, a?: number }) | null} from */
  function jumpTarget(cat, from, last = /** @type {import('./coop/rides.js').RideSpot | null} */ (null), slack = 0, taken = /** @type {import('./coop/rides.js').RideSpot | null} */ (null)) {
    if (from && from.fair) {
      if (from.rideId === 'mgr') {
        const h = mgr.offOnly && from.seatKind === 'horse' ? null : nextHorse(from, last, taken); // (offOnly: a story's star hop)
        return h ? answer('hop', h) : answer('off');
      }
      if (from.seatKind === 'gondola') {
        // at the top, across to the lookout; at the bottom, out onto the boarding deck
        if (taken !== wheel.lookout && apart(from, wheel.lookout) < RIDE.REACH_LOOKOUT) return answer('hop', wheel.lookout);
        if (wheel.step && apart(from, wheel.step) < RIDE.REACH_GONDOLA) return answer('static', null, wheel.step);
        return answer('off');
      }
      if (from.seatKind === 'car') {
        // in the station: out onto the platform. Anywhere else: off, beside the track.
        if (coaster.platform && coaster.speed < RIDE.PLATFORM_SPEED && flat(from, coaster.platform) < RIDE.REACH_PLATFORM) {
          return answer('static', null, coaster.platform);
        }
        return answer('off');
      }
      // on the slide there is nothing to do but slide; on the mat, a jump is a step off it
      if (from.seatKind === 'chute') return slide.sliding ? answer('stay') : answer('off');
      if (from.seatKind === 'lookout') {
        const g = gondolaNear(from, RIDE.REACH_LOOKOUT, taken);
        return g ? answer('hop', g) : answer('stay');
      }
      return answer('off');
    }
    // on the helter-skelter's gallery: down the slide
    if (from && slide.top && from === slide.top) return taken === slide.chute || slide.claimed ? answer('stay') : answer('slide', slide.chute);
    // not on a ride: the nearest seat that can be boarded from here
    let best = null;
    let bestD = Infinity;
    if ((cat.y ?? 0) < mgr.deckY + 0.6) {
      // out from the ring of standing places, whichever way the ride has turned
      if (Math.hypot(cat.x - mgr.cx, cat.z - mgr.cz) - RIDE.MGR_DECK_R < RIDE.REACH_DECK) {
        for (let i = 0; i < mgr.deck.length; i++) {
          const d = flat(mgr.deck[i], cat);
          if (d < bestD && mgr.deck[i] !== taken) { best = mgr.deck[i]; bestD = d; }
        }
      }
    }
    if ((cat.y ?? 0) < 0.6) {
      for (let i = 0; i < cups.list.length; i++) {
        const d = flat(cups.list[i], cat);
        if (d < RIDE.REACH_CUP + slack && d < bestD && cups.list[i] !== taken) { best = cups.list[i]; bestD = d; }
      }
    }
    {
      const g = gondolaNear(cat, RIDE.REACH_GONDOLA + slack, taken);
      if (g && g.y - (cat.y ?? 0) <= RIDE.GONDOLA_STEP_UP) {
        const d = apart(g, cat);
        if (d < bestD) { best = g; bestD = d; }
      }
    }
    // the Viking boat: from the stage round it, while it stands (or has all but stopped)
    if (boat.calm && (cat.y ?? 0) < 0.6 && Math.abs(cat.x - boat.cx) < RIDE.BOAT_ZONE_X + slack && Math.abs(cat.z - boat.cz) < RIDE.BOAT_ZONE_Z + slack) {
      for (let i = 0; i < boat.list.length; i++) {
        const d = flat(boat.list[i], cat);
        if (d < bestD && boat.list[i] !== taken) { best = boat.list[i]; bestD = d; }
      }
    }
    if (coaster.speed <= RIDE.BOARD_SPEED) {
      for (let i = 0; i < coaster.cars.length; i++) {
        const c = coaster.cars[i];
        const d = apart(c, cat);
        if (c !== taken && d < RIDE.REACH_CAR + slack && c.y - (cat.y ?? 0) <= RIDE.CAR_STEP_UP && d < bestD) { best = c; bestD = d; }
      }
      // In front of the station, the car nearest her, from the ground at the
      // foot of the steps as well as from the platform: one press, not three.
      if (!best && atStation(cat)) best = stationCar(cat, slack, taken);
    }
    if (best) return answer('board', best);
    // On the boarding deck with no gondola in reach, or the coaster's platform
    // with the train away: she waits for the next one (the stick still takes
    // her off, as off any perch).
    if (from && (from === wheel.step || from === coaster.platform)) return answer('stay');
    return null;
  }
  return jumpTarget;
}
