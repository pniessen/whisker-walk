// NOTICING A JOB'S TROUBLE (job sets, Task B1; spec sections 13 and 14). A lazy file (the jobs chunk).
// Every job in a place's set waits in the world as a small trouble: a sound, a twinkle and a little creature, never a word. When she walks up to one
// (NOTICE_R metres, in sight) its opening glimpse plays and the job starts. ONE JOB AT A TIME: while one runs, another trouble is just scenery; finishing frees her.
// createJobSet() is what session.job is on a walk with a set: it looks like one job to the rest of the game (the pause card, the walk save, the key sniff,
// the room credits) and runs the real job (src/jobs/live.js) inside it from the moment one is noticed.
import { createSparkle } from './sparkle.js';
import { jobCueKit, jobPeopleKit } from './places/registry.js';
import { createCueSounds } from './cuesound.js';
import { createCritterActor } from './actors.js';
import { buildActor } from './kindslive.js';
import { claimOwn, releaseOwn } from '../jobgate.js';
import { HUSH } from './shared.js';
import { phrase } from './tools.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ id: string, icon?: string, noticeR?: number, noticeAt?: Pt, noticeY?: number, noticeStill?: number, waitStory?: boolean, noCritter?: boolean, also?: { type: string, at?: Pt }, trouble?: { type: string, at?: Pt }, signal?: Record<string, unknown>, signalWhen?: string, steps?: readonly { where?: Pt, handoff?: { at?: Pt, sound?: string }, beacon?: { sound?: string } }[] }} RecipeLike */
/** @typedef {{ active: boolean, done: boolean, over: boolean, rung?: number, recipe: RecipeLike, run?: unknown, premiseText?: string | null, update: (dt: number, t: number, cat: Pt, camera: unknown, session?: unknown) => void, afterCamera: (dt: number) => void, ask: (clueOnly?: boolean) => void, lift?: (cat: Pt) => object | null, hush?: (cat: Pt) => boolean, near?: (cat: Pt) => boolean, credit?: (ev: object) => void, snapshot: () => object | null, dispose: () => void, keep?: () => { update(dt: number, cat: Pt): void, dispose(): void } | null }} LiveJob */
/** @typedef {{ id?: string, anchor?: Pt, update: (dt: number, cat: Pt) => string, dispose: () => void }} Cue */
/** @typedef {{ job?: { active?: boolean, busyOwn?: boolean, claim?: (id: string) => boolean, release?: (id: string) => void } | null, areaData?: { jobFlags?: Record<string, unknown> } | null }} GateSession */
/** @typedef {{ session: GateSession, scene: import('three').Scene, audio?: Parameters<typeof createCueSounds>[0], reducedMotion?: boolean, ground?: { y?: (x: number, z: number) => number } | null, note?: (kind: string, err: unknown) => void, los?: (cat: Pt, at: Pt) => boolean, onBlockedTrouble?: (text: string) => void }} SetCtx */
/** @typedef {{ sparkle?: { show?: (id: string, at: Pt) => void, hide?: (id: string) => void }, cues?: { play?: (voice: string, at: Pt, o: object) => { stop?: () => void } | null }, voice?: string, makeActor?: (at: Pt) => { update?: (dt: number, cat?: Pt) => void, act?: (a: string) => void, light?: (on: boolean) => void, dispose?: () => void } | null, los?: (cat: Pt, at: Pt) => boolean }} CueDeps */

export const NOTICE_R = 6; // metres at which a trouble is noticed (a recipe's own `noticeR` is shorter: gorge-echo waits beside the spawn, so she has to walk up to it)
export const START_R = 4; // m from the rings: E starts the job
const CUE_EVERY = 6;// seconds between the trouble's calls
const CUE_VOLUME = 0.7;
const AWAY_R = 2; // m beyond a trouble's notice zone: she has left it, and coming back is a new approach
const dist2d = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// Where a recipe's trouble waits, and the voice it calls with: its first step's handoff (what the child first sees or hears), else where that step is.
export const troubleAnchor = (/** @type {RecipeLike} */ recipe) => { const s = recipe?.steps?.[0]; const at = s?.handoff?.at ?? s?.where; return at && Number.isFinite(at.x) && Number.isFinite(at.z) ? { x: at.x, z: at.z } : null; };
export const troubleVoice = (/** @type {RecipeLike} */ recipe) => { const s = recipe?.steps?.[0]; return s?.handoff?.sound ?? s?.beacon?.sound ?? 'mew'; };
const CRITTER_FOR = { oldsalty: 'seagull', flag: 'seagull', duckling: 'duck', egg: 'duck', chick: 'bird', parrot: 'bird', sela: 'mouse' }; // (the little creature by the trouble: a bird for most)

