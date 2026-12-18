// =============================================================================
// PLACE JOBS: EVERY STEP KIND, LIVE (task 19). Lazy jobs chunk only. No text: every hand-off and beacon is a picture, a sound or a character.
// KINDS_LIVE[kind] = { enter(k, step, i, h), update(h, dt, catPos, facts) -> partialFacts, exit(h, reason) }. enterKind / updateKind / exitKind
// wrap the part every step shares (the hand-off, the beacon, the step's watcher, mover and actors, a recipe act mapped onto an actor)
// around the kind's own part. live.js stays the orchestrator: it owns the facts, the runner, the ladder and the finish.
// k = { session, cues, sparkle, scene, reduced, groundY, actorCtx, note, now(), seed, saved() -> the step's saved state }.
// =============================================================================
import { followMover, leadMover, fleeMover } from './movers.js';
import { createCatActor, createPersonActor, createCritterActor, createAdoptActor } from './actors.js';
import { createWatcher } from './watcher.js';
import { createWatcherLive } from './watcherlive.js';
import { buildItemMesh, itemLabel } from './itemmeshes.js';
/** @typedef {import('../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../types/jobs.js').XZ} XZ */
/** @typedef {import('../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../types/jobs.js').JobNode} JobNode */

/** @typedef {{ enter(k: JobKit, step: JobStep, i: number, h: StepHandle): void, update(h: StepHandle, dt: number, c: JobCat, facts: JobFacts, k: JobKit): Partial<JobFacts> | null, exit(h: StepHandle, reason: string, k: JobKit): void }} KindLive */
const MOVER_FACTORIES = /** @type {Record<string, (spec: object) => StepHandle['mover']>} */ ({ follow: followMover, lead: leadMover, flee: fleeMover });
const MOVER_SPEED = { follow: 1.6, lead: 1.8, flee: 3, race: 3.4 };
/** @typedef {import('../types/jobs.js').ActorFactory} ActorFactory */
/** @typedef {import('../types/jobs.js').PlacedActor} PlacedActor */
/** @typedef {import('../types/jobs.js').JobActorSpec} JobActorSpec */
/** @typedef {import('../types/jobs.js').JobCue} JobCue */
/** @typedef {import('../types/jobs.js').JobCat} JobCat */
/** @typedef {import('../types/jobs.js').JobFacts} JobFacts */
/** @typedef {import('../types/jobs.js').MoverState} MoverState */
/** @type {Record<string, ActorFactory>} */ const ACTORS = { cat: createCatActor, person: createPersonActor, critter: createCritterActor, adopt: (...a) => createAdoptActor(...a) };
/** @type {Record<string, import('../types/jobs.js').StepFx<unknown>>} */ const STEP_FX = {};

