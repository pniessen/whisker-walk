// The Greenhouse's little living things: the pure motion curves and the constants they read (split out of greenhouseliving.js, a pure move).
// Nothing here makes a THREE object; every function is a pure function of the walk's seconds, the hour, the season and the hash of the walk.
import { hash01 } from './warehouselook.js';
import { GH_STORY_SALT } from './greenhousestory.js';
import * as P from './greenhouseplan.js';

export const SALT = GH_STORY_SALT + 150;
export const TAU = Math.PI * 2;
export const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const md = (/** @type {number} */ a, /** @type {number} */ m) => ((a % m) + m) % m;
export const hr24 = (/** @type {number} */ h) => (Number.isFinite(h) ? md(h, 24) : 12);

// LIVING_COUNT (below, after the last area's slots) is the sum of: 7 of pass 56 (a rare garden slug crawling across the south lawn, silver trail behind; the kite's diamond straightened, string 6 dots: 23 in all);    20 of pass 55 (a rare kite on a string over the south lawn);    8 of pass 53 (a rare paper plane thrown across the south lawn);     8 of pass 52 (a rare chain of four soap bubbles floating up off the fountain);     8 of pass 51 (a rare paper boat drifting round the fountain basin) and 3 more for the dove (eye ring, two grey wing tips; 14 in all);     11 of pass 50 (a rare white dove on the west court lamp);     7 of pass 49 (a goldfish circling the fountain basin);     16 of pass 48 (a rare hen leading three chicks across the south lawn);     26 of pass 46 (a rare peacock fanning its train on the south lawn; the fawn's body dots 1.2x and lighter);     9 of pass 45 (a woodpecker on the birdhouse pole; the fawn's body, legs and spots redrawn with 9 more dots in its 24);     15 of pass 44 (a spotted fawn on the south lawn);     16 of pass 41 (a fox cub, 12; four more dots on the sleeping bat);     21 of pass 40 (a sparrow dust-bathing on the south lawn, a bat roosting under the shed eave);     15 of pass 39 (a rare grass snake slithering across the south lawn; the mantis moved to the lavender with two more dots);    8 of pass 38 (a praying mantis on the tomato cane);    29 of pass 37 (gardener's gloves with a mouse in the cuff, a dragonfly perching on the seed packet stick);    21 of pass 36 (wing arcs for the hummingbird, a chrysalis that splits and lets out a butterfly, a chick at the birdhouse door);   16 of pass 35 (rare hummingbird at the lavender, a pond skater on the fountain);    24 of pass 34 (cricket 1.5x with legs and feelers, hedgehog with spines and snout, a newt by the fountain);   24 of pass 33 (rare hedgehog drinking at the fountain, cricket chirping on a stone);   18 of pass 32 (rare kingfisher dives at the fountain, fireflies rise from the lawn at dusk);  15 of pass 31 (skep and toad redrawn, grasshopper on the lawn);  46 of pass 30 (bee skep with streaming bees, rare toad under the can, rare robin's nest with a chick);  97 of pass 29 (spider spinning a web, rare bat stream from the shed roof, rare rabbit at the clover); 30 of pass 28 (frog on a lily pad in the fountain replacing the cane ladybirds, mouse redrawn with 4 more, rare squirrel, lavender + bumblebee); 42 of pass 27 (ladybirds on the cane, pumpkin vine, rare packet mouse, rare swallowtail, waggle dance, rare can rainbow); 32 of pass 26 (fledglings redrawn with 12 dots for 6, tomato cane of 6, rare wind-up duck, rare robin pulling a worm); 42 of pass 25 (basket blossoms, firefly jars, rare hoglets, rare fledglings); 71 of pass 24 (frost ferns redrawn with 72 dots for 18, moths at the court lamps, rare dung beetle, rare owl pellet on the shed roof);  43 of pass 23 (seed packet, rare snail race, rare tabby in the seed tray, frost ferns on the glass on a cold winter morning); 28 of pass 22 (bat redrawn with 10, birdhouse + rare wren, shooting star, rare balloon); 32 of pass 21 (scarecrow, crow, bat); 60 of pass 15 (one spare), 23 of pass 16, 17 of pass 17, 64 of pass 18 and 43 of pass 19 (the gnome redrawn: 9 more) and 33 of pass 20 (hedgehog, pinwheel, mole hill)
export const SOIL = 0.18; // the kitchen bed's earth: its top
export const ROLL_SUNFLOWER = 0.3, ROLL_MOUSE = 0.3, ROLL_SPARROW = 0.3, ROLL_LIZARD = 0.3, ROLL_TORTOISE = 0.3, ROLL_GNOME = 0.3, ROLL_ROBIN = 0.3;
export const GROW_SECS = 150; // the seedlings take this long to reach full height
export const SUNFLOWER = Object.freeze({ x: P.KITCHEN_BED.x + 1.7, z: P.KITCHEN_BED.z - 0.88, near: 5.5 });
export const SNAIL = Object.freeze({ x0: 17.4, x1: 19.4, z: 17.4, speed: 0.012 });
export const FLY_AT = Object.freeze({ x: P.FOUNTAIN.x, z: P.FOUNTAIN.z, r: 4.6 });
export const MOUSE_AT = Object.freeze({ x: P.POT_STACKS[0].x - 0.55, z: P.POT_STACKS[0].z + 0.1, h: P.POT_STACKS[0].h, scare: 3.4 });
export const BED_FLOWERS = 8; // the back row of marigolds and zinnias along the board (greenhouseparts.js kitchenBed)
export const flowerAt = (/** @type {number} */ i) => ({ x: P.KITCHEN_BED.x - P.KITCHEN_BED.w / 2 + 0.3 + i * ((P.KITCHEN_BED.w - 0.6) / (BED_FLOWERS - 1)), z: P.KITCHEN_BED.z - P.KITCHEN_BED.d / 2 + 0.3, y: 0.52 });
export const CATERPILLAR = Object.freeze({ x0: P.KITCHEN_BED.x - 1.7, x1: P.KITCHEN_BED.x - 0.3, z: P.KITCHEN_BED.z - P.KITCHEN_BED.d / 2, y: 0.33, speed: 0.012 });
export const DOWN_SEEDS = 6, DOWN_AT = Object.freeze({ x0: 21, x1: 31, z0: 5, z1: 9 });
export const SPARROW = Object.freeze({ cycle: 45, land: 2.5, leave: 13, gone: 15.5, rim: 2.5, y: 0.74, scare: 2.8 });
export const SPIDER = Object.freeze({ x: P.SHED.x - 2.6, z: P.SHED.z + P.SHED.d / 2 + 0.35, top: P.SHED.roof - 0.1, lo: 1.15, hi: 1.95 });
export const WORM = Object.freeze({ x0: 14.3, x1: 15.3, z: 19.7, speed: 0.01 });
export const CAN_DRIP = Object.freeze({ x: P.POTTING.canHome.x + 0.34, z: P.POTTING.canHome.z, y0: 0.3, every: 1.9 }); // under the spout of the can at its hook
export const LIZARD = Object.freeze({ x: P.COLD_FRAMES[0].x + 0.4, z: P.COLD_FRAMES[0].z - 0.1, y: P.COLD_FRAMES[0].h + 0.05, scare: 3.2 });
// ---- pass 18 (every height is a lift above the ground or a fraction of a plan height)
export const LIFT = Object.freeze({ ground: 0.1, cap: 0.16, stem: 0.07 });
export const RING = Object.freeze({ x: WORM.x0 - 1.7, z: WORM.z + 0.9, r: 0.42, n: 3, grow: 14 }); // the toadstool ring, beside the worm's path
export const WEB = Object.freeze({ x: P.SHED.x + 1.6, z: P.SHED.z + P.SHED.d / 2 + 0.35, y: P.SHED.roof * 0.74, r: 0.36 }); // above the rain barrel, on the shed's south wall
export const CHIME = Object.freeze({ x: P.SHED.door.x - 0.4, z: P.SHED.door.z + 1.1, top: P.SHED.roof * 0.86, rods: 5, gust: 0.55, gap: 30 });
export const PUDDLE = Object.freeze({ x: WORM.x1 + 1.4, z: WORM.z + 0.3, r: 0.8, rain: 0.3 });
export const TORTOISE = Object.freeze({ x0: 22, x1: 27, z: 7, speed: 0.07, scare: 3.2, shell: 0.17 });
// ---- pass 19
export const ANTS = Object.freeze({ x0: 15.2, x1: 17.0, z: 18.6, n: 7, speed: 0.05 });
export const DANDELION = Object.freeze({ x: 20.4, z: 8.6, stem: 0.55, near: 1.6, gust: 0.5, burst: 7, regrow: 70 });
export const SLEEP_FLOWER = 6; // the bee sleeps on this marigold of the bed's back row
export const GNOME = Object.freeze({ x: RING.x - 1.2, z: RING.z + 0.15, h: 0.95 });
export const GNOME_SLOTS = 18; // pass 20: redrawn with a proper silhouette (was 9)
// ---- pass 20
export const HEDGEHOG = Object.freeze({ x0: 17.4, x1: 21, z: 25.4, speed: 0.06, scare: 3 });
export const PINWHEEL = Object.freeze({ x: P.KITCHEN_BED.x - 2.6, z: P.KITCHEN_BED.z - 1.9, pole: 0.9, r: 0.5 });
export const MOLE = Object.freeze({ x: 23.2, z: 11.6, near: 2.2, far: 8.5, period: 22, show: 9 });
export const ROLL_HEDGEHOG = 0.3, ROLL_MOLE = 0.3;
// ---- pass 21
export const SCARECROW = Object.freeze({ x: P.KITCHEN_BED.x + 3.3, z: P.KITCHEN_BED.z - 0.2, h: 1.7, arm: 0.5 });
export const CROW = Object.freeze({ cycle: 50, land: 3, leave: 17, gone: 19, scare: 3.4 });
export const BAT = Object.freeze({ x: 21, z: 11.5, r: 4.2, y: 2.3 });
export const ROLL_CROW = 0.3, ROLL_BAT = 0.3;
export const BIRDHOUSE = Object.freeze({ x: 34, z: 21.6, pole: 1.5, period: 26, show: 15, scare: 3 });
export const STAR = Object.freeze({ cycle: 38, dur: 1.8, dx: 14, dy: -5, dz: 3.5 });
export const BALLOON = Object.freeze({ x0: 4, x1: 46, z: 5, y: 6.5, speed: 0.5 });
export const ROLL_WREN = 0.3, ROLL_STAR = 0.3, ROLL_BALLOON = 0.3;
// pass 23: a seed packet on a stick (flaps in the wind), a rare snail race on the second cold frame, a rare tabby asleep in the potting bench's seed tray, frost ferns on the glass on a winter morning
export const PACKET = Object.freeze({ x: P.KITCHEN_BED.x + 0.7, z: P.KITCHEN_BED.z + P.KITCHEN_BED.d / 2 + 0.3, stick: 0.4 });
export const RACE = Object.freeze({ x: P.COLD_FRAMES[1].x, z: P.COLD_FRAMES[1].z, y: P.COLD_FRAMES[1].h * 0.78 + 0.04, len: 1.5, cycle: 60, durA: 26, durB: 38 });
export const TABBY = Object.freeze({ x: P.POTTING.tray.x, z: P.POTTING.tray.z, y: P.POTTING.h + 0.07 });
export const FROST = Object.freeze({ n: 3, hour0: 4, hour1: 10.5, melt: 240 });
/** one frost fern's dots (x, y off its foot): an eight-dot stem, then three pairs of fronds slanting up and out from joints 2, 4 and 6, three, three and two dots long */
export const FERN = /** @type {number[][]} */ ([]); for (let k = 0; k < 8; k++) FERN.push([0, 0.1 * k]); for (const k of [2, 4, 6]) for (const sg of [-1, 1]) for (let m = 1; m <= (k === 6 ? 2 : 3); m++) FERN.push([sg * 0.11 * m, 0.1 * k + 0.07 * m]);
export const ROLL_RACE = 0.3, ROLL_TABBY = 0.3;
// pass 24: a rare dung beetle shoving a seed along the path's edge; a rare owl pellet on the shed's flat roof
export const BEETLE = Object.freeze({ x0: 14.6, x1: 19.4, z: SNAIL.z + 0.85, speed: 0.04 });
export const PELLET = Object.freeze({ x: P.SHED.x + 1.1, z: P.SHED.z + 0.5, y: P.SHED.roof + 0.1 });
export const ROLL_BEETLE = 0.3, ROLL_PELLET = 0.3;
// pass 25: firefly jars on the potting bench; rare hoglets behind the hedgehog (only when it walks) and rare fledglings on the scarecrow's far arm (only when the crow perches)
export const JARS = Object.freeze([0, 1, 2].map((q) => Object.freeze({ x: P.POTTING.x - 1.3 + 0.42 * q, z: P.POTTING.z + 0.12, y: P.POTTING.h + 0.02 })));
export const ROLL_HOGLETS = 0.5, ROLL_FLEDGE = 0.5;
// pass 26: a cane beside the middle seedling; a rare wind-up duck on the court's south edge; a rare robin pulling a worm on the lawn
export const CANE = Object.freeze({ x: P.SPROUT_SPOTS[2][0] - 0.3, z: P.SPROUT_SPOTS[2][1] + 0.02, h: 0.8 });
export const DUCK = Object.freeze({ x0: P.FOUNTAIN.x - 2.3, x1: P.FOUNTAIN.x + 2.3, z: P.FOUNTAIN.z + 4.6, cycle: 36, walk: 22, wind: 28 });
export const WORMER = Object.freeze({ x: 11.5, z: 24.5, cycle: 30, in: 3, pull0: 8, pull1: 14, swallow: 16.5, out: 22, gone: 24 });
export const ROLL_DUCK = 0.3, ROLL_WORMER = 0.3;
/** the wind-up duck at `clock`: how far along its walk (0..1), its speed (0..1: full, slowing, stopped), its key's turn (radians) and how visible it is (fades when the cycle starts over) */
export function duckAt(/** @type {number} */ clock, still = false) {
  if (still) return { u: 0.5, v: 0, key: 0.6, a: 1 };
  const D = DUCK, t = md(clock, D.cycle), tw = D.wind - D.walk;
  const dist = t < D.walk ? t : t < D.wind ? D.walk + (t - D.walk) * (1 - (t - D.walk) / (2 * tw)) : D.walk + tw / 2, v = t < D.walk ? 1 : t < D.wind ? 1 - (t - D.walk) / tw : 0;
  return { u: dist / (D.walk + tw / 2), v, key: dist * 1.7, a: Math.min(1, t / 1, (D.cycle - t) / 1.5) };
}
/** the worm-pulling robin at `clock`: whether it is there, how hard it pulls (0..1), how far the worm is swallowed (0..1); still: mid-pull */
export function wormerAt(/** @type {number} */ clock, still = false) {
  if (still) return { on: true, pull: 0.7, gulp: 0, hop: 0 };
  const W = WORMER, t = md(clock, W.cycle);
  if (t < W.in || t >= W.gone) return { on: false, pull: 0, gulp: 0, hop: 0 };
  return { on: true, pull: t < W.pull0 ? 0 : t < W.pull1 ? sst((t - W.pull0) / (W.pull1 - W.pull0)) : t < W.swallow ? 1 - sst((t - W.pull1) / (W.swallow - W.pull1)) : 0, gulp: sst((t - W.pull1 - 1) / (W.swallow - W.pull1 - 0.5)), hop: t < W.pull0 ? Math.max(0, Math.sin((t - W.in) * 5)) * (t < W.in + 1.3 ? 1 : 0) : 0 };
}
// pass 27: a pumpkin vine west of the kitchen bed (by season), a mouse at the seed packet, a resting swallowtail, a rainbow in the can's mist
export const VINE = Object.freeze({ x: P.KITCHEN_BED.x - 2.3, z: P.KITCHEN_BED.z + 0.6, len: 2.1 });
export const SWALLOW_FLOWER = 1;
export const RAINBOW = Object.freeze({ cycle: 26, in: 3, hold: 15, out: 19, r: 0.5 });
export const ROLL_NIBBLE = 0.3, ROLL_SWALLOW = 0.3, ROLL_RAINBOW = 0.3;
/** how grown the pumpkin vine is in `season` (0..1) and how ripe its pumpkin is (0 none, 0.5 green, 1 orange); still: the autumn picture, at every date */
export function vineAt(/** @type {string} */ season, still = false) {
  if (still) return { len: 1, ripe: 1 };
  return season === 'spring' ? { len: 0.4, ripe: 0 } : season === 'summer' ? { len: 0.8, ripe: 0.5 } : season === 'autumn' ? { len: 1, ripe: 1 } : { len: 0.15, ripe: 0 };
}
/** the swallowtail's wings: how open they are (0..1) at `clock`: open a while, then folds and opens slowly (still: half open) */
export const wingsAt = (/** @type {number} */ clock, still = false) => (still ? 0.8 : 0.55 + 0.45 * Math.sin(clock * 0.9) * (Math.sin(clock * 0.31) > -0.3 ? 1 : 0.2));
/** how bright the can's rainbow is at `clock` (fades in, holds, fades out, then waits; still: shown) */
export function rainbowAt(/** @type {number} */ clock, still = false) {
  if (still) return 1;
  const R = RAINBOW, t = md(clock, R.cycle);
  return t < R.in ? sst(t / R.in) : t < R.hold ? 1 : t < R.out ? 1 - sst((t - R.hold) / (R.out - R.hold)) : 0;
}
// pass 28: a frog on a lily pad in the fountain's basin, a squirrel burying an acorn on the lawn, a lavender clump with a bumblebee
export const PAD = Object.freeze({ x: P.FOUNTAIN.x - 0.8, z: P.FOUNTAIN.z + 1.7, y: 0.64 });
export const SQUIRREL = Object.freeze({ x: 11.2, z: 22.6, cycle: 46, start: 6, in: 3.5, dig: 8.5, sit: 4, out: 3.5, bury: 6.5, scare: 2.8 });
export const LAVENDER = Object.freeze({ x: 18.2, z: 12.6, hop: 6 });
export const ROLL_PAD = 0.5, ROLL_SQUIRREL = 0.3;
/** the squirrel's visit at `clock`: ph 0 away, 1 bounding in, 2 digging (t seconds in), 3 sitting up, 4 bounding off; k how far through the phase (still: digging) */
export function squirrelAt(/** @type {number} */ clock, still = false) {
  const Q = SQUIRREL;
  if (still) return { cycle: 0, ph: 2, k: 0.5, t: 4 };
  const cycle = Math.floor(clock / Q.cycle), t = clock - cycle * Q.cycle - Q.start;
  if (t < 0 || t >= Q.in + Q.dig + Q.sit + Q.out) return { cycle, ph: 0, k: 0, t: 0 };
  if (t < Q.in) return { cycle, ph: 1, k: t / Q.in, t: 0 };
  if (t < Q.in + Q.dig) return { cycle, ph: 2, k: (t - Q.in) / Q.dig, t: t - Q.in };
  if (t < Q.in + Q.dig + Q.sit) return { cycle, ph: 3, k: (t - Q.in - Q.dig) / Q.sit, t: 0 };
  return { cycle, ph: 4, k: (t - Q.in - Q.dig - Q.sit) / Q.out, t: 0 };
}
/** spike `q` (0..3) of the lavender clump: its top (x, z) and height h */
export const lavenderSprig = (/** @type {number} */ q) => ({ x: LAVENDER.x + [0, 0.24, -0.22, 0.06][q], z: LAVENDER.z + [0, 0.1, 0.12, -0.2][q], h: [0.55, 0.7, 0.48, 0.62][q] });
/** where the bumblebee is at `clock`: it rests on a spike for LAVENDER.hop seconds, then hops to the next (still: on the first) */
export function lavenderBee(/** @type {number} */ clock, still = false) {
  const n = Math.floor(clock / LAVENDER.hop), u = sst(((clock - n * LAVENDER.hop) / 1.1)), a = lavenderSprig(still ? 0 : ((n - 1) % 4 + 4) % 4), b = lavenderSprig(still ? 0 : n % 4), k = still ? 1 : u;
  return { x: a.x + (b.x - a.x) * k + 0.05, y: a.h + (b.h - a.h) * k + 0.1 + 0.2 * Math.sin(Math.PI * k) * (still ? 0 : 1), z: a.z + (b.z - a.z) * k - 0.03 };
}
// pass 29: a spider spinning an orb web on the north hedge, a rare stream of bats leaving the shed roof at dusk, a rare rabbit nibbling clover
export const SPIN = Object.freeze({ x: 12, z: 7.78, y: 0.55, r: 0.42, cycle: 56, spokes: 6, rings: 24, beads: 6 });
export const BATS = Object.freeze({ n: 5, cycle: 34, gap: 1.1, fly: 13, x: P.SHED.x, z: P.SHED.z, y: P.SHED.roof + 0.1 });
export const RABBIT = Object.freeze({ x: 14.4, z: 28.2, cycle: 52, stay: 38, scare: 3 });
export const ROLL_BATS = 0.3, ROLL_RABBIT = 0.3;
/** how far the web is spun at `clock`: spokes 0..1 (one by one), rings 0..1 (round and round), fade 1..0 (still: finished) */
export function spinAt(/** @type {number} */ clock, still = false) {
  if (still) return { spokes: 1, rings: 1, fade: 1, p: 0.85 };
  const p = (md(clock, SPIN.cycle)) / SPIN.cycle;
  return { spokes: clamp01(p / 0.3), rings: clamp01((p - 0.3) / 0.45), fade: p < 0.88 ? 1 : 1 - sst((p - 0.88) / 0.12), p };
}
/** where web ring dot `q` of `n` is: the spiral winds in from the rim; returns (dx, dy) from the hub */
export function webSpiral(/** @type {number} */ q, /** @type {number} */ n) { const sp = SPIN.spokes, ring = Math.floor(q / sp), s2 = q % sp, a = Math.PI * 0.5 + (s2 + 0.5 + 0.1 * ring) * (Math.PI * 2 / sp), r = SPIN.r * (0.94 - (0.78 * ring) / Math.max(1, n / sp - 1) * 0.9); return { dx: Math.cos(a) * r, dy: Math.sin(a) * r }; }
/** where bat `i` of the stream is `t` seconds after its start: leaves the roof, climbs and curves off west (u 0..1 of its flight; still: spread along the way) */
export function batStream(/** @type {number} */ i, /** @type {number} */ t, still = false) {
  const u = still ? 0.1 + 0.16 * i : clamp01(t / BATS.fly);
  const wob = Math.sin(u * 9 + i * 1.7) * 0.5 * u;
  return { u, x: BATS.x - 3 - 15 * u, y: BATS.y + 0.4 + 3.6 * Math.pow(u, 0.6) + wob * 0.3, z: BATS.z + 1 + 5 * u + 1.2 * Math.sin(u * 3 + i), flap: still ? 0.3 : Math.sin(t * 15 + i * 2) };
}
/** the rabbit's day: ph 0 away, 1 nibbling, 2 head up (ears high), 3 hopping off; k is how far through the hop (still: nibbling) */
export function rabbitAt(/** @type {number} */ clock, still = false) {
  if (still) return { cycle: 0, ph: 1, k: 0, t: 0 };
  const R = RABBIT, cycle = Math.floor(clock / R.cycle), t = clock - cycle * R.cycle;
  if (t >= R.stay + 1.4) return { cycle, ph: 0, k: 0, t };
  if (t >= R.stay) return { cycle, ph: 3, k: (t - R.stay) / 1.4, t };
  return { cycle, ph: (t % 9) > 7 ? 2 : 1, k: 0, t };
}
// pass 30: a bee skep with streaming bees, a rare toad under the can's hook, a rare robin's nest with a chick in the south hedge
export const HIVE = Object.freeze({ x: 32.6, z: 8.8, bees: 5, door: 0.3 });
export const TOAD = Object.freeze({ x: P.POTTING.canHome.x - 0.4, z: P.POTTING.canHome.z + 0.35, cycle: 11 });
export const NEST = Object.freeze({ x: 11.2, z: 30.55, y: 0.76, cycle: 40 });
export const ROLL_TOAD = 0.3, ROLL_NEST = 0.3;
// pass 31: a grasshopper that sits, crouches, leaps along an arc to a second spot and sits there, then leaps back
export const HOPPER = Object.freeze({ x: 18.6, z: 27.4, dx: 1.9, dz: -0.7, cycle: 15, leap: 0.55 });
/** the grasshopper: u 0..1 how far from its first spot to its second, h the leap's height, crouch 0..1 before a leap, dir +1 facing the second spot, feel 0..1 the feelers' twitch; still: sitting at the first spot */
export function hopperAt(/** @type {number} */ clock, still = false) {
  if (still) return { u: 0, h: 0, crouch: 0, dir: 1, feel: 0.5, t: 0 };
  const H = HOPPER, t = md(clock, H.cycle), half = H.cycle / 2, tl = t % half, there = t >= half, k = clamp01((tl - (half - H.leap)) / H.leap), leaping = tl >= half - H.leap;
  const u = leaping ? (there ? 1 - sst(k) : sst(k)) : there ? 1 : 0;
  return { u, h: leaping ? Math.sin(Math.PI * k) : 0, crouch: !leaping && tl > half - H.leap - 0.4 ? sst((tl - (half - H.leap - 0.4)) / 0.4) : 0, dir: leaping ? (there ? -1 : 1) : there ? -1 : 1, feel: 0.5 + 0.5 * Math.sin(t * 4.5), t };
}
// pass 32: a rare kingfisher that dives at the fountain; fireflies rising from the south lawn at dusk
export const KING = Object.freeze({ cycle: 20, dive: 9, scare: 2.8, y: 0.74 });
export const ROLL_KING = 0.3;
/** the kingfisher: o 0..1 how far out over the water, dy its height change, fish 0..1 (in its beak), splash 0..1, gulp 0..1 (swallowing), wing 0..1 spread; still: perched */
export function kingAt(/** @type {number} */ clock, still = false) {
  if (still) return { cycle: 0, o: 0, dy: 0, fish: 0, splash: 0, gulp: 0, wing: 0, turn: 0 };
  const K = KING, c = Math.floor(clock / K.cycle), t = md(clock, K.cycle) - K.dive, out = t >= 0 && t < 0.7, back = t >= 1.5 && t < 2.2;
  const o = out ? sst(t / 0.7) : t >= 0.7 && t < 1.5 ? 1 : back ? 1 - sst((t - 1.5) / 0.7) : 0;
  return { cycle: c, o, dy: (out || back) ? -0.28 * Math.sin(Math.PI * (out ? t / 0.7 : 1 - (t - 1.5) / 0.7) * 0.5) : t >= 0.7 && t < 1.5 ? -0.28 : 0, fish: t >= 1.2 && t < 3.2 ? 1 : 0, splash: t >= 0.7 && t < 1.5 ? Math.sin(Math.PI * (t - 0.7) / 0.8) : 0, gulp: t >= 2.6 && t < 3.2 ? (t - 2.6) / 0.6 : 0, wing: out || back ? 1 : 0, turn: Math.sin(clock * 0.9) };
}
/** firefly `i`: rises from its own spot on the lawn, blinking; u 0..1 the rise; still: part way up */
export function fireflyAt(/** @type {number} */ i, /** @type {number} */ clock, still = false) {
  const T = 6 + 1.1 * i, u = still ? 0.35 + 0.1 * i : md(clock / T + i * 0.29, 1), a = i * 1.7 + 0.4;
  return { x: 3 + 3.2 * i + 0.5 * Math.sin(a + (still ? 0 : clock * 0.4)), y: 0.25 + 1.4 * u, z: 25.2 + 1.1 * (i % 3) + 0.4 * Math.cos(a + (still ? 0 : clock * 0.3)), al: Math.sin(Math.PI * u) * (still ? 0.8 : 0.55 + 0.45 * Math.sin(clock * 3.1 + i * 2)) };
}
// pass 33: a rare hedgehog drinking at the fountain's west wall; a cricket chirping on a stone on the south lawn
export const SIP = Object.freeze({ x: P.FOUNTAIN.x - 3.7, z: P.FOUNTAIN.z + 0.4, scare: 3 });
export const CRICKET = Object.freeze({ x: 12.4, z: 26.3, burst: 3, len: 1.2 });
export const ROLL_SIP = 0.3;
/** the hedgehog's lapping: dip 0..1 (head down at the spill), drop 0..1 (a drop falling from the rim, then 1 at the spill with ring 0..1 spreading); still: head down, no drop */
export function sipAt(/** @type {number} */ clock, still = false) {
  if (still) return { dip: 1, drop: 0, ring: 0 };
  const lap = Math.max(0, Math.sin(clock * 2.6)), c = md(clock, 5), f = c < 0.8 ? c / 0.8 : 0;
  return { dip: lap * lap * 0.8 + 0.2, drop: f, ring: c >= 0.8 && c < 1.8 ? (c - 0.8) : 0 };
}
/** the cricket's chirp: s 0..1 how loud (pulses in bursts of three), feel -1..1 feeler sway; still: mid-chirp */
export function cricketAt(/** @type {number} */ clock, still = false) {
  if (still) return { s: 1, feel: 0 };
  const C = CRICKET, ph = md(clock, C.burst);
  return { s: ph < C.len ? Math.abs(Math.sin(Math.PI * ph / (C.len / 3))) : 0, feel: Math.sin(clock * 3.3) };
}
// pass 34: a newt on the damp stones east of the fountain by day
export const NEWT = Object.freeze({ x: P.FOUNTAIN.x + 3.5, z: P.FOUNTAIN.z - 2.2, run: 0.9, cycle: 20 });
/** the newt's walk: u 0..1 along its stones, dir +1/-1 (which way it faces), head 0..1 (lifted to look), sw -1..1 tail swish, step 0..1 leg swing; still: mid-way, head up, tail straight */
export function newtAt(/** @type {number} */ clock, still = false) {
  if (still) return { u: 0.5, dir: 1, head: 1, sw: 0, step: 0.5 };
  const c = md(clock, NEWT.cycle), fw = c < 4, bk = c >= 10 && c < 14, mv = fw || bk, p = fw ? sst(c / 4) : bk ? 1 - sst((c - 10) / 4) : c < 10 ? 1 : 0;
  return { u: p, dir: c >= 10 && c < 20 ? -1 : 1, head: mv ? 0 : sst(Math.min(1, ((c % 10) - 4) / 0.8)) * (1 - 0.3 * Math.abs(Math.sin(clock * 0.7))), sw: Math.sin(clock * (mv ? 5 : 1.6)) * (mv ? 1 : 0.5), step: mv ? 0.5 + 0.5 * Math.sin(clock * 7) : 0.5 };
}
// pass 35: a rare hummingbird at the lavender by day; a pond skater on the fountain's basin by day. Their slots follow pass 34's (named, so later tests need no literals)
export const HUMMING_AT = 793, HUMMING_DOTS = 13, SKATER_AT = HUMMING_AT + HUMMING_DOTS, SKATER_DOTS = 7;
export const HUMMER = Object.freeze({ cycle: 26, in: 1.4, hop: 5, out: 8.6, gone: 10, scare: 3 });
export const ROLL_HUMMER = 0.3;
// pass 36: the hummingbird's wings are two blur arcs; a rare chrysalis on a stem splits and a butterfly dries its wings and flies off (by day, not winter or heavy rain); a chick at the birdhouse door is fed by the wren. Slots follow the skater's
export const CHRY_AT = SKATER_AT + 7, CHRY_DOTS = 14, CHICK_AT = CHRY_AT + CHRY_DOTS, CHICK_DOTS = 3;
export const CHRY = Object.freeze({ x: 22.5, z: 21.5, h: 1.3, cycle: 60 });
export const ROLL_EMERGE = 0.3;
// pass 37: gardener's gloves with a mouse in one cuff, and a rare dragonfly perching on the seed packet's stick. Slots follow the chick's
export const GLOVES_AT = CHICK_AT + CHICK_DOTS, GLOVES_DOTS = 20, PERCH_AT = GLOVES_AT + GLOVES_DOTS, PERCH_DOTS = 9;
export const GLOVES = Object.freeze({ x: 24.6, z: 24.0, cycle: 15, scare: 2.4 });
export const ROLL_PERCH = 0.3, ROLL_GLOVES = 0.5;
export const PERCHER = Object.freeze({ cycle: 26, rest: 15, off: 1.4, gone: 6, back: 3.6, scare: 2.8 });
// pass 38: a rare praying mantis on the tomato cane; its slots follow the dragonfly's
export const MANTIS_AT = PERCH_AT + PERCH_DOTS, MANTIS_DOTS = 10;
export const ROLL_MANTIS = 0.3;
// pass 39: the mantis stands on the lavender's shortest spike (lime against purple); two more dots, the upper arm and the claw's hooked tip
export const MANTIS = Object.freeze({ cycle: 14, strike: 9, scare: 2.2, x: LAVENDER.x - 0.1, z: LAVENDER.z + 0.3, y: 0.42 });
// pass 39: a rare grass snake that slides across the south lawn in an S, flicking its tongue; its slots follow the mantis's
export const SNAKE_AT = MANTIS_AT + MANTIS_DOTS, SNAKE_DOTS = 13;
export const ROLL_SNAKE = 0.25;
// pass 40: a rare sparrow dust-bathing on a bare patch of the south lawn, and a rare bat asleep under the shed's eave; slots follow the snake's
export const DUST_AT = SNAKE_AT + SNAKE_DOTS, DUST_DOTS = 12, ROOST_AT = DUST_AT + DUST_DOTS, ROOST_DOTS = 13, ROOST_END = ROOST_AT + ROOST_DOTS;
export const ROLL_DUST = 0.25, ROLL_ROOST = 0.25;
// pass 41: a rare fox cub that trots across the south lawn at dusk and dawn, sniffs, looks up and trots on; its slots follow the roosting bat's
export const FOX_AT = ROOST_END, FOX_DOTS = 12, FOX_END = FOX_AT + FOX_DOTS, ROLL_FOX = 0.2;
// pass 42: a rare grey heron that stands on the fountain's north rim by day, turns its head, now and then strikes down at the water and comes up with a fish; flies off if she comes close
// (pass 43: a long S-neck of 4 dots, a thin dark crest line, two stilt legs of 2 dots each: 18 dots; the head is dot HERON_HEAD)
export const HERON_AT = FOX_END, HERON_DOTS = 18, HERON_END = HERON_AT + HERON_DOTS, HERON_HEAD = 11, ROLL_HERON = 0.2;
// pass 43: a rare magpie lands on the shed's flat roof by day, cocks its head, hops to a shiny bead, picks it up and flies off with it
export const MAGPIE_AT = HERON_END, MAGPIE_DOTS = 12, MAGPIE_END = MAGPIE_AT + MAGPIE_DOTS, ROLL_MAGPIE = 0.2;
// pass 44: a rare spotted fawn that steps onto the south lawn's west end by day, grazes, lifts its head with flicking ears and a white tail, and trots on
// (pass 45: the fawn gets a five-dot body ellipse, a third white spot and long legs of two dots each, the extra dots last in its block: 24 dots)
export const FAWN_AT = MAGPIE_END, FAWN_DOTS = 24, FAWN_END = FAWN_AT + FAWN_DOTS, ROLL_FAWN = 0.2;
// pass 45: a rare woodpecker clings to the birdhouse pole by day, climbs it in hops and drums with a red-capped head (a tiny tick per burst); gone when she is close or in rain
export const WOODP_AT = FAWN_END, WOODP_DOTS = 9, WOODP_END = WOODP_AT + WOODP_DOTS, ROLL_WOODP = 0.2;
// pass 46: a rare peacock walks onto the south lawn's east end by day, stands, raises a fan of eyespot-tipped feathers, shivers it and lowers it again; gone when she is close or in rain
export const PEA_AT = WOODP_END, PEA_DOTS = 26, PEA_END = PEA_AT + PEA_DOTS, ROLL_PEA = 0.2;
// pass 48: a rare hen leads three chicks onto the south lawn by day, scratches and pecks and walks on west; gone when she is close or in rain
export const HEN_AT = PEA_END, HEN_DOTS = 16, HEN_END = HEN_AT + HEN_DOTS, ROLL_HEN = 0.2;
// pass 49: a goldfish circles the fountain's basin by day, flicks its forked tail and now and then rises to the surface and leaves a ring
export const FISH_AT = HEN_END, FISH_DOTS = 7, FISH_END = FISH_AT + FISH_DOTS, ROLL_FISH = 0.4;
// pass 50: a rare white dove flies onto the west court lamp's globe by day, sits bobbing its head, now and then fluffs and fans its tail, and flies off; gone when she is close or in rain
export const DOVE_AT = FISH_END, DOVE_DOTS = 14, DOVE_END = DOVE_AT + DOVE_DOTS, ROLL_DOVE = 0.2;
// pass 51: a rare red paper boat drifts round the fountain basin by day, bobbing, its sail leaning, a faint wake behind; gone in rain
export const BOAT_AT = DOVE_END, BOAT_DOTS = 8, BOAT_END = BOAT_AT + BOAT_DOTS, ROLL_BOAT = 0.3;
// pass 52: a rare chain of four soap bubbles floats up off the fountain's top, drifts out over the basin and pops; gone in rain
export const BUB_AT = BOAT_END, BUB_DOTS = 8, BUB_END = BUB_AT + BUB_DOTS, ROLL_BUB = 0.3;
// pass 53: a rare folded paper plane is thrown across the south lawn by day, swoops, lands on its belly and rests, then fades; gone in rain
export const PLANE_AT = BUB_END, PLANE_DOTS = 8, PLANE_END = PLANE_AT + PLANE_DOTS, ROLL_PLANE = 0.3;
// pass 55: a rare red-and-yellow kite flies over the south lawn by day on a string from a peg, tail bows streaming; gone in rain or with her close
export const KITE_AT = PLANE_END, KITE_DOTS = 23, KITE_END = KITE_AT + KITE_DOTS, ROLL_KITE = 0.3;
// pass 56: a rare garden slug crawls slowly across the south lawn by day, feelers out, a silver trail behind it
export const SLUG_AT = KITE_END, SLUG_DOTS = 7, SLUG_END = SLUG_AT + SLUG_DOTS, ROLL_SLUG = 0.3;
export const LIVING_COUNT = SLUG_END;
export const MAGPIE = Object.freeze({ x: P.SHED.x - 1.3, z: P.SHED.z - 1.9, y: P.SHED.roof + 0.1, cycle: 36, land: 2.5, hop: 9, pick: 10.5, up: 12, fly: 14, gone: 16.5, reach: 1.0, scare: 3.6 });
/** the magpie: x/y/z offsets from its stand, head 0 (up) to 1 (down at the bead), cock (head tilt), bob (tail), carry 0/1 (bead in the beak), bead 0..1 (the bead on the roof), vis; still: standing, bead at its feet */
export function magpieAt(/** @type {number} */ clock, still = false) {
  const c = MAGPIE;
  if (still) return { x: 0, y: 0, head: 0, cock: 0, bob: 0, carry: 0, bead: 1, vis: 1 };
  const t = md(clock, c.cycle), l = 1 - sst(t / c.land), hk = sst((t - c.hop) / 1.4), f = sst((t - c.fly) / (c.gone - c.fly));
  const hopY = t > c.hop && t < c.pick ? 0.14 * Math.abs(Math.sin((t - c.hop) * 3.4)) : 0;
  const head = t < c.pick ? 0 : t < c.up ? sst((t - c.pick) / 0.5) * (1 - sst((t - c.up + 0.7) / 0.7)) : 0;
  return { x: -3.2 * l + c.reach * hk + 5 * f, y: 1.3 * l + hopY + 2.2 * f, head, cock: t > c.land && t < c.hop ? Math.sin(t * 2.1) : 0, bob: t > c.land && t < c.fly ? Math.sin(t * 3.3) : 0,
    carry: t >= c.pick + 0.4 && t < c.gone ? 1 : 0, bead: t < c.pick + 0.4 ? 1 : t > c.cycle - 2 ? sst((t - c.cycle + 2) / 2) : 0, vis: t < c.gone ? 1 : 0 };
}
export const FAWN = Object.freeze({ x0: 5.5, x1: 17.5, z: 27.2, stop: 11.5, cycle: 46, come: 6, graze: 16, up: 21, go: 27, scare: 4.5 });
/** the fawn: x along the lawn (west to east), head 0 (grazing) to 1 (up), step a 0..1 trot cycle (0 when still), ear a flick, wag the white tail, a 0..1 fade at the lawn's ends; still: standing, head up */
export function fawnAt(/** @type {number} */ clock, still = false) {
  const c = FAWN;
  if (still) return { x: c.stop, head: 1, step: 0, ear: 0, wag: 0, a: 1 };
  const t = md(clock, c.cycle), k = sst(t / c.come), g = sst((t - c.up) / (c.go - c.up)), walking = t < c.come || (t > c.up && t < c.go);
  const x = t < c.up ? c.x0 - 1.5 + (c.stop - c.x0 + 1.5) * k : c.stop + (c.x1 + 1.5 - c.stop) * g;
  const head = t < c.come ? 1 : t < c.graze ? 0.1 + 0.1 * Math.sin(t * 2.3) : t < c.up ? sst((t - c.graze) / 1.2) : 1;
  return { x, head, step: walking ? (t * 2.6) % 1 : 0, ear: t > c.graze && t < c.up + 2 ? Math.sin(t * 11) : 0, wag: t > c.graze + 1 && t < c.up ? Math.sin(t * 8) : 0, a: sst((x - (c.x0 - 1.5)) / 1.5) * sst((c.x1 + 1.5 - x) / 1.5) };
}
export const HERON = Object.freeze({ cycle: 34, strike: 9, down: 0.5, hold: 1.1, up: 1.1, gulp: 3, scare: 3.4, dz: 2.5 });
/** the heron's neck: s 0 (standing tall) to 1 (head down at the water), fish 0/1 (a fish in the beak), gulp 0..1 (swallowing), turn (head sway); still: standing tall */
export function heronAt(/** @type {number} */ clock, still = false) {
  const c = HERON, n = Math.floor(clock / c.cycle), t = md(clock, c.cycle) - c.strike;
  if (still) return { s: 0, fish: 0, gulp: 0, turn: 0 };
  const e1 = c.down, e2 = e1 + c.hold, e3 = e2 + c.up, s = t < 0 ? 0 : t < e1 ? sst(t / e1) : t < e2 ? 1 : t < e3 ? 1 - sst((t - e2) / c.up) : 0;
  const fish = n % 2 === 0 && t >= e2 && t < e3 + c.gulp ? 1 : 0;
  return { s, fish, gulp: fish ? sst((t - e3 - 1.4) / (c.gulp - 1.4)) : 0, turn: t < 0 || t > e3 ? Math.sin(clock * 0.8) : 0 };
}
export const FOX = Object.freeze({ x0: 11.4, x1: 17.4, z: 28.4, stop: 14.6, cycle: 40, come: 5, sniff: 12, look: 15.5, go: 21, scare: 4.5 });
/** the woodpecker on the birdhouse pole: a 0..1 fade, h its height up the pole (hops), tap a 0..1 head-forward drum, burst the 3 s window's number (a tick sounds once per window); still: clinging mid-pole */
export const PEA = Object.freeze({ x0: 34, x1: 23, stop: 29, z: 27.6, cycle: 46, come: 6, up: 10, down: 25, go: 30, walk: 8, scare: 3.8 });
/** the peacock: x along the lawn (it faces west), fan 0 (train trailing) to 1 (raised), shiver 0/1 while the fan stands, step a 0..1 stride cycle (0 when still), a 0..1 fade at the lawn's ends; still: standing with the fan up */
export function peaAt(/** @type {number} */ clock, still = false) {
  const c = PEA;
  if (still) return { x: c.stop, fan: 1, shiver: 0, step: 0, a: 1 };
  const t = md(clock, c.cycle), x = t < c.go ? c.x0 + 1.5 + (c.stop - c.x0 - 1.5) * sst(t / c.come) : c.stop + (c.x1 - 1.5 - c.stop) * sst((t - c.go) / c.walk);
  const fan = sst((t - c.up) / 2.5) * (1 - sst((t - c.down) / 2.5));
  return { x, fan, shiver: fan > 0.98 ? 1 : 0, step: t < c.come || (t > c.go && t < c.go + c.walk) ? (t * 1.7) % 1 : 0, a: sst((c.x0 + 1.5 - x) / 1.5) * sst((x - (c.x1 - 1.5)) / 1.5) };
}
export const HEN = Object.freeze({ x0: 21.5, x1: 8.5, stop: 15.5, z: 29.5, cycle: 40, come: 6, peck: 7, go: 22, walk: 7, scare: 3.6 });
/** the hen: x along the lawn (she faces west), peck 0..1 head-down, win 1 while she scratches, step a 0..1 stride (0 when still), a 0..1 fade; still: standing, head up, chicks about her */
export function henAt(/** @type {number} */ clock, still = false) {
  const c = HEN;
  if (still) return { x: c.stop, peck: 0, win: 0, step: 0, a: 1 };
  const t = md(clock, c.cycle), walking = t < c.come || (t > c.go && t < c.go + c.walk), win = t > c.peck && t < c.go - 0.5 ? 1 : 0;
  const x = t < c.go ? c.x0 + (c.stop - c.x0) * sst(t / c.come) : c.stop + (c.x1 - c.stop) * sst((t - c.go) / c.walk);
  return { x, peck: win ? Math.pow(Math.max(0, Math.sin(t * 4.4)), 2) : 0, win, step: walking ? (t * 1.9) % 1 : 0, a: sst(t / 0.8) * (1 - sst((t - c.go - c.walk + 0.8) / 0.8)) };
}
export const FISH = Object.freeze({ x: P.FOUNTAIN.x, z: P.FOUNTAIN.z, r: 1.75, y: 0.66, spin: 0.3, cycle: 14, rise: 9, up: 1.4, ring: 3.2 });
/** the goldfish: x, z its place, d the way it faces, wag -1..1 the tail's sideways flick, rise 0..1 how far it has come to the surface, ring 0..1 how far the ring it leaves has spread (0 none); still: gliding, tail straight, no ring */
export function fishAt(/** @type {number} */ clock, still = false) {
  const c = FISH, a = still ? 2.6 : 0.4 + clock * c.spin, t = still ? 0 : md(clock, c.cycle), u = clamp01((t - c.rise) / c.up);
  return { x: c.x + c.r * Math.cos(a), z: c.z + c.r * Math.sin(a), d: a + Math.PI / 2, wag: still ? 0 : Math.sin(clock * 7) * (1 - 0.7 * sst(u * 3)), rise: Math.sin(Math.PI * u), ring: t > c.rise + c.up / 2 ? clamp01((t - c.rise - c.up / 2) / c.ring) : 0 };
}
export const DOVE = Object.freeze({ x: P.COURT_LAMPS[0].x, z: P.COURT_LAMPS[0].z, y: 2.7, cycle: 32, land: 3, fluff: 10, go: 15, away: 18, scare: 3 });
/** the dove: dx/dy/dz its offset from the perch while in flight (0 sitting), flap 0..1 wings beating (0 folded), bob 0..1 the head's peck, fan 0..1 tail fanned, vis; still: sitting, head up */
export function doveAt(/** @type {number} */ clock, still = false) {
  const c = DOVE;
  if (still) return { dx: 0, dy: 0, dz: 0, flap: 0, bob: 0, fan: 0, vis: 1 };
  const t = md(clock, c.cycle), k = t < c.land ? 1 - sst(t / c.land) : t > c.go ? sst((t - c.go) / (c.away - c.go)) : 0, flying = t < c.land || (t > c.go && t < c.away), out = t > c.go ? 1 : -1;
  return { dx: out * 7 * k * k, dy: 2.2 * k * (1 - 0.4 * k), dz: -3.5 * k * k, flap: flying ? 0.5 + 0.5 * Math.sin(t * 22) : 0, bob: t > c.land + 0.5 && t < c.go - 0.5 ? Math.pow(Math.max(0, Math.sin(t * 2.6)), 3) : 0, fan: t > c.fluff && t < c.fluff + 2 ? Math.sin(Math.PI * (t - c.fluff) / 2) : 0, vis: t < c.away ? 1 : 0 };
}
export const BOAT = Object.freeze({ x: P.FOUNTAIN.x, z: P.FOUNTAIN.z, r: 2.5, y: 0.66, spin: 0.12 });
/** the paper boat: x, z its place on the basin, bob 0..1 the bow's rise, lean -1..1 the sail's tilt, wake 0..1 how far the wake has spread; still: resting on the south-east */
export function boatAt(/** @type {number} */ clock, still = false) {
  const c = BOAT, a = still ? 0.8 : 0.2 + clock * c.spin;
  return { x: c.x + c.r * Math.cos(a), z: c.z + c.r * Math.sin(a), bob: still ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 1.7), lean: still ? 0.2 : Math.sin(clock * 1.1), wake: still ? 0.5 : (clock * 0.5) % 1 };
}
export const BUBBLE = Object.freeze({ x: P.FOUNTAIN.x, z: P.FOUNTAIN.z, y: 1.4, life: 6, gap: 2.5, cycle: 18, reach: 2.4, rise: 1.7 });
/** soap bubble i (0..3): x, y, z its place, s 0..1.4 its size (swelling, then a pop that spreads and thins it), a 0..1 its opacity, vis; still: four bubbles at fixed ages */
export function bubbleAt(/** @type {number} */ clock, /** @type {number} */ i, still = false) {
  const c = BUBBLE, u = still ? [0.15, 0.4, 0.62, 0.8][i] : (md(clock - i * c.gap, c.cycle)) / c.life, pop = clamp01((u - 0.88) / 0.12), a = 0.6 + i * 1.5 + 0.35 * Math.sin(u * 3 + i), r = 0.25 + c.reach * u;
  return { x: c.x + r * Math.cos(a), y: c.y + c.rise * u + 0.12 * Math.sin(u * 11 + i), z: c.z + r * Math.sin(a), s: (0.45 + 0.4 * sst(u * 2)) * (1 + 0.5 * pop), a: u < 1 ? 1 - pop : 0, vis: u < 1 ? 1 : 0 };
}
export const PLANE = Object.freeze({ x0: 14.5, x1: 25, z: 29, y: 2.3, cycle: 32, throw: 1, land: 9, fade: 22, gone: 24 });
/** the paper plane: x, y, z its place (y 0 resting), pitch -1..1 (nose up positive), bank -1..1 (a wing dips), air 1 in flight, a 0..1 opacity; still: resting on the lawn at the landing */
export function planeAt(/** @type {number} */ clock, still = false) {
  const c = PLANE;
  if (still) return { x: c.x1, y: 0, z: c.z, pitch: 0, bank: 0, air: 0, a: 1 };
  const t = md(clock, c.cycle), u = clamp01((t - c.throw) / (c.land - c.throw)), k = 1 - u, air = t > c.throw && t < c.land ? 1 : 0;
  return { x: c.x0 + (c.x1 - c.x0) * (1 - k * k), y: air ? c.y * k * k + 0.4 * Math.sin(u * 7) * k : t >= c.land ? 0 : c.y, z: c.z + 0.5 * Math.sin(u * 4), pitch: air ? 0.6 * Math.cos(u * 7) * k - 0.5 * u : 0, bank: air ? Math.sin(u * 9) * k : 0, air, a: sst(t / c.throw) * (1 - sst((t - c.fade) / (c.gone - c.fade))) };
}
export const KITE = Object.freeze({ px: 16.2, pz: 30.6, x: 20.6, y: 5.6, z: 29.4, cycle: 36, up: 4, down: 30, gone: 34, hw: 0.95, hh: 1.3 });
/** the kite: x, y, z its centre, tilt (radians, nose-leaning), a 0..1 opacity, sway for its tail; still: hanging steady, a quiet tilt */
export function kiteAt(/** @type {number} */ clock, still = false) {
  const c = KITE;
  if (still) return { x: c.x, y: c.y, z: c.z, tilt: 0.12, a: 1, sway: 0.5 };
  const t = md(clock, c.cycle), u = sst(t / c.up), f = sst((t - c.down) / (c.gone - c.down)), lift = u * (1 - 0.4 * f);
  return { x: c.px + (c.x - c.px) * (0.3 + 0.7 * u) + 0.35 * Math.sin(clock * 0.7), y: 0.9 + (c.y - 0.9) * lift + 0.25 * Math.sin(clock * 0.55 + 1), z: c.z, tilt: 0.1 + 0.12 * Math.sin(clock * 0.9), a: sst(t / 1.5) * (1 - f), sway: Math.sin(clock * 2.1) };
}
export const SLUG = Object.freeze({ x0: 12.4, x1: 14.6, z: 33.6, cycle: 60 });
/** the slug: x its head's place on the lawn (crawls east); still: a third of the way along */
export function slugAt(/** @type {number} */ clock, still = false) {
  const c = SLUG;
  return { x: c.x0 + (c.x1 - c.x0) * (still ? 0.35 : md(clock, c.cycle) / c.cycle), z: c.z };
}
export const WOODP = Object.freeze({ cycle: 42, from: 5, to: 31, win: 3, drum: 1.3, scare: 3.2, zOff: 0.42, xOff: -0.34 });
export function woodpAt(/** @type {number} */ clock, still = false) {
  const c = WOODP;
  if (still) return { a: 1, h: 0.5, tap: 0, burst: -1 };
  const t = md(clock, c.cycle), u = t - c.from, w = u / c.win, k = Math.floor(w), r = (w - k) * c.win, drum = u >= 0 && r < c.drum;
  return { a: sst(u / 1.2) * sst((c.to - t) / 1.2), h: Math.min(1, Math.max(0, k) / 8), tap: drum ? 0.5 + 0.5 * Math.sin(r * 38) : 0, burst: u >= 0 && t < c.to && drum ? k : -1 };
}
/** the fox cub: x along the lawn (west to east), head 0 (nose down, sniffing) to 1 (up), step a 0..1 trot cycle (0 when still), wag, vis; still: standing mid-lawn, head up */
export function foxAt(/** @type {number} */ clock, still = false) {
  const c = FOX;
  if (still) return { x: c.stop, head: 1, step: 0, wag: 0, vis: 1 };
  const t = md(clock, c.cycle), k = sst(t / c.come), g = sst((t - c.look) / (c.go - c.look)), walking = t < c.come || (t > c.look && t < c.go);
  const x = t < c.look ? c.x0 - 1.5 + (c.stop - c.x0 + 1.5) * k : c.stop + (c.x1 + 1.5 - c.stop) * g;
  const head = t < c.come ? 1 : t < c.sniff ? 0.15 + 0.15 * Math.sin(t * 3.1) : t < c.look ? sst((t - c.sniff) / 1.2) : 1;
  return { x, head, step: walking ? (t * 3.2) % 1 : 0, wag: t > c.look - 4 && t < c.look ? Math.sin(t * 9) : 0, vis: t < c.go ? 1 : 0 };
}
export const DUST = Object.freeze({ x: 22.4, z: 26.0, cycle: 30, come: 2.2, bathe: 11.5, go: 13.7, scare: 2.8 });
export const ROOST = Object.freeze({ x: P.SHED.x + 0.2, z: P.SHED.z + P.SHED.d / 2 + 0.3, y: P.SHED.roof - 0.42, gap: 16 });
/** the dust-bath's phase: ph 0 away, 1 flying in, 2 bathing, 3 flying off; k 0..1 through it, t seconds into the cycle (still: bathing) */
export function dustAt(/** @type {number} */ clock, still = false) {
  const c = DUST, t = still ? 5 : md(clock, c.cycle);
  if (still) return { ph: 2, k: 0.5, t };
  if (t < c.come) return { ph: 1, k: t / c.come, t };
  if (t < c.bathe) return { ph: 2, k: (t - c.come) / (c.bathe - c.come), t };
  if (t < c.go) return { ph: 3, k: (t - c.bathe) / (c.go - c.bathe), t };
  return { ph: 0, k: 0, t };
}
/** the sleeping bat: stretch 0..1 (a wing opens and folds), ear 0..1 (a twitch); still: asleep */
export function roostAt(/** @type {number} */ clock, still = false) {
  if (still) return { stretch: 0, ear: 0 };
  const t = md(clock, ROOST.gap);
  return { stretch: t > 9 && t < 12.5 ? Math.sin(Math.PI * (t - 9) / 3.5) : 0, ear: Math.sin(clock * 2.3) > 0.92 ? 1 : 0 };
}
export const SNAKE = Object.freeze({ x0: 26.6, x1: 31.6, z: 23.2, amp: 0.42, wave: 2.8, cycle: 26, go: 11, seg: 0.21, scare: 2.8 });
/** the snake's head along its path: x (west to east), a tongue flick 0..1 (short flicks while it moves, a slow one at rest), vis 0..1 (fades at the lawn's two ends); still: lying mid-lawn */
export function snakeAt(/** @type {number} */ clock, still = false) {
  const c = SNAKE, span = c.x1 - c.x0;
  if (still) return { x: c.x0 + span * 0.62, tongue: 1, vis: 1 };
  const t = md(clock, c.cycle), k = clamp01(t / c.go), x = c.x0 - 3.2 + (span + 3.2 + 3.2) * k; // the whole body slides in and out
  return { x, tongue: Math.sin(clock * 9) > 0.55 ? 1 : 0, vis: t < c.go ? 1 : 0 };
}
/** the lawn path's z at x: a sine, so each body dot follows the one in front */
export const snakeZ = (/** @type {number} */ x) => SNAKE.z + SNAKE.amp * Math.sin(x * SNAKE.wave);
/** the mantis: sway (a slow rock), look -1..1 (its head turns), strike 0..1 (the folded forearms snap out and back); still: standing, arms folded */
export function mantisAt(/** @type {number} */ clock, still = false) {
  if (still) return { sway: 0, look: 0, strike: 0 };
  const c = MANTIS, t = md(clock, c.cycle), s = t - c.strike;
  return { sway: Math.sin(clock * 0.8), look: Math.sin(clock * 0.45) * (Math.sin(clock * 0.21) > 0 ? 1 : 0.3), strike: s > 0 && s < 0.5 ? Math.sin(s * 2 * Math.PI) ** 2 * (s < 0.25 ? 1 : 0.6) : 0 };
}
/** the mouse in the glove's cuff: pop 0..1 (how far its head is up), look -1..1 (which way it peers), twitch 0..1 (nose); still: peeking, nose at rest */
export function gloveMouseAt(/** @type {number} */ clock, still = false) {
  if (still) return { pop: 0.75, look: 0, twitch: 0, stir: 0 };
  const u = (md(clock, GLOVES.cycle)), up = sst((u - 3) / 0.8) * (1 - sst((u - 10.5) / 0.7));
  return { pop: up, look: up * Math.sin((u - 4) * 1.3), twitch: up > 0.9 ? 0.5 + 0.5 * Math.sin(clock * 17) : 0, stir: u > 2.3 && u < 3 ? Math.sin(u * 60) : 0 };
}
/** the dragonfly: k 1 perched .. 0 away, fl 0..1 wings blurring (leaving, returning), flick 0..1 (a wing flick while resting); still: perched, wings flat */
export function perchAt(/** @type {number} */ clock, still = false) {
  if (still) return { k: 1, fl: 0, flick: 0, on: true };
  const c = PERCHER, t = md(clock, c.cycle), k = t < c.rest ? 1 : t < c.rest + c.off ? 1 - sst((t - c.rest) / c.off) : t < c.rest + c.off + c.gone ? 0 : sst((t - c.rest - c.off - c.gone) / c.back);
  return { k, fl: k > 0.01 && k < 0.99 ? 1 : 0, flick: t > 8 && t < 8.5 ? Math.sin((t - 8) * 12.6) : t > 11 && t < 11.4 ? Math.sin((t - 11) * 15.7) : 0, on: true };
}
/** the chrysalis' hour: pod 0..1 (whole), dark 0..1 (it clears and darkens), husk 0..1 (the split shell), bf 0..1 (the butterfly shows), crawl 0..1 (out and hanging), ex 0..1 (wings expanded), open 0..1 (wings spread), fly 0..1 (away); still: the butterfly drying its wings by the husk */
export function emergeAt(/** @type {number} */ clock, still = false) {
  if (still) return { pod: 0, dark: 1, husk: 1, bf: 1, crawl: 1, ex: 1, open: 0.8, fly: 0 };
  const t = md(clock, CHRY.cycle), bt = t - 8.2;
  return { pod: t < 9 ? sst(t / 1.5) : 0, dark: sst((t - 4) / 4), husk: t >= 9 ? (t < 55 ? 1 : 1 - sst((t - 55) / 2)) : 0, bf: bt > 0 && t < 34.5 ? Math.min(sst(bt / 0.6), 1 - sst((t - 33) / 1.5)) : 0, crawl: sst((t - 8) / 2.5), ex: sst((t - 10.5) / 11), open: t < 22 ? 0.55 : t < 31 ? 0.55 + 0.45 * Math.sin((t - 22) * 0.9) : 0.5 + 0.5 * Math.sin(clock * 20), fly: sst((t - 31) / 3.5) };
}
/** the wren at the birdhouse door: fd 0..1 (hopped down to the doorway), gape 0..1 (the chick's beak open), bug 1 (in her beak); still: on the roof, the chick peeking */
export function feedAt(/** @type {number} */ clock, still = false) {
  if (still) return { fd: 0, gape: 0.4, bug: 0 };
  const u = (md(clock, 10)) / 10, fd = u < 0.3 ? 0 : u < 0.4 ? sst((u - 0.3) / 0.1) : u < 0.62 ? 1 : u < 0.72 ? 1 - sst((u - 0.62) / 0.1) : 0;
  return { fd, gape: Math.max(0.25 + 0.1 * Math.sin(clock * 2.6), sst((u - 0.34) / 0.06) * (1 - sst((u - 0.58) / 0.1))), bug: u > 0.12 && u < 0.5 ? 1 : 0 };
}
export const SKATER = Object.freeze({ x: P.FOUNTAIN.x - 1.2, z: P.FOUNTAIN.z - 1.5, y: 0.7, cycle: 3.2, dart: 0.45, reach: 0.45 });
/** the hummingbird: k 0..1 how near the spike (0 away at the east, 1 hovering), sp 0..1 which spike (it hops from the first to the second), wing -1..1 the beat; still: hovering at the first spike */
export function hummerAt(/** @type {number} */ clock, still = false) {
  if (still) return { on: true, k: 1, sp: 0, wing: 0.6, dip: 0.5 };
  const H = HUMMER, t = md(clock, H.cycle);
  const k = t < H.in ? sst(t / H.in) : t < H.out ? 1 : t < H.gone ? 1 - sst((t - H.out) / (H.gone - H.out)) : 0;
  return { on: t < H.gone, k, sp: sst((t - H.hop) / 0.5), wing: Math.sin(clock * 90), dip: 0.5 + 0.5 * Math.sin(clock * 2.3) };
}
/** the pond skater: x, z its place, d the angle it faces, ring 0..1 how far its last ring has spread (0 none); still: resting with a ring half spread */
export function skaterAt(/** @type {number} */ clock, still = false) {
  const S = SKATER, spot = (/** @type {number} */ n) => ({ x: S.x + S.reach * Math.cos(n * 2.4), z: S.z + S.reach * Math.sin(n * 1.7) });
  if (still) { const a = spot(1), b = spot(2); return { x: b.x, z: b.z, d: Math.atan2(b.z - a.z, b.x - a.x), ring: 0.5 }; }
  const n = Math.floor(clock / S.cycle), t = md(clock, S.cycle), a = spot(n), b = spot(n + 1), u = sst(t / S.dart);
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, d: Math.atan2(b.z - a.z, b.x - a.x), ring: t > S.dart ? clamp01((t - S.dart) / (S.cycle - S.dart)) : 0 };
}
/** bee `i` of the skep: out of the door, a lazy loop over the garden, back in (al fades to nothing at the door); still: each bee at its own place on its loop */
export function hiveBee(/** @type {number} */ i, /** @type {number} */ clock, still = false) {
  const T = 7 + 1.3 * i, u = still ? 0.2 + 0.15 * i : md(clock / T + i * 0.37, 1), s = Math.sin(Math.PI * u), a = i * 1.9 + 0.6;
  return { x: HIVE.x - 2.2 * s * Math.cos(a) * (0.6 + 0.1 * i) + 0.25 * Math.sin(u * 17 + i), y: 0.32 + 0.55 * s * (0.6 + 0.1 * i) + 0.1 * Math.sin(u * 23 + i), z: HIVE.z + HIVE.door - 2.4 * s * Math.sin(a) * 0.7, al: still ? 1 : Math.min(1, u * 10, (1 - u) * 10) };
}
/** the toad's moment: fly 0..1 along its hover (0 not there), tongue 0..1 (out and back), gulp 0..1 (throat swell), blink 1 (eyes shut); still: sitting, throat half swollen */
export function toadAt(/** @type {number} */ clock, still = false) {
  if (still) return { fly: 0, tongue: 0, gulp: 0.5, blink: 0, t: 0 };
  const T = TOAD, t = md(clock, T.cycle), tg = t - 6.2;
  return { fly: t > 3.6 && t < 6.15 ? sst((t - 3.6) / 0.6) : 0, tongue: t >= 6 && t < 6.3 ? Math.sin(Math.PI * (t - 6) / 0.3) : 0, gulp: tg > 0.3 && tg < 1.2 ? Math.sin(Math.PI * (tg - 0.3) / 0.9) : 0, blink: t > 8.5 && t < 8.7 ? 1 : 0, t };
}
/** the robin's nest: beg 0..1 (the chick gapes), mom 0 away, 0..1 flying in, 1 landed, then flying off (fly -1..0), feed 1 while she gives the worm, wob the egg's rock; still: she is feeding */
export function nestAt(/** @type {number} */ clock, still = false) {
  if (still) return { beg: 1, mom: 1, feed: 1, wob: 0, t: 0 };
  const t = md(clock, NEST.cycle), arr = clamp01((t - 13.5) / 1.4), dep = clamp01((t - 19.2) / 1.2);
  return { beg: t > 9 && t < 19 ? sst((t - 9) / 1) * (0.75 + 0.25 * Math.sin(t * 9)) : 0, mom: dep >= 1 ? 0 : dep > 0 ? -dep : arr, feed: t >= 15.2 && t < 18.4 ? 1 : 0, wob: t > 28 && t < 29.2 ? Math.sin((t - 28) * 16) * (1 - (t - 28) / 1.2) : 0, t };
}
/** where the trailing blossoms of the basket on court lamp `li` hang from: (x, y, z) */
export const basketAnchor = (/** @type {number} */ li) => { const l = P.COURT_LAMPS[li], dir = l.x < 0 ? 1 : -1; return { x: l.x + dir * 0.66, y: 1.7, z: l.z }; };
/** where the beetle's seed is after `clock` seconds (it shoves west, then starts over; still: mid-shove) */
export const beetleX = (/** @type {number} */ clock, still = false) => { const L = BEETLE.x1 - BEETLE.x0; return BEETLE.x1 - (still ? 0.5 * L : (clock * BEETLE.speed) % L); };
/** how far each racer has crept (0..1) at `clock`; still: a fixed mid-race picture. The race starts over every cycle. */
export function raceAt(/** @type {number} */ clock, still = false) {
  if (still) return { a: 0.55, b: 0.32 };
  const t = md(clock, RACE.cycle);
  return { a: Math.min(1, t / RACE.durA), b: Math.min(1, t / RACE.durB) };
}
/** is the glass frosted: a winter morning (the hour is handed in; still: always, so the picture is the same at every hour and date) */
export function frostOn(/** @type {string} */ season, /** @type {number} */ hour, dusk = false, still = false) {
  if (still) return true;
  const h = hr24(hour);
  return season === 'winter' && !dusk && h >= FROST.hour0 && h < FROST.hour1;
}
/** the shooting star's streak at `clock`: where its head is, how far along (0..1, or -1 when none); still: a fixed streak (k 0.5) */
export function starAt(/** @type {number} */ clock, still = false) {
  const k = still ? 0.5 : (clock % STAR.cycle) / STAR.dur;
  return k >= 0 && k <= 1 ? k : -1;
}
/** the balloon's place at `clock`; still: hanging above the lawn */
export function balloonAt(/** @type {number} */ clock, still = false) {
  if (still) return { x: 24, y: BALLOON.y + 0.3, z: BALLOON.z };
  const L = BALLOON.x1 - BALLOON.x0;
  return { x: BALLOON.x0 + md(clock * BALLOON.speed, L), y: BALLOON.y + 0.4 * Math.sin(clock * 0.3), z: BALLOON.z + 0.8 * Math.sin(clock * 0.11) };
}
export const ROBIN = Object.freeze({ cycle: 40, land: 3, leave: 15, gone: 17, scare: 3, dx: -0.2 });
export const GLASS = Object.freeze({ z: P.PALM_HOUSE.z1 + 0.12, x0: P.PALM_HOUSE.x0 + 1.5, x1: P.PALM_HOUSE.x1 - 1.5, gap: 2.2, top: 3.2, bottom: 0.7 });

