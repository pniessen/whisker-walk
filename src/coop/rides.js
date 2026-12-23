// Cat two on the rides of the Fairground (couch play M5(e)). The rides belong to cat one
// (src/fairlive.js moves her onto a seat through session.perched); cat two is a
// headless walker, so this file seats her through the SAME rules: the
// jumpTarget of the rides (src/fairsim.js) says which seat a press reaches and what a
// jump from a seat does, and the seat the other cat holds is passed as `taken`
// so two cats are two riders of one ride, never one seat. She sits where the
// seat is and is drawn there (remotecats.js seat ids), is put down the way the
// rides put cat one down (dismountSpot, the same hop), and nothing here writes
// the save, the discovery log or a ride event of its own: what a ride gives is the HOUSEHOLD's, so the walk hands in a `credit` ({ ride(id), lap() }, S5b) that sends the same
// events cat one's ride sends (game/fairplay.js): the journal page and the boat's paws are keyed by the walk's discovery log, so two cats on one ride or one after the other count once,
// and a boat swing both cats are on is paid by cat one's own event, never twice.
import { createLeap } from '../game/leap.js';
const SLACK = 0.6; // metres a jump reaches past a ride from outside it (fairsim.js RIDE.JUMP_SLACK)
const REACH_STAIR = 2.6; // metres across, from the ground or a landing to the next landing of the helter-skelter
const STAIR_STEP = 1.3; // metres up a jump climbs there (the landings are 1.2 apart)
const EARS_BACK = 0.8; // fairlive.js EARS_BACK: an ear laid back at the coaster drop and on the slide
const WOBBLE = 3; // fairsim.js RIDE.WOBBLE_TIME: seconds of a sway after the teacups
const hopTime = (/** @type {number} */ h) => Math.min(0.9, 0.28 + 0.05 * Math.max(0, h)); // fairlive.js hopDownTime
/** @typedef {{ id: string, x: number, y: number, z: number, yaw: number, ears: boolean, pitch?: number, seatKind: string, rideId: string }} RideSpot */
export function createRides() {
  let seat = /** @type {RideSpot | null} */ (null); // a ride seat she is on
  let perch = /** @type {RideSpot | null} */ (null); // one of the perches of the area (the boarding deck of the wheel, the platform of the coaster)
  let last = /** @type {RideSpot | null} */ (null); // the seat she last hopped from
  let wob = 0; // seconds of the teacup sway left (drawn only)
  let swayed = false; // the sway has touched her picture, so it is put straight once
  let credit = /** @type {{ ride: (id: string) => void, lap: () => void } | null} */ (null); // { ride(id), lap() } the household's own award calls (set by attach)
  let rode = /** @type {string | null} */ (null); // the ride she has been credited on this boarding
  let swung = false; // on the boat and it has swung since she got on
  let hold = false; // jumped on with the stick still held: it holds her until it is let go once
  const hop = { on: false, u: 0, dur: 0.3, x0: 0, z0: 0, x1: 0, z1: 0, h0: 0 };
  // the leap in (game/leap.js): onto a seat, a deck perch, the gallery's chute or a stair, as cat one's does, instead of popping in
  const leap = createLeap();
  let leapTo = /** @type {{ kind: 'seat' | 'perch' | 'slide', rec: RideSpot, hold: boolean } | null} */ (null);
  const lFrom = { x: 0, y: 0, z: 0 }, lTo = { x: 0, y: 0, z: 0 }, lOut = { x: 0, y: 0, z: 0 };
  const at = { x: 0, y: 0, z: 0 };
  const push = { x: 0, z: 0 };

  const api = {
    get seat() { return seat; },
    /** Up on a ride, its deck or the hop down: the stick is not walking her. */
    get busy() { return !!seat || !!perch || hop.on || leap.state.on; },
    /** In the air on the way onto a seat or a perch. */
    get leaping() { return leap.state.on; },
    /** The seat cat one's jump keeps clear (and the wheel's lookout, a seat like any other). */
    attach(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {{ ride: (id: string) => void, lap: () => void } | null} */ c = null) { credit = c; s.fair?.friendSeat?.(() => seat); },
    detach(/** @type {import('../types/coop.js').CoopSession | null} */ s) { s?.fair?.friendSeat?.(null); const sim = s?.fair?.sim; if (sim && (seat === sim.slide.chute || leapTo?.kind === 'slide')) sim.endSlide(); seat = null; perch = null; last = null; hop.on = false; leap.cancel(); leapTo = null; wob = 0; credit = null; rode = null; swung = false; },

    /** The picture of cat two after the remote cats are drawn: ears back where the ride is fast, the sway after a teacup. Visual only. */
    look(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('three').Object3D | null | undefined} */ group) {
      if (!group || s.reducedMotion) return;
      const parts = group.userData?.parts;
      if (seat?.ears && parts?.earL && parts?.earR && group.userData.breed !== 'hagrid') { parts.earL.rotation.z = EARS_BACK; parts.earR.rotation.z = -EARS_BACK; }
      if (wob > 0) {
        wob = Math.max(0, wob - dt);
        if (!seat && !perch && !hop.on) { group.rotation.z = Math.sin(t * 7.5) * 0.2 * (wob / WOBBLE); swayed = true; return; }
      }
      if (swayed) { group.rotation.z = 0; swayed = false; }
    },

    /** Cat two's jump press: true when a ride took it. */
    jump(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').Mover} */ mover) {
      const sim = s.fair?.sim;
      if (!sim) return false;
      if (hop.on || leap.state.on) return true;
      const b = mover.body, pl = mover.player;
      at.x = b.position.x; at.z = b.position.z; at.y = pl.perchY ?? 0;
      const from = seat ?? perch;
      if (!seat && helter(s, mover, at, sim)) return true;
      const t = sim.jumpTarget(at, from, last, SLACK, /** @type {RideSpot | null | undefined} */ (s.fair.riding));
      if (!t) return false;
      if (t.type === 'board' || t.type === 'hop') {
        last = t.type === 'hop' ? seat : null;
        startLeap('seat', /** @type {RideSpot} */ (t.seat), s, mover, pl.inputActive);
        return true;
      }
      if (t.type === 'stay') return true;
      if (t.type === 'static') { last = null; startLeap('perch', /** @type {RideSpot} */ (t.perch), s, mover, pl.inputActive); return true; }
      if (t.type === 'off' && (seat || perch)) { down(s, mover); return true; }
      return false;
    },

    /** What cat two's jump would do here, with nothing done, as the end of a words line ('coop.ride.*'), or null: the prompt says it, the press does it. */
    reach(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').Mover} */ mover) {
      const sim = s.fair?.sim;
      if (!sim || hop.on || leap.state.on) return null;
      const b = mover.body, pl = mover.player, from = seat ?? perch;
      const y = pl.perchY ?? 0, probe = { x: b.position.x, y, z: b.position.z };
      if (!seat) {
        const pick = helterPick(s, probe, sim);
        if (pick) return pick === 'wait' || pick === 'slide' ? pick : 'up';
      }
      const t = sim.jumpTarget(probe, from, last, SLACK, /** @type {RideSpot | null | undefined} */ (s.fair.riding));
      if (!t) return null;
      if (t.type === 'board' || t.type === 'hop') return 'on';
      if (t.type === 'static') return 'up';
      return t.type === 'off' && (seat || perch) ? 'off' : null;
    },

    /** Once a frame before her own step: returns true while she is carried (her step is skipped). */
    frame(/** @type {number} */ dt, /** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').Mover} */ mover) {
      const b = mover.body, pl = mover.player;
      const gy = (/** @type {number} */ x, /** @type {number} */ z) => (s.ground.flat ? 0 : s.ground.y(x, z));
      if (leap.state.on) {
        const e = /** @type {NonNullable<typeof leapTo>} */ (leapTo);
        lTo.x = e.rec.x; lTo.z = e.rec.z; lTo.y = gy(e.rec.x, e.rec.z) + e.rec.y;
        const landed = leap.step(dt, lTo, gy, lOut);
        b.position.set(lOut.x, lOut.y, lOut.z);
        pl.perchY = Math.max(0, lOut.y - gy(lOut.x, lOut.z));
        if (landed) landLeap(s, e);
        else if (leap.turns) b.rotation.y = leap.yaw;
        pl.halt?.();
        return true;
      }
      if (hop.on) {
        hop.u = Math.min(1, hop.u + dt / hop.dur);
        const k = hop.u * hop.u * (3 - 2 * hop.u);
        const x = hop.x0 + (hop.x1 - hop.x0) * k, z = hop.z0 + (hop.z1 - hop.z0) * k, y = hop.h0 * (1 - hop.u * hop.u);
        b.position.set(x, gy(x, z) + y, z);
        pl.perchY = y;
        if (hop.u >= 1) { hop.on = false; pl.perchY = 0; pl.halt?.(); }
        return true;
      }
      if (!seat) { rode = null; swung = false; }
      if (!seat && !perch) return false;
      if (seat && credit) {
        if (rode !== seat.rideId) { rode = seat.rideId; credit.ride(rode); }
        if (seat.rideId === 'boat') {
          if (!sim0(s).boat.calm) swung = true;
          else if (swung) { swung = false; if (s.fair.riding?.rideId !== 'boat') credit.lap(); }
        }
      }
      if (seat === sim0(s).slide.chute) { // on the slide nothing takes her off half way down; at the end she sits on the mat
        if (sim0(s).slide.done) { sim0(s).endSlide(); seat = sim0(s).slide.mat; hold = pl.inputActive; }
      } else if (!pl.inputActive) hold = false;
      else if (!hold) { down(s, mover); return true; } // a pushed stick takes her off, as it does cat one
      const on = /** @type {RideSpot} */ (seat ?? perch);
      pl.perchY = on.y;
      b.position.set(on.x, gy(on.x, on.z) + on.y, on.z);
      if (seat) b.rotation.y = seat.yaw;
      pl.halt?.();
      return true;
    },
  };

  const sim0 = (/** @type {import('../types/coop.js').CoopSession} */ s) => /** @type {NonNullable<NonNullable<typeof s.fair>['sim']>} */ (/** @type {NonNullable<typeof s.fair>} */ (s.fair).sim);

  // The helter-skelter on foot: a jump from the ground or a landing climbs to the highest landing in reach (the stairs inside are
  // the perches of the area, which cat two does not use), and a jump on the gallery starts the slide, if the chute is free.
  function helter(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').Mover} */ mover, /** @type {import('../types/coop.js').XYZ} */ from, /** @type {ReturnType<typeof import('../fairsim.js').createFairSim>} */ sim) {
    const pick = helterPick(s, from, sim);
    if (!pick) return false;
    if (pick === 'wait') return true; // cat one is on the chute or leaping for it: she waits on the gallery
    if (pick === 'slide') { last = null; sim.slide.claimed = true; startLeap('slide', sim.slide.chute, s, mover, true); return true; }
    startLeap('perch', pick, s, mover, mover.player.inputActive);
    return true;
  }
  /** What a jump at the helter would do, with nothing done: 'slide', 'wait', the landing it climbs to, or null. */
  function helterPick(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').XYZ} */ from, /** @type {ReturnType<typeof import('../fairsim.js').createFairSim>} */ sim) {
    const a = s.areaData?.anchors, top = a?.helterTop;
    if (!top || !a.helterStairs) return null;
    if (perch === top) return sim.slide.claimed || sim.slide.t0 !== null ? 'wait' : 'slide';
    let best = /** @type {RideSpot | null} */ (null);
    for (const p of [...a.helterStairs, top]) {
      if (p === perch || p.y <= from.y + 0.05 || p.y - from.y > STAIR_STEP) continue;
      if (Math.hypot(p.x - from.x, p.z - from.z) > REACH_STAIR) continue;
      if (!best || p.y > best.y) best = p;
    }
    return best;
  }

  // She leaves the seat or perch she is on (or the ground) in the air toward `rec`; landLeap puts her on it.
  function startLeap(/** @type {'seat' | 'perch' | 'slide'} */ kind, /** @type {RideSpot} */ rec, /** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').Mover} */ mover, /** @type {boolean} */ holds) {
    const b = mover.body, gy = (/** @type {number} */ x, /** @type {number} */ z) => (s.ground.flat ? 0 : s.ground.y(x, z));
    lFrom.x = b.position.x; lFrom.y = b.position.y; lFrom.z = b.position.z;
    lTo.x = rec.x; lTo.z = rec.z; lTo.y = gy(rec.x, rec.z) + rec.y;
    leap.start(lFrom, lTo, !!s.reducedMotion);
    leapTo = { kind, rec, hold: holds };
    seat = null; perch = null;
  }
  function landLeap(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {NonNullable<typeof leapTo>} */ e) {
    leapTo = null;
    hold = e.hold;
    if (e.kind === 'seat') { seat = e.rec; if (seat.seatKind === 'car') sim0(s).departNow(); }
    else if (e.kind === 'slide') { sim0(s).startSlide(); seat = e.rec; }
    else perch = e.rec;
  }

  function down(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').Mover} */ mover) {
    const pl = mover.player, from = /** @type {RideSpot} */ (seat ?? perch);
    const d = pl.inputActive ? pl.inputDirection?.() ?? null : null;
    push.x = d ? d.x : 0; push.z = d ? d.z : 0;
    const to = /** @type {NonNullable<typeof s.fair.sim>} */ (s.fair.sim).dismountSpot(from, push, /** @type {object | undefined} */ (s.fair.env));
    hop.on = true; hop.u = 0; hop.x0 = from.x; hop.z0 = from.z; hop.h0 = from.y; hop.x1 = to.x; hop.z1 = to.z;
    hop.dur = hopTime(from.y);
    if (from.seatKind === 'chute') sim0(s).endSlide(); // a jump off the foot of the slide gives the chute back
    if (from.seatKind === 'cup') wob = WOBBLE;
    seat = null; perch = null; last = null;
  }
  return api;
}