// ---- hooks a place registers (see the notes at the end of this file) -------------------------------------------------------
// ADOPT CONTRACT (the actor itself is in actors.js, createAdoptActor): { type: 'adopt', who, find: (k) => Object3D | null, hold?: (on) => void }.
//  - The wrapper writes the object's position and yaw ONLY while it is walking or turning (and the hop's y). An IDLE adoptee is left alone, so
//    its owner system MUST honour userData.jobHeld (or hold(true/false)) for the whole adoption, or it will keep moving the object.
//  - On exit the object is SNAPPED back to its original transform, visibility and userData.jobHeld. Walk it home before the step ends if a pop
//    would show. Two back-to-back steps that adopt the same object pop between the steps (restore, then re-adopt): keep one adoption per
//    object, or hide the seam (put the object out of sight at the step change).
//  - The hop (act 'hop' / call) adds a small y offset relative to the current y and takes it off again; it never snaps the y.
// registerActor(type, (actorCtx, opts, k) => actor): a new `type` for recipe actor specs ({ type, who, at, ...opts }). The actor has the usual API
// (group, lookAt, faceTo, walkTo, act, update, dispose). Returning null skips the actor (the job goes on without it).
export function registerActor(/** @type {string} */ type, /** @type {ActorFactory} */ make) {
  if (typeof type !== 'string' || !type || typeof make !== 'function') throw new Error('registerActor(type, make): a name and a function');
  ACTORS[type] = make;
}
// registerPersonDress(who, dress): the hand-dressed look of a person a recipe names only by `who` (a recipe's text stays the same, so its key does not move).
/** @type {Record<string, object>} */ const PERSON_DRESS = {};
export function registerPersonDress(/** @type {string} */ who, /** @type {object} */ dress) { PERSON_DRESS[who] = dress; }
export const personDressOf = (/** @type {string} */ who) => PERSON_DRESS[who];
// registerStepFx(name, { enter(k, step, h) -> handle, update(handle, dt, catPos), exit(handle) }): a step effect a recipe asks for with step.fx: ['name'].
/** @template S @param {string} name @param {import('../types/jobs.js').StepFx<S>} fx */
export function registerStepFx(name, fx) {
  if (typeof name !== 'string' || !name || !fx || typeof fx.enter !== 'function') throw new Error('registerStepFx(name, { enter, update, exit })');
  STEP_FX[name] = fx;
}
// registerMover(type, make): a new mover `type` for a step's `mover` spec (make(spec) -> { init(), step(state, cat, dt) }; a state with `v` sets the actor's pace, as the lead mover's does).
export function registerMover(/** @type {string} */ type, /** @type {(spec: object) => StepHandle['mover']} */ make) { MOVER_FACTORIES[type] = make; }
export const hasActorType = (/** @type {string} */ type) => typeof ACTORS[type] === 'function';
export const hasStepFx = (/** @type {string} */ name) => !!STEP_FX[name];
// A recipe's waiting trouble (`recipe.trouble`, an actor spec) is drawn by notice.js with the same factories as the cast. -> the actor, or null (an unknown type)
export const buildActor = (/** @type {JobActorSpec} */ spec, /** @type {JobActorCtx} */ actorCtx) => { const { type, who: _who, ...opts } = spec; return ACTORS[/** @type {string} */ (type)]?.(actorCtx, /** @type {import('../types/jobs.js').PlaceActorOpts} */ (/** @type {unknown} */ (opts))) ?? null; };
const dist = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// Where a sparkle, glint or light shows: the cue's own height when it has one (a ledge, a shelf), else the ground there (plus lift, default 0:
// the sparkle itself floats a little above what it is given). Never the flat y = 0 that sinks a glint into a hill.
export const atGround = (/** @type {JobKit} */ k, /** @type {JobPoint} */ at, lift = 0) => ({ x: at.x, y: at.y ?? (k.groundY ? k.groundY(at.x, at.z) : 0) + lift, z: at.z });

export const SEARCH = Object.freeze({ REVEAL: 5, FOUND: 1.5, STILL: 0.6, STILL_SPEED: 0.3 });
export const REPEAT = Object.freeze({ LIT: 0.8, GAP: 0.2, PAUSE: 0.6, DIM: 0.8, TOUCH: 1.8, STILL: 0.5, PRESS_LIT: 0.5, REPLAY: 6, PITCH: Object.freeze([0.75, 1, 1.26, 1.5]) }); // (PITCH: each target's own note)
export const HANDOFF_SECONDS = 1.2;
const PEEK = 1.2;
const FLEE_SPEED = 3;

// ---- actors and the recipe's acts --------------------------------------------------------
function makeActor(/** @type {JobKit} */ k, /** @type {Pick<StepHandle, 'all' | 'actors'>} */ h, /** @type {JobActorSpec | undefined} */ spec) {
  const make = ACTORS[spec?.type ?? 'person'];
  if (typeof make !== 'function') { k.note?.('job', new Error(`unknown actor type "${spec?.type}"`)); return null; }
  const { type: _t, who, critter, ...opts } = /** @type {JobActorSpec} */ (spec); // `type` picks the actor; `critter` names the animal (mouse, rabbit, ...)
  if (critter) opts.type = critter;
  if (who && PERSON_DRESS[who] && (spec?.type ?? 'person') === 'person' && !opts.dress) opts.dress = PERSON_DRESS[who];
  try {
    const a = /** @type {PlacedActor | null | undefined} */ (make(k.actorCtx, /** @type {import('../types/jobs.js').PlaceActorOpts} */ (/** @type {unknown} */ (opts)), k));
    if (!a) return null;
    h.all.push(a);
    if (who) h.actors.set(who, a);
    return a;
  } catch (err) { k.note?.('job', err); return null; }
}

const here = (/** @type {PlacedActor | null | undefined} */ a) => a?.group?.position ?? null;

