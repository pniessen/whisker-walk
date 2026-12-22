// =============================================================================
// PLACE JOBS: THE JOB, LIVE (task 10). Lazy jobs chunk only. One job per walk.
// Wires the pure core (recipe, kinds, runner, ladder, pick, jobsave, joblog, jobtext) to the machinery (cue sounds, sparkle, watchers,
// movers, actors, the help ladder, the opening glimpse, the job box, the finish). The hard rule: NO text between the premise and the finish.
// The world, the cat's body and sound guide the player; this file never calls hud.toast, hud.setHint or hud.setObjective.
// (A screen reader is told the premise once, through a hidden region of the job's own that sighted players never see: jobtext.js.)
// =============================================================================
import { validateJob } from './recipe.js';
import { createJobRun } from './runner.js';
import { createLadder, LADDER } from './ladder.js';
import { createJobLog } from './joblog.js';
import { track } from '../diagnostics.js';
import { jobText, createPremiseVoice } from './jobtext.js';
import { finishJob, payJob } from './finish.js';
import { createJobBox } from './jobbox.js';
import { jobPeopleKit, jobTwoKit, jobCueKit } from './places/registry.js';
import { ENDINGS, registerEnding, HUSH } from './shared.js';
import { createCueSounds } from './cuesound.js';
import { createGreeter } from './greet.js';
import { createSparkle } from './sparkle.js';
import { STEP_NEAR } from '../game/stepnear.js';
import { createLadderLive, ladderAim } from './ladderlive.js';
import { createGlimpseLive } from './glimpselive.js';
import { GLANCE_HOLD } from './glimpse.js';
import { liftFor } from './lift.js';
import { createStepSay } from './say.js';
import { createJumpAnswer } from './jumpanswer.js';
import { enterKind, updateKind, exitKind, resetKind, canInteract, makeCast, SEARCH } from './kindslive.js';
import { phrase, THREE, buildCat, animateCat, aimHead, buildCritter, litMaterial, recordJobDone } from './tools.js';
/** @typedef {import('../types/jobs.js').XZ} XZ */
/** @typedef {{ update?: (dt: number) => unknown, dispose?: () => void, seconds?: number, stay?: ReturnType<typeof import('./stay.js').stayWith> }} Ending */
/** @typedef {import('../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */

// ENDINGS[recipe.ending](ctx) -> { update(dt) -> true when over, dispose() } | null. A place registers its finish scenes here (2 to 4 s; a still pose when reduced).
// An ending is a SECOND, separate scene: nothing a step adopted is held any more (every step's actors were freed and adopted objects restored first).
// ctx = the walk's job ctx plus { session, scene, reduced, actorCtx, people, groundY, sparkle, cues, tools }. THE STEP'S ACTORS ARE GONE by then (the last step
// has exited): an ending builds whatever characters it needs from ctx.actorCtx (createCatActor and friends, or an adopt). live.js calls the ending's
// dispose() when it is over or the job is left, and shuts sparkle and cues itself: the ending frees only what it made. `tools` is the jobs tools module
// (THREE, buildCat, phrase, ...).
export { ENDINGS, registerEnding, HUSH };
// (an explicit object, not `import * as`: a namespace import makes the bundler add a runtime helper to the start-up files)
const TOOLS = Object.freeze({ phrase, THREE, buildCat, animateCat, aimHead, buildCritter, litMaterial, recordJobDone });
/** @typedef {{ id?: string, done?: boolean, index?: number, state?: Record<string, unknown> }} Saved */
/** @typedef {{ session: Session, scene: import('three').Scene, recipe: JobRecipe, player?: { speed?: number, stalking?: boolean, inputActive?: boolean, zooming?: boolean, water?: string, canFloat?: boolean } | null, saved?: Saved | null, roomSeed?: number | null, camera?: import('three').Camera | null, hudRoot?: HTMLElement, progression: Parameters<typeof finishJob>[0]['progression'], log: Parameters<typeof finishJob>[0]['log'], audio?: Parameters<typeof createCueSounds>[0], ground?: { y?: (x: number, z: number) => number } | null, reducedMotion?: boolean, pace?: number, jobLog?: ReturnType<typeof createJobLog>, skipGlimpse?: boolean, split?: boolean, cardShowedPremise?: boolean, people?: unknown, twoRoom?: () => boolean, note?: (where: string, err: unknown) => void }} JobCtx */
/** @typedef {import('../types/jobs.js').JobRecipe} JobRecipe */
/** @typedef {import('../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../types/jobs.js').JobSession} Session */
export const ENDING_SECONDS = 2.5;
export const ENDING_MAX = 4;
const HIGH_METRES = 1; // above the ground by this much counts as up high for a watcher
const HOP_SECONDS = 0.5; // the hop back to the retry spot after a failed step
const HOP_HEIGHT = 0.6;
const RUN_RATIO = 1.15; // faster than this times the cat's own pace is running (full stick is about 1.0 times it; the zoomies charge is 1.55)
const DEFAULT_PACE = 2.6; // 2.2 + 0.4: only when the walk did not pass the cat's pace

