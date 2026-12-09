// =============================================================================
// THE GREENHOUSE'S LITTLE LIVING THINGS (beauty pass 15, 2026-11-28). Dots only, in the seasons layer's existing pooled Points (the slots are
// handed in by greenhouseseasons.js): no mesh, no triangle, no caster, no light, no collider, no word, no gameplay effect.
//   * THE KITCHEN BED GROWS: the five seedlings rise and unfold over the first minutes of a walk, and a little red tomato ripens on the middle one;
//   * A DRAGONFLY zigzags over the fountain by day (wings shimmer);
//   * A SNAIL creeps along the path by the potting bench, a faint shining trail behind it;
//   * THE GLASS: beads of water gather on the Palm House's south wall and slide down in the rain (a few at dawn dew too);
//   * SURPRISES, by the walk's hash (rare): a sunflower seed in the kitchen bed's corner springs up and opens when she comes near (a soft chime,
//     once a walk, only on the walk's own audio and only while unmuted); a mouse peeks from the pot stack at dusk and ducks when she comes close.
// PASS 16 adds: a bee that visits the kitchen bed's marigolds by day (and the sunflower's open head); thistledown drifting across the lawn on a dry
// bright day; a caterpillar inching along the bed's board; and, rare by the walk's hash, a sparrow that lands on the fountain's rim, drinks, and
// flies off (a small peep when it lands, only on the walk's own audio, unmuted, under the voice ceiling; it flies off early if she comes close).
// Pass 15's two nits: the seedlings now sit on the soil, and the sunflower stands forward in the bed's front corner, taller and bigger.
// Reduced motion: ONE still picture at every hour and date (seedlings half grown with the tomato, dragonfly hovering, snail resting, beads in
// place, sunflower open, mouse peeking). Lite: fewer beads and no wing shimmer. The bare rung hides the Points (render/baregate.js).
// PASS 17 adds (17 more dots): a spider that lowers itself on a thread from the shed's eave by day; an earthworm on the path after rain or in the
// morning dew; the watering can's slow drip (a falling drop and a splash ring, day and night); and, rare by the walk's hash, a lizard sunning on a
// cold frame that darts off if she comes close. Polish: the dragonfly, bee, caterpillar, thistledown and sparrow read a little larger.
// PASS 18 adds (64 more dots): fairy-ring toadstools that pop up on the lawn after rain or in the morning dew; a dew-lit cobweb on the shed's wall
// (glints that twinkle); a little wind chime at the shed's eave that swings with the weather's wind (and, once in a long while on a strong gust,
// rings one soft note on the walk's own audio, unmuted, under the voice ceiling); a puddle on the path with ripples while it rains; and, rare by the
// walk's hash, a tortoise plodding across the lawn by day that tucks its head in and stops if she comes close. Pass 17's drip bug is fixed: the
// can's drip shows only while the can hangs at its hook (not while she carries it for the watering job).
// PASS 19 adds (43 more dots): a line of ants carrying leaf bits home across the path on a dry day; a dandelion clock on the lawn whose seeds blow off
// in a gust or when she comes close (and grow back slowly); a bee asleep on a marigold at dusk and night (two little z's); and, rare by the walk's hash,
// a garden gnome by the toadstool ring whose lantern glows after dark, and a robin that lands on the rain barrel's rim by day (one small peep, walk
// audio only, unmuted, under the voice ceiling; it leaves early if she comes close). All of it in the same pooled Points.
// PASS 20 adds (33 more dots, and the gnome redrawn with a proper silhouette: boots, coat, mitten and lantern, face, nose, long beard, bent tall hat): a pinwheel
// by the kitchen bed that spins with the wind; a mole hill on the lawn where, rare by the walk's hash, a mole pops up now and then and ducks if she comes close; and,
// rare by the walk's hash, a hedgehog snuffling along the path edge at dusk and night that rolls into a ball when she comes close. No sound. Reduced motion: one still picture.
// PASS 21 adds (32 more dots, and the gnome's beard is now a narrow white wedge below the face, not dots that read as cheeks): a scarecrow by the kitchen bed (pole,
// crossbar arms with straw hands and tufts, patched shirt, sack face, a hat that tips in the wind); and, rare by the walk's hash, a crow that lands on the scarecrow's arm by
// day and flaps off if she comes close, and a little bat that flits over the lawn at dusk and night. No sound. Reduced motion: one still picture.
// PASS 22 adds (28 more dots, and the bat redrawn bigger with a clear wing outline: shoulder, raised elbow, drooping tip): a birdhouse on a pole east of the shed with, rare by the walk's
// hash, a wren on its roof by day (bobs, cocks its tail, hops off if she comes close); a rare shooting star at night; a rare hot-air balloon drifting over the far sky by day. No sound.
// PASS 23 adds (43 more dots; the birdhouse moved clear of the shed so its pole shows): a seed packet on a stick that flaps in the wind; rare by the walk's hash, a snail race on the second cold frame and a tabby asleep in the seed tray;
// and frost ferns on the Palm House's south glass on a winter morning (melting over minutes). No sound. Reduced motion: one still picture.
// PASS 24 adds (71 more dots): the frost ferns redrawn as fine dotted fronds, 72 small dots (no haze); moths that beat round the court lamps after dark; and, rare by the walk's hash,
// a dung beetle shoving a seed along the path's edge by day, and an owl pellet with a bone on the shed's flat roof. No sound. Reduced motion: one still picture.
// PASS 25 adds (42 more dots): trailing blossoms that sway under each court lamp's hanging basket (more in the wind); three jars on the potting bench, each with a firefly that
// pulses at dusk and night; and, rare by the walk's hash, two hoglets trailing the hedgehog (they curl when she comes close) and two fledglings on the scarecrow's far arm that cheep and
// bob while the crow perches. No sound. Reduced motion: one still picture.
// PASS 26 adds (32 more dots): the pass 25 fledglings redrawn 1.5x bigger with eyes, a beak and a red open mouth when they cheep (12 dots, was 6); a bamboo cane with a twine bow beside the middle seedling;
// and, rare by the walk's hash, a wind-up toy duck that waddles along the fountain court's south edge by day (its key turns, it slows, stops, and is wound again) and a robin on the lawn that tugs a worm
// out of the ground, leans back, and swallows it. No sound. Reduced motion: one still picture.
// PASS 27 adds (42 more dots): three ladybirds climbing the tomato cane in a line; a pumpkin vine by the kitchen bed that grows across the seasons (sprout in spring, vine and green pumpkin in summer,
// orange pumpkin in autumn, a dry stub in winter); and, rare by the walk's hash, a mouse nibbling the seed packet's corner after dark, a swallowtail resting on a marigold (wings slowly opening and closing),
// and a little rainbow in the mist by the watering can; plus, when the sunflower is open, a bee waggle-dancing a figure of eight on its head while two bees watch. No sound. Reduced motion: one still picture.
// PASS 28 adds (30 more dots; the cane's ladybirds are gone, they repeated the hibiscus parade, and their six slots now hold a frog): a rare frog on a lily pad in the fountain's basin whose throat swells in bursts of croaks;
// the pass 27 packet mouse redrawn bigger with ears, a tail and a pale belly (4 more dots); a rare squirrel that bounds across the lawn by day, digs, buries an acorn, sits up and bounds off (it goes if she comes close);
// and a lavender clump by the potting bench with a bumblebee that hops between the spikes (dry and grey in winter). No sound. Reduced motion: one still picture.
// PASS 29 adds (97 more dots): a spider spinning an orb web on the north hedge strand by strand (spokes, then the spiral, then a rest with dew, then the web fades and it starts over); a rare stream of five bats that
// pour from the shed's roof at dusk and fly off into the sky one after another; and a rare rabbit nibbling clover on the south lawn that sits up with its ears high now and then and hops away if she comes close.
// No sound. Reduced motion: one still picture.
// PASS 30 adds (46 more dots): a straw bee skep on the east edge of the kitchen garden with bees streaming out of its door and back by day (two fan at the landing board; in winter only one dozes there);
// a rare toad under the watering can's hook at dusk and in the morning that sits breathing, then flicks its tongue at a gnat and gulps; and a rare robin's nest in the south hedge with two blue eggs, a shell
// and a hatched chick that gapes for food while the mother lands with a worm, feeds it and flies off. No sound. Reduced motion: one still picture.
// PASS 31 adds (15 more dots): the skep and the toad redrawn bigger (1.3x) with a clearer outline (the skep: darker alternate coils, a crown knob, an arched dark door, three dark seams between the coils; the toad: a third wart,
// bulging gold eyes with dark pupils, a paler throat); and a grasshopper on the south lawn by day (not in winter or rain) that sits twitching its feelers, crouches, leaps along an arc to a second spot, and back. No sound.
// Reduced motion: one still picture.
// PASS 32 adds (18 more dots): a rare kingfisher (blue back, orange breast, long dark beak) on the fountain rim's east side by day that sits turning its head, dives into the basin, splashes, comes back with a silver fish and gulps it
// (it is gone at once if she comes close); and four fireflies (a core and a soft halo each) that rise from the south lawn at dusk and after dark, blinking, not in winter or heavy rain. No sound. Reduced motion: one still picture.
// PASS 40 adds (21 more dots): a rare sparrow that dust-bathes on a bare patch of the south lawn by day (flies in, rocks and flutters in the dust, puffs rise, shakes and flies off; not in rain or with her close) and a rare bat that sleeps upside down under the shed's eave by day, now and then stretching a wing and twitching an ear. No sound. Reduced motion: one still picture.
// PASS 39 adds (15 more dots; the praying mantis moved onto the lavender's shortest spike, where lime shows against purple, with two more dots for its upper arm and hooked claw tip): a rare grass snake that slides across the south lawn by day (not in winter, heavy rain, or with her close) in an S, olive with a yellow collar and a flicking tongue. No sound. Reduced motion: one still picture.
// PASS 38 adds (8 more dots; the pass 37 dragonfly redrawn: a bright blue head, a thin four-dot body and four wings spread in an X; the gloves now show in half the walks): a rare praying mantis on the tomato cane by day (not in winter or heavy rain) that sways, turns its head, and now and then strikes with its folded forearms; if she comes close it rears and spreads its arms. No sound. Reduced motion: one still picture.
// PASS 37 adds (29 more dots): the chrysalis pod redrawn bigger, olive-green with a gold band; a pair of gardener's gloves on the grass on the south lawn with a mouse that pops up out of one cuff, looks about, twitches its nose and ducks back (by day, not in heavy rain, ducks if she comes close); and a rare dragonfly that perches on the seed packet's stick with its wings flat, flicks them, darts off and comes back. No sound. Reduced motion: one still picture.
// PASS 36 adds (21 more dots): the hummingbird's wings become two blur arcs; a rare chrysalis on a stem darkens and splits, a butterfly crawls out, dries its wings, basks and flies off (by day, not in winter or heavy rain); the wren feeds a chick at the birdhouse door. No sound. Reduced motion: one still picture.
// PASS 35 adds (16 more dots): a rare hummingbird (green back, red throat, long dark beak, blurred wings) that darts in by day and hovers at the lavender, sipping from one spike then the next, and zips off; and a pond skater (a dark body, four pale legs) on the fountain's basin that darts a little way and leaves a ring on the water, by day, not in winter or heavy rain. No sound. Reduced motion: one still picture.
// PASS 34 adds (24 more dots): the pass 33 cricket drawn 1.5x with four legs and two feelers; the hedgehog with six dark spine tips and a pale snout; and a newt on the damp stones east of the fountain by day (not in winter) that walks a little way, stops, lifts its head and swishes its tail. No sound. Reduced motion: one still picture.
// PASS 33 adds (24 more dots): a rare hedgehog drinking at a small spill by the fountain's west wall at dusk and night (it laps, a drop falls from the rim and rings the spill, and it rolls into a ball if she comes close);
// a cricket on a little stone heap on the south lawn at dusk and after dark that raises its wings and chirps in bursts (pale arcs show the song; feelers wave); and the fireflies' cores and halos brighter and bigger. No sound.
// Reduced motion: one still picture.
// Pure functions of the walk's seconds, the hour handed in and the hash of the walk (no random number, no clock of its own).
// =============================================================================
import { hash01 } from './warehouselook.js';
import { GH_STORY_SALT } from './greenhousestory.js';
import * as P from './greenhouseplan.js';
import { voiceFree } from './greenhousebudget.js';

const SALT = GH_STORY_SALT + 150;
const TAU = Math.PI * 2;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const md = (/** @type {number} */ a, /** @type {number} */ m) => ((a % m) + m) % m;
const hr24 = (/** @type {number} */ h) => (Number.isFinite(h) ? md(h, 24) : 12);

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
const FERN = /** @type {number[][]} */ ([]); for (let k = 0; k < 8; k++) FERN.push([0, 0.1 * k]); for (const k of [2, 4, 6]) for (const sg of [-1, 1]) for (let m = 1; m <= (k === 6 ? 2 : 3); m++) FERN.push([sg * 0.11 * m, 0.1 * k + 0.07 * m]);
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