// The job-wide cast (recipe.cast: [actor spec, ...]): built once at job start (before the glimpse), alive for every step, named by `who` in any step's
// handoff, beacon, watcher or mover. -> { actors: Map(who -> actor), all: [actor], dispose() }.
export function makeCast(/** @type {JobKit} */ k, /** @type {JobActorSpec[] | undefined} */ specs) {
  const h = { all: /** @type {PlacedActor[]} */ ([]), actors: /** @type {StepHandle['actors']} */ (new Map()) };
  for (const spec of Array.isArray(specs) ? specs : []) makeActor(k, h, spec);
  return { actors: h.actors, all: h.all, dispose() { for (const a of h.all.splice(0)) { try { a.dispose?.(); } catch (err) { k.note?.('job', err); } } h.actors.clear(); } };
}

// Recipe acts (look, call, stand, pace, walkTo, peek, flee, show) onto actor methods. Every call tolerates a missing method.
function applyAct(/** @type {JobKit} */ k, /** @type {StepHandle} */ h, /** @type {JobCue} */ cue, /** @type {JobStep} */ step) {
  const spec = /** @type {NonNullable<JobCue['actor']>} */ (cue?.actor);
  const a = spec ? h.actors.get(spec.who) : null;
  if (!a) return;
  const to = spec.to ?? cue.at;
  switch (spec.act) {
    case 'look': h.lookers.push(a); break; // keeps looking at the cat
    case 'call': a.call?.(); break;
    case 'stand': a.act?.('stand'); break;
    case 'pace': {
      const p = here(a);
      if (!p) break;
      const far = spec.to ?? { x: p.x + 3, z: p.z };
      const from = Number.isFinite(far.y) ? { x: p.x, y: p.y, z: p.z } : { x: p.x, z: p.z }; // a pacer on a roof comes back to the roof
      h.pacers.push({ a, pts: [far, from], i: 0 });
      a.walkTo?.(far, 1);
      break;
    }
    case 'walkTo': a.walkTo?.(to, 1.4); break;
    case 'peek':
      if (a.type) a.act?.('hop'); // a critter pops up
      else { a.act?.('sit'); h.timers.push({ t: PEEK, fn: () => a.act?.('stand') }); } // a cat or a person sits up, then settles
      break;
    case 'flee': {
      const p = here(a);
      if (spec.to) a.walkTo?.(spec.to, FLEE_SPEED);
      else if (p) {
        const c = k.session.cat.position, d = Math.hypot(p.x - c.x, p.z - c.z) || 1;
        a.walkTo?.({ x: p.x + ((p.x - c.x) / d) * 12, z: p.z + ((p.z - c.z) / d) * 12 }, FLEE_SPEED);
      }
      break;
    }
    case 'show': a.call?.(); a.faceTo?.(spec.to ?? step.where); break;
    default: break;
  }
}

// ---- interact: one press means interact near a target, ask elsewhere -------------------------------------
// live.js's ask() (the E key with no prompt, the pad button, a tap on the job box) calls this first. True: the press is the cat's interact
// (h.keyHit, read on the next update) and the help ladder is left alone. False: it is a plain ask.
export function canInteract(/** @type {StepHandle} */ h, /** @type {XZ} */ c) {
  if (!h || !c) return false;
  const near = (/** @type {JobPoint} */ p, /** @type {number} */ r) => Math.hypot(c.x - p.x, c.z - p.z) <= r;
  if (h.kind === 'search') return h.step.items.some((/** @type {JobPoint} */ p, /** @type {number} */ n) => !h.s.found.has(n) && near(p, SEARCH.FOUND)) || (h.s.carry >= 0 && !!h.step.give && !!h.actors.get(h.step.give.who)?.group?.position && near(/** @type {JobPoint} */ (h.actors.get(h.step.give.who)?.group?.position), h.step.give.r * 2));
  if (h.kind === 'repeat') return h.r.phase === 'play' && h.r.points.some((/** @type {JobPoint} */ p) => near(p, REPEAT.TOUCH));
  if (h.kind === 'hunt') return !!h.moverState && near(h.moverState, 1.2);
  if (h.step.sniff) return near(h.step.sniff.at, h.step.sniff.r ?? SEARCH.FOUND); // a step with something to sniff: the press by it is a sniff, not an ask
  return false;
}