const hashOf = (/** @type {unknown} */ s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const dist2d = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// ctx = the area-life ctx plus { session, hud, camera, recipe, saved, roomSeed, net, hudRoot, progression, log, audio, player, scene, people,
//   ground, reducedMotion, scent, sendEvent, jobLog, skipGlimpse, split, note }. -> JobLive, or null when the recipe is not good.
const CARRY_FLAGS = ['carrying', 'carried', 'held', 'inMouth'];
export function resumedState(/** @type {Saved | null | undefined} */ saved) {
  if (!saved || typeof saved !== 'object') return null;
  const state = { ...(saved.state && typeof saved.state === 'object' ? saved.state : {}) };
  for (const k of CARRY_FLAGS) delete state[k];
  return { ...saved, state };
}

// Standing in the first listen's zone already (beside the juggler): the 3 s fly-away would only hold her still where she waits, so there is none.
const inListenZone = (/** @type {StepLike | undefined} */ step, /** @type {Pt | undefined} */ cat) => step?.kind === 'listen' && !!cat && !!step.where && dist2d(cat, step.where) <= (step.where.r ?? 0);
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ kind?: string, items?: Pt[], where?: Pt & { r?: number }, handoff: { at: Pt, actor?: { who?: string } }, beacon: { actor?: { who?: string } }, notice: { x: number, y: number, z: number } }} StepLike */
// A listen step is open and she is already AT the next step's target (one of its search items, else its zone): the listen is done, the next opens with her there.
export const atNextTarget = (/** @type {StepLike | undefined} */ step, /** @type {StepLike | undefined} */ next, /** @type {Pt} */ cat) => step?.kind === 'listen' && !!next && (next.kind === 'search' ? (next.items ?? []).some((p) => dist2d(cat, p) <= SEARCH.FOUND) : !!next.where && !!step.where && dist2d(step.where, next.where) > (next.where.r ?? 0) && dist2d(cat, next.where) <= (next.where.r ?? 0)); // (a next zone that holds the listen's own zone is walked into, not skipped to)

// STEP 1 IS HERS TO DO: noticed while she already stands where it would be done (in its circle, or at what a listen points at), it waits until she has
// taken WALKED metres of her own from where she stood as the card came. A step with a `hold` has its own wait (house-cheese). -> still waiting?, or null when it need not wait.
export const WALKED = 1;
export function firstStepWait(/** @type {(StepLike & { hold?: number }) | undefined} */ step, /** @type {StepLike | undefined} */ next, /** @type {Pt | undefined} */ cat) {
  if (!cat || !step?.where || step.hold || (step.kind !== 'listen' && step.kind !== 'reach') || !(dist2d(cat, step.where) <= (step.where.r ?? 0) || atNextTarget(step, next, cat))) return null;
  const from = { x: cat.x, z: cat.z };
  let walked = false;
  return (/** @type {Pt} */ now) => !(walked ||= dist2d(now, from) >= WALKED);
}

// A press that is no interact must never be silent: by a twinkle of a later step she cannot take yet, or beside the step's actor, the actor calls and she turns to it.
/** @param {{ steps: StepLike[] }} recipe @param {number} stepIndex @param {{ actors: Map<string, { call?: () => void, group?: { position: Pt } }> } | null} handle @param {{ cat: { position: Pt }, notice: unknown }} session @param {{ play: (name: string, at: Pt, o: object) => unknown }} cues @param {number} now */
function answerPress(recipe, stepIndex, handle, session, cues, now) {
  const step = recipe.steps[stepIndex], cat = session.cat.position;
  const a = handle?.actors.get(step.handoff.actor?.who ?? step.beacon.actor?.who ?? ''), at = a?.group?.position;
  if (!handle || !(recipe.steps.some((s, j) => j > stepIndex && s.items?.some((p) => dist2d(cat, p) <= SEARCH.FOUND)) || (at && dist2d(cat, at) <= 3))) return;
  a?.call?.();
  cues.play('call', at ?? step.handoff.at, { loop: false });
  session.notice = { at: { x: step.notice.x, y: step.notice.y, z: step.notice.z }, until: now + 1.2, kind: 'perk' };
}

// Yes while she carries a job's item, or is within HUSH metres of anything the current step is about (before the first step: always).
export function jobHush(/** @type {JobStep | null} */ step, /** @type {JobPoint} */ cat, held = /** @type {{ job?: unknown } | null | undefined} */ (null), mover = /** @type {{ x: number, z: number } | null | undefined} */ (null)) {
  if (!step || held?.job) return true;
  return [step.handoff?.at, step.beacon?.at, step.where, step.itemAt, mover, ...(step.items ?? []), ...(step.points ?? [])].some((p) => p && dist2d(cat, p) <= HUSH);
}

