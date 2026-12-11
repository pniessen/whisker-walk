// =============================================================================
// THE OLD HOUSE'S LITTLE NOOKS, the data and the day rules (moved out of housenooks.js, which re-exports every name it had and holds the story of each nook and
// createHouseNooks, the per-frame half): the NOOKS table, the colours and counts, the slot plan (nooksPlan), the `xxxDay` choosers and where the cricket, ball and
// plane are. Pure numbers from the date's key (hash01): no clock read, no random draw, no mesh, texture or sound. Must not import housenooks.js.
// =============================================================================
import { hash01 } from './builder.js';
import { HOUSE_LEVELS } from './houseplan.js';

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

// kinds drawn with the voice's crisp round cell (pass 17: they have a clear shape); the rest stay soft
// the shapes: 1 crisp round, 2 crisp bevelled square, 3 crisp star (pass 22; the voice's atlas cells)
const SQUARE = /^(cradBase|hamBase|hgCap|lamp(Base|Cap)|met(Base|Body)|sold(Body|Drum|Hat)|train(Boiler|Cab|Car)|jackBox|trunkFlap|cake(Base|Top)|globeShip|robot(Body|Head|Foot)|candleJar|book(Cover|Spine)|snow(Base|House)|block|toastSlice|toasterBody|bootLeg|bootToe)/, STAR = /^(bookSpark|mobStar|trunkCoin|dreamStar|meteorHead)/;
const HARD = /^(meteorTail|cake(Plate|Flame)|globeSail|robot(Eye|Key|Ant)|candle(Wax|Flame)|book(Page|Mark|Line)|snowFlake|teddy|sold(Head|Stick)|spid|wren|clk|crad(Bar|Post|Ball)|ham(Ring|Body|Belly|Head|Nose|Ear|Leg)|hg(Glass|Sand|Stream)|lampBlob|metTop|metRod|metWeight|train(Chimney|Puff)|knit|larva|kettle(Lid|Wisp)|jack(Spring|Head|Hat|Nose)|trunkGlow|cup(Body|Saucer|Handle)|dream(Trail|Cloud)|mouse(Head|Ear|Nose|Eye)|mobHub|mobString|pie(Tin|Crust|Fill|Lat)|snail(Shell|Swirl|Body|Tail|Stalk)|bunnyEar|bee(Body|Stripe)|boat|bloon(Body|Knot|String)|owl(Eye|Pupil|Beak|Ear|Belly|Feather)|mothBody|top(Body|Band|Knob|Tip)|cricket|pin(Vane|Hub|Stick)|egg|chick|yarn|letter|note|block|bloom)/;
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

export { CELLAR, UP, ATTIC, sst, TAU, frac, BKX, TOPR, TOPW };
