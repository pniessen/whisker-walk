// The one help ladder of the cue language (docs/superpowers/specs/2026-12-08-cue-language-design.md). Pure: no THREE, no DOM, no timers.
// A system opens a step; the handle counts seconds without progress and asks the system's hooks for the marks. Lazy chunks only: start-up code
// reaches it through session.cueAsk and session.cuePin, which openStep sets when it is given the session.
//   const h = openStep({ kind: 'job', target: {x, z}, firstTime, place, session, hooks: { head(), pillar(on), trail(), line() } });
//   each frame:  h.update(dt, catPos, { event, paused })     event: a step event happened (progress); paused: riding, resting, a card, a chase
//   h.ask()      the meow, or a tap on the task card         h.setTarget(p)   a new goal         h.close()   the step is over
//   h.moveTarget(p)  the same goal has moved
import { stillMotion } from './reducedmotion.js';

export const WAITS = Object.freeze({ errand: 30, job: 45, story: 20 }); // seconds without progress until the Pillar comes
export const HEAD_AT = Object.freeze({ errand: 15, job: 20, story: 10 }); // the cat looks first (about half the wait)
export const LINE_ASK = Object.freeze({ errand: Infinity, job: 3, story: 2 }); // the ask that earns one line from a character
export const CLOSER = 3; // metres nearer that count as progress
export const ASK_WINDOW = 60; // seconds: asks within a minute climb one rung each

/** The level of help a step gets: the first errand of a kind counts as a job; a job she has finished before drops to an errand (firstTime false). */
export function levelOf(/** @type {'errand' | 'job' | 'story'} */ kind, /** @type {boolean | undefined} */ firstTime) {
  if (kind === 'errand' && firstTime === true) return 'job';
  if (kind === 'job' && firstTime === false) return 'errand';
  return kind;
}

const noop = () => {};
/** @type {Set<{ ask(): void }>} */ const open = new Set();
/** Ask the most recently opened step (for callers that have no session). Returns whether one was open. */
export function askOpenStep() { const last = [...open].pop(); last?.ask(); return !!last; }

export function openStep(/** @type {{ kind: 'errand' | 'job' | 'story', target: { x: number, z: number }, caller?: unknown, firstTime?: boolean, place?: string, session?: { cuePin?: unknown, cueAsk?: unknown, reducedMotion?: boolean }, hooks?: { head?: (t: { x: number, z: number }) => void, pillar?: (on: boolean) => void, trail?: (t: { x: number, z: number }) => void, line?: () => void } }} */ o) {
  const level = levelOf(o.kind, o.firstTime);
  const hooks = { head: noop, pillar: noop, trail: noop, line: noop, ...o.hooks };
  let target = o.target;
  let idle = 0, best = Infinity, headDone = false, pillarOn = false, asks = 0, sinceAsk = Infinity, closed = false;
  const ses = o.session;
  const wantsPin = o.kind !== 'errand';
  const pin = wantsPin ? { x: target.x, z: target.z, place: o.place ?? null, still: stillMotion(o.session?.reducedMotion), story: o.kind === 'story' } : null; // (story: each split half points to it, coop/splithud.js)
  const showPin = () => { if (ses && pin) { pin.x = target.x; pin.z = target.z; ses.cuePin = pin; } };
  const reset = () => { idle = 0; headDone = false; asks = 0; if (pillarOn) { pillarOn = false; hooks.pillar(false); } };
  const h = {
    get level() { return level; },
    get idle() { return idle; },
    get pillar() { return pillarOn; },
    get asks() { return asks; },
    get target() { return target; },
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat, ev = /** @type {{ event?: boolean, paused?: boolean }} */ ({})) {
      if (closed) return;
      if (ev.event) { reset(); best = cat ? Math.hypot(cat.x - target.x, cat.z - target.z) : Infinity; return; }
      const d = cat ? Math.hypot(cat.x - target.x, cat.z - target.z) : Infinity;
      if (d <= best - CLOSER || best === Infinity) { best = d; if (idle > 0) { idle = 0; headDone = false; } }
      if (!ev.paused && dt > 0) { idle += dt; sinceAsk += dt; }
      if (!headDone && idle >= HEAD_AT[level]) { headDone = true; hooks.head(target); }
      if (!pillarOn && idle >= WAITS[level]) { pillarOn = true; hooks.pillar(true); }
    },
    /** The meow or a tap on the card. Each ask within a minute climbs a rung: Pillar, paw trail, then one line if the level allows. */
    ask() {
      if (closed) return;
      asks = sinceAsk > ASK_WINDOW ? 1 : asks + 1;
      sinceAsk = 0;
      const lit = pillarOn; // an ask always shows something: with the Pillar already up, the paw trail
      if (!lit) { pillarOn = true; hooks.pillar(true); }
      if (lit || asks >= 2) hooks.trail(target);
      if (asks >= LINE_ASK[level]) hooks.line();
    },
    setTarget(/** @type {{ x: number, z: number }} */ t) { target = t; best = Infinity; showPin(); },
    /** The same goal, moving (a followed creature): the pin goes with it, the clock and her best distance stay. */
    moveTarget(/** @type {{ x: number, z: number }} */ t) { target = t; showPin(); },
    close() {
      if (closed) return;
      closed = true;
      open.delete(h);
      if (pillarOn) { pillarOn = false; hooks.pillar(false); }
      if (ses) { if (ses.cuePin === pin) ses.cuePin = null; if (ses.cueAsk === h.ask) ses.cueAsk = null; }
    },
  };
  open.add(h);
  if (ses) { ses.cueAsk = h.ask; showPin(); }  return h;
}