// A carry step a partner finished: the item goes from this device's mouth and world.
// The cast the ending did not adopt is gone.
function keepAdopted(/** @type {ReturnType<typeof makeCast>} */ cast, /** @type {Set<unknown>} */ adopted, /** @type {JobCtx['note']} */ note) {
  for (const a of cast.all.slice()) if (!adopted.has(a)) { try { a.dispose?.(); } catch (err) { note?.('job', err); } }
  cast.all.splice(0, cast.all.length, ...cast.all.filter((a) => adopted.has(a)));
  for (const [who, a] of [...cast.actors]) if (!adopted.has(a)) cast.actors.delete(who);
}

// The pay, at the last step: leaving during the ending is leaving a finished job.
function payNow(/** @type {JobCtx} */ ctx, /** @type {JobRecipe} */ recipe, /** @type {ReturnType<typeof createJobLog>} */ jobLog) {
  try {
    const payResult = payJob({ log: ctx.log, progression: ctx.progression, recipe, place: recipe.place });
    jobLog.jobEnd({ job: recipe.id, outcome: 'done' }); track('job', { id: recipe.id, out: 'done', steps: recipe.steps.length });
    return { payResult, paid: true };
  } catch (err) { ctx.note?.('job', err); return { payResult: null, paid: false }; }
}

function dropJobItem(/** @type {Session} */ session, /** @type {JobStep} */ step) {
  if (step?.kind !== 'carry' || !step.item) return;
  const mouth = session.carry?.mouth;
  if (mouth && mouth.held?.id === step.item) { mouth.held = null; mouth.grip = 0; }
  session.carry?.items?.take?.(step.item);
}

export function startJob(/** @type {JobCtx} */ ctx) {
  /** @type {(() => void)[]} */ const undo = []; // what a half-built job has made so far, undone in reverse if building it throws
  const kids = ctx?.scene?.children?.length ?? 0;
  try {
    return buildJob(ctx, undo);
  } catch (err) {
    for (const f of undo.reverse()) { try { f(); } catch { /* keep undoing */ } }
    const ch = ctx?.scene?.children;
    if (ch) while (ch.length > kids) ctx.scene.remove(ch[ch.length - 1]);
    try { ctx?.note?.('job', err); } catch { /* ignore */ }
    return null;
  }
}

// recipe.resolve(seed) -> recipe: an optional PURE function on a seeded recipe (no clock, no Math.random) that returns the plain recipe this walk
// plays, e.g. a seeded step order or a seeded spot out of a few. It must keep the recipe's id and place (else: noted, no job). `seed` is the job seed:
//   in a room  hash(recipe.id) ^ roomSeed          (the same number on every device in the room: they all play the same recipe)
//   solo       hash(recipe.id) ^ (visits * 2654435761 >>> 0), visits = the place's walk count (planJob puts it on a recipe that has resolve as
//              `visits`), so a solo player's order changes from walk to walk; a walk picked up again keeps its walk count, so keeps its order.
// The result is what validateJob checks and what the job runs on; a recipe without resolve is used as it is.
const resolveRecipe = (/** @type {JobRecipe} */ recipe, /** @type {number} */ seed) => (typeof recipe?.resolve === 'function' ? recipe.resolve(seed) : recipe);
export const jobSeed = (/** @type {{ id?: string } | null | undefined} */ recipe, /** @type {number | null | undefined} */ roomSeed, visits = 0) => {
  const mix = roomSeed === undefined || roomSeed === null ? Math.imul(Number(visits) || 0, 2654435761) >>> 0 : (Number(roomSeed) || 0) >>> 0;
  return (hashOf(recipe?.id) ^ mix) >>> 0 || 1;
};

