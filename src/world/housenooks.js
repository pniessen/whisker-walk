// =============================================================================
// THE OLD HOUSE: BEAUTY PASS 13 (2026-11-28), LITTLE NOOKS. No mesh, triangle, light, caster, Points object or texture of its own (the house mesh row stays 319): the looks are FIXED slots of the voice's one
// pooled, normal-blend Points (housevoice.js `nooks`, moved here each frame), and the few sounds go through the game's own audio object by optional calls. Five small things she can find, none of them in a
// pass before this:
//   * THE FISH TANK (living room): a bright fish swims along the glass and comes to the front of the tank when she stands near it (a gold one keeps its own course), with a stream of bubbles rising.
//   * THE BATHROOM: soap bubbles float up from the bath, pale and shimmering, and pop with a tiny pip when she is near.
//   * THE BOOKWORM (library): now and then a green worm with white eyes wriggles out along the top of the north bookcase and goes back in.
//   * A PAPER PLANE (hall; about one day in three, the first time she has been in the hall a moment): a plane glides in from the far end, swoops, and lands on the red rug, where it lies a while.
//   * A SHY FRIEND (cellar; about two days in five, when she has been in the cellar a moment): a small grey face with two green eyes peeks over the barrels, blinks twice, with one soft mew, and ducks away.
// PASS 14 (2026-11-28) adds five more small lives to the same run of slots, and the paper plane is drawn about twice as large (it read small):
//   * A RUBBER DUCK bobs in the bath among the bubbles (it squeaks, tiny, when she comes up to the tub);
//   * A LADYBIRD walks a slow loop on the kitchen table and stops still while she is close;
//   * A BUTTERFLY drifts through the solarium by day (the hour comes from the walk's own clock) and rests a while on the side table;
//   * A JAR OF FIREFLIES glows on the cellar's crates, three lights pulsing;
//   * A RAINBOW (rare: about one day in five, by day, the first time she has been in the hall a moment) is thrown on the hall floor by the window's glass for a few seconds, with a tiny pip.
// PASS 15 (2026-11-28) goes to the rooms she rarely sees, five more small things in the same run of slots:
//   * A SLEEPING BAT (attic; rare, about three days in ten): it hangs from a rafter, and now and then stretches both wings wide, with two red eyes, and folds up again;
//   * A DRIP (cellar): a drop swells on a pipe, falls, and rings out on the floor with one tiny tick when she is near;
//   * A SNAIL (the kitchen's far counter, by the pantry corner): a slow snail with a brown-red shell creeps along the counter and draws its eye stalks in when she comes close;
//   * A BOUNCING BALL (the main stairs; rare, about one day in five, after a moment in the hall): a red ball bounces down the steps with small ticks and rolls out onto the hall floor, where it rests;
//   * A MARBLE (hall closet; rare, about one day in four, after a longer moment in the hall): a blue marble rolls out of the closet's door and stops, a white glint turning on it.
// PASS 16 (2026-11-28) enlarges the cellar's drip and the kitchen snail about 1.5x, gives the bat a clearer wing silhouette (a scalloped arm of three blobs a side, tips drooping) and adds four more:
//   * A HUMMINGBIRD (solarium, by day; the hour comes from the walk's own clock) hovers at the corner plant, wings a blur, darts to the bird bath and hovers there, and back;
//   * A FROG (bath; rare, about three days in ten, after a moment in the bath) hops in four hops across the bath mat, eyes up, a tiny pip at each landing, and sits a while;
//   * A CHERRY PIE (the kitchen's counter by the sink) cools with three wisps of steam curling up;
//   * A DUST BUNNY (hall; rare, about one day in five, after a longer moment in the hall) skitters across the hall's north end in small hops, stops to look with two black eyes, and goes on into the shadows.
// // PASS 17 (2026-11-28) draws the pass-16 cherry pie, kitchen snail and dust bunny about 1.5x larger with a clearer shape (the pie: a silver tin, a gold crust and a lattice of gold dots over the cherries; the snail: a swirled shell, a body and tail and two eye stalks; the bunny: two long ears), and adds three more:
//   * A BEE (solarium, by day; the hour comes from the walk's own clock) loops a buzzing figure-eight around the side flowers, wings a blur, yellow and black;
//   * A PAPER BOAT (the bath) drifts across the water with a white sail and a red hull, rocking a little;
//   * A RED BALLOON (rare: about one day in six, after a longer moment in the hall) floats up from the hall rug to the ceiling with its string trailing, drifts a while, with one tiny pip, and fades.
// PASS 18 (2026-11-29) goes to the library, attic, cellar and bedroom, four more small things with a clear silhouette (all drawn with the crisp round cell):
//   * AN OWL (library; on the north bookcase's top beside the bookworm) with ear tufts, cream belly, two yellow eyes that follow her and blink, a beak, and one tiny hoot as she comes close; asleep (eyes shut) through the middle of the day (the hour comes from the walk's own clock);
//   * A SPINNING TOP (attic; rare, about one day in four, after a moment in the attic) spins across the rug in a widening wobble, red and white bands flashing, and tips over with one tiny tick, lying a while;
//   * A CRICKET (cellar floor) sits, then hops to a new spot every few seconds on long hind legs, feelers twitching, with a small chirp every third hop when she is near;
//   * A PINWHEEL (bedroom; in a cup on the bedside table) with four coloured vanes that spins faster when she comes up to it.
// PASS 40 (2026-11-29): a lava lamp on the kids' desk's east end (a dark base and cap, a glowing violet column, three warm orange blobs that rise and sink at their own slow paces): whenever she is in the kids' room; the blobs hang still at three heights under reduced motion (the same at every hour and date), none on the lite rung, no sound.
// PASS 19 (2026-11-29) is a trim (one hall test, one fade and one rare-moment timer shared; one row helper for the plan; one slot picker) plus two small things: a moth round the cellar firefly jar (tawny wings beat), and a cream feather that falls from the owl's perch every so often; the feather is not drawn under reduced motion, the moth stands still.
// PASS 20 (2026-11-29) goes to the pantry, the upstairs landing and the front door mat, three rare moments with a clear silhouette (all drawn with the crisp round cell, no sound but one tiny peep each):
//   * AN EGG (kitchen; on the pantry cupboard's top; rare, about two days in nine, after a moment in the kitchen) wobbles, cracks, and a yellow chick climbs out of the shells, peeps, hops twice along the top and blinks;
//   * A BALL OF YARN (upstairs landing, beyond the stair's head; rare, about one day in four, after a moment there) rolls along the floor and unwinds a thread of pink dots, and lies still;
//   * A LETTER (hall; by day; rare, about one day in five, after a moment in the hall) flutters in at the front door and lands on the doormat with a red seal, with one tiny pip.
// None is drawn under reduced motion (all the same at every hour and date) or on the lite rung.
// PASS 21 (2026-11-29) draws the pass-20 egg with a dark rim and the yarn about 1.4x larger, and adds three rare moments in rooms the passes left out (the same crisp cell, one tiny pip at most):
//   * MUSIC NOTES (parlour; rare, about one day in four, after a moment there) float up from the piano, three coloured quavers swaying away from the keys;
//   * A TOWER OF BLOCKS (kids' room; rare, about one day in five, after a moment there) stands up four blocks high, sways, and tumbles over (no sound), the blocks lying about the floor;
//   * A SEEDLING (solarium; rare, about one day in five, after a moment there) pushes up from the floor beside the corner plant and opens a red flower, which stays a while.
// None is drawn under reduced motion (all the same at every hour and date) or on the lite rung.
// PASS 22 (2026-11-29) squares the block tower (the voice's atlas has a crisp bevelled square cell and a crisp star cell beside the round ones; blocks, toast, the toaster and the boots are drawn square, the mobile's stars as stars)
// and adds three more, a rare moment each in the kitchen and the hall and one small ambient thing in the kids' room:
//   * TOAST (kitchen counter beside the range; rare, about one day in five, after a moment in the kitchen): a silver toaster, two slices pop up with one tiny pip, steam curls up;
//   * BOOTS AND A MOUSE (hall by the front door; rare, about one day in five, after a moment in the hall): a pair of green boots, a mouse looks out of one, blinks, squeaks once and ducks back in;
//   * A STAR MOBILE (kids' room, over the bed): three stars swing slowly from a wooden hub; one still picture under reduced motion, none on the lite rung.
// The toast and the boots are not drawn under reduced motion (all the same at every hour and date) or on the lite rung.
// PASS 23 (2026-11-29) tints the toast's steam a soft grey-blue (it was faint on white tiles) and adds three rare moments and one small ambient thing, in rooms of the plan the passes left out:
//   * A JACK-IN-THE-BOX (kids' room desk; rare, about one day in five, after a moment there): a clown head on a zigzag spring pops up with one tiny pip, wobbles and sinks back;
//   * A TRUNK OF TREASURE (attic trunk; rare, about one day in five, after a moment there): the lid lifts, a gold glow, three gold stars rise from it and hang;
//   * A DREAM (bedroom bed; rare, about one day in five, after a moment there): three small bubbles climb, then a cloud with a gold star in it, with one tiny pip;
//   * A TEACUP (parlour side table): a cup on its saucer with two wisps of soft grey-blue steam; still under reduced motion, none on the lite rung.
// The jack, the trunk and the dream are not drawn under reduced motion (all the same at every hour and date) or on the lite rung.
// PASS 24 (2026-11-29) draws the attic trunk's lid as a hinged lid (four dots, a parallelogram swinging up on its back edge), the teacup 1.4x larger, and adds two rare moments and one small ambient thing:
//   * A SHOOTING STAR (attic; rare, about one day in five, after a moment there) falls across the round window with a tail of three fading dots, with one tiny pip;
//   * A BIRTHDAY CAKE (kitchen table; rare, about one day in five, after a moment there): a pink two-tier cake with three flickering candles, which go out one by one with one tiny pip and a curl of smoke;
//   * A TINY SHIP sails round the library's globe (a red hull, a white sail, a wake); it stands still under reduced motion and is not drawn on the lite rung.
// The star and the cake are not drawn under reduced motion (all the same at every hour and date) or on the lite rung.
// PASS 25 (2026-11-29) adds a rare moment in the parlour and a small ambient thing in the living room, in rooms the passes left out:
//   * A WIND-UP ROBOT (parlour; rare, about one day in five, after a moment there): a little tin robot with a turning key and two bright eyes walks across the floor in front of the piano's rug, slows as it winds down and stops, with one tiny pip;
//   * A CANDLE (living room; the coffee table): a candle in an amber glass, its flame flickering and a thread of smoke rising; the flame stands still (no smoke) under reduced motion, and the lite rung keeps the glass and the flame only.
// The robot is not drawn under reduced motion (all the same at every hour and date) or on the lite rung.
// PASS 26 (2026-11-29) adds a rare moment in the library and a small ambient thing in the bedroom, in rooms the passes left out:
//   * A FLYING BOOK (library; rare, about one day in five, after a moment there): the red book on the desk opens its white pages like wings, lifts, flaps once round the room trailing two gold sparks, and settles back on the desk, with one tiny pip;
//   * A SNOW GLOBE (bedroom; on the chest of drawers): a glass dome over a tiny cream house, three flakes drifting down; still under reduced motion, a bare house and dome on the lite rung.
// The book is not drawn under reduced motion (all the same at every hour and date) or on the lite rung.
// PASS 27 (2026-11-29) redraws the book's resting pose (a dark spine down its left, a cream page strip with three tan edge lines under the cover, a gold cross on the cover; the wings and sparks of its flight are the same) and adds one small ambient thing in the kids' room:
//   * A TEDDY BEAR (kids' room; sitting on the bed's pillow, a red bow at its neck): it sways a little, turns its head to look at her when she is near, and blinks now and then; still with eyes open under reduced motion (the same at every hour and date), none on the lite rung.
// PASS 28 (2026-11-29) adds two small ambient things in rooms with little in them:
//   * A TOY TRAIN (kids' room; on the green rug): a red engine with a dark chimney, its blue cab and two coloured wagons run a slow oval round the rug, two puffs of grey-blue steam rising from the chimney; still on the rug with no steam under reduced motion (the same at every hour and date), none on the lite rung;
//   * A BALL OF WOOL (living room; on the floor by the knitting basket): a mauve ball with a lighter band rocks a little, its strand curving up to the basket's rim, a small teal ball beside it; the same still picture under reduced motion, none on the lite rung.
// PASS 29 (2026-11-29) adds one small ambient thing in the solarium, where only flyers and a flower lived:
//   * PASS 30 (2026-11-29): the kitchen range's white enamel kettle comes alive: its lid cap hops and rattles for a moment every six seconds while two wisps leave the spout and one the lid (they thicken as it rattles); the lid sits still and the wisps hang still under reduced motion (the same at every hour and date), none on the lite rung. The toy train's blocks are 25% smaller and sit on the rug.
//   * A CATERPILLAR (solarium; on the side table's top): a yellow-and-green striped caterpillar with an orange head and two feelers inches round the table's top near the rim, humping its back as it goes; it stands straight and still under reduced motion (the same at every hour and date), none on the lite rung.
//   * PASS 31 (2026-11-29): a little tin drummer on the attic floor beside the toybox (a red coat, a dark tall hat, a blue drum, two gold sticks): every nine seconds he beats his drum for four, the sticks flicking in turn and his head nodding; he stands with his sticks up and still under reduced motion (the same at every hour and date), none on the lite rung, no sound.
//   * PASS 32 (2026-11-29): a little plum garden spider on the cellar's left jar shelf: every fourteen seconds she lets herself down a silk thread (two pale dots) from the shelf's top to hang among the jars, swaying, then climbs back up and rests at the top; she hangs half way, still, under reduced motion (the same at every hour and date), none on the lite rung, no sound.
//   * PASS 33 (2026-11-29): a little brown wren on the parlour's mantel beside the clock (cream breast, a cocked tail, a small beak): she sits, pecks twice at the wood, then hops across to the other side of the clock every eleven seconds, turning round to face back; she sits still facing the clock's right under reduced motion (the same at every hour and date), none on the lite rung, no sound.
//   * PASS 34 (2026-11-29): a little red alarm clock on the bedroom chest's lid (a pale face with one hand, two gold bells, a hammer between them): every thirteen seconds it rings for four, shaking on its feet, the bells swinging out and the hammer flicking between them; it stands still with the hand at twelve under reduced motion (the same at every hour and date), none on the lite rung, no sound.
//   * PASS 35 (2026-11-29): a little wooden metronome on the parlour piano's lid (a stepped mahogany case, a brass cap, a dark rod with a gold weight): the rod swings to and fro, one beat every 1.3 seconds, whenever she is in the parlour; it stands upright and still under reduced motion (the same at every hour and date), none on the lite rung, no sound. Pass 34's clock bells are brighter and each has a dark rim.
//   * PASS 36 (2026-11-29): a little brass hourglass on the hall settle's cushion (two gold caps, two pale glass bulbs, amber sand): the sand runs from the upper bulb to the lower in thirteen seconds with a thin stream of grains at the neck, then it turns over end for end and runs again, whenever she is in the hall; it stands upright with the sand half run, still, under reduced motion (the same at every hour and date), none on the lite rung, no sound. Pass 36 also trims dead constants and the repeated runs of identical rows.
//   * PASS 37 (2026-11-29): a little Newton's cradle on the library desk's west end (a wooden base, a gold frame, five silver balls on strings): the end balls swing out and back in turn, one swing every 1.7 seconds, whenever she is in the library; it stands with the left ball lifted and still under reduced motion (the same at every hour and date), none on the lite rung, no sound.
//   * PASS 39 (2026-11-29): the hamster is about 1.5 times larger with a pale belly and a pink nose, in a larger wheel set a little higher so the shelf lip no longer hides it; same motion, none on lite.
//   * PASS 38 (2026-11-29): a little golden hamster runs in a silver wheel on the hall console's low shelf (a wooden tray, a ring of eight silver dots that turns, a tan body, head, pink ear and two pink feet that patter): nine seconds of running, the wheel spinning up and winding down, then five seconds sitting up while the wheel coasts to a stop, whenever she is in the hall; it sits still beside a still wheel under reduced motion (the same at every hour and date), none on the lite rung, no sound.
// The shared state of the rare moments is made in one loop and the ambient things' "on while she is near" lines are one table (AMB).
// Under reduced motion no bat, ball or marble, the drop hangs still without rings, and the snail stands still; all the same at every hour and date. Under reduced motion also no frog or dust bunny, and the hummingbird hovers still at its plant (the same at every hour), the pie's steam stands still. Under reduced motion the duck, ladybird, butterfly and jar stand still (the same at every hour) and there is no rainbow. Under reduced motion also the owl sits eyes open looking ahead (the same at every hour), the cricket sits, the pinwheel stands still and there is no spinning top.
// Reduced motion: everything stands still (the fish and the bubbles at one pose, the worm half out, no plane, no friend): one picture at every hour and on every date. Lite: fewer slots. Bare rung: the pool's
// Points are hidden in one place (render/baregate.js) and the house life does not make this at all. Pure numbers from the date (hash01), no random draw, no clock read here (the day's key comes in).
// Sounds: optional-safe `peep` calls on the audio object (never playTune: the hall clock's strike owns that, and a co-walk counts its tunes), silent while it is muted, one event at most every 0.6 s across all of them and each quiet. Nothing is allocated per frame and nothing grows; the slots are
// the voice's, disposed with it.
// =============================================================================
import { hash01 } from './builder.js';
import { HOUSE_LEVELS, WALL_H } from './houseplan.js';

const lvl = (/** @type {string} */ id) => HOUSE_LEVELS.find((/** @type {{ id: string, y: number }} */ l) => l.id === id).y;
const CELLAR = lvl('cellar'), UP = lvl('upstairs'), ATTIC = lvl('attic');
const SALT = 0x6b13;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;
const frac = (/** @type {number} */ v) => v - Math.floor(v);

