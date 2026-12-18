// =============================================================================
// THE GREENHOUSE'S GARDENER AND HIS DAY (beauty pass 14, 2026-11-28). Dots only, in the seasons layer's existing pooled Points (the slots are
// handed in by greenhouseseasons.js, like the festive ones): no mesh, no triangle, no caster, no light, no collider, no word, no gameplay effect.
// A little round gardener in a straw hat keeps the day by the real clock (the hour arrives as a number, never read here):
//   * MORNING (6 to 10:30): he walks the kitchen bed with his can, a gentle spray arc falls on the soil and ripples spread;
//   * MIDDAY (10:30 to 14:30): he pushes a wheelbarrow of pots round the Palm House's aisles on a slow loop;
//   * AFTERNOON (14:30 to 17:30): he sits by the potting bench while his radio hums (the tune is greenhousebeds.js) and notes drift up;
//   * DUSK (a dusk walk, or the real evening to dawn): the court lamps and the shed lantern glow with warm pools on the ground.
// Surprises, by the walk's hash (rare): a tiny frog hops between the pots and cold frames by the shed; a rare orchid opens in a soft spotlight in
// the Orchid Room when she comes near (a soft chime, once a walk, only on the walk's own audio and only while unmuted).
// Reduced motion: ONE still picture at every hour (the gardener stands at the bench, the barrow is parked, the radio is silent and the lamps
// half lit, the frog sits, the orchid is open). Lite: fewer drops and notes. The bare rung hides the Points (render/baregate.js).
// PLACE JOBS (src/jobs/places/greenhouse.js): on a job walk the job DRIVES this one gardener through jobFlags.gardener = { on, x, z, fx, fz, walking, hat, arm, ax, az, wave }: she stands where it says, hatless (a bird has it), her arm raised toward (ax, az);
// no second figure. Off, nothing here changes.
// Pure functions of the walk's seconds, the hour handed in and the hash of the walk (no random number, no clock of its own).
// =============================================================================
import { hash01 } from './warehouselook.js';
import { GH_STORY_SALT } from './greenhousestory.js';
import * as P from './greenhouseplan.js';
import { ORCHID_ROOM } from './greenhouserooms.js';

const SALT = GH_STORY_SALT + 140;
const TAU = Math.PI * 2;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const win = (/** @type {number} */ h, /** @type {number} */ a, /** @type {number} */ b, r = 0.5) => sst((h - a) / r) * sst((b - h) / r); // 1 inside [a, b], easing over r hours at each edge

export const GARDEN_COUNT = 80;
export const ROLL_FROG = 0.3, ROLL_ORCHID = 0.35;
export const DAY = Object.freeze({ water: [6, 10.5], barrow: [10.5, 14.5], radio: [14.5, 17.5] });
export const BARROW = Object.freeze({ x0: -4.6, x1: 4.6, z0: -14, z1: -4.8, speed: 0.7, start: 4 });
export const ORCHID = Object.freeze({ x: (ORCHID_ROOM.x0 + ORCHID_ROOM.x1) / 2 + 1.5, z: (ORCHID_ROOM.z0 + ORCHID_ROOM.z1) / 2, near: 6.5 });
export const RADIO = Object.freeze({ x: P.POTTING.x - 1.0, y: P.POTTING.h + 0.12, z: P.POTTING.z + 0.05 });
export const FROG_ROUTE = Object.freeze([[14, 24], [17.5, 22.2], [20.5, 22.2], [17.5, 22.2]]);
const POOL = 7, POOLC = [1, 0.7, 0.3];
const SPOT = Object.freeze({ x: P.POTTING.x + 0.4, z: P.POTTING.z + 1.2 }); // where he stands or sits by the bench
const PARK = Object.freeze({ x: 23.6, z: 18.8 }); // the barrow parked by the shed

/** which part of his day it is, 0..1 each, and how lit the lamps are (a pure function of the hour; reduced motion is one still picture) */
export function phaseOf(/** @type {number} */ hour, /** @type {{ dusk?: boolean, reducedMotion?: boolean }} */ { dusk = false, reducedMotion = false } = {}) {
  if (reducedMotion) return { water: 0, barrow: 0, radio: 0, lamps: 0.5, still: 1 };
  const h = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 12;
  const night = h >= 17 ? sst((h - 17) / 2) : h < 6 ? 1 : 1 - sst((h - 6) / 1.5);
  return { water: win(h, DAY.water[0], DAY.water[1]), barrow: win(h, DAY.barrow[0], DAY.barrow[1]), radio: win(h, DAY.radio[0], DAY.radio[1]), lamps: dusk ? 1 : night, still: 0 };
}

