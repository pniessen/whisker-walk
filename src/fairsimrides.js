// =============================================================================
// THE FAIRGROUND'S RIDES, ONE BY ONE (split out of src/fairsim.js, review F):
// each ride's numbers are built once from the area's models (buildX) and put
// where they are at a time T (setX). Pure numbers, no THREE, no Math.random.
// =============================================================================
import { RIDE, TAU, frac, makeSeat } from './fairsimconst.js';

// ---- the merry-go-round
export function buildMgr(/** @type {import('./types/nia15d').FairArea} */ area) {
  const R = area.rides;
  const g = R.merryGoRound;
  const cx = g.group.position.x;
  const cz = g.group.position.z;
  const deckY = g.horses[0].position.y;
  const horses = g.horses.map((h, i) => makeSeat(`mgr-horse-${i}`, 'mgr', 'horse', i, {
    a: h.userData.place.angle, r: h.userData.place.radius, phase: h.userData.place.phase, baseY: deckY + h.userData.seat.y,
  }));
  // Standing spots on the platform, all the way round its edge. She stands
  // (pose 'follow'), she does not sit.
  const deck = Array.from({ length: RIDE.MGR_DECK_SPOTS }, (_, i) => makeSeat(`mgr-deck-${i}`, 'mgr', 'deck', i, {
    a: ((i + 0.5) * TAU) / RIDE.MGR_DECK_SPOTS, r: RIDE.MGR_DECK_R, phase: 0, baseY: deckY, pose: 'follow',
  }));
  // the plinth's edge: nothing lands inside it (its collider says the same)
  const baseR = Math.max(...area.colliders.filter((c) => c.x === cx && c.z === cz).map((c) => c.r), RIDE.MGR_DECK_R + 0.4);
  return { cx, cz, deckY, bob: g.bob, horses, deck, all: [...horses, ...deck], baseR, offOnly: false };
}

export function setMgr(/** @type {ReturnType<typeof buildMgr>} */ mgr, /** @type {import('./types/nia15d').RideAngles} */ angles, /** @type {number} */ T) {
  const phi = -TAU * frac(T / RIDE.MGR_TURN);
  const bobAt = TAU * frac(T / RIDE.MGR_BOB);
  angles.mgr = phi;
  angles.mgrDrum = TAU * frac(T / RIDE.MGR_DRUM);
  for (let i = 0; i < mgr.all.length; i++) {
    const s = mgr.all[i];
    const at = s.a - phi;
    s.x = mgr.cx + Math.cos(at) * s.r;
    s.z = mgr.cz + Math.sin(at) * s.r;
    // facing the way the ride turns (the cat's model faces -z: a half turn from the horse's)
    s.yaw = phi - s.a + Math.PI;
    if (s.seatKind === 'horse') {
      const up = mgr.bob * Math.sin(bobAt + s.phase);
      angles.mgrBob[s.index] = up;
      s.y = s.baseY + up;
    } else {
      s.y = s.baseY;
    }
  }
}

// ---- the big wheel ----------------------------------------------------------------
// The wheel stands in the plane z = cz and turns about its hub. A gondola
// hangs from the rim and stays upright, so its seat is always `drop` below
// the rim. The LOOKOUT behind the top is a seat that does not move; the
// boarding deck in front of the bottom is one of the area's own perches.
/** @template P @param {import('./types/nia15d').FairArea} area @param {(at: import('./types/nia15d').XYZ) => P} areaPerch */
export function buildWheel(area, areaPerch) {
  const R = area.rides;
  const g = R.wheel;
  const cx = g.group.position.x;
  const cz = g.group.position.z;
  const A = area.anchors;
  const gondolas = g.gondolas.map((gg, i) => makeSeat(`wheel-gondola-${i}`, 'wheel', 'gondola', i, {
    a: gg.userData.place.angle, drop: -gg.userData.seat.y,
  }));
  // She looks out over the fair from both: south, towards the plaza.
  for (const s of gondolas) { s.z = cz; s.yaw = Math.PI; }
  const lookout = makeSeat('wheel-lookout', 'wheel', 'lookout', 0, { still: true });
  lookout.x = A.wheelTopPlatform.x; lookout.y = A.wheelTopPlatform.y; lookout.z = A.wheelTopPlatform.z; lookout.yaw = Math.PI;
  return { cx, cz, hubY: g.hubY, radius: g.radius, gondolas, lookout, step: areaPerch(A.wheelStep), sweepX: g.radius + 0.9, sweepZ: 1.3 };
}

