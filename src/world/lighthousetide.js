// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 11 (2026-11-28), the tide and the keeper's day. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress.
// Two pooled Points (one soft-edged solid, one additive), fixed slots only, nothing is made or grown while she walks:
//   TIDE     a slow tide by the real clock (about 12.4 h). At low tide the five rock pools show starfish and tiny crabs, the strand takes a wet sheen; at high tide the waves reach
//            higher up the beach (lighthousealive.js reads `ref.v`, -1 low .. 1 high, to move its foam and wet band). The pools' own water is not touched.
//   THE DAY  the keeper's routine in small ways: washing on the line in the morning, a lantern at the cottage door from dusk, a cup of tea steaming on the bench at tea time, the
//            keeper's cat asleep on the step at night.
//   THE FERRY a far ferry crosses the east sea on a slow loop, lit at dusk, with ONE soft horn at the middle of a crossing (the shared four-accent cap: sound.ferry -> accent).
//   THE BOTTLE on a rare walk (a hash of the room seed) a bottle washes up on the strand, glints, and a small paper sprite drifts back out. Nothing to pick up.
// Clock: the real hour comes in (`hour`) and the walk's own seconds add to it; no Date here. `clock: 'off'` freezes it at `hour` (the tests and the picture page). The
// shared caps (lighthousecaps.js): glow 'tide' (the additive points), event level 'surprise' raised by the ferry, the horn takes an accent slot. Reduced motion: still
// poses (no bob, no steam, no drift, no horn). Lite: no sheen, no wet sand. No random number: a hash of a counter.
// =============================================================================
import * as THREE from 'three';
import { dotTex } from './lighthouseweather.js';
import { POOLS as PLAN_POOLS } from './lighthouseplan.js';
import { atlasTex, patchAtlas, KIND } from './lighthousesprites.js';
import { bus } from '../events.js';
import { drawNight, nightAt, NT } from './lighthousenight.js';
import { drawDetail32, D32 } from './lighthousedetail32.js'; // pass 32: an owl on the cottage ridge at night
import { drawDetail33, D33 } from './lighthousedetail33.js'; // pass 33: a snail on the lawn by day
import { drawDetail34, D34 } from './lighthousedetail34.js'; // pass 34: a dragonfly over the lawn by day
import { drawDetail35, D35 } from './lighthousedetail35.js'; // pass 35: a robin hopping on the lawn by day
import { drawDetail37, D37 } from './lighthousedetail37.js'; // pass 37: a ladybird on a grass blade by day
import { drawDetail36, D36 } from './lighthousedetail36.js'; // pass 36: a frog sitting and leaping on the lawn at dusk
import { drawDetail38, D38 } from './lighthousedetail38.js'; // pass 38: dust motes drifting through the lamp's beam on clear nights
import { drawDetail31, D31 } from './lighthousedetail31.js'; // pass 31: a hedgehog on the lawn; the duck hen turns round
import { drawDetail30, D30 } from './lighthousedetail30.js'; // pass 30: a duck hen and her ducklings on the strand; the atlas's second row
import { drawDetail29, D29 } from './lighthousedetail29.js'; // pass 29: the keeper feeding the gulls, shells washing up, the dew web's strands
import { drawDetail28, D28 } from './lighthousedetail28.js'; // pass 28: a starfish ring, a paper boat, a dew web
import { drawDetail27, D27 } from './lighthousedetail27.js'; // pass 27: a crab's tracks, rain drops in the beam, a climber chalking up the pinnacle
import { drawDetail26, D26 } from './lighthousedetail26.js'; // pass 26: geese in a V, a gull and a chip, flying fish
import { drawDetail25, D25 } from './lighthousedetail25.js'; // pass 25: a boat home at dusk, plankton sparks, a stray dog, the tern's splash ring
import { drawDetail24, D24 } from './lighthousedetail24.js'; // pass 24: a sailor mending a net, a diving tern, a bell buoy
import { drawDetail23, D23 } from './lighthousedetail23.js'; // pass 23: a cat's prints in the wet sand, swallows, far heat lightning
import { drawDetail22, D22 } from './lighthousedetail22.js'; // pass 22: puffins, a seal pup, a far kite-surfer, a dawn mist
import { drawDetail21, D21 } from './lighthousedetail21.js'; // pass 21: crabs sparring, a postal boat, a rare aurora
import { drawDetail20, D20 } from './lighthousedetail20.js'; // pass 20: fishing nets, a night ship, a rare kite
import { drawDetail19, D19 } from './lighthousedetail19.js'; // pass 19: the lamplighter, a boat being mended, a sandcastle
import { drawDetail18, D18 } from './lighthousedetail18.js'; // pass 18: a weather vane, gull chicks, tide-pool life, a rare first hop
import { drawDetail17, D17 } from './lighthousedetail17.js'; // pass 17: a heron, moths, bats, a rare otter and rabbit
import { drawDetail16, D16 } from './lighthousedetail16.js'; // pass 16: butterflies, fireflies, a rare turtle and balloon, the whale's long back
import { drawDetail15, D15, SIZE } from './lighthousedetail15.js'; // pass 15: the keeper's rooms, a dinghy, a shoal, jellyfish, a rare whale, rain ripples

