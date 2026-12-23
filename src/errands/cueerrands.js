// THE ERRANDS IN THE CUE LANGUAGE (?cues=1; docs/superpowers/specs/2026-12-08-cue-language-design.md). One look for all six: each keeps its own start
// mark (startmarks.js; the words name it), and on top of it the shared Pillar at errand level (after 30 s without progress, or when she asks by meowing), the paw trail on a second ask, a Twinkle on what can be
// taken. No map pin (the start the list names has a dot, minimapmath.js) and no character lines. The first errand of each kind gets job-level help (cueladder.js levelOf). Daily tallies are never marked:
// only the world errands are given to this file. One step at a time: the running errand, else the nearest start not yet done on this walk; none while a
// job (or any other step with a map pin) is open, so there is never a second Pillar. Nothing is saved or sent. A lazy file (the errands chunk).
import { openStep } from '../cueladder.js';
import { pawTrail } from '../cuemarks.js';
import { burst, pillar } from '../cuesigns.js';
import { createTakeMarks } from '../cuetakes.js';
import { errandKey } from './pay.js';

export const SWITCH_BY = 4; // metres: another start must be this much nearer before the Pillar's goal moves to it
const TRAIL_SECONDS = 10;
const HEAD_SECONDS = 1.5;

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** What an errand wants marked now. to: where it wants her; take: a thing there to take or use; n: its leg (a new one is progress).
 * @typedef {{ to?: Pt | null, take?: Pt | null, n?: number }} ErrandCue */
/** @typedef {{ state: string, cue: () => ErrandCue }} Errand */
/** @typedef {{ cat: { position: Pt }, job?: { active?: boolean, busyOwn?: boolean } | null, glimpseHold?: unknown, rest?: unknown, fair?: { riding?: unknown } | null, chasing?: unknown,
 *   findCard?: unknown, storyCard?: { isOpen?: () => boolean } | null, notice?: unknown, cuePin?: unknown, cueAsk?: unknown, reducedMotion?: boolean }} CueSession */

// The kinds finished since the game was opened: after the first of a kind, errand-level help. (In memory only: no save change.)
/** @type {Set<string>} */ const known = new Set();
export const forgetKnownErrands = () => known.clear();

