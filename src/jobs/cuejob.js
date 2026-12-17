// PLACE JOBS, THE CUE LANGUAGE (?cues=1). A lazy chunk of its own, fetched with a place only when the switch is on (places/registry.js loadCueKit), so a walk
// without it downloads and does nothing new. Every job then uses the shared marks (src/cuemarks.js) and the one help ladder (src/cueladder.js) in place of the
// job sparkle and the old three-rung ladder. No recipe carries marks of its own: what each step names is read off its live state, by one rule for all of them:
//   take    the things she can take or use now (Twinkle, always): unfound search items, the item to pick up, the hunted creature; and a step early, what the
//           listen, sneak, wade or reach step leads straight to. TAKE_HERE lists the three steps whose own beacon is the thing.
//   caller  who wants her (Call rings): the step's actor, else the one near the delivery. A step with its own 'callring' or 'beckon' effect already has rings.
//           Rings only while the caller stands where the step wants her (RING_NEAR), and never round a watcher: they must not lead her to a bystander.
//   goal    where the step wants her (map pin; Pillar after the job wait or when asked; the head turn): the item until it is in her mouth, then step.where;
//           a followed or hunted creature; the nearest unfound item; the one she gives what she found to.
// A finished step changes the world: a burst of confetti where it was done, the character there waves, and a carried thing is drawn big enough to see.
import { openStep } from '../cueladder.js';
import { RING_NEAR, STAR_LIFT, pawTrail, twinkle, widest } from '../cuemarks.js';
import { burst, callRings, pillar } from '../cuesigns.js';
import { trailRoute } from '../trailroute.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {{ group?: { position: Pt, visible?: boolean }, call?: () => void, faceTo?: (p: Pt) => void }} Actor */
/** @typedef {{ id: string, mesh: import('three').Object3D, holder?: unknown, onGround?: boolean, coming?: boolean }} Item */
/** @typedef {{ add(o: unknown): void }} SceneLike */
/** @typedef {{ kind: string, where: Pt & { r?: number }, items?: Pt[], itemAt?: Pt, item?: string, holding?: string, give?: { who: string }, fx?: string[], watcher?: { actor?: { who?: string } }, handoff: { at: Pt, actor?: { who?: string } }, beacon: { at: Pt, fx?: string[], beckon?: string, actor?: { who?: string } } }} Step */
/** @typedef {{ actors: Map<string, Actor>, s?: { found: Set<number>, carry: number }, moverState?: Pt | null, moverActor?: Actor | null }} Handle */
/** @typedef {{ session: { cat: { position: Pt }, findCard?: unknown, storyCard?: { isOpen?: () => boolean }, notice: unknown, cuePin?: unknown, cueAsk?: unknown, reducedMotion?: boolean, carry?: { mouth?: { held?: { id: string, kind?: string, job?: boolean } | null }, items?: { list?: Item[] } } }, cues: { play(name: string, at: unknown, o: object): unknown }, scene: SceneLike, groundY?: (x: number, z: number) => number, now(): number, cast?: { actors: Map<string, Actor> } }} Kit */
// A card is up: the pause card (#overlay), a place story's card, or a find card. The last two are flags, read every frame; the pause card is only on the page,
// so the page is asked at most every CARD_LOOK seconds.
const pageCard = () => !!(globalThis.document?.querySelector?.('#overlay:not(.hidden) .pause-card'));
const storyOrFindUp = (/** @type {{ findCard?: unknown, storyCard?: { isOpen?: () => boolean } }} */ s) => !!s.findCard || !!s.storyCard?.isOpen?.();
const CARD_LOOK = 0.25; // seconds
const TRAIL_SECONDS = 10;
const HEAD_SECONDS = 1.5;
const NEAR_ITEM = 2.5; // metres past a step's zone at which the next step's item counts as lying "there"
const RECEIVER = 3; // metres past the delivery zone to look for whoever receives
const GLINTS = Object.freeze({ 'key-glint': undefined, 'glasses-glint': 0.8 }); // a step effect's own glints, and their size (none: a Twinkle's own)
const REACT = 12; // metres: how far a character may be and still answer a finished step
const HELD_SIZE = 0.9; // metres: a carried object is drawn at least this big (less is hidden behind her head)
const HELD_MOST = 2.4; // times its own size, at most
const ALIVE = new Set(['kitten', 'chick', 'duckling', 'parrotchick', 'batpup', 'frog']); // these are seen already, and a swollen one looks wrong
/** Reach steps whose beacon is the thing she is after (job id -> step index). */
export const TAKE_HERE = Object.freeze({ 'fair-juggler': 2, 'park-feathers': 2, 'gorge-glitter': 2 });

