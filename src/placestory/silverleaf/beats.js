// THE JAR IN THE THREAD GARDEN (Silverleaf's story, design section 7): the beats and where each thing stands, as plain data and pure functions (no THREE, no clock, no saved field: the story lives for one walk).
// Nobody chases anyone, nothing is lost, and every beat waits for ever (the nudge sees to it that none can stall). The spec's five beats, on the ground:
//   1 QUAY  Saffron, the cream harbour cat, by the rope coil: her bubble shows a jar      2 OVERLOOK  climb the Tumble Yard to the Overlook: the maze lies open below, the jar glinting in its bowl
//   3 THREAD  walk into the Thread Garden (a thread pays out behind her), take the jar from the stone bowl      4 HOME  carry it back along the thread (it reels in) to Saffron at the garden's gate
//   5 NIGHT  carry it to the amphitheatre's stage and pour it into the stone lamp: the lamp lights once, Saffron sits, the hill glows      6 TOLD  the lamp burns on
import { MAZE, AMPH, OVERLOOK, GREECE_POIS } from '../../world/silverleafplan.js';

export const BEAT = Object.freeze({ QUAY: 1, OVERLOOK: 2, THREAD: 3, HOME: 4, NIGHT: 5, TOLD: 6 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place
export const GLOW_S = 4; // seconds the lamp takes to grow to its steady glow (reduced motion: at once)
export const THREAD_STEP = 0.45; // metres between two points of the thread
export const THREAD_MAX = 600; // the most points one thread holds (about 270 m, far more than the maze)
export const THREAD_REEL = 1.1; // metres: walking back this near the thread's end reels the end in

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const SAFFRON_QUAY = pt(4.6, 34.8); // Saffron by the rope coil on the quay, a few steps from the spawn
export const SAFFRON_GATE = pt(-35.4, 3.2); // she waits at the garden's gate lane once the jar is out
export const SAFFRON_STAGE = pt(30.2, -8.2); // she sits at the stage's edge at the end
export const GREET_REACH = 2.6;
export const OVERLOOK_AT = pt((OVERLOOK.x0 + OVERLOOK.x1) / 2, (OVERLOOK.z0 + OVERLOOK.z1) / 2); // the ledge's middle: the whole maze lies below
export const OVERLOOK_UP = 0.7; // metres above the maze's north end: she has climbed (the ledge stands about 0.8 m over it where she looks down)
export const GATE = pt(MAZE.gatePostAt[0], MAZE.gatePostAt[1]); // the gate post at the maze's south entrance, where the thread begins
export const BOWL = pt(MAZE.bowlAt.x, MAZE.bowlAt.z); // the round stone bowl at the maze's heart
export const JAR = pt(MAZE.bowlAt.x, MAZE.bowlAt.z - 1.5); // the jar lies at the bowl's north lip (the bowl itself is solid, and a cat statue stands south of it)
export const JAR_OUT = pt(MAZE.gatePostAt[0], MAZE.gatePostAt[1] + 2.4); // where the story sets the jar if no walk reaches it in time (just outside the gate)
export const JAR_STAGE = pt(30.2, -4.4); // and where it lies at the stage if she has put it down on the way
export const SHOW_REACH = 2.8;
export const LAMP = pt(AMPH.x0 + (AMPH.x1 - AMPH.x0) / 2, -9.6); // the stone lamp on the stage, behind the centre mark (kept free for the echo)
export const LAMP_REACH = 2.6;
export const MAZE_BOX = Object.freeze({ x0: MAZE.x0, x1: MAZE.x1, z0: MAZE.z0 - 0.5, z1: MAZE.z1 + 0.5 }); // the thread is laid inside the garden only
export const inMaze = (/** @type {{ x: number, z: number }} */ p) => p.x > MAZE_BOX.x0 && p.x < MAZE_BOX.x1 && p.z > MAZE_BOX.z0 && p.z < MAZE_BOX.z1;
export const SPOTS = Object.freeze({ QUAY: SAFFRON_QUAY, GATE: SAFFRON_GATE, STAGE: SAFFRON_STAGE, OVERLOOK: OVERLOOK_AT, GATEPOST: GATE, BOWL, JAR, JAR_OUT, JAR_STAGE, LAMP, POIS: GREECE_POIS });

/**
 * One step of the thread: while she walks in the garden with the thread out, a point is laid every THREAD_STEP metres; once she holds the jar and walks back, points are taken in when she is at the end.
 * Pure: returns a new list (never longer than THREAD_MAX; never laid outside the garden).
 * @param {readonly { x: number, z: number }[]} pts @param {{ x: number, z: number }} p @param {boolean} reeling
 */
export function threadStep(pts, p, reeling) {
  const last = pts[pts.length - 1];
  if (reeling) return last && Math.hypot(last.x - p.x, last.z - p.z) <= THREAD_REEL ? pts.slice(0, -1) : pts;
  if (!inMaze(p) || pts.length >= THREAD_MAX) return pts;
  if (last && Math.hypot(last.x - p.x, last.z - p.z) < THREAD_STEP) return pts;
  return [...pts, { x: p.x, z: p.z }];
}

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ met: boolean, looked: boolean, jarTaken: boolean, shown: boolean, poured: boolean }} */ d) {
  if (beat === BEAT.QUAY && d.met) return BEAT.OVERLOOK;
  if (beat === BEAT.OVERLOOK && d.looked) return BEAT.THREAD;
  if (beat === BEAT.THREAD && d.jarTaken) return BEAT.HOME;
  if (beat === BEAT.HOME && d.shown) return BEAT.NIGHT;
  if (beat === BEAT.NIGHT && d.poured) return BEAT.TOLD;
  return beat;
}