export function setWheel(/** @type {ReturnType<typeof buildWheel>} */ wheel, /** @type {import('./types/nia15d').RideAngles} */ angles, /** @type {number} */ T) {
  const psi = TAU * frac(T / RIDE.WHEEL_TURN);
  angles.wheel = psi;
  for (let i = 0; i < wheel.gondolas.length; i++) {
    const s = wheel.gondolas[i];
    s.x = wheel.cx + Math.cos(s.a + psi) * wheel.radius;
    s.y = wheel.hubY + Math.sin(s.a + psi) * wheel.radius - s.drop;
  }
}

// ---- the teacups ------------------------------------------------------------------
// The floor turns one way and every cup, on it, spins the other. She sits
// in the middle of a cup, so the floor carries her round and the cup only
// turns her on the spot.
export function buildCups(/** @type {import('./types/nia15d').FairArea} */ area) {
  const R = area.rides;
  const g = R.teacups;
  const cx = g.group.position.x;
  const cz = g.group.position.z;
  const yaw0 = g.group.rotation.y;
  const list = g.cups.map((c, i) => makeSeat(`cups-cup-${i}`, 'cups', 'cup', i, {
    a: c.userData.place.angle, r: c.userData.place.radius, spin0: c.rotation.y, baseY: c.position.y + c.userData.seat.y,
  }));
  for (const s of list) s.y = s.baseY;
  const baseR = Math.max(...area.colliders.filter((c) => c.x === cx && c.z === cz).map((c) => c.r), list[0].r + 1.2);
  return { cx, cz, yaw0, list, baseR };
}

export function setCups(/** @type {ReturnType<typeof buildCups>} */ cups, /** @type {import('./types/nia15d').RideAngles} */ angles, /** @type {number} */ T) {
  const alpha = TAU * frac(T / RIDE.CUPS_TURN);
  const spin = -TAU * frac(T / RIDE.CUPS_SPIN);
  angles.cups = alpha;
  angles.cupSpin = spin;
  for (let i = 0; i < cups.list.length; i++) {
    const s = cups.list[i];
    const at = s.a - cups.yaw0 - alpha;
    s.x = cups.cx + Math.cos(at) * s.r;
    s.z = cups.cz + Math.sin(at) * s.r;
    s.yaw = cups.yaw0 + alpha + s.spin0 + spin + Math.PI;
  }
}

// ---- the Viking boat ---------------------------------------------------------------
// A pendulum about the beam (the x axis of the swing Group); the hull lies along z with its
// bow on +z and the two benches are the seats. A pure function of T like the rest.
export function buildBoat(/** @type {import('./types/nia15d').FairArea} */ area) {
  const R = area.rides;
  const g = R.boat;
  const list = g.seats.map((b, i) => makeSeat(`boat-seat-${i}`, 'boat', 'boat', i, { ly: b.y, lz: b.z, yaw: Math.PI }));
  const o = { cx: g.group.position.x, cz: g.group.position.z, pivotY: g.pivotY, list, theta: 0, env: 0, calm: true };
  return o;
}

