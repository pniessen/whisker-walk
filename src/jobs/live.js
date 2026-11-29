// =============================================================================
// PLACE JOBS: THE JOB, LIVE (task 10). Lazy jobs chunk only. One job per walk.
// Wires the pure core (recipe, kinds, runner, ladder, pick, jobsave, joblog, jobtext) to the machinery (cue sounds, sparkle, watchers,
// movers, actors, the help ladder, the opening glimpse, the job box, the finish). The hard rule: NO text between the premise and the finish.
// The world, the cat's body and sound guide the player; this file never calls hud.toast, hud.setHint or hud.setObjective.
// =============================================================================
import { validateJob } from './recipe.js';
import { createJobRun } from './runner.js';
import { createLadder, LADDER } from './ladder.js';
import { createJobLog } from './joblog.js';
import { jobText } from './jobtext.js';
import { finishJob } from './finish.js';
import { createJobBox } from './jobbox.js';
import { createCueSounds } from './cuesound.js';
import { createSparkle } from './sparkle.js';
import { createLadderLive } from './ladderlive.js';
import { createGlimpseLive } from './glimpselive.js';
import { createWatcher } from './watcher.js';
import { createWatcherLive } from './watcherlive.js';
import { followMover, leadMover, fleeMover } from './movers.js';
import { createCatActor, createPersonActor, createCritterActor } from './actors.js';
import { phrase } from './tools.js';

// ENDINGS[recipe.ending](ctx) -> { update(dt) -> true when over, dispose() } | null. A place registers its finish scenes here (2 to 4 s; a still pose when reduced).
export const ENDINGS = {};
export const registerEnding = (id, fn) => { ENDINGS[id] = fn; };
export const ENDING_SECONDS = 2.5;
export const ENDING_MAX = 4;
const HIGH_METRES = 1; // above the ground by this much counts as up high for a watcher
const MOVER_FACTORIES = { follow: followMover, lead: leadMover, flee: fleeMover };
const MOVER_SPEED = { follow: 1.6, lead: 1.8, flee: 3 };
const ACTORS = { cat: createCatActor, person: createPersonActor, critter: createCritterActor };