/**
 * The cue of one trouble. `job` is its row ({ id, ... }), `anchor` where it waits. deps (each optional; a missing part is just left out):
 *   sparkle (jobs/sparkle.js), cues (jobs/cuesound.js), voice, makeActor(anchor) -> { update(dt), dispose() }, los(cat, anchor) -> boolean (line of sight; default: yes).
 * update(dt, cat) -> 'noticed' when she is within NOTICE_R in sight, else 'idle'. No text, ever.
 */
export function createTroubleCue(/** @type {{ id: string, noticeR?: number, noticeAt?: Pt, noticeY?: number, noticeStill?: number }} */ job, /** @type {Pt} */ anchor, /** @type {CueDeps} */ deps = {}) {
  let gone = false;
  const id = `trouble-${job.id}`;
  deps.sparkle?.show?.(id, anchor);
  const call = deps.cues?.play?.(deps.voice ?? 'mew', anchor, { loop: true, every: CUE_EVERY, volume: CUE_VOLUME }) ?? null;
  const actor = deps.makeActor?.(anchor) ?? null;
  const radius = job.noticeR ?? NOTICE_R;
  let t = 0, nextCall = 0, still = 0;
  let was = /** @type {Pt | null} */ (null);
  return {
    id: job.id,
    anchor,
    update(/** @type {number} */ dt, /** @type {Pt} */ cat) {
      if (gone) return 'idle';
      t += dt;
      if (t >= nextCall) { nextCall = t + CUE_EVERY; actor?.act?.('call'); } // the creature calls when its sound does
      actor?.light?.(t % 2 < 1.2); // a thing that lights (a crystal) winks
      actor?.update?.(dt, cat);
      // noticeAt: where she must be, when that is not where the trouble waits (a wall between, the spawn beside it); noticeY: and at least this high (a roof it is only seen from)
      const from = job.noticeAt ?? anchor;
      if (!cat || dist2d(cat, from) > radius || (job.noticeY !== undefined && !(((/** @type {{ y?: number }} */ (cat)).y ?? -Infinity) >= job.noticeY))) return 'idle';
      // noticeStill: a trouble right on her way (the Old House's hall) starts only when she stops by it for that long, never as she walks past
      if (job.noticeStill) { still = was && dist2d(was, cat) < 0.4 * dt ? still + dt : 0; was = { x: cat.x, z: cat.z }; if (still < job.noticeStill) return 'idle'; }
      return deps.los && deps.los(cat, from) === false ? 'idle' : 'noticed';
    },
    dispose() {
      if (gone) return;
      gone = true;
      try { call?.stop?.(); } catch { /* the call is only a sound */ }
      try { deps.sparkle?.hide?.(id); } catch { /* the sparkle is only a sparkle */ }
      try { actor?.dispose?.(); } catch { /* the actor is only a creature */ }
    },
  };
}

// ---- one at a time ---------------------------------------------------------------------------------------------------------
/** Is a job running (a Big Job inside the set, or a job's own code that claimed the gate)? */
export const jobBusy = (/** @type {GateSession | null | undefined} */ session) => !!(session?.job?.active || session?.job?.busyOwn);
/**
 * Starts the job she noticed unless one is running. deps.start(row) -> the live job or null; deps.adopt(job) takes it. -> true when a job started.
 * A job that runs from its own code (the farm, market, lighthouse, greenhouse jobs, an errand of the day) asks the same gate: claimOwn / releaseOwn.
 */
export function startNoticed(/** @type {GateSession | null | undefined} */ session, /** @type {{ id: string }} */ row, /** @type {{ start?: (row: { id: string }) => LiveJob | null, adopt?: (job: LiveJob) => void }} */ deps = {}) {
  if (jobBusy(session) || typeof deps.start !== 'function') return false;
  const job = deps.start(row);
  if (!job) return false;
  deps.adopt?.(job);
  return true;
}
/** Is a place story's step open on this walk (cueOpen, host.js)? Then a noticed job does not take the card or the map pin; it is offered quietly (E starts it). */
export const storyHolds = (/** @type {unknown} */ session) => !!(/** @type {{ story?: { cueOpen?: () => boolean } | null } | null | undefined} */ (session))?.story?.cueOpen?.();
export { claimOwn, releaseOwn };
export const OWN_IDLE = 90; // seconds a job's own claim holds without progress: after that it is given up (nothing of the job is lost), so no job can keep the gate shut for good