// ---- the part every kind shares ------------------------------------------------------------------
function baseEnter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {number} */ i, /** @type {StepHandle} */ h) {
  const { session, cues, sparkle } = k;
  session.notice = { at: { x: step.notice.x, y: step.notice.y, z: step.notice.z }, until: k.now() + HANDOFF_SECONDS, kind: 'perk' };
  const c = step.handoff;
  if (c.sound) h.handoffHandle = cues.play(c.sound, c.at, { loop: false });
  if (step.watcher) {
    const w = step.watcher;
    const actor = (w.actor ? makeActor(k, h, w.actor) : null) ?? { voice: 'call' };
    h.watcher = createWatcher({ ...w, actor: undefined, seed: (k.seed + i) >>> 0 });
    h.watcherLive = createWatcherLive({ scene: k.scene, watcher: h.watcher, actor, reduced: k.reduced, cues, groundY: k.groundY });
  }
  for (const spec of step.actors ?? []) makeActor(k, h, spec);
  if (step.mover && MOVER_FACTORIES[step.mover.type]) {
    h.moverSpec = { ...step.mover };
    h.mover = MOVER_FACTORIES[h.moverSpec.type](h.moverSpec);
    const spec = h.moverSpec.actor ?? step.actor;
    // a mover whose actor names a member of the job's cast drives that very actor (the Woods' kitten sits in the cast from the glimpse on and is then led home)
    if (spec) h.moverActor = (spec.who && k.cast?.actors?.get(spec.who)) || makeActor(k, h, spec);
    initMover(k, h);
  }
  applyAct(k, h, step.handoff, step);
  if (step.beacon.actor) h.timers.push({ t: step.handoff.actor ? HANDOFF_SECONDS : 0, fn: () => applyAct(k, h, step.beacon, step) });
  const id = `step${i}`;
  sparkle.show(id, atGround(k, step.beacon.at));
  h.beacon = { sparkleId: id, cueHandle: step.beacon.sound ? cues.play(step.beacon.sound, step.beacon.soundAt ?? step.beacon.at, { loop: true }) : null };
  // Step effects: handoff.fx run from the entry for the hand-off's 1.2 s; beacon.fx and step.fx are held (and updated) until the step exits.
  for (const name of step.handoff.fx ?? []) startFx(k, step, h, name, HANDOFF_SECONDS);
  for (const name of [...(step.beacon.fx ?? []), ...(step.fx ?? [])]) startFx(k, step, h, name, Infinity);
}
// every repeat step is also SHOWN (showcues.js), once the kind's own part has laid out its targets
const showRepeat = (/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) => { if (step.kind === 'repeat' && STEP_FX.repeatshow) startFx(k, step, h, 'repeatshow', Infinity); };

function startFx(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h, /** @type {string} */ name, /** @type {number} */ secs) {
  const fx = STEP_FX[name];
  if (!fx) { k.note?.('job', new Error(`unknown step fx "${name}"`)); return; }
  try { h.fx.push({ name, fx, handle: fx.enter(k, step, h), left: secs }); } catch (err) { k.note?.('job', err); }
}
function stopFx(/** @type {JobKit} */ k, /** @type {import('../types/jobs.js').RunningFx} */ e) {
  try { e.fx.exit?.(e.handle); } catch (err) { k.note?.('job', err); }
}
function updateFx(/** @type {JobKit} */ k, /** @type {StepHandle} */ h, /** @type {number} */ dt, /** @type {JobCat} */ c) {
  for (const e of h.fx.slice()) {
    try { e.fx.update?.(e.handle, dt, c); } catch (err) { k.note?.('job', err); }
    e.left -= dt;
    if (e.left <= 0) { stopFx(k, e); h.fx.splice(h.fx.indexOf(e), 1); }
  }
}

function initMover(/** @type {JobKit} */ k, /** @type {StepHandle} */ h) {
  if (!h.mover) return;
  h.moverState = h.mover.init();
  h.moverActor?.group?.position?.set?.(h.moverState.x, k.groundY(h.moverState.x, h.moverState.z), h.moverState.z);
}