export const NOOKS = Object.freeze({
  tank: Object.freeze({ x: 18.0, z: 11.675, y: 0, glass: 11.41, half: 0.42, near: 3.4, reach: 9 }), // the front glass of the living room's tank, 1.2 m wide (housewingplan 'living-tank')
  bath: Object.freeze({ x: 38.95, z: -1.4, y: UP, reach: 7, near: 3.6 }), // the claw-foot bath's middle
  worm: Object.freeze({ x: -12.95, z: 2.88, y: 2.31, reach: 8, cycle: 38, out: 15, len: 16 }), // the top of the library's north bookcase (library-books-n1, 2.25 m)
  plane: Object.freeze({ chance: 0.33, wait: 2, len: 6.5, rest: 9, fade: 2, hall: Object.freeze({ minX: -4, maxX: 4, minZ: 2, maxZ: 12 }) }),
  friend: Object.freeze({ chance: 0.4, wait: 2, len: 10, x: 24.4, z: -0.82, top: CELLAR + 0.95, reach: 6.5 }), // the cellar's barrels, 0.95 m
  lady: Object.freeze({ x: 9, z: -3.2, y: 0.8, reach: 7, near: 1.6 }), // the kitchen table's top (kitchen-table, 0.76 m)
  fly: Object.freeze({ x: 26, z: 7, y: 1.3, rx: 2.2, rz: 2, reach: 9, rest: Object.freeze({ x: 25.1, z: 9.9, y: 0.7 }), cycle: 70, from: 7, to: 18 }), // the solarium; it rests on the side table
  jar: Object.freeze({ x: 28.95, z: -0.85, y: CELLAR + 1.3, reach: 9 }), // on the cellar's crates (1.25 m)
  rain: Object.freeze({ chance: 0.2, wait: 3, len: 16, fade: 3, x0: 0.4, x1: 2.9, z: 8.6, from: 9, to: 16 }), // the hall floor under the south window
  bat: Object.freeze({ chance: 0.3, x: -19.2, z: -11.2, hang: 1.45, reach: 8, cycle: 26, at: 6, len: 4 }), // the main attic's rafter
  drip: Object.freeze({ x: 22.4, z: -8.6, top: 1.9, reach: 8, cycle: 5.5 }), // under a cellar pipe
  snail: Object.freeze({ x: 10.9, z: -7.55, y: 0.94, span: 0.4, reach: 6, near: 2.2 }), // the kitchen's far counter (kitchen-counter-b, 0.92 m)
  ball: Object.freeze({ chance: 0.2, wait: 3, len: 5.5, rest: 6, fade: 2, z0: -6.4, z1: 2, rise: 2.4, end: 4.3 }), // the main stair's top to the hall
  marble: Object.freeze({ chance: 0.25, wait: 5, len: 3.5, rest: 8, fade: 2, x0: -3.6, x1: -1.0, z: 3.4 }), // out of the hall closet's door
  hummer: Object.freeze({ x: 28.6, y: 1.35, z: 10.7, bx: 27.6, by: 1.05, bz: 10.1, reach: 9, cycle: 9, from: 8, to: 18 }), // the solarium's corner plant (1.35 m) and its bird bath (0.9 m)
  frog: Object.freeze({ chance: 0.3, wait: 3, len: 8, rest: 7, fade: 2, hops: 4, x0: 39.7, x1: 42.3, z: 0.4 }), // across the bath mat
  pie: Object.freeze({ x: 7.45, z: -7.55, y: 0.94, reach: 6 }), // the kitchen's counter by the sink (kitchen-counter-a, 0.92 m)
  bee: Object.freeze({ x: 25.6, y: 1.0, z: 8.4, rx: 0.65, rz: 0.4, reach: 9, from: 8, to: 18 }), // beside the solarium's side table
  boat: Object.freeze({ dx: -0.22, dz: 0.34 }), // across the bath, beside the duck's course
  balloon: Object.freeze({ chance: 0.17, wait: 6, len: 12, rest: 14, fade: 2, x: 1.2, z: 7.4, rise: 8 }), // up from the hall rug
  bunny: Object.freeze({ chance: 0.2, wait: 8, len: 8, fade: 1.2, x0: 3.4, x1: -3.2, z: 4.6 }), // along the hall's north end, in front of the stairs' foot
  owl: Object.freeze({ x: -11.6, z: 2.88, y: 2.31, reach: 8, near: 3, from: 9, to: 16 }), // beside the bookworm on the library's north bookcase top (2.25 m)
  top: Object.freeze({ chance: 0.23, wait: 4, len: 10, rest: 6, fade: 2, x: -19.5, z: -12.2, reach: 7 }), // on the attic rug
  cricket: Object.freeze({ x: 24.2, z: -4.9, w: 3, d: 0.7, reach: 7, near: 3.2, cycle: 2.7 }), // the cellar floor
  moth: Object.freeze({ r: 0.34, up: 0.22 }), // a moth round the cellar's firefly jar (the jar's own place)
  feather: Object.freeze({ cycle: 19, fall: 6.5 }), // from the owl's perch to the library floor, now and then
  egg: Object.freeze({ chance: 0.22, wait: 3, len: 9, rest: 8, fade: 2, hatch: 4.2, x: 13.65, z: -1.6, y: 2.12, reach: 6, near: 4.5 }), // the pantry cupboard's top (kitchen-pantry, 2.0 m)
  yarn: Object.freeze({ chance: 0.25, wait: 3, len: 7, rest: 9, fade: 2, x: -0.9, z0: -7.0, z1: -9.8, reach: 7, near: 4.5 }), // along the upstairs landing's floor past the stair's head
  letter: Object.freeze({ chance: 0.2, wait: 4, len: 3.5, rest: 12, fade: 2, x: 0.2, z: 11.5, z0: 11.9, from: 8, to: 17 }), // from the front door onto the hall mat
  note: Object.freeze({ chance: 0.25, wait: 3, len: 8, rest: 0.5, fade: 1, x: 8.7, y: 1.0, z: 10.5, near: 6 }), // up from the parlour piano (the keys are at z 11, 0.75 m)
  tower: Object.freeze({ chance: 0.2, wait: 3, len: 8, rest: 9, fade: 2, x: 44.6, z: 4.0, topple: 3.2, near: 5.5 }), // the kids' room floor beside the fort
  bloom: Object.freeze({ chance: 0.2, wait: 3, len: 11, rest: 12, fade: 2, x: 26.6, z: 9.0, near: 5.5 }), // the solarium floor by the corner plant
  toast: Object.freeze({ chance: 0.2, wait: 3, len: 8, rest: 5, fade: 2, x: 8.4, z: -7.6, y: 0.94, pop: 2, near: 4.5 }), // the kitchen counter beside the range (kitchen-counter-a, 0.92 m)
  boot: Object.freeze({ chance: 0.2, wait: 4, len: 9, rest: 4, fade: 2, x: -2.7, z: 11.3, up: 1, down: 6 }), // beside the front door, inside the hall
  jack: Object.freeze({ chance: 0.2, wait: 3, len: 7, rest: 3, fade: 1.5, x: 40.1, y: UP + 0.8, z: 11.45, pop: 1.5, near: 4.5 }), // on the kids' desk (kids-desk, 0.8 m)
  trunk: Object.freeze({ chance: 0.2, wait: 3, len: 8, rest: 4, fade: 2, x: -19.8, y: ATTIC + 0.62, z: -15.45, open: 1.2, near: 4.5 }), // the attic trunk (attic-trunk, 0.62 m)
  dream: Object.freeze({ chance: 0.2, wait: 4, len: 9, rest: 3, fade: 2, x: 0.85, y: UP + 1.3, z: -12, near: 4.5 }), // above the bedroom's bed
  meteor: Object.freeze({ chance: 0.2, wait: 3, len: 3.5, rest: 0.5, fade: 1, x: -23.8, y: ATTIC + 1.7, z: -11, fall: 1, near: 4.5 }), // across the attic's round window (west wall, z -11)
  cake: Object.freeze({ chance: 0.2, wait: 3, len: 9, rest: 3, fade: 2, x: 9.0, y: 0.76, z: -3.2, blow: 4.5, near: 5.5 }), // the kitchen table (0.76 m)
  globe: Object.freeze({ x: -5.2, y: 0.78, z: 10.9, r: 0.46, reach: 6 }), // round the library's globe (1.0 m)
  robot: Object.freeze({ chance: 0.2, wait: 3, len: 6.4, rest: 3.5, fade: 2, start: 0.9, walk: 5.5, x0: 5.4, x1: 9.2, z: 4.3, near: 5.5 }), // across the parlour floor (the rug is at x 10-12.4, z 5.4-8.6)
  book: Object.freeze({ chance: 0.2, wait: 3, len: 9, rest: 3.5, fade: 2, lift: 0.6, cx: -9, cz: 7.9, r: 3.6, y: 0.9, near: 6.5 }), // round the library from the desk (library-desk, 0.8 m)
  teddy: Object.freeze({ x: 43.2, y: UP + 0.52, z: 11.3, reach: 7 }), // the kids' bed's pillow (kids-bed, 0.5 m)
  train: Object.freeze({ x: 43.0, y: UP + 0.08, z: 7.0, rx: 1.22, rz: 0.92, lap: 22, reach: 7 }), // round the kids' green rug (kids-rug 43, 7)
  knit: Object.freeze({ x: 15.85, y: 0.0, z: 5.45, rim: 15.4, rimY: 0.4, reach: 6.5 }), // the floor beside the living room's basket (living-basket 15.2, 5.2, 0.4 m)
  sold: Object.freeze({ x: -16.9, y: ATTIC + 0.01, z: -15.45, reach: 6.5, near: 3.4, cycle: 9, beat: 4 }), // a toy drummer on the attic floor beside the toybox (attic-toybox -17.6, -15.65)
  wren: Object.freeze({ x: 13.68, y: 1.3, z: 7.37, gap: 0.34, reach: 6.5, near: 3.4, cycle: 11 }), // the parlour's mantel top (parlour-fire 13.5, 7.0, mantel 1.3 m, 0.44 m deep from the east wall; the clock at its middle, the rose vase 0.45 to one side, a candlestick 0.7 to the other)
  met: Object.freeze({ x: 8.35, y: 1.08, z: 11.5, reach: 6.5, beat: 1.3, swing: 0.45 }), // the parlour piano's lid (parlour-piano 8.7, 11.6, case top 1.08 m, 1.5 m wide, 0.6 m deep; the notes rise from its middle)
  crad: Object.freeze({ x: -9.42, y: 0.8, z: 11.38, reach: 6.5, beat: 1.7, arc: 0.9, hang: 0.13, gap: 0.075 }), // the library desk's top (library-desk -9.0, 11.55, 0.8 m, 1.4 m wide: west end, front half: clear of the red and navy books at the back and of the blue knock-over book at -8.65)
  ham: Object.freeze({ x: -3.71, y: 0.17, z: 4.2, r: 0.17, reach: 6.5, cycle: 14, run: 9, turns: 7 }), // the hall console's low shelf (hall-console -3.71, 4.2, 0.8 m, 1.2 m long north to south; the shelf top is 0.17 m: its tabletop holds the flowerpot, books, candle and vase)
  hg: Object.freeze({ x: 3.78, y: 0.48, z: 10.0, reach: 6.5, cycle: 16, run: 13, flip: 1.4 }), // the hall settle's cushion (hall-bench 3.69, 9.6, seat 0.48 m, 1.4 m long north to south): at its south end, against the arm
  lamp: Object.freeze({ x: 41.0, y: UP + 0.8, z: 11.72, reach: 6.5, lift: 0.14 }), // the kids' desk's east end (kids-desk 40.4, 11.55, 0.8 m, 1.4 m wide; the jack-in-the-box is at 40.1): a lava lamp
  clk: Object.freeze({ x: -4.0, y: UP + 0.6, z: -14.25, reach: 6.5, near: 3.4, cycle: 13, ring: 4 }), // the bedroom chest's lid (bedroom-chest -4.2, -14.25, 0.6 m, 0.8 m wide): at its east end
  spid: Object.freeze({ x: 23.2, y: CELLAR + 1.86, z: -9.4, drop: 0.78, reach: 6.5, near: 3.4, cycle: 14 }), // the cellar's left jar shelf (cellar-shelf-a 23.2, -9.68, 1.9 m tall): she hangs from its top edge
  kettle: Object.freeze({ x: 9.53, y: 1.1, z: -7.58, spout: 9.92, reach: 6.5 }), // the range's white enamel kettle (kitchen-range 9.25, -7.6; houseparts range(): right ring +0.28, lid knob top 1.03 m, spout tip +0.4)
  larva: Object.freeze({ x: 25.1, y: 0.62, z: 9.9, r: 0.17, lap: 30, reach: 6.5 }), // round the solarium's side table's top (solarium-table 25.1, 9.9, 0.62 m, 0.5 m across)
  snow: Object.freeze({ x: -1.0, y: UP + 0.95, z: -15.5, reach: 6.5 }), // the bedroom's chest of drawers (bedroom-drawers, 0.95 m)
  candle: Object.freeze({ x: 18.25, y: 0.42, z: 6.1, reach: 6.5 }), // the living room's coffee table (living-coffee, 0.42 m)
  cup: Object.freeze({ x: 10.5, y: 0.62, z: 7.0, reach: 6 }), // the parlour's side table (0.62 m)
  mobile: Object.freeze({ x: 43.2, y: UP + 1.55, z: 10.9, reach: 7 }), // over the kids' bed (kids-bed, 0.5 m)
  pin: Object.freeze({ x: 1.62, z: -13.25, y: UP + 0.62, reach: 7, near: 2.6 }), // in a cup on the bedside table (0.62 m)
  fade: 1.5, spacing: 0.6,
});
const near = (/** @type {{ x: number, y: number, z: number } | null | undefined} */ c, /** @type {number} */ y0, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => !!c && Number.isFinite(c.y) && Math.abs(c.y - y0) < 1.7 && Math.hypot(c.x - x, c.z - z) < r;

// kinds drawn with the voice's crisp round cell (pass 17: they have a clear shape); the rest stay soft
// the shapes: 1 crisp round, 2 crisp bevelled square, 3 crisp star (pass 22; the voice's atlas cells)
const SQUARE = /^(cradBase|hamBase|hgCap|lamp(Base|Cap)|met(Base|Body)|sold(Body|Drum|Hat)|train(Boiler|Cab|Car)|jackBox|trunkFlap|cake(Base|Top)|globeShip|robot(Body|Head|Foot)|candleJar|book(Cover|Spine)|snow(Base|House)|block|toastSlice|toasterBody|bootLeg|bootToe)/, STAR = /^(bookSpark|mobStar|trunkCoin|dreamStar|meteorHead)/;
const HARD = /^(meteorTail|cake(Plate|Flame)|globeSail|robot(Eye|Key|Ant)|candle(Wax|Flame)|book(Page|Mark|Line)|snowFlake|teddy|sold(Head|Stick)|spid|wren|clk|crad(Bar|Post|Ball)|ham(Ring|Body|Belly|Head|Nose|Ear|Leg)|hg(Glass|Sand|Stream)|lampBlob|metTop|metRod|metWeight|train(Chimney|Puff)|knit|larva|kettle(Lid|Wisp)|jack(Spring|Head|Hat|Nose)|trunkGlow|cup(Body|Saucer|Handle)|dream(Trail|Cloud)|mouse(Head|Ear|Nose|Eye)|mobHub|mobString|pie(Tin|Crust|Fill|Lat)|snail(Shell|Swirl|Body|Tail|Stalk)|bunnyEar|bee(Body|Stripe)|boat|bloon(Body|Knot|String)|owl(Eye|Pupil|Beak|Ear|Belly|Feather)|mothBody|top(Body|Band|Knob|Tip)|cricket|pin(Vane|Hub|Stick)|egg|chick|yarn|letter|note|block|bloom)/;
// the ambient things that are on while she is near: [kind, level, reach (NOOKS' own when left out)]
const AMB = /** @type {[string, number, number?][]} */ ([['tank', 0], ['bath', UP], ['worm', 0], ['friend', CELLAR, 10], ['lady', 0], ['jar', CELLAR], ['bat', ATTIC], ['drip', CELLAR], ['owl', 0], ['egg', 0], ['note', 0, 7], ['tower', UP, 8], ['bloom', 0, 8], ['meteor', ATTIC, 7], ['cake', 0, 7], ['snow', UP], ['candle', 0], ['globe', 0], ['jack', UP, 7], ['teddy', UP], ['train', UP, 7], ['knit', 0], ['larva', 0], ['kettle', 0], ['sold', ATTIC], ['spid', CELLAR], ['wren', 0], ['met', 0], ['hg', 0], ['lamp', UP], ['crad', 0], ['ham', 0], ['clk', UP], ['trunk', ATTIC, 7], ['dream', UP, 7], ['cup', 0], ['toast', 0, 7], ['mobile', UP], ['pin', UP], ['pie', 0], ['snail', 0]]); const NOOKS_BY = /** @type {Record<string, { x: number, z: number, reach: number }>} */ (/** @type {unknown} */ (NOOKS));
const BKX = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]; // the book's gold cross: centre and four arms
const lin = (/** @type {number[]} */ c) => c.map((v) => v ** 2.2); // the points' vertex colours are linear
const ORANGE = lin([1, 0.55, 0.15]), ORANGE2 = lin([0.95, 0.35, 0.12]), GOLDF = lin([1, 0.88, 0.3]), GOLDF2 = lin([0.9, 0.7, 0.15]), BUBBLE = lin([0.86, 0.97, 1]);
const IRIS = [lin([0.78, 0.95, 1]), lin([1, 0.82, 0.95]), lin([0.86, 1, 0.84]), lin([1, 0.96, 0.7])];
const WORM = lin([0.42, 0.85, 0.22]), WORMH = lin([0.7, 0.95, 0.3]), WHITE = lin([1, 1, 1]);
const WING = lin([0.84, 0.9, 1]), WINGB = lin([0.55, 0.65, 0.95]), NOSE = lin([0.9, 0.3, 0.3]);
const DUCK = lin([1, 0.85, 0.15]), BEAK = lin([1, 0.5, 0.1]), LADY = lin([0.92, 0.12, 0.08]), LADYH = lin([0.14, 0.12, 0.12]), WINGO = lin([1, 0.5, 0.1]), WINGP = lin([0.45, 0.55, 1]), FLYB = lin([0.25, 0.18, 0.15]);
const JARG = lin([0.95, 0.95, 0.5]), FIRE = lin([0.75, 1, 0.3]), ARCS = [lin([1, 0.3, 0.3]), lin([1, 0.9, 0.3]), lin([0.4, 0.95, 0.4]), lin([0.4, 0.7, 1]), lin([0.75, 0.5, 1])];
const BATC = lin([0.3, 0.22, 0.22]), BATW = lin([0.22, 0.15, 0.2]), BATE = lin([1, 0.3, 0.25]), SHELL = lin([0.62, 0.2, 0.1]), SNAILB = lin([0.88, 0.82, 0.62]), BALL = lin([0.9, 0.12, 0.12]), STRIPE = lin([1, 1, 1]), MARB = lin([0.2, 0.4, 0.95]);
const DROP = lin([0.35, 0.65, 1]);
const HUMB = lin([0.1, 0.72, 0.5]), HUMT = lin([0.95, 0.1, 0.25]), HUMW = lin([0.92, 0.96, 1]), HUMBILL = lin([0.2, 0.2, 0.2]), FROG = lin([0.25, 0.8, 0.2]), FROGL = lin([0.12, 0.5, 0.15]), FROGE = lin([1, 0.95, 0.4]);
const CRUST = lin([0.6, 0.34, 0.12]), CHERRY = lin([0.8, 0.08, 0.15]), STEAM = lin([0.96, 0.96, 1]), BUNNY = lin([0.62, 0.6, 0.64]), BUNNYE = lin([0.04, 0.04, 0.05]), BATTIP = lin([0.34, 0.2, 0.36]);
const TIN = lin([0.8, 0.82, 0.88]), LATT = lin([0.95, 0.75, 0.38]), SWIRL = lin([0.36, 0.1, 0.05]), EARB = lin([0.82, 0.66, 0.72]), EARTIP = lin([0.5, 0.42, 0.5]);
const BEEB = lin([1, 0.8, 0.1]), BEES = lin([0.1, 0.08, 0.06]), BEEW = lin([0.9, 0.97, 1]), HULL = lin([0.85, 0.15, 0.12]), SAIL = lin([1, 0.97, 0.88]), BALLB = lin([0.95, 0.1, 0.1]), BALLK = lin([0.55, 0.05, 0.05]), STRING = lin([0.9, 0.9, 0.85]);
const OWL = lin([0.3, 0.19, 0.1]), OWLB = lin([0.78, 0.64, 0.42]), OWLE = lin([1, 0.8, 0.1]), OWLP = lin([0.03, 0.03, 0.03]), OWLK = lin([1, 0.55, 0.15]), OWLT = lin([0.3, 0.2, 0.12]);
const TOPR = lin([0.9, 0.1, 0.1]), TOPW = lin([1, 0.97, 0.9]);
const CRIK = lin([0.45, 0.6, 0.15]), CRIKH = lin([0.6, 0.75, 0.25]), CRIKL = lin([0.28, 0.38, 0.08]);
const PINV = [lin([0.95, 0.15, 0.15]), lin([1, 0.85, 0.15]), lin([0.2, 0.5, 1]), lin([0.2, 0.8, 0.3])], PINS = lin([0.62, 0.42, 0.22]);
const MOTH = lin([0.3, 0.18, 0.1]), MOTHW = lin([0.85, 0.5, 0.15]), FEATH = lin([1, 0.95, 0.8]);
const EGGC = lin([0.98, 0.84, 0.6]), RIMC = lin([0.4, 0.22, 0.1]), NOTEC = [lin([0.25, 0.3, 0.85]), lin([0.85, 0.2, 0.55]), lin([0.1, 0.6, 0.55])], PETC = lin([0.95, 0.15, 0.3]), LEAFC = lin([0.2, 0.65, 0.2]), SPECK = lin([0.6, 0.35, 0.2]), YARNC = lin([0.9, 0.25, 0.6]), LETC = lin([0.97, 0.93, 0.82]);
const TOASTC = lin([0.9, 0.62, 0.28]), TIN2 = lin([0.74, 0.76, 0.82]), BOOTC = lin([0.12, 0.55, 0.28]), MOUSEC = lin([0.62, 0.6, 0.64]), MEAR = lin([0.9, 0.62, 0.7]), MNOSE = lin([0.95, 0.4, 0.5]), STARC = [lin([1, 0.85, 0.25]), lin([1, 0.55, 0.78]), lin([0.5, 0.78, 1])], HUBC = lin([0.55, 0.36, 0.2]);
const STEAM2 = lin([0.6, 0.72, 0.88]), JACKC = lin([0.2, 0.5, 0.9]), CLOWN = lin([1, 0.82, 0.68]), HATC = lin([0.9, 0.15, 0.2]), TRUNKC2 = lin([0.62, 0.38, 0.18]), GLOWC = lin([1, 0.85, 0.35]), CUPC = lin([0.97, 0.95, 0.9]), SAUC = lin([0.3, 0.5, 0.85]), DREAMC = lin([0.85, 0.84, 1]), DOTC = lin([0.7, 0.68, 0.95]);
const CAKEP = lin([1, 0.55, 0.72]), CAKEC = lin([1, 0.95, 0.8]), PLATEC = lin([0.85, 0.88, 0.95]), FLAMEC = lin([1, 0.75, 0.2]), METEC = lin([1, 0.95, 0.6]), SHIPC = lin([0.85, 0.15, 0.15]);
const TINR = lin([0.55, 0.68, 0.82]), TINH = lin([0.7, 0.8, 0.9]), ROBEYE = lin([1, 0.95, 0.35]), ROBKEY = lin([0.95, 0.7, 0.15]), ROBANT = lin([0.95, 0.2, 0.2]), ROBFOOT = lin([0.3, 0.38, 0.5]);
const BOOKC = lin([0.62, 0.12, 0.14]), PAGEC = lin([1, 0.98, 0.9]), SPARKC = lin([1, 0.85, 0.3]), SNOWB = lin([0.45, 0.28, 0.14]), SNOWH = lin([1, 0.93, 0.78]), DOMEC = lin([0.45, 0.72, 0.98]);
const SPINEC = lin([0.36, 0.06, 0.09]), LINEC = lin([0.72, 0.6, 0.4]), TEDB = lin([0.7, 0.46, 0.26]), TEDS = lin([0.95, 0.82, 0.62]);
const CANJ = lin([0.85, 0.5, 0.15]), CANW = lin([1, 0.97, 0.85]), CANF = lin([1, 0.8, 0.25]), CANG = lin([1, 0.7, 0.3]);
const TRAINR = lin([0.85, 0.13, 0.1]), TRAINC = lin([0.2, 0.3, 0.7]), TRAINW = [lin([1, 0.8, 0.2]), lin([0.2, 0.7, 0.35])], TRAINK = lin([0.14, 0.13, 0.15]), KNITB = lin([0.66, 0.3, 0.72]), KNITL = lin([0.9, 0.62, 0.92]), KNITT = lin([0.2, 0.65, 0.65]);
const KETL = lin([0.3, 0.34, 0.46]), LARVAY = lin([0.98, 0.86, 0.2]), LARVAG = lin([0.35, 0.72, 0.2]), LARVAH = lin([0.92, 0.38, 0.1]), LARVAF = lin([0.2, 0.12, 0.08]);
const SPIDA = lin([0.42, 0.12, 0.3]), SPIDH = lin([0.08, 0.05, 0.06]), SPIDL = lin([0.06, 0.04, 0.05]), SPIDT = lin([0.92, 0.94, 1]);
const WRENB = lin([0.6, 0.36, 0.17]), WRENC = lin([0.95, 0.86, 0.66]), WRENH = lin([0.5, 0.3, 0.14]), WRENK = lin([0.95, 0.75, 0.2]), WRENT = lin([0.45, 0.27, 0.12]);
const CRB = lin([0.5, 0.3, 0.14]), CRG = lin([0.85, 0.58, 0.14]), CRS = lin([0.82, 0.88, 0.95]);
const HAMB = lin([0.9, 0.58, 0.24]), HAMH = lin([0.96, 0.74, 0.4]), HAMP = lin([0.95, 0.55, 0.6]), HAMR = lin([0.78, 0.84, 0.92]), HAMT = lin([0.55, 0.36, 0.2]), HAMW = lin([1, 0.92, 0.78]);
const LAMPB = lin([0.34, 0.3, 0.38]), LAMPG = lin([0.8, 0.25, 0.9]), LAMPW = lin([1, 0.78, 0.1]);
const HGG = lin([0.4, 0.65, 0.95]), HGS = lin([1, 0.93, 0.55]), HGC = lin([0.95, 0.72, 0.2]);
const METW = lin([0.66, 0.34, 0.16]), METB = lin([1, 0.84, 0.32]), METR = lin([0.07, 0.05, 0.05]), METG = lin([1, 0.9, 0.35]);
const CLKR = lin([0.82, 0.12, 0.1]), CLKF = lin([0.98, 0.95, 0.85]), CLKG = lin([1, 0.92, 0.45]), CLKH = lin([0.08, 0.06, 0.06]);
const SOLDR = lin([0.8, 0.1, 0.12]), SOLDH = lin([0.1, 0.1, 0.14]), SOLDD = lin([0.25, 0.4, 0.85]), SOLDS = lin([1, 0.88, 0.45]);
const FACE = lin([0.5, 0.48, 0.5]), EAR = lin([0.32, 0.3, 0.34]), EYE = lin([0.55, 1, 0.45]);
// how many of each, by rung (high, low, lite)
const COUNTS = { fishA: [2, 2, 2], fishB: [2, 0, 0], tankBubbles: [4, 3, 2], bathBubbles: [6, 4, 2], worm: [4, 4, 0], wormEyes: [2, 1, 0], plane: [4, 4, 3], friend: [5, 4, 0], duck: [3, 3, 2], lady: [2, 2, 1], fly: [3, 3, 2], jar: [4, 3, 2], rain: [5, 5, 3], bat: [9, 3, 0], drip: [3, 3, 2], snail: [6, 4, 2], ball: [2, 2, 1], marble: [2, 2, 1], hummer: [5, 4, 3], frog: [4, 3, 3], pie: [10, 8, 5], bunny: [8, 6, 0], bee: [4, 3, 2], boat: [5, 4, 3], balloon: [6, 4, 2], owl: [9, 6, 0], top: [3, 3, 0], cricket: [5, 4, 2], pin: [6, 5, 3], moth: [2, 2, 0], feather: [1, 1, 0], egg: [8, 6, 0], yarn: [5, 3, 0], letter: [3, 2, 0], note: [9, 6, 0], block: [4, 4, 0], bloom: [12, 10, 0], toast: [6, 5, 0], boot: [12, 12, 0], mobile: [7, 5, 0], jack: [7, 6, 0], trunk: [8, 8, 0], dream: [5, 4, 0], cup: [5, 4, 0], meteor: [4, 4, 0], cake: [7, 6, 0], globe: [3, 3, 0], robot: [9, 7, 0], candle: [5, 4, 2], book: [19, 13, 0], snow: [6, 5, 3], teddy: [9, 8, 0], train: [8, 6, 0], larva: [7, 5, 0], kettle: [4, 3, 0], sold: [6, 5, 0], spid: [6, 5, 0], wren: [6, 5, 0], clk: [8, 7, 0], met: [7, 5, 0], hg: [7, 6, 0], lamp: [7, 6, 0], crad: [11, 8, 0], ham: [16, 12, 0], knit: [9, 8, 0] };