const POOLS = PLAN_POOLS.map((q) => [q.x, q.z, q.r]); // the plan's six rock pools (x, z, radius)

const TAU = Math.PI * 2;
/** @param {number} u */
const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
/** @param {number} n */
const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** @param {number} h @param {number} a @param {number} b */
const band = (h, a, b, f = 0.6) => sst((h - a) / f) * sst((b - h) / f); // 1 inside [a, b] hours, easing over f hours at each end
export const TD = Object.freeze({ period: 12.42, high: 6.2, ferryEvery: 330, ferrySpan: 150, ferryX: 60, ferryZ: 60, bottleEvery: 4, bottleAt: 25, bottleLife: 80 });
const LINE = Object.freeze({ x: -37.8, y: 7.8, z: [-6.4, -5.85, -5.3] }); // the washing line west of the cottage (its four cloths fill the first half)
const LAMP = Object.freeze({ x: -29.3, y: 7.95, z: -6.2 }); // beside the cottage door
const STEP = Object.freeze({ x: -28.7, y: 6.12, z: -7.4 }); // the cottage door's step
const CATSPOT = Object.freeze({ dx: 0.9, dy: 0.5, dz: 0.9 }); // where the keeper's cat lies, off the post's sight line
const MUG = Object.freeze({ x: -12.05, y: 6.56, z: -5.5 }); // on the bench's seat
const CLOTH = Object.freeze([[0.86, 0.74, 0.94], [0.62, 0.9, 0.74], [0.98, 0.72, 0.78]]);

/** The tide, 1 at high water and 0 at low, from the hour. Pure. */
/** @param {number} hour */
export const tideAt = (hour) => 0.5 + 0.5 * Math.cos(((hour - TD.high) / TD.period) * TAU);
/** The keeper's day, each 0..1, from the hour. Pure. */
/** @param {number} hour */
export function dayAt(hour) {
  const h = ((hour % 24) + 24) % 24;
  return { wash: band(h, 6.8, 11.6), tea: band(h, 15.4, 16.8, 0.3), dusk: Math.max(band(h, 17.4, 24.4, 0.8), band(h + 24, 17.4, 24.4, 0.8), band(h, 0, 6.2, 0.8)), sleep: Math.max(band(h, 20.5, 24.5, 0.8), band(h + 24, 20.5, 24.5, 0.8), band(h, 0, 5.2, 0.8)) };
}
/** Whether a walk in room `seed` finds the bottle (rare). Pure. */
/** @param {number | string | null | undefined} seed */
export const bottleWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 3 + 17) * TD.bottleEvery) === 0;
/** The ferry's place in the loop at walk second t: { on, k 0..1 along the crossing }. Pure. */
/** @param {number} t */
export function ferryAt(t, still = false) {
  if (still) return { on: true, k: 0.4 };
  const ph = (t + 70) % TD.ferryEvery; return { on: ph < TD.ferrySpan, k: ph / TD.ferrySpan };
}

const DETAILS = [NT, D15, D16, D17, D18, D19, D20, D21, D22, D23, D24, D25, D26, D27, D28, D29, D30, D31, D32, D33, D34, D35, D36, D37, D38]; // (every pass's pooled slots: add the new pass here)
/** The pooled point counts of the tide module { solid, glow } for a rung: the base plus every pass's own. Pure. */
/** @param {boolean} lite */
export const slots = (lite) => ({ solid: (lite ? 32 : 64) + DETAILS.reduce((a, d) => a + (lite ? d.solidLite : d.solid), 0), glow: (lite ? 10 : 22) + DETAILS.reduce((a, d) => a + (lite ? d.glowLite : d.glow), 0) });