// Movers key on the nearest cat, mine or a partner's. A partner's run and stalk are not on the wire, so they read false.
function moverCat(/** @type {JobKit} */ k, /** @type {StepHandle} */ h, /** @type {JobCat} */ c, /** @type {JobFacts} */ facts, /** @type {boolean} */ keyHit) {
  const n = h.near;
  const ms = /** @type {MoverState} */ (h.moverState);
  n.x = c.x; n.z = c.z; n.speed = c.speed; n.running = c.running; n.stalking = c.stalking; n.pounced = facts.pounced; n.interacted = facts.interacted || keyHit;
  let bestD = Math.hypot(c.x - ms.x, c.z - ms.z);
  const list = k.session.remotes?.list;
  if (Array.isArray(list)) {
    for (const r of list) {
      const p = r?.group?.position;
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z) || r.group.visible === false) continue;
      const d = Math.hypot(p.x - ms.x, p.z - ms.z);
      if (d < bestD) { bestD = d; n.x = p.x; n.z = p.z; n.speed = undefined; n.running = false; n.stalking = false; }
    }
  }
  return n;
}

function baseUpdate(/** @type {JobKit} */ k, /** @type {StepHandle} */ h, /** @type {number} */ dt, /** @type {JobCat} */ c, /** @type {JobFacts} */ facts, /** @type {JobFacts} */ part) {
  for (const a of h.all) a.update?.(dt);
  updateFx(k, h, dt, c);
  for (const t of h.timers) t.t -= dt;
  if (h.timers.some((t) => t.t <= 0)) { const due = h.timers.filter((t) => t.t <= 0); h.timers = h.timers.filter((t) => t.t > 0); for (const t of due) t.fn(); }
  for (const l of h.lookers) l.lookAt?.(c);
  for (const p of h.pacers) {
    const at = here(p.a);
    if (at && Math.hypot(at.x - p.pts[p.i].x, at.z - p.pts[p.i].z) < 0.2) { p.i = 1 - p.i; p.a.walkTo?.(p.pts[p.i], 1); }
  }
  if (h.watcherLive) {
    part.seen = h.watcherLive.update(dt, c, { high: c.high, stalking: c.stalking }).seen;
    if (part.seen) h.watcherLive.spotted();
  }
  if (h.mover && h.moverState) {
    h.moverState = h.mover.step(h.moverState, moverCat(k, h, c, facts, h.keyHit), dt);
    part.mover = h.moverState;
    h.moverActor?.walkTo?.({ x: h.moverState.x, z: h.moverState.z }, (h.moverState.v && h.moverSpec.type !== 'follow' && h.moverSpec.type !== 'flee' ? h.moverState.v : (h.moverSpec.speed ?? MOVER_SPEED[h.moverSpec.type])) * (h.moverState.mode === 'hide' ? 2 : 1));
    if (h.moverSpec.type === 'follow' && h.moverState.mode === 'wait' && h.moverState.started) h.moverActor?.lookAt?.(c); // it stops and looks back
  }
}

