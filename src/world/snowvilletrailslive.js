// =============================================================================
// THE SKI TRAILS ON A WALK (cat ski area, slices 3 and 4; ?skihill=1). Three signs stand at the top of the hill: the Meadow Way, the Fir Twist and Hop Hill. Walk to one (a generous reach, from any
// side): the prompt says "Ski the Fir Twist" (E, or the action button on touch), and the press is the answer: she leaps onto a pair of skis at that trail's head and glides down it. The glide is the
// Bunny Run's own (snowvilleskislive.js, one live for every run so the walk's hooks, the leap, the camera and "Take the skis off" are one piece of code): the stick swings her left and right inside the
// lane and only nudges the speed, inside the trail's own limits; six gates a trail, each a soft chime and a puff of snow, praise only (a missed gate does nothing; no timer, no score). What this file
// adds is each trail's COURSE (snowvilletrailsplan.js: path, limits, gates, free spots) and the signs. Hop Hill has three bumps and one tiny jump (0.4 m of her drawn height); take one well off the
// middle and she rolls once in a puff of snow, drops to the slowest speed and carries on (a SOFT tumble: it costs nothing and never ends the run; reduced motion: no roll, no puff, only the slow-down
// and "Oof! Soft snow!"). Every run ends at its foot with a cheer and the skis come off; "Take the skis off" anywhere on a run sets her on the nearest free spot (snowvilletrailhops.js, a test floods
// each). Nothing is saved. Draws no random number and reads no clock of its own (the walk's seconds).
// =============================================================================
import { phrase } from '../clanphrases.js';
import { createSkisLive } from './snowvilleskislive.js';
import * as T from './snowvilletrailsplan.js';
import { trailHops } from './snowvilletrailhops.js';
import { hillY } from './snowvillehillplan.js';
import './snowvilletrailswords.js';
/** @typedef {import('./snowvilleskislive.js').SkiCourse} SkiCourse */

// (each phrase id is spelled out as a literal, test/clanphrases.test.js)
const PROMPT = { meadow: () => phrase('snowville.trail.meadow'), fir: () => phrase('snowville.trail.fir'), hop: () => phrase('snowville.trail.hop') };
const LAND = () => phrase('snowville.trail.land');
const SOFT = () => phrase('snowville.trail.soft');
const ALL = () => phrase('snowville.skis.all');

/** One trail's course for the ski live. @param {(typeof T.TRAILS)[number]} t @returns {SkiCourse} */
const courseOf = (t) => ({
  id: t.id, path: t.path, spec: /** @type {import('./pathride.js').PathSpec} */ (/** @type {unknown} */ (t.spec)), len: t.len, hops: () => trailHops(t), gateCount: T.GATE_COUNT,
  gates: (prevS, ride) => T.gatesCleared(t, prevS, ride), finish: T.FINISH, land: LAND, all: ALL,
  lift: (ride) => T.liftAt(t, ride.s, ride.lat), rough: (prevS, ride) => T.tumbleAt(t, prevS, ride) !== null, soft: SOFT, line: PROMPT[/** @type {'meadow' | 'fir' | 'hop'} */ (t.id)],
});
const COURSES = T.TRAILS.map(courseOf);

/** The sign she is at: the nearest within reach, on its own level. @param {{ x: number, y?: number, z: number }} p */
function signAt(p) {
  let best = /** @type {SkiCourse | null} */ (null); let bd = T.TRAIL_REACH;
  T.TRAILS.forEach((t, i) => {
    const d = Math.hypot(p.x - t.sign.x, p.z - t.sign.z);
    if (d < bd && Math.abs((p.y ?? hillY(t.sign.x, t.sign.z)) - hillY(t.sign.x, t.sign.z)) < 1.6) { bd = d; best = COURSES[i]; }
  });
  return best;
}

/** createTrailsLive({ scene, reducedMotion, audio, progression }) -> the ski live (see snowvilleskislive.js) with the trails' courses and signs. @param {Omit<Parameters<typeof createSkisLive>[0], 'course' | 'entry'>} ctx */
export const createTrailsLive = (ctx) => createSkisLive({ ...ctx, course: COURSES[0], entry: signAt });
