// THE CREEK RUNS (Wattle Creek's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?wattle=1 with the world). Nobody speaks: Dusty, the young kangaroo, hums, points (her bubble: an ear, a paw,
// a drop of water) and nods, and the mob follows. The beats, any pace, always ending well (beats.js has the list). WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written),
// so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing. It cannot stall: 90 seconds without a step forward and the story takes the next step itself.
// Dusty and the mob are the life's (src/world/wattlelife.js); the story only takes them by the hand (life.story.lead) and gives them back when the walk ends. No random number, no clock (the caller's dt).
// The hop gait is a later, gated step: here everyone walks. Reduced motion gives the end states (the pool and the billabong full at once).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, CREEP, POOL_S, FILL_S, DUSTY_SPEED, WAIT_R, LISTEN_REACH, DRINK_REACH, DUSTY_BANK, DUSTY_ROUTE, THREAD_ROUTE, THREAD_LENGTH, MOB_OFFSETS, DRINK_SPOTS, DUSTY_DRINK, POOL_AT, POOL_REACH, measure, along, frontAt, beatAfter } from './beats.js';
import { bubble, threadRibbon, waterDisc } from './props.js';
import { wattleCue } from './cue.js';
import { ROCK_POOL, BILLABONG } from '../../world/australiaplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ story?: { lead(dusty: { x: number, z: number, yaw: number, go: boolean } | null, mob: readonly Pt[] | null): void } }} Life */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.EAR]: 'ear', [BEAT.FOLLOW]: 'paw', [BEAT.SEEP]: 'ear', [BEAT.RUN]: 'drop', [BEAT.DRINK]: 'drop', [BEAT.TOLD]: 'paw' });
const WALK = measure(DUSTY_ROUTE).length;

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { trill?: (v?: number, p?: number) => void, chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: Life }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const life = () => (session.areaLife?.story ? session.areaLife : null);

  // ---- the things she finds in the world: Dusty's bubble, the silver thread and the two discs of water --------------------------------------------------------------------------------------------
  const bubble_ = bubble();
  host.add(bubble_.group);
  const thread = threadRibbon(THREAD_ROUTE, (x, z) => host.ground.y(x, z));
  host.add(thread.mesh);
  const pool = waterDisc(ROCK_POOL, 0.06, 'pool'), billabong = waterDisc(BILLABONG, 0.06, 'billabong');
  host.add(pool.mesh);
  host.add(billabong.mesh);

  // ---- the story's state (in memory only) ---------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.EAR);
  let idle = 0, clock = 0, walked = 0, waiting = 0, waitSaid = false, front = 0, poolT = -1, fillT = -1, laughed = false;
  let released = false, heard = false, arrived = false, seeped = false, drank = false;
  const dusty = { x: DUSTY_BANK.x, z: DUSTY_BANK.z, yaw: Math.atan2(-1, -1), go: false };
  let mob = /** @type {Pt[] | null} */ (null);
  const progress = () => { idle = 0; };

  // ---- the deeds ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function listen() {
    if (heard) return;
    heard = true; progress();
    walk.audio?.trill?.(0.35, 0.8);
    say('look', at(dusty, 1.2));
    host.say(phrase('wattle.story.heard'));
  }
  function seep() {
    if (seeped) return;
    seeped = true; progress(); poolT = 0;
    front = Math.max(front, 1);
    walk.audio?.trill?.(0.4, 0.6);
    walk.audio?.findChime?.();
    say('look', at(POOL_AT, 0.4));
    host.say(phrase('wattle.story.thread'));
  }
  function wade() {
    if (drank) return;
    drank = true; progress();
    walk.audio?.findChime?.();
    walk.audio?.trill?.(0.2, 0.7); // (the kookaburra's short evening laugh)
    say('success', at(dusty, 1));
    const fx = /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx;
    for (const c of [0xffffff, 0xff9fc8, 0x8cd4e8, 0xffd27a]) fx?.burst(at(dusty, 1.4), c, 8);
  }

  // ---- Dusty and the mob ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  /** Dusty walks toward `want` at `speed`, facing the way she goes; she faces `look` when she is there. */
  function stepDusty(/** @type {Pt} */ want, /** @type {number} */ speed, /** @type {number} */ d, /** @type {Pt} */ look) {
    const g = dist(dusty, want), s = Math.min(g, speed * d);
    if (g > 0.05) { dusty.yaw = Math.atan2(want.x - dusty.x, want.z - dusty.z); dusty.x += ((want.x - dusty.x) / g) * s; dusty.z += ((want.z - dusty.z) / g) * s; }
    dusty.go = g > 0.1;
    if (!dusty.go) dusty.yaw = Math.atan2(look.x - dusty.x, look.z - dusty.z);
  }
  /** The roos walk a little behind Dusty on her way up (beat 2), then in a loose line behind the water's front (beat 4). */
  function mobBeside() { mob = MOB_OFFSETS.map((o) => ({ x: dusty.x + o.x, z: dusty.z + o.z })); }
  function mobBehindFront() {
    mob = MOB_OFFSETS.map((_, i) => {
      const a = along(THREAD_ROUTE, Math.max(0, front - 4.5 - i * 1.3)), side = i % 2 ? 1.6 : -1.6;
      return { x: a.x + Math.cos(a.yaw) * side, z: a.z - Math.sin(a.yaw) * side };
    });
  }

  // ---- the beats ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.SEEP) { walk.audio?.chime?.(); host.say(phrase('wattle.story.seep')); }
    else if (next === BEAT.DRINK) { fillT = 0; host.say(phrase('wattle.story.drink')); walk.audio?.findChime?.(); }
    else if (next === BEAT.TOLD) host.say(phrase('wattle.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.EAR) listen();
    else if (beat === BEAT.FOLLOW) { walked = WALK; arrived = true; }
    else if (beat === BEAT.SEEP) seep();
    else if (beat === BEAT.DRINK) wade();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.EAR && !heard && dist(p, dusty) <= LISTEN_REACH) return { text: phrase('wattle.prompt.listen'), run: listen };
    if (beat === BEAT.SEEP && !seeped && dist(p, POOL_AT) <= POOL_REACH) return { text: phrase('wattle.prompt.seep'), run: seep };
    if (beat === BEAT.DRINK && !drank && dist(p, dusty) <= DRINK_REACH) return { text: phrase('wattle.prompt.wade'), run: wade };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const frontAtNow = () => along(THREAD_ROUTE, front);
  const goals = () => {
    if (beat === BEAT.SEEP) return [POOL_AT];
    if (beat === BEAT.RUN) return [frontAtNow()];
    return beat === BEAT.TOLD ? [] : [dusty];
  };

  host.say(phrase('wattle.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      if (!laughed) { laughed = true; walk.audio?.trill?.(0.3, 0.8); } // (the kookaburra's laugh is the first sound)
      const look = beat === BEAT.SEEP ? POOL_AT : p;
      if (beat === BEAT.EAR) { dusty.go = false; dusty.yaw = dist(p, dusty) < 12 ? Math.atan2(p.x - dusty.x, p.z - dusty.z) : Math.atan2(-1, -1); }
      else if (beat === BEAT.FOLLOW) {
        // Dusty walks up the creek, and waits when the cat is behind (never a race)
        const close = dist(p, dusty) <= WAIT_R;
        if (idle >= NUDGE_S) released = true; // (she has not come for 90 s: Dusty goes on by herself, to the rock)
        const near = close || released;
        if (near && walked < WALK) { walked = Math.min(WALK, walked + DUSTY_SPEED * d); if (close) progress(); waiting = 0; }
        else if (walked < WALK) { waiting += d; if (waiting >= 4 && !waitSaid) { waitSaid = true; host.say(phrase('wattle.story.wait')); } }
        const a = along(DUSTY_ROUTE, walked);
        const moving = near && walked < WALK;
        dusty.x = a.x; dusty.z = a.z; dusty.go = moving;
        dusty.yaw = moving ? a.yaw : Math.atan2(p.x - a.x, p.z - a.z);
        mobBeside();
        if (walked >= WALK && dist(p, dusty) <= 5.5) arrived = true;
      } else if (beat === BEAT.SEEP) { stepDusty(dusty, 0, d, look); mobBeside(); }
      else if (beat === BEAT.RUN) {
        const before = front;
        front = frontAt(front, p);
        if (front > before + 1e-6) progress(); // (she moved it)
        else if (idle >= NUDGE_S) front = Math.min(THREAD_LENGTH, front + CREEP * d); // (she did not: the water goes on by itself, and goes on creeping while she is still)
        const w = along(THREAD_ROUTE, Math.max(0, front - 1.5));
        stepDusty(w, 3, d, p);
        mobBehindFront();
      } else if (beat === BEAT.DRINK || beat === BEAT.TOLD) {
        stepDusty(DUSTY_DRINK, 3, d, p);
        mob = DRINK_SPOTS.slice();
      }
      // the water: the rock pool fills first, the thread runs from it, and the billabong fills last
      if (poolT >= 0) { poolT = Math.min(POOL_S, poolT + d); pool.fill(reduced ? 1 : poolT / POOL_S); }
      thread.reach(beat === BEAT.DRINK || beat === BEAT.TOLD ? THREAD_LENGTH : seeped ? front : 0);
      if (fillT >= 0) { fillT = Math.min(FILL_S, fillT + d); billabong.fill(reduced ? 1 : 0.15 + 0.85 * (fillT / FILL_S)); }
      life()?.story?.lead(dusty, beat >= BEAT.FOLLOW ? mob : null);
      if (idle >= NUDGE_S && beat !== BEAT.TOLD && beat !== BEAT.RUN) nudge();
      const after = beatAfter(beat, { heard, arrived, seeped, front, drank });
      if (after !== beat) enter(after);
      // Dusty's bubble floats over her head (over the pool when it is the pool she points at)
      const spot = at(beat === BEAT.SEEP ? POOL_AT : dusty, beat === BEAT.SEEP ? 1.6 : 2.1);
      bubble_.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      bubble_.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Dusty only hums)
    cue: () => wattleCue({ beat, dusty, front }),
    dispose() {
      gone = true;
      life()?.story?.lead(null, null);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get dusty() { return dusty; },
    get mob() { return mob; },
    get front() { return front; },
    get state() { return { beat, heard, arrived, seeped, drank, idle, front, walked }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