// ---- carry: the item lies in the world on entry and on resume ---------------------------------
// The item (step.item; a reach step's step.holding) lies at step.itemAt, drawn by itemmeshes.js and named in the prompts. A step that follows a
// grab finds it already in her mouth: it is then neither put back nor taken away.
const heldNow = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session.carry?.mouth?.held?.id === id;
function enterItem(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h, /** @type {string | undefined} */ id) {
  const items = k.session.carry?.items;
  h.itemId = /** @type {string} */ (id);
  const at = step.itemAt;
  if (!items?.addHidden || !id || !at) return;
  const exists = items.list?.some((it) => it.id === id); // already in the world (a grab step's item): no second drawing
  const mesh = exists ? undefined : buildItemMesh(step.itemKind);
  const made = items.addHidden({ id, kind: step.itemKind, x: at.x, z: at.z, label: itemLabel(step.itemKind), mesh });
  if (mesh && made && made.mesh !== mesh) freeMesh(mesh); // built but not used
  if (!heldNow(k, id)) items.placeAt?.(id, at.x, at.z, step.itemY); // (itemY: it lies up there, on a ridge, never inside the roof under it)
}
// A job item she put down: where it lies (-> facts.dropped, y = hers as she put it down), with a mark on it; the E prompt there picks it up again.
function lying(/** @type {JobKit} */ k, /** @type {StepHandle} */ h, /** @type {JobCat} */ c) {
  if (!h.itemId) return null;
  const held = heldNow(k, h.itemId);
  const it = !held && h.had ? k.session.carry?.items?.list?.find((e) => e.id === h.itemId) : null;
  const at = it?.onGround ? it.mesh?.position : null;
  if (held) h.had = true;
  if (!at) { if (h.lies) dropMarkOff(k, h); return null; }
  if (!h.lies) { h.lies = { x: at.x, y: c.y, z: at.z }; k.session.jobLies = { x: at.x, z: at.z }; k.sparkle.show('jobdrop', { x: at.x, y: at.y + 0.2, z: at.z }); }
  return h.lies;
}
function dropMarkOff(/** @type {JobKit} */ k, /** @type {StepHandle} */ h) { h.lies = null; k.session.jobLies = null; k.sparkle.hide('jobdrop'); }
function freeMesh(/** @type {import('three').Object3D} */ root) {
  root.traverse((/** @type {JobNode} */ o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {{ dispose?: () => void }[]} */ ([]).concat(o.material) : []) m.dispose?.(); });
}
/** @type {KindLive} */ const carry = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {number} */ i, /** @type {StepHandle} */ h) { enterItem(k, step, h, step.item); },
  update(/** @type {StepHandle} */ h, dt, c, facts, /** @type {JobKit} */ k) { const put = lying(k, h, c); return put ? { dropped: put } : null; },
  exit(/** @type {StepHandle} */ h, reason, /** @type {JobKit} */ k) {
    dropMarkOff(k, h);
    const items = k.session.carry?.items, mouth = k.session.carry?.mouth;
    if (!items || !h.itemId) return;
    if (reason === 'done') {
      if (h.step.grab === true) return; // picked up: it stays in her mouth for the steps that follow
      // delivered: it stays where it was put, no longer something to pick up
      if (mouth?.held?.id === h.itemId) { mouth.held = null; mouth.grip = 0; }
      items.showAt?.(h.itemId, h.step.where.x, h.step.where.z);
    } else if (mouth?.held?.id !== h.itemId) items.take?.(h.itemId);
  },
};
// A reach with `holding` is a reach with the item in her mouth: the item is set up like a carry's, and left alone when the step ends.
/** @type {KindLive} */ const reach = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {number} */ i, /** @type {StepHandle} */ h) { if (step.holding) enterItem(k, step, h, step.holding); },
  update(/** @type {StepHandle} */ h, dt, c, facts, /** @type {JobKit} */ k) { lying(k, h, c); return null; },
  exit(/** @type {StepHandle} */ h, reason, /** @type {JobKit} */ k) {
    dropMarkOff(k, h);
    const items = k.session.carry?.items, mouth = k.session.carry?.mouth;
    if (reason !== 'done' && h.itemId && items && mouth?.held?.id !== h.itemId) items.take?.(h.itemId);
  },
};