// ---- the set on a walk ------------------------------------------------------------------------------------------------------
const CRITTER_VOICES = ['mew', 'rattle', 'gull', 'bubble', 'squeak', 'call', 'chime', 'thump', 'snore'];
/**
 * What session.job is on a walk that has a job set. ctx: { session, scene, audio, reducedMotion, ground, note, los?, onBlockedTrouble? }.
 * recipes: the recipes she may notice (already filtered). startRecipe(recipe, saved) -> a live job (jobs/live.js) or null.
 * resume: the saved walk's job ({ id, done?, ... }) or null: a saved job in progress picks up at once (no glimpse), a finished one stays quiet.
 * makeCue(recipe, anchor) is for tests; the default builds the real cue.
 */
export function createJobSet(/** @type {SetCtx} */ ctx, /** @type {readonly RecipeLike[]} */ recipes, /** @type {(recipe: RecipeLike, saved?: object | null) => LiveJob | null} */ startRecipe, /** @type {{ id?: string, done?: boolean } | null} */ resume = null, /** @type {((recipe: RecipeLike, anchor: Pt) => Cue) | null} */ makeCue = null) {
  const session = ctx.session;
  /** @type {LiveJob | null} */ let cur = null;
  /** @type {string | null} */ let lastDone = null;
  const quiet = new Set(/** @type {string[]} */ ([])); // done or broken this walk: their trouble stays quiet
  const own = /** @type {Map<string, number>} */ (new Map()); // a job's own claim -> seconds since its last progress
  /** @type {{ id: string, cue: Cue, recipe: RecipeLike }[]} */ let troubles = [];
  /** @type {ReturnType<typeof marks> | null} */ let sparkle = null;
  /** @type {ReturnType<typeof createCueSounds> | null} */ let cues = null;
  let disposed = false;
  /** @type {{ dispose?: () => void } | null} */ let folk = null; // the people kit for a person who waits as a trouble (park-picnic's girl)
  const told = new Set(/** @type {string[]} */ ([])); // troubles she noticed while a job's own claim kept them shut, and has not left since
  /** @type {{ update(dt: number, cat: Pt): void, dispose(): void }[]} */ const stayers = []; // the helped ones of finished jobs: in the world until the walk ends (staylive.js)
  /** @type {Pt | null} */ let dir = null; // a Vector3 borrowed from the camera on first use (the cue sounds want its heading)

  const marks = () => jobCueKit()?.createTroubleRings({ scene: /** @type {{ add(o: unknown): void }} */ (ctx.scene), reduced: !!ctx.reducedMotion, groundY: ctx.ground?.y?.bind(ctx.ground) }) ?? createSparkle(ctx.scene, { reduced: !!ctx.reducedMotion }); // (?cues=1: someone calling is Call rings)
  const shared = () => ({ sparkle: (sparkle ??= marks()), cues: (cues ??= createCueSounds(ctx.audio)) });
  const defaultCue = (/** @type {RecipeLike} */ recipe, /** @type {Pt} */ anchor) => {
    const parts = shared();
    const type = CRITTER_FOR[/** @type {keyof typeof CRITTER_FOR} */ (recipe.icon)] ?? 'mouse';
    const voice = troubleVoice(recipe);
    return createTroubleCue(recipe, anchor, {
      sparkle: parts.sparkle, cues: parts.cues, voice: CRITTER_VOICES.includes(voice) ? voice : 'mew', los: ctx.los,
      makeActor: (/** @type {Pt} */ at) => {
        const kit = /** @type {{ people?: (o: object) => { dispose?: () => void } }} */ (/** @type {unknown} */ (ctx)).people ?? jobPeopleKit();
        const actorCtx = { scene: ctx.scene, reducedMotion: ctx.reducedMotion, people: kit ? () => (folk ??= kit({ reducedMotion: !!ctx.reducedMotion })) : undefined, groundY: (/** @type {number} */ x, /** @type {number} */ z) => (ctx.ground?.y ? ctx.ground.y(x, z) : 0) };
        // a little creature, and beside it the recipe's own `trouble` (the thing itself: the toy in the water, the kite on its chimney), one handle for both
        const made = /** @type {NonNullable<ReturnType<NonNullable<CueDeps['makeActor']>>>[]} */ ([]);
        for (const make of [() => (recipe.noCritter ? null : createCritterActor(actorCtx, { type, at })), () => (recipe.trouble ? buildActor({ at, ...recipe.trouble }, actorCtx) : null), () => (recipe.also ? buildActor({ at, ...recipe.also }, actorCtx) : null)]) {
          try { const a = make(); if (a) made.push(a); } catch (err) { ctx.note?.('job', err); }
        }
        return { update: (dt, cat) => made.forEach((a) => a.update?.(dt, cat)), act: (v) => made.forEach((a) => a.act?.(v)), light: (on) => made.forEach((a) => a.light?.(on)), dispose: () => made.forEach((a) => a.dispose?.()) };
      },
    });
  };
  // A recipe's `signal` is what the place itself does about that job (the fair's music stops, the Rooftops' pigeons look up at the kite), set on areaData.jobFlags for the place's own
  // life to read. By default it holds while the trouble waits or the job runs; signalWhen 'unfixed' holds it until the job is done (or broke), whatever else runs. The walk's end takes it off.
  const signals = recipes.filter((r) => r.signal);
  function publish() {
    const area = session.areaData;
    if (!area || !signals.length) return;
    const flags = (area.jobFlags ??= {});
    for (const r of signals) {
      const mine = cur?.recipe?.id === r.id;
      const on = !disposed && (r.signalWhen === 'unfixed' ? !quiet.has(r.id) && !(mine && cur?.done) : cur ? mine && !cur.done : troubles.some((t) => t.id === r.id));
      for (const [key, value] of Object.entries(r.signal ?? {})) { if (on) flags[key] = value; else if (flags[key] === value) flags[key] = null; }
    }
  }
  function layTroubles() {
    for (const r of recipes) {
      if (quiet.has(r.id)) continue;
      const anchor = troubleAnchor(r);
      if (!anchor) continue;
      try { troubles.push({ id: r.id, recipe: r, cue: (makeCue ?? defaultCue)(r, anchor) }); } catch (err) { ctx.note?.('job', err); }
    }
  }
  function clearTroubles() {
    for (const t of troubles) { try { t.cue.dispose(); } catch (err) { ctx.note?.('job', err); } }
    troubles = [];
    try { folk?.dispose?.(); } catch { /* ignore */ }
    folk = null;
    told.clear();
    try { sparkle?.dispose?.(); } catch { /* ignore */ }
    try { cues?.dispose?.(); } catch { /* ignore */ }
    sparkle = null; cues = null;
  }
  function begin(/** @type {RecipeLike} */ recipe, /** @type {object | null} */ saved = null) {
    return startNoticed(session, { id: recipe.id }, {
      start: () => { try { return startRecipe(recipe, saved); } catch (err) { ctx.note?.('job', err); return null; } },
      adopt: (job) => { cur = job; clearTroubles(); },
    });
  }
  function retire() {
    const job = cur;
    cur = null;
    if (job?.over) { lastDone = job.recipe.id; quiet.add(job.recipe.id); } else if (job?.recipe) quiet.add(job.recipe.id); // a job that crashed is not started again at once
    try { const kept = job?.keep?.(); if (kept) stayers.push(kept); job?.dispose(); } catch (err) { ctx.note?.('job', err); }
    if (!disposed) layTroubles();
  }

  // A trouble she noticed that a job's own claim keeps shut says why, once an approach (never a silent nothing). It starts as ever once the claim goes.
  function rearm(/** @type {Pt} */ cat) {
    for (const { id, recipe } of troubles) {
      const from = told.has(id) ? recipe.noticeAt ?? troubleAnchor(recipe) : null;
      if (from && dist2d(cat, from) > (recipe.noticeR ?? NOTICE_R) + AWAY_R) told.delete(id);
    }
  }
  function sayWait(/** @type {string} */ id) {
    if (!own.size || told.has(id)) return; // (no claim held: it failed to start for another reason)
    if (!told.size) ctx.onBlockedTrouble?.(phrase('job.wait')); // (two troubles side by side: one line)
    told.add(id);
  }

  if (resume && typeof resume.id === 'string') {
    const r = recipes.find((x) => x.id === resume.id);
    if (resume.done === true) { lastDone = resume.id; quiet.add(resume.id); }
    else if (r) begin(r, resume);
  }
  if (!cur) layTroubles();

  const api = {
    get active() { return !!cur?.active; },
    get done() { return cur ? !!cur.done : lastDone !== null; },
    get over() { return cur ? !!cur.over : true; },
    get rung() { return cur?.rung ?? 0; }, get mover() { return /** @type {{ mover?: unknown } | null} */ (cur)?.mover ?? null; }, // (mover: read by the play-test seam)
    get recipe() { return cur?.recipe ?? null; },
    get run() { return cur?.run ?? null; },
    get premiseText() { return cur?.premiseText ?? null; },
    get busyOwn() { return own.size > 0; },
    get troubles() { return troubles.map((t) => t.id); },
    canClaim(/** @type {string} */ id) { return !cur && (own.size === 0 || own.has(id)); },
    claim(/** @type {string} */ id) { if (!api.canClaim(id)) return false; own.set(id, 0); return true; },
    release(/** @type {string} */ id) { own.delete(id); },
    ask(/** @type {boolean=} */ clueOnly) { cur?.ask(clueOnly); },
    // E by the rings of a job not yet started begins it (nobody has to know to stand still there); a running job answers for its own step.
    lift(/** @type {Pt} */ cat) {
      if (cur) return cur.lift?.(cat) ?? null;
      const t = troubles.find((x) => dist2d(cat, x.cue.anchor ?? troubleAnchor(x.recipe) ?? cat) <= START_R || (x.recipe.noticeAt && dist2d(cat, x.recipe.noticeAt) <= START_R)); // (or where she must stand to notice it)
      return t && !jobBusy(session) && !(t.recipe.waitStory && storyHolds(session)) ? { line: 'E — help here', ans: 'help', then: () => { begin(t.recipe); } } : null;
    },
    // a running job answers for itself; else any trouble waiting close by
    hush(/** @type {Pt} */ cat) { return cur ? !!cur.hush?.(cat) : troubles.some((t) => dist2d(cat, troubleAnchor(t.recipe) ?? cat) <= HUSH); },
    near(/** @type {Pt} */ cat) { return !!cur?.near?.(cat); }, // (a noticed job's open step only)
    afterCamera(/** @type {number} */ dt) { cur?.afterCamera(dt); },
    credit(/** @type {{ job?: string, step?: number, two?: boolean }} */ ev) {
      // a friend calls for help at a "needs two" moment she has not noticed the job of yet: it starts here at that step (as a walk picked up again: no glimpse)
      const asked = !cur && ev.two === false ? recipes.find((r) => r.id === ev.job && !quiet.has(r.id)) : null;
      if (asked) begin(asked, { id: asked.id, index: ev.step, state: {} });
      else cur?.credit?.(ev);
    },
    snapshot() { return cur ? cur.snapshot() : lastDone ? { id: lastDone, done: true } : null; },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Pt} */ catPos, /** @type {{ position: { clone: () => Pt }, getWorldDirection?: (v: Pt) => unknown } | null} */ camera, /** @type {unknown} */ s) {
      if (disposed) return;
      publish();
      if (catPos) for (const s of stayers) s.update(dt, catPos);
      for (const [id, idle] of own) { if (idle + dt > OWN_IDLE) own.delete(id); else own.set(id, idle + dt); }
      if (cur) {
        cur.update(dt, t, catPos, camera, s);
        if (cur.over || (!cur.active && !cur.done)) retire();
        return;
      }
      if (!catPos) return;
      if (cues) cues.update(catPos, camera?.getWorldDirection ? ((dir ??= camera.position.clone()), camera.getWorldDirection(dir), Math.atan2(-dir.x, -dir.z)) : 0);
      sparkle?.update?.(dt);
      rearm(catPos);
      for (const tr of troubles.slice()) {
        if (tr.cue.update(dt, catPos) !== 'noticed') continue;
        if (storyHolds(session)) continue; // a place story's step is open: it keeps the card and the pin; the trouble waits quietly, and E by it starts the job (lift)
        if (begin(tr.recipe)) return;
        sayWait(tr.id);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      own.clear();
      clearTroubles();
      try { cur?.dispose(); } catch (err) { ctx.note?.('job', err); }
      cur = null;
      for (const s of stayers.splice(0).reverse()) { try { s.dispose(); } catch (err) { ctx.note?.('job', err); } }
      publish();
    },
  };
  return api;
}