const smooth = (/** @type {number} */ u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
const boatLap = RIDE.BOAT_WAIT + RIDE.BOAT_UP + RIDE.BOAT_HOLD + RIDE.BOAT_DOWN;
// 0 while it stands, 1 at the top of the ride (a function of the clock alone)
function boatReach(/** @type {number} */ T) {
  const c = ((T % boatLap) + boatLap) % boatLap - RIDE.BOAT_WAIT;
  if (c < 0) return 0;
  if (c < RIDE.BOAT_UP) return smooth(c / RIDE.BOAT_UP);
  if (c < RIDE.BOAT_UP + RIDE.BOAT_HOLD) return 1;
  return 1 - smooth((c - RIDE.BOAT_UP - RIDE.BOAT_HOLD) / RIDE.BOAT_DOWN);
}

export function setBoat(/** @type {ReturnType<typeof buildBoat>} */ boat, /** @type {import('./types/nia15d').RideAngles} */ angles, /** @type {boolean} */ reducedMotion, /** @type {number} */ T) {
  const amp = reducedMotion ? RIDE.BOAT_AMP_SMALL : RIDE.BOAT_AMP;
  const env = boatReach(T);
  const th = amp * env * Math.sin((TAU * T) / RIDE.BOAT_PERIOD);
  boat.env = env;
  boat.theta = th;
  boat.calm = env < RIDE.BOAT_CALM;
  angles.boat = th;
  const c = Math.cos(th), sn = Math.sin(th);
  for (const s of boat.list) {
    // the seat turns with the hull about the beam: rotation.x, so the bow (+z) goes down for a positive angle
    s.x = boat.cx;
    s.y = boat.pivotY + s.ly * c - s.lz * sn;
    s.z = boat.cz + s.ly * sn + s.lz * c;
    s.pitch = -th; // a cat on the bench leans with the hull: bow up is nose up
    s.ears = reducedMotion ? false : env > 0.6 && Math.abs(th) > RIDE.BOAT_EARS * amp * env;
  }
}

// ---- the helter-skelter ------------------------------------------------------------
// The stairs inside and the gallery at the top are the area's own perches:
// she climbs them with the ordinary jump. A jump on the gallery starts the
// slide (startSlide), and from then the CHUTE seat runs down the slide's
// centre line, quick in the middle and easing onto the MAT, where it leaves
// her sitting. The slide cannot be left half way: it is over in SLIDE_TIME.
/** @template P @param {import('./types/nia15d').FairArea} area @param {(at: import('./types/nia15d').XYZ) => P} areaPerch */
export function buildSlide(area, areaPerch) {
  const R = area.rides;
  const g = R.helterSkelter;
  const pts = g.slide;
  const e = pts[pts.length - 1];
  const p = pts[pts.length - 3];
  const dl = Math.hypot(e.x - p.x, e.z - p.z) || 1;
  const dx = (e.x - p.x) / dl;
  const dz = (e.z - p.z) / dl;
  const path = [...pts, { x: e.x + dx * RIDE.MAT_AHEAD, y: RIDE.MAT_Y, z: e.z + dz * RIDE.MAT_AHEAD }];
  const len = new Float64Array(path.length);
  for (let i = 1; i < path.length; i++) {
    len[i] = len[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y, path[i].z - path[i - 1].z);
  }
  const chute = makeSeat('slide-chute', 'slide', 'chute', 0, { ears: true, pitch: 0 });
  const mat = makeSeat('slide-mat', 'slide', 'mat', 0, { still: true });
  const end = path[path.length - 1];
  mat.x = end.x; mat.y = end.y; mat.z = end.z; mat.yaw = Math.atan2(dx, dz) + Math.PI;
  const low = pts.filter((q) => q.y < 2.2);
  const A = area.anchors.helterSkelter;
  return { path, len, length: len[len.length - 1], chute, mat, low, top: areaPerch(g.top), cx: A.x, cz: A.z, t0: /** @type {number | null} */ (null), sliding: false, done: false };
}

// How far down the slide she is, 0 to 1, `u` of the way through its time: a
// push off, a steady run, and a gentle stop on the mat.
function slideProfile(/** @type {number} */ u) {
  const a = 0.18;
  const d = 0.14;
  const v = 1 / (1 - a / 2 - d / 2);
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < a) return (v * u * u) / (2 * a);
  if (u > 1 - d) return 1 - (v * (1 - u) * (1 - u)) / (2 * d);
  return v * (u - a / 2);
}

export function setSlide(/** @type {ReturnType<typeof buildSlide>} */ slide, /** @type {number} */ T) {
  const on = slide.t0 !== null;
  const u = on ? Math.max(0, (T - /** @type {number} */ (slide.t0)) / RIDE.SLIDE_TIME) : 0;
  slide.sliding = on && u < 1;
  slide.done = on && u >= 1;
  const at = slideProfile(u) * slide.length;
  // the stretch of the path she is on
  let lo = 0;
  let hi = slide.len.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (slide.len[mid] <= at) lo = mid; else hi = mid;
  }
  const a = slide.path[lo];
  const b = slide.path[hi];
  const span = slide.len[hi] - slide.len[lo] || 1;
  const k = Math.min(1, Math.max(0, (at - slide.len[lo]) / span));
  const s = slide.chute;
  s.x = a.x + (b.x - a.x) * k;
  s.y = a.y + (b.y - a.y) * k;
  s.z = a.z + (b.z - a.z) * k;
  const tx = b.x - a.x;
  const ty = b.y - a.y;
  const tz = b.z - a.z;
  const tl = Math.hypot(tx, ty, tz) || 1;
  s.yaw = Math.atan2(tx, tz) + Math.PI; // head first
  s.pitch = Math.asin(Math.max(-1, Math.min(1, ty / tl))); // nose down as the chute goes down
}

export function poseOnTrack(/** @type {import('./types/nia15d').Track} */ tr, /** @type {number} */ s, /** @type {import('./types/nia15d').TrackPose} */ out) {
  const n = tr.points.length;
  const u = (((s % tr.length) + tr.length) % tr.length) / tr.step;
  const i = Math.floor(u) % n;
  const t = u - Math.floor(u);
  const a = tr.points[i];
  const b = tr.points[(i + 1) % n];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const l = Math.hypot(dx, dy, dz) || 1;
  out.x = a.x + dx * t; out.y = a.y + dy * t; out.z = a.z + dz * t;
  out.tx = dx / l; out.ty = dy / l; out.tz = dz / l;
  return out;
}