const T = (/** @type {number[][]} */ list, dur = 0.06) => Object.freeze(list.map(([freq, at]) => Object.freeze({ freq, at, dur })));
const POP = T([[2093, 0]], 0.04), WHEE = T([[784, 0], [988, 0.14], [880, 0.3]], 0.1), BLIP = T([[1318, 0], [1760, 0.06]], 0.04), MEW = T([[1175, 0], [1568, 0.18], [1318, 0.34]], 0.14), PIP = T([[1568, 0], [1976, 0.08]], 0.05);
export const PLANE_TUNE = WHEE, MEW_TUNE = MEW;

/** the slots, cut to the rung: { kind, k, bx, by, bz, size, rgb, g, fl, fw }. Pure. */
export function nooksPlan(rung = 0) {
  const out = /** @type {import('../types/housenooks.js').NookSlot[]} */ ([]);
  const add = (/** @type {string} */ kind, /** @type {number} */ k, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ bz, /** @type {number} */ size, /** @type {number[]} */ rgb, /** @type {number} */ g, fl = 0, fw = 6) => out.push(/** @type {import('../types/housenooks.js').NookSlot} */ ({ kind, k, bx, by, bz, size, rgb, g, fl, fw, hard: STAR.test(kind) ? 3 : SQUARE.test(kind) ? 2 : HARD.test(kind) ? 1 : 0 }));
  const rows = (/** @type {(string | number | number[])[][]} */ list, /** @type {number} */ n, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, g = /** @type {(kd: string) => number} */ (() => 1)) => list.flatMap((e) => Array.isArray(e[1]) ? e[1].map((k) => [e[0], k, e[2], e[3]]) : [e]).slice(0, n).forEach(([kd, k, c, size]) => add(/** @type {string} */ (kd), /** @type {number} */ (k), x, y, z, /** @type {number} */ (size), /** @type {number[]} */ (c), g(/** @type {string} */ (kd))));
  const T0 = NOOKS.tank, B = NOOKS.bath, W = NOOKS.worm, F = NOOKS.friend;
  add('fishBody', 0, T0.x, 0.9, T0.glass, 0.8, ORANGE, 1); add('fishTail', 0, T0.x, 0.9, T0.glass, 0.52, ORANGE2, 1);
  if (COUNTS.fishB[rung]) { add('fishBody', 1, T0.x, 0.8, T0.glass, 0.58, GOLDF, 1); add('fishTail', 1, T0.x, 0.8, T0.glass, 0.4, GOLDF2, 1); }
  for (let i = 0; i < COUNTS.tankBubbles[rung]; i++) add('tankBubble', i, T0.x + 0.5, T0.y + 0.7, T0.glass, 0.26, BUBBLE, 0.85, 0.25, 5 + i);
  for (let i = 0; i < COUNTS.bathBubbles[rung]; i++) add('bathBubble', i, B.x, B.y + 0.7, B.z, 0.6 + 0.2 * hash01(i, 1, SALT), IRIS[i % 4], 0.8, 0.3, 3 + i);
  for (let i = 0; i < COUNTS.worm[rung]; i++) add('worm', i, W.x, W.y, W.z, i === 0 ? 0.5 : 0.4, i === 0 ? WORMH : WORM, 1);
  for (let i = 0; i < COUNTS.wormEyes[rung]; i++) add('wormEye', i, W.x, W.y, W.z, 0.26, WHITE, 1);
  if (COUNTS.plane[rung]) {
    add('planeBody', 0, 0, 0, 0, 1.3, WINGB, 1); add('planeWing', 0, 0, 0, 0, 1.5, WING, 1); add('planeWing', 1, 0, 0, 0, 1.5, WING, 1);
    if (COUNTS.plane[rung] > 3) add('planeNose', 0, 0, 0, 0, 0.8, NOSE, 1);
  }
  if (COUNTS.friend[rung]) {
    add('friendFace', 0, F.x, F.top, F.z, 1.3, FACE, 1); add('friendEye', 0, F.x - 0.1, F.top, F.z, 0.34, EYE, 1); add('friendEye', 1, F.x + 0.1, F.top, F.z, 0.34, EYE, 1);
    if (COUNTS.friend[rung] > 4) { add('friendEar', 0, F.x - 0.18, F.top, F.z, 0.5, EAR, 1); add('friendEar', 1, F.x + 0.18, F.top, F.z, 0.5, EAR, 1); }
  }
  const L = NOOKS.lady, Y = NOOKS.fly, J = NOOKS.jar;
  const nD = COUNTS.duck[rung]; add('duckBody', 0, B.x, B.y + 0.6, B.z, 1.25, DUCK, 1); if (nD > 2) add('duckHead', 0, B.x, B.y + 0.6, B.z, 0.8, DUCK, 1); if (nD > 1) add('duckBeak', 0, B.x, B.y + 0.6, B.z, 0.4, BEAK, 1);
  add('ladyBody', 0, L.x, L.y, L.z, 0.6, LADY, 1); if (COUNTS.lady[rung] > 1) add('ladyHead', 0, L.x, L.y, L.z, 0.3, LADYH, 1);
  add('flyWing', 0, Y.x, Y.y, Y.z, 0.7, WINGO, 1); add('flyWing', 1, Y.x, Y.y, Y.z, 0.7, WINGP, 1); if (COUNTS.fly[rung] > 2) add('flyBody', 0, Y.x, Y.y, Y.z, 0.14, FLYB, 1);
  for (let i = 0; i < COUNTS.jar[rung]; i++) add(i === 0 ? 'jarGlow' : 'jarFly', i, J.x, J.y, J.z, i === 0 ? 1.7 : 0.4, i === 0 ? JARG : FIRE, i === 0 ? 0.5 : 1, i === 0 ? 0 : 0.7, 1.7 + 0.8 * i);
  for (let i = 0; i < COUNTS.rain[rung]; i++) add('rain', i, NOOKS.rain.x0, 0.04, NOOKS.rain.z, 1.5, ARCS[COUNTS.rain[rung] < 5 ? i * 2 : i], 0.75);
  const BT = NOOKS.bat, DR = NOOKS.drip, SN = NOOKS.snail, BL = NOOKS.ball, MB = NOOKS.marble;
  rows([['batBody', 0, BATC, 0.8], ['batWing', 0, BATW, 0.7], ['batWing', 1, BATW, 0.7], ['batEye', 0, BATE, 0.24], ['batEye', 1, BATE, 0.24], ['batMid', 0, BATW, 0.6], ['batMid', 1, BATW, 0.6], ['batTip', 0, BATTIP, 0.46], ['batTip', 1, BATTIP, 0.46]], COUNTS.bat[rung], BT.x, ATTIC + BT.hang, BT.z);
  /** @type {[string, number[], number, number][]} */ ([['dripDrop', DROP, 1.05, 1], ['dripRing', DROP, 0.9, 0.7], ['dripRing', DROP, 0.9, 0.7]]).slice(0, COUNTS.drip[rung]).forEach(([kd, c, z, g], i) => add(kd, Math.max(0, i - 1), DR.x, CELLAR + 0.03, DR.z, z, c, g));
  /** @type {[string, number[], number, number][]} */ ([['snailShell', SHELL, 1.0, 1], ['snailBody', SNAILB, 0.7, 1], ['snailStalk', SNAILB, 0.2, 1], ['snailStalk', SNAILB, 0.2, 1], ['snailSwirl', SWIRL, 0.38, 1], ['snailTail', SNAILB, 0.46, 1]]).slice(0, COUNTS.snail[rung]).forEach(([kd, c, z, g], i) => add(kd, kd === 'snailStalk' ? i - 2 : 0, SN.x, SN.y, SN.z, z, c, g));
  /** @type {[string, number[], number, number][]} */ ([['ballBody', BALL, 0.9, 1], ['ballStripe', STRIPE, 0.38, 1]]).slice(0, COUNTS.ball[rung]).forEach(([kd, c, z, g], i) => add(kd, i, 0, 0, BL.z0, z, c, g));
  /** @type {[string, number[], number, number][]} */ ([['marble', MARB, 0.5, 1], ['marbleGlint', STRIPE, 0.18, 1]]).slice(0, COUNTS.marble[rung]).forEach(([kd, c, z, g], i) => add(kd, i, MB.x0, 0.1, MB.z, z, c, g));
  const HM = NOOKS.hummer, FR = NOOKS.frog, PI = NOOKS.pie, BN = NOOKS.bunny;
  /** @type {[string, number[], number, number][]} */ ([['hummerBody', HUMB, 0.7, 1], ['hummerWing', HUMW, 0.6, 0.8], ['hummerWing', HUMW, 0.6, 0.8], ['hummerThroat', HUMT, 0.36, 1], ['hummerBill', HUMBILL, 0.2, 1]]).slice(0, COUNTS.hummer[rung]).forEach(([kd, c, z, g], i) => add(kd, kd === 'hummerWing' ? i - 1 : 0, HM.x, HM.y, HM.z, z, c, g));
  rows([['frogBody', 0, FROG, 0.9], ['frogEye', 0, FROGE, 0.3], ['frogEye', 1, FROGE, 0.3], ['frogLeg', 0, FROGL, 0.5]], COUNTS.frog[rung], FR.x0, UP, FR.z);
  rows([['pieTin', 0, TIN, 1.5], ['pieCrust', 0, CRUST, 1.2], ['pieFill', 0, CHERRY, 0.78], ['pieLat', [0, 1, 2, 3], LATT, 0.15], ['pieSteam', [0, 1, 2], STEAM, 0.9]], COUNTS.pie[rung], PI.x, PI.y, PI.z);
  rows([['bunnyBody', 0, BUNNY, 1.35], ['bunnyBody', 1, BUNNY, 0.95], ['bunnyEye', 0, BUNNYE, 0.3], ['bunnyEye', 1, BUNNYE, 0.3], ['bunnyEar', 0, EARB, 0.45], ['bunnyEar', 1, EARB, 0.45], ['bunnyEarTip', 0, EARTIP, 0.3], ['bunnyEarTip', 1, EARTIP, 0.3]], COUNTS.bunny[rung], BN.x0, 0.1, BN.z);
  const BE = NOOKS.bee, BA = NOOKS.balloon;
  rows([['beeBody', 0, BEEB, 0.42], ['beeStripe', 0, BEES, 0.17], ['beeWing', 0, BEEW, 0.4], ['beeWing', 1, BEEW, 0.4]], COUNTS.bee[rung], BE.x, BE.y, BE.z, (kd) => kd === 'beeWing' ? 0.8 : 1);
  rows([['boatHull', 0, HULL, 0.6], ['boatSail', 0, SAIL, 0.55], ['boatSail', 1, SAIL, 0.4], ['boatHull', 1, HULL, 0.5], ['boatSail', 2, SAIL, 0.26]], COUNTS.boat[rung], B.x, B.y + 0.6, B.z);
  rows([['bloonBody', 0, BALLB, 1.2], ['bloonShine', 0, WHITE, 0.32], ['bloonKnot', 0, BALLK, 0.18], ['bloonString', [0, 1, 2], STRING, 0.13]], COUNTS.balloon[rung], BA.x, 0.3, BA.z, (kd) => kd === 'bloonShine' ? 0.7 : 1);
  const OW = NOOKS.owl, TP = NOOKS.top, CK = NOOKS.cricket, PN = NOOKS.pin;
  rows([['owlBody', 0, OWL, 1.5], ['owlBelly', 0, OWLB, 0.95], ['owlEye', 0, OWLE, 0.36], ['owlEye', 1, OWLE, 0.36], ['owlPupil', 0, OWLP, 0.17], ['owlPupil', 1, OWLP, 0.17], ['owlEar', 0, OWLT, 0.3], ['owlEar', 1, OWLT, 0.3], ['owlBeak', 0, OWLK, 0.14]], COUNTS.owl[rung], OW.x, OW.y, OW.z);
  rows([['topBody', 0, TOPR, 0.95], ['topBand', 0, TOPW, 0.6], ['topKnob', 0, GOLDF, 0.28]], COUNTS.top[rung], TP.x, ATTIC, TP.z);
  rows([['cricketBody', 0, CRIK, 0.64], ['cricketHead', 0, CRIKH, 0.36], ['cricketLeg', 0, CRIKL, 0.22], ['cricketFeeler', 0, CRIKL, 0.08], ['cricketFeeler', 1, CRIKL, 0.08]], COUNTS.cricket[rung], CK.x, CELLAR + 0.04, CK.z);
  rows([['pinHub', 0, WHITE, 0.2], ['pinVane', 0, PINV[0], 0.55], ['pinVane', 2, PINV[2], 0.55], ['pinVane', 1, PINV[1], 0.55], ['pinVane', 3, PINV[3], 0.55], ['pinStick', 0, PINS, 0.2]], COUNTS.pin[rung], PN.x, PN.y, PN.z);
  rows([['mothBody', 0, MOTH, 0.24], ['mothWing', 0, MOTHW, 0.42]], COUNTS.moth[rung], NOOKS.jar.x, NOOKS.jar.y, NOOKS.jar.z);
  rows([['owlFeather', 0, FEATH, 0.42]], COUNTS.feather[rung], OW.x, OW.y, OW.z);
  const EG = NOOKS.egg, YN = NOOKS.yarn, LT = NOOKS.letter;
  rows([['eggRim', 0, RIMC, 0.92], ['eggBody', 0, EGGC, 0.72], ['eggTop', 0, EGGC, 0.46], ['chickBody', 0, DUCK, 0.62], ['chickHead', 0, DUCK, 0.4], ['chickBeak', 0, BEAK, 0.13], ['chickEye', 0, OWLP, 0.08], ['eggSpeck', 0, SPECK, 0.06]], COUNTS.egg[rung], EG.x, EG.y, EG.z);
  rows([['yarnBall', 0, YARNC, 0.6], ...[0, 1, 2, 3].map((k) => ['yarnThread', k, YARNC, 0.14])], COUNTS.yarn[rung], YN.x, UP + 0.07, YN.z0);
  rows([['letterBody', 0, LETC, 0.55], ['letterBody', 1, LETC, 0.55], ['letterSeal', 0, HULL, 0.17]], COUNTS.letter[rung], LT.x, 0.05, LT.z);
  const NT = NOOKS.note, TW = NOOKS.tower, BM = NOOKS.bloom;
  rows([0, 1, 2].flatMap((i) => [['noteHead', i, NOTEC[i], 0.46], ['noteStem', 2 * i, NOTEC[i], 0.24], ['noteStem', 2 * i + 1, NOTEC[i], 0.24]]), COUNTS.note[rung], NT.x, NT.y, NT.z);
  rows(PINV.map((c, k) => ['block', k, c, 0.36]), COUNTS.block[rung], TW.x, UP + 0.1, TW.z);
  const TS = NOOKS.toast, BOO = NOOKS.boot, MOB = NOOKS.mobile;
  rows([['toastSlice', 0, TOASTC, 0.4], ['toastSlice', 1, TOASTC, 0.4], ['toasterBody', 0, TIN2, 0.52], ['toasterBody', 1, TIN2, 0.52], ['toastWisp', 0, STEAM2, 0.65], ['toastWisp', 1, STEAM2, 0.65]], COUNTS.toast[rung], TS.x, TS.y, TS.z);
  rows([['mouseHead', 0, MOUSEC, 0.4], ['mouseEar', 0, MEAR, 0.2], ['mouseEar', 1, MEAR, 0.2], ['mouseNose', 0, MNOSE, 0.08], ['mouseEye', 0, OWLP, 0.07], ['mouseEye', 1, OWLP, 0.07], ['bootLeg', [0, 1, 2, 3], BOOTC, 0.4], ['bootToe', 0, BOOTC, 0.34], ['bootToe', 1, BOOTC, 0.34]], COUNTS.boot[rung], BOO.x, 0, BOO.z);
  rows([['mobString', [0, 1, 2], STRING, 0.07], ['mobHub', 0, HUBC, 0.14], ['mobStar', 0, STARC[0], 0.46], ['mobStar', 1, STARC[1], 0.46], ['mobStar', 2, STARC[2], 0.46]], COUNTS.mobile[rung], MOB.x, MOB.y, MOB.z);
  rows([['bloomCentre', 0, GOLDF, 0.3], ...[0, 1, 2, 3].map((k) => ['bloomStem', k, LEAFC, 0.26]), ['bloomLeaf', 0, LEAFC, 0.34], ['bloomLeaf', 1, LEAFC, 0.34], ...[0, 2, 4, 1, 3].map((k) => ['bloomPetal', k, PETC, 0.36])], COUNTS.bloom[rung], BM.x, 0.05, BM.z);
  const JK = NOOKS.jack, TR = NOOKS.trunk, DRM = NOOKS.dream, CU = NOOKS.cup;
  rows([0, 1, 2].map((k) => ['jackSpring', k, STRING, 0.14]).concat([['jackHead', 0, CLOWN, 0.46], ['jackHat', 0, HATC, 0.28], ['jackNose', 0, HATC, 0.1], ['jackBox', 0, JACKC, 0.56]]), COUNTS.jack[rung], JK.x, JK.y, JK.z);
  rows([['trunkGlow', 0, GLOWC, 0.7], ['trunkCoin', [0, 1, 2], GOLDF, 0.5], ...[0, 1, 2, 3].map((k) => ['trunkFlap', k, TRUNKC2, 0.42])], COUNTS.trunk[rung], TR.x, TR.y, TR.z);
  rows([0, 1, 2].map((k) => ['dreamTrail', k, DOTC, 0.18 + 0.07 * k]).concat([['dreamCloud', 0, DREAMC, 1.4], ['dreamStar', 0, GOLDF, 0.6]]), COUNTS.dream[rung], DRM.x, DRM.y, DRM.z);
  rows([['cupSaucer', 0, SAUC, 0.7], ['cupBody', 0, CUPC, 0.5], ['cupHandle', 0, CUPC, 0.17], ['cupWisp', 0, STEAM2, 0.7], ['cupWisp', 1, STEAM2, 0.7]], COUNTS.cup[rung], CU.x, CU.y, CU.z);
  const MT = NOOKS.meteor, CK2 = NOOKS.cake, GL = NOOKS.globe;
  rows([['meteorTail', 0, METEC, 0.34], ['meteorTail', 1, METEC, 0.26], ['meteorTail', 2, METEC, 0.18], ['meteorHead', 0, GOLDF, 0.7]], COUNTS.meteor[rung], MT.x, MT.y, MT.z);
  rows([['cakePlate', 0, PLATEC, 0.95], ['cakeBase', 0, CAKEP, 0.66], ['cakeTop', 0, CAKEC, 0.46], ['cakeFlame', [0, 1, 2], FLAMEC, 0.2], ['cakeSmoke', 0, STEAM2, 0.34]], COUNTS.cake[rung], CK2.x, CK2.y, CK2.z);
  rows([['globeWake', 0, WHITE, 0.2], ['globeShip', 0, SHIPC, 0.34], ['globeSail', 0, WHITE, 0.3]], COUNTS.globe[rung], GL.x, GL.y, GL.z);
  const RB = NOOKS.robot, CN = NOOKS.candle;
  rows([['robotBody', 0, TINR, 0.5], ['robotHead', 0, TINH, 0.34], ['robotEye', 0, ROBEYE, 0.1], ['robotEye', 1, ROBEYE, 0.1], ['robotKey', 0, ROBKEY, 0.15], ['robotKey', 1, ROBKEY, 0.15], ['robotAnt', 0, ROBANT, 0.1], ['robotFoot', 0, ROBFOOT, 0.2], ['robotFoot', 1, ROBFOOT, 0.2]], COUNTS.robot[rung], RB.x0, 0.3, RB.z);
  rows([['candleJar', 0, CANJ, 0.4], ['candleFlame', 0, CANF, 0.24], ['candleWax', 0, CANW, 0.2], ['candleGlow', 0, CANG, 0.95], ['candleSmoke', 0, STEAM2, 0.26]], COUNTS.candle[rung], CN.x, CN.y, CN.z, (kd) => kd === 'candleGlow' ? 0.4 : 1);
  const BK = NOOKS.book, SW = NOOKS.snow;
  rows([['bookCover', 0, BOOKC, 0.36], ['bookPage', 0, PAGEC, 0.09], ['bookPage', 1, PAGEC, 0.09], ['bookSpark', 0, SPARKC, 0.24], ...[0, 1, 2].map((k) => ['bookSpine', k, SPINEC, 0.12]), ...BKX.map((_, k) => ['bookMark', k, SPARKC, 0.045]), ['bookSpark', 1, SPARKC, 0.18], ...[0, 1, 2, 3, 4, 5].map((k) => ['bookLine', k, LINEC, 0.022])], COUNTS.book[rung], BK.cx, BK.y, BK.cz + BK.r);
  const TD = NOOKS.teddy;
  rows([['teddyBody', 0, TEDB, 0.42], ['teddyHead', 0, TEDB, 0.32], ['teddyEar', 0, TEDB, 0.14], ['teddyEar', 1, TEDB, 0.14], ['teddySnout', 0, TEDS, 0.14], ['teddyEye', 0, OWLP, 0.045], ['teddyEye', 1, OWLP, 0.045], ['teddyNose', 0, OWLP, 0.05], ['teddyBow', 0, HULL, 0.1]], COUNTS.teddy[rung], TD.x, TD.y, TD.z);
  rows([['trainBoiler', 0, TRAINR, 0.2], ['trainCab', 0, TRAINC, 0.225], ['trainChimney', 0, TRAINK, 0.08], ['trainCar', 0, TRAINW[0], 0.2], ['trainCar', 1, TRAINW[1], 0.2], ['trainPuff', 0, STEAM2, 0.16], ['trainPuff', 1, STEAM2, 0.16], ['trainChimney', 1, TRAINK, 0.06]], COUNTS.train[rung], NOOKS.train.x, NOOKS.train.y, NOOKS.train.z);
  rows([['knitBall', 0, KNITB, 0.3], ['knitBand', 0, KNITL, 0.13], ...[0, 1, 2, 3, 4, 5].map((i) => ['knitStrand', i, KNITB, 0.065]), ['knitBall', 1, KNITT, 0.2]], COUNTS.knit[rung], NOOKS.knit.x, NOOKS.knit.y, NOOKS.knit.z);
  rows([['kettleLid', 0, KETL, 0.12], ['kettleWisp', [0, 1, 2], STEAM2, 0.2]], COUNTS.kettle[rung], NOOKS.kettle.x, NOOKS.kettle.y, NOOKS.kettle.z);
  rows([['soldBody', 0, SOLDR, 0.32], ['soldHead', 0, CLOWN, 0.18], ['soldHat', 0, SOLDH, 0.2], ['soldDrum', 0, SOLDD, 0.24], ['soldStick', 0, SOLDS, 0.09], ['soldStick', 1, SOLDS, 0.09]], COUNTS.sold[rung], NOOKS.sold.x, NOOKS.sold.y, NOOKS.sold.z);
  rows([['spidBody', 0, SPIDA, 0.15], ['spidHead', 0, SPIDH, 0.09], ['spidLeg', 0, SPIDL, 0.07], ['spidLeg', 1, SPIDL, 0.07], ['spidThread', 0, SPIDT, 0.045], ['spidThread', 1, SPIDT, 0.045]], COUNTS.spid[rung], NOOKS.spid.x, NOOKS.spid.y, NOOKS.spid.z);
  rows([['wrenBody', 0, WRENB, 0.17], ['wrenBreast', 0, WRENC, 0.11], ['wrenHead', 0, WRENH, 0.11], ['wrenBeak', 0, WRENK, 0.045], ['wrenTail', 0, WRENT, 0.09], ['wrenTail', 1, WRENT, 0.07]], COUNTS.wren[rung], NOOKS.wren.x, NOOKS.wren.y, NOOKS.wren.z);
  rows([['clkBody', 0, CLKR, 0.2], ['clkFace', 0, CLKF, 0.14], ['clkRim', 0, CLKH, 0.128], ['clkRim', 1, CLKH, 0.128], ['clkBell', 0, CLKG, 0.1], ['clkBell', 1, CLKG, 0.1], ['clkHand', 0, CLKH, 0.035], ['clkHammer', 0, CLKH, 0.035]], COUNTS.clk[rung], NOOKS.clk.x, NOOKS.clk.y, NOOKS.clk.z);
  rows([['cradBase', 0, CRB, 0.3], ['cradBar', 0, CRG, 0.07], ['cradBar', 1, CRG, 0.07], ...[0, 1, 2, 3, 4].map((i) => ['cradBall', i, CRS, 0.085]), ['cradBar', 2, CRG, 0.07], ['cradPost', 0, CRG, 0.05], ['cradPost', 1, CRG, 0.05]], COUNTS.crad[rung], NOOKS.crad.x, NOOKS.crad.y, NOOKS.crad.z);
  rows([['hamBase', 0, HAMT, 0.3], ['hamBody', 0, HAMB, 0.3], ['hamBelly', 0, HAMW, 0.15], ['hamHead', 0, HAMH, 0.19], ['hamNose', 0, HAMP, 0.06], ['hamEar', 0, HAMP, 0.09], ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => ['hamRing', k, HAMR, 0.075]), ['hamLeg', 0, HAMP, 0.06], ['hamLeg', 1, HAMP, 0.06]], COUNTS.ham[rung], NOOKS.ham.x, NOOKS.ham.y, NOOKS.ham.z);
  rows([['lampBase', 0, LAMPB, 0.17], ['lampCap', 0, LAMPB, 0.09], ['lampBlob', 0, LAMPW, 0.13], ['lampBlob', 1, LAMPW, 0.11], ['lampBlob', 2, LAMPW, 0.09], ['lampGlass', 0, LAMPG, 0.28], ['lampGlass', 1, LAMPG, 0.26]], COUNTS.lamp[rung], NOOKS.lamp.x, NOOKS.lamp.y, NOOKS.lamp.z);
  rows([['hgGlass', 0, HGG, 0.16], ['hgGlass', 1, HGG, 0.16], ['hgSand', 0, HGS, 0.13], ['hgSand', 1, HGS, 0.13], ['hgCap', 0, HGC, 0.12], ['hgCap', 1, HGC, 0.12], ['hgStream', 0, HGS, 0.035]], COUNTS.hg[rung], NOOKS.hg.x, NOOKS.hg.y, NOOKS.hg.z);
  rows([['metBase', 0, METW, 0.24], ['metBody', 0, METW, 0.17], ['metTop', 0, METB, 0.08], ['metRod', 0, METR, 0.05], ['metWeight', 0, METG, 0.1], ['metRod', 1, METR, 0.05], ['metRod', 2, METR, 0.05]], COUNTS.met[rung], NOOKS.met.x, NOOKS.met.y, NOOKS.met.z);
  rows([['larvaHead', 0, LARVAH, 0.1], ...[0, 1, 2, 3].map((i) => ['larvaBody', i, i % 2 ? LARVAG : LARVAY, 0.1]), ['larvaFeel', 0, LARVAF, 0.04], ['larvaFeel', 1, LARVAF, 0.04]], COUNTS.larva[rung], NOOKS.larva.x, NOOKS.larva.y, NOOKS.larva.z);
  rows([['snowBase', 0, SNOWB, 0.22], ['snowDome', 0, DOMEC, 0.62], ['snowHouse', 0, SNOWH, 0.12], ...[0, 1, 2].map((k) => ['snowFlake', k, WHITE, 0.05])], COUNTS.snow[rung], SW.x, SW.y, SW.z, (kd) => kd === 'snowDome' ? 0.7 : 1);
  return out;
}