function buildJob(/** @type {JobCtx} */ ctx, /** @type {(() => void)[]} */ undo) {
  const { session, scene, player } = ctx;
  // This job was finished before the walk was put down: no job this walk (nothing is built, nothing paid, nothing resolved). A bare finished
  // stand-in stays on the session so that the walk's next snapshot still says { id, done: true } (a second interruption must not deal the job again).
  if (ctx.saved?.done === true) return { active: false, done: true, premiseText: null, snapshot: () => ({ id: /** @type {Saved} */ (ctx.saved).id, done: true }), over: true, update() {}, afterCamera() {}, ask() {}, credit() {}, dispose() {} };
  const seed = jobSeed(ctx.recipe, ctx.roomSeed, ctx.recipe?.visits);
  let recipe = ctx.recipe;
  try { recipe = resolveRecipe(ctx.recipe, seed); } catch (err) { ctx.note?.('job', err); return null; }
  if (recipe?.id !== ctx.recipe?.id || recipe?.place !== ctx.recipe?.place) { ctx.note?.('job', new Error(`job ${ctx.recipe?.id}: resolve() must keep the id and place`)); return null; }
  const problems = validateJob(recipe);
  if (problems.length) { ctx.note?.('job', new Error(`job ${recipe?.id}: ${problems.join('; ')}`)); return null; }
  const reduced = !!ctx.reducedMotion;
  const pace = Number.isFinite(ctx.pace) && /** @type {number} */ (ctx.pace) > 0 ? /** @type {number} */ (ctx.pace) : DEFAULT_PACE; // the cat's real pace (walk.js: breed speed, the place's multiplier)
  const jobLog = ctx.jobLog ?? createJobLog();
  const groundY = (/** @type {number} */ x, /** @type {number} */ z) => (ctx.ground?.y ? ctx.ground.y(x, z) : 0);
  const premiseText = jobText(recipe, 'premise');

  let now = 0; // the walk clock, from update's t (the ladder wants clock.elapsedTime)
  let disposed = false;
  let active = true;
  let finishing = false;
  let finished = false;
  let entered = false;
  let askCount = 0;
  let sessionEnd = /** @type {{ left: number, resolve: (value?: unknown) => void } | null} */ (null); // { left, resolve } the finish's wait, driven by update
  // A walk picked up again (walkresume.js): the job item is back at its pickup spot and nothing is in the cat's mouth (the mouth is never
  // saved), so a saved step state must not believe the cat still holds it: any carrying flag is dropped and the step's own init fills it in.
  const run = createJobRun(recipe, /** @type {Parameters<typeof createJobRun>[1]} */ (resumedState(ctx.saved)));

  const cues = createCueSounds(ctx.audio);
  undo.push(() => cues.dispose());
  let cue = jobCueKit()?.createCueJob({ scene, reduced }) ?? null, sparkle = cue?.sparkle ?? createSparkle(scene, { reduced }); // cue: the cue language's marks and ladder (?cues=1), in place of the sparkle and the three rungs
  undo.push(() => sparkle.dispose(), () => cue?.dispose());
  const cueFailed = (/** @type {unknown} */ err) => { ctx.note?.('job', err); try { cue?.dispose(); } catch { /* dropped anyway */ } cue = null; }; // a cue mark that throws: noted once, its marks taken down, the job goes on with the old ladder
  const clock = createLadder();
  const ladder = createLadderLive({ session, sparkle, cues, scent: session.scent, seed, clock: () => now, player });
  const box = createJobBox(/** @type {HTMLElement} */ (ctx.hudRoot), { reduced, onTap: () => api.ask() });
  const voice = createPremiseVoice(ctx.hudRoot, premiseText); undo.push(() => box.dispose(), () => voice.dispose()); const jump = createJumpAnswer({ session, scene, player: /** @type {Parameters<typeof createJumpAnswer>[0]['player']} */ (player), state: () => ctx.progression?.state, reduced, now: () => now }); const greet = createGreeter({ session, cues, now: () => now, point: () => api.ask(true) }); // ("jump!": a press below a high target); a character met out of order answers (greet.js)
  const say = createStepSay(recipe, ctx.hudRoot);
  const showBox = () => box.set({ heading: premiseText, say: say.line(run.index), stamps: run.stamps(), current: run.index });
  showBox(); const wait = firstStepWait(recipe.steps[0], recipe.steps[1], session.cat?.position); // from where she stands as the card comes

  // ---- per-step machinery: kindslive.js owns the hand-off, beacon, watcher, mover, actors and the kind's own part ----------
  let stepIndex = -1;
  let handle = /** @type {ReturnType<typeof enterKind> | null} */ (null); // the step's kindslive handle
  let beacon = /** @type {StepHandle['beacon']} */ (null); // { sparkleId, cueHandle }, stable for the step (the ladder compares identity)
  let best = Infinity, trotting = false, topRung = 0, retries = 0, stepSecs = 0, lastRung = 0;
  let aim = /** @type {JobPoint | null} */ (null); // where the help ladder points: the item until it is held (carry steps), then step.where
  let hop = /** @type {{ from: { x: number, y: number, z: number }, to: { x: number, y: number, z: number }, t: number } | null} */ (null); // { from, to, t } the hop back after a failed step
  let dir = /** @type {import('three').Vector3 | null} */ (null); // a Vector3 borrowed from the camera on first use (the cue sounds want its heading)
  // ONE crowd (the people factory's result) for the whole job (its steps' person actors and the ending): made on first use, with the camera for its LOD, ticked every
  // frame and freed with the job. A person actor swaps ctx.people for the crowd itself the first time it asks.
  let crowd = /** @type {{ update: () => void, dispose?: () => void } | null} */ (null);
  const makePeople = ctx.people ?? jobPeopleKit(); // (the walk's own pack, else the one a place with a person loaded: places/registry.js)
  const actorCtx = { scene, people: typeof makePeople === 'function' ? () => (crowd ??= makePeople({ camera: ctx.camera, reducedMotion: reduced })) : makePeople, reducedMotion: reduced, groundY };
  const tickCrowd = () => { if (crowd && ctx.camera) { try { crowd.update(); } catch (err) { ctx.note?.('job', err); } } };
  /** @type {import('../types/jobs.js').JobKit} */ const kctx = { cue: !!cue, camera: ctx.camera, session, player, cues, sparkle, scene, reduced, groundY, actorCtx, note: ctx.note, now: () => now, seed, saved: () => run.snapshot().state, resumed: !!ctx.saved, glance: /** @type {import('../types/jobs.js').JobKit['glance']} */ (undefined) };

  // recipe.cast: the characters that span steps (Old Salty, the mother cat), built now, before the glimpse, and alive until the ending starts.
  // An ending may adopt some (ctx.cast.adopt(who) -> the actor) and then owns them: they are freed when the ending is.
  const cast = makeCast(kctx, recipe.cast);
  kctx.cast = cast;
  undo.push(() => cast.dispose());
  const two = jobTwoKit()?.createTwoGate(kctx, recipe.id, ctx.twoRoom) ?? null; // "needs two" (?needstwo=1, needstwolive.js): one step waits for two cats
  const adopted = new Set();
  const castApi = { get: (/** @type {string} */ who) => cast.actors.get(who) ?? null, adopt: (/** @type {string} */ who) => { const a = cast.actors.get(who) ?? null; if (a) adopted.add(a); return a; } };

  function leaveStep(/** @type {string} */ reason) {
    if (stepIndex < 0) return;
    two?.close(); try { cue?.close(reason); } catch (err) { cueFailed(err); } jump.clear();
    ladder.clear();
    clock.reset();
    session.notice = null;
    session.autoTrot = null;
    if (handle) exitKind(handle, reason);
    if (reason === 'done') jobLog.stepEnd({ job: recipe.id, step: stepIndex, secs: Math.round(stepSecs), rung: topRung, retries });
    track('job-step', { id: recipe.id, step: stepIndex, out: reason, secs: Math.round(stepSecs), help: topRung, retries }); // the reports (docs/telemetry.md): every end, not only 'done'
    beacon = null; handle = null; stepIndex = -1; hop = null;
  }

  function enterStep(/** @type {number} */ i) {
    const step = recipe.steps[i];
    stepIndex = i;
    topRung = 0; retries = 0; stepSecs = 0; lastRung = 0; trotting = false; hop = null;
    const cat = session.cat.position;
    aim = step ? ladderAim(step, session.carry?.mouth?.held?.id ?? null) : null;
    best = aim ? dist2d(cat, aim) : Infinity;
    clock.reset();
    showBox();
    if (!step || two?.open(i)) return;
    handle = enterKind(kctx, step, i);
    beacon = handle.beacon; try { cue?.open(/** @type {never} */ (kctx), recipe, i, handle, !((ctx.progression?.state?.jobs?.done?.[recipe.id] ?? 0) > 0)); } catch (err) { cueFailed(err); }
  }

  // ---- facts ------------------------------------------------------------------------
  /** @type {import('../types/jobs.js').JobFacts & { cat: import('../types/jobs.js').JobCat }} */ const facts = { cat: { x: 0, y: 0, z: 0, speed: 0, stalking: false, running: false, high: false, water: 'dry', carrying: null }, pounced: false, interacted: false, seen: false, mover: null, items: null, repeat: null, secs: 0 };
  let prevPounce = 0, prevHeld = /** @type {{ job?: unknown, id?: string } | null} */ (null);
  function buildFacts(/** @type {number} */ dt) {
    const c = facts.cat, p = session.cat.position;
    c.x = p.x; c.y = p.y; c.z = p.z;
    c.speed = player?.speed ?? 0;
    c.stalking = !!player?.stalking;
    c.running = !c.stalking && !!player?.inputActive && (!!player?.zooming || /** @type {number} */ (c.speed) > RUN_RATIO * pace);
    c.high = p.y - groundY(p.x, p.z) > HIGH_METRES;
    c.water = player?.water ?? 'dry';
    const held = session.carry?.mouth?.held ?? null;
    c.carrying = held ? /** @type {string} */ (held.id) : null;
    // one frame each: a pounce starting, a job item put down
    const pt = session.pounceTime || 0;
    facts.pounced = pt > 0 && prevPounce <= 0;
    prevPounce = pt;
    facts.interacted = !!prevHeld && !!prevHeld.job && !held;
    prevHeld = held;
    facts.seen = false; facts.mover = null; facts.items = null; facts.repeat = null; facts.dropped = null;
    if (handle) Object.assign(facts, updateKind(handle, dt, c, facts));
    return facts;
  }

  // ---- finishing ----------------------------------------------------------------------
  let ending = /** @type {Ending | null} */ (null), heldShot = /** @type {ReturnType<typeof createGlimpseLive> | null} */ (null), after = /** @type {ReturnType<ReturnType<typeof import('./stay.js').stayWith>['carry']> | null} */ (null), endingLeft = 0, payResult = /** @type {ReturnType<typeof payJob> | null} */ (null), paid = false;
  function beginEnding() {
    active = false;
    finishing = true;
    session.autoTrot = null;
    session.notice = null;
    let scene2 = /** @type {Ending | null} */ (null);
    try { scene2 = ENDINGS[recipe.ending]?.({ ...ctx, recipe, session, scene, reduced, actorCtx, people: actorCtx.people, groundY, sparkle, cues, cast: castApi, tools: TOOLS, glance: kctx.glance }) ?? null; } catch (err) { ctx.note?.('job', err); }
    ending = scene2;
    keepAdopted(cast, adopted, ctx.note);
    endingLeft = Math.min(ENDING_MAX, ending?.seconds ?? (reduced ? 1.5 : ENDING_SECONDS)); // (an ending that looks somewhere says how long it needs)
    if (ending?.stay) { glimpseLive?.dispose(); heldShot = glimpseLive = ending.stay.hold(ctx, session, createGlimpseLive, () => { glimpseLive = null; }); } // (the old hold is let go first)
    ({ payResult, paid } = payNow(ctx, recipe, jobLog)); // paid now, at the last step: the ending scene and the finish box follow
  }
  function endEnding() {
    if (ending?.stay) after = ending.stay.carry(ending, cast.all.splice(0), ctx.camera, ctx.note); // with a stay, carried on until the walk ends
    else { ending?.dispose?.(); cast.dispose(); }
    ending = null;
    const wait = (/** @type {number} */ ms) => new Promise((resolve) => { sessionEnd = { left: ms / 1000, resolve }; });
    if (!paid) { box.set(null); endingLeft = -1; return; } // the pay failed: nothing to show
    finishJob({ log: ctx.log, progression: ctx.progression, box, recipe, place: recipe.place, heading: premiseText, stamps: run.stamps(), result: payResult, wait })
      .then(() => { if (!disposed) finished = true; }, (err) => ctx.note?.('job', err));
    endingLeft = -1;
  }

  // ---- the API ------------------------------------------------------------------------
  const glimpse = !ctx.skipGlimpse && !ctx.saved && !ctx.split && !inListenZone(recipe.steps[0], session.cat?.position) && ctx.camera && ctx.hudRoot
    ? createGlimpseLive({ camera: ctx.camera, hudRoot: ctx.hudRoot, premise: premiseText, stops: recipe.glimpse, reduced, session, onDone: () => { glimpseLive = null; } })
    : null;
  let glimpseLive = glimpse;
  undo.push(() => glimpseLive?.dispose());
  // A short camera glance from a step's own code (kctx.glance(stops)): the same camera drift as the opening glimpse, no caption. Never in a split (co-walk) job, on a
  // resumed walk, while another glimpse runs; any key skips it. It holds on the last of `stops`, then goes `back` (her own view) if given. -> whether it started.
  kctx.glance = (/** @type {JobRecipe['glimpse']} */ stops, /** @type {NonNullable<JobRecipe['glimpse']>[number] | undefined} */ back) => {
    if ((!!glimpseLive && glimpseLive !== heldShot) || disposed || ctx.skipGlimpse || ctx.split || ctx.saved || !ctx.camera || !ctx.hudRoot || !Array.isArray(stops) || !stops.length) return false; // (a finish's held shot gives way to its look; any other glimpse runs first)
    if (heldShot) { glimpseLive?.dispose(); heldShot = null; }
    glimpseLive = createGlimpseLive({ camera: ctx.camera, hudRoot: ctx.hudRoot, caption: false, stops: back ? [...stops, back] : stops, hold: GLANCE_HOLD, holdAt: stops.length - 1, reduced, session, onDone: () => { glimpseLive = null; } });
    return true;
  };

  // Mine: tell the room (once per step; a credited step is never echoed). Credited: the partner's, so no send.
  function stepDone(/** @type {number} */ i, /** @type {boolean} */ jobDone, credited = false) {
    if (!credited && session.net) { try { session.net.sendEvent({ v: 1, id: session.playerId, type: 'job-step', job: recipe.id, step: i }); } catch (err) { ctx.note?.('job', err); } }
    leaveStep('done');
    if (jobDone) { showBox(); beginEnding(); return; }
    enterStep(run.index);
  }

  function tickJob(/** @type {number} */ dt, /** @type {number} */ t, /** @type {XZ} */ catPos, /** @type {import('three').Camera | null | undefined} */ camera) {
    now = t;
    cues.update(catPos, (camera?.getWorldDirection ? (dir ??= camera.position.clone(), camera.getWorldDirection(dir), Math.atan2(-/** @type {NonNullable<typeof dir>} */ (dir).x, -/** @type {NonNullable<typeof dir>} */ (dir).z)) : 0));
    sparkle.update(dt); try { cue?.tick(dt); } catch (err) { cueFailed(err); } jump.update(dt);
    tickCrowd(); voice.tick(dt); // (before the glimpse's early return: she is told as it plays)
    if (sessionEnd) { sessionEnd.left -= dt; if (sessionEnd.left <= 0) { const r = sessionEnd.resolve; sessionEnd = null; r(); } }
    if (finishing) {
      if (endingLeft >= 0) {
        const over = ending?.update?.(dt) === true;
        ending?.stay?.fx(dt, session.cat.position);
        endingLeft -= dt;
        if (over || endingLeft <= 0) endEnding();
      } else after?.update(dt, session.cat.position);
      return;
    }
    if (say.changed()) showBox(); // (the line names the button of what is in her hands now)
    for (const a of cast.all) a.update?.(dt); // the cast lives through the glimpse and every step
    if (glimpseLive?.active) return; // the glimpse holds the walk; the ladder clock waits too
    if (!entered) { entered = true; enterStep(run.index); }
    if (stepIndex < 0) return;
    if (two?.holding) { if (two.update(dt)) enterStep(stepIndex); return; } // the step opens once the two have done it
    const step = recipe.steps[stepIndex];
    stepSecs += dt;
    if (hop) {
      hop.t = Math.min(HOP_SECONDS, hop.t + dt);
      const k = hop.t / HOP_SECONDS;
      session.cat.position.set(hop.from.x + (hop.to.x - hop.from.x) * k, hop.from.y + (hop.to.y - hop.from.y) * k + HOP_HEIGHT * Math.sin(k * Math.PI), hop.from.z + (hop.to.z - hop.from.z) * k);
      if (hop.t >= HOP_SECONDS) { session.cat.position.set(hop.to.x, hop.to.y, hop.to.z); hop = null; } // lands exactly
      for (const a of /** @type {{ update?: (dt: number) => void }[]} */ (/** @type {unknown} */ (handle?.all ?? []))) a.update?.(0);
      return;
    }
    const f = buildFacts(dt), held = stepIndex === 0 && !!wait?.(f.cat);
    f.secs = stepSecs;  if (!held && atNextTarget(step, recipe.steps[stepIndex + 1], f.cat) && run.credit(stepIndex)) return stepDone(stepIndex, false); // skip ahead: she walked straight to what the listen points at
    const r = held ? /** @type {ReturnType<typeof run.tick>} */ ({}) : run.tick(f);
    if (r.failed) {
      retries += 1;
      const to = /** @type {XZ} */ (r.failed.retry);
      const from = session.cat.position;
      // a short hop back to the retry spot (a plain move under reduced motion)
      if (reduced) from.set(to.x, groundY(to.x, to.z), to.z);
      else hop = { from: { x: from.x, y: from.y, z: from.z }, to: { x: to.x, y: groundY(to.x, to.z), z: to.z }, t: 0 };
      resetKind(/** @type {StepHandle} */ (handle));
      session.autoTrot = null;
      aim = ladderAim(step, f.cat.carrying, session.jobLies);
      best = dist2d(to,/** @type {XZ} */ (aim));
    }
    if (r.stepDone !== undefined) { stepDone(r.stepDone, !!r.jobDone); return; } else greet(dt, handle, ladderAim(step, f.cat.carrying, session.jobLies), stepSecs);
    // the help ladder: progress = a step event (handled above) or getting 3 m closer; the auto-trot's gain never counts
    const nowAim = ladderAim(step, f.cat.carrying, session.jobLies);
    let progressed = false;
    if (nowAim !== aim) { aim = nowAim; best = dist2d(f.cat, /** @type {XZ} */ (aim)); progressed = true; } // the item is in her mouth: that was progress
    const d = dist2d(f.cat, /** @type {XZ} */ (aim));
    if (session.autoTrot) trotting = true;
    else if (trotting) { trotting = false; best = d; } // what the trot gained is absorbed
    else if (d <= best - LADDER.closer) { best = d; progressed = true; }
    else if (d < best) { /* closer, but not by enough to count yet: keep the old best */ }
    const paused = !!(session.fair?.riding || session.rest || session.chasing); if (cue) { try { cue.update(dt, f.cat, paused); return; } catch (err) { cueFailed(err); } } // the cue ladder: its own progress rules, one set of timings (a mark that throws: dropped, and the old ladder runs this frame)
    const rung = clock.tick(dt, { progressed, paused, playerMoving: !!player?.inputActive });
    if (rung !== lastRung) { topRung = Math.max(topRung, rung); lastRung = rung; ladder.apply(rung, step, beacon, askCount); }
    ladder.update(dt);
  }

  function crash(/** @type {unknown} */ err) {
    try { ctx.note?.('job', err); } catch { /* the note is only a note */ }
    try { api.dispose(); } catch (e2) { disposed = true; active = false; try { ctx.note?.('job', e2); } catch { /* ignore */ } }
  }

  const api = {
    get active() { return active && !disposed; },
    get done() { return run.done || finished; },
    get over() { return finished; }, // the finish box has come and gone: nothing of the job is on screen any more
    get rung() { return cue ? cue.rung : clock.rung; }, get mover() { return handle?.moverState ?? null; }, // (mover: where a follow step's animal is now; read by the play-test seam)
    recipe, run, premiseText,
    hush: (/** @type {JobPoint} */ cat) => api.active && jobHush(stepIndex < 0 ? null : recipe.steps[stepIndex], cat, session.carry?.mouth?.held, handle?.moverState), // the walk asks (game/interactions.js): should the bystanders' offers keep quiet where the cat is?
    near: (/** @type {{ x: number, z: number }} */ cat) => api.active && stepIndex >= 0 && (jobHush(recipe.steps[stepIndex], cat, null, handle?.moverState) || (!!session.jobLies && Math.hypot(session.jobLies.x - cat.x, session.jobLies.z - cat.z) <= STEP_NEAR)), // an open step's target, or a job thing she put down, in reach (game/stepnear.js)
    lift: (/** @type {JobPoint} */ cat) => (!api.active || stepIndex < 0 || two?.holding || hop || player?.canFloat ? null // what E would do here for the open step (lift.js), or null
      : liftFor(recipe.steps[stepIndex], { x: cat.x, y: cat.y ?? 0, z: cat.z, carrying: /** @type {string | undefined} */ (session.carry?.mouth?.held?.id) }, handle?.moverState)),
    /** @param {boolean} [clueOnly] */ ask(clueOnly) {
      if (disposed || !active || stepIndex < 0) return;
      if (two?.holding) { two.ask(); return; }
      if (!clueOnly && handle && canInteract(handle, session.cat.position)) { handle.keyHit = true; return; } // by a target the press is an interact, not an ask
      askCount += 1; if (!clueOnly) answerPress(recipe, stepIndex, handle, /** @type {never} */ (session), cues, now);
      if (cue) { try { cue.ask(); } catch (err) { cueFailed(err); } if (cue) { topRung = Math.max(topRung, cue.rung); if (!clueOnly) jump.press(recipe.steps[stepIndex]); return; } }
      clock.ask();
      topRung = Math.max(topRung, 3);
      lastRung = 3;
      ladder.apply(3, recipe.steps[stepIndex], beacon, askCount); if (!clueOnly) jump.press(recipe.steps[stepIndex]); // below a high target: she looks up and is shown the hop
    },
    // One throw inside a job (an actor, a fx, a hook) must never take the walk with it: it is noted, the job is torn down (that frees the glimpse's hold on the camera and the cat) and the walk goes on without it.
    afterCamera(/** @type {number} */ dt) { try { glimpseLive?.update(dt); } catch (err) { crash(err); } },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {XZ} */ catPos, /** @type {import('three').Camera | null | undefined} */ camera, /** @type {unknown} */ _session) {
      if (disposed) return;
      try { tickJob(dt, t, catPos, camera); } catch (err) { crash(err); }
    },
    keep() { const k = after?.take(crowd) ?? null; if (k) crowd = null; return k; }, // the helped ones, handed on before the finished job is disposed (jobs/notice.js)
    // A partner finished step ev.step of job ev.job. A later step than ours catches us up through the gap; an earlier one, another job's, or
    // garbage is ignored. Only one cat holds the job item: a carry step credited here takes the item off this device's world and mouth.
    credit(/** @type {{ job?: string, step: number, two?: boolean } | null | undefined} */ ev) {
      if (disposed || !active || finishing || ev?.job !== recipe.id || !Number.isInteger(ev.step)) return;
      if (ev.two === true) { two?.solve(ev.step); return; }
      if (ev.two === false) ev = { job: ev.job, step: ev.step - 1 }; // a friend waits at step ev.step: everything before it is done
      const from = run.index;
      if (ev.step < from || ev.step >= recipe.steps.length) return;
      if (!run.credit(ev.step)) return;
      for (let k = from; k <= ev.step; k++) dropJobItem(session, recipe.steps[k]);
      const wasIn = stepIndex >= 0;
      if (wasIn) leaveStep('done');
      if (run.done) { showBox(); beginEnding(); return; }
      if (wasIn) enterStep(run.index); else showBox();
    },
    // A finished job (paid, in its ending or its finish box) is saved as just { id, done: true }: a walk picked up again has no job, and never pays twice.
    snapshot: () => (run.done || finishing ? { id: recipe.id, done: true } : run.snapshot()),
    dispose() {
      if (disposed) return;
      disposed = true;
      active = false;
      const safe = (/** @type {() => void} */ f) => { try { f(); } catch (err) { try { ctx.note?.('job', err); } catch { /* ignore */ } } }; // one part failing to go must not leave the rest (the camera hold, the sparkle) up
      safe(() => { if (!paid) { jobLog.jobEnd({ job: recipe.id, outcome: 'left' }); track('job', { id: recipe.id, out: 'left', step: stepIndex }); } });
      safe(() => leaveStep('left'));
      safe(() => two?.dispose()); safe(() => cue?.dispose());
      safe(() => { glimpseLive?.dispose(); }); glimpseLive = null;
      safe(() => { ending?.dispose?.(); }); safe(() => ending?.stay?.dispose()); ending = null; safe(() => after?.drop()); safe(() => cast.dispose());
      safe(() => crowd?.dispose?.()); crowd = null;
      safe(() => { if (sessionEnd) { const r = sessionEnd.resolve; sessionEnd = null; r(); } });
      safe(() => cues.dispose());
      safe(() => sparkle.dispose());
      safe(() => box.dispose()); safe(() => voice.dispose());
      session.notice = null;
      session.autoTrot = null;
    },
  };
  return api;
}