/** @template P @param {import('./types/nia15d').FairArea} area @param {(at: import('./types/nia15d').XYZ) => P} areaPerch @param {import('./types/nia15d').TrackPose} pose */
export function buildCoaster(area, areaPerch, pose) {
  const R = area.rides;
  const g = R.coaster;
  const tr = g.track;
  const L = tr.length;
  const cars = g.cars.map((c, i) => makeSeat(`coaster-car-${i}`, 'coaster', 'car', i, {
    behind: c.userData.behind ?? i * g.carGap, seatY: c.userData.seat.y, s: 0, px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 1, pitch: 0, ears: false,
  }));
  const N = Math.ceil(L / 0.1);
  const ds = L / N;
  const yAt = (/** @type {number} */ i) => poseOnTrack(tr, g.stationS + i * ds, pose).y;
  let top = 0;
  let topY = -Infinity;
  for (let i = 0; i <= N; i++) { const y = yAt(i); if (y > topY) { topY = y; top = i; } }
  const v = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    v[i] = i <= top ? RIDE.COASTER_LIFT
      : Math.min(RIDE.COASTER_TOP, Math.sqrt(RIDE.COASTER_LIFT ** 2 + 2 * RIDE.COASTER_G * Math.max(0, topY - yAt(i))));
  }
  v[0] = 0;
  v[N] = 0;
  for (let i = 0; i < N; i++) v[i + 1] = Math.min(v[i + 1], Math.sqrt(v[i] * v[i] + 2 * RIDE.COASTER_PUSH * ds));
  for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * RIDE.COASTER_BRAKE * ds));
  const at = new Float64Array(N + 1); // seconds after leaving at which the head car is i * ds along
  for (let i = 0; i < N; i++) at[i + 1] = at[i] + (2 * ds) / (v[i] + v[i + 1]);
  const k = at[N] / (RIDE.COASTER_LAP - RIDE.COASTER_WAIT);
  for (let i = 0; i <= N; i++) { v[i] *= k; at[i] /= k; }
  let fastest = 0;
  for (let i = 0; i <= N; i++) fastest = Math.max(fastest, v[i]);
  return {
    track: tr, length: L, stationS: g.stationS, cars, N, ds, v, at, scale: k, fastest, hillTop: top * ds,
    platform: areaPerch(area.anchors.coasterPlatform), station: area.anchors.coasterStation ?? null, s: g.stationS, d: 0, speed: 0, waiting: true, shift: 0,
  };
}

export function setCoaster(/** @type {ReturnType<typeof buildCoaster>} */ coaster, /** @type {import('./types/nia15d').TrackPose} */ pose, /** @type {number} */ T) {
  const tau = (((T + coaster.shift) % RIDE.COASTER_LAP) + RIDE.COASTER_LAP) % RIDE.COASTER_LAP - RIDE.COASTER_WAIT;
  let d = 0;
  let speed = 0;
  if (tau > 0) {
    let lo = 0;
    let hi = coaster.N;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (coaster.at[mid] <= tau) lo = mid; else hi = mid;
    }
    const span = coaster.at[hi] - coaster.at[lo] || 1;
    const f = Math.min(1, Math.max(0, (tau - coaster.at[lo]) / span));
    d = (lo + f) * coaster.ds;
    speed = coaster.v[lo] + (coaster.v[hi] - coaster.v[lo]) * f;
  }
  coaster.waiting = tau <= 0;
  coaster.d = d;
  coaster.speed = speed;
  coaster.s = coaster.stationS + d;
  for (let i = 0; i < coaster.cars.length; i++) {
    const c = coaster.cars[i];
    c.s = coaster.s - c.behind;
    poseOnTrack(coaster.track, c.s, pose);
    c.px = pose.x; c.py = pose.y; c.pz = pose.z;
    c.tx = pose.tx; c.ty = pose.ty; c.tz = pose.tz;
    const hl = Math.hypot(pose.tx, pose.tz) || 1;
    // the seat, `seatY` along the car's own up (it leans with the car on a slope)
    c.x = pose.x - (pose.ty * pose.tx / hl) * c.seatY;
    c.y = pose.y + hl * c.seatY;
    c.z = pose.z - (pose.ty * pose.tz / hl) * c.seatY;
    c.yaw = Math.atan2(pose.tx, pose.tz) + Math.PI;
    c.pitch = Math.asin(Math.max(-1, Math.min(1, pose.ty)));
    c.ears = speed > 3.5; // ears back when it gets going
  }
}
