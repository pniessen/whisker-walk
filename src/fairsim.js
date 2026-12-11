// =============================================================================
// THE FAIRGROUND'S RIDES, AS NUMBERS: the entry point. The doc of the whole
// design (the clock, the seats, nothing holds her) is at the head of
// src/fairsimconst.js; the rides are in fairsimrides.js, what a jump reaches in
// fairsimjump.js and getting off in fairsimoff.js (split out in review F).
// =============================================================================
import { RIDE } from './fairsimconst.js';
import { buildMgr, setMgr, buildWheel, setWheel, buildCups, setCups, buildBoat, setBoat, buildSlide, setSlide, poseOnTrack, buildCoaster, setCoaster } from './fairsimrides.js';
import { createJumpTarget } from './fairsimjump.js';
import { createGettingOff } from './fairsimoff.js';

export { CAT_RADIUS, RIDE_IDS, RIDE } from './fairsimconst.js';

// createFairSim(area) → the rides of one walk.
//   area   src/world/fair.js's record: rides, anchors, colliders, bounds, waters, perches.
// Read once, while the models stand as they were built (the horses' places,
// the gondolas' angles); nothing of the models is kept but numbers.
export function createFairSim(area, /** @type {{ reducedMotion?: boolean }} */ { reducedMotion = false } = {}) {
  const R = area.rides;
  const seats = [];
  const angles = { boat: 0, mgr: 0, mgrDrum: 0, mgrBob: new Float64Array(R.merryGoRound.horses.length), wheel: 0, cups: 0, cupSpin: 0 };
  const pose = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 1 };
  // One of the area's own perches, by where it is (the boarding deck, the coaster's platform).
  const areaPerch = (at) => (area.perches ?? []).find((p) => Math.abs(p.x - at.x) < 1e-6 && Math.abs(p.z - at.z) < 1e-6 && Math.abs(p.y - at.y) < 1e-6) ?? null;

  const mgr = buildMgr(area);
  seats.push(...mgr.all);
  const wheel = buildWheel(area, areaPerch);
  seats.push(...wheel.gondolas, wheel.lookout);
  const cups = buildCups(area);
  seats.push(...cups.list);
  const boat = buildBoat(area);
  seats.push(...boat.list);
  const slide = buildSlide(area, areaPerch);
  seats.push(slide.chute, slide.mat);
  const coaster = buildCoaster(area, areaPerch, pose);
  seats.push(...coaster.cars);

  let now = 0;
  // A jump on the gallery: the slide starts now.
  function startSlide() { slide.claimed = false; slide.t0 = now; setSlide(slide, now); return slide.chute; }
  // She is on the mat (or the walk is over): the chute is back at the top.
  function endSlide() { slide.claimed = false; slide.t0 = null; setSlide(slide, now); }

  // She has sat down in a car of the standing train: it does not make her wait
  // out the stand. The train's own clock moves on so that it leaves
  // COASTER_GO from now (never later than it would have). This is the one
  // thing in the fair that is not a pure function of T: a walk's coaster is
  // its own, and the shift is the whole of its memory.
  function departNow() {
    if (!coaster.waiting) return;
    const tau = (((now + coaster.shift) % RIDE.COASTER_LAP) + RIDE.COASTER_LAP) % RIDE.COASTER_LAP - RIDE.COASTER_WAIT;
    if (tau < -RIDE.COASTER_GO) { coaster.shift += -RIDE.COASTER_GO - tau; setCoaster(coaster, pose, now); }
  }

  // The camera that follows the train (numbers only; fairlive.js places the
  // real one). Behind the seat and above it, looking a little ahead of her.
  // Its direction, its place and what it looks at are each eased, so a bend
  // in the track swings the picture slowly and nothing in it ever jumps; it
  // never rolls, and it tips only as far as looking down at her from above.
  const chaseCam = { on: false, x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, dx: 0, dz: -1 };
  function chase(seat, dt) {
    const hl = Math.hypot(seat.tx, seat.tz) || 1;
    const tx = seat.tx / hl;
    const tz = seat.tz / hl;
    const c = chaseCam;
    const ease = (tau) => (c.on ? 1 - Math.exp(-Math.max(0, dt) / tau) : 1);
    const kd = ease(RIDE.CHASE_TURN);
    c.dx += (tx - c.dx) * kd;
    c.dz += (tz - c.dz) * kd;
    const dl = Math.hypot(c.dx, c.dz);
    if (dl > 1e-6) { c.dx /= dl; c.dz /= dl; } else { c.dx = tx; c.dz = tz; }
    const kp = ease(RIDE.CHASE_MOVE);
    c.x += (seat.x - c.dx * RIDE.CHASE_BACK - c.x) * kp;
    c.y += (seat.y + RIDE.CHASE_UP - c.y) * kp;
    c.z += (seat.z - c.dz * RIDE.CHASE_BACK - c.z) * kp;
    const kl = ease(RIDE.CHASE_LOOK);
    c.lx += (seat.x + c.dx * 1.2 - c.lx) * kl;
    c.ly += (seat.y + 0.45 - c.ly) * kl;
    c.lz += (seat.z + c.dz * 1.2 - c.lz) * kl;
    c.on = true;
    return c;
  }
  function resetChase() { chaseCam.on = false; }

  function setTime(T) {
    const t = Number.isFinite(T) ? T : 0;
    // a jump in the clock (the tab was away, a new walk) forgets the train's early start
    if (Math.abs(t - now) > RIDE.CLOCK_JUMP) coaster.shift = 0;
    now = t;
    setMgr(mgr, angles, now);
    setWheel(wheel, angles, now);
    setCups(cups, angles, now);
    setBoat(boat, angles, reducedMotion, now);
    setSlide(slide, now);
    setCoaster(coaster, pose, now);
  }

  const jumpTarget = createJumpTarget({ mgr, wheel, cups, boat, slide, coaster });
  const { swept, free, dismountSpot } = createGettingOff(area, { mgr, cups, boat, slide, wheel, coaster });

  setTime(0);
  return {
    seats,
    angles,
    mgr,
    wheel,
    cups,
    boat,
    slide,
    startSlide,
    endSlide,
    departNow,
    coaster,
    chaseCam,
    chase,
    resetChase,
    poseOnTrack,
    get time() { return now; },
    setTime,
    jumpTarget,
    dismountSpot,
    free,
    swept,
  };
}
