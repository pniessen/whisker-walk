// LAST BOAT HOME (Kettle Quay's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?kettlequay=1 with the world, which is OFF by default until the native reader has seen the pictures).
// The three steps (beats.js has the list): a plate by the water, the round of doors, and the ferry's kitten walked home. The round is the world's own (src/world/kettlequayround.js, through session.areaLife.folk): the story only
// reads how many plates are taken, and builds no second one. WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so it plays again on every walk and a missed day costs nothing.
// Nothing is timed and nothing can stall: every beat waits for ever. The kitten sleeps on the tea garden's wall; she sits beside it (no carry, no rescue, no danger), and it follows her own trail to the deck.
// No postcard (the reader has not seen its text). No line of the story is said by a named person except the deckhand's own confirmed line, read from the table. No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { FOLK } from '../../world/kettlequayfolkdata.js';
import { BEAT, KITTEN_AT, SIT_REACH, DECK_AT, DECK_REACH, KITTEN_GAP, WAKE_S, beatAfter, followTrail, layTrail } from './beats.js';
import { kitten, halo } from './props.js';
import { kettlequayCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ folk?: { state(): { taken: readonly string[], count: number }, plateAt(id: string): Pt | null } }} Life */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const DECKHAND = FOLK[5];
const WAIT_FAR = 10; // metres: the kitten sits and waits when she is further than this, and the story says so once

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number, p?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: Life, fx?: { burst(at: object, color: number, count?: number): void } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const folk = () => session.areaLife?.folk ?? null;

  // ---- the one thing she finds in the world: the ferry's kitten, asleep on the garden wall ----------------------------------------------------------------------------------------------------
  const pet = kitten();
  host.add(pet.group);
  const k = { x: KITTEN_AT.x, z: KITTEN_AT.z, yaw: Math.atan2(-1, -0.3), go: false };
  /** @type {Pt[]} */ const trail = [];
  const last = { x: 0, z: 0 };
  const seat = () => { pet.group.position.set(k.x, gy(k), k.z); pet.group.rotation.y = k.yaw; };
  seat();
  // The marks: a glow on the plate she is sent to, on the kitten, and on the deck's end (the plate, the kitten and the gangway carried none; no word is added).
  const glowPlate = halo(0.55), glowKitten = halo(0.7), glowDeck = halo(0.9);
  host.add(glowPlate); host.add(glowKitten); host.add(glowDeck);
  for (const g of [glowPlate, glowKitten, glowDeck]) g.visible = false;

  // ---- the story's state (in memory only) ---------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.PLATE);
  let clock = 0, wake = 0, far = 0, waitSaid = false, gone = false;
  let sat = false, home = false;
  const taken = () => folk()?.state().count ?? 0;

  /** The nearest plate still out (for the cue), from the round's own list. */
  function nearestPlate(/** @type {Pt} */ p) {
    const f = folk();
    if (!f) return null;
    const out = new Set(f.state().taken);
    let best = /** @type {(Pt & { id: string }) | null} */ (null), bd = Infinity;
    for (const o of FOLK) { if (out.has(o.id)) continue; const q = f.plateAt(o.id); if (q && dist(p, q) < bd) { bd = dist(p, q); best = { id: o.id, x: q.x, z: q.z }; } }
    return best;
  }

  // ---- the deeds ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function sitBeside() {
    if (sat) return;
    sat = true;
    last.x = host.cat.position.x; last.z = host.cat.position.z;
    trail.length = 0;
    walk.audio?.trill?.(0.3, 0.9);
    say('look', at(k, 0.7), { line: phrase('kettlequay.story.found') });
  }
  function sitOnDeck() {
    if (home) return;
    home = true;
    k.x = DECK_AT.x - 0.8; k.z = DECK_AT.z - 0.5; k.go = false; k.yaw = Math.atan2(0, 1);
    walk.audio?.findChime?.();
    say('success', at(DECK_AT, 0.8), { line: phrase('kettlequay.story.told') });
    session.fx?.burst(at(DECK_AT, 1), 0xffd27a, 10);
  }

  // ---- the beats ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    if (next === BEAT.ROUND) { walk.audio?.chime?.(); host.say(phrase('kettlequay.story.plate')); }
    else if (next === BEAT.KITTEN) { walk.audio?.chime?.(); host.say(phrase('kettlequay.story.round')); }
    else if (next === BEAT.HOME) host.say(phrase('kettlequay.story.home'));
    else if (next === BEAT.TOLD) host.say(`${DECKHAND.name}: "${DECKHAND.line}"`);
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.KITTEN && !sat && dist(p, k) <= SIT_REACH) return { text: phrase('kettlequay.prompt.sit'), run: sitBeside };
    if (beat === BEAT.HOME && !home && dist(p, DECK_AT) <= DECK_REACH && dist(p, k) <= KITTEN_GAP + 0.4) return { text: phrase('kettlequay.prompt.deck'), run: sitOnDeck };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  host.say(phrase('kettlequay.story.look'));
  const live = {
    targets: () => (beat === BEAT.KITTEN ? [{ x: KITTEN_AT.x, z: KITTEN_AT.z }] : beat === BEAT.HOME ? [{ x: DECK_AT.x, z: DECK_AT.z }] : []),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      if (beat === BEAT.HOME && !home) {
        if (sat && wake < WAKE_S && !reduced) wake += d;
        else {
          wake = WAKE_S;
          if (layTrail(trail, last, p)) { k.x = p.x - 1; k.z = p.z - 1; }
          followTrail(k, trail, p, d);
          // she is far ahead: the kitten sits and waits (never a race), and the story says so once
          far = dist(p, k) > WAIT_FAR ? far + d : 0;
          if (far >= 4 && !waitSaid) { waitSaid = true; host.say(phrase('kettlequay.story.wait')); }
        }
      }
      const next = beatAfter(beat, { taken: taken(), sat, home });
      if (next !== beat) enter(next);
      // chained steps (a round made before the story looked) carry straight on
      const then = beatAfter(beat, { taken: taken(), sat, home });
      if (then !== beat) enter(then);
      seat();
      pet.pose(!sat, clock, k.go, reduced);
      const pl = beat === BEAT.PLATE || beat === BEAT.ROUND ? nearestPlate(p) : null;
      glowPlate.visible = !!pl; if (pl) glowPlate.position.set(pl.x, gy(pl) + 0.35, pl.z);
      glowKitten.visible = (beat === BEAT.KITTEN && !sat) || beat === BEAT.HOME; glowKitten.position.set(k.x, gy(k) + 0.35, k.z);
      glowDeck.visible = beat === BEAT.HOME && !home; glowDeck.position.set(DECK_AT.x, gy(DECK_AT) + 0.4, DECK_AT.z);
      for (const g of [glowPlate, glowKitten, glowDeck]) if (g.visible) g.pulse(clock, reduced);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() { if (beat === BEAT.KITTEN && !sat) host.say(phrase('kettlequay.story.nearer')); }, // (a second ask: the help is also the cue marks')
    cue: () => kettlequayCue({ beat, plate: nearestPlate(host.cat.position), cat: host.cat.position, kitten: k }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get kitten() { return k; },
    get trail() { return trail; },
    get state() { return { beat, sat, home, taken: taken() }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