/** where the wheelbarrow is on its loop after s metres: { x, z, fx, fz } (fx, fz the way it faces) */
export function barrowAt(/** @type {number} */ s) {
  const { x0, x1, z0, z1 } = BARROW, a = z1 - z0, b = x1 - x0, per = 2 * (a + b);
  let d = ((s % per) + per) % per;
  if (d < a) return { x: x1, z: z1 - d, fx: 0, fz: -1 }; // north along the east side
  d -= a;
  if (d < b) return { x: x1 - d, z: z0, fx: -1, fz: 0 };
  d -= b;
  if (d < a) return { x: x0, z: z0 + d, fx: 0, fz: 1 };
  d -= a;
  return { x: x0 + d, z: z1, fx: 1, fz: 0 };
}
export const barrowSpeedTotal = () => 2 * ((BARROW.z1 - BARROW.z0) + (BARROW.x1 - BARROW.x0));

/** the frog's place after `clock` seconds: hops of about a metre, a short rest between (a pure function) */
export function frogAt(/** @type {number} */ clock, still = false) {
  const R = FROG_ROUTE, n = R.length;
  /** @type {number[]} */ const seg = [], total = R.reduce((t, p, i) => { const q = R[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); seg.push(l); return t + l; }, 0);
  const HOP = 0.95, CYCLE = 2.1, AIR = 0.7;
  const k = still ? 1 : Math.floor(clock / CYCLE), f = still ? 0 : (clock - k * CYCLE) / AIR; // f: 0..1 in the air, above 1 at rest
  const air = f > 0 && f < 1;
  const d0 = k * HOP + (f >= 1 ? HOP : air ? sst(f) * HOP : 0);
  let d = ((d0 % total) + total) % total;
  let i = 0;
  while (d > seg[i] && i < n - 1) { d -= seg[i]; i++; }
  const p = R[i], q = R[(i + 1) % n], u = seg[i] > 0 ? d / seg[i] : 0;
  return { x: p[0] + (q[0] - p[0]) * u, z: p[1] + (q[1] - p[1]) * u, lift: air ? 0.28 * 4 * f * (1 - f) : 0 };
}