const hashOf = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const dist2d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ctx = the area-life ctx plus { session, hud, camera, recipe, saved, roomSeed, net, hudRoot, progression, log, audio, player, scene, people,
//   ground, reducedMotion, scent, sendEvent, jobLog, skipGlimpse, split, note }. -> JobLive, or null when the recipe is not good.
const CARRY_FLAGS = ['carrying', 'carried', 'held', 'inMouth'];
export function resumedState(saved) {
  if (!saved || typeof saved !== 'object') return null;
  const state = { ...(saved.state && typeof saved.state === 'object' ? saved.state : {}) };
  for (const k of CARRY_FLAGS) delete state[k];
  return { ...saved, state };
}

export function startJob(ctx) {
  const undo = []; // what a half-built job has made so far, undone in reverse if building it throws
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

function buildJob(ctx, undo) {
  const { session, recipe, scene, player } = ctx;
  const problems = validateJob(recipe);
  if (problems.length) { ctx.note?.('job', new Error(`job ${recipe?.id}: ${problems.join('; ')}`)); return null; }
  const reduced = !!ctx.reducedMotion;
  const jobLog = ctx.jobLog ?? createJobLog();
  const groundY = (x, z) => (ctx.ground?.y ? ctx.ground.y(x, z) : 0);
  const seed = (hashOf(recipe.id) ^ ((Number(ctx.roomSeed) || 0) >>> 0)) >>> 0 || 1;
  const premiseText = jobText(recipe, 'premise');
  const extrasLabel = phrase('job.extras');

  let now = 0; // the walk clock, from update's t (the ladder wants clock.elapsedTime)
  let disposed = false;
  let active = true;
  let finishing = false;
  let finished = false;
  let entered = false;
  let askCount = 0;
  let sessionEnd = null; // { left, resolve } the finish's wait, driven by update
  // A walk picked up again (walkresume.js): the job item is back at its pickup spot and nothing is in the cat's mouth (the mouth is never
  // saved), so a saved step state must not believe the cat still holds it: any carrying flag is dropped and the step's own init fills it in.
  const run = createJobRun(recipe, resumedState(ctx.saved));

  const cues = createCueSounds(ctx.audio);
  undo.push(() => cues.dispose());
  const sparkle = createSparkle(scene, { reduced });
  undo.push(() => sparkle.dispose());
  const clock = createLadder();
  const ladder = createLadderLive({ session, sparkle, cues, scent: session.scent, seed, clock: () => now, player });
  const box = createJobBox(ctx.hudRoot, { reduced, onTap: () => api.ask() });
  undo.push(() => box.dispose());
  const showBox = () => box.set({ heading: premiseText, stamps: run.stamps(), current: run.index });
  showBox();

  // ---- per-step machinery ---------------------------------------------------------
  let stepIndex = -1;
  let beacon = null; // { sparkleId, cueHandle }, stable for the step (the ladder compares identity)
  let handoffHandle = null;
  let watcher = null, watcherLive = null;
  let mover = null, moverState = null, moverSpec = null;
  const actors = new Map(); // who -> actor, for this step
  let best = Infinity, trotting = false, topRung = 0, retries = 0, stepSecs = 0, lastRung = 0;
  let dir = null; // a Vector3 borrowed from the camera on first use (the cue sounds want its heading)
  const actorCtx = { scene, people: ctx.people, reducedMotion: reduced, groundY };

  function makeActor(spec) {
    const make = ACTORS[spec?.type ?? 'person'];
    if (!make) return null;
    const { type: _t, who, ...opts } = spec;
    try {
      const a = make(actorCtx, opts);
      if (who) actors.set(who, a);
      return a;
    } catch (err) { ctx.note?.('job', err); return null; }
  }
  const stubActor = { voice: 'call' };

  function disposeStepMachinery() {
    watcherLive?.dispose();
    watcher = null; watcherLive = null;
    mover = null; moverState = null; moverSpec = null;
    for (const a of actors.values()) a.dispose?.();
    actors.clear();
  }

  function initMover() {
    if (!mover) return;
    moverState = mover.init();
    const a = moverSpec?.actorOf;
    a?.group?.position?.set?.(moverState.x, groundY(moverState.x, moverState.z), moverState.z);
  }

  function leaveStep(reason) {
    if (stepIndex < 0) return;
    sparkle.hide(`step${stepIndex}`);
    beacon?.cueHandle?.stop?.();
    handoffHandle?.stop?.();
    ladder.clear();
    clock.reset();
    session.notice = null;
    session.autoTrot = null;
    disposeStepMachinery();
    if (reason === 'done') jobLog.stepEnd({ job: recipe.id, step: stepIndex, secs: Math.round(stepSecs), rung: topRung, retries });
    beacon = null; handoffHandle = null; stepIndex = -1;
  }

  function enterStep(i) {
    const step = recipe.steps[i];
    stepIndex = i;
    topRung = 0; retries = 0; stepSecs = 0; lastRung = 0; trotting = false;
    const cat = session.cat.position;
    best = step?.where ? dist2d(cat, step.where) : Infinity;
    clock.reset();
    showBox();
    if (!step) return;
    // hand-off: the moment the last step ends. The cat notices; a sound once; a character's act.
    session.notice = { at: { x: step.notice.x, y: step.notice.y, z: step.notice.z }, until: now + 1.2, kind: 'perk' };
    const h = step.handoff;
    if (h.sound) handoffHandle = cues.play(h.sound, h.at, { loop: false });
    // the step's watcher or mover, if the recipe gives one (Task 19 fills in the rest of the kinds)
    if (step.watcher) {
      const w = step.watcher;
      const actor = w.actor ? (makeActor(w.actor) ?? stubActor) : stubActor;
      watcher = createWatcher({ ...w, actor: undefined, seed: (seed + i) >>> 0 });
      watcherLive = createWatcherLive({ scene, watcher, actor, reduced, cues, groundY });
    }
    if (step.mover && MOVER_FACTORIES[step.mover.type]) {
      moverSpec = { ...step.mover };
      mover = MOVER_FACTORIES[moverSpec.type](moverSpec);
      if (moverSpec.actor) moverSpec.actorOf = makeActor(moverSpec.actor);
      initMover();
    }
    const a = h.actor ? actors.get(h.actor.who) : null;
    if (a?.act) a.act(h.actor.act);
    // the beacon: a steady cue in the world
    const id = `step${i}`;
    sparkle.show(id, step.beacon.at);
    const cueHandle = step.beacon.sound ? cues.play(step.beacon.sound, step.beacon.at, { loop: true }) : null;
    beacon = { sparkleId: id, cueHandle };
  }

  // ---- facts ------------------------------------------------------------------------
  const facts = { cat: { x: 0, y: 0, z: 0, speed: 0, stalking: false, running: false, high: false, water: 'dry', carrying: null }, pounced: false, interacted: false, seen: false, mover: null, items: null, repeat: null };
  let prevPounce = 0, prevHeld = null;
  // Movers key on the nearest cat, mine or a partner's. A partner's run and stalk are not on the wire, so they read false.
  const near = { x: 0, z: 0, running: false, stalking: false, pounced: false, interacted: false };
  function moverCat(c) {
    near.x = c.x; near.z = c.z; near.running = c.running; near.stalking = c.stalking; near.pounced = facts.pounced; near.interacted = facts.interacted;
    let bestD = Math.hypot(c.x - (moverState?.x ?? c.x), c.z - (moverState?.z ?? c.z));
    const list = session.remotes?.list;
    if (Array.isArray(list)) {
      for (const r of list) {
        const p = r?.group?.position;
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z) || r.group.visible === false) continue;
        const d = Math.hypot(p.x - (moverState?.x ?? c.x), p.z - (moverState?.z ?? c.z));
        if (d < bestD) { bestD = d; near.x = p.x; near.z = p.z; near.running = false; near.stalking = false; }
      }
    }
    return near;
  }
  function buildFacts(dt) {
    const c = facts.cat, p = session.cat.position;
    c.x = p.x; c.y = p.y; c.z = p.z;
    c.speed = player?.speed ?? 0;
    c.stalking = !!player?.stalking;
    c.running = !c.stalking && !!player?.inputActive && (player?.zooming || c.speed > 3.0);
    c.high = p.y - groundY(p.x, p.z) > HIGH_METRES;
    c.water = player?.water ?? 'dry';
    const held = session.carry?.mouth?.held ?? null;
    c.carrying = held ? held.id : null;
    // one frame each: a pounce starting, a job item put down
    const pt = session.pounceTime || 0;
    facts.pounced = pt > 0 && prevPounce <= 0;
    prevPounce = pt;
    facts.interacted = !!prevHeld && !!prevHeld.job && !held;
    prevHeld = held;
    facts.seen = false;
    if (watcherLive) {
      facts.seen = watcherLive.update(dt, c, { high: c.high, stalking: c.stalking }).seen;
      if (facts.seen) watcherLive.spotted();
    }
    facts.mover = null;
    if (mover && moverState) {
      moverState = mover.step(moverState, moverCat(c), dt);
      facts.mover = moverState;
      const act = moverSpec.actorOf;
      if (act) act.walkTo({ x: moverState.x, z: moverState.z }, (moverSpec.speed ?? MOVER_SPEED[moverSpec.type]) * (moverState.mode === 'hide' ? 2 : 1));
    }
    return facts;
  }

  // ---- finishing ----------------------------------------------------------------------
  let ending = null, endingLeft = 0;
  function beginEnding() {
    active = false;
    finishing = true;
    session.autoTrot = null;
    session.notice = null;
    let scene2 = null;
    try { scene2 = ENDINGS[recipe.ending]?.({ ...ctx, session, scene, reduced }) ?? null; } catch (err) { ctx.note?.('job', err); }
    ending = scene2;
    endingLeft = reduced ? 1.5 : ENDING_SECONDS;
  }
  function endEnding() {
    ending?.dispose?.();
    ending = null;
    const wait = (ms) => new Promise((resolve) => { sessionEnd = { left: ms / 1000, resolve }; });
    finishJob({ log: ctx.log, progression: ctx.progression, box, recipe, place: recipe.place, heading: premiseText, stamps: run.stamps(), wait })
      .then(() => { if (disposed) return; finished = true; jobLog.jobEnd({ job: recipe.id, outcome: 'done' }); }, (err) => ctx.note?.('job', err));
    endingLeft = -1;
  }

  // ---- the API ------------------------------------------------------------------------
  const glimpse = !ctx.skipGlimpse && !ctx.saved && !ctx.split && ctx.camera && ctx.hudRoot
    ? createGlimpseLive({ camera: ctx.camera, hudRoot: ctx.hudRoot, premise: premiseText, stops: recipe.glimpse, reduced, session, onDone: () => { glimpseLive = null; } })
    : null;
  let glimpseLive = glimpse;
  undo.push(() => glimpse?.dispose());

  // Mine: tell the room (once per step; a credited step is never echoed). Credited: the partner's, so no send.
  function stepDone(i, jobDone, credited = false) {
    if (!credited && session.net) { try { session.net.sendEvent({ v: 1, id: session.playerId, type: 'job-step', job: recipe.id, step: i }); } catch (err) { ctx.note?.('job', err); } }
    leaveStep('done');
    if (jobDone) { showBox(); beginEnding(); return; }
    enterStep(run.index);
  }

  function dropJobItem(step) {
    if (step?.kind !== 'carry' || !step.item) return;
    const mouth = session.carry?.mouth;
    if (mouth?.held?.id === step.item) { mouth.held = null; mouth.grip = 0; }
    session.carry?.items?.take?.(step.item);
  }

  const api = {
    get active() { return active && !disposed; },
    get done() { return run.done || finished; },
    get rung() { return clock.rung; },
    recipe, run, premiseText, extrasLabel,
    ask() {
      if (disposed || !active || stepIndex < 0) return;
      askCount += 1;
      clock.ask();
      topRung = Math.max(topRung, 3);
      lastRung = 3;
      ladder.apply(3, recipe.steps[stepIndex], beacon, askCount);
    },
    afterCamera(dt) { glimpseLive?.update(dt); },
    update(dt, t, catPos, camera, _session) {
      if (disposed) return;
      now = t;
      cues.update(catPos, (camera?.getWorldDirection ? (dir ??= camera.position.clone(), camera.getWorldDirection(dir), Math.atan2(-dir.x, -dir.z)) : 0));
      sparkle.update(dt);
      for (const a of actors.values()) a.update?.(dt);
      moverSpec?.actorOf?.update?.(dt);
      if (sessionEnd) { sessionEnd.left -= dt; if (sessionEnd.left <= 0) { const r = sessionEnd.resolve; sessionEnd = null; r(); } }
      if (finishing) {
        if (endingLeft >= 0) {
          const over = ending?.update?.(dt) === true;
          endingLeft -= dt;
          if (over || endingLeft <= 0) endEnding();
        }
        return;
      }
      if (glimpseLive?.active) return; // the glimpse holds the walk; the ladder clock waits too
      if (!entered) { entered = true; enterStep(run.index); }
      if (stepIndex < 0) return;
      const step = recipe.steps[stepIndex];
      stepSecs += dt;
      const f = buildFacts(dt);
      const r = run.tick(f);
      if (r.failed) {
        retries += 1;
        const to = r.failed.retry;
        session.cat.position.set(to.x, groundY(to.x, to.z), to.z);
        watcher?.reset();
        initMover();
        session.autoTrot = null;
        best = dist2d(session.cat.position, step.where);
      }
      if (r.stepDone !== undefined) { stepDone(r.stepDone, !!r.jobDone); return; }
      // the help ladder: progress = a step event (handled above) or getting 3 m closer; the auto-trot's gain never counts
      const d = dist2d(f.cat, step.where);
      let progressed = false;
      if (session.autoTrot) trotting = true;
      else if (trotting) { trotting = false; best = d; } // what the trot gained is absorbed
      else if (d <= best - LADDER.closer) { best = d; progressed = true; }
      else if (d < best) { /* closer, but not by enough to count yet: keep the old best */ }
      const paused = !!(session.fair?.riding || session.rest);
      const rung = clock.tick(dt, { progressed, paused, playerMoving: !!player?.inputActive });
      if (rung !== lastRung) { topRung = Math.max(topRung, rung); lastRung = rung; ladder.apply(rung, step, beacon, askCount); }
      ladder.update(dt);
    },
    // A partner finished step ev.step of job ev.job. A later step than ours catches us up through the gap; an earlier one, another job's, or
    // garbage is ignored. Only one cat holds the job item: a carry step credited here takes the item off this device's world and mouth.
    credit(ev) {
      if (disposed || !active || finishing || ev?.job !== recipe.id || !Number.isInteger(ev.step)) return;
      const from = run.index;
      if (ev.step < from || ev.step >= recipe.steps.length) return;
      if (!run.credit(ev.step)) return;
      for (let k = from; k <= ev.step; k++) dropJobItem(recipe.steps[k]);
      const wasIn = stepIndex >= 0;
      if (wasIn) leaveStep('done');
      if (run.done) { showBox(); beginEnding(); return; }
      if (wasIn) enterStep(run.index); else showBox();
    },
    snapshot: () => run.snapshot(),
    dispose() {
      if (disposed) return;
      disposed = true;
      const wasDone = finished;
      active = false;
      if (!wasDone) jobLog.jobEnd({ job: recipe.id, outcome: 'left' });
      leaveStep('left');
      glimpseLive?.dispose(); glimpseLive = null;
      ending?.dispose?.(); ending = null;
      if (sessionEnd) { const r = sessionEnd.resolve; sessionEnd = null; r(); }
      cues.dispose();
      sparkle.dispose();
      box.dispose();
      session.notice = null;
      session.autoTrot = null;
    },
  };
  return api;
}