export function createLiving({ reducedMotion = false, lite = false, hour = 12, dusk = false, visits = 0, audio = null, force = null, season = 'summer' } = /** @type {any} */ ({})) {
  const roll = (/** @type {string} */ k, /** @type {number} */ n, /** @type {number} */ p) => (force && force[k] != null ? !!force[k] : hash01(visits, n, SALT) < p); // a rare one: forced on or off, else this visit's roll
  const raceOn = roll('race', 43, ROLL_RACE);
  const tabbyOn = roll('tabby', 44, ROLL_TABBY);
  const beetleOn = roll('beetle', 45, ROLL_BEETLE);
  const pelletOn = roll('pellet', 46, ROLL_PELLET);
  const hogletsOn = roll('hoglets', 47, ROLL_HOGLETS);
  const fledgeOn = roll('fledge', 48, ROLL_FLEDGE);
  const duckOn = roll('duck', 49, ROLL_DUCK);
  const wormOn = roll('worm', 50, ROLL_WORMER);
  const nibbleOn = roll('nibble', 51, ROLL_NIBBLE);
  const swallowOn = roll('swallow', 52, ROLL_SWALLOW);
  const rainbowOn = roll('rainbow', 53, ROLL_RAINBOW);
  const padOn = roll('pad', 54, ROLL_PAD);
  const squirrelOn = roll('squirrel', 55, ROLL_SQUIRREL);
  const batsOn = roll('bats', 56, ROLL_BATS);
  const rabbitOn = roll('rabbit', 57, ROLL_RABBIT);
  const frostForce = force && force.frost !== undefined && force.frost !== null ? !!force.frost : null;
  const sparrowOn = roll('sparrow', 19, ROLL_SPARROW);
  const sunOn = roll('sunflower', 17, ROLL_SUNFLOWER);
  const mouseOn = roll('mouse', 18, ROLL_MOUSE);
  const lizardOn = roll('lizard', 26, ROLL_LIZARD);
  const tortoiseOn = roll('tortoise', 27, ROLL_TORTOISE);
  const gnomeOn = roll('gnome', 31, ROLL_GNOME);
  const robinOn = roll('robin', 32, ROLL_ROBIN);
  const hedgeOn = roll('hedgehog', 36, ROLL_HEDGEHOG);
  const crowOn = roll('crow', 38, ROLL_CROW);
  const batOn = roll('bat', 39, ROLL_BAT);
  const moleOn = roll('mole', 37, ROLL_MOLE);
  const st = { hedge: hedgeOn, mole: moleOn, hwalked: 0, curl: 0, spin: 0, molePop: 0, gnome: gnomeOn, robin: robinOn, rcycle: -1, rpeeped: false, rflee: 0, fluff: 1, burstAt: -1e9, tortoise: tortoiseOn, tuck: 0, walked: 0, mush: 0, rang: -1e9, rings: 0, lizard: lizardOn, dart: 0, bloom: 0, chimed: false, duck: 0, grow: 0, wet: 0, sparrow: sparrowOn, flee: 0, cycle: -1, peeped: false, sunflower: sunOn, mouse: mouseOn, ...(/** @type {{ ccycle: number, cflee: number, wflee: number, feedOn: boolean, feed: ReturnType<typeof feedAt> | undefined, feedAt: number[], sqCycle: number, sqFlee: number, rbCycle: number, rbFlee: number, wpBurst: number }} */ ({})) };
  Object.assign(st, { crow: crowOn, bat: batOn, ccycle: -1, cflee: 0 });
  const wrenOn = roll('wren', 40, ROLL_WREN);
  const starOn = roll('star', 41, ROLL_STAR);
  const balloonOn = roll('balloon', 42, ROLL_BALLOON);
  const toadOn = roll('toad', 58, ROLL_TOAD);
  const nestOn = roll('nest', 59, ROLL_NEST);
  const sipOn = roll('sip', 61, ROLL_SIP);
  const hummerOn = roll('hummer', 62, ROLL_HUMMER);
  const emergeOn = roll('emerge', 63, ROLL_EMERGE);
  const gloveOn = roll('gloves', 64, ROLL_GLOVES);
  const snakeOn = roll('snake', 67, ROLL_SNAKE);
  const dustOn = roll('dust', 68, ROLL_DUST);
  const roostOn = roll('roost', 69, ROLL_ROOST), foxOn = roll('fox', 70, ROLL_FOX), heronOn = roll('heron', 71, ROLL_HERON), magpieOn = roll('magpie', 72, ROLL_MAGPIE), fawnOn = roll('fawn', 73, ROLL_FAWN);
  const mantisOn = roll('mantis', 66, ROLL_MANTIS), woodpOn = roll('woodp', 74, ROLL_WOODP), peaOn = roll('peacock', 75, ROLL_PEA), henOn = roll('hen', 76, ROLL_HEN), fishOn = roll('fish', 77, ROLL_FISH), doveOn = roll('dove', 78, ROLL_DOVE), bubOn = roll('bubble', 80, ROLL_BUB), boatOn = roll('boat', 79, ROLL_BOAT), planeOn = roll('plane', 81, ROLL_PLANE), kiteOn = roll('kite', 82, ROLL_KITE), slugOn = roll('slug', 83, ROLL_SLUG);
  const perchOn = roll('perch', 65, ROLL_PERCH);
  const kingOn = roll('king', 60, ROLL_KING);
  Object.assign(st, { slug: slugOn, kite: kiteOn, plane: planeOn, bubble: bubOn, boat: boatOn, dove: doveOn, fish: fishOn, hen: henOn, peacock: peaOn, woodp: woodpOn, wpBurst: -1, fawn: fawnOn, magpie: magpieOn, heron: heronOn, fox: foxOn, dust: dustOn, roost: roostOn, snake: snakeOn, mantis: mantisOn, gloves: gloveOn, perch: perchOn, emerge: emergeOn, wren: wrenOn, star: starOn, balloon: balloonOn, wflee: 0, race: raceOn, tabby: tabbyOn, beetle: beetleOn, pellet: pelletOn, hoglets: hogletsOn, fledge: fledgeOn, duck: duckOn, worm: wormOn, nibble: nibbleOn, swallow: swallowOn, rainbow: rainbowOn, pad: padOn, squirrel: squirrelOn, sqCycle: -1, sqFlee: 0, bats: batsOn, rabbit: rabbitOn, rbCycle: -1, rbFlee: 0, toad: toadOn, nest: nestOn, king: kingOn, sip: sipOn, hummer: hummerOn });
  const STEM = [0.2, 0.55, 0.2], LEAF = [0.35, 0.78, 0.3], TOM = [0.95, 0.2, 0.15], SUN = [1, 0.72, 0.05], BROWN = [0.4, 0.25, 0.12];
  const FLY = [0.1, 0.55, 0.8], WING = [0.85, 0.97, 1], SHELL = [0.72, 0.5, 0.3], BODY = [0.85, 0.8, 0.6], SLIME = [0.9, 0.95, 1];
  const MOUSEC = [0.65, 0.6, 0.55], EAR = [0.95, 0.7, 0.72], DROP = [0.7, 0.88, 1];
  const ink = [0.08, 0.06, 0.06];
  let lastClock = 0;
  function dots(/** @type {{ put: (j: number, x: number, y: number, z: number, rgb: number[], a: number, s: number) => void, hide: (j: number) => void, j0: number, clock: number, cat?: { x: number, z: number } | null, rain?: number, wind?: number, canHome?: boolean }} */ { put, hide, j0, clock, cat = /** @type {{ x: number, z: number } | null} */ (null), rain = 0, wind = 0, canHome = true }) {
    let j = j0;
    const skip = (/** @type {number} */ n) => { for (let q = 0; q < n; q++) hide(j++); };
    const fr = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ m, /** @type {number} */ sm, /** @type {number} */ al, pt = 0) => (/** @type {number} */ f, /** @type {number} */ h, /** @type {number} */ sd, /** @type {number[]} */ col, /** @type {number} */ sz, a2 = al) => put(j++, x + f * m, y + (h + f * pt) * m, z + sd * m, col, a2, sz * sm); // a dot in a creature's own frame: forward, up, toward the viewer (m scales the frame, sm the dot, pt the pitch)
    const dt = Math.min(0.25, Math.max(0, clock - lastClock)); lastClock = clock;
    const still = reducedMotion, mv = still ? 0 : 1, rainy = !still && rain > 0.3, nearC = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => !still && cat ? Math.hypot(cat.x - x, cat.z - z) < r : false; // rainy: rain; nearC: her close to a place
    // ---- the kitchen bed's seedlings
    const g = growthAt(clock, still); st.grow = g;
    P.SPROUT_SPOTS.forEach(([x, z], i) => {
      const k = 0.85 + 0.15 * hash01(i, 1, SALT), gi = clamp01(g * k), sway = still ? 0 : 0.03 * Math.sin(clock * 1.1 + i * 1.7);
      put(j++, x + sway * 0.5, SOIL + 0.06 + 0.08 * gi, z, STEM, 0.97, 0.12 + 0.07 * gi); // seated on the soil
      put(j++, x + sway, SOIL + 0.1 + 0.16 * gi, z, LEAF, 0.97, 0.16 + 0.24 * gi);
    });
    {
      const [x, z] = P.SPROUT_SPOTS[2], ripe = still ? 1 : sst((g - 0.82) / 0.18);
      if (ripe > 0.02) put(j++, x + 0.12, SOIL + 0.14 + 0.1 * g, z + 0.12, TOM, 0.97 * ripe, 0.16 + 0.14 * ripe); else hide(j++);
    }
    // ---- the rare sunflower in the bed's corner
    const sx = SUNFLOWER.x, sz = SUNFLOWER.z, near = cat ? Math.hypot(cat.x - sx, cat.z - sz) : 1e9;
    let bloom = 0;
    if (sunOn) {
      if (still) bloom = 1;
      else {
        const want = near < SUNFLOWER.near ? 1 : 0;
        st.bloom += (want - st.bloom) * Math.min(1, dt * 0.35); bloom = st.bloom;
        if (want && bloom > 0.5 && !st.chimed) { st.chimed = true; try { if (audio && typeof audio === 'object' && audio.isMuted?.() === false) audio.chime?.(); } catch { /* sound is optional */ } }
      }
    }
    const sa = sunOn ? Math.max(0.35, bloom) : 0, sh = 0.55 + 0.7 * sa; // the green shoot is always up; the head rises and opens
    for (let k = 0; k < 5; k++, j++) { if (!sunOn) { hide(j); continue; } put(j, sx + (still ? 0 : 0.02 * Math.sin(clock * 0.9 + k)), SOIL + 0.1 + sh * (k + 1) / 5, sz, STEM, 0.97, 0.26 + 0.03 * k); }
    for (let k = 0; k < 6; k++, j++) {
      if (!sunOn) { hide(j); continue; }
      const a = (k / 6) * TAU, r = 0.12 + 0.4 * bloom;
      put(j, sx + Math.cos(a) * r, SOIL + 0.1 + sh, sz + Math.sin(a) * r * 0.3 - 0.02, SUN, 0.97 * Math.min(1, 0.3 + bloom), 0.5 + 0.55 * bloom);
    }
    if (sunOn) put(j, sx, SOIL + 0.1 + sh, sz - 0.04, BROWN, 0.97, 0.4 + 0.3 * bloom); else hide(j); j++;
    // ---- the dragonfly over the fountain (by day; reduced motion: one still hover)
    {
      const on = still || flyDay(hour, dusk);
      const f = still ? { x: FLY_AT.x + 2.6, y: 1.8, z: FLY_AT.z - 1.6, a: 0.5 } : flyAt(clock);
      const ca = Math.cos(f.a), sa2 = Math.sin(f.a);
      if (!on) { skip(4); }
      else {
        put(j++, f.x, f.y, f.z, FLY, 0.97, 0.5);
        put(j++, f.x - ca * 0.3, f.y, f.z + sa2 * 0.3, FLY, 0.9, 0.32);
        const wa = still ? 0.8 : 0.55 + 0.45 * Math.sin(clock * 38), wsz = lite ? 0 : 0.85;
        for (let s = -1; s <= 1; s += 2) { if (wsz > 0) put(j++, f.x + sa2 * 0.22 * s, f.y + 0.06, f.z + ca * 0.22 * s, WING, 0.75 * wa, wsz); else hide(j++); }
      }
    }
    // ---- the snail and its shining trail
    {
      const x = snailX(clock, still), z = SNAIL.z;
      for (let q = 0; q < 4; q++, j++) put(j, x - 0.2 - 0.17 * q, 0.07, z + 0.01 * q, SLIME, 0.45 * (1 - q / 4), 0.28);
      put(j++, x, 0.2, z, SHELL, 0.97, 0.36); put(j++, x + 0.2, 0.1, z, BODY, 0.97, 0.26);
      put(j++, x - 0.01, 0.21, z - 0.03, [0.45, 0.28, 0.14], 0.97, 0.18); // the shell's swirl
      put(j++, x + 0.28, 0.15, z - 0.04, ink, 0.97, 0.07); put(j++, x + 0.28, 0.15, z + 0.05, ink, 0.97, 0.07); // eye-stalk tips
    }
    // ---- the glass's beads and runs on the south wall
    const wet = glassWet(rain, hour, still); st.wet = wet;
    const nDrop = lite ? 3 : 5, NB = lite ? 4 : 8;
    for (let i = 0; i < 5; i++, j += 2) {
      if (i >= nDrop || wet < 0.05) { hide(j); hide(j + 1); continue; }
      let x = GLASS.x0 + (GLASS.x1 - GLASS.x0) * hash01(i, 2, SALT); if (Math.abs(x) < GLASS.gap) x += x < 0 ? -GLASS.gap : GLASS.gap;
      const f = still ? 0.3 + 0.12 * i : (clock * (0.05 + 0.03 * hash01(i, 3, SALT)) + hash01(i, 4, SALT)) % 1, y = GLASS.top - (GLASS.top - GLASS.bottom) * f * f;
      put(j, x, y, GLASS.z, DROP, 0.95 * wet, 0.5 + 0.3 * f);
      put(j + 1, x, Math.min(GLASS.top, y + 0.22 + 0.5 * f), GLASS.z, DROP, 0.55 * wet, 0.3);
    }
    for (let b = 0; b < 8; b++, j++) {
      if (b >= NB || wet < 0.05) { hide(j); continue; }
      let x = GLASS.x0 + (GLASS.x1 - GLASS.x0) * hash01(b, 5, SALT); if (Math.abs(x) < GLASS.gap) x += x < 0 ? -GLASS.gap : GLASS.gap;
      put(j, x, 1.0 + 2.2 * hash01(b, 6, SALT), GLASS.z, DROP, 0.85 * wet, 0.34 + 0.14 * hash01(b, 7, SALT));
    }
    // ---- the rare mouse at the pot stack (dusk and night; ducks when she is close)
    {
      const nearM = cat ? Math.hypot(cat.x - MOUSE_AT.x, cat.z - MOUSE_AT.z) : 1e9;
      if (mouseOn && !still) st.duck += ((nearM < MOUSE_AT.scare ? 1 : 0) - st.duck) * Math.min(1, dt * 2.5);
      else if (still) st.duck = 0;
      const on = mouseOn && (still || dusk || hour >= 17.5 || hour < 6), peek = on ? (1 - st.duck) : 0;
      const x = MOUSE_AT.x, z = MOUSE_AT.z, y = MOUSE_AT.h * 0.55 - 0.05 + 0.22 * peek + (still ? 0 : 0.015 * Math.sin(clock * 6 * mv));
      const a = 0.97 * (peek > 0.05 ? 1 : 0);
      put(j++, x, y, z, MOUSEC, a, 0.42); put(j++, x - 0.1, y + 0.2, z, EAR, a, 0.2); put(j++, x + 0.1, y + 0.2, z, EAR, a, 0.2);
      put(j++, x - 0.06, y + 0.04, z - 0.14, ink, a, 0.1); put(j++, x + 0.06, y + 0.04, z - 0.14, ink, a, 0.1);
    }
    const day = still || flyDay(hour, dusk);
    const fine = day && !rainy; // a fine day (reduced motion: always)
    const gate = (/** @type {boolean | number} */ ok, /** @type {number} */ n, a = 1) => { const on = ok && fine && a >= 0.05; if (!on) skip(n); return on; }; // true when the creature is out (else its n dots are hidden)
    // ---- pass 16: the bee at the marigolds (by day), and at the sunflower's open head
    {
      const b = beeAt(clock, still), buzz = still ? 0.8 : 0.55 + 0.45 * Math.sin(clock * 45);
      if (!day) skip(4);
      else {
        put(j++, b.x, b.y, b.z, [0.98, 0.78, 0.1], 0.97, 0.25); put(j++, b.x + 0.07, b.y, b.z, ink, 0.97, 0.16);
        for (let s2 = -1; s2 <= 1; s2 += 2) { if (!lite) put(j++, b.x - 0.02, b.y + 0.07, b.z + 0.07 * s2, WING, 0.7 * buzz, 0.24); else hide(j++); }
      }
      const open = sunOn && day && bloom > 0.6;
      if (!open) skip(3);
      else {
        const a = still ? 0.8 : clock * 1.4, cx = sx + Math.cos(a) * 0.45 * bloom, cy = SOIL + 0.1 + sh + 0.22 + (still ? 0 : 0.05 * Math.sin(clock * 6)), cz = sz - 0.12 + Math.sin(a) * 0.1;
        put(j++, cx, cy, cz, [0.98, 0.78, 0.1], 0.97, 0.17);
        for (let s2 = -1; s2 <= 1; s2 += 2) { if (!lite) put(j++, cx, cy + 0.06, cz + 0.06 * s2, WING, 0.7 * buzz, 0.17); else hide(j++); }
      }
    }
    // ---- pass 16: thistledown drifting on a dry bright day (reduced motion: the same few seeds, still)
    {
      const on = day && (still || rain < 0.1), nd = lite ? 3 : DOWN_SEEDS;
      for (let i = 0; i < DOWN_SEEDS; i++, j++) {
        if (!on || i >= nd) { hide(j); continue; }
        const d = downAt(i, clock, still); put(j, d.x, d.y, d.z, [1, 0.99, 0.95], 0.8 * d.a, 0.22);
      }
    }
    // ---- pass 16: a caterpillar inching along the bed's board (humps travel down its five segments)
    {
      const C = CATERPILLAR, L = C.x1 - C.x0, hx = C.x0 + (still ? 0.5 * L : (clock * C.speed) % L);
      for (let q = 0; q < 5; q++, j++) {
        if (!day) { hide(j); continue; }
        const hump = still ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 2.4 - q * 0.9);
        put(j, hx - q * (0.07 + 0.025 * hump), C.y + 0.04 * hump * (q > 0 ? 1 : 0.3), C.z, q === 0 ? [0.3, 0.5, 0.15] : [0.55, 0.82, 0.25], 0.97, q === 0 ? 0.17 : 0.19);
      }
    }
    // ---- pass 16: the rare sparrow at the fountain's rim: arrives, drinks (dips its head), flies off; flees early if she comes close
    {
      const sp = sparrowPhase(clock, still), S = SPARROW;
      const a0 = 0.35 * Math.PI + 0.5 * hash01(sp.cycle, 25, SALT), ix = Math.cos(a0), iz = Math.sin(a0);
      const px = FLY_AT.x + ix * S.rim, pz = FLY_AT.z + iz * S.rim, cat2 = cat ? Math.hypot(cat.x - px, cat.z - pz) : 1e9;
      if (sp.cycle !== st.cycle) { st.cycle = sp.cycle; st.peeped = false; st.flee = 0; }
      if (!still && sp.ph === 2) st.flee += ((cat2 < S.scare ? 1 : 0) - st.flee) * Math.min(1, dt * 3);
      const on = sparrowOn && day && sp.ph > 0, ours = Math.max(0, 1 - 1.6 * st.flee);
      if (!on || ours < 0.02) skip(6);
      else {
        let lift = 0, out = 0;
        if (sp.ph === 1) { const e = 1 - sst(sp.k); out = 6 * e; lift = 2.2 * e; } else if (sp.ph === 3) { const e = sst(sp.k); out = 6 * e; lift = 2.4 * e; } else lift = 1.6 * st.flee;
        const fl = sp.ph === 2 ? 0 : 1, bx = px - ix * out * 0.9 + iz * out * 0.4 * fl, bz = pz - iz * out * 0.9 - ix * out * 0.4 * fl, by = S.y + 0.04 + lift;
        const peck = sp.ph === 2 && !still ? Math.max(0, Math.sin(sp.t * 2.4)) ** 3 : 0, hop = sp.ph === 2 && !still ? 0.025 * Math.abs(Math.sin(sp.t * 4.8)) : 0;
        const al = 0.97 * ours, flap = fl && !still ? 0.1 * Math.sin(clock * 40) : 0;
        put(j++, bx, by + hop, bz, [0.62, 0.45, 0.28], al, 0.48);                                         // body
        put(j++, bx - ix * 0.14, by + hop + 0.1 - 0.1 * peck, bz - iz * 0.14, [0.42, 0.3, 0.2], al, 0.32);  // head (toward the water)
        put(j++, bx - ix * 0.26, by + hop + 0.09 - 0.14 * peck, bz - iz * 0.26, [0.95, 0.7, 0.2], al, 0.1); // beak
        put(j++, bx + ix * 0.2, by + hop - 0.02 + (fl ? 0.04 : 0), bz + iz * 0.2, [0.4, 0.3, 0.22], al, 0.15); // tail
        put(j++, bx - ix * 0.19 - iz * 0.05, by + hop + 0.13 - 0.1 * peck, bz - iz * 0.19 + ix * 0.05, ink, al, 0.05); // eye
        put(j++, bx + iz * 0.02, by + hop + 0.04 + flap + (fl ? 0.1 : 0), bz - ix * 0.02, [0.3, 0.2, 0.12], al, fl ? 0.3 : 0.2); // wing
        if (sp.ph === 1 && sp.k > 0.85 && !st.peeped && !still) {
          st.peeped = true;
          try { if (audio && typeof audio === 'object' && audio.isMuted?.() === false && voiceFree(audio, 0.6)) audio.peep?.(0.8); } catch { /* sound is optional */ }
        }
      }
    }
    // ---- pass 17: a spider lowers itself on a thread from the shed's eave (by day; four faint thread dots above it)
    {
      const S = SPIDER, y = spiderY(clock, still);
      if (!day) skip(5);
      else {
        put(j++, S.x, y, S.z, [0.16, 0.12, 0.1], 0.97, 0.24);
        for (let q = 1; q <= 4; q++) put(j++, S.x, Math.min(S.top, y + 0.16 * q), S.z, [0.92, 0.93, 1], 0.28, 0.1);
      }
    }
    // ---- pass 17: an earthworm on the path after rain or in the morning dew (reduced motion: one still worm)
    {
      const W = WORM, on = still || glassWet(rain, hour, false) > 0.3 && !dusk, wx = W.x0 + (still ? 0.4 : (clock * W.speed) % (W.x1 - W.x0));
      for (let q = 0; q < 3; q++, j++) {
        if (!on) { hide(j); continue; }
        put(j, wx - q * 0.12, 0.06, W.z + (still ? 0.03 * (q - 1) : 0.045 * Math.sin(clock * 2 - q * 1.3)), q === 0 ? [0.78, 0.45, 0.4] : [0.7, 0.4, 0.36], 0.9, 0.17);
      }
    }
    // ---- pass 17: the watering can's drip (a drop falls from its spout, a ring spreads where it lands)
    {
      const C = CAN_DRIP, d = dripAt(clock, still);
      if (!canHome) { skip(4); } else {
      if (d.splash === 0) put(j++, C.x, C.y0 - (C.y0 - 0.04) * d.fall * d.fall, C.z, DROP, 0.9, 0.17); else hide(j++);
      if (d.splash > 0) { put(j++, C.x + 0.12 * d.splash, 0.03, C.z, DROP, 0.6 * (1 - d.splash), 0.2); put(j++, C.x - 0.12 * d.splash, 0.03, C.z, DROP, 0.6 * (1 - d.splash), 0.2); } else { hide(j++); hide(j++); }
      put(j++, C.x, 0.025, C.z, DROP, 0.28, 0.3); // the little wet patch under the spout
    }
    }
    // ---- pass 17: the rare lizard sunning on the cold frame's lid (by day; darts off when she comes close)
    {
      const Z = LIZARD, nearZ = cat ? Math.hypot(cat.x - Z.x, cat.z - Z.z) : 1e9;
      if (lizardOn && !still) st.dart += ((nearZ < Z.scare ? 1 : 0) - st.dart) * Math.min(1, dt * 4);
      else if (still) st.dart = 0;
      const out = Math.max(0, 1 - 1.5 * st.dart), on = lizardOn && day && out > 0.03, x = Z.x + 1.6 * st.dart, flick = still ? 0 : 0.05 * Math.sin(clock * 3);
      if (!on) skip(5);
      else {
        const a = 0.97 * out, g = [0.35, 0.55, 0.25];
        put(j++, x, Z.y, Z.z, g, a, 0.26); put(j++, x + 0.2, Z.y + 0.015, Z.z, [0.4, 0.6, 0.3], a, 0.19);
        put(j++, x - 0.2, Z.y - 0.01, Z.z + 0.04 + flick, g, a, 0.14); put(j++, x - 0.34, Z.y - 0.01, Z.z + 0.08 + 2 * flick, g, a, 0.1);
        put(j++, x + 0.27, Z.y + 0.06, Z.z - 0.03, ink, a, 0.05);
      }
    }
    // ---- pass 18: fairy-ring toadstools after rain or in the morning dew (they pop up over a few seconds; reduced motion: standing)
    {
      const R = RING, wetNow = glassWet(rain, hour, false) > 0.3 && !dusk;
      if (still) st.mush = 1; else st.mush += ((wetNow ? 1 : 0) - st.mush) * Math.min(1, dt / R.grow * 3);
      const up = sst(st.mush);
      for (let q = 0; q < R.n; q++) {
        const a = q * (TAU / R.n) + 0.5, mx = R.x + Math.cos(a) * R.r, mz = R.z + Math.sin(a) * R.r * 0.7, k = up * (0.85 + 0.15 * hash01(q, 28, SALT));
        if (up < 0.04) { skip(3); continue; }
        put(j++, mx, LIFT.stem * 0.5 * k, mz, [0.97, 0.94, 0.84], 0.97, 0.2 * k);
        put(j++, mx, LIFT.stem * 1.2 * k, mz, [0.9, 0.18, 0.15], 0.97, 0.3 * k);
        put(j++, mx + 0.03, LIFT.stem * 1.6 * k, mz - 0.06, [1, 1, 0.97], 0.97, 0.1 * k); // the white spot on the cap
      }
    }
    // ---- pass 18: a cobweb on the shed's wall, bright with dew (it twinkles); fainter and plain when dry (a rim of twelve dots, six inner, a hub, three glints)
    {
      const W = WEB, wetW = glassWet(rain, hour, still), glint = still ? 0.8 : 0.5 + 0.5 * Math.sin(clock * 2.3), silk = [0.97, 0.98, 1];
      for (let q = 0; q < 12; q++, j++) {
        const a = q * (TAU / 12) + 0.3, rr = W.r * (0.94 + 0.06 * hash01(q, 29, SALT));
        put(j, W.x + Math.cos(a) * rr, W.y + Math.sin(a) * rr, W.z, silk, 0.55 + 0.3 * wetW, 0.12);
      }
      for (let q = 0; q < 6; q++, j++) { const a = q * (TAU / 6) + 0.8, rr = W.r * 0.5; put(j, W.x + Math.cos(a) * rr, W.y + Math.sin(a) * rr, W.z, silk, 0.45 + 0.3 * wetW, 0.09); }
      put(j++, W.x, W.y, W.z, silk, 0.55 + 0.3 * wetW, 0.1); // the hub
      for (let q = 0; q < 3; q++, j++) {
        if (wetW < 0.2) { hide(j); continue; }
        const a = q * (TAU / 3) + 1.1, rr = W.r * (0.5 + 0.45 * (q % 2)), tw = still ? 0.8 : 0.5 + 0.5 * Math.sin(clock * 2.3 + q * 2.1);
        put(j, W.x + Math.cos(a) * rr, W.y + Math.sin(a) * rr, W.z + 0.02, DROP, 0.6 + 0.4 * wetW * (0.4 + 0.6 * (q === 0 ? glint : tw)), 0.2 + 0.14 * tw);
      }
    }
    // ---- pass 18: a wind chime at the shed's eave: a ring, a cord, a wooden plate and five brass rods (two dots each) that swing with the wind; a strong gust rings one soft note now and then
    {
      const C = CHIME, sw = chimeSwing(clock, wind, still), brass = [0.22, 0.38, 0.45], tip = [1, 0.93, 0.62], wood = [0.4, 0.26, 0.13];
      put(j++, C.x, C.top, C.z, wood, 0.97, 0.18); // the ring it hangs from
      put(j++, C.x + sw * 0.04, C.top - 0.1, C.z, wood, 0.97, 0.07); put(j++, C.x + sw * 0.08, C.top - 0.2, C.z, wood, 0.97, 0.07); // the cord
      put(j++, C.x + sw * 0.12, C.top - 0.3, C.z, wood, 0.97, 0.3); // the plate
      for (let q = 0; q < C.rods; q++) {
        const len = 0.2 + 0.07 * ((q * 2) % C.rods), a = (q / C.rods) * TAU, hx = Math.cos(a) * 0.1, hz = Math.sin(a) * 0.08, ph = still ? 0 : 0.5 * q;
        const s2 = (sw * Math.sin(ph + clock * 0.4) + sw * 0.5) * len, x = C.x + hx + s2 + sw * 0.12, y = C.top - 0.4 - len;
        put(j++, x, y + len * 0.5, C.z + hz, brass, 0.97, 0.12); put(j++, x + s2 * 0.2, y, C.z + hz, tip, 0.97, 0.15);
      }
      if (!still && wind > C.gust && clock - st.rang > C.gap) {
        st.rang = clock;
        try { if (audio && typeof audio === 'object' && audio.isMuted?.() === false && voiceFree(audio, 0.9)) audio.chime?.(); } catch { /* sound is optional */ }
      }
    }
    // ---- pass 18: a puddle on the path (seven low dots in a flat oval, a glint) and two ripples while it rains (reduced motion: the puddle with a still ring)
    {
      const U = PUDDLE, rainy = still || rain > U.rain, f = still ? 0.4 : (clock * 0.7) % 1, f2 = still ? 0.8 : (clock * 0.7 + 0.5) % 1;
      for (let q = 0; q < 7; q++, j++) {
        if (!rainy) { hide(j); continue; }
        const a = q * (TAU / 6), c0 = q === 6 ? 0 : 1;
        put(j, U.x + Math.cos(a) * U.r * 0.45 * c0, LIFT.ground, U.z + Math.sin(a) * U.r * 0.25 * c0, [0.5, 0.68, 0.88], 0.9, 0.4);
      }
      if (!rainy) skip(3);
      else {
        put(j++, U.x - 0.15, LIFT.ground * 1.3, U.z - 0.05, [1, 1, 1], 0.85, 0.1); // the sky's glint
        put(j++, U.x + 0.3 - 0.2 * f, LIFT.ground * 1.2, U.z + 0.1, [0.9, 0.95, 1], 0.8 * (1 - f), 0.12 + 0.3 * f);
        put(j++, U.x - 0.3 + 0.2 * f2, LIFT.ground * 1.2, U.z - 0.12, [0.9, 0.95, 1], 0.8 * (1 - f2), 0.12 + 0.3 * f2);
      }
    }
    // ---- pass 18: the rare tortoise on the lawn (by day; tucks its head in and stops if she comes close)
    {
      const T = TORTOISE, nearT = cat ? Math.hypot(cat.x - tortoiseAt(st.walked).x, cat.z - T.z) : 1e9;
      if (tortoiseOn && !still) { st.tuck += ((nearT < T.scare ? 1 : 0) - st.tuck) * Math.min(1, dt * 3); st.walked += dt * T.speed * (1 - st.tuck) * (day ? 1 : 0); }
      else if (still) st.tuck = 0;
      const pos2 = tortoiseAt(st.walked, still), on = tortoiseOn && day, out = 1 - st.tuck, x = pos2.x, dir = pos2.dir, sh = T.shell;
      if (!on) skip(9);
      else {
        const step = still ? 0 : 0.03 * Math.sin(st.walked * 14) * out, plate = [0.9, 0.76, 0.42], leg = [0.5, 0.68, 0.3];
        put(j++, x, sh + 0.04, T.z, [0.36, 0.28, 0.13], 0.97, 0.52); // the shell
        put(j++, x, sh + 0.14, T.z, plate, 0.97, 0.26); put(j++, x - 0.14 * dir, sh + 0.08, T.z + 0.04, plate, 0.97, 0.2); put(j++, x + 0.14 * dir, sh + 0.08, T.z + 0.04, plate, 0.97, 0.2); // its plates
        put(j++, x + dir * (0.26 + 0.1 * out), sh + 0.01 + 0.03 * out, T.z, leg, 0.97, 0.08 + 0.14 * out); // the head
        if (out > 0.15) put(j++, x + dir * (0.34 + 0.1 * out), sh + 0.05, T.z - 0.05, ink, 0.97 * out, 0.045); else hide(j++); // its eye
        for (let s3 = -1; s3 <= 1; s3 += 2) { if (out > 0.15) put(j++, x + 0.15 * s3 * dir + step * s3, LIFT.stem, T.z + 0.06, leg, 0.97 * out, 0.15); else hide(j++); }
        put(j++, x - dir * 0.3, sh - 0.04, T.z, leg, 0.97 * out, 0.08 + 0.02 * out); // the tail
      }
    }
    const night = !still && (dusk || hour >= 17.5 || hour < 6);
    // ---- pass 19: ants carrying leaf bits home along the path (dry day; reduced motion: the same line, still)
    {
      const A = ANTS, on = still || (day && rain < 0.3);
      for (let q = 0; q < A.n; q++, j++) {
        if (!on) { hide(j); continue; }
        put(j, antX(q, clock, still), 0.09, A.z + (still ? 0.04 * Math.sin(q * 2) : 0.05 * Math.sin(clock * 1.7 + q * 2.3)), [0.1, 0.06, 0.04], 0.97, 0.2);
      }
      for (let q = 0; q < 3; q++, j++) {
        if (!on) { hide(j); continue; }
        const w = q * 2; put(j, antX(w, clock, still), 0.17, A.z + (still ? 0.04 * Math.sin(w * 2) : 0.05 * Math.sin(clock * 1.7 + w * 2.3)), [0.2, 0.7, 0.15], 0.97, 0.3); // a leaf bit held high
      }
      if (on) put(j++, A.x1 + 0.12, 0.07, A.z, [0.55, 0.38, 0.22], 0.97, 0.3); else hide(j++); // the anthill's mouth
    }
    // ---- pass 19: a dandelion clock; a gust or her coming close blows the seeds off, and they grow back slowly (reduced motion: a full head, still)
    {
      const D = DANDELION, nearD = cat ? Math.hypot(cat.x - D.x, cat.z - D.z) : 1e9;
      if (still) { st.fluff = 1; st.burstAt = -1e9; }
      else {
        st.fluff = Math.min(1, st.fluff + dt / D.regrow);
        if (st.fluff > 0.6 && (nearD < D.near || (wind > D.gust && rain < 0.3))) { st.fluff = 0.15; st.burstAt = clock; }
      }
      const sway = still ? 0 : 0.04 * Math.sin(clock * 1.3) * (0.4 + wind), f = st.fluff;
      put(j++, D.x, 0.1, D.z, LEAF, 0.97, 0.26); put(j++, D.x + sway * 0.3, D.stem * 0.5, D.z, STEM, 0.97, 0.12); put(j++, D.x + sway * 0.7, D.stem * 0.8, D.z, STEM, 0.97, 0.12);
      for (let q = 0; q < 5; q++, j++) {
        const a = q * (TAU / 5) + 0.4, rr = q === 4 ? 0 : 0.14 * f;
        put(j, D.x + sway + Math.cos(a) * rr, D.stem + Math.sin(a) * rr * 0.9, D.z + 0.02, [1, 0.99, 0.95], 0.95, (q === 4 ? 0.3 : 0.24) * (0.3 + 0.7 * f));
      }
      const age = clock - st.burstAt;
      for (let q = 0; q < 5; q++, j++) {
        if (still || age < 0 || age > D.burst) { hide(j); continue; }
        const u = age / D.burst, h1 = hash01(q, 33, SALT), h2 = hash01(q, 34, SALT);
        put(j, D.x + sway + (0.6 + 1.6 * h1) * u * 1.4, D.stem + 0.25 * Math.sin(u * 3 + q) + 0.5 * u * (0.5 + h2), D.z + (h2 - 0.5) * 0.9 * u, [1, 0.99, 0.95], 0.85 * (1 - u), 0.24);
      }
    }
    // ---- pass 19: a bee asleep on a marigold at dusk and at night (two little z's float up from it); reduced motion: asleep, still
    {
      const f = flowerAt(SLEEP_FLOWER), on = still || !day, zz = still ? 0.5 : (clock * 0.35) % 1;
      if (!on) { skip(4); }
      else {
        put(j++, f.x, f.y + 0.1, f.z - 0.06, [0.98, 0.78, 0.1], 0.97, 0.27); put(j++, f.x + 0.06, f.y + 0.1, f.z - 0.06, ink, 0.97, 0.15);
        put(j++, f.x + 0.12, f.y + 0.28 + 0.2 * zz, f.z - 0.1, [0.85, 0.9, 1], 0.8 * (1 - zz), 0.12 + 0.08 * zz); put(j++, f.x + 0.2, f.y + 0.2 + 0.2 * ((zz + 0.5) % 1), f.z - 0.1, [0.85, 0.9, 1], 0.7 * (1 - ((zz + 0.5) % 1)), 0.1 + 0.08 * ((zz + 0.5) % 1));
      }
    }
    // ---- pass 19 (redrawn in pass 20): the rare garden gnome, a proper little figure facing the path: boots, blue coat, arms (one holds out the lantern), a face with a nose,
    // a long white beard and a tall red hat that bends at the tip; the lantern glows after dark
    {
      const G = GNOME, a = 0.97, h = G.h, zf = G.z + 0.12, BLUE = [0.2, 0.32, 0.72], RED = [0.88, 0.13, 0.11], WHITE = [0.98, 0.98, 0.96], SKIN = [0.97, 0.76, 0.62];
      if (!gnomeOn) { skip(GNOME_SLOTS); }
      else {
        const lit = still ? 0.7 : night ? 0.65 + 0.35 * Math.sin(clock * 5) * Math.sin(clock * 3.1) : 0, sw = still ? 0 : 0.015 * Math.sin(clock * 1.6);
        for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, G.x + 0.12 * s2, h * 0.05, zf, [0.3, 0.2, 0.12], a, 0.2); // boots
        put(j++, G.x, h * 0.24, G.z, BLUE, a, 0.52); put(j++, G.x, h * 0.42, G.z, [0.22, 0.34, 0.75], a, 0.44); // the coat
        put(j++, G.x - 0.25, h * 0.42, G.z + 0.04, BLUE, a, 0.2); put(j++, G.x + 0.27, h * 0.42, zf, [0.97, 0.97, 0.95], a, 0.2); // an arm at his side; a mitten holding the lantern out
        put(j++, G.x, h * 0.62, zf, SKIN, a, 0.3); put(j++, G.x, h * 0.57, zf + 0.12, [0.95, 0.5, 0.45], a, 0.13); // face and nose
        for (let q = 0; q < 4; q++) put(j++, G.x, h * (0.47 - 0.07 * q), zf + 0.1 + 0.005 * q, WHITE, a, 0.22 - 0.05 * q); // the beard: a narrow white wedge below the face, pointing down
        put(j++, G.x, h * 0.76, G.z + 0.04, RED, a, 0.4); put(j++, G.x, h * 0.86, G.z, RED, a, 0.28); put(j++, G.x + 0.02, h * 0.95, G.z, [0.9, 0.16, 0.14], a, 0.18); put(j++, G.x + 0.1, h * 1.03, G.z, [0.92, 0.2, 0.16], a, 0.11); // the tall hat, bent at the tip
        put(j++, G.x + 0.3 + sw, h * 0.27, zf, [1, 0.85, 0.4], a, 0.17); // the lantern
        if (lit > 0.02) put(j++, G.x + 0.3 + sw, h * 0.27, zf + 0.04, [1, 0.8, 0.3], 0.45 * lit, 0.45 + 0.15 * lit); else hide(j++);
      }
    }
    // ---- pass 19: the rare robin on the rain barrel's rim (by day): lands, sings one peep, flits off; leaves early if she comes close
    {
      const R = ROBIN, rp = robinPhase(clock, still), px = P.RAIN_BARREL.x + R.dx, pz = P.RAIN_BARREL.z - 0.1, py = P.RAIN_BARREL.h + 0.09;
      const catR = cat ? Math.hypot(cat.x - px, cat.z - pz) : 1e9;
      if (rp.cycle !== st.rcycle) { st.rcycle = rp.cycle; st.rpeeped = false; st.rflee = 0; }
      if (!still && rp.ph === 2) st.rflee += ((catR < R.scare ? 1 : 0) - st.rflee) * Math.min(1, dt * 3);
      const ours = Math.max(0, 1 - 1.6 * st.rflee), on = robinOn && day && rp.ph > 0 && ours > 0.02;
      if (!on) { skip(6); }
      else {
        let lift = 0, out = 0;
        if (rp.ph === 1) { const e = 1 - sst(rp.k); out = 4 * e; lift = 1.6 * e; } else if (rp.ph === 3) { const e = sst(rp.k); out = 4 * e; lift = 2 * e; } else lift = 1.4 * st.rflee;
        const bx = px - out * 0.8, bz = pz + out * 0.5, hop = rp.ph === 2 && !still ? 0.02 * Math.abs(Math.sin(rp.t * 3.2)) : 0, y = py + lift + hop, al = 0.97 * ours;
        const sing = rp.ph === 2 && !still ? Math.max(0, Math.sin(rp.t * 1.6)) ** 4 : 0;
        put(j++, bx, y, bz, [0.45, 0.33, 0.24], al, 0.52); put(j++, bx + 0.03, y - 0.02, bz - 0.07, [0.95, 0.42, 0.18], al, 0.4); // body and the orange breast
        put(j++, bx - 0.07, y + 0.11 + 0.02 * sing, bz - 0.05, [0.5, 0.38, 0.28], al, 0.32); put(j++, bx - 0.19, y + 0.1 + 0.05 * sing, bz - 0.05, [1, 0.8, 0.2], al, 0.1); // head, beak (open when it sings)
        put(j++, bx + 0.2, y - 0.01, bz + 0.03, [0.35, 0.26, 0.2], al, 0.14); put(j++, bx - 0.11, y + 0.14, bz - 0.1, ink, al, 0.04); // tail, eye
        if (rp.ph === 1 && rp.k > 0.85 && !st.rpeeped && !still) {
          st.rpeeped = true;
          try { if (audio && typeof audio === 'object' && audio.isMuted?.() === false && voiceFree(audio, 0.6)) audio.peep?.(0.7); } catch { /* sound is optional */ }
        }
      }
    }
    // ---- pass 20: a pinwheel by the kitchen bed: four coloured vanes (two dots each) spin faster in the wind (reduced motion: still, at a fixed angle)
    {
      const W = PINWHEEL, rate = 0.5 + 9 * clamp01(wind);
      if (still) st.spin = 0.4; else st.spin += dt * rate;
      for (let q = 0; q < 3; q++) put(j++, W.x, W.pole * (0.2 + 0.4 * q), W.z, [0.55, 0.38, 0.22], 0.97, 0.15); // the stick
      put(j++, W.x, W.pole + 0.02, W.z + 0.06, [1, 1, 0.95], 0.97, 0.12); // the hub
      const VANE = [[0.92, 0.2, 0.2], [0.98, 0.8, 0.12], [0.2, 0.5, 0.9], [0.3, 0.75, 0.3]];
      for (let q = 0; q < 4; q++) {
        const a = st.spin + q * (TAU / 4), c = Math.cos(a), s2 = Math.sin(a);
        put(j++, W.x + c * W.r * 0.45, W.pole + 0.02 + s2 * W.r * 0.45, W.z + 0.02, VANE[q], 0.97, 0.22); put(j++, W.x + c * W.r * 0.9, W.pole + 0.02 + s2 * W.r * 0.9, W.z + 0.02, VANE[q], 0.97, 0.34);
      }
    }
    // ---- pass 20: a mole hill on the lawn; rare by the walk's hash, a mole pops up now and then while she is a little way off and ducks down if she comes close
    {
      const M = MOLE, d = cat ? Math.hypot(cat.x - M.x, cat.z - M.z) : 1e9, want = moleOn && (still || (d > M.near && d < M.far && clock % M.period < M.show)) ? 1 : 0;
      if (still) st.molePop = 1; else st.molePop += (want - st.molePop) * Math.min(1, dt * (want ? 2.5 : 5));
      const up = st.molePop, DIRT = [0.36, 0.25, 0.15];
      put(j++, M.x, 0.1, M.z, DIRT, 0.97, 0.62); put(j++, M.x - 0.2, 0.08, M.z + 0.1, [0.42, 0.3, 0.18], 0.97, 0.34); put(j++, M.x + 0.22, 0.08, M.z + 0.08, [0.42, 0.3, 0.18], 0.97, 0.3); put(j++, M.x + 0.4, 0.05, M.z + 0.3, DIRT, 0.97, 0.14); // the mound and its crumbs
      if (up < 0.1) { skip(5); }
      else {
        const y = 0.12 + 0.2 * up, a = 0.97 * Math.min(1, up * 1.5), wig = still ? 0 : 0.02 * Math.sin(clock * 9);
        put(j++, M.x, y, M.z + 0.1, [0.3, 0.3, 0.34], a, 0.34); put(j++, M.x + wig, y - 0.02, M.z + 0.3, [1, 0.62, 0.65], a, 0.15); // velvet head, pink nose
        put(j++, M.x - 0.2, 0.17, M.z + 0.26, [1, 0.72, 0.72], a, 0.13); put(j++, M.x + 0.2, 0.17, M.z + 0.26, [1, 0.72, 0.72], a, 0.13); // paws on the mound
        put(j++, M.x + 0.1, y + 0.05, M.z + 0.26, ink, a, 0.05); // an eye
      }
    }
    // ---- pass 20: the rare hedgehog snuffling along the path edge at dusk and night; rolls into a ball if she comes close, and unrolls when she goes
    {
      const H = HEDGEHOG, hx0 = H.x0 + 0.5 * (H.x1 - H.x0), Lh = H.x1 - H.x0, u = st.hwalked % (2 * Lh), dir = still ? 1 : u < Lh ? 1 : -1, x = still ? hx0 : H.x0 + (u < Lh ? u : 2 * Lh - u);
      const dH = cat ? Math.hypot(cat.x - x, cat.z - H.z) : 1e9;
      if (!still) { st.curl += ((dH < H.scare ? 1 : 0) - st.curl) * Math.min(1, dt * 3); if (hedgeOn && night) st.hwalked += dt * H.speed * (1 - st.curl); } else st.curl = 0;
      const c = st.curl, on = hedgeOn && (still || night), snuf = still ? 0 : 0.03 * Math.sin(clock * 6) * (1 - c);
      if (!on) { skip(12); }
      else {
        const SP = [0.33, 0.24, 0.17], TIP = [0.62, 0.5, 0.36], FACE = [0.88, 0.75, 0.6];
        for (let q = 0; q < 6; q++) { // the back of spines: an arch (a ball when curled)
          const f = q / 5, arch = 1 - 0.5 * c;
          put(j++, x - dir * (0.05 - 0.15 * Math.cos(Math.PI * f)) * arch - dir * 0.02, 0.12 + 0.14 * Math.sin(Math.PI * f) + 0.06 * c, H.z, q % 2 ? SP : TIP, 0.97, 0.3 + 0.08 * c);
        }
        put(j++, x, 0.1 + 0.03 * c, H.z + 0.04, [0.45, 0.33, 0.22], 0.97, 0.42 + 0.1 * c); // the body
        const out = 1 - c, a2 = 0.97 * (out > 0.2 ? 1 : 0);
        put(j++, x + dir * (0.27 + 0.03 * out) + snuf * dir, 0.09, H.z + 0.04, FACE, a2, 0.2); put(j++, x + dir * 0.4 + snuf * dir, 0.09, H.z + 0.04, ink, a2, 0.07); // face and nose
        put(j++, x + dir * 0.29, 0.14, H.z - 0.03, ink, a2, 0.05); // an eye
        for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, x + 0.1 * s2 + (still ? 0 : 0.02 * s2 * Math.sin(clock * 6) * out), 0.03, H.z + 0.06, FACE, a2, 0.1); // little feet
      }
    }
    // ---- pass 21: a scarecrow by the kitchen bed: pole, crossbar arms with straw hands and hanging tufts, a patched shirt, a sack face and a hat that tips in the wind
    {
      const C = SCARECROW, h = C.h, a = 0.97, sway = still ? 0 : 0.04 * Math.sin(clock * 1.1) * (0.4 + clamp01(wind)), tip = still ? 0.05 : 0.05 + 0.12 * clamp01(wind) * Math.sin(clock * 2.4);
      const WOOD = [0.45, 0.3, 0.16], STRAW = [0.97, 0.82, 0.3];
      for (let q = 0; q < 3; q++) put(j++, C.x, h * (0.12 + 0.2 * q), C.z, WOOD, a, 0.3); // the pole
      for (let q = -1; q <= 1; q++) put(j++, C.x, h * 0.64, C.z + q * C.arm * 0.7, WOOD, a, 0.3); // the crossbar (runs north to south)
      for (let s2 = -1; s2 <= 1; s2 += 2) { put(j++, C.x, h * 0.64 + 0.02 * s2 * sway * 5, C.z + s2 * (C.arm + 0.3), STRAW, a, 0.34); put(j++, C.x, h * 0.64 - 0.17, C.z + s2 * (C.arm + 0.24), STRAW, a, 0.2); } // straw hands and hanging tufts
      put(j++, C.x, h * 0.5, C.z + 0.02, [0.3, 0.45, 0.78], a, 0.62); put(j++, C.x + 0.14, h * 0.48, C.z + 0.04, [0.88, 0.25, 0.2], a, 0.2); // the shirt and its red patch
      put(j++, C.x + sway, h * 0.78, C.z + 0.02, [0.92, 0.8, 0.58], a, 0.5); put(j++, C.x - 0.08 + sway, h * 0.8, C.z + 0.06, ink, a, 0.08); put(j++, C.x + 0.08 + sway, h * 0.8, C.z + 0.06, ink, a, 0.08); // the sack face and its eyes
      put(j++, C.x + sway + tip * 0.3, h * 0.9, C.z + 0.02, [0.3, 0.22, 0.14], a, 0.66); put(j++, C.x + sway + tip, h * 1.0, C.z, [0.36, 0.26, 0.16], a, 0.38); // the hat: brim, tipped crown
    }
    // ---- pass 21: the rare crow on the scarecrow's arm by day: lands, turns its head, flaps off; leaves early if she comes close
    {
      const S = SCARECROW, rp = crowPhase(clock, still), pz = S.z + S.arm + 0.1, py = S.h * 0.64 + 0.2, catC = cat ? Math.hypot(cat.x - S.x, cat.z - pz) : 1e9;
      if (rp.cycle !== st.ccycle) { st.ccycle = rp.cycle; st.cflee = 0; }
      if (!still && rp.ph === 2) st.cflee += ((catC < CROW.scare ? 1 : 0) - st.cflee) * Math.min(1, dt * 3);
      const ours = Math.max(0, 1 - 1.6 * st.cflee), on = crowOn && (still || day) && rp.ph > 0 && ours > 0.02;
      if (!on) { skip(7); }
      else {
        let lift = 0, out = 0;
        if (rp.ph === 1) { const e = 1 - sst(rp.k); out = 5 * e; lift = 1.8 * e; } else if (rp.ph === 3) { const e = sst(rp.k); out = 5 * e; lift = 2.2 * e; } else lift = 1.5 * st.cflee;
        const bx = S.x + out * 0.8, bz = pz + out * 0.5, y = py + lift, al = 0.97 * ours, flap = (rp.ph !== 2 || st.cflee > 0.1) && !still ? Math.sin(clock * 18) : 0, look = rp.ph === 2 && !still ? 0.04 * Math.sin(rp.t * 1.3) : 0;
        const BLK = [0.1, 0.1, 0.15];
        put(j++, bx, y, bz, BLK, al, 0.58); put(j++, bx, y + 0.17, bz - 0.15, BLK, al, 0.36); // body and head (facing north)
        put(j++, bx, y + 0.16, bz - 0.34 + look, [0.78, 0.74, 0.62], al, 0.16); put(j++, bx + 0.05, y + 0.21, bz - 0.19, [1, 1, 0.95], al, 0.06); // beak and eye
        put(j++, bx, y - 0.07, bz + 0.3, BLK, al, 0.3); // tail
        put(j++, bx + 0.02, y + 0.04 + 0.28 * flap, bz + 0.03, [0.2, 0.22, 0.34], al, 0.4); // wing: folded, or beating
        put(j++, bx - 0.02, y - 0.22, bz, [0.4, 0.3, 0.22], al, 0.08); // a foot on the arm
      }
    }
    // ---- pass 21 (redrawn in pass 22): the rare bat over the lawn at dusk and night: body, head, two ears and two big wings of three dots each (shoulder, a raised elbow, a drooping tip) so the "M" of its outline reads; reduced motion: one still, wings open
    {
      const b = batAt(clock, still), on = batOn && (still || night), BR = [0.3, 0.22, 0.4], WG = [0.62, 0.5, 0.82];
      if (!on) { skip(10); }
      else {
        const f = b.flap;
        put(j++, b.x, b.y, b.z, BR, 0.97, 1.3); put(j++, b.x, b.y + 0.18, b.z, BR, 0.97, 0.85); // body and head
        for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, b.x + s2 * 0.09, b.y + 0.34, b.z, BR, 0.97, 0.45); // two pointed ears
        for (let s2 = -1; s2 <= 1; s2 += 2) {
          put(j++, b.x + s2 * 0.24, b.y + 0.06 + 0.08 * f, b.z, WG, 0.97, 1.1); // the shoulder
          put(j++, b.x + s2 * 0.5, b.y + 0.34 + 0.25 * f, b.z, WG, 0.97, 1.0); // the raised elbow
          put(j++, b.x + s2 * 0.78, b.y - 0.24 + 0.4 * f, b.z, WG, 0.97, 0.8); // the drooping tip
        }
      }
    }
    // ---- pass 22: a birdhouse on a pole east of the shed (always); rare by the walk's hash, a wren sits on its roof by day, bobs, cocks its tail and hops off if she comes close
    {
      const B = BIRDHOUSE, WOOD = [0.45, 0.3, 0.16], ph = still ? 1 : (clock % B.period) < B.show ? 1 : 0, dB = cat ? Math.hypot(cat.x - B.x, cat.z - B.z) : 1e9, top = B.pole + 0.98;
      for (let q = 0; q < 3; q++) put(j++, B.x, 0.3 + 0.65 * q, B.z, WOOD, 0.97, 0.9); // the pole, up into the house
      put(j++, B.x, B.pole + 0.3, B.z, [0.78, 0.28, 0.22], 0.97, 1.8); // the house
      put(j++, B.x - 0.25, B.pole + 0.32, B.z, ink, 0.97, 0.5); // the round doorway, on the west face
      put(j++, B.x, top, B.z, [0.28, 0.2, 0.14], 0.97, 1.0); for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, B.x, top - 0.22, B.z + s2 * 0.26, [0.28, 0.2, 0.14], 0.97, 1.2); // the roof: a ridge and two eaves, a gable seen from the side
      if (!still) st.wflee += ((dB < B.scare ? 1 : 0) - st.wflee) * Math.min(1, dt * 3); else st.wflee = 0;
      const on = wrenOn && (still || day) && ph > 0 && st.wflee < 0.5; st.feedOn = on;
      if (!on) { skip(4); }
      else {
        const bob = still ? 0 : 0.03 * Math.max(0, Math.sin(clock * 3.1)), cock = still ? 0.1 : 0.1 + 0.08 * Math.sin(clock * 1.3), WR = [0.55, 0.38, 0.22];
        const fa = feedAt(clock, still), wx = B.x - 0.55 * fa.fd, wy = top + 0.3 + bob - 0.78 * fa.fd + 0.12 * Math.sin(Math.PI * fa.fd); // pass 36: every ten seconds she hops down to the doorway to feed the chick
        put(j++, wx, wy, B.z, WR, 0.97, 1.0); put(j++, wx - 0.14, wy + 0.14, B.z, WR, 0.97, 0.68); // body and head
        put(j++, wx + 0.18, wy + 0.18 + cock, B.z, [0.46, 0.3, 0.17], 0.97, 0.6); // the tail, cocked up
        put(j++, wx - 0.27, wy + 0.15, B.z, [0.96, 0.82, 0.35], 0.97, 0.26); // beak
        st.feed = fa; st.feedAt = [wx, wy];
      }
    }
    // ---- pass 22: the rare shooting star at night: a bright head and a fading, thinning tail slide down the sky now and then (relative to where she is; reduced motion: one still streak)
    {
      const k = starAt(clock, still), on = starOn && (still || night) && k >= 0, ax = cat && !still ? cat.x - 7 : BAT.x - 7, az = cat && !still ? cat.z - 12 : BAT.z - 12, ay = cat && !still ? 11 : 9;
      const NT = lite ? 3 : 5;
      for (let q = 0; q < 6; q++) {
        if (!on || q > NT) { hide(j++); continue; }
        const kk = Math.max(0, k - q * 0.03), fade = q === 0 ? 1 : 1 - q / 6, e = still ? 1 : Math.sin(Math.PI * k);
        put(j++, ax + STAR.dx * kk, ay + STAR.dy * kk, az + STAR.dz * kk, q === 0 ? [1, 0.97, 0.8] : [0.9, 0.92, 1], 0.97 * fade * (still ? 1 : Math.min(1, e * 2)), q === 0 ? 1.9 : 1.6 - q * 0.2);
      }
    }
    // ---- pass 22: the rare hot-air balloon drifting across the far sky by day: striped envelope, basket and two ropes (reduced motion: hanging still)
    {
      const bl = balloonAt(clock, still), on = balloonOn && (still || day), RED = [0.9, 0.22, 0.2], YEL = [1, 0.8, 0.2];
      if (!on) { skip(8); }
      else {
        put(j++, bl.x, bl.y + 1.0, bl.z, RED, 0.97, 2.6); put(j++, bl.x, bl.y + 0.2, bl.z, YEL, 0.97, 3.4); // the cap and the belly
        put(j++, bl.x - 0.7, bl.y + 0.25, bl.z, RED, 0.97, 2.6); put(j++, bl.x + 0.7, bl.y + 0.25, bl.z, RED, 0.97, 2.6); // the red stripes either side
        put(j++, bl.x, bl.y - 0.7, bl.z, [0.9, 0.5, 0.2], 0.97, 2.2); // the narrowing skirt
        put(j++, bl.x, bl.y - 1.7, bl.z, [0.4, 0.26, 0.14], 0.97, 0.9); // the basket
        put(j++, bl.x - 0.2, bl.y - 1.3, bl.z, ink, lite ? 0 : 0.97, 0.22); put(j++, bl.x + 0.2, bl.y - 1.3, bl.z, ink, lite ? 0 : 0.97, 0.22); // the ropes
      }
    }
    // ---- pass 23: a seed packet on a stick by the kitchen bed's front edge; its top flaps in the wind (reduced motion: still)
    {
      const K = PACKET, fl = still ? 0 : (0.04 + 0.16 * clamp01(wind)) * Math.sin(clock * (2.2 + 4 * clamp01(wind)));
      put(j++, K.x, 0.15, K.z, [0.45, 0.3, 0.16], 0.97, 0.14); put(j++, K.x, 0.36, K.z, [0.45, 0.3, 0.16], 0.97, 0.14); // the stick
      put(j++, K.x, K.stick + 0.1, K.z, [1, 0.84, 0.2], 0.97, 0.46); put(j++, K.x + fl, K.stick + 0.3, K.z, [1, 0.6, 0.15], 0.97, 0.4); // the packet, its top corner flapping
      put(j++, K.x, K.stick + 0.1, K.z + 0.02, [0.9, 0.2, 0.18], 0.97, 0.2); // the picture of a tomato
    }
    // ---- pass 23: the rare snail race on the second cold frame's lid: a red shell and a blue shell creep to a ribbon at the east end; the winner gets a sparkle; starts over each cycle
    {
      const R = RACE, rc = raceAt(clock, still), hx = R.len / 2;
      if (!raceOn) { skip(8); }
      else {
        /** @type {any[][]} */ ([[rc.a, -0.13, [0.85, 0.25, 0.2]], [rc.b, 0.13, [0.3, 0.5, 0.9]]]).forEach(([u, dz, col]) => {
          const x = R.x - hx + 0.1 + (R.len - 0.45) * u;
          put(j++, x, R.y + 0.09, R.z + dz, col, 0.97, 0.55); put(j++, x + 0.17, R.y + 0.03, R.z + dz, [0.88, 0.82, 0.62], 0.97, 0.38);
        });
        for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, R.x + hx - 0.02, R.y + 0.1, R.z + s2 * 0.26, [0.4, 0.26, 0.14], 0.97, 0.13); // the two finish posts
        put(j++, R.x + hx - 0.02, R.y + 0.2, R.z, [1, 0.35, 0.3], 0.97, 0.3); // the ribbon between them
        if (rc.a >= 1 && !still) put(j++, R.x + hx - 0.25, R.y + 0.4 + 0.05 * Math.sin(clock * 4), R.z - 0.13, [1, 0.95, 0.5], 0.97, 0.3); else hide(j++); // the winner's sparkle
      }
    }
    // ---- pass 23: the rare tabby asleep in the potting bench's seed tray: a curled loaf with stripes, white chest, ears, a curled tail, breathing; two z's drift up (reduced motion: no breathing, z's still)
    {
      const T = TABBY, br = still ? 0 : 0.03 * Math.sin(clock * 1.6), FUR = [0.8, 0.5, 0.22], DK = [0.3, 0.2, 0.12];
      if (!tabbyOn) { skip(12); }
      else {
        put(j++, T.x, T.y + 0.12 + br, T.z, FUR, 0.97, 1.4); put(j++, T.x + 0.2, T.y + 0.09 + br * 0.6, T.z, FUR, 0.97, 1.1); // the curled body and hip
        put(j++, T.x - 0.25, T.y + 0.12, T.z - 0.04, FUR, 0.97, 0.85); // the head, resting low
        for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, T.x - 0.25, T.y + 0.27, T.z - 0.04 + s2 * 0.09, DK, 0.97, 0.3); // two ears
        put(j++, T.x + 0.36, T.y + 0.05, T.z + 0.16, FUR, 0.97, 0.5); // the tail, wrapped round
        for (let q = 0; q < 3; q++) put(j++, T.x - 0.04 + q * 0.14, T.y + 0.26 + br, T.z, DK, 0.97, 0.22); // the stripes along the back
        put(j++, T.x - 0.34, T.y + 0.06, T.z + 0.12, [0.97, 0.95, 0.9], 0.97, 0.36); // the white chest and paws
        for (let q = 0; q < 2; q++) { const u = still ? 0.3 + 0.35 * q : ((clock * 0.18 + q * 0.5) % 1); put(j++, T.x - 0.4 - 0.1 * q + 0.1 * u, T.y + 0.5 + 0.5 * u, T.z, [0.6, 0.72, 1], 0.9 * Math.sin(Math.PI * u), 0.22 + 0.1 * q); } // the z's
      }
    }
    // ---- pass 23 (redrawn in pass 24): frost ferns on the Palm House's south glass on a cold winter morning (melt over minutes; lite keeps the stems only; reduced motion: one still frosting).
    // Each fern is a stem of eight small dots with three pairs of fronds, each a short slanting line of dots that shortens toward the tip (24 dots), so it reads as a fern and not a haze.
    {
      const on = frostForce !== null ? frostForce : frostOn(season, hour, dusk, still), a = on ? 0.9 * (still ? 1 : 1 - 0.7 * sst(clock / FROST.melt)) : 0;
      for (let f = 0; f < FROST.n; f++) {
        const cx = GLASS.x0 + (GLASS.x1 - GLASS.x0) * [0.16, 0.28, 0.72][f];
        for (let q = 0; q < FERN.length; q++) {
          if (a <= 0.02 || (lite && q > 7)) { hide(j++); continue; }
          put(j++, cx + FERN[q][0], GLASS.bottom + 0.4 + FERN[q][1], GLASS.z, [0.4, 0.66, 1], a, 0.3);
        }
      }
    }
    // ---- pass 24: moths round the court lamps after dark: two to a lamp, each a pair of pale wing dots that beat (lite: one to a lamp; reduced motion: hovering, wings half open)
    {
      P.COURT_LAMPS.forEach((lp, li) => {
        for (let m = 0; m < 2; m++) {
          if (lite && m) { hide(j++); hide(j++); continue; }
          const on = still || night, th = still ? 1.4 + 2.5 * m + 3 * li : clock * (1.3 + 0.55 * m) + 2.1 * m + 3 * li, r = 0.6 + 0.15 * Math.sin(clock * 0.9 + m * 2 + li) * mv;
          const mx = lp.x + Math.cos(th) * r, mz = lp.z + Math.sin(th) * r, my = 2.62 + 0.22 * Math.sin(clock * 1.7 + 2.6 * m + li) * mv + 0.1 * m, fw = still ? 0.12 : 0.07 + 0.08 * Math.abs(Math.sin(clock * 20 + m * 3 + li));
          for (let s2 = -1; s2 <= 1; s2 += 2) {
            if (!on) { hide(j++); continue; }
            put(j++, mx + Math.cos(th) * fw * s2, my + fw * 0.5, mz + Math.sin(th) * fw * s2, [0.96, 0.92, 0.8], 0.95, 0.22);
          }
        }
      });
    }
    // ---- pass 24: the rare dung beetle by day: a shiny dark beetle shoves a seed bigger than itself west along the path's edge, its hind legs up on the seed (reduced motion: mid-shove, still)
    {
      const x = beetleX(clock, still), z = BEETLE.z, on = beetleOn && (still || !(dusk || hour >= 18.5 || hour < 5.5)), sw = still ? 0 : 0.015 * Math.sin(clock * 7);
      if (!on) { skip(5); }
      else {
        put(j++, x, 0.17, z, [0.5, 0.34, 0.16], 0.97, 0.36); put(j++, x - 0.05, 0.22, z - 0.04, [0.72, 0.55, 0.3], 0.97, 0.13); // the seed and its glint
        put(j++, x + 0.33, 0.09, z, [0.1, 0.3, 0.45], 0.97, 0.32); put(j++, x + 0.47, 0.08, z, ink, 0.97, 0.19); // body (blue-black shell) and head, behind the seed
        put(j++, x + 0.19 + sw, 0.14, z, [0.2, 0.15, 0.1], 0.97, 0.09); // the raised hind legs
      }
    }
    // ---- pass 24: the rare owl pellet on the shed's flat roof: a grey furry oval with a pale bone poking out (always there once rolled; by the walk's hash)
    {
      const R = PELLET;
      if (!pelletOn) { skip(4); }
      else {
        put(j++, R.x, R.y, R.z, [0.66, 0.62, 0.55], 0.97, 0.32); put(j++, R.x + 0.15, R.y - 0.01, R.z + 0.03, [0.54, 0.5, 0.44], 0.97, 0.28);
        put(j++, R.x + 0.27, R.y + 0.03, R.z + 0.08, [0.96, 0.94, 0.86], 0.97, 0.1); put(j++, R.x - 0.12, R.y + 0.05, R.z - 0.03, [0.22, 0.2, 0.18], 0.97, 0.1); // a bone, a dark fleck
      }
    }
    // ---- pass 25: blossoms trailing from each court lamp's hanging basket: two strands of four dots (pink and yellow blooms between green leaves) that swing like pendulums, more in the wind (lite: one strand; reduced motion: hanging still)
    P.COURT_LAMPS.forEach((lp, li) => {
      const A = basketAnchor(li), amp = still ? 0 : 0.03 + 0.1 * clamp01(wind);
      for (let s2 = 0; s2 < 2; s2++) for (let q = 0; q < 4; q++) {
        if (lite && s2) { hide(j++); continue; }
        const sw = amp * (q + 1) * Math.sin(clock * (1.6 + 0.4 * s2) + li * 1.3 + s2 * 2 + q * 0.35), bloom = q % 2 === 1;
        put(j++, A.x + (s2 ? 0.1 : -0.1) + sw, A.y - 0.16 * q, A.z + (s2 ? 0.06 : -0.06), bloom ? (s2 ? [0.98, 0.82, 0.2] : [0.95, 0.4, 0.68]) : [0.28, 0.62, 0.26], 0.95, bloom ? 0.2 : 0.14);
      }
    });
    // ---- pass 25: three jars on the potting bench, each with a firefly that pulses slowly at dusk and night (glass, lid and two glowing dots; reduced motion: lit, steady)
    {
      const dark = dusk || hour >= 17.5 || hour < 6, on = still || dark;
      JARS.forEach((J, q) => {
        if (!on) { for (let k = 0; k < 4; k++) hide(j++); return; }
        const pulse = still ? 0.8 : 0.5 + 0.5 * Math.sin(clock * (1.1 + 0.3 * q) + q * 2.2), fx = still ? 0.03 : 0.04 * Math.sin(clock * 0.9 + q * 1.7);
        put(j++, J.x, J.y + 0.08, J.z, [0.62, 0.8, 0.86], 0.7, 0.4); put(j++, J.x, J.y + 0.21, J.z, [0.62, 0.8, 0.86], 0.7, 0.38); // the glass, two dots tall
        put(j++, J.x, J.y + 0.32, J.z, [0.35, 0.33, 0.36], 0.97, 0.22); // the lid
        put(j++, J.x + fx, J.y + 0.14 + 0.05 * pulse, J.z, [0.78, 1, 0.3], 0.4 + 0.58 * pulse, 0.26); // the firefly's glow
      });
    }
    // ---- pass 25: the rare hoglets: two tiny hedgehogs trailing the hedgehog (a back and a face each, curling when she comes close), only while the hedgehog walks
    {
      const H = HEDGEHOG, Lh = H.x1 - H.x0, u = st.hwalked % (2 * Lh), dir = still ? 1 : u < Lh ? 1 : -1, x = still ? H.x0 + 0.5 * Lh : H.x0 + (u < Lh ? u : 2 * Lh - u);
      const on = hogletsOn && hedgeOn && (still || night), c = still ? 0 : st.curl;
      for (let q = 0; q < 2; q++) {
        if (!on) { for (let k = 0; k < 4; k++) hide(j++); continue; }
        const hx = x - dir * (0.9 + 0.5 * q), hz = H.z + 0.04 * q, bob = still ? 0 : 0.012 * Math.sin(clock * 7 + q * 2), a2 = c > 0.8 ? 0 : 0.97;
        put(j++, hx - dir * 0.07, 0.1 + bob, hz, [0.3, 0.22, 0.14], 0.97, 0.3); put(j++, hx + dir * 0.05, 0.12 + bob, hz, [0.62, 0.5, 0.36], 0.97, 0.26); // the spiny back, two dots
        put(j++, hx + dir * 0.2 * (1 - c), 0.07, hz, [0.92, 0.8, 0.66], a2, 0.16); put(j++, hx + dir * 0.29 * (1 - c), 0.065, hz, ink, a2, 0.07); // face and nose
      }
    }
    // ---- pass 25 (redrawn bigger in pass 26): the rare fledglings: two fluffy chicks on the scarecrow's far arm, facing north, with eyes, a yellow beak and a red open mouth when they cheep (they hide when the crow flees)
    {
      const S = SCARECROW, rp = crowPhase(clock, still), ours = Math.max(0, 1 - 1.6 * st.cflee), on = fledgeOn && crowOn && (still || day) && rp.ph === 2 && ours > 0.02;
      for (let q = 0; q < 2; q++) {
        if (!on) { for (let k = 0; k < 6; k++) hide(j++); continue; }
        const cheep = still ? 0.5 : Math.max(0, Math.sin(clock * 5 + q * 1.9)), z = S.z - S.arm - 0.25 + 0.4 * q, y = S.h * 0.64 + 0.22 + 0.05 * cheep * mv, al = 0.97 * ours;
        put(j++, S.x, y, z, [0.8, 0.68, 0.42], al, 0.9); put(j++, S.x, y + 0.17, z - 0.03, [0.9, 0.8, 0.52], al, 0.66); // fluffy body and head
        for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, S.x + 0.08 * s2, y + 0.21, z - 0.13, ink, al, 0.14); // two eyes
        put(j++, S.x, y + 0.15, z - 0.2, [1, 0.7, 0.1], al, 0.3 + 0.04 * cheep); // the beak
        put(j++, S.x, y + 0.1 - 0.03 * cheep, z - 0.23, [0.9, 0.12, 0.18], cheep > 0.3 ? al : 0, 0.14 + 0.1 * cheep); // the open mouth
      }
    }
    // ---- pass 26: a bamboo cane beside the middle seedling (five dots up its length) with a twine bow that rides up as the plant grows
    {
      const C = CANE, gi = st.grow, sw = still ? 0 : 0.02 * clamp01(wind) * Math.sin(clock * 2.1);
      for (let q = 0; q < 5; q++) put(j++, C.x + sw * q * 0.25, SOIL + 0.1 + C.h * (0.1 + 0.22 * q), C.z, [0.7, 0.48, 0.18], 0.97, 0.55);
      put(j++, C.x + 0.1 + sw * 0.4, SOIL + 0.12 + 0.1 + 0.25 * gi, C.z + 0.04, [0.97, 0.9, 0.62], 0.97, 0.45); // the twine bow
    }
    // ---- pass 26: the rare wind-up duck on the fountain court's south edge by day: it waddles east with its key turning, slows, stops, and is wound again (reduced motion: standing, key still)
    {
      const D = DUCK, dk = duckAt(clock, still), on = duckOn && (still || day) && dk.a > 0.02, x = D.x0 + (D.x1 - D.x0) * dk.u, wad = still ? 0 : Math.sin(clock * 9) * dk.v, YEL = [1, 0.85, 0.1], OR = [1, 0.5, 0.1];
      if (!on) { skip(9); }
      else {
        const al = 0.97 * dk.a, by = 0.26 + 0.015 * Math.abs(wad);
        put(j++, x, by, D.z, YEL, al, 1.7); put(j++, x + 0.2, by + 0.3, D.z, YEL, al, 1.2); put(j++, x + 0.39, by + 0.26, D.z, OR, al, 0.62); // body, head and orange bill
        put(j++, x + 0.26, by + 0.36, D.z + 0.12, ink, al, 0.22); put(j++, x - 0.26, by + 0.12, D.z, YEL, al, 0.95); // an eye and the tail
        const kc = Math.cos(dk.key) * 0.1, ks = Math.sin(dk.key) * 0.1; // the key's two wings, turning on the back
        put(j++, x - 0.04 + kc, by + 0.34 + ks, D.z, [0.62, 0.64, 0.72], al, 0.5); put(j++, x - 0.04 - kc, by + 0.34 - ks, D.z, [0.62, 0.64, 0.72], al, 0.5);
        for (let s2 = -1; s2 <= 1; s2 += 2) { if (lite) hide(j++); else put(j++, x + 0.05 * s2 + 0.05 * wad * s2, 0.06, D.z, OR, al, 0.5); } // the feet
      }
    }
    // ---- pass 26: the rare robin pulling a worm on the lawn: it hops in, cocks its head, tugs a worm out of its hole, leans back, and gulps it (reduced motion: mid-tug)
    {
      const W = WORMER, wr = wormerAt(clock, still), on = wormOn && (still || day) && wr.on, lean = 0.2 * wr.pull, hx = W.x + 0.75, ht = 0.04;
      if (!on) { skip(11); }
      else {
        const by = 0.3 + 0.07 * wr.hop - 0.03 * wr.pull, al = 0.97, bx = W.x - lean, BR = [0.45, 0.32, 0.2], hd = lean * 0.3, dy = 0.1 * wr.pull;
        put(j++, bx, by, W.z, BR, al, 1.9); put(j++, bx + 0.3 + hd, by + 0.24 - dy, W.z, BR, al, 1.3); // body and head (facing east)
        put(j++, bx + 0.52 + hd, by + 0.16 - dy, W.z, [1, 0.8, 0.2], al, 0.6); put(j++, bx + 0.35 + hd, by + 0.31 - dy, W.z + 0.12, ink, al, 0.22); // beak and eye
        put(j++, bx + 0.2, by + 0.0, W.z + 0.12, [0.92, 0.38, 0.12], al, 1.2); put(j++, bx - 0.36, by + 0.08, W.z, [0.32, 0.22, 0.14], al, 1.1); // the orange breast, the tail
        if (lite) hide(j++); else put(j++, bx + 0.05, 0.05, W.z, ink, al, 0.3); // a leg
        put(j++, hx, ht, W.z, [0.22, 0.14, 0.08], al, 1.0); // the worm's hole
        const bkx = bx + 0.52 + hd, bky = by + 0.16 - dy, ext = 0.35 + 0.65 * wr.pull, sz = 0.9 * (1 - wr.gulp);
        for (let q = 0; q < 3; q++) {
          const f = ext * (q + 1) / 3, wig = still ? 0 : 0.02 * Math.sin(clock * 6 + q * 1.4) * (1 - wr.pull);
          put(j++, hx + (bkx - hx) * f, ht + (bky - ht) * f * f + 0.03 + wig, W.z + 0.03, [0.92, 0.55, 0.55], sz > 0.05 ? al : 0, Math.max(0.05, sz));
        }
      }
    }
    // ---- pass 28: the rare frog on a lily pad in the fountain's basin: its throat swells in a burst of croaks (reduced motion: mid-croak). Reuses the six slots of pass 27's cane ladybirds (they repeated the hibiscus parade)
    {
      const FR = PAD, on = padOn;
      if (!on) { skip(6); }
      else {
        const k = still ? 0.8 : clock % 6, swell = still ? 0.8 : k < 1.8 ? 0.5 - 0.5 * Math.cos(k * 7) : 0, bob = still ? 0 : 0.008 * Math.sin(clock * 1.1), GREEN = [0.42, 0.82, 0.25];
        put(j++, FR.x, FR.y + 0.1 + bob, FR.z, [0.08, 0.36, 0.2], 0.97, 1.3); // the pad, lifted clear of the water
        put(j++, FR.x, FR.y + 0.33 + bob, FR.z, GREEN, 0.97, 0.85); // the frog's body
        put(j++, FR.x, FR.y + 0.45 + bob, FR.z + 0.14, [0.34, 0.74, 0.22], 0.97, 0.6); // its head, toward her
        put(j++, FR.x - 0.08, FR.y + 0.58 + bob, FR.z + 0.2, [1, 0.88, 0.2], 0.97, 0.2); put(j++, FR.x + 0.08, FR.y + 0.58 + bob, FR.z + 0.2, [1, 0.88, 0.2], 0.97, 0.2); // the eyes on top
        put(j++, FR.x, FR.y + 0.37 + bob - 0.02 * swell, FR.z + 0.27, [0.96, 0.92, 0.7], 0.97, 0.18 + 0.32 * swell); // its throat
      }
    }
    // ---- pass 27: the pumpkin vine west of the kitchen bed, grown to the season: a sprout in spring, vine and a green pumpkin in summer, an orange one in autumn, a dry stub in winter (reduced motion: autumn, at every date)
    {
      const V = vineAt(season, still), pump = V.ripe > 0, WIN = !still && V.len < 0.2, VINEC = WIN ? [0.5, 0.4, 0.2] : [0.25, 0.55, 0.2];
      for (let q = 0; q < 4; q++) {
        const f = (q + 1) / 4, on = f <= V.len + 0.1 || q === 0;
        if (on) put(j++, VINE.x - VINE.len * f * V.len, 0.1 + 0.02 * q, VINE.z + 0.3 * Math.sin(f * 3.2), VINEC, 0.97, 0.4); else hide(j++);
      }
      for (let q = 0; q < 2; q++) {
        const f = 0.3 + 0.35 * q, on = !WIN && f <= V.len, sway = still ? 0 : 0.03 * Math.sin(clock * 1.3 + q * 2) * clamp01(0.4 + wind);
        if (on) put(j++, VINE.x - VINE.len * f * V.len + sway, 0.22, VINE.z + 0.3 * Math.sin(f * 3.2) + (q ? -0.15 : 0.15), LEAF, 0.97, 0.5); else hide(j++);
      }
      if (!pump) { hide(j++); hide(j++); hide(j++); }
      else {
        const px = VINE.x - VINE.len * V.len * 0.9, pz = VINE.z + 0.3 * Math.sin(2.9) + 0.25, big = 0.5 + 0.5 * V.ripe, PC = V.ripe > 0.7 ? [0.95, 0.5, 0.1] : [0.4, 0.62, 0.2];
        put(j++, px, 0.12 + 0.12 * big, pz, PC, 0.97, 0.7 + 0.7 * big); put(j++, px - 0.05, 0.14 + 0.1 * big, pz + 0.06, [PC[0] * 0.8, PC[1] * 0.75, PC[2] * 0.8], 0.97, 0.28 + 0.2 * big); // the pumpkin and its ribs
        put(j++, px, 0.2 + 0.26 * big, pz, [0.3, 0.45, 0.15], 0.97, 0.16); // its stalk
      }
    }
    // ---- pass 27 (redrawn in pass 28, bigger, with ears, a tail and a pale belly): the rare mouse nibbling the seed packet's corner after dark: it stands up by the stick, its head bobbing in bursts, and a seed drops (reduced motion: nibbling, mid-bob)
    {
      const K = PACKET, MOUSED = [0.5, 0.43, 0.4], on = nibbleOn && (still || !day);
      if (!on) { skip(10); }
      else {
        const burst = still ? 0.5 : Math.max(0, Math.sin(clock * 1.7)) * Math.sin(clock * 11) * 0.5 + 0.5 * Math.max(0, Math.sin(clock * 1.7)), x = K.x + 0.14, y = 0.3, sd = still ? 0.5 : (clock * 0.5) % 1, hy = y + 0.26 - 0.03 * burst, wag = still ? 0 : 0.05 * Math.sin(clock * 1.2);
        put(j++, x, y, K.z, MOUSED, 0.97, 0.95); put(j++, x - 0.07, y - 0.02, K.z - 0.03, [0.93, 0.88, 0.8], 0.97, 0.52); // body, standing; its pale belly
        put(j++, x - 0.1, hy, K.z - 0.01, MOUSED, 0.97, 0.6); put(j++, x - 0.27, hy - 0.04, K.z - 0.03, [0.9, 0.5, 0.55], 0.97, 0.11); // head against the packet, the nose
        put(j++, x - 0.17, hy + 0.07, K.z - 0.04, ink, 0.97, 0.07); // an eye
        put(j++, x - 0.03, hy + 0.2, K.z - 0.03, [0.85, 0.6, 0.62], 0.97, 0.28); put(j++, x - 0.17, hy + 0.2, K.z + 0.02, [0.55, 0.45, 0.43], 0.97, 0.24); // the ears, near and far
        put(j++, x + 0.3, y - 0.2, K.z, [0.85, 0.65, 0.65], 0.97, 0.2); put(j++, x + 0.44, y - 0.22 + wag, K.z, [0.85, 0.65, 0.65], 0.97, 0.15); // the tail, curling out
        put(j++, K.x - 0.05 + 0.1 * sd, K.stick + 0.05 - (K.stick + 0.0) * sd * sd, K.z + 0.05, [0.95, 0.8, 0.3], 0.97 * (1 - sd * sd * 0.6), 0.1); // a seed falls
      }
    }
    // ---- pass 27: the rare swallowtail resting on a marigold (by day): pale yellow wings that slowly open and fold, two blue spots on the hind wings (reduced motion: half open)
    {
      const on = swallowOn && day;
      if (!on) { skip(7); }
      else {
        const F = flowerAt(SWALLOW_FLOWER), o = wingsAt(clock, still), w = 0.05 + 0.13 * o, y = F.y + 0.16, z = F.z - 0.05;
        for (let s2 = -1; s2 <= 1; s2 += 2) {
          put(j++, F.x + s2 * w, y + 0.1, z, [1, 0.88, 0.25], 0.97, 0.62); // upper wing
          put(j++, F.x + s2 * w * 0.8, y - 0.02, z + 0.01, [0.98, 0.8, 0.2], 0.97, 0.42); put(j++, F.x + s2 * w * 0.8, y - 0.06, z + 0.02, [0.3, 0.45, 0.95], 0.97, 0.15); // lower wing and its blue spot
        }
        put(j++, F.x, y + 0.04, z + 0.03, ink, 0.97, 0.22); // the body
      }
    }
    // ---- pass 27: when the sunflower is open, a bee waggle-dances a figure of eight on its face and two bees watch (reduced motion: dancing, mid-loop)
    {
      const open = sunOn && day && bloom > 0.6;
      if (!open) { skip(5); }
      else {
        const hy = SOIL + 0.1 + sh, a = still ? 1.1 : clock * 2.6, dx = 0.22 * Math.sin(a) * bloom, dy = 0.11 * Math.sin(2 * a) * bloom, BEE = [0.98, 0.78, 0.1];
        put(j++, sx + dx, hy + dy, sz - 0.17, BEE, 0.97, 0.42); put(j++, sx + dx + 0.04, hy + dy, sz - 0.18, ink, 0.97, 0.28); // the dancer, with its dark stripe
        for (let s2 = -1; s2 <= 1; s2 += 2) {
          const wob = still ? 0 : 0.02 * Math.sin(clock * 9 + s2); put(j++, sx + s2 * 0.4 * bloom, hy + wob - 0.04, sz - 0.17, BEE, 0.97, 0.38); // the two watchers
        }
        put(j++, sx + dx - 0.03, hy + dy + 0.07, sz - 0.19, WING, lite ? 0 : still ? 0.45 : 0.6 * (0.5 + 0.5 * Math.sin(clock * 40)), 0.34); // the dancer's blurred wing
      }
    }
    // ---- pass 27: the rare rainbow in the watering can's mist, an arch of nine colours that fades in, holds and fades out (by day, while the can hangs at its hook and it is not raining)
    {
      const C = CAN_DRIP, ra = rainbowAt(clock, still) * (still ? 1 : 1 - clamp01(rain * 2)), on = rainbowOn && day && canHome && ra > 0.02;
      const RB = [[0.9, 0.2, 0.2], [0.95, 0.5, 0.15], [0.97, 0.85, 0.2], [0.55, 0.8, 0.25], [0.25, 0.7, 0.4], [0.2, 0.65, 0.85], [0.3, 0.4, 0.9], [0.5, 0.35, 0.85], [0.7, 0.35, 0.75]];
      for (let q = 0; q < 9; q++) {
        if (!on) { hide(j++); continue; }
        const th = Math.PI * (q / 8); put(j++, C.x - 0.45 + 0.9 * (q / 8), C.y0 + 0.05 + RAINBOW.r * Math.sin(th) * 0.8, C.z - 0.1, RB[q], 0.8 * ra, 0.34);
      }
    }
    // ---- pass 28: the rare squirrel burying an acorn on the lawn by day: it bounds in, digs (head bobbing, a mound of earth growing), pats the acorn under, sits up with its tail curled, and bounds off; it goes if she comes close (reduced motion: digging)
    {
      const Q = SQUIRREL, sq = squirrelAt(clock, still), cat3 = cat ? Math.hypot(cat.x - Q.x, cat.z - Q.z) : 1e9;
      if (sq.cycle !== st.sqCycle) { st.sqCycle = sq.cycle; st.sqFlee = 0; }
      if (!still && sq.ph > 1) st.sqFlee += ((cat3 < Q.scare ? 1 : 0) - st.sqFlee) * Math.min(1, dt * 3);
      const ours = Math.max(0, 1 - 1.6 * st.sqFlee), on = squirrelOn && day && sq.ph > 0 && ours > 0.02;
      if (!on) { skip(10); }
      else {
        const f = sq.ph === 4 ? 1 : -1, run = sq.ph === 1 || sq.ph === 4, bx = Q.x + (sq.ph === 1 ? 5 * (1 - sst(sq.k)) : sq.ph === 4 ? 5 * sst(sq.k) : 0), by = 0.02 + (run && !still ? 0.18 * Math.abs(Math.sin(clock * 9)) : 0), z = Q.z, al = 0.97 * ours;
        const sit = sq.ph === 3 ? 1 : 0, dig = sq.ph === 2 && !still ? Math.max(0, Math.sin(clock * 6)) : sq.ph === 2 ? 0.5 : 0, hy = by + 0.24 + 0.12 * sit - 0.1 * dig, flick = still ? 0 : 0.05 * Math.sin(clock * 3.1);
        const FUR = [0.58, 0.36, 0.2], TAILC = [0.72, 0.5, 0.3];
        put(j++, bx, by + 0.14 + 0.05 * sit, z, FUR, al, 0.78); put(j++, bx + f * 0.09, by + 0.12 + 0.06 * sit, z - 0.03, [0.96, 0.88, 0.74], al, 0.4); // body, pale chest
        put(j++, bx + f * 0.19, hy, z - 0.01, [0.64, 0.42, 0.25], al, 0.52); put(j++, bx + f * 0.15, hy + 0.13, z - 0.02, FUR, al, 0.22); put(j++, bx + f * 0.27, hy + 0.03, z - 0.05, ink, al, 0.1); // head, ear, eye
        put(j++, bx - f * 0.14, by + 0.22 + 0.05 * sit, z + 0.02, TAILC, al, 0.62); put(j++, bx - f * (0.21 - 0.05 * sit) + flick, by + 0.38 + 0.08 * sit, z + 0.03, TAILC, al, 0.64); put(j++, bx - f * (0.12 - 0.1 * sit) + flick * 2, by + 0.54 + 0.08 * sit, z + 0.04, [0.8, 0.6, 0.4], al, 0.52); // the tail's curve
        if (sq.ph === 2 && sq.t < Q.bury) put(j++, bx + f * 0.34, by + 0.05, z - 0.05, [0.7, 0.5, 0.25], al, 0.2); else hide(j++); // the acorn, until it is buried
        const mound = sq.ph === 2 ? sst((sq.t - 2) / 5) : sq.ph > 2 ? 1 : 0;
        if (mound > 0.05) put(j++, bx + f * 0.37, by + 0.03, z - 0.03, [0.4, 0.27, 0.15], al, 0.15 + 0.5 * mound); else hide(j++); // the earth she leaves
      }
    }
    // ---- pass 28: a lavender clump by the potting bench with a bumblebee that hops between its spikes and feeds (dry and grey in winter; the bee by day, not in rain; reduced motion: summer, the bee on the first spike)
    {
      const dry = !still && season === 'winter', PUR = dry ? [0.58, 0.53, 0.5] : [0.62, 0.42, 0.9], STALK = dry ? [0.5, 0.45, 0.3] : [0.3, 0.55, 0.28];
      for (let q = 0; q < 4; q++) {
        const sp = lavenderSprig(q), sw = still ? 0 : 0.025 * Math.sin(clock * 1.3 + q * 1.9) * clamp01(0.3 + wind);
        put(j++, sp.x + sw * 0.4, sp.h * 0.4, sp.z, STALK, 0.97, 0.22); put(j++, sp.x + sw * 0.8, sp.h * 0.76, sp.z, PUR, 0.97, 0.36); put(j++, sp.x + sw, sp.h, sp.z, PUR, 0.97, 0.44);
      }
      const on = day && !dry && (still || rain < 0.4);
      if (!on) { skip(4); }
      else {
        const bz = lavenderBee(clock, still), hov = still ? 0 : 0.012 * Math.sin(clock * 17);
        put(j++, bz.x, bz.y + hov, bz.z - 0.02, [0.98, 0.78, 0.12], 0.97, 0.4); put(j++, bz.x + 0.1, bz.y + hov - 0.01, bz.z - 0.02, ink, 0.97, 0.27); put(j++, bz.x + 0.18, bz.y + hov - 0.02, bz.z - 0.02, [1, 0.98, 0.9], 0.97, 0.14); // fuzzy thorax, dark band, white tail
        put(j++, bz.x - 0.02, bz.y + hov + 0.1, bz.z + 0.03, WING, lite ? 0 : still ? 0.45 : 0.6 * (0.5 + 0.5 * Math.sin(clock * 40)), 0.3); // a blurred wing
      }
    }
    // ---- pass 29: a spider spinning an orb web on the north hedge by day: six spokes laid one by one (six fine dots along each), then a spiral of twenty-four dots winding in, a rest with dew, the web fading and the spider off to start again (reduced motion: the finished web, the spider at its hub)
    {
      const W = SPIN, sp = spinAt(clock, still), SILK = [0.96, 0.97, 1], on = day, ph = sp.p, nS = W.spokes, nR = W.rings;
      let ex = W.x, ey = W.y; // where the spider is: it follows the leading edge of its work
      for (let q = 0; q < nS; q++) {
        const a = Math.PI * 0.5 + q * (Math.PI * 2 / nS), k = clamp01(sp.spokes * nS - q);
        for (let m = 1; m <= W.beads; m++) {
          const f = m / W.beads, kk = clamp01(k * W.beads - (m - 1)), al = on ? 0.9 * kk * sp.fade : 0;
          if (al > 0.03) put(j++, W.x + Math.cos(a) * W.r * f, W.y + Math.sin(a) * W.r * f, W.z, SILK, al, 0.055); else hide(j++);
        }
        if (k > 0 && k < 1) { ex = W.x + Math.cos(a) * W.r * k; ey = W.y + Math.sin(a) * W.r * k; }
      }
      for (let q = 0; q < nR; q++) {
        const k = clamp01(sp.rings * nR - q), w = webSpiral(q, nR), al = on ? 0.85 * k * sp.fade : 0;
        if (al > 0.03) put(j++, W.x + w.dx, W.y + w.dy, W.z, SILK, al * (0.8 + 0.2 * (still ? 1 : Math.sin(clock * 2 + q))), 0.06); else hide(j++);
        if (k > 0 && k < 1) { ex = W.x + w.dx; ey = W.y + w.dy; }
      }
      if (sp.spokes >= 1 && sp.rings >= 1) { ex = W.x; ey = W.y - 0.03; } // finished: the spider waits at the hub
      if (!still && ph >= 0.88) { const g2 = (ph - 0.88) / 0.12; ex = W.x + g2 * 0.5; ey = W.y - 0.03 - g2 * 0.5; } // and leaves
      if (on && sp.fade > 0.05) { put(j++, ex, ey, W.z + 0.02, [0.22, 0.14, 0.1], 0.97, 0.22); put(j++, ex + 0.04, ey + 0.05, W.z + 0.02, [0.3, 0.2, 0.14], 0.97, 0.12); } else { hide(j++); hide(j++); }
      for (let q = 0; q < 2; q++) { // dew on the finished web, twinkling
        const k = sst((sp.rings - 0.9) * 10), w = webSpiral(2 + 3 * q, nR);
        if (on && k > 0.05) put(j++, W.x + w.dx, W.y + w.dy + 0.02, W.z + 0.01, [1, 1, 1], 0.9 * k * sp.fade * (still ? 0.8 : 0.5 + 0.5 * Math.sin(clock * 2.7 + q * 2)), 0.1); else hide(j++);
      }
    }
    // ---- pass 29: the rare stream of five bats from the shed's roof at dusk: one after another they drop off the ridge and flap away into the sky (a body and two wing dots each); it comes round every half minute (reduced motion: five bats spread along the way)
    {
      const B = BATS, on = batsOn && (still || (dusk || (hour >= 17.5 && hour < 20.5))), c0 = still ? 0 : clock % B.cycle, WG2 = [0.62, 0.5, 0.82], BR2 = [0.22, 0.16, 0.3];
      for (let i = 0; i < B.n; i++) {
        const t = c0 - i * B.gap, fl = batStream(i, t, still), vis = on && (still || (t > 0 && t < B.fly + 0.5));
        if (!vis) { for (let q = 0; q < 5; q++) hide(j++); continue; }
        const al = 0.97 * (still ? 1 : Math.min(1, t * 2, (B.fly + 0.5 - t) * 1.5)), f = fl.flap, sz = 0.8 + 0.2 * Math.min(1, fl.u * 2);
        put(j++, fl.x, fl.y, fl.z, [0.3, 0.22, 0.4], al, 1.0 * sz); // body
        for (let s2 = -1; s2 <= 1; s2 += 2) { put(j++, fl.x + s2 * 0.3 * sz, fl.y + (0.05 + 0.12 * f) * sz, fl.z, WG2, al, 0.7 * sz); put(j++, fl.x + s2 * 0.66 * sz, fl.y + (-0.1 + 0.3 * f) * sz, fl.z, WG2, al, 0.55 * sz); } // each wing: the shoulder and a drooping, flapping tip
      }
    }
    // ---- pass 29: the rare rabbit on the south lawn nibbling clover by day: its head dips in bursts, every nine seconds it sits up with its ears high, and it hops away at the end of its stay or if she comes close (reduced motion: nibbling)
    {
      const R = RABBIT, rb = rabbitAt(clock, still), dc = cat ? Math.hypot(cat.x - R.x, cat.z - R.z) : 1e9;
      if (rb.cycle !== st.rbCycle) { st.rbCycle = rb.cycle; st.rbFlee = 0; }
      if (!still && rb.ph > 0 && (dc < R.scare || st.rbFlee > 0)) st.rbFlee = Math.min(1, st.rbFlee + dt * 1.2); // once she has startled it, it keeps hopping off till the next visit
      const away = st.rbFlee > 0 ? sst(st.rbFlee) : rb.ph === 3 ? sst(rb.k) : 0, on = rabbitOn && day && rb.ph > 0 && st.rbFlee < 0.99;
      if (!on) { skip(8); }
      else {
        const x = R.x - 4.5 * away, arc = away > 0 ? 0.3 * Math.abs(Math.sin(away * 9)) : 0, y0 = 0.05 + arc, z = R.z, up = rb.ph === 2 && away === 0 ? 1 : 0;
        const nib = rb.ph === 1 && !still ? Math.max(0, Math.sin(clock * 5)) : 0, hy = y0 + 0.3 + 0.2 * up - 0.12 * nib, al = 0.97;
        const FURR = [0.62, 0.52, 0.4];
        put(j++, x, y0 + 0.2, z, FURR, al, 0.8); put(j++, x + 0.22, y0 + 0.13, z - 0.02, [0.55, 0.45, 0.34], al, 0.5); // body, haunch
        put(j++, x - 0.26, hy, z - 0.02, FURR, al, 0.46); put(j++, x - 0.38, hy - 0.04, z - 0.04, [0.9, 0.55, 0.58], al, 0.09); put(j++, x - 0.33, hy + 0.05, z - 0.07, ink, al, 0.07); // head, nose, eye
        put(j++, x - 0.2, hy + 0.26 + 0.1 * up, z - 0.02, FURR, al, 0.2); put(j++, x - 0.27, hy + 0.3 + 0.1 * up - 0.05 * (1 - up), z + 0.03, [0.9, 0.7, 0.68], al, 0.16); // two long ears
        put(j++, x + 0.4, y0 + 0.2, z, [1, 0.97, 0.92], al, 0.22); // the white scut
      }
    }
    // ---- pass 30: the bee skep at the kitchen garden's east edge: a coiled straw dome on a board with a dark door; by day five bees stream out, loop over the garden and drop back in, two fan at the landing board (in winter or rain only one dozes there; reduced motion: the bees at their own places on their loops)
    {
      const H = HIVE, STRAW = [0.82, 0.58, 0.2], rainy = !still && rain >= 0.1, cold = !still && season === 'winter', fly = day && !rainy && !cold, bz = H.z + H.door + 0.12;
      put(j++, H.x, 0.05, H.z, [0.5, 0.34, 0.18], 0.97, 1.95); // the board it stands on
      [[0.2, 1.62], [0.44, 1.46], [0.65, 1.2], [0.82, 0.86], [0.95, 0.47]].forEach(([y, sz], q) => put(j++, H.x, y, H.z, q % 2 ? [STRAW[0] * 0.62, STRAW[1] * 0.56, STRAW[2] * 0.6] : STRAW, 0.97, sz)); // five coils, each narrower, every other one darker
      put(j++, H.x, 0.22, H.z + H.door, [0.12, 0.08, 0.05], 0.97, 0.4); // the door
      put(j++, H.x, 0.12, bz, [0.6, 0.45, 0.25], 0.97, 0.55); // the landing board
      for (let i = 0; i < H.bees; i++) {
        const b = hiveBee(i, clock, still);
        if (fly && !(lite && i > 2) && b.al > 0.05) put(j++, b.x, b.y, b.z, i % 2 ? [0.98, 0.78, 0.1] : [0.9, 0.62, 0.08], 0.97 * b.al, 0.2 + 0.03 * (i % 2)); else hide(j++);
      }
      for (let q = 0; q < 2; q++) { // two fanning at the landing board, or the one asleep
        if (!day || ((cold || rainy) && q)) { hide(j++); continue; }
        put(j++, H.x - 0.1 + 0.2 * q + (still || cold || rainy ? 0 : 0.015 * Math.sin(clock * 50 + q * 2)), 0.18, bz, [0.98, 0.78, 0.1], 0.97, 0.26);
      }
      put(j++, H.x, 0.4, H.z + H.door - 0.02, [0.12, 0.08, 0.05], 0.97, 0.26); // the door's arched top
      put(j++, H.x, 1.2, H.z, [0.95, 0.78, 0.4], 0.97, 0.26); // the crown knob
      [[0.32, 0.3, 0.2], [0.55, 0.22, 0.17], [0.74, 0.14, 0.14]].forEach(([y, dx, sz]) => put(j++, H.x + dx, y, H.z + 0.5 - 0.5 * y * 0.3, [0.36, 0.23, 0.09], 0.9, sz)); // the dark seams between the coils, on the sunward face
    }
    // ---- pass 30: the rare toad by the watering can's hook, at dusk and in the morning (and any rainy hour): it sits breathing, a gnat comes to hover, its tongue flicks out and back, it gulps and blinks (reduced motion: sitting, throat half full)
    {
      const T = TOAD, ta = toadAt(clock, still), on = toadOn && canHome && (still || dusk || hour >= 16 || hour < 9 || rain > 0.15), BR = [0.5, 0.4, 0.22], DK = [0.24, 0.17, 0.1];
      if (!on) { skip(15); }
      else {
        const br = still ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 3), e = 0.97, k = 1.3, tx = (/** @type {number} */ d) => T.x + d * k, tz = (/** @type {number} */ d) => T.z + d * k, mx = tx(-0.38), my = 0.17, fx = tx(-0.82), fy = 0.44 + (still ? 0 : 0.06 * Math.sin(clock * 9));
        put(j++, T.x, 0.17 + 0.02 * br, T.z, BR, e, 1.56); // the body
        put(j++, tx(0.05), 0.31, tz(-0.06), DK, e, 0.26); put(j++, tx(0.14), 0.26, tz(0.07), DK, e, 0.2); // warts on its back
        put(j++, tx(-0.3), 0.17, tz(0.01), [0.56, 0.44, 0.25], e, 0.98); // the head
        for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, tx(-0.3), 0.37 - 0.09 * ta.blink, tz(0.12 * s2), ta.blink ? BR : [0.98, 0.85, 0.2], e, 0.27); // the gold eyes bulging on top
        put(j++, tx(-0.34), 0.08, tz(0.2), [0.95, 0.92, 0.72], e, 0.26 + 0.2 * br + 0.4 * ta.gulp); // the pale throat pulses, swells at the gulp
        put(j++, tx(-0.42), 0.04, tz(-0.13), BR, e, 0.2); put(j++, tx(-0.42), 0.04, tz(0.2), BR, e, 0.2); // front feet
        if (ta.tongue > 0.02) { put(j++, mx + (fx - mx) * ta.tongue * 0.5, my + (fy - my) * ta.tongue * 0.5, T.z, [0.85, 0.42, 0.45], e, 0.09); put(j++, mx + (fx - mx) * ta.tongue, my + (fy - my) * ta.tongue, T.z, [0.95, 0.62, 0.66], e, 0.11); } else { hide(j++); hide(j++); }
        if (ta.fly > 0.02) put(j++, fx + (still ? 0 : 0.08 * Math.sin(clock * 11)), fy + (still ? 0 : 0.04 * Math.sin(clock * 7)), T.z + 0.02, [0.18, 0.18, 0.25], 0.97 * ta.fly, 0.12); else hide(j++); // the gnat
        put(j++, tx(-0.08), 0.33, tz(0.12), DK, e, 0.17); // a third wart
        for (let s2 = -1; s2 <= 1; s2 += 2) put(j++, tx(-0.34), 0.42 - 0.09 * ta.blink, tz(0.12 * s2), ink, ta.blink ? 0 : e, 0.1); // dark pupils
      }
    }
    // ---- pass 30: the rare robin's nest in the south hedge (by day): two blue eggs, a shell and a hatched chick that gapes for food, the mother lands with a worm, feeds it and flies off, an egg rocks now and then (reduced motion: she is feeding)
    {
      const N = NEST, na = nestAt(clock, still), on = nestOn && day, TW = [0.5, 0.38, 0.2];
      if (!on) { skip(19); }
      else {
        const e = 0.97, x = N.x, y = N.y, z = N.z;
        put(j++, x - 0.26, y + 0.1, z, TW, e, 0.4); put(j++, x + 0.26, y + 0.1, z, TW, e, 0.4); put(j++, x - 0.12, y + 0.02, z - 0.1, [0.42, 0.3, 0.16], e, 0.45); put(j++, x + 0.12, y + 0.02, z - 0.1, [0.42, 0.3, 0.16], e, 0.45); put(j++, x, y + 0.01, z - 0.14, TW, e, 0.4); // the cup
        put(j++, x - 0.1 + 0.04 * na.wob, y + 0.1, z - 0.13, [0.48, 0.8, 0.84], e, 0.3); put(j++, x + 0.12, y + 0.1, z - 0.13, [0.55, 0.84, 0.86], e, 0.3); // two eggs
        put(j++, x + 0.2, y + 0.13, z - 0.12, [0.97, 0.96, 0.9], e, 0.14); // an empty shell
        put(j++, x - 0.02, y + 0.17, z - 0.06, [0.72, 0.58, 0.46], e, 0.34); // the chick's body
        const hd = 0.1 * na.beg; put(j++, x - 0.02, y + 0.3 + hd, z - 0.1, [0.78, 0.65, 0.52], e, 0.28); // its head
        put(j++, x - 0.1, y + 0.31 + hd, z - 0.17, [1, 0.8, 0.2], e, 0.1); // its beak
        put(j++, x - 0.1, y + 0.34 + hd, z - 0.18, [0.95, 0.2, 0.2], na.beg > 0.2 ? e : 0, 0.13 * na.beg + 0.01); // and the red gape
        const m = na.mom, al = m === 0 ? 0 : e * Math.min(1, Math.abs(m) * 4), arc = m > 0 && m < 1 ? 1 - m : m < 0 ? -m : 0, mx = x + 0.7 + 2.2 * arc, my = y + 0.15 + 1.4 * arc + 0.05 * Math.abs(Math.sin(arc * 20)), mz = z - 0.05 - 0.5 * arc, W2 = !still && m !== 0 && Math.abs(m) < 1 ? 0.12 * Math.sin(clock * 30) : 0;
        if (m === 0) { skip(7); }
        else {
          put(j++, mx, my + 0.12, mz, [0.55, 0.38, 0.25], al, 0.7); put(j++, mx - 0.1, my + 0.06 + W2, mz - 0.09, [0.95, 0.5, 0.2], al, 0.5); // body, red breast
          put(j++, mx - 0.24, my + 0.28, mz - 0.05, [0.5, 0.34, 0.22], al, 0.36); put(j++, mx - 0.4, my + 0.27, mz - 0.05, [1, 0.85, 0.2], al, 0.09); // head, beak
          put(j++, mx + 0.3, my + 0.07, mz, [0.4, 0.28, 0.18], al, 0.26); put(j++, mx - 0.29, my + 0.31, mz - 0.1, ink, al, 0.05); // tail, eye
          if (na.feed && m === 1) put(j++, mx - 0.5, my + 0.22 - (still ? 0 : 0.05 * Math.sin(clock * 6)), mz - 0.05, [0.92, 0.5, 0.55], al, 0.09); else hide(j++); // the worm
        }
      }
    }
    // ---- pass 31: a grasshopper on the south lawn by day (not in winter or rain): it sits twitching its feelers, crouches, leaps along an arc to a second spot, sits, leaps back (reduced motion: sitting at the first spot)
    {
      const G = HOPPER, ga = hopperAt(clock, still), on = still || (day && season !== 'winter' && rain < 0.1);
      if (!on) { skip(7); }
      else {
        const e = 0.97, k = 1.5, gx = G.x + G.dx * ga.u, gz = G.z + G.dz * ga.u, gy = 0.14 + 0.9 * ga.h, d = ga.dir, GR = [0.34, 0.5, 0.08], DG = [0.22, 0.34, 0.06], lift = (0.07 * (1 - ga.crouch) + 0.17 * ga.h) * k;
        put(j++, gx - 0.2 * k * d, gy, gz, GR, e, 0.3 * k); // the long abdomen
        put(j++, gx, gy + 0.03, gz, [0.46, 0.64, 0.12], e, 0.26 * k); // the thorax
        put(j++, gx + 0.2 * k * d, gy + 0.02, gz, [0.4, 0.58, 0.1], e, 0.2 * k); // the head
        put(j++, gx + 0.27 * k * d, gy + 0.07 * k, gz + 0.06 * k, ink, e, 0.07 * k); // an eye
        put(j++, gx - 0.13 * k * d, gy + (0.1 * k) + lift, gz + 0.1 * k, DG, e, 0.22 * k); // the folded thigh, knee up
        put(j++, gx - 0.34 * k * d, gy + 0.02 - 0.1 * ga.h, gz + 0.1 * k, [0.3, 0.2, 0.06], e, 0.13 * k); // the shin
        put(j++, gx + (0.36 + 0.06 * (still ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 4.5))) * k * d, gy + (0.16 + 0.04 * ga.feel) * k, gz, ink, e, 0.06 * k); // a feeler's tip
      }
    }
    // ---- pass 32: the rare kingfisher on the fountain rim's east side by day: sits turning its head, dives into the basin, splashes, comes back with a silver fish and gulps it; gone at once if she comes close (reduced motion: perched)
    {
      const K = KING, ka = kingAt(clock, still), px = FLY_AT.x + SPARROW.rim, pz = FLY_AT.z, near = cat ? Math.hypot(cat.x - px, cat.z - pz) < K.scare : false, on = kingOn && day && !near && (still || rain < 0.3);
      if (!on) { skip(10); }
      else {
        const e = 0.97, k = 1.5, m = 0.3, bx = px - 1.1 * ka.o, by = K.y + 0.2 * k + ka.dy, hz = pz + 0.04 * ka.turn, gl = ka.gulp, hy = by + (ka.wing ? 0.12 : 0.3) * m, BL = [0.16, 0.5, 0.82], BK = [0.08, 0.07, 0.07]; // m: the dots' spacing (their sizes are bigger than their gaps)
        put(j++, bx, by, pz, [0.95, 0.52, 0.12], e, 0.46 * k); // the orange breast
        put(j++, bx + 0.3 * m, by + 0.12 * m, pz + 0.05, BL, e, (0.3 + 0.2 * ka.wing) * k); // the blue back and wing
        put(j++, bx + 0.7 * m, by - 0.1 * m, pz, [0.14, 0.42, 0.74], e, 0.24 * k); // the short tail
        put(j++, bx - 0.3 * m, hy + 0.2 * m, hz, [0.16, 0.55, 0.8], e, 0.3 * k); // the head
        put(j++, bx - 0.75 * m, hy + 0.16 * m, hz, BK, e, 0.12 * k); put(j++, bx - 1 * m, hy + (0.14 - 0.06 * gl) * m, hz, BK, e, 0.09 * k); // the long dark beak
        put(j++, bx - 0.38 * m, hy + 0.3 * m, hz - 0.14, [1, 1, 0.95], e, 0.09 * k); // the white cheek spot
        put(j++, bx - 0.26 * m, hy + 0.32 * m, hz - 0.15, ink, e, 0.06 * k); // the eye
        if (ka.fish > 0.5) put(j++, bx - 1.3 * m, hy + (0.1 - 0.06 * gl) * m, hz, [0.85, 0.9, 0.95], e * (1 - gl), 0.14 * k * (1 - 0.6 * gl)); else hide(j++); // the silver fish in its beak
        if (ka.splash > 0.05) put(j++, px - 1.1, K.y - 0.02, pz, [0.85, 0.95, 1], 0.7 * ka.splash, 0.3 + 0.5 * ka.splash); else hide(j++); // the splash ring
      }
    }
    // ---- pass 32: four fireflies rising from the south lawn at dusk and after dark (a core and a soft halo each); not in winter or heavy rain; lite keeps two (reduced motion: part way up, steady)
    {
      const dark = still || dusk || hour >= 17.5 || hour < 6, ok = dark && (still || (season !== 'winter' && rain < 0.4));
      for (let q = 0; q < 4; q++) {
        const f = fireflyAt(q, clock, still);
        if (ok && !(lite && q > 1) && f.al > 0.04) { put(j++, f.x, f.y, f.z, [1, 1, 0.62], 0.97 * f.al, 0.3); put(j++, f.x, f.y, f.z, [0.78, 1, 0.4], 0.42 * f.al, 0.48); } else { hide(j++); hide(j++); }
      }
    }
    // ---- pass 33: the rare hedgehog drinking at a small spill by the fountain's west wall at dusk and night: laps (head down), a drop falls from the rim and rings the spill; rolls into a ball when she comes close (reduced motion: head down, still)
    {
      const Z = SIP, sa = sipAt(clock, still), near = cat ? Math.hypot(cat.x - Z.x, cat.z - Z.z) < Z.scare : false, ball = near ? 1 : 0, dark = still || dusk || hour >= 17.5 || hour < 6, on = sipOn && dark;
      if (!on) { skip(20); }
      else {
        const SP = [0.33, 0.24, 0.17], TIP = [0.62, 0.5, 0.36], FACE = [0.88, 0.75, 0.6], k = 1.7, hx = Z.x, hz = Z.z, sx = hx + 0.62 * k;
        for (let q = 0; q < 5; q++) { const f = q / 4; put(j++, hx - (0.2 - 0.2 * Math.cos(Math.PI * f)) * k * (1 - 0.3 * ball) + 0.1 * k, (0.12 + 0.14 * Math.sin(Math.PI * f) + 0.06 * ball) * k, hz, q % 2 ? SP : TIP, 0.97, 0.3 * k); } // the arch of spines
        put(j++, hx + 0.1 * k, 0.1 * k, hz + 0.04, [0.45, 0.33, 0.22], 0.97, 0.42 * k); // the body
        for (let q = 0; q < 6; q++) { const f = (q + 0.5) / 6; put(j++, hx - (0.2 - 0.2 * Math.cos(Math.PI * f)) * k * (1 - 0.3 * ball) + 0.1 * k, (0.12 + 0.14 * Math.sin(Math.PI * f) + 0.06 * ball + 0.1 + 0.03 * (q % 2)) * k, hz + 0.06, [0.1, 0.07, 0.05], 0.97, 0.09 * k); } // dark spine tips standing up from the back
        const out = ball ? 0 : 0.97, hy = (0.11 - 0.05 * sa.dip) * k;
        put(j++, hx + 0.38 * k, hy, hz + 0.04, FACE, out, 0.2 * k); put(j++, sx - 0.12, hy - 0.01, hz + 0.04, ink, out, 0.07 * k); put(j++, hx + 0.4 * k, hy + 0.05 * k, hz - 0.03, ink, out, 0.05 * k); // face, nose, an eye
        put(j++, hx + 0.3 * k, 0.03, hz + 0.08, FACE, out, 0.1 * k); // a front foot
        put(j++, hx + 0.5 * k, hy - 0.02 * k, hz + 0.05, [1, 0.9, 0.78], out, 0.13 * k); // the pale snout
        put(j++, sx, 0.06, hz + 0.04, [0.6, 0.82, 1], 0.7, 0.5); // the little spill, shining
        if (sa.drop > 0.01) put(j++, sx, 0.74 - 0.7 * sa.drop * sa.drop, hz + 0.04, [0.75, 0.9, 1], 0.9, 0.09); else hide(j++); // a drop falling from the rim
        if (sa.ring > 0.01) put(j++, sx, 0.08, hz + 0.04, [0.9, 0.97, 1], 0.6 * (1 - sa.ring), 0.4 + 0.5 * sa.ring); else hide(j++); // its ring
      }
    }
    // ---- pass 33: a cricket on a little stone heap on the south lawn at dusk and after dark: raises its wings and chirps in bursts of three, pale arcs showing the song, feelers waving; not in winter or heavy rain (lite: no arcs; reduced motion: mid-chirp)
    {
      const C = CRICKET, ca = cricketAt(clock, still), dark = still || dusk || hour >= 17.5 || hour < 6, on = dark && (still || (season !== 'winter' && rain < 0.4)), BR = [0.32, 0.22, 0.1];
      if (!on) { skip(16); }
      else {
        put(j++, C.x, 0.22, C.z, [0.5, 0.5, 0.52], 0.97, 0.9); put(j++, C.x + 0.42, 0.18, C.z + 0.09, [0.42, 0.42, 0.45], 0.97, 0.63); put(j++, C.x - 0.45, 0.17, C.z - 0.06, [0.58, 0.57, 0.55], 0.97, 0.57); // the stones
        const k = 3, m = 1.9, y0 = 0.26; // the cricket sits on the stones' top, drawn 1.5x so it reads
        put(j++, C.x + 0.1 * m, y0 + (0.1 + 0.05 * ca.s) * m, C.z, [0.62, 0.42, 0.16], 0.97, 0.3 * k); put(j++, C.x - 0.1 * m, y0 + 0.08 * m, C.z, BR, 0.97, 0.26 * k); put(j++, C.x - 0.27 * m, y0 + 0.11 * m, C.z, [0.22, 0.15, 0.07], 0.97, 0.17 * k); // wings, body, head
        put(j++, C.x + 0.2 * m, y0 + 0.05 * m, C.z + 0.1, [0.78, 0.6, 0.3], 0.97, 0.13 * k); put(j++, C.x + 0.3 * m, y0 + 0.13 * m, C.z + 0.1, [0.7, 0.5, 0.22], 0.97, 0.08 * k); // the bent hind leg, knee up
        put(j++, C.x - 0.2 * m, y0 + 0.01 * m, C.z + 0.08, [0.7, 0.55, 0.3], 0.97, 0.08 * k); put(j++, C.x - 0.05 * m, y0, C.z + 0.08, [0.7, 0.55, 0.3], 0.97, 0.07 * k); // front legs
        for (let s2 = 0; s2 < 4; s2++) { const a2 = s2 >> 1, z2 = a2 ? 0.07 * m : -0.04 * m; put(j++, C.x - (0.36 + 0.14 * (s2 & 1)) * m, y0 + (0.15 + 0.06 * (s2 & 1) + 0.04 * ca.feel * (s2 & 1) * (a2 ? -1 : 1)) * m, C.z + z2, [0.78, 0.66, 0.4], 0.97, 0.06 * k); } // two feelers, two dots each
        for (let s2 = 1; s2 <= 2; s2++) { if (lite || ca.s < 0.05) hide(j++); else put(j++, C.x + 0.2 + 0.4 * s2, y0 + 0.3 + 0.2 * s2, C.z, [1, 0.97, 0.7], 0.6 * ca.s / s2, 0.2 + 0.08 * s2); } // the song, in arcs
      }
    }
    // ---- pass 34: a newt on the damp stones east of the fountain by day (not in winter): walks a little way, stops, lifts its head and swishes its tail, walks back (reduced motion: mid-way, head up, tail straight)
    {
      const N = NEWT, na = newtAt(clock, still), on = day && (still || season !== 'winter');
      if (!on) { skip(12); }
      else {
        const e = 0.97, k = 1.8, m = 1.1, d = na.dir, nx = N.x + N.run * na.u, nz = N.z, OL = [0.3, 0.38, 0.14], OD = [0.2, 0.26, 0.1], hy = 0.1 + 0.12 * na.head * m;
        put(j++, nx, 0.13 * m, nz, OL, e, 0.27 * k); put(j++, nx - 0.15 * m * d, 0.12 * m, nz, OL, e, 0.27 * k); put(j++, nx - 0.3 * m * d, 0.11 * m, nz, OD, e, 0.22 * k); // the long body
        put(j++, nx - 0.43 * m * d, 0.09 * m, nz + 0.07 * m * na.sw, OD, e, 0.16 * k); put(j++, nx - 0.56 * m * d, 0.07 * m, nz + 0.16 * m * na.sw, OD, e, 0.11 * k); // the swishing tail
        put(j++, nx + 0.17 * m * d, hy + 0.02, nz, [0.4, 0.5, 0.18], e, 0.21 * k); put(j++, nx + 0.24 * m * d, hy + 0.08, nz - 0.07 * m, ink, e, 0.05 * k); // the head, an eye
        put(j++, nx + 0.15 * m * d, hy - 0.05 * m, nz - 0.05 * m, [1, 0.8, 0.25], e, 0.1 * k); // the yellow throat
        put(j++, nx - 0.1 * m * d, 0.08 * m, nz - 0.12 * m, [1, 0.5, 0.08], e, 0.15 * k); // the orange flank
        put(j++, nx - 0.15 * m * d, 0.23 * m, nz, [0.78, 0.82, 0.3], e, 0.08 * k); // the crest
        put(j++, nx + 0.08 * m * d + 0.06 * m * (na.step - 0.5) * d, 0.04 * m, nz - 0.1 * m, OD, e, 0.09 * k); put(j++, nx - 0.3 * m * d - 0.06 * m * (na.step - 0.5) * d, 0.04 * m, nz - 0.1 * m, OD, e, 0.09 * k); // two legs
      }
    }
    // ---- pass 35: a rare hummingbird at the lavender by day (not in winter, heavy rain, or with her close): darts in from the east, hovers with blurred wings and sips from one spike then the next, zips off (reduced motion: hovering at the first spike)
    {
      const H = HUMMER, ha = hummerAt(clock, still), sa = lavenderSprig(0), sb = lavenderSprig(1), near = cat ? Math.hypot(cat.x - sa.x, cat.z - sa.z) < H.scare : false;
      const on = hummerOn && day && ha.on && !near && (still || (season !== 'winter' && rain < 0.4));
      if (!on) { skip(HUMMING_DOTS); }
      else {
        const e = 0.97, k = 2.4, m = 0.4, away = 1 - ha.k, ax = away * 3.2, ay = away * 1.1 + 0.03 * Math.sin(ha.dip * 6) * ha.k, hx = sa.x + (sb.x - sa.x) * ha.sp, hz = sa.z + (sb.z - sa.z) * ha.sp, hh = sa.h + (sb.h - sa.h) * ha.sp;
        const bx = hx + 0.66 + ax, by = hh + 0.2 + ay - 0.05 * ha.dip, bz = hz + 0.25 - away * 0.9, GR = [0.1, 0.62, 0.38], HW = [0.78, 0.86, 0.78];
        put(j++, bx, by, bz, GR, e, 0.3 * k); // the green body
        put(j++, bx - 0.2 * m, by - 0.12 * m, bz + 0.12, [0.95, 0.12, 0.3], e, 0.14 * k); // the red throat
        put(j++, bx - 0.3 * m, by + 0.1 * m, bz + 0.05, [0.08, 0.45, 0.3], e, 0.2 * k); // the head
        put(j++, bx - 0.5 * m, by + 0.1 * m, bz + 0.05, ink, e, 0.1 * k); put(j++, bx - 0.85 * m, by + (0.09 - 0.05 * ha.dip) * m, bz + 0.05, ink, e, 0.08 * k); // the long dark beak
        put(j++, bx + 0.32 * m, by - 0.12 * m, bz, [0.2, 0.45, 0.28], e, 0.16 * k); // the tail
        put(j++, bx - 0.34 * m, by + 0.16 * m, bz + 0.1, [1, 1, 0.95], e, 0.04 * k); // the eye's glint
        const w = lite ? 0.6 : ha.wing; // two wing-blur arcs (three dots each) swept up and down in turns; the leading edge is darker so the blur reads on pale glass
        for (let a = 0; a < 2; a++) {
          if (lite && a) { for (let q = 0; q < 3; q++) hide(j++); continue; }
          const ph = 1.15 + 0.7 * (a ? -w : w), z2 = bz + 0.04 - 0.1 * a;
          for (let q = 0; q < 3; q++) { const r = 0.12 + 0.13 * q, an = ph - 0.3 + 0.3 * q; put(j++, bx + 0.1 * m + r * Math.cos(an) * 0.5, by + 0.12 * m + r * Math.sin(an), z2, q === 1 ? [0.62, 0.78, 0.98] : q ? [0.92, 0.97, 1] : [0.2, 0.42, 0.55], 0.95 - 0.1 * a, (0.14 - 0.02 * q) * k); }
        }
      }
    }
    // ---- pass 35: a pond skater on the fountain's basin by day (not in winter or heavy rain): darts a little way and leaves a ring on the water (reduced motion: resting, ring half spread)
    {
      const S = SKATER, sk = skaterAt(clock, still), on = day && (still || (season !== 'winter' && rain < 0.3));
      if (!on) { skip(SKATER_DOTS); }
      else {
        const e = 0.97, c = Math.cos(sk.d), s = Math.sin(sk.d), at = (/** @type {number} */ f, /** @type {number} */ sd) => [sk.x + c * f - s * sd, sk.z + s * f + c * sd], LEG = [0.55, 0.5, 0.38], y = S.y;
        let p = at(0, 0); put(j++, p[0], y + 0.03, p[1], [0.22, 0.17, 0.1], e, 0.5); // the dark body
        p = at(-0.26, 0); put(j++, p[0], y + 0.03, p[1], [0.3, 0.22, 0.12], e, 0.3); // its tail end
        for (let q = 0; q < 4; q++) { const f = q < 2 ? 0.26 : -0.12, sd = (q & 1 ? -1 : 1) * (q < 2 ? 0.34 : 0.4); p = at(f, sd); put(j++, p[0], y + 0.01, p[1], LEG, e, 0.18); } // four pale legs splayed on the water
        if (sk.ring > 0.01) { p = at(0, 0); put(j++, p[0], y - 0.01, p[1], [1, 1, 1], 0.8 * (1 - sk.ring), 0.5 + 1.6 * sk.ring); } else hide(j++); // the ring it leaves
      }
    }
    // ---- pass 36: a rare chrysalis on a stem east of the lavender, by day (not in winter or heavy rain): it darkens and splits, a butterfly crawls out, hangs with crumpled wings that swell and dry, basks, and flies off, leaving the husk (reduced motion: the butterfly drying its wings beside the husk)
    {
      const C = CHRY, ea = emergeAt(clock, still), on = emergeOn && day && (still || (season !== 'winter' && rain < 0.4));
      if (!on) { skip(CHRY_DOTS); }
      else {
        const e = 0.97, k = 2, cy = C.h - 0.25, GR = [0.3, 0.6, 0.25], pa = Math.max(ea.pod, 0.55 * ea.husk), mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ u) => a + (b - a) * u;
        put(j++, C.x, 0.62, C.z, GR, e, 0.2 * k); put(j++, C.x, 1.0, C.z, GR, e, 0.18 * k); put(j++, C.x + 0.03, C.h, C.z, [0.4, 0.3, 0.16], e, 0.16 * k); // the stem and the twig it hangs from
        const hk = ea.husk > ea.pod, pc = hk ? [0.82, 0.84, 0.7] : [mix(0.42, 0.24, ea.dark), mix(0.5, 0.3, ea.dark), mix(0.14, 0.07, ea.dark)];
        put(j++, C.x, cy + 0.07, C.z, pc, pa * 0.97, 0.35 * k); put(j++, C.x, cy - 0.09, C.z, pc, pa * 0.97, 0.26 * k); // the pod (1.3x): olive-green, then darker; afterwards a pale husk
        if (lite || hk) hide(j++); else put(j++, C.x, cy - 0.01, C.z + 0.05, [1, 0.8, 0.2], 0.85 + 0.12 * Math.sin(clock * 3) * mv, 0.17 * k); // the gold band round its middle
        const bf = ea.bf, f = ea.fly, bx = C.x + 1.6 * f, by = cy - 0.1 - 0.12 * ea.crawl + 1.2 * f + 0.08 * f * Math.sin(clock * 9), bz = C.z + 0.04 + 0.6 * f, sz = 0.3 + 0.7 * ea.ex, ww = 0.5 * ea.ex * (0.15 + 0.85 * ea.open), wet = ea.ex;
        if (bf < 0.02) { skip(8); }
        else {
          put(j++, bx, by, bz, ink, bf * e, 0.09 * k); put(j++, bx, by - 0.12 - 0.08 * ea.ex, bz, ink, bf * e, 0.07 * k); // thorax, abdomen
          for (let sd = -1; sd <= 1; sd += 2) put(j++, bx + sd * (0.04 + ww * 0.8), by + 0.1 * ea.ex, bz + 0.02, [mix(0.65, 0.98, wet), mix(0.42, 0.55, wet), mix(0.2, 0.08, wet)], bf * e, 0.34 * k * sz); // forewings, orange once dry
          for (let sd = -1; sd <= 1; sd += 2) put(j++, bx + sd * (0.03 + ww * 0.55), by - 0.1 * ea.ex - 0.05, bz + 0.01, [mix(0.6, 0.95, wet), mix(0.45, 0.62, wet), mix(0.2, 0.12, wet)], bf * e, 0.25 * k * sz); // hindwings
          for (let sd = -1; sd <= 1; sd += 2) { if (lite) hide(j++); else put(j++, bx + sd * (0.1 + ww * 1.15), by + 0.14 * ea.ex, bz + 0.03, ink, bf * e * ea.ex, 0.08 * k * sz); } // dark wing tips
        }
      }
    }
    // ---- pass 36: the chick at the birdhouse door, with the wren's bug (only while the wren is out): it peeks, and gapes when she lands at the doorway
    {
      const B = BIRDHOUSE, fa = st.feed, on = !!fa && st.feedOn;
      if (!on) { skip(CHICK_DOTS); }
      else {
        const e = 0.97, g = fa.gape, wa = st.feedAt;
        put(j++, B.x - 0.3, B.pole + 0.3 + 0.05 * g, B.z, [0.95, 0.85, 0.45], e, 0.32); put(j++, B.x - 0.4, B.pole + 0.3 + 0.07 * g, B.z, [1, 0.5, 0.1], e * (0.3 + 0.7 * g), 0.1 + 0.16 * g); // the chick's head; the gape
        if (fa.bug) put(j++, wa[0] - 0.4, wa[1] + 0.15, B.z, [0.12, 0.08, 0.06], e, 0.2); else hide(j++); // the bug in her beak
      }
    }
    // ---- pass 37: a pair of gardener's gloves on the south lawn, a mouse in one cuff (by day, not in heavy rain): it stirs the cuff, pops up, peers left and right, twitches its nose and ducks back; it ducks at once if she comes close (reduced motion: peeking, still)
    {
      const G = GLOVES, gm = gloveMouseAt(clock, still), near = cat ? Math.hypot(cat.x - G.x, cat.z - G.z) < G.scare : false;
      const on = gloveOn && (still || day) && (still || rain < 0.6);
      if (!on) { skip(GLOVES_DOTS); }
      else {
        const e = 0.97, LT = [0.88, 0.62, 0.26], LD = [0.8, 0.5, 0.2], CF = [0.18, 0.5, 0.3], y = 0.12, up = near ? 0 : gm.pop, sx = 0.03 * gm.stir;
        for (let g2 = 0; g2 < 2; g2++) {
          const sd = g2 ? -1 : 1, gx = G.x + 1.0 * g2 + (g2 ? 0 : sx), gz = G.z + 0.05 * g2; // two gloves side by side, fingers to the north, the cuffs to the south
          put(j++, gx, y, gz + 0.5, CF, e, 0.5); put(j++, gx, y + 0.02, gz, LT, e, 0.72); // the green cuff, the palm
          for (let q = 0; q < 4; q++) put(j++, gx - 0.27 + 0.18 * q, y + 0.01, gz - 0.44 - 0.07 * (q === 1 || q === 2 ? 1 : 0) + 0.02 * g2, LD, e, 0.3); // four fingers
          if (lite) hide(j++); else put(j++, gx + sd * 0.44, y, gz - 0.06, LD, e, 0.3); // the thumb
        }
        const hx = G.x + sx, hy = y + 0.04 + 0.2 * up, hz = G.z + 0.5, lk = gm.look * 0.1;
        if (up < 0.05) { skip(6); }
        else {
          const MG = [0.55, 0.5, 0.47]; // the mouse: head, two ears, nose, two eyes
          put(j++, hx + lk, hy, hz, MG, e, 0.6); put(j++, hx + lk - 0.1, hy + 0.1, hz - 0.03, [0.88, 0.62, 0.65], e, 0.28); put(j++, hx + lk + 0.1, hy + 0.1, hz - 0.03, [0.88, 0.62, 0.65], e, 0.28);
          put(j++, hx + lk * 1.8, hy - 0.05 + 0.015 * gm.twitch, hz + 0.16, [0.95, 0.4, 0.5], e, 0.13 + 0.04 * gm.twitch);
          if (lite) { hide(j++); hide(j++); } else { put(j++, hx + lk * 1.4 - 0.05, hy + 0.03, hz + 0.14, ink, e, 0.08); put(j++, hx + lk * 1.4 + 0.05, hy + 0.03, hz + 0.14, ink, e, 0.08); }
        }
      }
    }
    // ---- pass 37: a rare dragonfly perched on the seed packet's stick by day (not in winter, heavy rain, or with her close): wings flat, a flick now and then; it blurs off east and comes back (reduced motion: perched)
    {
      const K = PACKET, pa = perchAt(clock, still), near = cat ? Math.hypot(cat.x - K.x, cat.z - K.z) < PERCHER.scare : false;
      const on = perchOn && (still || (day && !near && season !== 'winter' && rain < 0.4)) && pa.k > 0.01;
      if (!on) { skip(PERCH_DOTS); }
      else {
        const e = 0.97, sc = 0.7, away = 1 - pa.k, bx = K.x - 0.02 + away * 3.4, by = K.stick + 0.43 + away * 1.3 + 0.05 * away * Math.sin(clock * 5), bz = K.z + 0.03 - away * 1.1; // the body lies north-south, the head toward the south
        const BL = [0.1, 0.5, 0.9], WG = [0.45, 0.68, 0.95], VN = [0.3, 0.42, 0.8], bl = pa.fl ? 0.55 + 0.4 * Math.sin(clock * 38) : 1, wy = pa.fl ? 0.12 : 0.04, fk = 0.1 * pa.flick, sp = pa.fl ? 0.55 : 1;
        put(j++, bx, by + 0.02 * sc, bz + 0.26 * sc, [0.1, 0.6, 1], e, 0.17); // the bright blue head
        for (let q = 0; q < 4; q++) put(j++, bx, by - 0.005 * q * sc, bz + (0.14 - 0.15 * q) * sc, q < 1 ? [0.1, 0.5, 0.9] : [0.15, 0.3 - 0.03 * q, 0.7], e, q < 1 ? 0.12 : 0.08); // the thin long body in four
        for (let q = 0; q < 4; q++) {
          const f2 = q < 2, sd = q % 2 ? 1 : -1; // an X: forewings forward and hindwings back, each pair out to the sides
          if (lite && q > 1) { hide(j++); continue; }
          put(j++, bx + sd * 0.2 * sc * sp, by + wy + 0.03 + fk * (f2 ? 1 : -1), bz + (f2 ? 0.12 : -0.14) * sc, f2 ? WG : VN, e * (f2 ? 0.95 : 0.8) * bl, f2 ? 0.3 : 0.26);
        }
      }
    }
    // ---- pass 38 (moved to the lavender in pass 39): a rare praying mantis on the lavender's shortest spike by day (not in winter or heavy rain): it sways, turns its head and now and then snaps its folded forearms out and back; it rears and spreads its arms if she comes close (reduced motion: standing, arms folded)
    {
      const C = MANTIS, mt = mantisAt(clock, still), near = nearC(C.x, C.z, MANTIS.scare);
      const on = mantisOn && (still || (day && season !== 'winter' && rain < 0.6));
      if (!on) { skip(MANTIS_DOTS); }
      else {
        const e = 0.97, GRN = [0.5, 0.95, 0.1], DK = [0.1, 0.45, 0.06], rear = near ? 1 : 0, mx = C.x + 0.02 * mt.sway, mz = C.z, y0 = C.y + 0.04 * rear, lk = 0.04 * mt.look;
        put(j++, mx - 0.06 + lk, y0 + 0.28, mz, GRN, e, 0.38); // the head
        if (lite) hide(j++); else put(j++, mx - 0.15 + lk, y0 + 0.3, mz + 0.07, ink, e, 0.12); // an eye
        put(j++, mx - 0.01, y0 + 0.13, mz, DK, e, 0.26); put(j++, mx, y0, mz, DK, e, 0.26); put(j++, mx + 0.1, y0 - 0.14, mz, GRN, e, 0.34); // the long body, the abdomen angled back
        put(j++, mx - 0.27 - 0.1 * rear, y0 + 0.05 + 0.08 * rear, mz + 0.06, [0.1, 0.45, 0.08], e, 0.2); // the forearm's elbow
        put(j++, mx - 0.29 - 0.3 * mt.strike - 0.15 * rear, y0 + 0.3 - 0.2 * mt.strike + 0.1 * rear, mz + 0.06, [0.75, 0.95, 0.3], e, 0.2); // the claw: folded up, or snapped out, or spread
        put(j++, mx + 0.04, y0 - 0.25, mz, DK, e, 0.16); // a back leg
        put(j++, mx - 0.14 - 0.05 * rear, y0 + 0.2 - 0.03 * rear, mz + 0.06, GRN, e, 0.17); // the upper arm, shoulder to elbow
        put(j++, mx - 0.36 - 0.34 * mt.strike - 0.17 * rear, y0 + 0.2 - 0.26 * mt.strike + 0.12 * rear, mz + 0.06, ink, e, 0.1); // the claw's hooked tip
      }
    }
    // ---- pass 39: a rare grass snake that slides across the south lawn by day (not in winter or heavy rain, and not with her close): a long S of olive dots, a yellow collar, a dark flicking tongue; each dot follows the path of the one before (reduced motion: lying still mid-lawn)
    {
      const S = SNAKE, sn = snakeAt(clock, still), near = nearC((S.x0 + S.x1) / 2, S.z, S.scare + 2.5);
      const on = snakeOn && (still || (day && !near && season !== 'winter' && rain < 0.6)) && sn.vis > 0;
      if (!on) { skip(SNAKE_DOTS); }
      else {
        const e = 0.97, OL = [0.3, 0.42, 0.08], OD = [0.1, 0.18, 0.05], YL = [1, 0.9, 0.2], lawn = (/** @type {number} */ x) => (x > S.x0 - 0.2 && x < S.x1 + 0.2 ? 1 : 0), y = 0.1;
        const at = (/** @type {number} */ q, /** @type {number[]} */ c, /** @type {number} */ sz, al = 1) => { const x = sn.x - q * S.seg; const a = e * al * lawn(x); if (a < 0.05) hide(j++); else put(j++, x, y + 0.04 * /** @type {any} */ (q === 0), snakeZ(x), c, a, sz); };
        at(0, OL, 0.75); // the head
        if (lite || !lawn(sn.x)) hide(j++); else put(j++, sn.x + 0.06, y + 0.2, snakeZ(sn.x + 0.06), ink, e, 0.14); // an eye on the head
        if (lite || !sn.tongue) hide(j++); else put(j++, sn.x + 0.42, y + 0.04, snakeZ(sn.x + 0.42), [0.9, 0.08, 0.2], e * lawn(sn.x), 0.16);
        at(1, YL, 0.62); // the yellow collar
        for (let q = 2; q < 10; q++) at(q, q % 2 ? OL : OD, 0.7 - 0.04 * q); // the body, tapering
        at(10, OD, 0.2); // the tail's tip
      }
    }
    // ---- pass 40: a rare sparrow that dust-bathes on a bare patch of the south lawn by day (not in rain or with her close): flies in, rocks and flutters, dust puffs rise, it flies off east; the patch stays (reduced motion: bathing, still)
    {
      const D = DUST, du = dustAt(clock, still), e = 0.97, y = 0.1, near = nearC(D.x, D.z, D.scare);
      const here = dustOn && fine;
      if (!here) { skip(DUST_DOTS); }
      else {
        put(j++, D.x, y - 0.03, D.z, [0.78, 0.66, 0.45], 0.85, 0.66); // the bare patch
        if (du.ph === 0 || near) { for (let q = 0; q < DUST_DOTS - 1; q++) hide(j++); }
        else {
          const rock = du.ph === 2 && !still ? Math.sin(du.t * 7) : 0, a = du.ph === 1 ? 1 - sst(du.k) : du.ph === 3 ? sst(du.k) : 0, fly = du.ph === 2 ? 0 : 1;
          const bx = D.x + (du.ph === 1 ? -5 : 5) * a + 0.05 * rock, by = y + 0.1 + 1.8 * a + 0.03 * Math.abs(rock), bz = D.z - (du.ph === 1 ? 0.4 : 0.6) * a;
          const flap = fly ? 0.1 * Math.sin(clock * 40) : 0.12 * Math.abs(rock);
          put(j++, bx, by, bz, [0.62, 0.45, 0.28], e, 0.48); put(j++, bx + 0.14, by + 0.06 + 0.04 * fly, bz, [0.42, 0.3, 0.2], e, 0.32); put(j++, bx + 0.26, by + 0.04, bz, [0.95, 0.7, 0.2], e, 0.1);
          if (lite) hide(j++); else put(j++, bx + 0.19, by + 0.1, bz - 0.05, ink, e, 0.05);
          put(j++, bx - 0.2, by - 0.02 + 0.04 * fly, bz, [0.4, 0.3, 0.22], e, 0.15);
          put(j++, bx - 0.02, by + 0.06 + flap, bz - 0.1, [0.3, 0.2, 0.12], e, 0.26); put(j++, bx - 0.02, by + 0.06 + flap, bz + 0.1, [0.3, 0.2, 0.12], e, 0.26);
          for (let q = 0; q < 4; q++) { // dust puffs: rise, spread and fade; one frozen frame in reduced motion
            const u = du.ph === 2 ? (still ? 0.25 * q + 0.1 : (du.t * 1.6 + q * 0.25) % 1) : 1;
            if (u >= 1) hide(j++); else put(j++, D.x + (q - 1.5) * 0.18 * (0.4 + u) + 0.08 * Math.sin(du.t * 5 + q), y + 0.42 + 0.4 * u, D.z + 0.34 + 0.12 * (q % 2), [0.95, 0.88, 0.7], 0.6 * (1 - u), 0.16 + 0.2 * u);
          }
        }
      }
    }
    // ---- pass 40: a rare bat asleep upside down under the shed's eave by day: wings folded round its body, an ear that twitches, and now and then one wing opens in a stretch (reduced motion: asleep, still)
    {
      const R = ROOST, rs = roostAt(clock, still), on = roostOn && (still || day);
      if (!on) { skip(ROOST_DOTS); }
      else {
        const e = 0.97, BC = [0.28, 0.18, 0.3], st2 = rs.stretch, fx = R.x, y = R.y;
        put(j++, fx, y, R.z, BC, e, 0.5); // the folded body, a teardrop
        put(j++, fx, y - 0.42, R.z + 0.02, [0.62, 0.45, 0.5], e, 0.3); // the head, hanging lowest
        put(j++, fx - 0.1, y - 0.54 + 0.05 * rs.ear, R.z - 0.02, [0.5, 0.32, 0.4], e, 0.1); put(j++, fx + 0.1, y - 0.54, R.z - 0.02, [0.5, 0.32, 0.4], e, 0.1); // the tiny ears, pricked either side of the head
        if (lite) hide(j++); else put(j++, fx, y - 0.4, R.z + 0.14, ink, e, 0.06); // the closed eye
        put(j++, fx - 0.09, y - 0.12, R.z + 0.04, [0.2, 0.12, 0.22], e, 0.34); put(j++, fx + 0.09 + 0.3 * st2, y - 0.12 - 0.05 * st2, R.z + 0.04, [0.2, 0.12, 0.22], e, 0.34 + 0.1 * st2); // the wings wrapped round
        put(j++, fx - 0.04, y - 0.28, R.z + 0.04, [0.2, 0.12, 0.22], e, 0.24); put(j++, fx + 0.04 + 0.45 * st2, y - 0.28 - 0.1 * st2, R.z + 0.04, [0.2, 0.12, 0.22], e, 0.24); // the wing tips, meeting below
        const wf = [0.62, 0.46, 0.68];
        for (let q = 0; q < 2; q++) { put(j++, fx + (q ? 0.11 + 0.3 * st2 : -0.11), y - 0.04 - 0.2 * q, R.z - 0.03, wf, e, 0.13); put(j++, fx + (q ? 0.09 : -0.09), y + 0.1, R.z - 0.02, [0.95, 0.7, 0.72], e, 0.1); } // the wing folds' pale ridges, and two pink feet gripping the eave
      }
    }
    // ---- pass 41: a rare fox cub that trots across the south lawn at dusk and dawn (not in rain, or with her close): it sniffs the grass, looks up with a wagging tail and trots on (reduced motion: standing, head up)
    {
      const F = FOX, fx = foxAt(clock, still), cx = (F.x0 + F.x1) / 2, near = nearC(cx, F.z, F.scare);
      const lawn = (/** @type {number} */ x) => (x > F.x0 - 0.2 && x < F.x1 + 0.2 ? 1 : 0), a = 0.97 * lawn(fx.x), glow = still || dusk || hour >= 17.5 || hour < 7.5;
      if (!(foxOn && glow && fx.vis && !near && (still || rain < 0.5)) || a < 0.05) { skip(FOX_DOTS); }
      else {
        const x = fx.x, z = F.z, O = [0.92, 0.45, 0.1], C = [1, 0.95, 0.85], DK = [0.22, 0.12, 0.08], hy = 0.3 + 0.2 * fx.head, st3 = Math.sin(fx.step * TAU) * 0.07;
        put(j++, x, 0.3, z, O, a, 0.85); // the body
        put(j++, x + 0.36, hy, z, O, a, 0.6); // the head, lowered to sniff
        put(j++, x + 0.54, hy - 0.04, z, C, a, 0.3); // the pale muzzle
        put(j++, x + 0.63, hy - 0.03, z, ink, a, 0.12); // the nose
        put(j++, x + 0.3, hy + 0.2, z - 0.09, DK, a, 0.2); put(j++, x + 0.3, hy + 0.2, z + 0.09, DK, a, 0.2); // dark-tipped ears
        if (lite) hide(j++); else put(j++, x + 0.5, hy + 0.08, z - 0.15, ink, a, 0.07); // an eye
        put(j++, x - 0.46, 0.3 + 0.06 * fx.wag, z, O, a, 0.66); put(j++, x - 0.66, 0.32 + 0.1 * fx.wag, z, C, a, 0.38); // the brush, with its white tip
        put(j++, x + 0.18 + st3, 0.13, z - 0.06, DK, a, 0.26); put(j++, x - 0.18 - st3, 0.13, z - 0.06, DK, a, 0.26); // dark stockings, front and back
        put(j++, x + 0.2, 0.22, z - 0.2, C, a, 0.3); // the pale chest
      }
    }
    // ---- pass 42: a rare grey heron on the fountain's north rim by day (not in rain or with her close): stands tall turning its head, now and then strikes at the water and rises, sometimes with a fish it swallows; flies off if she comes close (reduced motion: standing tall)
    {
      const H = HERON, ha = heronAt(clock, still), cx = FLY_AT.x, cz = FLY_AT.z - H.dz, y0 = KING.y, near = nearC(cx, cz, H.scare), m = 0.6; // m: the bird's scale against the rim
      if (gate(heronOn && !near, HERON_DOTS)) {
        const e = 0.97, s = ha.s, lp = (/** @type {number} */ a, /** @type {number} */ b) => (a + (b - a) * s) * m, G = [0.55, 0.62, 0.7], PL = [0.93, 0.93, 0.9], YL = [0.95, 0.75, 0.2];
        const dot = (/** @type {number[]} */ f, /** @type {number[]} */ h, /** @type {number[]} */ c, /** @type {number} */ sz, w = 0) => put(j++, cx + 0.1 * ha.turn * w, y0 + lp(f[1], h[1]), cz + lp(f[0], h[0]), c, e, sz); // an upper dot: (forward, up) standing and striking
        put(j++, cx, y0 + 0.85 * m, cz - 0.1 * m, G, e, 0.75); put(j++, cx + 0.12, y0 + 0.82 * m, cz - 0.12 * m, [0.38, 0.45, 0.55], e, 0.32); put(j++, cx, y0 + 0.72 * m, cz - 0.55 * m, [0.4, 0.46, 0.55], e, 0.2); // the body, the darker wing, the tail
        for (const lx of [-0.1, 0.1]) { put(j++, cx + lx, y0 + 0.1, cz - 0.03, [0.9, 0.72, 0.25], e, 0.1); put(j++, cx + lx, y0 + 0.34, cz - 0.03, [0.9, 0.72, 0.25], e, 0.1); } // two long thin yellow stilt legs, two dots each
        dot([0.2, 1.0], [0.3, 0.95], PL, 0.38); dot([-0.06, 1.2], [0.6, 0.85], PL, 0.33); dot([0.14, 1.4], [0.95, 0.6], PL, 0.3); dot([0.24, 1.6], [1.15, 0.35], PL, 0.3); // the long S-curved neck, four dots: bowed forward, back, forward
        dot([0.32, 1.78], [1.3, 0.0], PL, 0.38, 1); // the head
        dot([0.22, 1.85], [1.2, 0.1], [0.1, 0.1, 0.14], 0.1, 1); dot([0.1, 1.83], [1.1, 0.14], [0.1, 0.1, 0.14], 0.07, 1); // the thin dark crest line trailing back
        dot([0.5, 1.74], [1.5, -0.1], YL, 0.14, 1); dot([0.66, 1.7], [1.68, -0.2], YL, 0.11, 1); // the long yellow beak
        if (lite) hide(j++); else dot([0.37, 1.8], [1.37, 0.03], ink, 0.08, 1); // an eye
        if (ha.fish > 0.5) dot([0.8, 1.68], [1.84, -0.28], [0.85, 0.9, 0.95], 0.2 * (1 - 0.7 * ha.gulp), 1); else hide(j++); // the silver fish in its beak
      }
    }
    // ---- pass 43: a rare magpie on the shed's flat roof by day (not in rain or with her close): lands, cocks its head, tail bobbing, hops to a shiny bead, picks it up and flies off with it (reduced motion: standing by the bead)
    {
      const M = MAGPIE, ma = magpieAt(clock, still), near = nearC(P.SHED.x, P.SHED.z, M.scare);
      if (gate(magpieOn && !near && ma.vis, MAGPIE_DOTS)) {
        const e = 0.97, x = M.x + ma.x, y = M.y + ma.y, z = M.z, up = ma.y > 0.25 ? Math.sin(clock * 18) : 0, K = [0.07, 0.08, 0.14], TL = [0.1, 0.35, 0.35], BL = [0.1, 0.3, 0.5], WH = [0.97, 0.97, 0.94];
        const hx = x + 0.14 + 0.1 * ma.head, hy = y + 0.25 - 0.2 * ma.head;
        put(j++, x, y + 0.16, z, K, e, 0.34); put(j++, x + 0.07, y + 0.06, z + 0.07, WH, e, 0.27); // the black body and its big white belly
        put(j++, x - 0.04, y + 0.2 + 0.08 * up, z + 0.1, BL, e, 0.2); put(j++, x + 0.03, y + 0.21 + 0.08 * up, z + 0.14, WH, e, 0.09); // the blue wing with its white patch
        put(j++, hx, hy + 0.01 * ma.cock, z, K, e, 0.17); put(j++, hx + 0.11, hy - 0.01, z + 0.02, [1, 0.8, 0.25], e, 0.11); // the head (it cocks) and the bright stout beak
        if (lite) hide(j++); else put(j++, hx + 0.03, hy + 0.03, z + 0.08, WH, e, 0.04); // a bright eye
        for (let k = 0; k < 3; k++) put(j++, x - 0.22 - 0.17 * k, y + 0.17 + 0.05 * k + 0.03 * ma.bob * (k + 1), z, k === 0 ? TL : k === 1 ? BL : [0.25, 0.15, 0.45], e, 0.22 - 0.03 * k); // the long glossy tail, bobbing
        if (ma.y > 0.25) hide(j++); else put(j++, x + 0.02, y + 0.04, z, K, e, 0.06); // the legs, tucked in flight
        if (ma.carry) put(j++, x + 0.34, y + 0.23, z, [0.95, 0.97, 1], e, 0.09); else put(j++, M.x + M.reach + 0.46, M.y + 0.03, z, [0.95, 0.97, 1], e * (ma.bead > 0.05 ? 0.8 + 0.2 * (still ? 1 : Math.sin(clock * 5)) : 0), 0.09); // the shiny bead: in the beak, or glinting on the roof
      }
    }
    // ---- pass 44: a rare spotted fawn on the south lawn's west end by day (not in rain or with her close): steps in, grazes, lifts its head with flicking ears and a flagging white tail, and trots on (reduced motion: standing, head up)
    {
      const F = FAWN, fa = fawnAt(clock, still), a = 0.97 * fa.a, near = nearC(F.stop, F.z, F.scare);
      if (gate(fawnOn && !near, FAWN_DOTS, a)) {
        const m = 0.85, x = fa.x, z = F.z, T = [0.78, 0.5, 0.26], D = [0.55, 0.34, 0.18], B2 = [0.86, 0.62, 0.38], C = [1, 0.96, 0.86], hx = 0.5 + 0.1 * fa.head, hy = 0.36 + 0.5 * fa.head, st4 = Math.sin(fa.step * TAU) * 0.1;
        const pt = (/** @type {number} */ dx, /** @type {number} */ y, /** @type {number} */ dz, /** @type {number[]} */ c, /** @type {number} */ sz) => put(j++, x + dx * m, y * m, z + dz * m, c, a, sz); // a dot in the fawn's own frame: forward, up, toward the viewer; m scales its frame
        pt(0, 0.7, 0, B2, 1.02); // the body's middle
        pt(-0.2, 0.9, -0.2, [1, 1, 0.92], 0.26); pt(0.15, 0.88, -0.2, [1, 1, 0.92], 0.22); // the pale spots on its back
        pt((0.35 + hx) / 2, (0.78 + hy) / 2 + 0.04, -0.05, T, 0.42); // the neck, long and slim
        pt(hx, hy, -0.1, T, 0.55); pt(hx + 0.18, hy - 0.07, -0.1, C, 0.28); pt(hx + 0.29, hy - 0.06, -0.12, ink, 0.12); // the head, the pale muzzle, the nose
        pt(hx - 0.08, hy + 0.27 + 0.06 * fa.ear, -0.2, D, 0.38); pt(hx - 0.08, hy + 0.27 - 0.06 * fa.ear, 0.05, D, 0.38); // the big ears, flicking
        if (lite) hide(j++); else pt(hx + 0.1, hy + 0.08, -0.25, ink, 0.11); // an eye
        pt(-0.5, 0.78 + 0.16 * fa.wag, 0, [1, 0.98, 0.94], 0.42); // the white tail, flagging
        for (const [lx, lz, c] of /** @type {[number, number, number[]][]} */ ([[0.34 + st4, -0.2, T], [-0.34 - st4, -0.2, T], [0.34 - st4, 0.1, D], [-0.34 + st4, 0.1, D]])) pt(lx, 0.42, lz, c, 0.3); // four slim legs, the far pair darker (pass 45: the upper halves)
        pt(-0.3, 0.68, 0, B2, 0.9); pt(0.3, 0.7, 0, B2, 0.9); pt(-0.55, 0.74, 0, B2, 0.6); pt(0.52, 0.78, 0, B2, 0.6); // pass 45: the body is a five-dot ellipse, deep in the middle and tapering to rump and shoulder
        pt(0.02, 0.9, -0.2, [1, 1, 0.92], 0.2); // a third white spot
        for (const [lx, lz] of [[0.34 + st4 * 1.6, -0.2], [-0.34 - st4 * 1.6, -0.2], [0.34 - st4 * 1.6, 0.1], [-0.34 + st4 * 1.6, 0.1]]) pt(lx, 0.14, lz, D, 0.2); // the long lower legs and dark hooves
      }
    }
    // ---- pass 45: a rare woodpecker clings to the birdhouse pole by day (not in rain or with her close): climbs in hops, drums its red-capped head in bursts with one tiny tick each (reduced motion: clinging, still)
    {
      const B = BIRDHOUSE, W = WOODP, wa = woodpAt(clock, still), a = 0.97 * wa.a, near = nearC(B.x, B.z, W.scare);
      if (!(woodpOn && fine && !near) || a < 0.05) { st.wpBurst = -1; skip(WOODP_DOTS); }
      else {
        const x = B.x + W.xOff, y = 0.62 + 0.62 * wa.h, z = B.z + W.zOff, tp = 0.07 * wa.tap, K2 = [0.1, 0.1, 0.13], R = [0.92, 0.12, 0.1], WH = [0.97, 0.97, 0.94], g = 1.5;
        const pw = (/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ dz, /** @type {number[]} */ c, /** @type {number} */ sz) => put(j++, x + dx * g, y + dy * g, z + dz, c, a, sz * g); // a dot in the bird's own frame (g scales it up so it reads against the thick pole)
        pw(0, 0, 0, K2, 0.5); pw(-0.03, -0.2, 0, K2, 0.36); // the black back and rump
        pw(-0.02, 0.03, 0.1, WH, 0.22); pw(-0.07, -0.4, 0, K2, 0.2); pw(-0.03, -0.28, 0.06, R, 0.15); // the white wing patch, the stiff tail, the red under the tail
        pw(0.06 + tp, 0.3, 0, WH, 0.32); pw(0.04 + tp, 0.42, 0.04, R, 0.2); pw(0.2 + tp, 0.3, 0, [0.3, 0.3, 0.32], 0.14); // the head, the red cap, the long beak on the pole
        if (lite) hide(j++); else pw(0.1 + tp, 0.33, 0.08, ink, 0.07); // an eye
        if (!still && wa.burst >= 0 && wa.burst !== st.wpBurst) {
          st.wpBurst = wa.burst;
          try { if (audio && typeof audio === 'object' && audio.isMuted?.() === false && voiceFree(audio, 0.4)) audio.tick?.(0.7); } catch { /* sound is optional */ }
        }
      }
    }
    // ---- pass 46: a rare peacock on the south lawn's east end by day (not in rain or with her close): walks in facing west, stands, raises a fan of eyespot-tipped feathers, shivers it, lowers it and walks off (reduced motion: standing, fan up)
    {
      const Q = PEA, pe = peaAt(clock, still), a = 0.97 * pe.a, near = nearC(Q.stop, Q.z, Q.scare);
      if (gate(peaOn && !near, PEA_DOTS, a)) {
        const k = pe.fan, bob = 0.025 * Math.abs(Math.sin(pe.step * TAU)), sh = pe.shiver ? 0.025 * Math.sin(clock * 29) : 0, bx = pe.x, bz = Q.z, BL = [0.1, 0.22, 0.6], NK = [0.06, 0.45, 1], BRZ = [0.62, 0.5, 0.16], GRN = [0.22, 0.5, 0.24];
        const pb = (/** @type {number} */ dx, /** @type {number} */ y, /** @type {number} */ dz, /** @type {number[]} */ c, /** @type {number} */ sz) => put(j++, bx - dx - 0.6, y + bob, bz + dz, c, a, sz); // a dot in the bird's frame (it stands just west of the fan's centre, so its head clears the feathers): forward (west), up, toward the viewer
        pb(0, 0.36, 0, BL, 0.75); pb(0.22, 0.6, -0.06, NK, 0.4); pb(0.29, 0.78, -0.08, NK, 0.32); pb(0.28, 0.93, -0.06, [0.3, 0.5, 0.9], 0.12); // the body, the long bright-blue neck (pass 47: thicker, in front of the body), the head, the crest
        if (lite) hide(j++); else pb(0.34, 0.82, -0.14, ink, 0.07); // an eye
        pb(0.06, 0.1, -0.02, [0.6, 0.55, 0.5], 0.1); pb(-0.06, 0.1, -0.02, [0.6, 0.55, 0.5], 0.1); // the legs
        const rings = /** @type {any[][]} */ ([[9, 0.95, [0.1, 0.6, 0.64], 0.62], [6, 0.64, [0.74, 0.6, 0.18], 0.8], [4, 0.33, [0.22, 0.56, 0.26], 0.8]]); // outer eyespot tips, the bronze middle, the green heart
        let i = 0;
        for (const [n, r, c, sz] of rings) for (let q = 0; q < n; q++, i++) {
          const ang = (q / (n - 1) - 0.5) * 2.9 + (pe.shiver ? 0.02 * Math.sin(clock * 31 + i) : 0), rr = r + sh;
          const ux = Math.sin(ang) * rr, uy = 0.62 + Math.cos(ang) * rr, uz = 0.24; // raised: an arc behind the body
          // pass 47, lowered: the train is a drooping curve of 6 dots (the outer ring's 4th to 9th) ending in 3 teal eyespots (its first 3), the other ten a thin second strand along it
          const e = i < 3, m = !e && i < 9, s = e ? 1.06 + 0.13 * i : m ? (i - 3) / 5 : 0.05 + (i - 9) / 10, dx = 0.4 + 1.5 * s, dy = 0.38 - 0.34 * s * s + 0.06 * s, dz = e ? 0.07 * (i - 1) : m ? 0 : 0.09 * (i % 2 ? 1 : -1);
          const lc = e ? c : m ? BRZ : GRN, ls = e ? 0.85 : m ? 0.48 : 0.26, f = 1 - k;
          put(j++, bx + ux * k + dx * f, uy * k + dy * f + bob, bz + uz * k + dz * f, [lc[0] * f + c[0] * k, lc[1] * f + c[1] * k, lc[2] * f + c[2] * k], a, (ls * f + sz * k) * (0.8 + 0.2 * k));
        }
      }
    }
    // ---- pass 48: a rare hen on the south lawn by day (not in rain or with her close): walks in leading three chicks, scratches and pecks, then walks on west (reduced motion: standing, head up, chicks about her)
    {
      const H = HEN, he = henAt(clock, still), a = 0.97 * he.a, near = nearC(H.stop, H.z, H.scare);
      if (gate(henOn && !near, HEN_DOTS, a)) {
        const bob = 0.02 * Math.abs(Math.sin(he.step * TAU)), pk = he.peck, hx = 0.27 + 0.1 * pk, hy = 0.44 - 0.27 * pk, RU = [0.72, 0.38, 0.16], YL = [1, 0.85, 0.28];
        const m = 1.5, ph = (/** @type {number} */ dx, /** @type {number} */ y, /** @type {number} */ dz, /** @type {number[]} */ c, /** @type {number} */ sz) => put(j++, he.x - dx * m, y * m + bob, H.z + dz * m, c, a, sz * m); // a dot in the hen's frame (m scales it up): forward (west), up, toward the viewer
        ph(0, 0.22, 0, RU, 0.5); ph(0.16, 0.25, 0.02, [0.86, 0.56, 0.26], 0.38); ph(-0.02, 0.27, 0.1, [0.5, 0.26, 0.1], 0.3); // body, pale breast, darker wing
        ph(-0.26, 0.38, 0, [0.3, 0.18, 0.1], 0.26); ph(-0.32, 0.5, 0, [0.12, 0.34, 0.3], 0.18); // tail, the dark green plume above it
        ph(hx, hy, 0.02, [0.9, 0.6, 0.3], 0.2); ph(hx - 0.02, hy + 0.12, 0.02, [0.9, 0.12, 0.1], 0.12); ph(hx + 0.13, hy - 0.02, 0.02, YL, 0.07); // head, red comb, yellow beak
        if (lite) hide(j++); else ph(hx + 0.05, hy + 0.03, 0.1, ink, 0.04); // an eye
        ph(0.02, 0.05, 0, [0.9, 0.7, 0.2], 0.08); // the legs
        for (let i = 0; i < 3; i++) { // the chicks follow in a loose line; while she scratches they peck at their own beat
          const cp = he.win ? Math.pow(Math.max(0, Math.sin(clock * 5.1 + i * 2.1)), 2) : 0, spread = he.win ? 0.2 * (i + 1) : 0, cx = -0.75 - 0.42 * i - spread, cz = (i - 1) * 0.16 + (he.win ? 0.1 * (i - 1) : 0), cb = 0.03 * Math.abs(Math.sin((he.step + 0.3 * i) * TAU));
          ph(cx, 0.1 + cb, cz, [1, 0.78, 0.1], 0.26); ph(cx + 0.11 + 0.03 * cp, 0.19 + cb - 0.09 * cp, cz, [1, 0.9, 0.3], 0.16); // a yellow body and head
        }
      }
    }
    // ---- pass 49: a goldfish circles the fountain's basin by day (not in winter or heavy rain): orange body, forked tail that flicks, now and then it rises to the surface and a ring spreads (reduced motion: gliding, tail straight)
    {
      const F = FISH, fi = fishAt(clock, still);
      if (!(fishOn && day && (still || (season !== 'winter' && rain < 0.3)))) skip(FISH_DOTS);
      else {
        const c = Math.cos(fi.d), s = Math.sin(fi.d), y = F.y + 0.05 * fi.rise, put2 = (/** @type {number} */ f, /** @type {number} */ sd, /** @type {number} */ h, /** @type {number[]} */ col, /** @type {number} */ sz) => put(j++, fi.x + 1.3 * (c * f - s * sd), y + h, fi.z + 1.3 * (s * f + c * sd), col, 0.95, sz * 1.3); // a dot in the fish's frame (1.3x so the rim does not hide it): forward, sideways, up
        put2(0, 0, 0, [1, 0.48, 0.08], 0.5); put2(0.2, 0, 0.02, [1, 0.64, 0.2], 0.34); put2(-0.22, 0.04 * fi.wag, 0, [1, 0.42, 0.08], 0.28); // body, paler head, tail root
        put2(-0.4, 0.1 + 0.09 * fi.wag, 0, [1, 0.72, 0.25], 0.2); put2(-0.4, -0.1 + 0.09 * fi.wag, 0, [1, 0.72, 0.25], 0.2); // the two tail lobes
        if (lite) hide(j++); else put2(0.27, 0.07, 0.05, ink, 0.07); // an eye
        if (fi.ring > 0.01) put(j++, fi.x + c * 0.3, F.y + 0.02, fi.z + s * 0.3, [1, 1, 1], 0.8 * (1 - fi.ring), 0.4 + 1.6 * fi.ring); else hide(j++); // the ring at its mouth
      }
    }
    // ---- pass 50: a rare white dove on the west court lamp's globe by day (not in rain or with her close): flies in, sits bobbing its head, fluffs and fans its tail, flies off (reduced motion: sitting)
    {
      const D = DOVE, dv = doveAt(clock, still), near = nearC(D.x, D.z, D.scare);
      if (gate(doveOn && !near && dv.vis, DOVE_DOTS)) {
        const x0 = D.x + dv.dx, y0 = D.y + dv.dy, z0 = D.z + dv.dz, WH = [1, 0.94, 0.9], fl = dv.flap, b = dv.bob, m = 0.8, pd = fr(x0, y0, z0, m, 1.4, 0.97); // a dot (m: the bird's scale against the lamp): forward (east), up, toward the viewer
        pd(0, 0.1, 0, WH, 0.8); pd(-0.06, 0.12 + 0.3 * fl, 0.06, [0.42, 0.47, 0.64], 0.5 - 0.12 * fl); // the plump body, the grey-blue wing (it lifts when beating)
        pd(-0.3, 0.12 + 0.06 * dv.fan - 0.08 * fl, 0, WH, 0.4 + 0.12 * dv.fan); pd(-0.46, 0.1 + 0.08 * dv.fan, 0.04, [0.38, 0.42, 0.58], 0.28 + 0.1 * dv.fan); // the tail, its grey tip (both fan out)
        pd(0.24 + 0.06 * b, 0.3 - 0.1 * b, 0, WH, 0.42); pd(0.4 + 0.08 * b, 0.28 - 0.13 * b, 0, [1, 0.58, 0.12], 0.18); // the head (it bobs), an orange beak
        pd(0.14, 0.22, 0.01, [0.3, 0.3, 0.38], 0.16); // the thin dark collar
        if (lite) hide(j++); else pd(0.29 + 0.06 * b, 0.33 - 0.1 * b, 0.1, ink, 0.07); // an eye
        pd(0, -0.02, 0.02, [0.9, 0.4, 0.4], 0.12); // the pink feet
        if (dv.dy > 0.02 || dv.dx !== 0) { pd(-0.05, 0.22 + 0.4 * fl, 0.12, [0.75, 0.78, 0.9], 0.5); pd(-0.05, 0.22 + 0.4 * fl, -0.12, [0.75, 0.78, 0.9], 0.5); } else { hide(j++); hide(j++); } // two raised wings in flight
        if (lite) hide(j++); else pd(0.29 + 0.06 * b, 0.33 - 0.1 * b, 0.07, [0.2, 0.2, 0.25], 0.14); // the dark ring round the eye (under it)
        pd(-0.2, 0.15 + 0.3 * fl, 0.1, [0.4, 0.42, 0.48], 0.12); pd(-0.28, 0.16 + 0.3 * fl, 0.1, [0.4, 0.42, 0.48], 0.12); // two grey wing-tip dots
      }
    }
    // ---- pass 51: a rare red paper boat drifts round the fountain basin by day (not in rain): a folded hull, a leaning yellow sail, a faint wake (reduced motion: resting)
    {
      const B = BOAT, bt = boatAt(clock, still);
      if (gate(boatOn, BOAT_DOTS)) {
        const m = 1.6, y = B.y + 0.03 * bt.bob, pb = fr(bt.x, y, bt.z, m, m, 0.97), RD = [0.88, 0.2, 0.16], SL = [1, 0.84, 0.28];
        pb(0, 0.04, 0, RD, 0.5); pb(0.24, 0.1 + 0.04 * bt.bob, 0, RD, 0.4); pb(-0.24, 0.1, 0, RD, 0.4); // the hull: a low red crescent, bow lifting
        pb(0.04 * bt.lean, 0.3, 0.02, SL, 0.34); pb(0.07 * bt.lean, 0.5, 0.02, SL, 0.24); pb(0.1 * bt.lean, 0.66, 0.02, [1, 0.94, 0.55], 0.14); // the sail: a yellow triangle narrowing upward
        pb(-0.5 - 0.2 * bt.wake, -0.02, 0.04, [1, 1, 1], 0.3 + 0.2 * bt.wake, 0.6 * (1 - bt.wake)); pb(-0.75 - 0.3 * bt.wake, -0.02, -0.04, [1, 1, 1], 0.24 + 0.2 * bt.wake, 0.45 * (1 - bt.wake)); // the wake spreading and fading
      }
    }
    // ---- pass 52: a rare chain of four soap bubbles floats up off the fountain's top by day (not in rain): each swells, drifts out over the basin and pops in a spreading ring; a white glint on each (none on lite). Reduced motion: four bubbles, still
    {
            if (gate(bubOn, BUB_DOTS)) {
        const TINT = [[1, 0.42, 0.72], [0.3, 0.66, 1], [0.68, 0.46, 1], [0.35, 0.95, 0.66]];
        for (let q = 0; q < 4; q++) {
          const bb = bubbleAt(clock, q, still);
          if (!bb.vis) { hide(j++); hide(j++); continue; }
          put(j++, bb.x, bb.y, bb.z, TINT[q], 0.85 * bb.a, bb.s * 1.7);
          if (lite || bb.a < 0.5) hide(j++); else put(j++, bb.x - 0.1 * bb.s, bb.y + 0.13 * bb.s, bb.z + 0.15 * bb.s, [0.97, 0.97, 1], 0.9, bb.s * 0.4); // the glint
        }
      }
    }
    // ---- pass 53: a rare folded paper plane is thrown across the south lawn by day (not in rain or with her close): swoops, banks, lands on its belly, rests and fades (reduced motion: resting on the lawn)
    {
      const PL = PLANE, pl = planeAt(clock, still), near = nearC(PL.x1, PL.z, 3), a = 0.97 * pl.a;
      if (gate(planeOn && !near, PLANE_DOTS, a)) {
        const m = 2.8, pf = fr(pl.x, pl.y + LIFT.ground, pl.z, m, m * 1.6, a, pl.pitch), sp = 0.24 - 0.05 * Math.abs(pl.bank), WH = [0.96, 0.97, 1], NV = [0.12, 0.2, 0.55];
        pf(0.26, 0, 0, WH, 0.11); pf(-0.02, 0.03, 0, WH, 0.17); pf(-0.14, 0.09 + 0.1 * pl.bank, sp, WH, 0.17); pf(-0.14, 0.09 - 0.1 * pl.bank, -sp, WH, 0.17); // the white folded triangle: nose, body, two wings raised in a V (a wing dips in a bank)
        pf(0.12, 0.05, 0, NV, 0.06); pf(-0.06, 0.07, 0, NV, 0.06); // the darker fold down its centre
        put(j++, pl.x, LIFT.ground, pl.z, [0.15, 0.3, 0.15], 0.22 * a * (pl.air ? 0.6 : 1), 0.36 * m); // its shadow on the grass
        if (pl.air) pf(-0.45, 0, 0, WH, 0.2, 0.4 * a); else hide(j++); // a faint swish behind it in flight
      }
    }
    // ---- pass 55: a rare kite flies over the south lawn by day (not in rain or with her close) on a string from a peg: a red and yellow diamond that leans and sways, four tail bows streaming below (reduced motion: hanging steady)
    {
      const K = KITE, ka = kiteAt(clock, still), a = 0.97 * ka.a, RD = [0.92, 0.14, 0.12], YL = [1, 0.8, 0.1], BL = [0.15, 0.4, 0.9], WH = [1, 0.97, 0.9], SP = [0.42, 0.28, 0.16];
      if (gate(kiteOn && !nearC(K.px, K.pz, 3), KITE_DOTS, a)) {
        const cs = Math.cos(ka.tilt), sn = Math.sin(ka.tilt), kd = (/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number[]} */ col, /** @type {number} */ sz) => put(j++, ka.x + dx * cs - dy * sn, ka.y + dx * sn + dy * cs, ka.z, col, a, sz), hw = K.hw, hh = K.hh;
        const cy = 0.1; // the diamond is centred on cy: spar ends and sail dots sit symmetrically about it
        for (const [dx, dy] of [[0, hh], [0, -hh], [-hw, 0], [hw, 0]]) kd(dx, cy + dy, SP, 0.6); // the frame's four ends (brown spars)
        for (const [fx, fy] of [[0, 0.6], [-0.4, 0.3], [0.4, 0.3], [-0.7, 0], [0.7, 0], [-0.4, -0.3], [0.4, -0.3], [0, -0.6]]) kd(fx * hw, cy + fy * hh, (fy > 0) === (fx < 0) ? RD : YL, 1.3); // the sail: eight dots inside the diamond, red and yellow in a check
        kd(0, cy, WH, 0.7); // the cross-spars' knot
        for (let q = 0; q < 4; q++) { const d = hh + 0.35 + 0.42 * q - cy; put(j++, ka.x + sn * d + 0.2 * (q + 1) * ka.sway * 0.8, ka.y + cy - cs * d, ka.z, q % 2 ? RD : BL, a, 0.55); } // the tail bows, hanging from the diamond's foot
        for (let q = 1; q <= 6; q++) { const k = q / 7; put(j++, K.px + (ka.x - K.px) * k, 0.2 + (ka.y + cy - hh - 0.2) * k - 0.35 * Math.sin(k * Math.PI), K.pz + (ka.z - K.pz) * k, SP, 0.8 * a, 0.4); } // the string, sagging a little between the peg and the kite
      }
    }
    // ---- pass 56: a rare slug crawls east across the south lawn by day (gone with her close): a brown-orange body with a bigger head, two feelers up, a silver trail behind (reduced motion: resting a third of the way along)
    {
      const sg = slugAt(clock, still), BR = [0.5, 0.26, 0.1], DK = [0.2, 0.12, 0.06], SV = [0.85, 0.9, 0.95];
      if (gate(slugOn && !nearC(sg.x, sg.z, 2), SLUG_DOTS, 1)) {
        const y = LIFT.ground + 0.04;
        put(j++, sg.x, y, sg.z, BR, 1, 0.5); put(j++, sg.x - 0.1, y, sg.z, BR, 1, 0.42); put(j++, sg.x - 0.2, y, sg.z, BR, 1, 0.32); // head, body, tail tapering behind
        put(j++, sg.x + 0.07, y + 0.06, sg.z - 0.04, DK, 1, 0.12); put(j++, sg.x + 0.07, y + 0.06, sg.z + 0.04, DK, 1, 0.12); // the feelers
        put(j++, sg.x - 0.3, y - 0.02, sg.z, SV, 0.55, 0.22); put(j++, sg.x - 0.42, y - 0.02, sg.z, SV, 0.35, 0.18); // the silver trail
      }
    }
    for (; j < j0 + LIVING_COUNT; j++) hide(j);
    return j - j0;
  }
  return { state: st, dots, count: LIVING_COUNT };
}