// A card is up: the pause card (#overlay), a place story's card, or a find card. The last two are flags, read every frame; the pause card is only on the page,
// so the page is asked at most every CARD_LOOK seconds (as in jobs/cuejob.js).
const pageCard = () => !!(globalThis.document?.querySelector?.('#overlay:not(.hidden) .pause-card'));
const storyOrFindUp = (/** @type {CueSession} */ s) => !!s.findCard || !!s.storyCard?.isOpen?.();
const CARD_LOOK = 0.25; // seconds
const flat = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createCueErrands(
  /** @type {CueSession} */ session,
  /** @type {Record<string, Errand | null>} */ kinds,
  /** @type {{ scene: { add(o: unknown): void }, ground: { y: (x: number, z: number) => number }, log: { count: (key: string) => number }, reducedMotion?: boolean }} */ { scene, ground, log, reducedMotion = false },
) {
  const takes = createTakeMarks(scene, { reduced: reducedMotion });
  const aim = { x: 0, z: 0 }; // the open step's goal, moved in place (a walking friend, a scurrying mouse): the ladder reads it each frame
  let step = /** @type {ReturnType<typeof openStep> | null} */ (null), key = '', startKind = '';
  let col = /** @type {ReturnType<typeof pillar> | null} */ (null);
  let trail = /** @type {ReturnType<typeof pawTrail> | null} */ (null), trailLeft = 0;
  let now = 0;
  let pageUp = false, lookIn = 0; // the last answer from the page, and the seconds it still stands
  const cardUp = (/** @type {number} */ dt) => {
    if ((lookIn -= dt) <= 0) { lookIn = CARD_LOOK; pageUp = pageCard(); }
    return storyOrFindUp(session) || pageUp;
  };
  // The errands the place has, listed once: kinds is not changed after it is handed in (errands/index.js), so a frame makes no list of them.
  /** @type {{ kind: string, e: Errand, paid: string }[]} */ const list = [];
  for (const [kind, e] of Object.entries(kinds)) if (e) list.push({ kind, e, paid: errandKey(kind) });
  const finished = new Set(); // the kinds showing 'done' now: confetti once each time
  const parties = /** @type {Set<ReturnType<typeof burst>>} */ (new Set()); // "you did it": the shared burst, never gold
  function celebrate() {
    for (let n = 0; n < list.length; n++) {
      const { kind, e } = list[n];
      if (e.state !== 'done') { finished.delete(kind); continue; }
      known.add(kind);
      if (finished.has(kind)) continue;
      finished.add(kind);
      const b = burst(session.cat.position, { reduced: reducedMotion });
      scene.add(b.obj); parties.add(b);
    }
  }

  const dropTrail = () => { trail?.dispose(); trail = null; };
  const dropPillar = () => { col?.dispose(); col = null; };
  function close() { step?.close(); step = null; key = ''; lookIn = 0; dropPillar(); dropTrail(); } // lookIn: the next look asks the page afresh (a card may close while no step is open)

  function open(/** @type {string} */ kind) {
    step = openStep({
      kind: 'errand', target: aim, firstTime: !known.has(kind), session,
      hooks: {
        head: () => { session.notice = { at: { x: aim.x, y: ground.y(aim.x, aim.z) + 0.5, z: aim.z }, until: now + HEAD_SECONDS, kind: 'perk' }; },
        pillar: (on) => {
          dropPillar();
          if (on) { col = pillar({ x: aim.x, y: ground.y(aim.x, aim.z), z: aim.z }); scene.add(col.obj); }
        },
        trail: () => {
          dropTrail();
          const c = session.cat.position, n = Math.max(3, Math.min(10, Math.round(flat(c, aim) / 1.5)));
          trail = pawTrail({ x: c.x, y: ground.y(c.x, c.z), z: c.z }, aim, { steps: n });
          scene.add(trail.obj);
          trailLeft = TRAIL_SECONDS;
        },
      },
    });
  }

  // The nearest start not yet done on this walk, holding on to the one chosen until another is clearly nearer.
  function nearestStart() {
    const c = session.cat.position;
    let best = '', bestD = Infinity, held = Infinity;
    for (let n = 0; n < list.length; n++) {
      const { kind, e, paid } = list[n];
      if (e.state !== 'idle' || log.count(paid) > 0) continue;
      const to = e.cue().to;
      if (!to) continue;
      const d = flat(c, to);
      if (kind === startKind) held = d;
      if (d < bestD) { best = kind; bestD = d; }
    }
    return held <= bestD + SWITCH_BY ? startKind : best;
  }

  // "Take me" only where taking starts something not yet done on this walk (a running errand's own things stay marked); none while a job holds the screen.
  function markTakes(/** @type {boolean} */ held) {
    for (let n = 0; n < list.length; n++) {
      const { kind, e, paid } = list[n];
      const take = held || (e.state === 'idle' && log.count(paid) > 0) ? null : e.cue().take;
      /** @type {import('../cuemarks.js').HintTag | undefined} */ const tag = take ? { cls: /** @type {2} */ (2), task: `errand:${kind}`, next: true } : undefined;
      takes.set(kind, take, tag);
    }
  }

  function runningKind() {
    for (let n = 0; n < list.length; n++) if (list[n].e.state === 'running') return list[n].kind;
    return undefined;
  }

  return {
    /** For tests and the picture pages: the open step's ladder (or null) and what it is for. */
    get step() { return step; },
    get key() { return key; },
    update(/** @type {number} */ dt, t = now + dt) {
      now = t;
      celebrate();
      for (const b of parties) if (!b.update(dt)) { b.dispose(); parties.delete(b); }
      const job = !!(session.job?.active || session.job?.busyOwn || session.glimpseHold); // a job or its glimpse
      markTakes(job);
      takes.update(dt, session.cat.position);
      const running = runningKind();
      // a job, its glimpse, or another system's step (a map pin) has the screen: no second Pillar
      const busy = job || !!session.cuePin;
      startKind = busy || running ? '' : nearestStart();
      const kind = busy ? '' : running ?? startKind;
      const cue = kind ? kinds[kind]?.cue() : null;
      if (!cue?.to) { close(); return; }
      aim.x = cue.to.x; aim.z = cue.to.z;
      const wanted = running ? `${kind}:${cue.n ?? 0}` : 'start';
      if (wanted !== key) { close(); key = wanted; open(kind); }
      const paused = cardUp(dt) || !!(session.fair?.riding || session.rest || session.chasing); // cardUp first: its wait counts down every frame
      step?.update(dt, session.cat.position, { paused });
      if (col) { col.obj.position.set(aim.x, ground.y(aim.x, aim.z), aim.z); col.update(dt, session.cat.position); }
      if (trail && (trailLeft -= dt) <= 0) dropTrail();
    },
    dispose() { close(); takes.dispose(); for (const b of parties) b.dispose(); parties.clear(); },
  };
}
