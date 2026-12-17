// The opening glimpse (place jobs, Task 9): a short camera drift through 1-3
// stops that ends where the job ends, so the goal is seen before the path.
// Pure math: no DOM, no camera. glimpselive.js drives a real camera with it.
// Stop shape (recipe.js): { x, y, z, lookX, lookY, lookZ }.
// `from` ({ pos, look }) is where the player's own view is: the drift begins
// there. At the shot it came to show it then HOLDS for `hold` s, so a child has
// time to take in what happened: the last stop, or stop `holdAt` when the drift
// goes on from there (a glance that comes back to her own view).
// Reduced motion: one still frame of the held stop for 2.0 s plus the hold.
// Scene stops may carry their own duration and ease: { ..., dur?, ease? }. With
// `perStop` the drift runs stop by stop on those durations, and no hold is added
// unless one is asked for (scene timings stay as authored).
export const GLIMPSE_HOLD = 3; // seconds: a preview of a job or a story
export const GLANCE_HOLD = 1.5; // seconds: a step's own short glance
/** @typedef {{ x: number, y: number, z: number, lookX: number, lookY: number, lookZ: number, dur?: number, ease?: (u: number) => number }} Stop */
const smooth = (/** @type {number} */ u) => u * u * (3 - 2 * u);
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ u) => a + (b - a) * u;

function pose(/** @type {Stop} */ s) {
  return { pos: { x: s.x, y: s.y, z: s.z }, look: { x: s.lookX, y: s.lookY, z: s.lookZ } };
}

export function createGlimpse(/** @type {readonly Stop[]} */ stops, { reduced = false, total = 3.0, still = 2.0, perStop = /** @type {boolean} */ (false), hold: holdArg = /** @type {number | undefined} */ (undefined), holdAt = stops.length - 1, from = /** @type {{ pos: { x: number, y: number, z: number }, look: { x: number, y: number, z: number } } | null} */ (null) } = {}) {
  const hold = holdArg ?? (perStop ? 0 : GLIMPSE_HOLD); // per-stop scenes add no hold unless asked
  const last = pose(stops[stops.length - 1]);
  const held = pose(stops[holdAt]);
  // Per-stop durations: each stop has its own dur + ease, or an equal share of total
  const spans = /** @type {number[] | null} */ (perStop ? [] : null);
  if (perStop && spans) {
    for (const s of stops) {
      const dur = typeof s.dur === 'number' ? s.dur : total / stops.length;
      spans.push(dur);
    }
  }
  const travel = perStop && spans ? spans.reduce((a, b) => a + b, 0) : (reduced ? still : total); // reduced: one still frame (of the held stop) for `still` s
  const span = travel + hold;
  /** @type {ReturnType<typeof pose>[]} */ const pts = [];
  if (!reduced) { // (reduced: the held stop, still)
    if (from) pts.push({ pos: { ...from.pos }, look: { ...from.look } });
    for (const s of stops) pts.push(pose(s));
  }
  const segs = pts.length - 1;
  let t = 0;
  let skipped = false;

  // the drift reaches the held stop here; the clock of the drift stands still through the hold
  const arrive = (travel * (holdAt + (from ? 1 : 0))) / segs; // (read only when segs >= 1)

  /** @type {(time: number) => { pos: { x: number, y: number, z: number }, look: { x: number, y: number, z: number } }} */
  function at(/** @type {number} */ time) {
    if (reduced) return held;
    if (segs < 1) return last;
    if (perStop && spans) {
      let elapsed = 0;
      for (let i = 0; i < spans.length; i++) {
        const dur = spans[i];
        if (time < elapsed + dur) {
          const u = (time - elapsed) / dur;
          const easer = stops[i].ease ?? smooth;
          const eased = easer(Math.max(0, Math.min(1, u)));
          const a = pts[i];
          const b = pts[i + 1];
          return {
            pos: { x: lerp(a.pos.x, b.pos.x, eased), y: lerp(a.pos.y, b.pos.y, eased), z: lerp(a.pos.z, b.pos.z, eased) },
            look: { x: lerp(a.look.x, b.look.x, eased), y: lerp(a.look.y, b.look.y, eased), z: lerp(a.look.z, b.look.z, eased) },
          };
        }
        elapsed += dur;
      }
      return last;
    }
    const moved = time < arrive ? time : Math.max(arrive, time - hold);
    const f = Math.min(1, moved / travel) * segs;
    const i = Math.min(segs - 1, Math.floor(f));
    const u = smooth(f - i);
    const a = pts[i];
    const b = pts[i + 1];
    return {
      pos: { x: lerp(a.pos.x, b.pos.x, u), y: lerp(a.pos.y, b.pos.y, u), z: lerp(a.pos.z, b.pos.z, u) },
      look: { x: lerp(a.look.x, b.look.x, u), y: lerp(a.look.y, b.look.y, u), z: lerp(a.look.z, b.look.z, u) },
    };
  }

  /** @type {(dt: number) => { pos: { x: number, y: number, z: number }, look: { x: number, y: number, z: number }, done: boolean }} */
  function tick(/** @type {number} */ dt) {
    if (skipped) return { pos: { ...last.pos }, look: { ...last.look }, done: true };
    t += Math.max(0, dt) || 0;
    const done = t >= span;
    const p = done ? last : at(t);
    return { pos: { ...p.pos }, look: { ...p.look }, done };
  }
  function skip() { skipped = true; }
  return { tick, skip, span };
}
