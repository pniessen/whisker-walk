// Who is at the story now. A place's story, its jobs, errands, race and own life are each stepped once a frame by the walk with cat one's place; with
// two cats in the walk each of them is stepped for the cat that is AT it (acts.js `as`), so "walk up to", "bring" and "follow" count from either:
//   the cat with its thing in the mouth; else the cat nearest the open target, and it stays that one until the other is clearly nearer.
// The step runs once whichever cat it is for, so progress is shared and nothing is paid twice.
import { coop } from '../coopseam.js';
/** @typedef {ReturnType<typeof JSON.parse>} Loose */
/** @typedef {{ x: number, z: number }} XZ */

let ERRAND_SPOTS = /** @type {typeof import('../errands/spots.js').ERRAND_SPOTS | null} */ (null); // (the errands are a lazy chunk: src/errands is only ever fetched)
export const NEARER = 0.75; // metres the other cat must be nearer by before the lead changes
const GONE = 4; // metres from a thing it began
const RESTS = 2, BOTH = 3; // seconds still; metres: both of them at the open step (two things to stand by, a cat at each)
const dist = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The cat a thing is stepped for: 0 or 1. `at`: where the open step points (one spot or several), `held`: which cats carry its thing. */
export function chooseLead(/** @type {number} */ now, /** @type {XZ} */ one, /** @type {XZ} */ two, /** @type {readonly XZ[]} */ at, /** @type {readonly [boolean, boolean]} */ held, /** @type {readonly [number, number]} */ idle = [0, 0]) {
  if (held[0] !== held[1]) return held[1] ? 1 : 0;
  const rests = idle[now] > RESTS && idle[1 - now] < 0.5; // the cat it is for has stopped, and the other is on the move
  if (!at.length) return rests ? 1 - now : now;
  let a = Infinity, b = Infinity;
  for (const p of at) { a = Math.min(a, dist(one, p)); b = Math.min(b, dist(two, p)); }
  if (rests && a < BOTH && b < BOTH) return 1 - now;
  return now ? (a < b - NEARER ? 0 : 1) : b < a - NEARER ? 1 : 0;
}

/** Every spot the open step of a job is about, or its waiting troubles. */
export function jobSpots(/** @type {Loose} */ job, /** @type {string | null} */ held) {
  const step = job?.recipe?.steps?.[job.run?.index ?? 0];
  if (!step) return [];
  if (step.itemAt && step.item && held !== step.item) return [step.itemAt];
  if (step.item && held === step.item) return [step.handoff?.at ?? step.where].filter(Boolean);
  const move = job.mover?.position ?? job.mover;
  const list = [Number.isFinite(move?.x) ? move : null, step.where, ...(step.items ?? []), ...(step.points ?? [])].filter(Boolean);
  return list.length ? list : [step.handoff?.at, step.beacon?.at].filter(Boolean);
}

/**
 * d: { as(fn), session(), own() (cat two's slots), two() (where it stands), mouthTwo(), isTwo() (cat two is acting now), once(press) (acts.js: both pads in one moment),
 * jumped() (a story used the jump) }.
 */
