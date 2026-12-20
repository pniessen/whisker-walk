// MOMO AND THE COLD BEACONS, the Great Wall's story (a lazy chunk on the place story host, docs/story-host.md; the design is slice 3 of docs/superpowers/specs/2026-12-09-great-wall-design.md, rows 6 and 12).
// Momo, the wall-keeper's cat, cannot climb all the stairs of her wall, and its three beacons went out last winter. The cat lights them (the life's own job: greatwalllive.js, any order); when the third burns Momo trots
// east along the shoulder to the end of the ridge and a magpie hops on ahead, five hops, waiting for the cat; at the end of the ridge they watch the wall glow. A greeting, never an alarm: no soldier, no enemy, nothing scary.
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake), so the story plays again on every walk; the child may ignore all of it and just walk. On for everyone since 2026-12-19 (greatwallflag.js; ?greatwall=0 turns it off; hook.js storyRow).
// The beats are rules.js, the drawing scene.js, the words words.js. FLAGGED for a native-speaker check: the name Momo (settled with one on 2026-12-19). The postcard is left out (its facts have no reliable source yet).
import { phrase } from '../../clanphrases.js';
import { storyAnswers } from '../../answers/index.js';
import { getWall } from '../../world/greatwalllink.js';
import { createGreatwallScene } from './scene.js';
import { BEAT, beatAfter, trotStep, magpieStep, magpieThere, momoThere, nudgeDue, AUTO_R, AUTO_S, PAT_R, HOP_S, TROT } from './rules.js';
import { MOMO_HOME, RIDGE_END, MAGPIE_SPOTS } from './spots.js';
import { greatwallCue, nextBeacon } from './cue.js';
import './words.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y?: number, z: number }} At */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ player?: { speed?: number }, audio?: { trill?: (v?: number, p?: number) => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const S = createGreatwallScene(host);
  const say = storyAnswers(host, walk); // (a press answers in the world: a ring, a chime, a purr)
  const reduced = host.reducedMotion;
  let beat = /** @type {number} */ (BEAT.MEET);
  let met = false, near = 0, idle = 0, litSeen = 0, ms = { i: 0, hopT: -1, rest: 0 }, shownHop = -1;
  /** @type {{ text: string, run(): void } | null} */ let lastAct = null;

  const progress = () => { idle = 0; };
  const lit = () => getWall()?.lit() ?? 0;
  const litList = () => getWall()?.litList() ?? [false, false, false];
  const purr = (vol = 0.3) => walk.audio?.trill?.(vol, 2.6);
  const momoAt = () => S.momo.at;
  const above = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, y: host.ground.y(p.x, p.z) + 1, z: p.z });

  function meet() {
    met = true; progress();
    S.faceMomo(host.cat.position);
    purr(0.35); walk.audio?.findChime?.();
    S.sparkle(above(momoAt()), 0xffd47a, 10);
  }
  function enter(/** @type {number} */ next) {
    beat = next; progress();
    if (next === BEAT.LIGHT) host.say(phrase('greatwall.story.meet'));
    else if (next === BEAT.FOLLOW) {
      host.say(phrase('greatwall.story.follow'));
      S.showMagpie(true); S.setMagpie(0, 0, -1);
      S.moving(reduced ? 0 : TROT);
      if (reduced) { S.placeMomo(RIDGE_END); S.faceMomo({ x: -60, z: RIDGE_END.z }); }
    } else if (next === BEAT.WATCH) {
      S.moving(0); S.faceMomo({ x: -60, z: RIDGE_END.z }); // (west, along the whole wall)
      host.say(phrase('greatwall.story.watch'));
      purr(0.4); walk.audio?.findChime?.();
      S.sparkle(above(momoAt()), 0xfff0b0, 16);
    }
  }
  function nudge() {
    idle = 0;
    const where = beat === BEAT.MEET ? MOMO_HOME : beat === BEAT.LIGHT ? nextBeacon(litList()) : MAGPIE_SPOTS[ms.i];
    host.say(phrase(beat === BEAT.MEET ? 'greatwall.nudge.meet' : beat === BEAT.LIGHT ? 'greatwall.nudge.light' : 'greatwall.nudge.follow'));
    if (where) say('look', above(where), {});
    if (beat === BEAT.FOLLOW) { S.chatter(); walk.audio?.trill?.(0.25, 3.2); }
  }

  const live = {
    targets: () => { const c = greatwallCue({ beat, lit: litList(), perch: ms.i }); return c?.goal ? [{ x: c.goal.x, z: c.goal.z, h: 1 }] : []; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      const d = Math.min(Math.max(dt, 0), 0.25);
      const cat = { x: p.x, y: host.cat.position.y, z: p.z };
      const n = lit();
      if (n !== litSeen) { litSeen = n; progress(); } // (a beacon lit is progress)

      if (beat === BEAT.MEET) { near = dist(cat, momoAt()) <= AUTO_R ? near + d : 0; if (near >= AUTO_S && !met) meet(); S.faceMomo(cat); }
      for (let k = 0; k < 3; k++) { // (a beat can be skipped by lighting beacons first: step until it settles)
        const next = beatAfter(beat, { met, lit: n, magpieThere: magpieThere(ms), momoThere: momoThere(momoAt()) });
        if (next === beat) break;
        enter(next);
      }

      if (beat === BEAT.LIGHT && dist(cat, momoAt()) < 12) S.faceMomo(cat); // (she watches a cat who is near)
      if (beat === BEAT.FOLLOW) {
        if (!momoThere(momoAt())) {
          const was = momoAt(), to = trotStep(was, RIDGE_END, reduced ? 1e3 : d);
          S.placeMomo(to); if (!to.done) S.faceMomo(RIDGE_END);
          S.moving(to.done ? 0 : TROT);
          if (to.done) S.faceMomo({ x: -60, z: RIDGE_END.z });
        }
        const before = ms;
        ms = magpieStep(ms, cat, d);
        if (ms.hopT >= 0 && before.hopT < 0) { progress(); S.chatter(); walk.audio?.trill?.(0.2, 3.4); if (shownHop !== ms.i) { shownHop = ms.i; if (ms.i === 0) host.say(phrase('greatwall.story.hop')); } }
        if (ms.hopT >= 0) S.setMagpie(ms.i, Math.min(MAGPIE_SPOTS.length - 1, ms.i + 1), reduced ? 1 : Math.min(1, ms.hopT / HOP_S));
        else S.setMagpie(ms.i, ms.i, -1);
      }
      S.update(d);
      if (beat !== BEAT.WATCH) { idle += d; if (nudgeDue(idle)) nudge(); }
    },
    prompt: (/** @type {At} */ p) => {
      lastAct = null;
      const m = momoAt();
      if (dist(p, m) <= PAT_R) {
        const hello = beat === BEAT.MEET && !met;
        lastAct = { text: phrase(hello ? 'greatwall.prompt.hello' : 'greatwall.prompt.pat'), run() {
          S.faceMomo(p); purr(0.35);
          if (hello) meet();
          say('accept', above(m), hello ? {} : { line: phrase('greatwall.story.pat') }); // (the hello's own line is the next beat's: enter(LIGHT))
        } };
      }
      return lastAct?.text ?? null;
    },
    interact() { const a = lastAct; lastAct = null; a?.run(); },
    meow() { // calling: Momo mews back and a ring shows where the way goes next; in the lead the magpie chatters
      const c = greatwallCue({ beat, lit: litList(), perch: ms.i });
      if (beat === BEAT.WATCH) { purr(0.3); return; }
      if (beat === BEAT.FOLLOW) { S.chatter(); walk.audio?.trill?.(0.3, 3.4); } else purr(0.35);
      if (c?.goal) say('look', above(c.goal), { line: phrase(beat === BEAT.FOLLOW ? 'greatwall.story.chatter' : 'greatwall.story.mew') });
    },
    cue: () => greatwallCue({ beat, lit: litList(), perch: ms.i }),
    dispose() {
      S.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get met() { return met; },
    get perch() { return ms.i; },
    get idle() { return idle; },
    get scene() { return S; },
  };
  S.faceMomo({ x: -48, z: 16 }); // (turned toward where the walk begins)
  host.say(phrase('greatwall.story.hello'));
  running.now = live;
  return live;
}

export const story = { start };