/** whether this date has the library's flying book (one in five). Pure. */
export const bookDay = (/** @type {number} */ dayKey) => hash01(dayKey, 83, SALT) < NOOKS.book.chance;

/** whether this date has the parlour's wind-up robot (one in five). Pure. */
export const robotDay = (/** @type {number} */ dayKey) => hash01(dayKey, 81, SALT) < NOOKS.robot.chance;

/** whether this date has the pantry egg (about two in nine), the landing's yarn (one in four) and the doormat letter (one in five). Pure. */
export const eggDay = (/** @type {number} */ dayKey) => hash01(dayKey, 55, SALT) < NOOKS.egg.chance;
export const yarnDay = (/** @type {number} */ dayKey) => hash01(dayKey, 57, SALT) < NOOKS.yarn.chance;
export const letterDay = (/** @type {number} */ dayKey) => hash01(dayKey, 59, SALT) < NOOKS.letter.chance;

/** whether this date has the parlour's notes (one in four), the kids' tower (one in five) and the solarium's seedling (one in five). Pure. */
export const noteDay = (/** @type {number} */ dayKey) => hash01(dayKey, 61, SALT) < NOOKS.note.chance;
export const towerDay = (/** @type {number} */ dayKey) => hash01(dayKey, 63, SALT) < NOOKS.tower.chance;
export const bloomDay = (/** @type {number} */ dayKey) => hash01(dayKey, 65, SALT) < NOOKS.bloom.chance;
/** whether this date has the kitchen's toast (one in five) and the hall's boots and mouse (one in five). Pure. */
export const toastDay = (/** @type {number} */ dayKey) => hash01(dayKey, 67, SALT) < NOOKS.toast.chance;
export const bootDay = (/** @type {number} */ dayKey) => hash01(dayKey, 69, SALT) < NOOKS.boot.chance;
/** whether this date has the kids' jack-in-the-box, the attic trunk's treasure and the bedroom's dream (one in five each). Pure. */
export const jackDay = (/** @type {number} */ dayKey) => hash01(dayKey, 71, SALT) < NOOKS.jack.chance;
export const trunkDay = (/** @type {number} */ dayKey) => hash01(dayKey, 73, SALT) < NOOKS.trunk.chance;
export const dreamDay = (/** @type {number} */ dayKey) => hash01(dayKey, 75, SALT) < NOOKS.dream.chance;
export const meteorDay = (/** @type {number} */ dayKey) => hash01(dayKey, 77, SALT) < NOOKS.meteor.chance;
export const cakeDay = (/** @type {number} */ dayKey) => hash01(dayKey, 79, SALT) < NOOKS.cake.chance;

/** whether this date has the attic's spinning top (about one in four). Pure. */
export const topDay = (/** @type {number} */ dayKey) => hash01(dayKey, 49, SALT) < NOOKS.top.chance;

/** where the cricket sits for hop number h (a new spot every hop, from the date-free hash). Pure. */
export function cricketSpot(/** @type {number} */ h, o = { x: 0, z: 0 }) { const C = NOOKS.cricket; o.x = C.x + C.w * hash01(h, 51, SALT); o.z = C.z + C.d * hash01(h, 53, SALT); return o; }

/** whether this date has the red balloon (about one in six). Pure. */
export const balloonDay = (/** @type {number} */ dayKey) => hash01(dayKey, 47, SALT) < NOOKS.balloon.chance;

/** whether this date has the frog (about three in ten) and the dust bunny (one in five). Pure. */
export const frogDay = (/** @type {number} */ dayKey) => hash01(dayKey, 43, SALT) < NOOKS.frog.chance;
export const bunnyDay = (/** @type {number} */ dayKey) => hash01(dayKey, 45, SALT) < NOOKS.bunny.chance;

/** whether this date has the attic bat (about three in ten), the stair ball (one in five) and the closet marble (one in four). Pure. */
export const batDay = (/** @type {number} */ dayKey) => hash01(dayKey, 37, SALT) < NOOKS.bat.chance;
export const ballDay = (/** @type {number} */ dayKey) => hash01(dayKey, 39, SALT) < NOOKS.ball.chance;
export const marbleDay = (/** @type {number} */ dayKey) => hash01(dayKey, 41, SALT) < NOOKS.marble.chance;

/** where the ball is at u in 0..1 (down the stair, then the hall floor); writes { x, y, z, bounce } into `o`. Pure. */
export function ballAt(/** @type {number} */ u, o = { x: 0, y: 0, z: 0, bounce: 0 }) {
  const B = NOOKS.ball, k = Math.min(1, Math.max(0, u)), z = B.z0 + (B.end - B.z0) * (1 - (1 - k) ** 1.5);
  const floor = B.rise * Math.min(1, Math.max(0, (B.z1 - z) / (B.z1 - B.z0))), f = frac(k * 7), roll = k > 0.88;
  o.x = 0.5 * Math.sin(k * 5); o.z = z; o.y = floor + 0.14 + (roll ? 0 : 0.3 * (1 - k) * 4 * f * (1 - f)); o.bounce = f;
  return o;
}

/** whether this date has the rainbow (about one in five). Pure. */
export const rainDay = (/** @type {number} */ dayKey) => hash01(dayKey, 35, SALT) < NOOKS.rain.chance;

/** whether this date has the paper plane (about one in three) and the cellar friend (about two in five). Pure. */
export const planeDay = (/** @type {number} */ dayKey) => hash01(dayKey, 31, SALT) < NOOKS.plane.chance;
export const friendDay = (/** @type {number} */ dayKey) => hash01(dayKey, 33, SALT) < NOOKS.friend.chance;

/** where the plane is at u in 0..1 (the hall's far end to the red rug); writes { x, y, z, dx, dz } into `o`. Pure. */
export function planeAt(/** @type {number} */ u, o = { x: 0, y: 0, z: 0, dx: 0, dz: 1 }) {
  const f = (/** @type {number} */ v) => { const k = Math.min(1, Math.max(0, v)); return [-3 + 5.1 * k + 0.55 * Math.sin(k * TAU), 1.7 * (1 - k) ** 1.4 + 0.12 + 0.2 * Math.sin(k * TAU) * (1 - k), 10.8 - 5.7 * k]; };
  const a = f(u), b = f(u + 0.03), c = f(u - 0.03), l = Math.hypot(b[0] - c[0], b[2] - c[2]) || 1;
  o.x = a[0]; o.y = a[1]; o.z = a[2]; o.dx = (b[0] - c[0]) / l; o.dz = (b[2] - c[2]) / l;
  return o;
}

/**
 * createHouseNooks({ voice, audio, reducedMotion, low, lite, dayKey, now }) -> { out, update(dt, cat), state, slots, force(kind, age) }.
 * `voice` housevoice.js's (its `nooks` slots), `dayKey` the walk's date key.
 */