/** how grown the seedlings are after `clock` seconds (0.25..1; reduced motion: a still, half-grown picture) */
export const growthAt = (/** @type {number} */ clock, still = false) => (still ? 0.7 : 0.25 + 0.75 * sst(clock / GROW_SECS));
/** is it a day the dragonfly is out (pure; the hour arrives as a number) */
export const flyDay = (/** @type {number} */ hour, dusk = false) => { const h = hr24(hour); return !dusk && h >= 8 && h < 18; };
/** the dragonfly's place after `clock` seconds: a wide slow circle with quick darts */
export function flyAt(/** @type {number} */ clock) {
  const a = clock * 0.45 + 0.6 * Math.sin(clock * 1.3);
  return { x: FLY_AT.x + Math.cos(a) * FLY_AT.r, y: 1.7 + 0.35 * Math.sin(clock * 0.9) + 0.15 * Math.sin(clock * 5.1), z: FLY_AT.z + Math.sin(a) * FLY_AT.r * 0.8, a };
}
/** where the snail is after `clock` seconds (it creeps along and starts over) */
export const snailX = (/** @type {number} */ clock, still = false) => { const L = SNAIL.x1 - SNAIL.x0; return SNAIL.x0 + (still ? 0.55 * L : (clock * SNAIL.speed) % L); };
/** the spider's height on its thread: it lowers itself slowly and climbs back (still: hanging halfway) */
export const spiderY = (/** @type {number} */ clock, still = false) => SPIDER.lo + (SPIDER.hi - SPIDER.lo) * (still ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.18));
/** the can's drip: how far along its fall (0..1, then it has landed and the splash ring grows) at `clock` */
export function dripAt(/** @type {number} */ clock, still = false) { const u = still ? 0.5 : (clock / CAN_DRIP.every) % 1; return u < 0.55 ? { fall: u / 0.55, splash: 0 } : { fall: 1, splash: (u - 0.55) / 0.45 }; }
/** how much water shows on the glass: rain, or the dew of the first hours (still: a constant little) */
/** the bee's place at `clock`: it rests on one flower, then hums to another picked by hash (a pure function of the clock) */
export function beeAt(/** @type {number} */ clock, still = false) {
  if (still) { const f = flowerAt(3); return { x: f.x, y: f.y + 0.08, z: f.z - 0.05 }; }
  const t = clock / 5, n = Math.floor(t), fr = t - n, pick = (/** @type {number} */ k) => Math.floor(hash01(k, 21, SALT) * BED_FLOWERS) % BED_FLOWERS;
  const a = flowerAt(pick(n)), b = flowerAt(pick(n + 1)), m = sst((fr - 0.7) / 0.3);
  return { x: a.x + (b.x - a.x) * m, y: a.y + 0.08 + (b.y - a.y) * m + 0.12 * Math.sin(Math.PI * m) + 0.015 * Math.sin(clock * 7), z: a.z + (b.z - a.z) * m - 0.05 + 0.02 * Math.sin(clock * 5) };
}
/** one seed of thistledown: where it floats and how visible (it drifts east on a faint breeze, rises and falls, fades at both ends of its drift) */
export function downAt(/** @type {number} */ i, /** @type {number} */ clock, still = false) {
  const h = hash01(i, 22, SALT), h2 = hash01(i, 23, SALT), u = still ? 0.15 + 0.14 * i : (clock * (0.018 + 0.01 * h) + h) % 1, W = DOWN_AT.x1 - DOWN_AT.x0;
  return { x: DOWN_AT.x0 + W * u, y: 0.9 + 0.9 * h2 + (still ? 0 : 0.25 * Math.sin(clock * 0.7 + i * 2.1)), z: DOWN_AT.z0 + (DOWN_AT.z1 - DOWN_AT.z0) * hash01(i, 24, SALT) + (still ? 0 : 0.35 * Math.sin(clock * 0.45 + i)), a: still ? 0.8 : Math.sin(Math.PI * u) ** 0.6 };
}
/** the sparrow's visit at `clock`: which phase it is in (0 away, 1 arriving, 2 perched, 3 leaving) and how far into it (still: perched) */
export function sparrowPhase(/** @type {number} */ clock, still = false) {
  if (still) return { cycle: 0, ph: 2, k: 0.5, t: 5 };
  const c = Math.floor(clock / SPARROW.cycle), t = clock - c * SPARROW.cycle, S = SPARROW;
  if (t < S.land) return { cycle: c, ph: 1, k: t / S.land, t };
  if (t < S.leave) return { cycle: c, ph: 2, k: (t - S.land) / (S.leave - S.land), t };
  if (t < S.gone) return { cycle: c, ph: 3, k: (t - S.leave) / (S.gone - S.leave), t };
  return { cycle: c, ph: 0, k: 0, t };
}
export function glassWet(/** @type {number} */ rain, /** @type {number} */ hour, still = false) {
  if (still) return 0.7;
  const h = hr24(hour);
  return Math.max(clamp01(+rain || 0), h >= 5 && h < 9 ? 0.5 : 0);
}