const flat = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const itemIdOf = (/** @type {Step} */ s) => (s.kind === 'carry' ? s.item : s.kind === 'reach' ? s.holding : undefined);

// What stepTargets answers, with the points it writes into. A caller that asks every frame hands the same one back, so a frame makes no new objects.
/** @typedef {{ take: Pt[], goal: Pt, phase: string, pool: Pt[], used: number, found: number, giving: boolean, search: string }} Targets */
const newTargets = () => /** @type {Targets} */ ({ take: [], goal: { x: 0, z: 0 }, phase: '', pool: [], used: 0, found: 0, giving: false, search: '' });
function point(/** @type {Targets} */ t, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const p = (t.pool[t.used++] ??= { x: 0, y: 0, z: 0 });
  p.x = x; p.y = y; p.z = z;
  return p;
}

// A point with a height: its own, else the beacon's when that is the same spot (a shelf, a roof), else the ground.
function raised(/** @type {Targets} */ t, /** @type {Kit} */ k, /** @type {Step} */ step, /** @type {Pt} */ p) {
  const y = p.y ?? (flat(p, step.beacon.at) < 1.5 && (step.beacon.at.y ?? 0) > 1.5 ? step.beacon.at.y : undefined);
  return point(t, p.x, y ?? (k.groundY ? k.groundY(p.x, p.z) : 0), p.z);
}
function itemById(/** @type {Kit} */ k, /** @type {string | undefined} */ id) {
  const list = k.session.carry?.items?.list;
  if (list) for (let n = 0; n < list.length; n++) if (list[n].id === id) return list[n];
  return null;
}
// Where a job item lies now (its drawing, once the world has it), else where the recipe puts it.
function itemSpot(/** @type {Targets} */ t, /** @type {Kit} */ k, /** @type {Step} */ step, /** @type {string | undefined} */ id) {
  const it = itemById(k, id);
  const m = it?.mesh?.visible ? it.mesh.position : null;
  return m ? point(t, m.x, m.y, m.z) : raised(t, k, step, /** @type {Pt} */ (step.itemAt));
}

/**
 * What a step names this frame. -> { take: Pt[], goal: Pt, phase: string } (phase changes when the goal becomes a different thing).
 * With `out` (an earlier answer) it is written over and returned; without, the answer is new.
 */
export function stepTargets(/** @type {Kit} */ k, /** @type {{ id: string, steps: Step[] }} */ recipe, /** @type {number} */ i, /** @type {Handle | null} */ handle, out = newTargets()) {
  const step = recipe.steps[i], next = recipe.steps[i + 1];
  const cat = k.session.cat.position, held = k.session.carry?.mouth?.held?.id ?? null;
  const take = out.take;
  take.length = 0; out.used = 0;
  let goal = /** @type {Pt} */ (raised(out, k, step, step.where)), phase = 'where';
  const id = itemIdOf(step);
  const ms = handle?.moverState;
  const mover = ms ? point(out, ms.x, handle?.moverActor?.group?.position.y ?? (k.groundY?.(ms.x, ms.z) ?? 0), ms.z) : null;
  if (step.kind === 'search') {
    const found = handle?.s?.found, items = step.items;
    if (items) for (let n = 0; n < items.length; n++) if (!found?.has(n)) take.push(raised(out, k, step, items[n]));
    const giver = step.give && (handle?.s?.carry ?? -1) >= 0 ? handle?.actors.get(step.give.who)?.group?.position : null;
    if (giver) goal = point(out, giver.x, /** @type {number} */ (giver.y), giver.z);
    else if (take.length) { goal = take[0]; for (let n = 1; n < take.length; n++) if (flat(cat, take[n]) < flat(cat, goal)) goal = take[n]; }
    const count = found?.size ?? 0;
    if (!out.search || out.found !== count || out.giving !== !!giver) { out.found = count; out.giving = !!giver; out.search = `search${count}${giver ? 'give' : ''}`; }
    phase = out.search;
  } else if (id && step.itemAt && held !== id) {
    goal = itemSpot(out, k, step, id); if (!itemById(k, id)?.coming) take.push(goal); phase = 'item'; // coming: its drawing is still on the way down (greenhouseacts.js), nothing to take yet
  } else if (step.kind === 'hunt' || step.kind === 'follow') {
    if (mover) { goal = mover; phase = 'mover'; }
    if (step.kind === 'hunt') take.push(goal);
  } else if (!id && next) {
    const near = next.itemAt && itemIdOf(next) && flat(next.itemAt, step.where) <= (step.where.r ?? 0) + NEAR_ITEM;
    if (near) take.push(itemSpot(out, k, next, itemIdOf(next)));
    else if (step.kind === 'listen' && next.kind === 'search') { const items = next.items; if (items) for (let n = 0; n < items.length; n++) take.push(raised(out, k, next, items[n])); }
    else if (step.kind === 'listen' && next.kind === 'hunt') take.push(raised(out, k, next, next.beacon.at));
  }
  if (TAKE_HERE[/** @type {keyof typeof TAKE_HERE} */ (recipe.id)] === i) { take.length = 0; take.push(raised(out, k, step, step.beacon.at)); }
  out.goal = goal; out.phase = phase;
  return out;
}