export function createLead(/** @type {{ as: <T>(fn: () => T) => T, session: () => Loose, own: () => Loose, two: () => XZ | undefined, mouthTwo: () => Loose, isTwo: () => boolean, once: <T>(press: () => T) => T | undefined, jumped: () => void }} */ d) {
  const who = /** @type {Record<string, number>} */ ({ story: 0, job: 0, errands: 0, areaLife: 0, race: 0, kittenEnc: 0 });
  const wrapped = /** @type {Map<string, { of: Loose, undo: () => void }>} */ (new Map());
  const heard = /** @type {Map<Loose, Loose>} */ (new Map());
  let spot = /** @type {XZ | null} */ (null); // where the place's own thing was begun
  let asked = 0, starts = { id: '', at: /** @type {XZ[]} */ ([]) };

  function wrap(/** @type {string} */ name, /** @type {Loose} */ of) {
    const undo = /** @type {(() => void)[]} */ ([]);
    const put = (/** @type {string} */ m, /** @type {(f: Loose) => Loose} */ make) => {
      const f = of[m];
      if (typeof f !== 'function' || !Object.isExtensible(of)) return;
      const had = Object.getOwnPropertyDescriptor(of, m);
      if (had && !had.configurable) return;
      Object.defineProperty(of, m, { value: make(f), configurable: true, writable: true, enumerable: true });
      undo.push(() => { if (had) Object.defineProperty(of, m, had); else delete of[m]; });
    };
    // (the args hold session.cat.position itself, so they say where the acting cat stands)
    put('update', (f) => (/** @type {unknown[]} */ ...a) => (who[name] && !d.isTwo() ? d.as(() => f.apply(of, a)) : f.apply(of, a)));
    if (name === 'story') {
      put('jump', (f) => (/** @type {unknown[]} */ ...a) => { const r = f.apply(of, a); if (r) d.jumped(); return r; });
    }
    wrapped.set(name, { of, undo: () => undo.forEach((u) => u()) });
  }

  /** Where the open step of the place's story is: its goal and what to take, else who calls, else what it points at. Empty: anywhere at all. */
  function storySpots(/** @type {Loose} */ s) {
    const live = s.story.live?.(), c = live?.cue?.() ?? null, pin = s.cuePin && !s.job?.active ? s.cuePin : null;
    const to = c ? [c.goal, ...(c.take ?? [])].filter(Boolean) : null;
    const at = to ? (to.length || !c.caller ? to : [c.caller]) : live?.targets?.() ?? [];
    return at.length ? (pin ? [pin, ...at] : at) : c ? [] : pin ? [pin] : [];
  }

  const one = () => d.session().cat.position;

  return {
    who,
    race() { who.race = 1; },
    /** Cat `i` pressed on the place's own thing here (a dig, a bench, a wheel): it is that cat's until it has gone. */
    begun(/** @type {0 | 1} */ i) { const at = i ? d.two() : one(); spot = at ? { x: at.x, z: at.z } : null; who.areaLife = i; },
    /** The thing a story's press goes to (its own or the one that wraps it): whoever presses leads, and one moment is one press. */
    hear(/** @type {Loose} */ of) {
      if (!of || heard.has(of) || typeof of.interact !== 'function' || !Object.isExtensible(of)) return;
      const f = of.interact;
      of.interact = (/** @type {unknown[]} */ ...a) => { who.story = d.isTwo() ? 1 : 0; return d.once(() => f.apply(of, a)); };
      heard.set(of, f);
    },
    frame() {
      const s = d.session(), two = d.two(), own = d.own();
      if (!two) return;
      for (const name of Object.keys(who)) {
        const had = wrapped.get(name), of = s[name] ?? null;
        if (had?.of === of) continue;
        had?.undo(); wrapped.delete(name);
        who[name] = 0;
        if (of && typeof of === 'object') wrap(name, of);
      }
      const h1 = s.carry?.mouth?.held, h2 = d.mouthTwo()?.held, p = one();
      const pin = s.cuePin && !s.cuePin.done ? s.cuePin : null;
      if (s.story) {
        who.story = own.perched?.story ? 1 : chooseLead(who.story, p, two, storySpots(s), [!!h1?.story, !!h2?.story], [s.idleTime ?? 0, own.idleTime]);
      }
      if (s.job) {
        if (s.job.active) who.job = chooseLead(who.job, p, two, jobSpots(s.job, h1?.job ? h1.id : h2?.job ? h2.id : null), [!!h1?.job && !h1.story, !!h2?.job && !h2.story]);
        else { // a trouble not yet noticed: the cat that is by one, or each in turn when both are
          const a = !!s.job.hush?.(p), b = !!s.job.hush?.(two);
          if (a !== b) who.job = b ? 1 : 0; else if (a && ++asked % 240 === 0) who.job = 1 - who.job;
        }
      }
      if (s.race && s.race.state !== 'running') who.race = 0;
      if (s.errands) who.errands = s.race?.state === 'running' ? who.race : chooseLead(who.errands, p, two, pin ? [] : errandSpots(s), [false, false]);
      if (s.kittenEnc?.group) who.kittenEnc = chooseLead(who.kittenEnc, p, two, [s.kittenEnc.group.position], [false, false]);
      // a place's own life carries cat one's body on its rides: it is cat one's while she is up on anything, else the cat's at its open step
      const busy = s.perched || s.rest || s.fair?.riding || s.fair?.hopping || s.traversal?.busy;
      if (spot && dist(who.areaLife ? two : p, spot) > GONE) spot = null;
      if (s.areaLife) who.areaLife = busy ? 0 : spot ? who.areaLife : own.perched ? 1 : chooseLead(who.areaLife, p, two, coop.goalAt ? [coop.goalAt] : pin && !s.story ? [pin] : [p], [false, false]);
    },
    detach() { for (const x of wrapped.values()) x.undo(); wrapped.clear(); for (const [of, f] of heard) of.interact = f; heard.clear(); for (const k of Object.keys(who)) who[k] = 0; },
  };

  // The open errand's next spot; with none open, where this place's errands start.
  function errandSpots(/** @type {Loose} */ s) {
    const e = s.errands, run = (/** @type {Loose} */ x) => x?.state === 'running';
    const at = run(e.lend) ? e.lend.point?.() : run(e.hop) ? e.hop.hoops[e.hop.at()] : run(e.sniff) ? e.sniff.target?.() : run(e.brave) ? e.brave.goal?.position : null;
    if (at) return [at];
    if (run(e.stalk)) return []; // one hunter: whoever began it creeps on
    if (!ERRAND_SPOTS) { import('../errands/spots.js').then((m) => { ERRAND_SPOTS = m.ERRAND_SPOTS; }, () => {}); return []; }
    if (starts.id !== s.areaId) { const row = Object.hasOwn(ERRAND_SPOTS, s.areaId) ? ERRAND_SPOTS[/** @type {keyof typeof ERRAND_SPOTS} */ (s.areaId)] : {}; starts = { id: s.areaId, at: /** @type {XZ[]} */ (Object.values(row).filter((/** @type {Loose} */ r) => Number.isFinite(r?.x))) }; }
    return starts.at;
  }
}
