// RAIN ON THE ROCKS (Arches' story, design section 5): the beats and where each thing stands, as plain data and pure functions (no THREE, no clock, no saved field: the story lives for one walk).
// Nobody chases anyone, nothing is lost, no weather frightens (the shower is short and soft and never floods), and every beat waits for ever (the nudge sees to it that none can stall).
//   1 LAND    Rusk, the bighorn lamb, calls from the fins: follow her to the first fin's ramp     2 FINS    cross to the far side of the fin maze (up and over, or through the slots: either works)
//   3 WINDOW  the wren's falling song leads to the cat-sized window at the maze's west end: through it the herd waits on a far ledge   (3 can come first: it is a flag, not a lock)
//   4 WAIT    sit in the shade of the Balanced Rock as clouds gather: a short, soft shower, the dishes fill, a rainbow over the Long Span
//   5 POOLS   sit by two of the filled pools (the herd walks down to drink)     6 FRAME   sit on the frame stone as the sun sets through the arch: Rusk steps into the frame     7 TOLD
import { PEEK_WINDOW, BALANCED_ROCK, BOWL, potholes } from '../../world/archesplan.js';
import { FRAME_SIT } from '../../world/archeslifeplan.js';

export const BEAT = Object.freeze({ LAND: 1, FINS: 2, WINDOW: 3, WAIT: 4, POOLS: 5, FRAME: 6, TOLD: 7 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const HEAR = 9; // metres: a faint chime (or the wren's song) sounds once when she first comes this near the next place
export const CLOUD_S = 6; // clouds gather
export const SHOWER_S = 8; // a short, soft shower
export const FILL_S = 4; // the dishes fill
export const GLOW_S = 5; // the sun grows to fill the arch
export const WALK_MPS = 1.6; // the herd and Rusk walk at this speed when the story moves them

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const RAMP = pt(7.5, -15.5); // the first fin's ramp end, where Rusk waits (her own spot is a step east of it)
export const RAMP_NEAR = 3.8;
export const FAR_SIDE = pt(39, 0); // the east side of the fin maze, beyond the last fin
export const FAR_NEAR = 2.6;
export const WINDOW_LOOK = pt(PEEK_WINDOW.x - 1.1, PEEK_WINDOW.z); // the cat's side of the little window: the stone is a dead end, she looks in from here
export const WINDOW_NEAR = 1.7;
export const BALANCED_AT = pt(BALANCED_ROCK.x, BALANCED_ROCK.z); // the Balanced Rock itself (its pedestal is a collider)
export const ROCK_SHADE = pt(BALANCED_ROCK.x, BALANCED_ROCK.z - 2.4); // the north foot of the Balanced Rock, in its shade
export const ROCK_REACH = 2.4;
export const POOL_REACH = 1.9;
export const FRAME_REACH = 2.2;
export const FRAME_AT = pt(FRAME_SIT.x, FRAME_SIT.z); // the worn frame stone, a step in from the east rim
export const ARCH_MID = pt(BOWL.x - 7.5, BOWL.z - 1 - BOWL.archWide / 2); // the middle of the freestanding arch's opening
export const SUN_BEARING = Math.PI; // the sun sets over the west: the direction she looks (atan2 of dz, dx), straight along -x
export const FRAME_TOL = 0.42; // radians (about 24 degrees): how far off the sun's line the arch's middle may stand and still frame it
export const RUSK_FRAME = pt(30.8, -27.4); // where Rusk stands in the frame, between the sitting cat and the arch
/** The ledge the herd waits on (what she sees through the window): the herd's own waiting spot, west of the maze. */
export const HERD_LEDGE = pt(-8, 2);

/** The two pools she sits by, the first two dishes of the pothole flats (the life's tiny creatures are there), and every dish that fills. */
export const POOLS = Object.freeze(potholes().slice(0, 2).map((p) => pt(p.x, p.z)));
export const DISHES = Object.freeze(potholes().map((p) => Object.freeze({ x: p.x, z: p.z, r: p.across / 2 })));
/** Where each of the herd's three stands to drink: a step beside the rim of a filled dish. */
export const DRINK = Object.freeze([pt(POOLS[0].x + 1.7, POOLS[0].z + 0.3), pt(POOLS[1].x + 2, POOLS[1].z - 0.4), pt(POOLS[0].x - 1.5, POOLS[0].z + 1)]);

/** How well the arch frames the setting sun for a cat sitting at `p`, 0..1 (1: the middle of the opening stands exactly on the sun's line; 0: more than FRAME_TOL off). The one new rule, pure. */
export function frameFit(/** @type {{ x: number, z: number }} */ p) {
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(ARCH_MID.z - p.z, ARCH_MID.x - p.x) - SUN_BEARING), Math.cos(Math.atan2(ARCH_MID.z - p.z, ARCH_MID.x - p.x) - SUN_BEARING)));
  return Math.max(0, 1 - off / FRAME_TOL);
}

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** How far the clouds have gathered 0..1 `t` seconds after she sat in the shade: they come in, hold through the shower, then drift away (the sky is clear for the sunset). */
export const cloudsAt = (/** @type {number} */ t) => Math.min(smooth(t / CLOUD_S), 1 - smooth((t - CLOUD_S - SHOWER_S - 1) / 6));
/** How hard it rains 0..1 `t` seconds after she sat: nothing while the clouds gather, a soft rise, a soft fall (never above 0.6: a shower, not a storm), nothing after SHOWER_S. */
export const rainAt = (/** @type {number} */ t) => { const u = t - CLOUD_S; return u <= 0 || u >= SHOWER_S ? 0 : 0.6 * Math.sin(Math.PI * u / SHOWER_S); };
/** How full the dishes are 0..1 `t` seconds after she sat (they begin to fill as the rain eases). */
export const fillAt = (/** @type {number} */ t) => smooth((t - CLOUD_S - SHOWER_S * 0.5) / (FILL_S + SHOWER_S * 0.5));
/** The rainbow's strength 0..1: it comes as the rain ends and stays. */
export const bowAt = (/** @type {number} */ t) => smooth((t - CLOUD_S - SHOWER_S) / 3);
/** The shower is over (the story goes on to the pools). */
export const rainOver = (/** @type {number} */ t) => t >= CLOUD_S + SHOWER_S + 1;
/** A step from `a` toward `b` at `speed` over `dt` seconds (the herd and Rusk walking where the story sends them). Never overshoots. */
export function stepToward(/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b, /** @type {number} */ speed, /** @type {number} */ dt) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), s = Math.min(d, speed * dt);
  return d < 1e-6 ? { x: b.x, z: b.z, yaw: 0 } : { x: a.x + (b.x - a.x) / d * s, z: a.z + (b.z - a.z) / d * s, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}

/** Where a rain streak is (0..1 down its fall) at time `t`: pure, so the same time draws the same rain. */
export const dropAt = (/** @type {number} */ i, /** @type {number} */ t) => (((t * 1.3 + i * 0.6180339) % 1) + 1) % 1;

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ arrived: boolean, fins: boolean, peeked: boolean, rained: boolean, pools: number, framed: boolean }} */ d) {
  if (beat === BEAT.LAND && d.arrived) return BEAT.FINS;
  if (beat === BEAT.FINS && d.fins) return d.peeked ? BEAT.WAIT : BEAT.WINDOW;
  if (beat === BEAT.WINDOW && d.peeked) return BEAT.WAIT;
  if (beat === BEAT.WAIT && d.rained) return BEAT.POOLS;
  if (beat === BEAT.POOLS && d.pools >= 2) return BEAT.FRAME;
  if (beat === BEAT.FRAME && d.framed) return BEAT.TOLD;
  return beat;
}