// Who is calling her in this step: -> the actor, or null.
export function callerOf(/** @type {Kit} */ k, /** @type {Step} */ step, /** @type {Handle | null} */ handle) {
  const who = step.beacon.beckon ?? step.beacon.actor?.who ?? step.handoff.actor?.who;
  const named = who ? handle?.actors.get(who) : null;
  if (named) return named;
  if (!itemIdOf(step)) return null;
  return nearestActor(k.cast?.actors, step.where, (step.where.r ?? 0) + RECEIVER);
}
function nearestActor(/** @type {Map<string, Actor> | undefined} */ actors, /** @type {Pt} */ at, /** @type {number} */ within) {
  let best = /** @type {Actor | null} */ (null), d = within;
  for (const a of actors?.values() ?? []) {
    const p = a.group?.position;
    if (p && a.group?.visible !== false && flat(p, at) <= d) { d = flat(p, at); best = a; }
  }
  return best;
}
const hasRings = (/** @type {Step} */ s) => [...(s.fx ?? []), ...(s.beacon.fx ?? [])].some((n) => n === 'callring' || n === 'beckon');

// The stand-in for the job sparkle: every mark of the cue language is drawn here, from the step's state, and an ending's celebration is never a gold star.
// One thing is the step effect's to say: the glint that rides on a carried thing ('key-glint', docksacts.js: it shows from behind her; 'glasses-glint', larger, lighthouseacts.js) is a Twinkle.
/** @returns {ReturnType<typeof import('./sparkle.js').createSparkle>} the same shape, so live.js takes either */
function quietSparkle(/** @type {SceneLike} */ scene, /** @type {boolean} */ reduced) {
  let star = /** @type {ReturnType<typeof twinkle> | null} */ (null);
  const drop = () => { star?.dispose(); star = null; };
  return {
    show(id, at) {
      if (!(id in GLINTS)) return;
      if (!star) { star = twinkle(at, { reduced, job: true, size: GLINTS[/** @type {keyof typeof GLINTS} */ (id)] }); scene.add(star.obj); } else star.move(at);
    },
    hide(id) { if (id && id in GLINTS) drop(); },
    pulse() {},
    update(dt) { star?.update(dt); },
    dispose: drop,
  };
}

