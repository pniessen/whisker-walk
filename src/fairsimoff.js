// Getting off a fairground ride (split out of src/fairsim.js, review F): where a
// cat may come down, and the nearest free ground to a seat.
import { CAT_RADIUS, FAN, FAN_AHEAD, RIDE } from './fairsimconst.js';
import { hypotLt } from './farmsimcore.js';

// A path that never moves (the coaster's track, the chute) cut into runs of neighbouring points, each with its box.
const RUN = 16;
const runsOf = (/** @type {{ x: number, z: number }[]} */ pts) => Array.from({ length: Math.ceil(pts.length / RUN) }, (_, k) => {
  const part = pts.slice(k * RUN, (k + 1) * RUN);
  const xs = part.map((p) => p.x), zs = part.map((p) => p.z);
  return { part, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
});

// Whether (x, z) is under `need` from any point of the path: Math.hypot(x - p.x, z - p.z) < need, but a run whose box
// is need or more away on x or z is skipped whole (hypot(dx, dz) >= max(|dx|, |dz|), so none of its points can be).
function nearPath(/** @type {ReturnType<typeof runsOf>} */ runs, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ need) {
  for (let k = 0; k < runs.length; k++) {
    const r = runs[k];
    if (x - r.maxX >= need || r.minX - x >= need || z - r.maxZ >= need || r.minZ - z >= need) continue;
    for (let i = 0; i < r.part.length; i++) {
      const p = r.part[i];
      if (Math.abs(x - p.x) < need && Math.abs(z - p.z) < need && hypotLt(x - p.x, z - p.z, need)) return true;
    }
  }
  return false;
}

/** @typedef {import('./types/render.js').XZ} XZ */
/** @typedef {import('./types/render.js').Disc} Disc */
/** @typedef {import('./types/render.js').Bounds} Bounds */
/** @typedef {{ cx: number, cz: number, baseR: number }} Round */
/** @typedef {{ x: number, z: number, rideId?: string }} Seat */
/** @typedef {{ colliders?: Disc[], bounds?: Bounds, wet?: (x: number, z: number, margin: number) => boolean }} OffEnv */

// createGettingOff(area, { mgr, cups, boat, slide, wheel, coaster }) → { swept, free, dismountSpot }
/** @param {{ bounds?: Bounds, colliders: Disc[] }} area @param {{ mgr: Round, cups: Round, boat: { cx: number, cz: number }, slide: { cx: number, cz: number, low: XZ[] }, wheel: { cx: number, cz: number, sweepX: number, sweepZ: number }, coaster: { track: { points: XZ[] } } }} rides */
export function createGettingOff(area, { mgr, cups, boat, slide, wheel, coaster }) {
  // ---- getting off ---------------------------------------------------------------
  const track = runsOf(coaster.track.points), chute = runsOf(slide.low);
  // Whether (x, z) is under or in something a ride moves through: the
  // platform of the merry-go-round (its collider covers the same disc), the
  // strip under the big wheel, the coaster's track.
  /** @param {number} x @param {number} z @returns {boolean} */
  function swept(x, z) {
    if (hypotLt(x - mgr.cx, z - mgr.cz, mgr.baseR + CAT_RADIUS)) return true;
    // the teacups' floor (its collider covers the same disc)
    if (hypotLt(x - cups.cx, z - cups.cz, cups.baseR + CAT_RADIUS)) return true;
    // the coaster's track, all the way round
    if (nearPath(track, x, z, RIDE.TRACK_SWEEP + CAT_RADIUS)) return true;
    // the low end of the helter-skelter's chute, where a sliding cat comes through
    if (nearPath(chute, x, z, RIDE.SLIDE_SWEEP + CAT_RADIUS)) return true;
    // the ground under the swing of the Viking boat
    if (Math.abs(x - boat.cx) < RIDE.BOAT_SWEEP_X + CAT_RADIUS && Math.abs(z - boat.cz) < RIDE.BOAT_SWEEP_Z + CAT_RADIUS) return true;
    // the strip the big wheel and its gondolas turn over
    if (Math.abs(x - wheel.cx) < wheel.sweepX + CAT_RADIUS && Math.abs(z - wheel.cz) < wheel.sweepZ + CAT_RADIUS) return true;
    return false;
  }

  /** @type {(b: Bounds | undefined, x: number, z: number, m: number) => boolean} */
  const inBounds = (b, x, z, m) => !b || (x >= b.minX + m && x <= b.maxX - m && z >= b.minZ + m && z <= b.maxZ - m);
  /** @param {Disc[]} colliders @param {number} x @param {number} z @param {number} need @returns {boolean} */
  function clearOf(colliders, x, z, need) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (Math.hypot(x - c.x, z - c.z) < c.r + need) return false;
    }
    return true;
  }
  // free(x, z, env): may a cat that gets off a ride come down here?
  //   env   { colliders, bounds, wet(x, z, margin) }: the walk's own lists
  //         (colliders grow as props are added) and its water test.
  /** @param {number} x @param {number} z @param {OffEnv} env @returns {boolean} */
  function free(x, z, env) {
    return inBounds(env.bounds ?? area.bounds, x, z, RIDE.BOUNDS_MARGIN)
      && clearOf(env.colliders ?? area.colliders, x, z, CAT_RADIUS + RIDE.LAND_MARGIN)
      && !(env.wet && env.wet(x, z, RIDE.WATER_MARGIN))
      && !swept(x, z);
  }

  // The way off a seat when she has pushed no way herself: outwards.
  /** @param {Seat} seat @param {XZ} out @returns {XZ} */
  function awayFrom(seat, out) {
    if (seat.rideId === 'mgr') { out.x = seat.x - mgr.cx; out.z = seat.z - mgr.cz; }
    else if (seat.rideId === 'cups') { out.x = seat.x - cups.cx; out.z = seat.z - cups.cz; }
    else if (seat.rideId === 'slide') { out.x = seat.x - slide.cx; out.z = seat.z - slide.cz; }
    else if (seat.rideId === 'boat') { out.x = -1; out.z = 0; } // the ticket post side
    else if (seat.rideId === 'coaster') { out.x = -1; out.z = 0; } // the plaza's side
    else { out.x = 0; out.z = 1; }
    return out;
  }

  const spot = { x: 0, z: 0, ok: false };
  const away = { x: 0, z: 0 };
  // dismountSpot(seat, toward, env) → { x, z, ok }: the nearest free ground to
  // the seat the way she pushed (`toward`, or outwards from the ride), or
  // failing that the nearest anywhere. ONE reused object. `ok` is false only if nothing within 14 m is
  // free, which no seat of this fair can produce (test/fairsim.test.js).
  /** @param {Seat} seat @param {XZ | null | undefined} toward @param {OffEnv} [env] @returns {{ x: number, z: number, ok: boolean }} */
  function dismountSpot(seat, toward, env = {}) {
    let tx = toward ? toward.x : 0;
    let tz = toward ? toward.z : 0;
    if (Math.hypot(tx, tz) < 1e-3) { awayFrom(seat, away); tx = away.x; tz = away.z; }
    const base = Math.atan2(tx, tz);
    // First the way she pushed, and up to a quarter turn either side of it,
    // as far as a few steps; only then anywhere at all, nearest first.
    for (let pass = 0; pass < 2; pass++) {
      const fan = pass === 0 ? FAN_AHEAD : FAN.length;
      const far = pass === 0 ? 6 : 14;
      for (let r = 0.6; r <= far; r += 0.3) {
        for (let k = 0; k < fan; k++) {
          const a = base + FAN[k];
          const x = seat.x + Math.sin(a) * r;
          const z = seat.z + Math.cos(a) * r;
          if (free(x, z, env)) { spot.x = x; spot.z = z; spot.ok = true; return spot; }
        }
      }
    }
    spot.x = seat.x; spot.z = seat.z; spot.ok = false;
    return spot;
  }
  return { swept, free, dismountSpot };
}