export function createHouseNooks({ voice = null, audio = null, reducedMotion = false, low = false, lite = false, dayKey = 0, now = null } = /** @type {any} */ ({})) {
  const rung = lite ? 2 : low ? 1 : 0, motion = !reducedMotion;
  const out = /** @type {Record<string, number>} */ ({ lamp: 0, ham: 0, crad: 0, hg: 0, met: 0, clk: 0, wren: 0, spid: 0, sold: 0, kettle: 0, larva: 0, train: 0, knit: 0, teddy: 0, book: 0, snow: 0, robot: 0, candle: 0, meteor: 0, cake: 0, globe: 0, jack: 0, trunk: 0, dream: 0, cup: 0, toast: 0, boot: 0, mobile: 0, egg: 0, yarn: 0, note: 0, tower: 0, bloom: 0, owl: 0, top: 0, cricket: 0, pin: 0, tank: 0, bath: 0, worm: 0, plane: 0, friend: 0, wormOut: 0, friendUp: 0, lady: 0, fly: 0, jar: 0, flyRest: 0, rainUp: 0, bat: 0, batOpen: 0, drip: 0, snail: 0, stairs: 0, hum: 0, pie: 0, bee: 0 });
  const st = /** @type {import('../types/housenooks.js').NookState} */ (/** @type {unknown} */ ({ clock: 0, t: 0, placed: 0, fishX: [0,0], fishDir: [1,-1], pops: 0, blips: 0, worms: 0, soundAt: -9, wormOn: false, ladyPh: 0.7, duckNear: false, duckAt: -99, hour: 12, hourAt: -9, squeaks: 0, ballF: 0, dripAt: -1, batForce: false, frogF: 0, bunnyF: 0, topF: 0, owlNear: false, owlAt: -99, hoots: 0, hopN: -1, crickets: 0, pinA: 0.4, pinW: 0 })), SN = /** @type {Record<string, number>} */ (/** @type {unknown} */ (st)), SB = /** @type {Record<string, boolean>} */ (/** @type {unknown} */ (st));
  // the rare moments' shared state: <m>Age (-1 not started), <m>Done, <m>Near, <m>Prev and the count (<m>s; "bunny:bunnies" names an odd plural)
  for (const w of 'plane friend rain ball marble frog bunny:bunnies balloon top egg yarn letter jack trunk dream meteor book robot cake toast boot note tower bloom'.split(' ')) { const [a, p = a + 's'] = w.split(':'); Object.assign(st, { [a + 'Age']: -1, [a + 'Done']: false, [a + 'Near']: 0, [a + 'Prev']: -1, [p]: 0 }); }
  const slots = nooksPlan(rung).slice(0, voice?.nooks?.length ?? 0);
  const fx = voice?.nooks ?? [];
  slots.forEach((s, i) => { const f = fx[i]; Object.assign(f, { x: s.bx, y: s.by, z: s.bz, size: s.size, rgb: s.rgb, g: 0, fl: motion ? s.fl : 0, fw: s.fw, ph: i * 1.3, on: 0, hard: s.hard }); s.f = f; });
  st.placed = slots.length;
  const say = (/** @type {readonly object[]} */ _notes, /** @type {number} */ v) => { try { if (audio && !audio.isMuted?.() && st.clock - st.soundAt >= NOOKS.spacing) { st.soundAt = st.clock; audio.peep?.(v); return true; } } catch { /* the walk's audio only, and optional */ } return false; };
  const tankN = slots.filter((s) => s.kind === 'tankBubble').length;
  const prevU = new Float64Array(8);
  const P = { x: 0, y: 0, z: 0, dx: 0, dz: 1 }, Q = { x: 0, y: 0, z: 0, bounce: 0 };
  const inHall = (/** @type {{ x: number, y: number, z: number }} */ c) => Number.isFinite(c.y) && Math.abs(c.y) < 1.6 && c.x >= NOOKS.plane.hall.minX && c.x <= NOOKS.plane.hall.maxX && c.z >= NOOKS.plane.hall.minZ && c.z <= NOOKS.plane.hall.maxZ;
  const fadeOf = (/** @type {number} */ a, /** @type {number} */ len, /** @type {number} */ rest, /** @type {number} */ fade) => a < 0 ? 0 : a < len + rest ? 1 : Math.max(0, 1 - (a - len - rest) / fade);
  const place = (/** @type {import('../types/housenooks.js').NookSlot} */ s, /** @type {number} */ on, /** @type {number} */ g, x = s.bx, y = s.by, z = s.bz) => { const f = s.f; f.on = on; f.g = on > 0 ? g : 0; f.x = x; f.y = y; f.z = z; };

  function tank(/** @type {{ x: number, y: number, z: number }} */ cat, /** @type {number} */ dt) {
    const T0 = NOOKS.tank, on = out.tank, t = st.t;
    const close = near(cat, 0, T0.x, T0.z - 1.3, T0.near);
    for (let i = 0; i < 2; i++) {
      const target = !motion ? (i ? 0.25 : -0.2) : close && i === 0 ? Math.max(-T0.half, Math.min(T0.half, cat.x - T0.x)) : T0.half * Math.sin(t * (i ? 0.37 : 0.25) + 2 * i);
      const d = target - st.fishX[i], step = Math.max(-0.55 * dt, Math.min(0.55 * dt, d));
      if (motion && dt > 0) { st.fishX[i] += step; if (Math.abs(d) > 0.02) st.fishDir[i] = d > 0 ? 1 : -1; } else if (!motion) st.fishX[i] = target;
    }
    let nb = 0;
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k];
      if (s.kind === 'fishBody' || s.kind === 'fishTail') {
        const i = s.k, dir = st.fishDir[i], bob = motion ? 0.05 * Math.sin(t * (1.3 + 0.4 * i) + i) : 0, y = (i ? 0.78 : 0.9) + bob;
        if (s.kind === 'fishBody') place(s, on, 1, T0.x + st.fishX[i], y, T0.glass);
        else place(s, on, 1, T0.x + st.fishX[i] - dir * (i ? 0.13 : 0.18), y + (motion ? 0.03 * Math.sin(t * 8 + i) : 0), T0.glass);
      } else if (s.kind === 'tankBubble') {
        const u = frac((motion ? t / 2.6 : 0) + nb++ / Math.max(1, tankN));
        place(s, on, 0.85 * sst(u * 5) * sst((1 - u) * 9), T0.x + 0.5 + 0.035 * Math.sin(t * 3 + s.k * 2), 0.7 + 0.37 * u, T0.glass); s.f.size = 0.2 + 0.1 * u;
      }
    }
    if (motion && close && on > 0.6 && Math.abs(st.fishX[0] - (cat.x - T0.x)) < 0.1 && st.clock - st.soundAt > 3.5 && say(BLIP, 0.07)) st.blips++;
  }

  function bath(/** @type {{ x: number, y: number, z: number }} */ cat) {
    const B = NOOKS.bath, on = out.bath, t = st.t;
    let nb = 0;
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k];
      if (s.kind !== 'bathBubble') continue;
      const i = nb++, period = 5 + 0.9 * i, u = frac((motion ? t / period : 0) + i * 0.37 + 0.1);
      const x = B.x + 0.05 * i + (motion ? 0.28 * Math.sin(t * 1.1 + i * 2.1) : 0.15 * Math.sin(i * 2.1)), z = B.z + (motion ? 0.45 * Math.sin(t * 0.8 + i * 1.3) : 0.3 * Math.sin(i * 1.3));
      place(s, on, 0.8 * sst(u * 6) * (u < 0.94 ? 1 : 0), x, B.y + 0.68 + 1.4 * u, z);
      if (motion && prevU[i] > 0.9 && u < 0.2 && out.bath > 0.5 && near(cat, B.y, B.x, B.z, B.near) && say(POP, 0.06)) st.pops++;
      prevU[i] = u;
    }
  }

  function worm(/** @type {{ x: number, y: number, z: number }} */ cat) {
    const W = NOOKS.worm, on = out.worm, t = st.t;
    const ph = motion ? t % W.cycle : W.out + 2, e = ph < W.out ? 0 : ph < W.out + 3 ? sst((ph - W.out) / 3) : ph < W.out + W.len - 3 ? 1 : ph < W.out + W.len ? sst((W.out + W.len - ph) / 3) : 0;
    out.wormOut = e; const wr = motion ? 1 : 0, head = W.x + 0.62 * e;
    if (motion && e > 0.02 && !st.wormOn && near(cat, 0, W.x, W.z, W.reach)) { st.worms++; say(PIP, 0.06); }
    st.wormOn = e > 0.02;
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k];
      if (s.kind === 'worm') {
        const x = head - 0.15 * s.k, vis = x > W.x + 0.01 && e > 0.02;
        place(s, vis ? on : 0, 1, x, W.y + 0.04 + 0.04 * wr * Math.max(0, Math.sin(t * 4 - s.k * 1.3)), W.z + 0.05 * wr * Math.sin(t * 4.5 - s.k * 1.4));
      } else if (s.kind === 'wormEye') place(s, e > 0.3 ? on : 0, 1, head + 0.05, W.y + 0.12, W.z + (s.k ? 0.05 : -0.05) + 0.05 * wr * Math.sin(t * 4.5));
    }
  }

  function plane(/** @type {number} */ dt) {
    const a = st.planeAge, N = NOOKS.plane, on = out.plane;
    const flying = a >= 0 && a < N.len, u = a >= 0 ? Math.min(1, a / N.len) : 0;
    planeAt(u, P);
    const fade = fadeOf(a, N.len, N.rest, N.fade);
    const px = -P.dz, pz = P.dx; // sideways
    const bank = flying ? 0.07 * Math.sin(u * TAU * 1.3) : 0, lie = flying ? 0 : 1;
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k];
      if (s.kind === 'planeBody') place(s, on * (fade > 0 ? 1 : 0), fade, P.x, P.y, P.z);
      else if (s.kind === 'planeWing') { const sd = s.k ? 1 : -1; place(s, on * (fade > 0 ? 1 : 0), fade, P.x + px * 0.34 * sd - P.dx * 0.12, P.y + sd * bank + (flying ? 0.03 : 0) - 0.01 * lie, P.z + pz * 0.34 * sd - P.dz * 0.12); }
      else if (s.kind === 'planeNose') place(s, on * (fade > 0 ? 1 : 0), fade, P.x + P.dx * 0.38, P.y, P.z + P.dz * 0.38);
    }
    out.planeFly = flying ? u : 0;
  }

  function friend() {
    const a = st.friendAge, F = NOOKS.friend, on = out.friend;
    const p = a >= 0 ? sst(a / 1.2) * sst((F.len - a) / 1.2) : 0, blink = a >= 0 && ((a > 3 && a < 3.2) || (a > 4.4 && a < 4.6)) ? 0 : 1;
    out.friendUp = p;
    const lift = F.top + 0.1 - (1 - p) * 0.45;
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k], vis = p > 0.03 ? on : 0;
      if (s.kind === 'friendFace') place(s, vis, 1, F.x, lift, F.z);
      else if (s.kind === 'friendEye') place(s, vis * blink, 1, F.x + (s.k ? 0.1 : -0.1), lift + 0.05, F.z - 0.14);
      else if (s.kind === 'friendEar') place(s, vis, 1, F.x + (s.k ? 0.18 : -0.18), lift + 0.2, F.z - 0.02);
    }
  }

  function hourNow() { try { const h = now?.()?.getHours?.(); return Number.isFinite(h) ? h : 12; } catch { return 12; } }
  const slotsOf = (/** @type {string[]} */ ...kinds) => kinds.flatMap((kind) => slots.filter((s) => s.kind === kind));
  const sDuck = slotsOf('duckBody', 'duckHead', 'duckBeak'), sLady = slotsOf('ladyBody', 'ladyHead'), sFly = slotsOf('flyWing', 'flyBody');
  const sJar = slotsOf('jarGlow', 'jarFly'), sRain = slotsOf('rain');

  function duck(/** @type {{ x: number, y: number, z: number }} */ cat) {
    const B = NOOKS.bath, on = out.bath, t = st.t, close = near(cat, B.y, B.x, B.z, B.near + 0.6);
    const ph = motion ? 0.45 * t : 0.4, z = B.z + 0.3 * Math.sin(ph), x = B.x + (motion ? 0.1 * Math.sin(t * 0.31 + 1) : -0.05), dir = Math.cos(ph) >= 0 ? 1 : -1;
    const y = B.y + 0.62 + (motion ? 0.025 * Math.sin(t * 1.7) + (close ? 0.025 * Math.sin(t * 7) : 0) : 0);
    for (let k = 0; k < sDuck.length; k++) { const s = sDuck[k]; place(s, on, 1, x, s.kind === 'duckBody' ? y : y + (s.kind === 'duckHead' ? 0.13 : 0.1), s.kind === 'duckBody' ? z : z + dir * (s.kind === 'duckHead' ? 0.1 : 0.2)); }
    if (motion && close && !st.duckNear && out.bath > 0.5 && st.clock - st.duckAt > 20 && say(PIP, 0.06)) { st.duckAt = st.clock; st.squeaks++; }
    st.duckNear = close;
  }

  function lady(/** @type {{ x: number, y: number, z: number }} */ cat, /** @type {number} */ dt) {
    const L = NOOKS.lady, on = out.lady, close = near(cat, 0, L.x, L.z, L.near + 1.2);
    if (motion && !close && dt > 0) st.ladyPh += dt * 0.35;
    const a = st.ladyPh, x = L.x + 0.55 * Math.sin(a), z = L.z + 0.3 * Math.sin(2 * a), dx = 0.55 * Math.cos(a), dz = 0.6 * Math.cos(2 * a), l = Math.hypot(dx, dz) || 1;
    for (let k = 0; k < sLady.length; k++) { const s = sLady[k], h = s.kind === 'ladyHead'; place(s, on, 1, x + (h ? 0.05 * dx / l : 0), L.y + (h ? 0.0 : 0.012), z + (h ? 0.05 * dz / l : 0)); }
  }

  function butterfly() {
    const Y = NOOKS.fly, on = out.fly, t = st.t, ph = motion ? t % Y.cycle : 0;
    const e = motion ? sst((ph - 50) / 4) * (1 - sst((ph - 60) / 4)) : 1; out.flyRest = e;
    const fx = Y.x + Y.rx * Math.sin(0.31 * t), fz = Y.z + Y.rz * Math.sin(0.23 * t + 1), fy = Y.y + 0.35 * Math.sin(0.9 * t), R = Y.rest;
    let dx = 0.31 * Y.rx * Math.cos(0.31 * t), dz = 0.23 * Y.rz * Math.cos(0.23 * t + 1); const l = Math.hypot(dx, dz) || 1; dx = motion ? dx / l : 1; dz = motion ? dz / l : 0;
    const x = fx + (R.x - fx) * e, y = fy + (R.y - fy) * e, z = fz + (R.z - fz) * e;
    const flap = motion ? 0.5 + 0.5 * Math.sin(t * (e > 0.5 ? 4 : 15)) : 1, w = 0.09 + 0.1 * flap;
    for (let k = 0; k < sFly.length; k++) { const s = sFly[k]; if (s.kind === 'flyBody') place(s, on, 1, x, y, z); else { const sd = s.k ? 1 : -1; place(s, on, 1, x - dz * w * sd, y + 0.02, z + dx * w * sd); s.f.size = 0.45 + 0.4 * flap; } }
  }

  function jar() {
    const J = NOOKS.jar, on = out.jar, t = st.t;
    for (let k = 0; k < sJar.length; k++) { const s = sJar[k]; if (s.kind === 'jarGlow') place(s, on, s.g, J.x, J.y + 0.1, J.z); else { const a = (motion ? t * (0.5 + 0.2 * s.k) : 0) + s.k * 2.1; place(s, on, 1, J.x + 0.09 * Math.sin(a), J.y + 0.1 + 0.07 * Math.sin(a * 1.3 + s.k), J.z + 0.09 * Math.cos(a)); } }
  }

  function rainbow() {
    const R = NOOKS.rain, a = st.rainAge, on = out.plane, n = sRain.length;
    const env = a < 0 ? 0 : sst(a / R.fade) * sst((R.len - a) / R.fade); out.rainUp = env;
    for (let k = 0; k < n; k++) { const f = n > 1 ? k / (n - 1) : 0; place(sRain[k], on * (env > 0.02 ? 1 : 0), 0.75 * env, R.x0 + (R.x1 - R.x0) * f + (a > 0 ? 0.03 * a : 0), 0.04, R.z - 0.4 * Math.sin(Math.PI * f)); }
  }

  const sBat = slotsOf('batBody', 'batWing', 'batMid', 'batTip', 'batEye'), sDrip = slotsOf('dripDrop', 'dripRing'), sSnail = slotsOf('snailShell', 'snailBody', 'snailStalk', 'snailSwirl', 'snailTail');
  const sBall = slotsOf('ballBody', 'ballStripe'), sMarble = slotsOf('marble', 'marbleGlint');

  function bat() {
    const B = NOOKS.bat, on = out.bat * (motion && (st.batForce || batDay(dayKey)) ? 1 : 0), ph = motion ? st.t % B.cycle : 0, e = sst((ph - B.at) / 0.8) * sst((B.at + B.len - ph) / 0.8); out.batOpen = on > 0 ? e : 0;
    for (let k = 0; k < sBat.length; k++) {
      const s = sBat[k], y = ATTIC + B.hang, sd = s.k ? 1 : -1;
      if (s.kind === 'batBody') place(s, on, 1, B.x, y, B.z);
      else if (s.kind === 'batWing') place(s, on, 1, B.x + sd * (0.06 + 0.3 * e), y + 0.04 - 0.05 * e, B.z);
      else if (s.kind === 'batMid') place(s, e > 0.15 ? on : 0, 1, B.x + sd * (0.08 + 0.52 * e), y + 0.02 - 0.08 * e, B.z);
      else if (s.kind === 'batTip') place(s, e > 0.15 ? on : 0, 1, B.x + sd * (0.1 + 0.8 * e), y - 0.04 - 0.2 * e, B.z);
      else place(s, e > 0.4 ? on : 0, 1, B.x + (s.k ? 0.05 : -0.05), y - 0.1, B.z - 0.07);
    }
  }

  function drip(/** @type {number} */ dt) {
    const D = NOOKS.drip, on = out.drip, t = st.t, ph = motion ? t % D.cycle : 0, y0 = CELLAR + D.top, fl = 3.5, land = 4.1;
    const fall = ph < fl ? 0 : ph < land ? (ph - fl) / (land - fl) : 1;
    if (motion && on > 0.5 && ph >= land && st.dripAt !== Math.floor(t / D.cycle) && dt > 0) { st.dripAt = Math.floor(t / D.cycle); say(BLIP, 0.04); }
    for (let k = 0; k < sDrip.length; k++) {
      const s = sDrip[k];
      if (s.kind === 'dripDrop') { const hang = motion ? 0.6 + 0.45 * sst(ph / fl) : 0.82; place(s, ph < land || !motion ? on : 0, 1, D.x, y0 - fall * fall * (D.top - 0.05), D.z); s.f.size = hang; }
      else { const u = (ph - land - 0.25 * s.k) / 1.2; place(s, motion && u > 0 && u < 1 ? on : 0, 0.5 * (1 - u) * sst(u * 8), D.x, CELLAR + 0.03, D.z); s.f.size = 0.75 + 1.65 * u; }
    }
  }

  function snail(/** @type {{ x: number, y: number, z: number }} */ cat) {
    const S = NOOKS.snail, on = out.snail, t = st.t, close = near(cat, 0, S.x, S.z, S.near), a = motion ? 0.045 * t : 0, x = S.x + S.span * Math.sin(a), dir = motion ? (Math.cos(a) >= 0 ? 1 : -1) : 1;
    for (let k = 0; k < sSnail.length; k++) {
      const s = sSnail[k];
      if (s.kind === 'snailShell') place(s, on, 1, x - dir * 0.06, S.y + 0.3, S.z);
      else if (s.kind === 'snailSwirl') place(s, on, 1, x - dir * 0.06, S.y + 0.32, S.z + 0.05);
      else if (s.kind === 'snailBody') place(s, on, 1, x + dir * 0.15, S.y + 0.22, S.z);
      else if (s.kind === 'snailTail') place(s, on, 1, x - dir * 0.22, S.y + 0.2, S.z);
      else place(s, on, 1, x + dir * (close ? 0.2 : 0.24), S.y + (close ? 0.27 : 0.36), S.z + (s.k ? 0.06 : -0.06));
    }
  }

  function ball() {
    const B = NOOKS.ball, a = st.ballAge, on = out.stairs, flying = a >= 0 && a < B.len, u = a >= 0 ? Math.min(1, a / B.len) : 0;
    ballAt(u, Q);
    const fade = fadeOf(a, B.len, B.rest, B.fade);
    if (flying && Q.bounce < st.ballF && u < 0.88) say(PIP, 0.05);
    st.ballF = flying ? Q.bounce : 1;
    for (let k = 0; k < sBall.length; k++) { const s = sBall[k]; place(s, on * (fade > 0 ? 1 : 0), fade, Q.x + (s.kind === 'ballStripe' ? 0.04 : 0), Q.y + (s.kind === 'ballStripe' ? 0.07 : 0), Q.z - (s.kind === 'ballStripe' ? 0.05 : 0)); }
  }

  function marble() {
    const M = NOOKS.marble, a = st.marbleAge, on = out.plane, u = a >= 0 ? Math.min(1, a / M.len) : 0, x = M.x0 + (M.x1 - M.x0) * (1 - (1 - u) ** 2);
    const fade = fadeOf(a, M.len, M.rest, M.fade), spin = a * (1 - u) * 14;
    for (let k = 0; k < sMarble.length; k++) { const s = sMarble[k]; place(s, on * (fade > 0 ? 1 : 0), fade, x + (s.kind === 'marbleGlint' ? 0.05 * Math.cos(spin) : 0), 0.1 + (s.kind === 'marbleGlint' ? 0.06 + 0.03 * Math.sin(spin) : 0), M.z - (s.kind === 'marbleGlint' ? 0.05 : 0)); }
  }

  const sHum = slotsOf('hummerBody', 'hummerWing', 'hummerThroat', 'hummerBill'), sFrog = slotsOf('frogBody', 'frogEye', 'frogLeg');
  const sPie = slotsOf('pieTin', 'pieCrust', 'pieFill', 'pieLat', 'pieSteam'), sBunny = slotsOf('bunnyBody', 'bunnyEye', 'bunnyEar', 'bunnyEarTip');
  const sBee = slotsOf('beeBody', 'beeStripe', 'beeWing'), sBoat = slotsOf('boatHull', 'boatSail'), sBalloon = slotsOf('bloonBody', 'bloonShine', 'bloonKnot', 'bloonString');

  function hummer() {
    const H = NOOKS.hummer, on = out.hum, t = st.t, ph = motion ? t % H.cycle : 0;
    const p = ph < 4 ? 0 : ph < 4.6 ? sst((ph - 4) / 0.6) : ph < 8.4 ? 1 : 1 - sst((ph - 8.4) / 0.6);
    const bob = motion ? 0.03 * Math.sin(t * 3) : 0, x = H.x + (H.bx - H.x) * p, y = H.y + (H.by - H.y) * p + bob, z = H.z + (H.bz - H.z) * p, hx = 0.8, hz = 0.6;
    const flap = motion ? 0.5 + 0.5 * Math.sin(t * 31) : 1;
    for (let k = 0; k < sHum.length; k++) {
      const s = sHum[k];
      if (s.kind === 'hummerBody') place(s, on, 1, x, y, z);
      else if (s.kind === 'hummerWing') { const sd = s.k ? 1 : -1; place(s, on, 1, x - hz * 0.17 * sd - hx * 0.04, y + 0.08, z + hx * 0.17 * sd - hz * 0.04); s.f.size = 0.35 + 0.5 * flap; }
      else if (s.kind === 'hummerThroat') place(s, on, 1, x + hx * 0.14, y - 0.03, z + hz * 0.14);
      else place(s, on, 1, x + hx * 0.3, y - 0.04, z + hz * 0.3);
    }
  }

  function frog() {
    const F = NOOKS.frog, a = st.frogAge, on = out.bath, flying = a >= 0 && a < F.len, u = a >= 0 ? Math.min(1, a / F.len) : 0;
    const fade = fadeOf(a, F.len, F.rest, F.fade), f = flying ? frac(u * F.hops) : 0, j = Math.min(1, f * 1.6), prog = flying ? (Math.floor(u * F.hops) + sst(j)) / F.hops : 1;
    if (flying && f < st.frogF && u > 0.02) say(PIP, 0.05);
    st.frogF = flying ? f : 1;
    const x = F.x0 + (F.x1 - F.x0) * prog, arc = flying ? 0.22 * Math.sin(Math.PI * j) : 0, y = UP + 0.05 + arc;
    for (let k = 0; k < sFrog.length; k++) {
      const s = sFrog[k], v = on * (fade > 0 ? 1 : 0);
      if (s.kind === 'frogBody') place(s, v, fade, x, y + 0.08, F.z);
      else if (s.kind === 'frogEye') place(s, v, fade, x + 0.1, y + 0.22, F.z + (s.k ? 0.1 : -0.1));
      else place(s, v, fade, x - 0.15, y + 0.03 + (flying ? 0.04 * Math.sin(Math.PI * j) : 0), F.z);
    }
  }

  function pie() {
    const P2 = NOOKS.pie, on = out.pie, t = st.t;
    for (let k = 0; k < sPie.length; k++) {
      const s = sPie[k];
      if (s.kind === 'pieTin') place(s, on, 1, P2.x, P2.y + 0.2, P2.z);
      else if (s.kind === 'pieCrust') place(s, on, 1, P2.x, P2.y + 0.215, P2.z);
      else if (s.kind === 'pieFill') place(s, on, 1, P2.x, P2.y + 0.23, P2.z);
      else if (s.kind === 'pieLat') place(s, on, 1, P2.x + (s.k === 0 || s.k === 3 ? -0.06 : 0.06), P2.y + 0.25 + (s.k === 0 || s.k === 2 ? 0.07 : -0.07), P2.z);
      else { const u = frac((motion ? t / 3.4 : 0.1) + s.k / 3); place(s, on, 0.45 * sst(u * 4) * sst((1 - u) * 3), P2.x + 0.12 * (s.k - 1) + 0.07 * Math.sin(u * 7 + s.k * 2), P2.y + 0.4 + 0.6 * u, P2.z); s.f.size = 0.8 + 0.8 * u; }
    }
  }

  function bunny() {
    const N = NOOKS.bunny, a = st.bunnyAge, on = out.plane, flying = a >= 0 && a < N.len, u = a >= 0 ? Math.min(1, a / N.len) : 0;
    const fade = a < 0 ? 0 : Math.min(sst(a / 0.6), sst((N.len - a) / N.fade)), still = u > 0.42 && u < 0.6;
    const p = u < 0.42 ? u / 0.42 * 0.5 : u < 0.6 ? 0.5 : 0.5 + (u - 0.6) / 0.4 * 0.5, f = frac(u * 14), hop = flying && !still ? 0.07 * 4 * f * (1 - f) : 0;
    if (flying && !still && f < st.bunnyF && u > 0.02) say(PIP, 0.04);
    st.bunnyF = flying ? f : 1;
    const x = N.x0 + (N.x1 - N.x0) * p, dir = N.x1 > N.x0 ? 1 : -1;
    for (let k = 0; k < sBunny.length; k++) {
      const s = sBunny[k], v = on * (fade > 0 ? 1 : 0);
      if (s.kind === 'bunnyBody') place(s, v, fade, x - (s.k ? dir * 0.16 : 0), 0.15 + hop + (s.k ? 0.05 : 0), N.z);
      else if (s.kind === 'bunnyEye') place(s, v, fade, x + dir * 0.05 + (s.k ? 0.1 : -0.1), 0.24 + hop + (still ? 0.02 : 0), N.z + 0.13);
      else if (s.kind === 'bunnyEar') place(s, v, fade, x + dir * 0.03 + (s.k ? 0.09 : -0.09), 0.44 + hop + (still ? 0.04 : 0), N.z + 0.02);
      else place(s, v, fade, x + dir * 0.03 + (s.k ? 0.13 : -0.13), 0.58 + hop + (still ? 0.05 : 0) + (motion ? 0.01 * Math.sin(st.t * 9 + s.k) : 0), N.z + 0.02);
    }
  }

  function bee() {
    const E = NOOKS.bee, on = out.bee, t = st.t, a = motion ? t : 0;
    const x = E.x + E.rx * Math.sin(0.8 * a), z = E.z + E.rz * Math.sin(1.6 * a), y = E.y + 0.1 * Math.sin(2.3 * a);
    let dx = motion ? E.rx * 0.8 * Math.cos(0.8 * a) : 1, dz = motion ? E.rz * 1.6 * Math.cos(1.6 * a) : 0; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const flap = motion ? 0.5 + 0.5 * Math.sin(t * 40) : 1;
    for (let k = 0; k < sBee.length; k++) {
      const s = sBee[k];
      if (s.kind === 'beeBody') place(s, on, 1, x, y, z);
      else if (s.kind === 'beeStripe') place(s, on, 1, x + dx * 0.045, y + 0.015, z + dz * 0.045);
      else { const sd = s.k ? 1 : -1; place(s, on, 0.8, x - dz * 0.09 * sd - dx * 0.03, y + 0.07, z + dx * 0.09 * sd - dz * 0.03); s.f.size = 0.25 + 0.3 * flap; }
    }
  }

  function boat(/** @type {{ x: number, y: number, z: number }} */ cat) {
    const B = NOOKS.bath, O = NOOKS.boat, on = out.bath, t = st.t, close = near(cat, B.y, B.x, B.z, B.near + 0.6);
    const sw = motion ? Math.sin(0.28 * t + 2) : 0.3, x = B.x + O.dx + (motion ? 0.06 * Math.sin(0.5 * t) : 0), z = B.z + O.dz * sw, rock = motion ? 0.025 * Math.sin(t * (close ? 2.6 : 1.4)) : 0, y = B.y + 0.6 + (motion ? 0.015 * Math.sin(t * 1.9 + 1) : 0);
    for (let k = 0; k < sBoat.length; k++) {
      const s = sBoat[k];
      if (s.kind === 'boatHull') place(s, on, 1, x + (s.k ? 0.11 : -0.07), y, z);
      else place(s, on, 1, x - 0.03 + rock * (s.k + 1) * 2, y + 0.1 + 0.095 * s.k + (s.k === 2 ? 0.01 : 0), z);
    }
  }

  function balloon() {
    const B = NOOKS.balloon, a = st.balloonAge, on = out.plane, fade = fadeOf(a, B.len, B.rest, B.fade);
    const top = WALL_H - 0.55, h = 0.4 + (top - 0.4) * sst(a / B.rise), sway = a > 0 ? 0.25 * Math.sin(a * 0.5) * sst(a / 3) : 0, x = B.x + sway, z = B.z, bob = a > B.rise ? 0.05 * Math.sin((a - B.rise) * 1.1) : 0, y = h + bob;
    for (let k = 0; k < sBalloon.length; k++) {
      const s = sBalloon[k], v = on * (fade > 0 ? 1 : 0);
      if (s.kind === 'bloonBody') place(s, v, fade, x, y, z);
      else if (s.kind === 'bloonShine') place(s, v, 0.7 * fade, x - 0.09, y + 0.12, z + 0.1);
      else if (s.kind === 'bloonKnot') place(s, v, fade, x, y - 0.25, z);
      else place(s, v, fade, x - 0.05 * Math.sin(a * 0.9 + s.k) * (s.k + 1) * 0.5, y - 0.38 - 0.16 * s.k, z);
    }
  }

  const sOwl = slotsOf('owlBody', 'owlBelly', 'owlEye', 'owlPupil', 'owlEar', 'owlBeak'), sTop = slotsOf('topBody', 'topBand', 'topKnob');
  const sMoth = slotsOf('mothBody', 'mothWing'), sFeath = slotsOf('owlFeather'), sCrick = slotsOf('cricketBody', 'cricketHead', 'cricketLeg', 'cricketFeeler'), sPin = slotsOf('pinStick', 'pinHub', 'pinVane');
  const C1 = { x: 0, z: 0 }, C2 = { x: 0, z: 0 };

  function owl(/** @type {{ x: number, y: number, z: number }} */ cat) {
    const O = NOOKS.owl, on = out.owl, t = st.t, asleep = motion && st.hour >= O.from && st.hour < O.to;
    const look = motion && !asleep && near(cat, 0, O.x, O.z, O.reach) ? Math.max(-1, Math.min(1, (cat.x - O.x) / 4)) : 0;
    const open = asleep ? 0 : motion && frac(t / 7 + 0.3) < 0.03 ? 0 : 1, breathe = motion ? 0.03 * Math.sin(t * 1.6) : 0, twitch = motion && frac(t / 11) < 0.04 ? 0.03 : 0;
    for (let k = 0; k < sOwl.length; k++) {
      const s = sOwl[k], sd = s.k ? 1 : -1;
      if (s.kind === 'owlBody') { place(s, on, 1, O.x, O.y + 0.17, O.z); s.f.size = s.size + breathe; }
      else if (s.kind === 'owlBelly') place(s, on, 1, O.x, O.y + 0.12, O.z + 0.05);
      else if (s.kind === 'owlEar') place(s, on, 1, O.x + sd * 0.1, O.y + 0.38 + (s.k ? twitch : 0), O.z);
      else if (s.kind === 'owlEye') place(s, open ? on : 0, 1, O.x + sd * 0.085 + look * 0.01, O.y + 0.27, O.z + 0.1);
      else if (s.kind === 'owlPupil') { place(s, on, 1, O.x + sd * 0.085 + look * 0.02, O.y + (asleep ? 0.255 : 0.27), O.z + 0.12); s.f.size = asleep ? 0.09 : 0.17; s.f.g = on > 0 && (open || asleep) ? 1 : 0; }
      else place(s, on, 1, O.x + look * 0.01, O.y + 0.2, O.z + 0.12);
    }
    const close = near(cat, 0, O.x, O.z, O.near);
    if (motion && close && !st.owlNear && !asleep && out.owl > 0.5 && st.clock - st.owlAt > 25 && say(PIP, 0.05)) { st.owlAt = st.clock; st.hoots++; }
    st.owlNear = close;
  }

  function top() {
    const T = NOOKS.top, a = st.topAge, on = out.top, flying = a >= 0 && a < T.len, u = a >= 0 ? Math.min(1, a / T.len) : 0;
    const fade = fadeOf(a, T.len, T.rest, T.fade), lie = sst((u - 0.84) / 0.08), wob = flying ? 0.02 + 0.07 * u * u : 0;
    const cx = T.x + 0.55 * Math.sin(u * 5.2) * (1 - 0.4 * u), cz = T.z + 0.35 * Math.sin(u * 3.4 + 1), spin = a * 22, y0 = ATTIC + 0.03;
    if (flying && lie > 0.5 && st.topF < 0.5) say(PIP, 0.05);
    st.topF = flying ? lie : 1;
    for (let k = 0; k < sTop.length; k++) {
      const s = sTop[k], v = on * (fade > 0 ? 1 : 0), w = flying && lie < 0.5 ? wob * Math.sin(a * 9) : 0;
      if (s.kind === 'topBody') place(s, v, fade, cx, y0 + 0.07 - 0.03 * lie, cz);
      else if (s.kind === 'topBand') { place(s, v, fade, cx + w + 0.07 * lie, y0 + 0.11 - 0.07 * lie, cz); s.f.rgb = flying && lie < 0.5 && frac(spin / TAU * 2) < 0.5 ? TOPR : TOPW; }
      else place(s, v, fade, cx + 2 * w + 0.15 * lie, y0 + 0.16 - 0.12 * lie, cz);
    }
  }

  function moth() {
    const J = NOOKS.jar, M = NOOKS.moth, on = out.jar, a = motion ? st.t : 0, flap = motion ? 0.5 + 0.5 * Math.sin(st.t * 17) : 1;
    for (let k = 0; k < sMoth.length; k++) { const s = sMoth[k]; place(s, on, 1, J.x + M.r * Math.sin(0.7 * a + 1) + 0.1, J.y + M.up + 0.12 * Math.sin(1.9 * a), J.z + M.r * Math.cos(0.7 * a + 1)); if (k) s.f.size = 0.26 + 0.24 * flap; }
  }

  function feather() {
    const O = NOOKS.owl, F = NOOKS.feather, u = motion ? (st.t % F.cycle) / F.fall : 2, v = u < 1 ? 1 : 0;
    for (let k = 0; k < sFeath.length; k++) place(sFeath[k], out.owl * v, 0.8 * sst(u * 8) * sst((1 - u) * 8), O.x + 0.12 + 0.2 * Math.sin(u * 9), O.y - u * (O.y - 0.04), O.z + 0.2 + 0.1 * Math.sin(u * 5));
  }

  function cricket(/** @type {{ x: number, y: number, z: number }} */ cat) {
    const C = NOOKS.cricket, on = out.cricket, t = st.t, h = motion ? Math.floor(t / C.cycle) : 0, ph = motion ? (t - h * C.cycle) / 0.4 : 1, j = Math.min(1, ph);
    cricketSpot(h, C2); cricketSpot(h - 1, C1);
    const e = sst(j), x = C1.x + (C2.x - C1.x) * e, z = C1.z + (C2.z - C1.z) * e, arc = j < 1 ? 0.18 * Math.sin(Math.PI * j) : 0, dir = C2.x >= C1.x ? 1 : -1, y = CELLAR + 0.05 + arc;
    if (motion && h !== st.hopN) { if (st.hopN >= 0 && out.cricket > 0.5 && h % 3 === 0 && near(cat, CELLAR, x, z, C.near) && say(PIP, 0.04)) st.crickets++; st.hopN = h; }
    for (let k = 0; k < sCrick.length; k++) {
      const s = sCrick[k];
      if (s.kind === 'cricketBody') place(s, on, 1, x, y, z);
      else if (s.kind === 'cricketHead') place(s, on, 1, x + dir * 0.1, y + 0.02, z);
      else if (s.kind === 'cricketLeg') place(s, on, 1, x - dir * (j < 1 ? 0.12 : 0.06), y + (j < 1 ? 0 : 0.07), z + 0.03);
      else place(s, on, 1, x + dir * 0.16, y + 0.08 + (motion ? 0.02 * Math.sin(t * 6 + s.k * 2) : 0), z + (s.k ? 0.04 : -0.04));
    }
  }

  function pinwheel(/** @type {{ x: number, y: number, z: number }} */ cat, /** @type {number} */ dt) {
    const P = NOOKS.pin, on = out.pin, close = near(cat, UP, P.x, P.z, P.near);
    if (motion && dt > 0) { st.pinW += ((close ? 7 : 1.4) - st.pinW) * Math.min(1, dt * 1.5); st.pinA += st.pinW * dt; }
    const a = motion ? st.pinA : 0.4, cy = P.y + 0.26;
    for (let k = 0; k < sPin.length; k++) {
      const s = sPin[k];
      if (s.kind === 'pinStick') place(s, on, 1, P.x, P.y + 0.12, P.z);
      else if (s.kind === 'pinHub') place(s, on, 1, P.x, cy, P.z + 0.03);
      else { const an = a + s.k * Math.PI / 2; place(s, on, 1, P.x + 0.1 * Math.cos(an), cy + 0.1 * Math.sin(an), P.z); }
    }
  }

  const sEgg = slotsOf('eggRim', 'eggBody', 'eggTop', 'chickBody', 'chickHead', 'chickBeak', 'chickEye', 'eggSpeck'), sYarn = slotsOf('yarnBall', 'yarnThread'), sLetter = slotsOf('letterBody', 'letterSeal');

  function egg() {
    const E = NOOKS.egg, a = st.eggAge, on = out.egg, fade = fadeOf(a, E.len, E.rest, E.fade), v = on * (fade > 0 ? 1 : 0), cracked = a >= E.hatch;
    if (a >= 0) for (const c of [E.hatch, 6.2]) if (st.eggPrev < c && a >= c) say(PIP, 0.05);
    st.eggPrev = a;
    const wob = a > 1.4 && !cracked ? 0.03 * Math.sin(a * 15) * sst((a - 1.4) / 1) : 0, h = sst((a - E.hatch) / 0.8), y0 = E.y + 0.04;
    const hop = (/** @type {number} */ c) => a > c && a < c + 0.5 ? 0.1 * Math.sin(Math.PI * (a - c) / 0.5) : 0;
    const cz = E.z - 0.1 + 0.25 * sst((a - 6.2) / 0.5) - 0.2 * sst((a - 8) / 0.5), dir = a > 8.5 ? -1 : 1, cy = y0 + 0.02 + 0.1 * h + hop(6.2) + hop(8);
    const blink = frac(a / 2.6) < 0.06 ? 0 : 1;
    for (let k = 0; k < sEgg.length; k++) {
      const s = sEgg[k];
      if (s.kind === 'eggBody' || s.kind === 'eggRim') { place(s, v, fade, E.x, y0, E.z + wob); s.f.size = cracked ? s.size * 0.62 : s.size; }
      else if (s.kind === 'eggTop') { place(s, v, fade, E.x, cracked ? y0 + 0.05 : y0 + 0.07, E.z + wob + (cracked ? 0.13 : 0)); s.f.size = cracked ? 0.2 : s.size; }
      else if (s.kind === 'eggSpeck') place(s, v * (cracked ? 0 : 1), fade, E.x - 0.04, y0 + 0.07, E.z + wob - 0.02);
      else if (!cracked) place(s, 0, fade);
      else if (s.kind === 'chickBody') place(s, v, fade, E.x, cy, cz);
      else if (s.kind === 'chickHead') place(s, v, fade, E.x, cy + 0.12, cz + dir * 0.05);
      else if (s.kind === 'chickBeak') place(s, v, fade, E.x, cy + 0.12, cz + dir * 0.12);
      else place(s, v * blink, fade, E.x - 0.04, cy + 0.14, cz + dir * 0.07);
    }
  }

  function yarn() {
    const Y = NOOKS.yarn, a = st.yarnAge, on = out.yarn, fade = fadeOf(a, Y.len, Y.rest, Y.fade), v = on * (fade > 0 ? 1 : 0), u = a >= 0 ? Math.min(1, a / Y.len) : 0, e = 1 - (1 - u) ** 2;
    const px = (/** @type {number} */ q) => Y.x + 0.25 * Math.sin(q * 5), pz = (/** @type {number} */ q) => Y.z0 + (Y.z1 - Y.z0) * q;
    for (let k = 0; k < sYarn.length; k++) {
      const s = sYarn[k];
      if (s.kind === 'yarnBall') place(s, v, fade, px(e), UP + 0.1 + (u < 1 ? 0.012 * Math.sin(a * 18) : 0), pz(e));
      else { const q = Math.max(0, e - 0.1 * (s.k + 1)); place(s, v * (q > 0 ? 1 : 0), fade, px(q), UP + 0.025, pz(q)); }
    }
  }

  function letter() {
    const L = NOOKS.letter, a = st.letterAge, on = out.plane, fade = fadeOf(a, L.len, L.rest, L.fade), v = on * (fade > 0 ? 1 : 0), u = a >= 0 ? Math.min(1, a / L.len) : 0;
    if (a >= 0 && st.letterPrev < L.len && a >= L.len) say(PIP, 0.05);
    st.letterPrev = a;
    const x = L.x * u + 0.12 * Math.sin(u * 9) * (1 - u), y = 0.05 + 0.9 * (1 - u) ** 1.6, z = L.z0 + (L.z - L.z0) * u, tilt = u < 1 ? 0.05 * Math.sin(a * 7) : 0;
    for (let k = 0; k < sLetter.length; k++) {
      const s = sLetter[k];
      if (s.kind === 'letterBody') place(s, v, fade, x + (s.k ? 0.08 : -0.08), y + (s.k ? tilt : -tilt), z);
      else place(s, v, fade, x, y + 0.01, z + 0.01);
    }
  }

  const sNote = slotsOf('noteHead', 'noteStem'), sTower = slotsOf('block'), sBloom = slotsOf('bloomCentre', 'bloomStem', 'bloomLeaf', 'bloomPetal');
  const TOWF = [[-0.5, 0.15], [-0.9, -0.3], [-0.35, -0.6], [-1.1, 0.35]], clamp01 = (/** @type {number} */ u) => u < 0 ? 0 : u > 1 ? 1 : u;
  // the moment's own fade and its `on` (the room she is in)
  const phase = (/** @type {{ len: number, rest: number, fade: number }} */ D, /** @type {number} */ a, /** @type {number} */ on) => { const fade = fadeOf(a, D.len, D.rest, D.fade); return [fade, on * (fade > 0 ? 1 : 0)]; };

  function notes() {
    const D = NOOKS.note, a = st.noteAge, [fade, v] = phase(D, a, out.note);
    for (let k = 0; k < sNote.length; k++) {
      const s = sNote[k], i = s.kind === 'noteHead' ? s.k : s.k >> 1, u = clamp01((a - 1.4 * i) / 4.5), st2 = s.kind === 'noteHead' ? 0 : 0.12 + 0.1 * (s.k & 1);
      place(s, a >= 1.4 * i ? v : 0, fade * sst(u * 5) * sst((1 - u) * 5), D.x - 0.5 + 0.5 * i + 0.12 * Math.sin(u * 7 + 2 * i) + (st2 ? 0.1 : 0), D.y + 1.1 * u + st2, D.z - 0.6 * u);
    }
  }

  function tower() {
    const D = NOOKS.tower, a = st.towerAge, [fade, v] = phase(D, a, out.tower), P = D.topple;
    for (let k = 0; k < sTower.length; k++) {
      const s = sTower[k], e = sst((a - P - 0.1 * s.k) / 0.9), base = UP + 0.1 + 0.2 * s.k, sway = a > 1 && a < P ? 0.04 * (s.k + 1) * Math.sin(a * (5 + a)) * sst((a - 1) / (P - 1)) : 0;
      place(s, v, fade, D.x + sway + TOWF[s.k][0] * e, base + (UP + 0.1 - base) * e + 0.3 * Math.sin(Math.PI * e), D.z + TOWF[s.k][1] * e);
    }
  }

  function bloom() {
    const D = NOOKS.bloom, a = st.bloomAge, [fade, v] = phase(D, a, out.bloom), u = sst(a / 6), pu = sst((a - 5) / 3), h = 0.05 + 0.55 * u, sw = 0.02 * u * Math.sin(st.t * 1.3);
    for (let k = 0; k < sBloom.length; k++) {
      const s = sBloom[k], r = 0.15 * pu, an = Math.PI / 2 + s.k * 1.2566;
      if (s.kind === 'bloomStem') place(s, u > s.k / 4 ? v : 0, fade, D.x + sw * (s.k + 1) / 4, 0.05 + h * (s.k + 1) / 4, D.z);
      else if (s.kind === 'bloomLeaf') place(s, u > 0.45 ? v : 0, fade, D.x + (s.k ? 0.13 : -0.13) * sst((u - 0.4) / 0.4), 0.1 + h * 0.45, D.z);
      else if (s.kind === 'bloomCentre') { place(s, u > 0.8 ? v : 0, fade, D.x + sw, 0.05 + h, D.z); s.f.size = s.size * (0.5 + 0.5 * pu); }
      else place(s, pu > 0.05 ? v : 0, fade, D.x + sw + r * Math.cos(an), 0.05 + h + r * Math.sin(an), D.z + 0.4 * r * Math.cos(an));
    }
  }

  const sToast = slotsOf('toastSlice', 'toasterBody', 'toastWisp'), sBoot = slotsOf('mouseHead', 'mouseEar', 'mouseNose', 'mouseEye', 'bootLeg', 'bootToe'), sMob = slotsOf('mobString', 'mobHub', 'mobStar');

  function toast() {
    const D = NOOKS.toast, a = st.toastAge, [fade, v] = phase(D, a, out.toast), q = a - D.pop, u = sst(q / 0.25), spring = q > 0 ? 0.03 * Math.sin(q * 14) * Math.exp(-q * 3) : 0;
    if (a >= 0 && st.toastPrev < D.pop && a >= D.pop) say(PIP, 0.05);
    st.toastPrev = a;
    for (let k = 0; k < sToast.length; k++) {
      const s = sToast[k], sx = (s.k ? 1 : -1) * 0.17;
      if (s.kind === 'toastSlice') place(s, a >= D.pop ? v : 0, fade, D.x + sx, D.y + 0.24 + 0.26 * u + spring, D.z);
      else if (s.kind === 'toasterBody') place(s, v, fade, D.x + sx, D.y + 0.2, D.z);
      else { const w = frac(q / 3 + s.k * 0.5); place(s, q > 0 ? v : 0, fade * 0.7 * sst(w * 4) * sst((1 - w) * 3), D.x + (s.k ? 0.1 : -0.1) + 0.05 * Math.sin(w * 6 + s.k * 3), D.y + 0.55 + 0.5 * w, D.z); }
    }
  }

  function boots() {
    const D = NOOKS.boot, a = st.bootAge, [fade, v] = phase(D, a, out.plane), u = sst((a - D.up) / 1.2) * (1 - sst((a - D.down) / 1.0)), blink = frac(a / 2.4) < 0.07 ? 0 : 1, wig = 0.012 * Math.sin(a * 9);
    if (a >= 0 && st.bootPrev < D.up + 1.2 && a >= D.up + 1.2) say(PIP, 0.04);
    st.bootPrev = a;
    for (let k = 0; k < sBoot.length; k++) {
      const s = sBoot[k], hx = D.x, hy = 0.32 + 0.22 * u, m = u > 0.03 ? v : 0;
      if (s.kind === 'mouseHead') place(s, m, fade, hx, hy, D.z);
      else if (s.kind === 'mouseEar') place(s, m, fade, hx + (s.k ? 0.12 : -0.12) + wig * (s.k ? 1 : -1), hy + 0.15, D.z);
      else if (s.kind === 'mouseNose') place(s, m, fade, hx + 0.06, hy - 0.03, D.z + 0.05);
      else if (s.kind === 'mouseEye') place(s, m * blink, fade, hx + 0.06 + (s.k ? 0.07 : -0.03), hy + 0.05, D.z + 0.05);
      else if (s.kind === 'bootLeg') place(s, v, fade, D.x + 0.6 * (s.k >> 1), 0.13 + 0.23 * (s.k & 1), D.z + 0.02);
      else place(s, v, fade, D.x + 0.6 * s.k + 0.2, 0.1, D.z + 0.02);
    }
  }

  function mobile() {
    const D = NOOKS.mobile, on = out.mobile, t = st.t, hy = D.y + 0.1;
    for (let k = 0; k < sMob.length; k++) {
      const s = sMob[k], i = s.k, sw = 0.06 * Math.sin(t * 0.7 + i * 2), sx = D.x + (i - 1) * 0.34 + sw, sy = D.y - 0.2 - 0.09 * (i & 1) + 0.02 * Math.sin(t * 1.1 + i * 2);
      if (s.kind === 'mobHub') place(s, on, 1, D.x, hy, D.z);
      else if (s.kind === 'mobString') place(s, on, 1, (D.x + (D.x + (i - 1) * 0.34 + sw)) / 2, (hy + sy + 0.1) / 2, D.z);
      else place(s, on, 1, sx, sy, D.z);
    }
  }

  const sJack = slotsOf('jackSpring', 'jackHead', 'jackHat', 'jackNose', 'jackBox'), sTrunk = slotsOf('trunkGlow', 'trunkCoin', 'trunkFlap'), sMeteor = slotsOf('meteorTail', 'meteorHead'), sCake = slotsOf('cakePlate', 'cakeBase', 'cakeTop', 'cakeFlame', 'cakeSmoke'), sGlobe = slotsOf('globeWake', 'globeShip', 'globeSail'), sDream = slotsOf('dreamTrail', 'dreamCloud', 'dreamStar'), sCup = slotsOf('cupSaucer', 'cupBody', 'cupHandle', 'cupWisp'), sRobot = slotsOf('robotBody', 'robotHead', 'robotEye', 'robotKey', 'robotAnt', 'robotFoot'), sCandle = slotsOf('candleJar', 'candleFlame', 'candleWax', 'candleGlow', 'candleSmoke'), sBook = slotsOf('bookCover', 'bookPage', 'bookSpark', 'bookSpine', 'bookMark', 'bookLine'), sTeddy = slotsOf('teddyBody', 'teddyHead', 'teddyEar', 'teddySnout', 'teddyEye', 'teddyNose', 'teddyBow'), sSnow = slotsOf('snowBase', 'snowDome', 'snowHouse', 'snowFlake'), sTrain = slotsOf('trainBoiler', 'trainCab', 'trainChimney', 'trainCar', 'trainPuff'), sKnit = slotsOf('knitBall', 'knitBand', 'knitStrand'), sKettle = slotsOf('kettleLid', 'kettleWisp'), sSold = slotsOf('soldBody', 'soldHead', 'soldHat', 'soldDrum', 'soldStick'), sSpid = slotsOf('spidBody', 'spidHead', 'spidLeg', 'spidThread'), sClk = slotsOf('clkBody', 'clkFace', 'clkRim', 'clkHand', 'clkBell', 'clkHammer'), sMet = slotsOf('metBase', 'metBody', 'metTop', 'metRod', 'metWeight'), sCrad = slotsOf('cradBase', 'cradBar', 'cradPost', 'cradBall'), sHam = slotsOf('hamBase', 'hamBody', 'hamBelly', 'hamHead', 'hamNose', 'hamEar', 'hamRing', 'hamLeg'), nHamRing = sHam.filter((s) => s.kind === 'hamRing').length, sLamp = slotsOf('lampBase', 'lampCap', 'lampBlob', 'lampGlass'), sHg = slotsOf('hgGlass', 'hgSand', 'hgCap', 'hgStream'), sWren = slotsOf('wrenBody', 'wrenBreast', 'wrenHead', 'wrenBeak', 'wrenTail'), sLarva = slotsOf('larvaHead', 'larvaBody', 'larvaFeel');

  function robot() {
    const D = NOOKS.robot, a = st.robotAge, [fade, v] = phase(D, a, out.robot), u = clamp01((a - D.start) / D.walk), e = 1 - (1 - u) * (1 - u), dist = (D.x1 - D.x0) * e, walking = u > 0 && u < 1;
    if (a >= 0 && st.robotPrev < D.start + D.walk && a >= D.start + D.walk) say(PIP, 0.04);
    st.robotPrev = a;
    const x = D.x0 + dist, step = dist / 0.3 * Math.PI, bob = walking ? 0.012 * Math.abs(Math.sin(step)) : 0, rock = walking ? 0.014 * Math.sin(step) : 0, th = 4.5 * D.walk * e + (a < D.start ? a * 3 : 0), sway = 0.05 * (1 - u) * Math.sin(a * 5);
    for (let k = 0; k < sRobot.length; k++) {
      const s = sRobot[k];
      if (s.kind === 'robotBody') place(s, v, fade, x + rock, 0.32 + bob, D.z);
      else if (s.kind === 'robotHead') place(s, v, fade, x + rock * 1.5 + 0.03, 0.6 + bob, D.z);
      else if (s.kind === 'robotEye') place(s, v, fade, x + 0.1 + (s.k ? 0.07 : -0.03) + rock * 1.5, 0.62 + bob, D.z + 0.04);
      else if (s.kind === 'robotAnt') place(s, v, fade, x + 0.03 + rock * 2 + sway, 0.83 + bob, D.z);
      else if (s.kind === 'robotKey') place(s, v, fade, x - 0.3 + rock + 0.13 * Math.cos(th + s.k * Math.PI), 0.36 + bob + 0.13 * Math.sin(th + s.k * Math.PI), D.z);
      else { const sw = walking ? Math.sin(step + s.k * Math.PI) : 0; place(s, v, fade, x + 0.09 * (s.k ? 1 : -1) + 0.06 * sw, 0.11 + 0.05 * Math.max(0, walking ? Math.cos(step + s.k * Math.PI) : 0), D.z); }
    }
  }

  function book() {
    const D = NOOKS.book, a = st.bookAge, [fade, v] = phase(D, a, out.book), u = clamp01((a - D.lift) / (D.len - 1.2 - D.lift)), th = Math.PI / 2 + TAU * sst(u), p = a < 0 ? 0 : sst((a - D.lift) / 1.2) * sst((D.len - a) / 1.2), fl = Math.sin(a * 14) * p, q = 1 - p;
    if (a >= 0 && st.bookPrev < D.lift && a >= D.lift) say(PIP, 0.04);
    st.bookPrev = a;
    const ca = Math.cos(th), sa = Math.sin(th), x = D.cx + D.r * ca, z = D.cz + D.r * sa, y = D.y + p * (0.75 + 0.12 * Math.sin(a * 2.2)), rx = ca * p + q, rz = sa * p;
    for (let k = 0; k < sBook.length; k++) {
      const s = sBook[k], sd = s.k ? 1 : -1, kd = s.kind, at = (/** @type {number} */ o, /** @type {number} */ dy, g = fade) => place(s, v, g, x + rx * o, y + dy, z + rz * o);
      if (kd === 'bookCover') place(s, v, fade, x, y, z);
      else if (kd === 'bookPage') { at(-0.125 * q + sd * p * (0.225 + 0.06 * fl), 0.04 * sd * q + p * (0.12 + 0.1 * (0.5 + 0.5 * fl))); s.f.size = 0.09 + 0.11 * p; }
      else if (kd === 'bookSpine') at(0.07, 0.07 * (s.k - 1));
      else if (kd === 'bookMark') at(0.026 * BKX[s.k][0], 0.026 * BKX[s.k][1]);
      else if (kd === 'bookLine') at(-0.125 + 0.015 * (s.k % 2 * 2 - 1), 0.04 * ((s.k >> 1) - 1), fade * q);
      else { const b = 0.35 + 0.35 * s.k; place(s, p > 0.05 ? v : 0, fade * p * 0.9, x + sa * b, y - 0.05, z - ca * b); s.f.size = (0.24 - 0.06 * s.k) * (0.75 + 0.25 * Math.sin(a * 9 + s.k * 2)); }
    }
  }

  function teddy(/** @type {{ x: number, y: number, z: number }} */ cat) {
    const D = NOOKS.teddy, on = out.teddy, t = st.t, look = motion && near(cat, UP, D.x, D.z, D.reach) ? clamp01(Math.abs(cat.x - D.x) / 4) * Math.sign(cat.x - D.x) : 0, sw = motion ? 0.012 * Math.sin(t * 0.8) : 0, open = motion && frac(t / 6 + 0.5) < 0.03 ? 0 : 1;
    for (let k = 0; k < sTeddy.length; k++) {
      const s = sTeddy[k], sd = s.k ? 1 : -1, kd = s.kind, hx = D.x + sw + look * 0.025;
      if (kd === 'teddyBody') { place(s, on, 1, D.x + sw * 0.4, D.y + 0.1, D.z); s.f.size = s.size + (motion ? 0.012 * Math.sin(t * 1.5) : 0); }
      else if (kd === 'teddyHead') place(s, on, 1, hx, D.y + 0.28, D.z);
      else if (kd === 'teddyEar') place(s, on, 1, hx + sd * 0.085, D.y + 0.37 + sw * sd, D.z);
      else if (kd === 'teddySnout') place(s, on, 1, hx + look * 0.015, D.y + 0.25, D.z);
      else if (kd === 'teddyEye') place(s, open ? on : 0, 1, hx + sd * 0.045 + look * 0.015, D.y + 0.31, D.z);
      else if (kd === 'teddyNose') place(s, on, 1, hx + look * 0.02, D.y + 0.235, D.z);
      else place(s, on, 1, D.x + sw * 0.6, D.y + 0.17, D.z);
    }
  }

  function train() {
    const D = NOOKS.train, on = out.train, t = st.t, u0 = motion ? t / D.lap : 0.12;
    const at = (/** @type {number} */ u) => { const a = TAU * u; return [D.x + D.rx * Math.cos(a), D.z + D.rz * Math.sin(a)]; };
    for (let k = 0; k < sTrain.length; k++) {
      const s = sTrain[k], kd = s.kind, y = UP + 0.02 + s.size / 2; // each block sits on the rug's pile (pass 30: smaller, seated)
      if (kd === 'trainBoiler') { const p = at(u0); place(s, on, 1, p[0], y, p[1]); }
      else if (kd === 'trainCab') { const p = at(u0 - 0.042); place(s, on, 1, p[0], y, p[1]); }
      else if (kd === 'trainCar') { const p = at(u0 - 0.098 - 0.052 * s.k); place(s, on, 1, p[0], y, p[1]); }
      else if (kd === 'trainChimney') { const p = at(u0 + 0.012); place(s, on, 1, p[0], UP + 0.22 + 0.04 * s.k, p[1]); }
      else { const w = frac(motion ? t / 2.4 + 0.5 * s.k : 0), p = at(u0 - 0.02 * w + 0.01); place(s, motion ? on : 0, 0.75 * sst(w * 5) * sst((1 - w) * 2), p[0], UP + 0.3 + 0.5 * w, p[1]); s.f.size = 0.12 + 0.18 * w; }
    }
  }

  function knit() {
    const D = NOOKS.knit, on = out.knit, t = st.t, rock = motion ? Math.sin(t * 1.2) : 0, bx = D.x + 0.04 * rock;
    for (let k = 0; k < sKnit.length; k++) {
      const s = sKnit[k], kd = s.kind;
      if (kd === 'knitBall' && s.k) place(s, on, 1, D.x + 0.42, D.y + 0.1, D.z - 0.45);
      else if (kd === 'knitBall') place(s, on, 1, bx, D.y + 0.15, D.z);
      else if (kd === 'knitBand') place(s, on, 1, bx + 0.01, D.y + 0.17, D.z - 0.06);
      else { const w = (s.k + 1) / 7, sg = motion ? 0.02 * Math.sin(t * 1.1 + 4 * w) : 0; place(s, on, 1, bx - 0.12 + (D.rim - bx + 0.12) * w, D.y + 0.2 + (D.rimY - 0.2) * w - 0.1 * Math.sin(Math.PI * w), D.z + 0.02 + sg); }
    }
  }

  function kettle() {
    const D = NOOKS.kettle, on = out.kettle, t = st.t, q = motion ? frac(t / 6) : 0.9, rat = motion && q < 0.22 ? sst(Math.min(q, 0.22 - q) * 25) : 0, hop = rat * (0.025 * Math.abs(Math.sin(t * 30)) + 0.005);
    for (let k = 0; k < sKettle.length; k++) {
      const s = sKettle[k];
      if (s.kind === 'kettleLid') place(s, on, 1, D.x + 0.006 * rat * Math.sin(t * 37), D.y + hop, D.z);
      else { const w = frac(motion ? t / 2.4 + s.k / 3 : 0.2 + 0.3 * s.k), spout = s.k < 2, g = motion ? sst(w * 4) * sst((1 - w) * 2) * (0.8 + 0.2 * rat) : 0.6; place(s, on, g, spout ? D.spout + 0.12 * w + 0.03 * Math.sin(w * 7 + s.k * 3) : D.x + 0.03 * Math.sin(w * 6), (spout ? D.y - 0.09 : D.y) + 0.55 * w, D.z); s.f.size = 0.14 + 0.16 * w + 0.04 * rat; }
    }
  }

  function drummer() {
    const D = NOOKS.sold, on = out.sold, t = st.t, q = motion ? frac(t / D.cycle) * D.cycle : 99, go = motion && q < D.beat ? sst(Math.min(q, D.beat - q) * 4) : 0, ph = Math.sin(t * 17), nod = go * 0.012 * Math.abs(ph);
    for (let k = 0; k < sSold.length; k++) {
      const s = sSold[k], sd = s.k ? 1 : -1, kd = s.kind;
      if (kd === 'soldBody') place(s, on, 1, D.x, D.y + 0.22, D.z);
      else if (kd === 'soldHead') place(s, on, 1, D.x, D.y + 0.43 - nod, D.z);
      else if (kd === 'soldHat') place(s, on, 1, D.x, D.y + 0.53 - nod, D.z);
      else if (kd === 'soldDrum') place(s, on, 1, D.x, D.y + 0.1, D.z + 0.1);
      else place(s, on, 1, D.x + sd * 0.15, D.y + 0.26 + 0.1 * (1 - go) + go * 0.08 * (sd * ph > 0 ? 1 : 0.1) , D.z + 0.1);
    }
  }

  function spider() {
    const D = NOOKS.spid, on = out.spid, t = st.t, q = motion ? frac(t / D.cycle) * D.cycle : -1, u = !motion ? 0.6 : q < 3 ? sst(q / 3) : q < 9 ? 1 : q < 12 ? 1 - sst((q - 9) / 3) : 0, sway = motion ? Math.sin(t * 1.3) * 0.03 * u : 0, y = D.y - D.drop * u, tw = motion && q >= 3 && q < 9 ? 0.012 * Math.sin(t * 7) : 0;
    for (let k = 0; k < sSpid.length; k++) {
      const s = sSpid[k], sd = s.k ? 1 : -1;
      if (s.kind === 'spidBody') place(s, on, 1, D.x + sway, y, D.z);
      else if (s.kind === 'spidHead') place(s, on, 1, D.x + sway, y - 0.09, D.z);
      else if (s.kind === 'spidLeg') place(s, on, 1, D.x + sway + sd * (0.08 + tw), y - 0.025 + (motion ? 0.02 * Math.sin(t * 9 + s.k * 2) : 0), D.z);
      else place(s, on, 0.2 + 0.6 * sst(u * 6), D.x + sway * (s.k + 1) / 3, y + (D.y - y) * (s.k + 1) / 3 + 0.02, D.z);
    }
  }

  function wren() {
    const D = NOOKS.wren, on = out.wren, t = st.t, n = motion ? Math.floor(t / D.cycle) : 0, q = motion ? t - n * D.cycle : 0, dir = n % 2 ? -1 : 1, u = sst((q - 5) / 0.6), face = q < 8 ? dir : -dir;
    const z = D.z + dir * D.gap * (u - 0.5), y = D.y + 0.08 * Math.sin(Math.PI * u), pk = motion ? Math.max(0, Math.sin(q * 6)) * (q > 1 && q < 2.1 ? 1 : 0) * 0.04 : 0, fl = motion && q > 8 && q < 9 ? 0.03 * Math.sin((q - 8) * Math.PI) : 0;
    for (let k = 0; k < sWren.length; k++) {
      const s = sWren[k], kd = s.kind;
      if (kd === 'wrenBody') place(s, on, 1, D.x, y + 0.085, z);
      else if (kd === 'wrenBreast') place(s, on, 1, D.x, y + 0.07, z + face * 0.05);
      else if (kd === 'wrenHead') place(s, on, 1, D.x, y + 0.15 - pk, z + face * (0.08 + pk));
      else if (kd === 'wrenBeak') place(s, on, 1, D.x, y + 0.145 - pk, z + face * (0.135 + pk * 1.5));
      else place(s, on, 1, D.x, y + 0.11 + s.k * 0.05 + fl, z - face * (0.08 + s.k * 0.025));
    }
  }

  function alarm() {
    const D = NOOKS.clk, on = out.clk, t = st.t, q = motion ? t - Math.floor(t / D.cycle) * D.cycle : 99, go = motion && q < D.ring ? sst(Math.min(q, D.ring - q) * 4) : 0, ph = Math.sin(t * 38), sh = go * 0.008 * ph, ang = motion ? TAU * frac(t / 60) : 0;
    for (let k = 0; k < sClk.length; k++) {
      const s = sClk[k], kd = s.kind, sd = s.k ? 1 : -1;
      if (kd === 'clkBody') place(s, on, 1, D.x + sh, D.y + 0.12, D.z);
      else if (kd === 'clkFace') place(s, on, 1, D.x + sh, D.y + 0.12, D.z + 0.03);
      else if (kd === 'clkHand') place(s, on, 1, D.x + sh + 0.04 * Math.sin(ang), D.y + 0.12 + 0.04 * Math.cos(ang), D.z + 0.05);
      else if (kd === 'clkBell' || kd === 'clkRim') place(s, on, 1, D.x + sh + sd * (0.085 + go * 0.015 * ph * sd), D.y + 0.245 + go * 0.012 * Math.abs(ph), D.z + (kd === 'clkRim' ? 0.012 : 0));
      else place(s, on, 1, D.x + sh + go * 0.05 * ph, D.y + 0.27, D.z + 0.02);
    }
  }

  function metronome() {
    const D = NOOKS.met, on = out.met, a = motion ? D.swing * Math.sin(TAU * st.t / D.beat) : 0, sn = Math.sin(a), cs = Math.cos(a);
    for (let k = 0; k < sMet.length; k++) {
      const s = sMet[k], kd = s.kind, L = kd === 'metWeight' ? 0.3 : 0.16 + 0.055 * s.k;
      if (kd === 'metBase') place(s, on, 1, D.x, D.y + 0.07, D.z);
      else if (kd === 'metBody') place(s, on, 1, D.x, D.y + 0.16, D.z);
      else if (kd === 'metTop') place(s, on, 1, D.x, D.y + 0.235, D.z);
      else place(s, on, 1, D.x + L * sn, D.y + 0.1 + L * cs, D.z - 0.05);
    }
  }

  function cradle() {
    const D = NOOKS.crad, on = out.crad, sw = motion ? Math.sin(TAU * st.t / D.beat) : 0, th = motion ? [sw > 0 ? -D.arc * sw : 0, sw < 0 ? D.arc * -sw : 0] : [-0.5, 0], top = D.y + 0.225;
    for (let k = 0; k < sCrad.length; k++) {
      const s = sCrad[k], kd = s.kind, i = s.k - 2;
      if (kd === 'cradBase') place(s, on, 1, D.x, D.y + 0.025, D.z);
      else if (kd === 'cradBar') place(s, on, 1, D.x + (s.k - 2 ? (s.k ? 1 : -1) * 0.2 : 0), top, D.z);
      else if (kd === 'cradPost') place(s, on, 1, D.x + (s.k ? 1 : -1) * 0.2, D.y + 0.12, D.z);
      else { const a = i === -2 ? th[0] : i === 2 ? th[1] : 0; place(s, on, 1, D.x + i * D.gap + D.hang * Math.sin(a), top - D.hang * Math.cos(a) - 0.015, D.z); }
    }
  }

  function hamster() {
    const D = NOOKS.ham, on = out.ham, t = st.t, n = motion ? Math.floor(t / D.cycle) : 0, q = motion ? t - n * D.cycle : D.run + 1, u = Math.min(1, q / D.run), amp = Math.sin(Math.PI * u), cy = D.y + 0.29;
    const ang = motion ? TAU * (n * D.turns + D.turns * sst(u)) : 0.4, step = Math.sin(TAU * q * 3.2) * amp, by = D.y + 0.23 + 0.008 * Math.abs(step);
    for (let k = 0; k < sHam.length; k++) {
      const s = sHam[k], kd = s.kind;
      if (kd === 'hamBase') place(s, on, 1, D.x, D.y + 0.015, D.z);
      else if (kd === 'hamBody') place(s, on, 1, D.x, by, D.z + 0.01);
      else if (kd === 'hamBelly') place(s, on, 1, D.x + 0.02, by - 0.045, D.z + 0.02);
      else if (kd === 'hamHead' || kd === 'hamNose' || kd === 'hamEar') { const up = amp < 0.02 ? 0.03 : 0; place(s, on, 1, D.x + (kd === 'hamEar' ? 0 : 0.015), by + up + (kd === 'hamHead' ? 0.03 : kd === 'hamNose' ? 0.012 : 0.13), D.z - (kd === 'hamHead' ? 0.13 : kd === 'hamNose' ? 0.21 : 0.11)); }
      else if (kd === 'hamLeg') place(s, on, 1, D.x, D.y + 0.15, D.z + (s.k ? 0.06 : -0.06) + 0.05 * (s.k ? -step : step));
      else { const a = ang + TAU * s.k / Math.max(1, nHamRing); place(s, on, 1, D.x, cy + D.r * Math.sin(a), D.z + D.r * Math.cos(a)); }
    }
  }

  function hourglass() {
    const D = NOOKS.hg, on = out.hg, t = st.t, n = motion ? Math.floor(t / D.cycle) : 0, q = motion ? t - n * D.cycle : 6, u = Math.min(1, q / D.run), th = Math.PI * sst((q - D.run) / D.flip), sn = Math.sin(th), cs = Math.cos(th), y0 = D.y + 0.15;
    for (let k = 0; k < sHg.length; k++) {
      const s = sHg[k], kd = s.kind, top = s.k ? -1 : 1;
      if (kd === 'hgGlass') place(s, on, 1, D.x - top * 0.065 * sn, y0 + top * 0.065 * cs, D.z);
      else if (kd === 'hgCap') place(s, on, 1, D.x - top * 0.125 * sn, y0 + top * 0.125 * cs, D.z);
      else if (kd === 'hgSand') { const r = s.k ? u : 1 - u, dy = top * (s.k ? 0.115 - 0.045 * r : 0.03 + 0.04 * r); place(s, on, r > 0.02 ? 0.35 + 0.65 * r : 0, D.x - dy * sn, y0 + dy * cs, D.z); }
      else place(s, on, motion && u > 0.02 && u < 0.98 && th === 0 ? 1 : 0, D.x, y0 + 0.02 - 0.075 * frac(t * 2.5), D.z);
    }
  }

  function lamp() {
    const D = NOOKS.lamp, on = out.lamp, t = st.t, H = D.lift;
    for (let k = 0; k < sLamp.length; k++) {
      const s = sLamp[k], kd = s.kind;
      if (kd === 'lampBase') place(s, on, 1, D.x, D.y + 0.04, D.z);
      else if (kd === 'lampCap') place(s, on, 1, D.x, D.y + 0.34, D.z);
      else if (kd === 'lampGlass') place(s, on, 0.8, D.x, D.y + 0.13 + 0.12 * s.k, D.z);
      else { const w = motion ? 0.5 - 0.5 * Math.cos(TAU * (t / (13 + 4 * s.k) + 0.31 * s.k)) : [0.12, 0.52, 0.86][s.k]; place(s, on, 1, D.x + (motion ? 0.018 * Math.sin(t * 0.7 + 2 * s.k) : 0) + 0.012 * (s.k - 1), D.y + 0.14 + H * w * (1 - 0.18 * s.k), D.z); }
    }
  }

  function larva() {
    const D = NOOKS.larva, on = out.larva, t = st.t, c = motion ? frac(t / 3.2) : 0, a0 = motion ? TAU * frac(t / D.lap) : -1.1, sq = motion ? sst(1 - Math.abs(2 * c - 1)) : 0, gap = (0.082 - 0.03 * sq) / D.r;
    for (let k = 0; k < sLarva.length; k++) {
      const s = sLarva[k], i = s.kind === 'larvaBody' ? s.k + 1 : 0, a = a0 - gap * i, hump = s.kind === 'larvaBody' ? 0.05 * sq * Math.sin(Math.PI * (s.k + 0.5) / 4) : 0;
      if (s.kind === 'larvaFeel') { const b = a0 + 0.3; place(s, on, 1, D.x + D.r * Math.cos(b), D.y + 0.1 + 0.02 * s.k, D.z + D.r * Math.sin(b) + (s.k ? 0.025 : -0.025)); }
      else place(s, on, 1, D.x + D.r * Math.cos(a), D.y + 0.06 + hump, D.z + D.r * Math.sin(a));
    }
  }

  function snow() {
    const D = NOOKS.snow, on = out.snow, t = st.t;
    for (let k = 0; k < sSnow.length; k++) {
      const s = sSnow[k], w = frac((motion ? t / 4 : 0) + s.k * 0.37 + 0.15);
      if (s.kind === 'snowFlake') place(s, on, sst(w * 6) * sst((1 - w) * 6), D.x + 0.07 * Math.sin(w * 5 + s.k * 2.4), D.y + 0.34 - 0.22 * w, D.z);
      else place(s, on, s.kind === 'snowDome' ? 0.7 : 1, D.x, D.y + (s.kind === 'snowBase' ? 0.02 : s.kind === 'snowDome' ? 0.18 : 0.09), D.z);
    }
  }

  function candle() {
    const D = NOOKS.candle, on = out.candle, t = st.t;
    for (let k = 0; k < sCandle.length; k++) {
      const s = sCandle[k], fl = motion ? 1 + 0.2 * Math.sin(t * 9) + 0.1 * Math.sin(t * 15.7 + 1) : 1;
      if (s.kind === 'candleJar') place(s, on, 1, D.x, D.y + 0.1, D.z);
      else if (s.kind === 'candleWax') place(s, on, 1, D.x, D.y + 0.25, D.z);
      else if (s.kind === 'candleFlame') { place(s, on, 0.95, D.x + (motion ? 0.012 * Math.sin(t * 6) : 0), D.y + 0.42 + 0.02 * fl, D.z); s.f.size = 0.24 * fl; }
      else if (s.kind === 'candleGlow') place(s, on, motion ? 0.9 + 0.1 * Math.sin(t * 9) : 0.9, D.x, D.y + 0.4, D.z);
      else { const w = frac(t / 3.2); place(s, motion ? on : 0, sst(w * 4) * sst((1 - w) * 2.5) * 0.55, D.x + 0.06 * Math.sin(w * 7), D.y + 0.55 + 0.55 * w, D.z); }
    }
  }

  function jack() {
    const D = NOOKS.jack, a = st.jackAge, [fade, v] = phase(D, a, out.jack), q = a - D.pop, u = sst(q / 0.35) * (1 - sst((a - D.len + 0.8) / 0.8)), H = 0.5 * u, w = 0.05 * Math.sin(q * 6) * u;
    if (a >= 0 && st.jackPrev < D.pop && a >= D.pop) say(PIP, 0.05);
    st.jackPrev = a;
    for (let k = 0; k < sJack.length; k++) {
      const s = sJack[k], y0 = D.y + 0.3;
      if (s.kind === 'jackBox') place(s, v, fade, D.x, D.y + 0.2, D.z);
      else if (s.kind === 'jackSpring') place(s, u > 0.03 ? v : 0, fade, D.x + (s.k & 1 ? 0.04 : -0.04) * u + w * (s.k + 1) / 4, y0 + H * (s.k + 1) / 4, D.z);
      else { const hy = y0 + H + 0.18, up = s.kind === 'jackHat' ? 0.24 : 0; place(s, u > 0.03 ? v : 0, fade, D.x + w + (s.kind === 'jackNose' ? 0.01 : 0), hy + up, D.z - (s.kind === 'jackNose' ? 0.08 : 0.02)); }
    }
  }

  function trunk() {
    const D = NOOKS.trunk, a = st.trunkAge, [fade, v] = phase(D, a, out.trunk), o = sst((a - D.open) / 0.8), pulse = 0.75 + 0.25 * Math.sin(a * 4);
    if (a >= 0 && st.trunkPrev < D.open && a >= D.open) say(PIP, 0.05);
    st.trunkPrev = a;
    for (let k = 0; k < sTrunk.length; k++) {
      const s = sTrunk[k];
      if (s.kind === 'trunkFlap') { const th = 1.25 * o, free = s.k > 1 ? 0.6 : 0; place(s, v, fade, D.x + (s.k & 1 ? 0.38 : -0.38), D.y + 0.1 + free * Math.sin(th), D.z - 0.3 + free * Math.cos(th)); }
      else if (s.kind === 'trunkGlow') place(s, o > 0.02 ? v : 0, fade * o * pulse, D.x, D.y + 0.3, D.z + 0.2);
      else { const u = clamp01((a - D.open - 0.3 - 0.35 * s.k) / 2.5); place(s, u > 0 ? v : 0, fade * sst(u * 6), D.x + (s.k - 1) * 0.3 + 0.06 * Math.sin(a * 2 + s.k), D.y + 0.4 + 0.8 * sst(u) + 0.04 * Math.sin(a * 3 + s.k * 2), D.z + 0.12); }
    }
  }

  function dream() {
    const D = NOOKS.dream, a = st.dreamAge, [fade, v] = phase(D, a, out.dream);
    if (a >= 0 && st.dreamPrev < 3 && a >= 3) say(PIP, 0.04);
    st.dreamPrev = a;
    for (let k = 0; k < sDream.length; k++) {
      const s = sDream[k], big = s.kind !== 'dreamTrail', i = big ? 3 : s.k, u = sst((a - 0.8 * i) / 0.8), bob = 0.03 * Math.sin(a * 1.5 + i);
      place(s, a >= 0.8 * i ? v : 0, fade * u, D.x + 0.18 * i - 0.2 + (s.kind === 'dreamStar' ? 0.04 * Math.sin(a * 3) : 0), D.y + 0.2 * i + bob + (big ? 0.12 : 0), D.z);
    }
  }

  function meteor() {
    const D = NOOKS.meteor, a = st.meteorAge, [fade, v] = phase(D, a, out.meteor);
    if (a >= 0 && st.meteorPrev < D.fall && a >= D.fall) say(PIP, 0.04);
    st.meteorPrev = a;
    for (let k = 0; k < sMeteor.length; k++) {
      const s = sMeteor[k], head = s.kind === 'meteorHead', u = clamp01((a - D.fall) / 1.8 - (head ? 0 : 0.07 * (s.k + 1)));
      place(s, a >= D.fall && u > 0 && u < 1 ? v : 0, fade * sst(u * 8) * sst((1 - u) * 6), D.x, D.y + 0.45 - 0.9 * u, D.z + 0.5 - 1.0 * u);
    }
  }

  function cake() {
    const D = NOOKS.cake, a = st.cakeAge, [fade, v] = phase(D, a, out.cake), q = a - D.blow;
    if (a >= 0 && st.cakePrev < D.blow && a >= D.blow) say(PIP, 0.04);
    st.cakePrev = a;
    for (let k = 0; k < sCake.length; k++) {
      const s = sCake[k];
      if (s.kind === 'cakeFlame') { const lit = q < 0.3 * s.k ? 1 : 0, fl = 1 + 0.25 * Math.sin(a * 11 + s.k * 2); place(s, lit ? v : 0, fade * 0.9, D.x + (s.k - 1) * 0.1, D.y + 0.45 + 0.03 * fl, D.z); s.f.size = 0.2 * fl; }
      else if (s.kind === 'cakeSmoke') { const u = clamp01((q - 0.6) / 2); place(s, u > 0 && u < 1 ? v : 0, fade * 0.7 * sst(u * 5) * sst((1 - u) * 3), D.x + 0.05 * Math.sin(u * 7), D.y + 0.5 + 0.45 * u, D.z); }
      else place(s, v, fade, D.x, D.y + (s.kind === 'cakePlate' ? 0.03 : s.kind === 'cakeBase' ? 0.14 : 0.3), D.z);
    }
  }

  function globe() {
    const D = NOOKS.globe, on = out.globe, th = motion ? st.t * 0.6 : 0.7;
    for (let k = 0; k < sGlobe.length; k++) {
      const s = sGlobe[k], back = s.kind === 'globeWake' ? 0.5 : 0, ph = th - back;
      place(s, on, s.kind === 'globeWake' ? 0.6 : 1, D.x + D.r * Math.cos(ph), D.y + (s.kind === 'globeSail' ? 0.14 : 0), D.z + D.r * Math.sin(ph));
    }
  }

  function cup() {
    const D = NOOKS.cup, on = out.cup, t = st.t;
    for (let k = 0; k < sCup.length; k++) {
      const s = sCup[k], w = frac(t / 3 + s.k * 0.5);
      if (s.kind === 'cupWisp') place(s, on, motion ? sst(w * 4) * sst((1 - w) * 3) * 0.8 : 0.6, D.x + 0.04 * Math.sin(w * 6 + s.k * 3) + (s.k ? 0.04 : -0.04), D.y + 0.3 + (motion ? 0.4 * w : 0.2 + 0.2 * s.k), D.z);
      else place(s, on, 1, D.x + (s.kind === 'cupHandle' ? 0.24 : 0), D.y + (s.kind === 'cupSaucer' ? 0.03 : s.kind === 'cupBody' ? 0.12 : 0.13), D.z);
    }
  }

  // one rare moment: ages while it plays, else counts her time in its place and starts once when the day, the place and the slots allow
  function arm(/** @type {string} */ key, /** @type {number} */ total, /** @type {number} */ dt, /** @type {boolean} */ inside, /** @type {number} */ wait, /** @type {boolean | number} */ ok, /** @type {() => void} */ go) {
    const A = key + 'Age', N = key + 'Near';
    if (SN[A] >= 0) { SN[A] += dt; if (SN[A] >= total) SN[A] = -1; return; }
    SN[N] = inside ? SN[N] + dt : 0;
    if (motion && !SB[key + 'Done'] && ok && SN[N] >= wait) { SB[key + 'Done'] = true; SN[A] = 0; SN[key.replace(/y$/, 'ie') + 's']++; go(); }
  }
  const span = (/** @type {{ len: number, rest: number, fade: number }} */ o) => o.len + o.rest + o.fade;
  function events(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ cat) {
    const T = NOOKS.top, B = NOOKS.ball, M = NOOKS.marble, FR = NOOKS.frog, BN = NOOKS.bunny, BA = NOOKS.balloon, N = NOOKS.plane, RN = NOOKS.rain, F = NOOKS.friend, hall = inHall(cat);
    const EG = NOOKS.egg, YN = NOOKS.yarn, LT = NOOKS.letter, NT = NOOKS.note, TW = NOOKS.tower, BM = NOOKS.bloom;
    arm('meteor', span(NOOKS.meteor), dt, near(cat, ATTIC, NOOKS.meteor.x + 2.5, NOOKS.meteor.z, NOOKS.meteor.near), NOOKS.meteor.wait, meteorDay(dayKey) && sMeteor.length, () => {});
    arm('book', span(NOOKS.book), dt, near(cat, 0, NOOKS.book.cx, NOOKS.book.cz, NOOKS.book.near), NOOKS.book.wait, bookDay(dayKey) && sBook.length, () => {});
    arm('robot', span(NOOKS.robot), dt, near(cat, 0, 7.4, NOOKS.robot.z + 1.2, NOOKS.robot.near), NOOKS.robot.wait, robotDay(dayKey) && sRobot.length, () => {});
    arm('cake', span(NOOKS.cake), dt, near(cat, 0, NOOKS.cake.x, NOOKS.cake.z, NOOKS.cake.near), NOOKS.cake.wait, cakeDay(dayKey) && sCake.length, () => {});
    arm('jack', span(NOOKS.jack), dt, near(cat, UP, NOOKS.jack.x, NOOKS.jack.z - 1.5, NOOKS.jack.near), NOOKS.jack.wait, jackDay(dayKey) && sJack.length, () => {});
    arm('trunk', span(NOOKS.trunk), dt, near(cat, ATTIC, NOOKS.trunk.x, NOOKS.trunk.z + 2, NOOKS.trunk.near), NOOKS.trunk.wait, trunkDay(dayKey) && sTrunk.length, () => {});
    arm('dream', span(NOOKS.dream), dt, near(cat, UP, NOOKS.dream.x, NOOKS.dream.z, NOOKS.dream.near), NOOKS.dream.wait, dreamDay(dayKey) && sDream.length, () => {});
    arm('toast', span(NOOKS.toast), dt, near(cat, 0, NOOKS.toast.x, NOOKS.toast.z + 2.5, NOOKS.toast.near), NOOKS.toast.wait, toastDay(dayKey) && sToast.length, () => {});
    arm('boot', span(NOOKS.boot), dt, hall, NOOKS.boot.wait, bootDay(dayKey) && sBoot.length, () => {});
    arm('note', span(NT), dt, near(cat, 0, NT.x, NT.z - 2, NT.near), NT.wait, noteDay(dayKey) && sNote.length, () => say(PIP, 0.04));
    arm('tower', span(TW), dt, near(cat, UP, TW.x, TW.z, TW.near), TW.wait, towerDay(dayKey) && sTower.length, () => {});
    arm('bloom', span(BM), dt, near(cat, 0, BM.x, BM.z, BM.near), BM.wait, bloomDay(dayKey) && sBloom.length, () => {});
    arm('egg', span(EG), dt, near(cat, 0, EG.x, EG.z, EG.near), EG.wait, eggDay(dayKey) && sEgg.length, () => {});
    arm('yarn', span(YN), dt, near(cat, UP, YN.x, (YN.z0 + YN.z1) / 2, YN.near), YN.wait, yarnDay(dayKey) && sYarn.length, () => {});
    arm('letter', span(LT), dt, hall, LT.wait, letterDay(dayKey) && st.hour >= LT.from && st.hour < LT.to && sLetter.length, () => {});
    arm('top', span(T), dt, near(cat, ATTIC, T.x, T.z, T.reach), T.wait, topDay(dayKey) && sTop.length, () => { st.topF = 0; });
    arm('ball', span(B), dt, hall, B.wait, ballDay(dayKey) && sBall.length, () => { st.ballF = 1; });
    arm('marble', span(M), dt, hall, M.wait, marbleDay(dayKey) && sMarble.length, () => say(PIP, 0.04));
    arm('frog', span(FR), dt, near(cat, UP, 41.2, -0.5, 4.5), FR.wait, frogDay(dayKey) && sFrog.length, () => { st.frogF = 0; });
    arm('bunny', BN.len, dt, hall, BN.wait, bunnyDay(dayKey) && sBunny.length, () => { st.bunnyF = 0; });
    arm('balloon', span(BA), dt, hall, BA.wait, balloonDay(dayKey) && sBalloon.length, () => say(PIP, 0.04));
    arm('plane', span(N), dt, hall, N.wait, planeDay(dayKey) && slots.some((s) => s.kind === 'planeBody'), () => say(WHEE, 0.07));
    arm('rain', RN.len, dt, hall, RN.wait, rainDay(dayKey) && st.hour >= RN.from && st.hour < RN.to && sRain.length, () => say(PIP, 0.05));
    arm('friend', F.len, dt, near(cat, CELLAR, F.x, F.z, F.reach), F.wait, friendDay(dayKey) && slots.some((s) => s.kind === 'friendFace'), () => {});
    if (st.friendAge >= 3 && st.friendAge - dt < 3) say(MEW, 0.08);
  }

  return {
    out, state: st, slots,
    /** the picture page's and tests' hand: 'plane' or 'friend' starts that moment now, `age` s in. */
    force(/** @type {string} */ kind, age = 0) { if (!motion) return; if (kind === 'plane') { st.planeDone = true; st.planeAge = age; st.planes++; } else if (kind === 'rainbow') { st.rainDone = true; st.rainAge = age; st.rains++; } else if (kind === 'friend') { st.friendDone = true; st.friendAge = age; st.friends++; } else if (kind === 'ball') { st.ballDone = true; st.ballAge = age; st.balls++; st.ballF = 1; } else if (kind === 'marble') { st.marbleDone = true; st.marbleAge = age; st.marbles++; } else if (kind === 'frog') { st.frogDone = true; st.frogAge = age; st.frogs++; st.frogF = 0; } else if (kind === 'bunny') { st.bunnyDone = true; st.bunnyAge = age; st.bunnies++; st.bunnyF = 0; } else if (kind === 'balloon') { st.balloonDone = true; st.balloonAge = age; st.balloons++; } else if (kind === 'top') { st.topDone = true; st.topAge = age; st.tops++; st.topF = 0; } else if (/^(egg|yarn|letter|note|tower|bloom|toast|boot|jack|trunk|dream|meteor|cake|robot|book)$/.test(kind)) { SB[kind + 'Done'] = true; SN[kind + 'Age'] = age; SN[kind + 's']++; } else if (kind === 'bat') { st.batForce = true; st.t = NOOKS.bat.at + age; } },
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ cat) {
      if (!voice || !(dt >= 0) || !cat || !Number.isFinite(cat.y)) return out;
      if (dt > 0) { st.clock += dt; if (motion) st.t += dt; }
      const k = !motion || dt <= 0 ? 1 : Math.min(1, dt * NOOKS.fade), at = (/** @type {boolean} */ cond, /** @type {number} */ v) => { const n = v + ((cond ? 1 : 0) - v) * k; return n < 0.003 ? 0 : n; };
      for (const [k, y0, r] of AMB) out[k] = at(near(cat, y0, NOOKS_BY[k].x, NOOKS_BY[k].z, r ?? NOOKS_BY[k].reach), out[k]); // the rooms' ambient things: on near the cat
      const H = NOOKS.plane.hall;
      out.plane = at(Math.abs(cat.y) < 1.6 && cat.x >= H.minX - 2 && cat.x <= H.maxX + 2 && cat.z >= H.minZ - 2 && cat.z <= H.maxZ + 2, out.plane);
      if (st.clock - st.hourAt >= 2 || st.hourAt < 0) { st.hour = hourNow(); st.hourAt = st.clock; }
      const day = !motion || (st.hour >= NOOKS.fly.from && st.hour < NOOKS.fly.to);
      out.fly = at(day && near(cat, 0, NOOKS.fly.x, NOOKS.fly.z, NOOKS.fly.reach), out.fly);
      out.hum = at(day && near(cat, 0, NOOKS.hummer.x, NOOKS.hummer.z, NOOKS.hummer.reach), out.hum);
      out.bee = at(day && near(cat, 0, NOOKS.bee.x, NOOKS.bee.z, NOOKS.bee.reach), out.bee);
      out.top = at(near(cat, ATTIC, NOOKS.top.x, NOOKS.top.z, NOOKS.top.reach + 3), out.top);
      out.cricket = at(near(cat, CELLAR, NOOKS.cricket.x + 1.5, NOOKS.cricket.z, NOOKS.cricket.reach), out.cricket);
      out.yarn = at(near(cat, UP, NOOKS.yarn.x, (NOOKS.yarn.z0 + NOOKS.yarn.z1) / 2, NOOKS.yarn.reach), out.yarn);
      out.book = at(near(cat, 0, NOOKS.book.cx, NOOKS.book.cz, 8), out.book);
      out.robot = at(near(cat, 0, 7.4, NOOKS.robot.z, 8), out.robot);
      out.stairs = at(Number.isFinite(cat.y) && cat.y > -1 && cat.y < 3 && Math.abs(cat.x) < 7 && cat.z > -8 && cat.z < 13, out.stairs);
      if (dt > 0) events(dt, cat);
      kettle(); drummer(); spider(); wren(); alarm(); metronome(); cradle(); hamster(); hourglass(); lamp(); tank(cat, dt); bath(cat); worm(cat); plane(dt); friend(); duck(cat); lady(cat, dt); butterfly(); jar(); rainbow(); bat(); drip(dt); snail(cat); ball(); marble(); hummer(); frog(); pie(); bunny(); bee(); boat(cat); balloon(); owl(cat); moth(); feather(); top(); cricket(cat); pinwheel(cat, dt); egg(); yarn(); letter(); notes(); tower(); bloom(); toast(); boots(); mobile(); meteor(); cake(); robot(); book(); snow(); teddy(cat); train(); knit(); larva(); candle(); globe(); jack(); trunk(); dream(); cup();
      return out;
    },
    counts: { slots: slots.length },
  };
}