/** One job's cue marks. live.js: open() with each step, update() each frame it is open, close() as it ends, tick() every frame, ask(), dispose(). */
export function createCueJob(/** @type {{ scene: SceneLike, reduced?: boolean }} */ { scene, reduced = false }) {
  /** @type {ReturnType<typeof burst>[]} */ let bursts = [];
  let cur = /** @type {ReturnType<typeof openMarks> | null} */ (null);
  let boosted = /** @type {import('three').Object3D | null} */ (null);
  let kit = /** @type {Kit | null} */ (null);
  const celebrate = (/** @type {Pt} */ at) => { const b = burst(at, { reduced }); scene.add(b.obj); bursts.push(b); };

  let pageUp = false, lookIn = 0; // the last answer from the page, and the seconds it still stands
  const cardUp = (/** @type {Kit['session']} */ s, /** @type {number} */ dt) => {
    if ((lookIn -= dt) <= 0) { lookIn = CARD_LOOK; pageUp = pageCard(); }
    return storyOrFindUp(s) || pageUp;
  };

  const unboost = () => { delete boosted?.userData.heldBoost; boosted = null; };
  // What she carries for the job is drawn big enough to show from behind. carryfit.js sizes it: this only hands it a factor (userData.heldBoost), taken once from the
  // size it is drawn at now (its own, or already grown in her mouth) over its own. Called after the step's effects have run ('big' gives its own size back first).
  function showHeld() {
    const held = kit?.session.carry?.mouth?.held;
    const it = kit && held?.job && !ALIVE.has(held.kind ?? '') ? itemById(kit, held.id) : null;
    const mesh = it?.holder ? it.mesh : null;
    if (boosted && boosted !== mesh) unboost();
    if (!mesh || boosted) return;
    const own = mesh.userData.inMouth?.base.x ?? mesh.scale.x;
    mesh.userData.heldBoost = (mesh.scale.x / own) * Math.min(HELD_MOST, Math.max(1, HELD_SIZE / (widest(mesh) || HELD_SIZE)));
    boosted = mesh;
  }

  function openMarks(/** @type {Kit} */ k, /** @type {{ id: string, place?: string, steps: Step[] }} */ recipe, /** @type {number} */ i, /** @type {Handle | null} */ handle, /** @type {boolean} */ firstTime) {
    const step = recipe.steps[i];
    /** @type {ReturnType<typeof twinkle>[]} */ const stars = [];
    let now = stepTargets(k, recipe, i, handle);
    let col = /** @type {ReturnType<typeof pillar> | null} */ (null);
    let trail = /** @type {ReturnType<typeof pawTrail> | null} */ (null), trailLeft = 0;
    const caller = () => (step.kind === 'hunt' ? null : callerOf(k, step, handle));
    const watching = handle?.actors.get(step.watcher?.actor?.who ?? '');
    const ringAt = () => { const a = caller(), g = a?.group; return g && a !== watching && g.visible !== false && flat(g.position, now.goal) <= RING_NEAR ? g.position : null; };
    const rings = hasRings(step) ? null : callRings(ringAt, { reduced, job: true, soft: recipe.place === 'river' });
    if (rings) k.scene.add(rings.obj);
    const dropTrail = () => { trail?.dispose(); trail = null; };
    const ev = { event: false, paused: false }; // what h.update is told each frame
    const drawTakes = (/** @type {number} */ dt, /** @type {Pt} */ cat) => {
      for (let n = 0; n < now.take.length; n++) {
        const p = now.take[n];
        if (!stars[n]) { stars[n] = twinkle(p, { reduced, job: true, tag: { cls: 1, task: recipe.id, next: n === 0 } }); k.scene.add(stars[n].obj); }
        stars[n].obj.position.set(p.x, (p.y ?? 0) + STAR_LIFT, p.z);
        stars[n].update(dt, cat);
      }
      while (stars.length > now.take.length) stars.pop()?.dispose();
    };
    drawTakes(0, k.session.cat.position);
    const h = openStep({
      kind: 'job', target: now.goal, firstTime, place: recipe.place, session: k.session,
      hooks: {
        // The cat's own head: session.notice is what avatar.js and headaim.js already turn her head to.
        head: () => { k.session.notice = { at: { x: now.goal.x, y: (now.goal.y ?? 0) + 0.5, z: now.goal.z }, until: k.now() + HEAD_SECONDS, kind: 'perk' }; },
        pillar: (on) => {
          col?.dispose(); col = null;
          if (on) { col = pillar(now.goal, { tag: { cls: 1, next: true } }); k.scene.add(col.obj); col.update(0, k.session.cat.position); }
        },
        trail: () => {
          dropTrail();
          const c = k.session.cat.position, t = now.goal, n = Math.max(3, Math.min(10, Math.round(flat(c, t) / 1.5)));
          trail = pawTrail({ x: c.x, y: k.groundY ? k.groundY(c.x, c.z) : 0, z: c.z }, t, { steps: n, ...trailRoute(recipe.place, c, t) });
          k.scene.add(trail.obj);
          trailLeft = TRAIL_SECONDS;
        },
        // One line from a character: whoever wants her calls, with a sound, and her cat looks.
        line: () => {
          const a = callerOf(k, step, handle) ?? nearestActor(handle?.actors, k.session.cat.position, Infinity);
          const at = a?.group?.position ?? step.handoff.at;
          a?.call?.();
          k.cues.play('call', at, { loop: false });
        },
      },
    });
    return {
      k, step, handle, h, caller,
      get goal() { return now.goal; },
      get phase() { return now.phase; },
      update(/** @type {number} */ dt, /** @type {Pt} */ cat, /** @type {boolean} */ paused) {
        const was = now.phase;
        stepTargets(k, recipe, i, handle, now);
        const event = was !== now.phase;
        // an item found in a search step: that is a finished thing too
        if (event && step.kind === 'search') celebrate({ x: cat.x, y: cat.y ?? 0, z: cat.z });
        if (event) h.setTarget(now.goal); else h.moveTarget(now.goal);
        ev.event = event;
        ev.paused = cardUp(k.session, dt) || paused; // the clock also waits while a card is read
        h.update(dt, cat, ev);
        drawTakes(dt, cat);
        rings?.update(dt, cat);
        col?.obj.position.set(now.goal.x, now.goal.y ?? 0, now.goal.z);
        col?.update(dt, cat);
        if (trail && (trailLeft -= dt) <= 0) dropTrail();
      },
      close() { h.close(); col?.dispose(); col = null; dropTrail(); rings?.dispose(); while (stars.length) stars.pop()?.dispose(); },
    };
  }

  // The step is done: the world answers.
  function react(/** @type {NonNullable<typeof cur>} */ m) {
    const cat = m.k.session.cat.position;
    celebrate({ x: cat.x, y: cat.y ?? 0, z: cat.z });
    const a = m.caller() ?? nearestActor(m.k.cast?.actors, cat, REACT);
    if (a?.group && flat(a.group.position, cat) <= REACT) { a.faceTo?.(cat); a.call?.(); }
  }

  return {
    sparkle: quietSparkle(scene, reduced),
    open(/** @type {Kit} */ k, /** @type {{ id: string, place?: string, steps: Step[] }} */ recipe, /** @type {number} */ i, /** @type {Handle | null} */ handle, /** @type {boolean} */ firstTime) {
      cur?.close();
      kit = k;
      cur = openMarks(k, recipe, i, handle, firstTime);
    },
    close(/** @type {string} */ reason) { unboost(); if (!cur) return; if (reason === 'done') react(cur); cur.close(); cur = null; },
    update(/** @type {number} */ dt, /** @type {Pt} */ cat, /** @type {boolean} */ paused) { cur?.update(dt, cat, paused); showHeld(); },
    tick(/** @type {number} */ dt) {
      bursts = bursts.filter((b) => b.update(dt) || (b.dispose(), false));
    },
    ask() { cur?.h.ask(); },
    /** The ladder's reach, as the old rungs' number: 3 once asked, 1 with the Pillar up, else 0. */
    get rung() { return cur ? (cur.h.asks > 0 ? 3 : cur.h.pillar ? 1 : 0) : 0; },
    dispose() { cur?.close(); cur = null; unboost(); for (const b of bursts) b.dispose(); bursts = []; },
  };
}

// A waiting trouble (notice.js), in cue terms: someone is calling, so Call rings from where it waits. Same calls as the sparkle it stands in for.
export function createTroubleRings(/** @type {{ scene: SceneLike, reduced?: boolean, groundY?: (x: number, z: number) => number }} */ { scene, reduced = false, groundY }) {
  /** @type {Map<string, ReturnType<typeof callRings>>} */ const shown = new Map();
  const drop = (/** @type {string} */ id) => { shown.get(id)?.dispose(); shown.delete(id); };
  return {
    show(/** @type {string} */ id, /** @type {Pt} */ at) {
      drop(id);
      const p = { x: at.x, y: at.y ?? groundY?.(at.x, at.z) ?? 0, z: at.z };
      const r = callRings(() => p, { reduced, soft: id.startsWith('river-'), tag: { cls: 4 } });
      scene.add(r.obj);
      shown.set(id, r);
    },
    hide: drop,
    pulse() {},
    update(/** @type {number} */ dt) { for (const r of shown.values()) r.update(dt); },
    dispose() { for (const id of [...shown.keys()]) drop(id); },
  };
}