// ---- search: an item shows itself within 5 m; found by standing by it or pressing E ---------------
/** The pin number in a held id `${item}-${n}`, or -1. */
function givenIndex(/** @type {string} */ item, /** @type {unknown} */ id) {
  if (typeof id !== 'string' || !id.startsWith(item) || id[item.length] !== '-') return -1;
  const n = Number(id.slice(item.length + 1));
  return Number.isInteger(n) && n >= 0 ? n : -1;
}
/** @type {KindLive} */ const search = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {number} */ i, /** @type {StepHandle} */ h) {
    const done = new Set(Array.isArray(k.saved()?.found) ? k.saved().found : []);
    h.s = { found: new Set(done), shown: new Set(done), still: step.items.map(() => 0), given: done, carry: -1 };
  },
  update(/** @type {StepHandle} */ h, /** @type {number} */ dt, c, facts, /** @type {JobKit} */ k) {
    const s = h.s, items = h.step.items, g = h.step.give, mouth = k.session.carry?.mouth, pins = k.session.carry?.items;
    const speed = c.speed ?? 0;
    // `give` ({ who, item, kind, r }): a found item goes into her mouth, and counts (is saved) only once she has handed it to actor `who`, who takes it.
    // (by the held pin's own id: one put down and picked up again after she found the other is still hers to give)
    const heldN = g && mouth?.held?.job ? givenIndex(g.item, mouth.held.id) : -1;
    if (g && mouth && heldN >= 0 && s.found.has(heldN) && !s.given.has(heldN)) {
      const at = h.actors.get(g.who)?.group?.position;
      if (at && Math.hypot(c.x - at.x, c.z - at.z) <= (h.keyHit ? g.r * 2 : g.r)) {
        mouth.held = null; mouth.grip = 0;
        pins?.take?.(`${g.item}-${heldN}`);
        s.given.add(heldN); if (s.carry === heldN) s.carry = -1;
        const who = h.actors.get(g.who); who?.setPins?.(1 + s.given.size); who?.call?.();
        k.cues.play('chime', at, { loop: false });
      }
    }
    items.forEach((/** @type {JobPoint} */ p, /** @type {number} */ n) => {
      if (s.found.has(n)) return;
      const d = dist(c, p);
      if (d <= SEARCH.REVEAL && !s.shown.has(n)) {
        s.shown.add(n);
        k.cues.play('rattle', p, { loop: false }); // a rustle
        k.sparkle.show(`item${n}`, atGround(k, p)); // a small glint
      }
      if (d > SEARCH.FOUND) { s.still[n] = 0; return; }
      s.still[n] = speed < SEARCH.STILL_SPEED ? s.still[n] + dt : 0;
      if ((h.keyHit || facts.interacted || s.still[n] >= SEARCH.STILL) && !(g && mouth?.held)) {
        s.found.add(n);
        k.sparkle.hide(`item${n}`);
        k.cues.play('chime', p, { loop: false });
        if (g && mouth && pins?.addHidden) { // the pin goes into her mouth, drawn as a carry's is
          const id = `${g.item}-${n}`;
          pins.addHidden({ id, kind: g.kind, x: p.x, z: p.z, label: itemLabel(g.kind), mesh: buildItemMesh(g.kind) });
          mouth.held = { id, kind: g.kind, job: true, label: itemLabel(g.kind) }; mouth.grip = 0;
          pins.hold?.(id, k.session.cat);
          s.carry = n;
        }
      }
    });
    return { items: { found: [...(g ? s.given : s.found)] } };
  },
  exit(h, reason, k) {
    h.s?.shown.forEach((n) => k.sparkle.hide(`item${n}`));
    const g = h.step.give, mouth = k.session.carry?.mouth;
    if (!g || !h.s || reason === 'done') return;
    for (const n of h.s.found) { // every pin found and not given, in her mouth or put down, goes
      if (h.s.given.has(n)) continue;
      const id = `${g.item}-${n}`;
      if (mouth?.held?.id === id) { mouth.held = null; mouth.grip = 0; }
      k.session.carry?.items?.take?.(id);
    }
  },
};

// ---- repeat: show the order, then read the touches ---------------------------------------------
export function repeatPoints(/** @type {JobStep} */ step) {
  if (Array.isArray(step.points) && step.points.length) return step.points;
  const n = Math.max(2, Math.max(...step.order) + 1);
  return Array.from({ length: n }, (_, j) => ({ x: step.where.x + Math.cos((j / n) * Math.PI * 2) * 3, z: step.where.z + Math.sin((j / n) * Math.PI * 2) * 3 }));
}
/** @type {KindLive} */ const repeat = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {number} */ i, /** @type {StepHandle} */ h) {
    // the saved order progress is kept, but the pattern is always shown again first: a resumed walk never starts mid-pattern unseen
    const at = Number.isInteger(k.saved()?.at) ? /** @type {number} */ (k.saved().at) : 0;
    h.r = { points: repeatPoints(step), phase: 'show', j: 0, t: 0, at, latch: -1, dwell: 0, lit: null, pressLit: 0, idle: 0 };
  },
  update(/** @type {StepHandle} */ h, /** @type {number} */ dt, c, facts, /** @type {JobKit} */ k) {
    const r = h.r, order = h.step.order;
    const light = (/** @type {number} */ p) => { k.sparkle.show('rep', atGround(k, r.points[p])); if (!k.reduced) k.sparkle.pulse('rep', 1); k.cues.play('chime', r.points[p], { loop: false, pitch: REPEAT.PITCH[p % 4] }); };
    const dim = () => k.sparkle.hide('rep');
    /** @type {number | null} */ let pressed = null;
    const playing = r.phase === 'play'; // a press is read as made while the pattern was up, even when it ends that phase
    if (r.phase === 'show') {
      // each target lights in turn (steady under reduced motion), then a pause
      const cycle = REPEAT.LIT + REPEAT.GAP;
      if (r.t === 0 && r.j < order.length) light(order[r.j]);
      r.t += dt;
      if (r.j < order.length && r.t >= REPEAT.LIT && r.lit !== r.j) { r.lit = r.j; dim(); }
      if (r.j < order.length && r.t >= cycle) { r.j += 1; r.t = 0; r.lit = null; }
      else if (r.j >= order.length) { if (r.t >= REPEAT.PAUSE) { r.phase = 'play'; r.latch = -1; r.idle = 0; } }
    } else if (r.phase === 'dim') {
      r.t += dt;
      if (r.t >= REPEAT.DIM) { r.phase = 'show'; r.j = 0; r.t = 0; r.lit = null; }
    } else {
      if (r.pressLit > 0) { r.pressLit -= dt; if (r.pressLit <= 0) dim(); }
      /** @type {number} */ let nd = REPEAT.TOUCH; let near = -1;
      r.points.forEach((/** @type {JobPoint} */ p, /** @type {number} */ n) => { const d = dist(c, p); if (d <= nd) { nd = d; near = n; } });
      if (near < 0) { r.latch = -1; r.dwell = 0; }
      else if (near !== r.latch) {
        r.dwell = (c.speed ?? 0) < SEARCH.STILL_SPEED ? r.dwell + dt : 0;
        if (h.keyHit || facts.interacted || r.dwell >= REPEAT.STILL) {
          pressed = near; r.latch = near; r.dwell = 0;
          if (near === order[r.at]) { r.at += 1; r.pressLit = REPEAT.PRESS_LIT; light(near); }
          else { r.at = 0; r.phase = 'dim'; r.t = 0; r.pressLit = 0; dim(); k.cues.play('thump', r.points[near], { loop: false }); } // everything dims, then the order plays again
        }
      }
      r.idle = pressed === null && (c.speed ?? 0) < SEARCH.STILL_SPEED ? r.idle + dt : 0; // only while she stands: never while she is on her way to a target
      if (r.phase === 'play' && r.idle >= REPEAT.REPLAY) { r.phase = 'show'; r.j = 0; r.t = 0; r.lit = null; r.pressLit = 0; dim(); } // stood there not touching anything: shown again
    }
    return { repeat: { shown: playing, pressed } };
  },
  exit(/** @type {StepHandle} */ h, reason, /** @type {JobKit} */ k) { k.sparkle.hide('rep'); },
};

