// FOUR FLOATS (Gull Crater Isle's story, a lazy chunk on the place story host, docs/story-host.md; the design is section 6 of docs/superpowers/specs/2026-12-09-easter-island-design.md). A windy night blew four cork net floats off Pumice's
// boat, and without them the net cannot go out and the supper boat stays in. Pumice never talks: she points, hums and rings her bell. The beats (rules.js): she walks to Pumice; finds a float on the windy hill, one by the lookout path, one
// by the near raft in the crater lake (she wades) and one bobbing in the cove off the jetty's end; carries each, one at a time, to the net basket by the jetty; then sits beside Pumice while the net goes out at sunset.
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake), so the story plays again on every walk; no danger, no chase, no loss (a float she drops stays where it fell), no number to tick off, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the float on the ground drifts somewhere easy. Pumice is the life's (src/world/windislelife.js); the story only reads where she stands.
// (The design's boat ride for the last float is a later slice's: the boat is drawn in one piece and the island has no ride yet, so the cove float lies a short lean from the jetty's end, and a gust brings it to the deck's end after a wait.)
import { storyAnswers } from '../../answers/index.js';
import { phrase, phrase as lineWord } from '../../clanphrases.js'; // (lineWord: an id chosen by the beat, not a literal; every id is in words.js)
import './words.js';
import { BEAT, FLOAT_COUNT, ASK_R, SIT_R, SIT_S, NET_S, NUDGE_S, beatAfter, floatOf } from './rules.js';
import { FLOATS, FLOAT_EASY, BASKET, BASKET_REACH, NET_AT, PUMICE_AT } from './spots.js';
import { floatMesh, basket as makeBasket, netOnWater } from './props.js';
import { windisleCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const BASKET_LINES = ['windisle.story.basket1', 'windisle.story.basket2', 'windisle.story.basket3', 'windisle.story.basket4'];
const FLOAT_LINES = ['windisle.story.float1', 'windisle.story.float2', 'windisle.story.float3', 'windisle.story.float4'];
const FIND_R = 5; // metres: near a float, its line is said
const CONFETTI = [0xffffff, 0xff8fa3, 0xffc24b, 0x7fd1ff, 0xb48cf2]; // white and many colours, never gold stars

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: { state?: () => { pumice?: Pt } }, fx?: { burst?: (at: { x: number, y: number, z: number }, color: number, count?: number) => void } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const pumice = () => /** @type {Pt} */ (session.areaLife?.state?.().pumice ?? PUMICE_AT);

  // ---- the things: the net basket on the shore (solid, a small circle) and the net, folded away until the end -------------------------------------------------------------------------------------
  const basket = makeBasket();
  basket.group.position.set(BASKET.x, gy(BASKET), BASKET.z);
  host.add(basket.group);
  host.addCollider({ x: BASKET.x, z: BASKET.z, r: 0.6 });
  const net = netOnWater();
  net.group.position.x = NET_AT.x;
  net.group.position.z = NET_AT.z;
  host.add(net.group);

  // ---- the story's state (in memory only) --------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.ASK);
  const seen = new Set(); // floats she has come near (their line is said once)
  let floats = 0, idle = 0, sit = 0, netT = -1, told = false;
  const lying = /** @type {Map<string, Pt>} */ (new Map());
  const progress = () => { idle = 0; };

  function layFloat(/** @type {number} */ i, /** @type {Pt} */ at = FLOATS[i]) {
    const id = `float${i}`;
    if (host.addItem({ id, kind: 'ribbon', label: 'a cork float', mesh: floatMesh(), x: at.x, z: at.z })) lying.set(id, at);
  }
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    const i = floatOf(next);
    if (i >= 0) { layFloat(i); if (i === 0) host.say(phrase('windisle.story.ask')); }
    else if (next === BEAT.NET) host.say(phrase('windisle.story.basket4'));
    else if (next === BEAT.TOLD) { netT = 0; walk.audio?.findChime?.(); host.say(phrase('windisle.story.net')); celebrate(); }
  }
  function celebrate() {
    const at = { x: NET_AT.x, y: gy(NET_AT) + 1, z: NET_AT.z };
    CONFETTI.forEach((c, k) => session.fx?.burst?.({ x: at.x + (k - 2) * 0.9, y: at.y + (k % 2) * 0.6, z: at.z }, c, 14));
    say('success', at);
  }

  /** Ninety seconds with nothing done: the float lying in the world drifts to somewhere easy (a gust, the tide), so no walk can stall. */
  function nudge() {
    idle = 0;
    const i = floatOf(beat);
    const id = `float${i}`;
    if (i < 0 || !lying.has(id) || host.holding() === id) return;
    host.removeItem(id);
    lying.delete(id);
    layFloat(i, FLOAT_EASY[i]);
    host.say(phrase('windisle.story.drift'));
  }

  // ---- what she is offered ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const held = host.holding();
    if (held?.startsWith('float') && dist(p, BASKET) <= BASKET_REACH) {
      return { text: phrase('windisle.prompt.basket'), run() {
        host.removeItem(held);
        lying.delete(held);
        basket.put(++floats);
        progress();
        say('give', { x: BASKET.x, y: gy(BASKET) + 0.8, z: BASKET.z });
        if (floats < FLOAT_COUNT) host.say(lineWord(BASKET_LINES[floats - 1])); // (the fourth's line is the next beat's)
      } };
    }
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  host.say(phrase('windisle.story.look'));
  const live = {
    targets: () => [...lying.values()],
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      const d = Math.min(Math.max(dt, 0), 0.25);
      idle += d;
      const pu = pumice();
      if (beat === BEAT.NET) sit = dist(p, pu) <= SIT_R ? sit + d : Math.max(0, sit - d * 0.5); // (a step away only slows it: Pumice paces)
      if (netT >= 0) {
        netT += d;
        net.slide(reduced ? 1 : Math.min(1, netT / NET_S));
        if (netT >= NET_S && !told) { told = true; host.say(phrase('windisle.story.told')); }
      }
      for (const [id, at] of lying) if (!seen.has(id) && dist(p, at) <= FIND_R) { seen.add(id); host.say(lineWord(FLOAT_LINES[Number(id.slice(5))])); }
      if (idle >= NUDGE_S && beat >= BEAT.HILL && beat <= BEAT.COVE) nudge();
      const next = beatAfter(beat, { asked: dist(p, pu) <= ASK_R, floats, sat: sit >= SIT_S });
      if (next !== beat) enter(next);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Pumice only points and hums)
    cue: () => windisleCue({ beat, pumice: pumice(), holding: host.holding(), lying: [...lying.entries()].map(([id, v]) => ({ id, x: v.x, z: v.z })), floats }),
    dispose() { if (running.now === live) running.now = null; },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, floats, idle, sit, lying: [...lying.keys()], netT, told }; },
    get basket() { return basket; },
    get net() { return net; },
  };
  running.now = live;
  return live;
}

export const story = { start };