/** the tortoise's place along its stretch from how far it has walked (it goes there and back); dir is +1 eastward */
export function tortoiseAt(/** @type {number} */ walked, still = false) {
  const L = TORTOISE.x1 - TORTOISE.x0;
  if (still) return { x: TORTOISE.x0 + 0.4 * L, dir: 1 };
  const u = ((walked % (2 * L)) + 2 * L) % (2 * L);
  return u < L ? { x: TORTOISE.x0 + u, dir: 1 } : { x: TORTOISE.x0 + 2 * L - u, dir: -1 };
}
/** how far the chime swings (radians) in the wind at `clock`; reduced motion hangs still */
export const chimeSwing = (/** @type {number} */ clock, /** @type {number} */ wind, still = false) => (still ? 0 : (0.04 + 0.25 * clamp01(wind)) * Math.sin(clock * (1.7 + 2 * clamp01(wind))));

/** one ant's place on its line (they march east and start over); still: spread evenly */
export const antX = (/** @type {number} */ q, /** @type {number} */ clock, still = false) => { const L = ANTS.x1 - ANTS.x0; return ANTS.x0 + ((still ? q / ANTS.n * L : (clock * ANTS.speed + q * L / ANTS.n)) % L + L) % L; };
/** the crow's visit at `clock`: 0 away, 1 arriving, 2 perched, 3 leaving (still: perched) */
export function crowPhase(/** @type {number} */ clock, still = false) {
  if (still) return { cycle: 0, ph: 2, k: 0.5, t: 5 };
  const c = Math.floor(clock / CROW.cycle), t = clock - c * CROW.cycle, R = CROW;
  if (t < R.land) return { cycle: c, ph: 1, k: t / R.land, t };
  if (t < R.leave) return { cycle: c, ph: 2, k: (t - R.land) / (R.leave - R.land), t };
  if (t < R.gone) return { cycle: c, ph: 3, k: (t - R.leave) / (R.gone - R.leave), t };
  return { cycle: c, ph: 0, k: 0, t };
}
/** the bat's flit over the lawn at `clock` (still: hanging in the air at a fixed place, wings open) */
export function batAt(/** @type {number} */ clock, still = false) {
  if (still) return { x: BAT.x + 1.5, y: BAT.y, z: BAT.z + 0.6, flap: 0.1 };
  const a = clock * 0.5 + 0.9 * Math.sin(clock * 0.7);
  return { x: BAT.x + Math.cos(a) * BAT.r, y: BAT.y + 0.5 * Math.sin(clock * 1.9) + 0.2 * Math.sin(clock * 6), z: BAT.z + Math.sin(a * 1.6) * BAT.r * 0.7, flap: Math.sin(clock * 16) };
}
/** the robin's visit at `clock`: 0 away, 1 arriving, 2 perched, 3 leaving (still: perched) */
export function robinPhase(/** @type {number} */ clock, still = false) {
  if (still) return { cycle: 0, ph: 2, k: 0.5, t: 5 };
  const c = Math.floor(clock / ROBIN.cycle), t = clock - c * ROBIN.cycle, R = ROBIN;
  if (t < R.land) return { cycle: c, ph: 1, k: t / R.land, t };
  if (t < R.leave) return { cycle: c, ph: 2, k: (t - R.land) / (R.leave - R.land), t };
  if (t < R.gone) return { cycle: c, ph: 3, k: (t - R.leave) / (R.gone - R.leave), t };
  return { cycle: c, ph: 0, k: 0, t };
}
