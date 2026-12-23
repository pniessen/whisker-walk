// Cat two does what cat one can (couch play). Lazy: src/coop/index.js fetches it once couch play starts; until it has come, cat two
// keeps its older offers (finds.js, the seats, the rides) and a place's story is paused, as before.
//
// THE SEAM: a scoped actor swap. Stories, jobs, errands and the places read `session.cat`, `session.perched`, `session.carry.mouth`, the walk's
// player and so on in hundreds of places, most of them captured when the walk began, so neither an actor argument nor a copy of the session would
// reach them. `as(fn)` therefore puts cat two into those very slots, runs fn, and puts cat one back in a `finally`: where cat two stands and faces
// is written into session.cat for the length of the call, the slots in SLOTS are exchanged for cat two's own, and the walk's player answers as cat
// two's own player does. Whatever fn did to the cat (a hop up, a place put down at) is cat two's. Nothing of it exists in a solo walk.
//
// Three things use it:
//   scan      the walk's own prompt ladder, run a second time for cat two (ten times a second), its answer kept apart from session.prompt;
//   press     the walk's own E handler, on that offer;
//   the lead  a story, a job, an errand or a race is stepped once a frame, for the cat that is at it: the one carrying its thing, else the one
//             nearest its open target. So a step counts from either cat, in any mix, and once.
import { coop } from '../coopseam.js';
import { stickTakesOff } from '../climbing.js';
import { moveAbilities } from '../traversal.js';
import { createTraversalLive, traversalEventEffects } from '../traversallive.js';
import { bus } from '../events.js';
import { createMouth } from '../carry.js';
import { padText } from './padtext.js';
import { SECOND_ID } from './second.js';
import { lendPlayer } from './lendplayer.js';
import { createLead } from './lead.js';
import { createFightMate } from './fightmate.js';
import { tow } from './tow.js';
import { phrase } from '../clanphrases.js';
/** @typedef {ReturnType<typeof JSON.parse>} Loose the session is loose by nature here: every place hangs its own things on it */
/** @typedef {{ kind: string, data?: Loose, text: string, line: string, blocked: boolean }} Offer */

export const SCAN_EVERY = 0.1; // seconds between two askings of the prompt ladder for cat two
export const SAME_PRESS = 0.35; // seconds: both pads on one thing within this is one press, not two
const TOGETHER = 4; // metres: only two cats this close can be pressing on the same thing
const VILLAGER_AWAY = 4; // metres: the walk's own rule for when a person may scratch her again
const REST_S = 3; // a drink or a nibble; a nap lasts until the cat moves (game/avatar.js)

// What a prompt needs of cat one herself: a walk to another place (the household goes together), the yarn (one toy, one mouth), and the games of
// the Fairground and the Market's treats, whose steps follow cat one's body. Never a story's kind, and never a crossing, a leap or a climb (cat two has its own: `cross`).
export const ONE_ONLY = new Set(/** @type {string[]} */ ([]));
// An area's own vehicle, by its line: the place moves cat one's body in it. (The places with a seat for two answer first: src/coop/seats.js.)
const VEHICLE = /^(climb into|hop in\b|glide|push off|step in\b|hop ashore|hop out)/i;
export const oneOnly = (/** @type {string} */ kind, /** @type {string} */ text) => ONE_ONLY.has(kind) || (kind === 'area-life' && VEHICLE.test(text.replace(/^E\s*[—-]\s*/, '')));

const still = /** @type {Loose} */ (Object.freeze({ busy: false, looking: null, pose: null, speed: null, jump: () => false, pressKind: () => null, update() {}, late() {}, dispose() {} })); // cat two on no crossing
const quiet = { setObjective() {}, setPrompt() {} };

/** Cat two's own values for the session's slots, exchanged for cat one's while it acts. */
export const freshSlots = () => /** @type {Loose} */ ({
  perched: null, perchHold: null, rest: null, prompt: null, lastPromptKind: null, stepNear: false, pounceTime: 0, pounceCooldown: 0, climbT: 0, leapArc: null,
  autoTrot: null, sniffTime: 0, idleTime: 0, freezeTime: 0, chasing: null, traversal: still, fair: null, farm: null, remotes: null,
});