export function createLighthouseTide({ scene, ground = null, sound = null, hour = 12, clock = null, tide = null, wx = null, shoot = null, whale = null, turtle = null, balloon = null, heron = null, otter = null, rabbit = null, mend = null, ship = null, kite = null, duel = null, post = null, aurora = null, puffin = null, pup = null, surf = null, mist = null, sailor = null, tern = null, buoy = null, boat = null, plankton = null, dog = null, geese = null, gullchip = null, fish = null, trail = null, drops = null, climber = null, cluster = null, paper = null, web = null, duck = null, hog = null, owl = null, snail = null, dragon = null, robin = null, frog = null, lady = null, feed = null, shells = null, prints = null, swallows = null, heat = null, chicks = null, fledge = null, dust = null, seed = null, reducedMotion = false, lite = false, bottle = null, season = null } = /** @type {any} */ ({})) {
  const motion = !reducedMotion; const frozen = clock === 'off'; const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ground?.y ? ground.y(x, z) : 0);
  const { solid: NS, glow: NG } = slots(lite); const N = NS + NG;
  const cold = season === 'winter'; // (in winter the keeper's hat and scarf hang on the line instead: lighthouseseasons.js)
  const ref = { v: 0, level: 0.5 }; // v: -1 low .. 1 high, read by the sea's foam (lighthousealive.js)
  /** @type {import('../types/lighthousetide.js').LighthouseTideState} */
  const st = { hour: Number.isFinite(+hour) ? +hour : 12, tide: 0.5, day: dayAt(12), ferry: 0, horned: -1, bottle: 0, bottleOn: bottle === 'now' || bottleWalk(seed), meowAt: -99, counts: { horn: 0, meow: 0, sweep: 0, wish: 0, whale: 0, puff: 0, tap: 0, hop: 0, mend: 0 }, night: { d: 0, pass: 0, wished: false }, shoot: 0, whale: 0, hearth: 0, d15: { sang: false } };
  let meowed = false; const offMeow = bus.on('tip:did', (/** @type {{ id?: string } | null | undefined} */ e) => { if (e && e.id === 'call') meowed = true; }); // pass 13: her meow, answered by the crabs (they scuttle) and the keeper's cat (it lifts its head)
  const forced = tide !== null && tide !== undefined && tide !== '' && Number.isFinite(+tide) ? +tide : null;
  const pos = [new Float32Array(NS * 3), new Float32Array(NG * 3)]; const col = [new Float32Array(NS * 3), new Float32Array(NG * 3)]; const siz = [new Float32Array(NS), new Float32Array(NG)]; const kind = new Float32Array(NS); // (kind: which drawn shape of lighthousesprites.js a solid point wears)
  let nS = 0; let nG = 0; let disposed = false; let gw = 0;
  /** @param {number | boolean} add @param {number} x @param {number} y @param {number} z @param {number} s @param {number} r @param {number} g @param {number} b */
  const put = (add, x, y, z, s, r, g, b, kd = 0) => { // one point of a frame (hidden when its size is 0)
    const a = add ? 1 : 0; const i = add ? nG++ : nS++; if (i >= (add ? NG : NS)) return;
    pos[a][i * 3] = x; pos[a][i * 3 + 1] = y; pos[a][i * 3 + 2] = z; siz[a][i] = s; if (!add) kind[i] = kd; const q = add ? 1 : 2.2; col[a][i * 3] = r ** q; col[a][i * 3 + 1] = g ** q; col[a][i * 3 + 2] = b ** q; // (vertex colours are linear: the solids' sRGB-ish picks are lowered to read as painted)
  };

  let view = /** @type {{ lit?: unknown, cam?: unknown } | null} */ (null); // pass 14: the lamp's beam and the camera, from the life (the sweep)
  /** @param {number} t @param {number} gk */
  function frame(t, gk) {
    nS = 0; nG = 0; gw = 0; if (meowed) { meowed = false; st.meowAt = t; st.counts.meow++; }
    const T = st.tide; const low = sst((0.5 - T) / 0.4); const D = st.day;
    // THE POOLS at low tide: two starfish and a tiny crab at each, the crab sidling a little; the strand's wet sheen
    if (low > 0.02) for (let p = 0; p < POOLS.length; p++) {
      const [x, z, r] = POOLS[p]; const y = gy(x, z) + 0.2;
      for (let s = 0; s < 2; s++) { const a = hash(p * 5 + s) * TAU; const d = r * (0.15 + 0.4 * hash(p * 7 + s)); put(0, x + Math.cos(a) * d, y, z + Math.sin(a) * d, SIZE.starfish * low, s ? 0.98 : 0.84, s ? 0.4 : 0.2, s ? 0.1 : 0.46, KIND.star); }
      const sc = motion ? sst(1 - (t - st.meowAt) / 2.6) : 0; const w = motion ? Math.sin(t * 0.5 + p * 1.7) + sc * 2.2 * Math.sin(t * 9 + p * 2.3) : 0; const a = hash(p * 11) * TAU; put(0, x + Math.cos(a) * r * 0.45 + w * 0.3, y + 0.03, z + Math.sin(a) * r * 0.45, SIZE.crab * low, 0.9, 0.16, 0.08, KIND.crab);
      if (!lite) { put(1, x, y + 0.04, z, 1.4 * low, 0.5, 0.62, 0.7); gw += 0.02 * low; } // (a wet shine on the pool's rim)
    }
    if (!lite && low > 0.02) for (let i = 0; i < 10; i++) { // wet sand: sheen glints low down the strand, twinkling
      const z = -2 + i * 4.6; const x = 34.6 - low * 1.4 + 0.5 * Math.sin(i * 2.1); 
      { const tw = motion ? 0.6 + 0.4 * Math.sin(t * 1.3 + i * 2.4) : 0.8; put(1, x + 0.6, gy(x, z) + 0.16, z, 0.7 * tw * low, 0.55, 0.62, 0.7); gw += 0.01 * low; }
    }
    // THE KEEPER'S DAY
    if (D.wash > 0.02 && !cold) for (let k = 0; k < 3; k++) { const sw = motion ? 0.07 * Math.sin(t * 1.2 + k * 1.9) : 0; const c = CLOTH[k]; put(0, LINE.x + sw, LINE.y, LINE.z[k], 0.5 * D.wash, c[0], c[1], c[2]); put(0, LINE.x + sw, LINE.y - 0.3, LINE.z[k], 0.5 * D.wash, c[0], c[1], c[2]); }
    if (D.tea > 0.02) {
      put(0, MUG.x, MUG.y + 0.08, MUG.z, SIZE.mugBench * D.tea, 0.3, 0.5, 0.8, KIND.mug);
      for (let k = 0; k < 3; k++) { const u = motion ? ((t * 0.45 + k / 3) % 1) : (k + 0.5) / 3; put(0, MUG.x + 0.05 * Math.sin(u * 6 + k), MUG.y + 0.3 + 0.8 * u, MUG.z, (0.3 + 0.35 * u) * D.tea * Math.sin(u * Math.PI), 0.98, 0.98, 0.99, KIND.wisp); }
    }
    if (D.dusk > 0.02) { const fl = motion ? 0.85 + 0.15 * Math.sin(t * 5.3) * Math.sin(t * 2.1) : 0.9; put(1, LAMP.x, LAMP.y, LAMP.z, 0.75 * D.dusk * fl, 1, 0.74, 0.38); gw += 0.1 * D.dusk; put(1, LAMP.x, LAMP.y - 1.5, LAMP.z + 0.2, 1.7 * D.dusk * fl, 0.5, 0.34, 0.15); } // (a pool of warm light on the step)
    if (D.sleep > 0.02) { // the keeper's cat, a ginger loaf with ears, tail and a pale chest, breathing slowly; it sleeps on the open front of the step, clear of the porch post
      const br = motion ? 1 + 0.05 * Math.sin(t * 1.5) : 1; const up = t - st.meowAt < 3.2; put(0, STEP.x + CATSPOT.dx, STEP.y + CATSPOT.dy + (up ? 0.1 : 0), STEP.z + CATSPOT.dz, (up ? 1.45 : 1.25) * D.sleep * br, 0.84, 0.44, 0.2, up ? KIND.catUp : KIND.cat); // (her meow: it lifts its head for three seconds)
    }
    // THE FERRY, east, crossing the horizon with its lights at dusk
    const f = ferryAt(t, !motion); st.ferry = f.on ? 1 : 0;
    if (f.on) {
      const u = f.k; const fz = TD.ferryZ - 2 * TD.ferryZ * u; const e = sst(u / 0.1) * sst((1 - u) / 0.1); const dir = -1; const x = TD.ferryX;
      for (let k = 0; k < 13; k++) put(0, x, 0.75 + 0.25 * Math.sin((k / 12) * Math.PI), fz + dir * (k - 6) * 0.5, 2.6 * e, 0.2, 0.24, 0.3); // hull
      put(0, x, 1.55, fz - dir * 0.6, 1.7 * e, 0.9, 0.9, 0.9); put(0, x, 1.55, fz + dir * 0.4, 1.5 * e, 0.9, 0.9, 0.9); put(0, x, 2.4, fz + dir * 1.4, 1.0 * e, 0.78, 0.3, 0.24); // cabin, funnel
      const nl = D.dusk * e; if (nl > 0.02) { put(1, x, 1.7, fz - dir * 3.4, 1.1 * nl, 1, 0.82, 0.5); put(1, x, 1.7, fz + dir * 3.4, 0.9 * nl, 1, 0.82, 0.5); put(1, x - 1.0, 1.2, fz, 0.8 * nl, 0.4, 1, 0.5); gw += 0.1 * nl; }
      st.ferry = e;
      if (motion && f.k > 0.5 && st.horned !== Math.floor((t + 70) / TD.ferryEvery) && !frozen) { st.horned = Math.floor((t + 70) / TD.ferryEvery); try { if (sound?.ferry?.()) st.counts.horn++; } catch { /* optional */ } }
    }
    // THE BOTTLE, on a rare walk: it comes in on the foam, glints, and the paper drifts back out
    st.bottle = 0;
    if (st.bottleOn) {
      const u = (t - (bottle === 'now' ? 1 : TD.bottleAt)) / TD.bottleLife;
      if (u > 0 && u < 1) {
        const z = 8 + 24 * hash((Number(seed) || 0) + 5); const a = motion ? sst(u / 0.1) : 1; const x = 35.6 + 0.5 * a; const y = gy(x, z) + 0.14; st.bottle = a;
        if (u < 0.55 || !motion) { put(0, x, y + 0.18, z, SIZE.bottle * a, 0.42, 0.78, 0.55, KIND.bottle); const tw = motion ? 0.55 + 0.45 * Math.sin(t * 2.6) : 0.8; put(1, x, y + 0.25, z, 0.8 * a * tw * (u < 0.5 ? 1 : sst((0.55 - u) / 0.05)), 1, 0.95, 0.75); gw += 0.04 * a; }
        else { const q = (u - 0.55) / 0.45; const e = sst(q / 0.15) * sst((1 - q) / 0.3); put(0, x + 8 * q, y + 0.5 + 0.25 * Math.sin(q * 14), z + 1.5 * Math.sin(q * 5), 0.24 * e, 0.98, 0.95, 0.85); } // the paper lifts off the water and drifts out
      }
    }
    // pass 14: the keeper's evening and the night sea (lighthousenight.js)
    gw += drawNight({ put, st, t, hour: st.hour, motion, lite, wx, view, sound, tideV: ref.v, shoot, seed, frozen });
    // pass 15: small living details and rare surprises (lighthousedetail15.js)
    gw += drawDetail15({ put, st, t, hour: st.hour, motion, lite, wx, sound, seed, whale, nt: nightAt(st.hour), frozen });
    // pass 16: butterflies, fireflies, a rare turtle and balloon (lighthousedetail16.js)
    gw += drawDetail16({ put, st, t, hour: st.hour, motion, lite, wx, sound, seed, gy, turtle, balloon, cold, nt: nightAt(st.hour), frozen });
    // pass 17: a heron, moths, bats, a rare otter and rabbit (lighthousedetail17.js)
    gw += drawDetail17({ put, st, t, hour: st.hour, motion, lite, wx, sound, seed, gy, heron, otter, rabbit, cold, tideLevel: st.tide, frozen });
    // pass 18: a weather vane, gull chicks, tide-pool life, a rare first hop (lighthousedetail18.js)
    gw += drawDetail18({ put, st, t, hour: st.hour, motion, lite, wx, sound, seed, gy, chicks, fledge, season, tideLevel: st.tide, frozen });
    // pass 19: the lamplighter, a boat being mended, a sandcastle (lighthousedetail19.js)
    gw += drawDetail19({ put, st, t, hour: st.hour, motion, lite, wx, sound, gy, mend, lit: view?.lit, tideLevel: st.tide, frozen });
    // pass 20: fishing nets, a night ship, a rare kite (lighthousedetail20.js)
    gw += drawDetail20({ put, st, t, hour: st.hour, motion, lite, wx, seed, gy, ship, kite, frozen });
    // pass 21: crabs sparring, a postal boat, a rare aurora (lighthousedetail21.js)
    gw += drawDetail21({ put, st, t, hour: st.hour, motion, lite, wx, seed, gy, tideLevel: st.tide, duel, post, aurora, frozen });
    // pass 22: puffins, a seal pup, a far kite-surfer, a dawn mist (lighthousedetail22.js)
    gw += drawDetail22({ put, st, t, hour: st.hour, motion, lite, wx, seed, gy, tideLevel: st.tide, season, puffin, pup, surf, mist, frozen });
    // pass 23: a cat's prints in the wet sand, swallows, far heat lightning (lighthousedetail23.js)
    gw += drawDetail23({ put, st, t, hour: st.hour, motion, lite, wx, seed, gy, tideLevel: st.tide, season, prints, swallows, heat, frozen });
    // pass 24: a sailor mending a net, a diving tern, a bell buoy (lighthousedetail24.js)
    const ring = { s: 0, x: 0, z: 0, k: 0 };
    gw += drawDetail24({ put, st, ring, t, hour: st.hour, motion, lite, wx, seed, gy, season, sailor, tern, buoy, frozen });
    // pass 25: a boat home at dusk, plankton in the surf, a stray dog, the tern's splash ring (lighthousedetail25.js)
    gw += drawDetail25({ put, t, hour: st.hour, motion, lite, wx, seed, gy, boat, plankton, dog, ring, frozen });
    // pass 26: geese in a V, a gull stealing a chip, flying fish (lighthousedetail26.js)
    gw += drawDetail26({ put, t, hour: st.hour, motion, lite, wx, seed, gy, season, geese, gullchip, fish, frozen });
    // pass 27: a crab's tracks, rain drops catching the beam, a climber on the pinnacle (lighthousedetail27.js)
    gw += drawDetail27({ put, t, hour: st.hour, motion, lite, wx, seed, gy, tideLevel: st.tide, view, trail, drops, climber, frozen });
    // pass 28: a starfish ring, a paper boat, a dew web (lighthousedetail28.js)
    gw += drawDetail28({ put, t, hour: st.hour, motion, lite, wx, seed, gy, tideLevel: st.tide, cluster, paper, web, frozen });
    // pass 29: the keeper feeding the gulls, shells washing up, the web's strands (lighthousedetail29.js)
    gw += drawDetail29({ put, t, hour: st.hour, motion, lite, wx, seed, gy, tideLevel: st.tide, feed, shells, web, frozen });
    // pass 30: a duck hen and her ducklings (lighthousedetail30.js)
    gw += drawDetail30({ put, t, hour: st.hour, motion, lite, wx, seed, gy, tideLevel: st.tide, duck, frozen, cam: view?.cam });
    // pass 31: a hedgehog on the lawn (lighthousedetail31.js)
    gw += drawDetail31({ put, t, hour: st.hour, motion, lite, wx, seed, gy, hog, cold, frozen, cam: /** @type {{ x: number, z: number } | undefined} */ (view?.cam) });
    // pass 32: an owl on the cottage ridge (lighthousedetail32.js)
    gw += drawDetail32({ put, t, nt: nightAt(st.hour), motion, lite, wx, seed, owl, frozen });
    // pass 33: a snail on the lawn (lighthousedetail33.js)
    gw += drawDetail33({ put, t, hour: st.hour, motion, lite, wx, seed, gy, snail, cold, frozen });
    // pass 34: a dragonfly over the lawn (lighthousedetail34.js)
    gw += drawDetail34({ put, t, hour: st.hour, motion, lite, wx, seed, gy, dragon, cold, frozen, cam: view?.cam });
    // pass 35: a robin hopping on the lawn (lighthousedetail35.js)
    gw += drawDetail35({ put, t, hour: st.hour, motion, lite, wx, seed, gy, robin, frozen, cam: view?.cam });
    // pass 37: a ladybird on a grass blade (lighthousedetail37.js)
    gw += drawDetail37({ put, t, hour: st.hour, motion, lite, wx, seed, gy, lady, cold, frozen });
    // pass 38: dust motes drifting through the lamp's beam on clear nights (lighthousedetail38.js)
    gw += drawDetail38({ put, t, hour: st.hour, motion, lite, wx, view, dust, frozen });
    // pass 36: a frog on the lawn at dusk (lighthousedetail36.js)
    gw += drawDetail36({ put, t, hour: st.hour, motion, lite, wx, seed, gy, frog, frozen, cam: view?.cam });
    // the shared caps: the ferry raises the surprise level, the additive points count in the glow budget
    try { sound?.hearth?.(st.hearth); } catch { /* optional */ }
    const cp = sound?.caps; if (cp) { cp.raise('surprise', Math.max(st.ferry * 0.5, st.shoot * 0.6, st.whale * 0.5, (st.turtle || 0) * 0.4, (st.balloon || 0) * 0.4, (st.otter || 0) * 0.4, (st.rabbit || 0) * 0.3, (st.fledge || 0) * 0.3)); cp.glow('tide', gw); }
    const gk2 = cp ? cp.gk() : 1;
    for (let i = 0; i < nG * 3; i++) col[1][i] *= gk2;
    for (let i = nS; i < NS; i++) siz[0][i] = 0;
    for (let i = nG; i < NG; i++) siz[1][i] = 0;
  }

  const tex = dotTex(); const atlas = atlasTex();
  /** @param {number} n0 @param {string} name @param {boolean} add @param {number} a */
  const mk = (n0, name, add, a) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos[a], 3)); geo.setAttribute('color', new THREE.BufferAttribute(col[a], 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(siz[a], 1)); if (!add) geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    const m = new THREE.PointsMaterial({ map: add ? tex : atlas, size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, alphaTest: add ? 0.01 : 0.35, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !add });
    if (add) m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aSize;\nvoid main() {').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;'); }; else patchAtlas(m); // (the solids are crisp little drawn bodies, not soft sprites: lighthousesprites.js)
    const p = new THREE.Points(geo, m); p.name = name; p.frustumCulled = false; p.renderOrder = 8; Object.assign(p.userData, { noCast: true, noContactShadow: true, noMerge: true });
    scene?.add(p); return { p, geo, n: n0 };
  };
  const solid = mk(NS, 'lighthouse:tide-solid', false, 0); const glow = mk(NG, 'lighthouse:tide-glow', true, 1);

  /** One frame: t is the walk's seconds, dt the frame's. */
  /** @param {number} dt @param {number} t */
  function update(dt, t, v = null) {
    if (disposed) return; view = v;
    st.hour = (Number.isFinite(+hour) ? +hour : 12) + (frozen ? 0 : t / 3600);
    const target = forced !== null ? forced : tideAt(st.hour); st.tide += (target - st.tide) * (1 - Math.exp(-Math.max(0, dt) / 1.5)); if (frozen || forced !== null) st.tide = target;
    st.day = dayAt(st.hour); ref.v = (st.tide - 0.5) * 2; ref.level = st.tide;
    frame(t, 1);
    solid.geo.attributes.position.needsUpdate = true; solid.geo.attributes.color.needsUpdate = true; solid.geo.attributes.aSize.needsUpdate = true; solid.geo.attributes.aKind.needsUpdate = true;
    glow.geo.attributes.position.needsUpdate = true; glow.geo.attributes.color.needsUpdate = true; glow.geo.attributes.aSize.needsUpdate = true;
    solid.p.visible = nS > 0; glow.p.visible = nG > 0;
  }
  function dispose() { if (disposed) return; disposed = true; offMeow?.(); for (const g of [solid, glow]) { scene?.remove(g.p); g.geo.dispose(); g.p.material.dispose(); } tex.dispose?.(); atlas.dispose?.(); }
  return { update, dispose, ref, state: st, solid: solid.p, glow: glow.p, frame };
}