/** @type {KindLive} */ const none = { enter() {}, update() { return null; }, exit() {} };
/** @type {Record<string, KindLive>} */
export const KINDS_LIVE = { listen: none, reach, wade: none, sneak: none, follow: none, lead: none, hunt: none, carry, search, repeat };

export function enterKind(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {number} */ i) {
  const h = /** @type {StepHandle} */ (/** @type {unknown} */ ({ kind: step.kind, step, i, k, all: [], fx: [], actors: new Map(k.cast?.actors ?? []), lookers: [], pacers: [], timers: [], keyHit: false, near: { x: 0, z: 0, speed: /** @type {number | undefined} */ (0), running: false, stalking: false, pounced: false, interacted: false },
    watcher: null, watcherLive: null, mover: null, moverState: null, moverSpec: null, moverActor: null, handoffHandle: null, beacon: null }));
  baseEnter(k, step, i, h);
  (KINDS_LIVE[step.kind] ?? none).enter(k, step, i, h);
  showRepeat(k, step, h);
  return h;
}

// -> the facts this kind adds this frame ({ seen, mover, items, repeat }), or {}.
export function updateKind(/** @type {StepHandle} */ h, /** @type {number} */ dt, /** @type {JobCat} */ c, /** @type {JobFacts} */ facts) {
  /** @type {JobFacts} */ const part = {};
  baseUpdate(h.k, h, dt, c, facts, part);
  Object.assign(part, (KINDS_LIVE[h.kind] ?? none).update(h, dt, c, facts, h.k));
  h.keyHit = false;
  return part;
}

// A failed step starts again: the watcher and the mover go back to their start.
export function resetKind(/** @type {StepHandle} */ h) {
  h.watcher?.reset();
  initMover(h.k, h);
}

export function exitKind(/** @type {StepHandle} */ h, /** @type {string} */ reason) {
  (KINDS_LIVE[h.kind] ?? none).exit(h, reason, h.k);
  for (const e of h.fx) stopFx(h.k, e);
  h.fx.length = 0;
  h.k.sparkle.hide(h.beacon?.sparkleId);
  h.beacon?.cueHandle?.stop?.();
  h.handoffHandle?.stop?.();
  h.watcherLive?.dispose();
  for (const a of h.all) { try { a.dispose?.(); } catch (err) { h.k.note?.('job', err); } } // one throwing dispose must not leave an adopted object held
  h.all.length = 0; h.actors.clear();
}