export function createGardener({ reducedMotion = false, lite = false, hour = 12, dusk = false, visits = 0, season = 'summer', audio = null, force = null, jobFlags = null } = /** @type {any} */ ({})) {
  const ph = phaseOf(hour, { dusk, reducedMotion });
  const frogOn = force && force.frog !== undefined && force.frog !== null ? !!force.frog : hash01(visits, 15, SALT) < ROLL_FROG;
  const orchidOn = force && force.orchid !== undefined && force.orchid !== null ? !!force.orchid : hash01(visits, 16, SALT) < ROLL_ORCHID;
  const st = { bloom: 0, chimed: false, spot: 0, phase: ph, frog: frogOn, orchid: orchidOn, spray: 0 };
  const INK = [0.16, 0.1, 0.08], HAT = [0.98, 0.82, 0.35], FACE = [1, 0.78, 0.62], APRON = [0.2, 0.5, 0.95], LEGS = [0.45, 0.32, 0.2];
  const COPPER = [0.85, 0.5, 0.25], DROP = [0.55, 0.78, 1], POT = [0.82, 0.4, 0.25], LEAF = [0.28, 0.68, 0.25];
  const WARM = [1, 0.78, 0.4], PET = [0.75, 0.25, 0.9], FROG = [0.3, 0.75, 0.25];
  const NOTE = [[1, 0.85, 0.35], [1, 0.6, 0.7], [0.55, 0.85, 1]];
  const bed = P.KITCHEN_BED;
  const lamps = [...P.COURT_LAMPS.map((l) => [l.x, 2.62, l.z]), [P.SHED.door.x - 0.3, 1.3, P.SHED.door.z - 1.4]];

  let lastClock = 0;
  function dots(/** @type {{ put: (j: number, x: number, y: number, z: number, rgb: number[], a: number, s: number) => void, hide: (j: number) => void, j0: number, clock: number, cat?: { x: number, z: number } | null }} */ { put, hide, j0, clock, cat = null }) {
    let j = j0;
    const dt = Math.min(0.25, Math.max(0, clock - lastClock)); lastClock = clock;
    const still = reducedMotion, mv = still ? 0 : 1;
    // ---- who is where: the strongest part of his day wins; the rest of the time he is away (reduced motion: a still picture at the bench)
    const J = jobFlags?.gardener?.on ? jobFlags.gardener : null; // a place job drives her (the whole day sits out while it does)
    const aw = J ? 0 : ph.water, ab = J ? 0 : ph.barrow, ar = J ? 0 : ph.radio;
    const here = J ? 1 : still ? 1 : Math.max(aw, ab, ar);
    let gx = SPOT.x, gz = SPOT.z, fx = 0, fz = -1, sway = 0;
    let swept = 0, bend = 0, headTurn = 0;
    if (J) { gx = J.x; gz = J.z; fx = J.fx; fz = J.fz; sway = still || !J.walking ? 0 : 0.05 * Math.sin(clock * 9); } else if (!still && aw >= ab && aw >= ar) {
      swept = Math.sin(clock * 0.3);
      gx = bed.x - 0.5 + 1.1 * swept; gz = bed.z - 1.95; fz = 1; sway = 0.04 * Math.sin(clock * 3.3);
    } else if (!still && ab >= ar) {
      const s = BARROW.start + clock * BARROW.speed * mv, b = barrowAt(s);
      gx = b.x - b.fx * 1.35; gz = b.z - b.fz * 1.35; fx = b.fx; fz = b.fz; sway = 0.03 * Math.sin(clock * 4.1);
      bend = 0.08 * Math.sin(clock * 1.2 + Math.PI / 2); // slight forward bend at peak of push cycle
    } else if (!still && ar >= aw && ar >= ab && ar > 0) {
      headTurn = 0.12 * Math.sin(clock * 0.8); // subtle head turn toward radio
    } // (all these animations are gated behind !still, so reduced motion shows the same frame always)
    // the gardener: hat, face, apron, legs (four round dots stacked, the way a little round person reads from the play camera)
    const gb = (still ? 0.0 : 0.04 * Math.sin(clock * 5.7)) * (ab > 0.5 ? 1 : 0) + (J && J.walking && !still ? 0.05 * Math.abs(Math.sin(clock * 9)) : 0); // (a job's walk hops a little)
    const sit = !still && ar >= aw && ar >= ab && ar > 0 ? 0.28 : 0;
    const part = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ rgb, /** @type {number} */ al, /** @type {number} */ sz) => { put(j++, x, y, z, INK, 0.7 * al, sz * 1.2); put(j++, x, y, z, rgb, al, sz); }; // a dark rim under each colour keeps the round figure crisp
    part(gx + sway, 0.32 - sit * 0.2, gz, LEGS, 0.97 * here, 0.9);
    part(gx + sway, 0.98 - sit * 0.7 + gb - bend, gz, APRON, 0.97 * here, 1.8);
    part(gx + sway - fx * 0.02 + headTurn, 1.5 - sit + gb, gz - fz * 0.02, FACE, 0.97 * here, 0.72);
    part(gx + sway, 1.95 - sit + gb, gz, HAT, J && !J.hat ? 0 : 0.97 * here, 0.95); // (hatless on a job walk until the bird gives it back)
    // ---- his can and the spray (morning only)
    const canA = aw * (still ? 0 : 1);
    const liftPhase = !still ? Math.sin(clock * 2.0 + Math.PI / 2) : 0; // 0 at start, 1 at peak, 0 at trough
    const canLift = !still ? 0.12 * liftPhase * liftPhase : 0; // smoother lift that peaks and returns
    const cx = gx + 0.55, cy = 0.96 + 0.05 * Math.sin(clock * 2.0) * mv + canLift, cz = gz + 0.5;
    put(j++, cx, cy, cz, COPPER, 0.97 * canA, 0.62);
    put(j++, cx + 0.3, cy + 0.1, cz + 0.22, COPPER, 0.97 * canA, 0.24);
    put(j++, cx - 0.1, cy + 0.28, cz, [0.6, 0.35, 0.2], 0.97 * canA, 0.3);
    const dropN = lite ? 5 : 8;
    st.spray = canA;
    for (let i = 0; i < 8; i++, j++) {
      if (i >= dropN || !(canA > 0.05)) { hide(j); continue; }
      const f = (clock * 1.25 + i / dropN) % 1, lx = cx + 0.38 + 0.2 * f, lz = cz + 0.28 + 0.72 * f;
      put(j, lx, 0.98 + 0.3 * 4 * f * (1 - f) - 0.62 * f * f - 0.34 * f, lz, DROP, 0.95 * canA * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, f * 1.2 + 0.1))), 0.3);
    }
    for (let i = 0; i < 3; i++, j++) { // ripples spreading on the wet bed, where the spray lands
      if (!(canA > 0.05)) { hide(j); continue; }
      const u = (clock * 0.7 + i / 3) % 1;
      put(j, cx + 0.58 + 0.5 * (i - 1), 0.52, cz + 1.02 - 0.15 * i, [0.85, 0.94, 1], 0.7 * canA * (1 - u), 0.45 + 1.2 * u);
    }
    // ---- the wheelbarrow of pots (midday loops; parked by the shed otherwise; reduced motion: parked)
    {
      const b = ab > 0.02 && !still ? barrowAt(BARROW.start + clock * BARROW.speed) : { x: PARK.x, z: PARK.z, fx: 1, fz: 0 };
      const rx = -b.fz, rz = b.fx; // to her right
      const at = (/** @type {number} */ f, /** @type {number} */ side, /** @type {number} */ y) => [b.x + b.fx * f + rx * side, y, b.z + b.fz * f + rz * side];
      const aB = 0.97;
      let p = at(0.0, 0, 0.5); put(j++, p[0], p[1], p[2], [0.62, 0.45, 0.28], aB, 1.15);
      p = at(0.25, 0, 0.52); put(j++, p[0], p[1], p[2], [0.7, 0.52, 0.32], aB, 0.9);
      p = at(0.62, 0, 0.26); put(j++, p[0], p[1], p[2], [0.18, 0.18, 0.2], aB, 0.55);
      p = at(-0.55, 0.28, 0.58); put(j++, p[0], p[1], p[2], [0.5, 0.35, 0.2], aB, 0.26);
      p = at(-0.55, -0.28, 0.58); put(j++, p[0], p[1], p[2], [0.5, 0.35, 0.2], aB, 0.26);
      p = at(0.18, 0.2, 0.82); put(j++, p[0], p[1], p[2], POT, aB, 0.5);
      p = at(-0.18, -0.15, 0.82); put(j++, p[0], p[1], p[2], POT, aB, 0.5);
      p = at(0.18, 0.2, 1.1); put(j++, p[0], p[1], p[2], LEAF, aB, 0.55);
      p = at(-0.18, -0.15, 1.1); put(j++, p[0], p[1], p[2], topFlower(clock * mv), aB, 0.5);
    }
    // ---- the radio on the bench, and its notes while it plays
    const radioA = ar * (still ? 0 : 1);
    put(j++, RADIO.x, RADIO.y, RADIO.z, [0.7, 0.42, 0.26], 0.97, 0.38);
    put(j++, RADIO.x, RADIO.y + 0.03, RADIO.z - 0.1, [1, 0.95, 0.8], 0.97, 0.12);
    for (let i = 0; i < 3; i++, j++) {
      if (!(radioA > 0.03) || (lite && i === 2)) { hide(j); continue; }
      const u = (clock * 0.25 + i / 3) % 1;
      put(j, RADIO.x + 0.2 * u + 0.18 * Math.sin(clock * 1.4 + i * 2.1), RADIO.y + 0.25 + 0.95 * u, RADIO.z + 0.1 * i, NOTE[i], 0.95 * radioA * Math.sin(Math.PI * u), 0.32);
    }
    // ---- the lamps: a warm halo up on the lantern and a soft pool on the ground (the winter glow of pass 12 is the halo already)
    const L = ph.lamps, flick = still ? 1 : 0.94 + 0.06 * Math.sin(clock * 2.1);
    for (let i = 0; i < 3; i++) {
      const [lx, ly, lz] = lamps[i], lit = L > 0.02;
      if (season === 'winter' || !lit) hide(j); else put(j, lx, ly, lz, WARM, 0.42 * L * flick, 3.0);
      j++;
      for (let q = 0; q < POOL; q++, j++) { // the pool on the ground: small soft discs round the foot (one big disc would be cut by the paving)
        if (!lit) { hide(j); continue; }
        const a = ((q - 1) / (POOL - 1)) * TAU, r = q === 0 ? 0 : 1.15, ox = i < 2 ? 0 : -0.2, oz = i < 2 ? 0 : 0.6;
        put(j, lx + ox + Math.cos(a) * r, 0.09, lz + oz + Math.sin(a) * r, POOLC, 0.34 * L * flick, q === 0 ? 3.2 : 2.3);
      }
    }
    // ---- the rare orchid in its spotlight (opens as she comes near, at dusk; reduced motion: open)
    const ox = ORCHID.x, oz = ORCHID.z;
    const nearD = cat ? Math.hypot(cat.x - ox, cat.z - oz) : 1e9;
    const evening = still ? 1 : Math.max(ph.lamps, dusk ? 1 : 0);
    let bloom = 0;
    if (orchidOn) {
      bloom = still ? 1 : st.bloom;
      if (!still) {
        const want = nearD < ORCHID.near && evening > 0.4 ? 1 : 0;
        st.bloom += (want - st.bloom) * Math.min(1, dt * 0.5);
        bloom = st.bloom;
        if (want && bloom > 0.5 && !st.chimed) { st.chimed = true; try { if (audio && typeof audio === 'object' && audio.isMuted?.() === false) audio.chime?.(); } catch { /* sound is optional */ } }
      }
    }
    const oa = orchidOn ? Math.max(still ? 1 : 0.25 * evening, bloom) : 0;
    const spot = orchidOn ? (still ? 1 : Math.max(0.25 * evening, bloom)) : 0;
    st.spot = spot;
    put(j, ox, 0.62, oz, [0.3, 0.65, 0.3], oa > 0.02 ? 0.97 : 0, 0.3); j++;
    put(j, ox, 0.22, oz, [0.5, 0.3, 0.2], oa > 0.02 ? 0.97 : 0, 0.8); j++;
    for (let k = 0; k < 5; k++, j++) {
      const a = (k / 5) * TAU + 0.4, r = 0.08 + 0.4 * bloom;
      if (!(oa > 0.02)) { hide(j); continue; }
      put(j, ox + Math.cos(a) * r, 1.0 + 0.05 * bloom, oz + Math.sin(a) * r * 0.9, k % 2 ? PET : [1, 0.4, 0.8], 0.97 * Math.min(1, 0.35 + bloom), 0.55 + 0.7 * bloom);
    }
    if (oa > 0.02) put(j, ox, 1.02 + 0.05 * bloom, oz, [1, 0.8, 0.2], 0.97, 0.4); else hide(j);
    j++;
    for (let k = 0; k < 3; k++, j++) { // the spotlight's cone: three soft pale discs stacked up the beam, and the pool where it lands
      if (!(spot > 0.02)) { hide(j); continue; }
      put(j, ox, 0.7 + 0.8 * k, oz, [1, 0.94, 0.7], 0.26 * spot * (1 - 0.25 * k), 4.2 + 0.6 * k);
    }
    for (let k = 0; k < 3; k++, j++) { // sparkles round the open flower
      if (!(bloom > 0.3)) { hide(j); continue; }
      const u = still ? 0.25 + 0.25 * k : (clock * 0.4 + k / 3) % 1, a = k * 2.1 + clock * 0.5 * mv;
      put(j, ox + Math.cos(a) * 0.45, 0.9 + 0.8 * u, oz + Math.sin(a) * 0.4, [1, 0.95, 0.7], 0.9 * bloom * Math.sin(Math.PI * u), 0.2);
    }
    // ---- the frog hopping between pots and cold frames
    for (let k = 0; k < 2; k++, j++) {
      if (!frogOn) { hide(j); continue; }
      const f = frogAt(clock * mv, still);
      put(j, f.x + 0.02 * k, 0.16 + f.lift + 0.09 * k, f.z, k ? [0.9, 1, 0.75] : FROG, 0.97, k ? 0.22 : 0.64);
    }
    // a job's gardener: one arm, three dots from the shoulder, raised toward (ax, az) (pointing; waving swings it)
    for (let a = 0; a < 3; a++, j++) {
      if (!J || !(J.arm > 0.02)) { hide(j); continue; }
      const sw = J.wave && !still ? 0.35 * Math.sin(clock * 8) : 0, k = 0.5 + 0.45 * a, ux = J.ax - gx, uz = J.az - gz, ul = Math.hypot(ux, uz) || 1;
      put(j, gx + (ux / ul) * k * J.arm + sw * a, 1.3 + (0.3 + 0.4 * a) * J.arm, gz + (uz / ul) * k * J.arm, FACE, 0.97, 0.62);
    }
    for (; j < j0 + GARDEN_COUNT; j++) hide(j);
    return j - j0;
  }
  return { state: st, dots, count: GARDEN_COUNT };
}

function topFlower(/** @type {number} */ clock) { return [0.95, 0.55 + 0.15 * Math.sin(clock * 0.3), 0.7]; } // the pink flower on the barrow's top pot