export function createActs(/** @type {import('../types/coop.js').CoopKit} */ kit) {
  const { ctx, w, prev, toasts, nameOne } = kit;
  let s = /** @type {Loose} */ (null); // the walk this is hung on (attach)
  let own = freshSlots(), keys = Object.keys(own);
  let on = false, sinceScan = 0, restT = 0, hopped = false;
  let offer = /** @type {Offer | null} */ (null);
  let unlend = /** @type {(() => void) | null} */ (null), unwrap = /** @type {(() => void) | null} */ (null);
  let spareMouth = createMouth();
  const scratched = /** @type {Set<Loose>} */ (new Set()); // people who scratched somebody while cat two stands by them
  const goal = { meters: /** @type {number | null} */ (null) };
  let said = /** @type {string | null} */ (null);
  const save = { x: 0, y: 0, z: 0, yaw: 0 };
  let last = { who: 0, at: -Infinity };

  const drawn = () => (on ? own : s)?.remotes?.list.find((/** @type {Loose} */ e) => e.playerId === SECOND_ID)?.group;
  const mouth = () => w.finds?.mouth ?? spareMouth;

  function swap() { for (const k of keys) { const t = s[k]; s[k] = own[k]; own[k] = t; } }

  /** Runs fn with cat two in cat one's slots. Never async: cat one is back before this returns. @template T @param {() => T} fn @returns {T} */
  function as(fn) {
    if (on || !s || !w.mover) return fn();
    const cat = s.cat, body = w.mover.body, ses = s, p = cat.position;
    const m1 = s.carry?.mouth, x0 = body.position.x, z0 = body.position.z;
    save.x = p.x; save.y = p.y; save.z = p.z; save.yaw = cat.rotation.y;
    p.copy(body.position); cat.rotation.y = body.rotation.y;
    swap();
    if (ses.carry) ses.carry.mouth = mouth();
    on = true;
    try { return fn(); } finally {
      on = false;
      if (ses.carry) ses.carry.mouth = m1;
      swap();
      body.position.copy(p); body.rotation.y = cat.rotation.y;
      p.set(save.x, save.y, save.z); cat.rotation.y = save.yaw;
      if (Math.hypot(body.position.x - x0, body.position.z - z0) > 1e-6) prev.b.set(body.position.x, body.position.z); // (moved by what it did: the leash measures from here)
    }
  }

  const lead = createLead({ as, session: () => s, own: () => own, two: () => w.mover?.body.position, mouthTwo: mouth, isTwo: () => on,
    // both pads on one thing in the same moment: the second is the same press, so a talk never skips a line
    once(press) {
      const who = on ? 1 : 0, a = s.cat.position, b = on ? save : /** @type {NonNullable<typeof w.mover>} */ (w.mover).body.position;
      const twice = last.who !== who && w.clock - last.at < SAME_PRESS && Math.hypot(a.x - b.x, a.z - b.z) < TOGETHER;
      if (twice) return undefined;
      last = { who, at: w.clock };
      return press();
    },
    jumped() { hopped = true; } });

  // A thing whose story took it out of the world, or that the other cat has now, is in no mouth any more.
  function tidy(/** @type {Loose} */ m) {
    const it = m?.held?.job ? s.carry.items.list.find((/** @type {Loose} */ i) => i.id === m.held.id) : null;
    if (it && !it.holder) { m.held = null; m.grip = 0; }
  }

  /** A view of a place's life for cat two: the same object, with a few answers of its own. */
  const view = (/** @type {Loose} */ of, /** @type {PropertyDescriptorMap} */ props) => (of ? Object.create(of, props) : of);
  const val = (/** @type {unknown} */ value) => ({ value, writable: true, configurable: true });

  let mate = /** @type {Loose} */ (null);
  function standIn(/** @type {Loose} */ e) {
    if (mate?.of !== e) mate = Object.assign(Object.create(e), { of: e, group: { position: s.cat.position.clone(), rotation: { y: 0 }, scale: s.cat.scale, userData: s.cat.userData, visible: true } });
    mate.group.position.set(save.x, save.y, save.z); mate.group.rotation.y = save.yaw;
    return mate;
  }

  let fair = /** @type {Loose} */ (null), farm = /** @type {Loose} */ (null);
  function views() { // (the walk may hang a place's life a moment after it starts)
    fair = s.fair; farm = s.farm;
    own.fair = view(s.fair, { riding: val(null), hopping: val(false), hopOff: val(null), jump: val(() => false), trick: val(() => false), meow: val(() => 0),
      actionFor: val(() => {
        const b = /** @type {NonNullable<typeof w.mover>} */ (w.mover).body.position;
        return fair?.show?.games?.actionFor({ x: b.x, y: b.y, z: b.z, perched: !!s.perched, inWater: !!w.mover?.player.inWater, mouthFull: !!mouth().held }) ?? null;
      }) });
    own.farm = view(s.farm, { actionFor: val(() => null) }); // the Farm's offers to cat two are finds.js's
    // The other cat, for a place stepped for cat two, is cat one: a stand-in where she stands takes cat two's place in the list (the Old House draws its walls for both).
    const list = /** @type {Loose[]} */ ([]);
    own.remotes = view(s.remotes, { nearest: val(() => null), list: { get() {
      const all = Object.getPrototypeOf(this).list;
      list.length = 0;
      for (const e of all) list.push(e.playerId === SECOND_ID ? standIn(e) : e);
      return list;
    } } });
  }

  let life = /** @type {Loose} */ (null), unhear = /** @type {(() => void) | null} */ (null);
  function hearLife(/** @type {Loose} */ data) { // the place's own press: the thing it begins (a dig of two seconds) goes on for the cat that pressed
    const of = data ?? s.areaLife;
    if (life === of || typeof of?.interact !== 'function' || !Object.isExtensible(of)) return;
    unhear?.(); life = of;
    const had = Object.getOwnPropertyDescriptor(of, 'interact'), f = of.interact;
    if (had && !had.writable) return;
    of.interact = (/** @type {unknown[]} */ ...a) => { lead.begun(on ? 1 : 0); return f.apply(of, a); };
    unhear = () => { if (had) of.interact = f; else delete of.interact; life = null; unhear = null; };
  }

  let scanner = /** @type {((s: Loose) => void) | null} */ (null), hands = /** @type {Loose} */ (null);
  function ladder() {
    if (hands !== coop.hands) {
      hands = coop.hands ?? null;
      scanner = hands?.scan({ second: true, setPrompt: (/** @type {string | null} */ t) => { said = t; }, prefetchNearGates() {}, updateSenses() {}, maybeScuffle() {},
        hud: { ...quiet, setObjective: (/** @type {string | null} */ _t, /** @type {number | undefined} */ m) => { goal.meters = Number.isFinite(m) ? /** @type {number} */ (m) : null; } } }) ?? null;
    }
    return scanner;
  }

  // The place's life and the story each keep one "what would the button do" slot: put back to cat one's own.
  function restore() {
    const p = s.cat.position;
    if (!(s.lesson && !s.lesson.finished)) s.areaLife?.promptAt?.(p);
    if (s.story?.offer) s.story.offer({ cat: s.cat, prompt: null }, () => {});
  }

  function scan() {
    const run = ladder();
    offer = null;
    if (!run || s.fight) return;
    const people = s.critters?.list ?? [];
    for (const c of people) if (c.type === 'villager' && c.scratched) scratched.add(c);
    const farmLine = s.farmObjective;
    goal.meters = null; said = null;
    const got = w.finds ? w.finds.credit(() => as(() => { run(s); return s.prompt; })) : as(() => { run(s); return s.prompt; });
    s.farmObjective = farmLine;
    coop.goalTwo = goal.meters;
    for (const c of scratched) c.scratched = true;
    if (got) offer = { kind: got.kind, data: got.data, text: said ?? '', line: '', blocked: oneOnly(got.kind, said ?? '') };
    restore();
    if (offer) offer.line = offer.blocked ? phrase('coop.onecan', nameOne()) : /^E\s*[—-]/.test(offer.text) ? /** @type {string} */ (padText(offer.text)) : offer.text;
  }

  // The place's crossings, leaps, drops and climbs (traversallive.js): cat two's own run of them, so each cat can be on one of its own at the same time.
  // A place that hangs a move of its own on the walk's (Skyreach's glide, the Moon's bound) keeps it for cat one.
  const ctxMove = () => ({ cat: s.cat, player: ctx.player, session: s });
  function cross() {
    if (!s.areaData.traversal || !s.traversal?.pressKind) return still;
    const run = createTraversalLive(s.areaData.traversal, { ground: s.ground, reducedMotion: !!s.reducedMotion, abilities: () => moveAbilities(/** @type {Loose} */ (ctx.progression).state),
      onEvent: (/** @type {Parameters<typeof traversalEventEffects>[0]} */ e) => traversalEventEffects(e, { audio: ctx.audio, fx: s.fx, cat: s.cat, bus, tally: (/** @type {string} */ type) => s.tallyFeat ? s.tallyFeat(type) : /** @type {Loose} */ (ctx.progression)?.recordFeat?.(type) }) });
    return run;
  }
  const moves = () => own.traversal;

  function attach(/** @type {Loose} */ session) {
    s = session; own = freshSlots(); keys = Object.keys(own); offer = null; sinceScan = SCAN_EVERY; spareMouth = createMouth(); scratched.clear();
    own.traversal = cross();
    views();
    const two = /** @type {NonNullable<typeof w.mover>} */ (w.mover).player;
    unlend = lendPlayer(ctx.player, two, () => on);
    const items = s.carry?.items, hold = items?.hold;
    if (hold) items.hold = (/** @type {string} */ id, /** @type {Loose} */ holder) => hold(id, on && holder === s.cat ? drawn() ?? holder : holder);
    const cc = s.clanCats, start = cc?.startBuddy; // a patrol buddy that cat two asked for follows cat two
    if (start) cc.startBuddy = (/** @type {Loose} */ cat, /** @type {Loose} */ target, /** @type {Loose} */ o) => start.call(cc, cat, on && target === s.cat ? drawn() ?? w.mover?.body ?? target : target, o);
    unwrap = () => { if (hold) items.hold = hold; if (start) cc.startBuddy = start; lead.detach(); unhear?.(); };
  }
  function detach() {
    own.traversal.dispose(); own.traversal = still;
    unwrap?.(); unwrap = null; unlend?.(); unlend = null;
    s = null; offer = null; on = false; coop.goalTwo = null;
  }

  /** Before cat two's step: its perch, its rest, its freeze, and who leads each story and job this frame. */
  function frame(/** @type {number} */ dt) {
    if (!s || !w.mover) return;
    const pl = w.mover.player;
    if (fair !== s.fair || farm !== s.farm) views();
    if (stickTakesOff(own, pl.inputActive)) { own.perched = null; pl.perchY = 0; }
    for (const k of ['pounceTime', 'pounceCooldown', 'climbT', 'freezeTime', 'sniffTime']) if (own[k] > 0) own[k] = Math.max(0, own[k] - dt);
    if (own.rest) { restT += dt; if (pl.inputActive || (own.rest.kind !== 'nap' && restT > REST_S)) own.rest = null; } else restT = 0;
    own.idleTime = w.idle;
    pl.speedFactor = own.perched || own.freezeTime > 0 || s.glimpseHold ? 0 : 1;
    if (s.carry) { tidy(s.carry.mouth); tidy(mouth()); }
    lead.frame();
    if (moves() !== still) as(() => s.traversal.update(dt, w.clock, ctxMove())); // (before cat two's own step, as the walk does it for cat one)
    if (moves().busy) w.idle = 0;
  }

  /** After the walk's own prompt scan. */
  function late(/** @type {number} */ dt) {
    if (!s || !w.mover) return;
    const b = w.mover.body.position;
    for (const c of scratched) { // a person who scratched somebody stays so until cat two has gone too
      const at = c.group?.position;
      if (!at || Math.hypot(at.x - b.x, at.z - b.z) > VILLAGER_AWAY) scratched.delete(c); else c.scratched = true;
    }
    if (moves().busy || moves().looking) moves().late(dt, w.clock, { cat: drawn() }); // how it looks doing it
    if (s.prompt?.kind === 'story') lead.hear(s.prompt.data);
    if (s.prompt?.kind === 'area-life') hearLife(s.prompt.data); // (so that a press of either cat's says whose it is)
    if ((sinceScan += dt) < SCAN_EVERY) return;
    sinceScan = 0;
    scan();
    if (offer?.kind === 'story') lead.hear(offer.data);
    if (offer?.kind === 'area-life') hearLife(offer.data);
  }

  /** The offers of a story, and a climb to one of its things, come before cat two's own finds; everything else after. */
  const first = () => !!offer && (offer.kind === 'story' || offer.kind === 'lift');

  /** The offer that comes before what cat two would find here itself (`r`, finds.js reach), or null: a story's, or anything at all when it would only put down what it holds. */
  const wins = (/** @type {{ kind: string } | null} */ r) => (first() || (r?.kind === 'drop' && offer && offer.kind !== 'drop') ? offer : null);
  /** Cat two's Square with `r` in its own reach: true when the press was for something else. */
  const take = (/** @type {{ kind: string } | null} */ r) => (!r || !!wins(r)) && press();

  /** Cat two's Square on its offer. True when it was heard. */
  function press() {
    if (!s) return false;
    scan(); // (as things are now: cat one may have done it a moment ago)
    if (!offer) {
      if (own.pounceCooldown <= 0 && climbs()) return true; // nothing to do but something to get up on, or across: the button does it, as cat one's does
      if (!s.job?.active) return false;
      as(() => s.job.ask()); // as cat one's E in a job: it answers for its step
      return true;
    }
    const o = offer;
    if (o.blocked) { toasts.push({ slot: 1, one: o.line, found: false }); return true; }
    w.pressTwo = w.clock;
    if (!/^E\s*[—-]/.test(o.text)) toasts.push({ slot: 1, one: o.text, found: false }); // (a line that says why not: said again)
    const run = () => as(() => {
      s.prompt = { kind: o.kind, data: o.data };
      if (o.kind === 'story') s.story.offer(s, () => {}); // the story's own slot is cat two's for this press
      else if (o.kind === 'area-life') s.areaLife.promptAt?.(s.cat.position);
      hands.press(s);
    });
    if (w.finds) w.finds.credit(run); else run();
    if (o.kind === 'race') lead.race(); else if (o.kind === 'star') lead.who.errands = 1;
    restore();
    if (s.prompt && s.prompt.kind === o.kind && s.prompt.data === o.data) s.prompt = null; // done: cat one's press in this same frame does not do it again
    offer = null; sinceScan = SCAN_EVERY;
    return true;
  }

  /** Cat two's Square: a story's own line or the way up to one of its things, else whatever else is offered where it finds nothing itself. */
  const square = () => (first() && press()) || take(/** @type {Loose} */ (w.finds)?.reach(w.cur, w.mover, w.mover?.body) ?? null);
  /** Its half's prompt line, or null: `r` its own find in reach (finds.js), `seat` a ride's offer. */
  const line = (/** @type {{ kind: string } | null} */ r, /** @type {unknown} */ seat) => (offer && !w.seat?.over && (wins(r) || (!r && !seat)) ? offer.line : null);

  /** Cat two's Cross: a story's own use of it, or a perch to get up on or down from. False: an ordinary hop. */
  function jump() {
    if (!s || !coop.hands) return false;
    if (moves().busy) return true;
    const was = own.perched;
    hopped = false; own.pounceCooldown = 1; // (the ordinary hop is moves.js's)
    as(() => /** @type {Loose} */ (coop.hands).jump());
    own.pounceCooldown = 0;
    if (hopped || own.perched !== was || moves().busy || moves().looking) return true;
    own.pounceTime = 0.3; // (a story or a job that asks for a pounce hears this one)
    return false;
  }

  const climbs = () => { hopped = false; return !!as(() => /** @type {Loose} */ (coop.hands)?.hop()); };

  /** Cat two's Circle: it asks the open step for help, and a story hears it. */
  function meow() { if (s) as(() => { s.cueAsk?.(); s.story?.meow?.(s.cat.position); }); }

  return {
    mate: createFightMate(), // the tag-team's pads in a flow fight (it rides in this chunk)
    tow,
    as, attach, detach, frame, late, scan, press, take, wins, square, line, jump, meow, first, lead,
    get offer() { return offer; },
    get perched() { return own.perched; },
    set perched(v) { own.perched = v; if (!v && w.mover) w.mover.player.perchY = 0; },
    /** What pushes cat two, where a place's colliders depend on how high a cat stands (the Old House), or undefined. */
    get walls() { return s?.areaLife?.wallsFor?.(w.mover?.body.position); },
    /** On a crossing or in a leap: nothing else moves it. */
    get busy() { return moves().busy; },
    /** ... or up on a perch: it is not called away. */
    get stays() { return moves().busy || !!own.perched; },
    /** Its pace along a crossing, or null. */
    get pace() { return moves().speed; },
    get pose() { return moves().pose ?? (own.rest ? (own.rest.kind === 'nap' ? 'nap' : 'groom') : own.perched ? own.perched.pose ?? 'perch' : null); },
    get slots() { return own; },
  };
}
