// GLIM'S LIGHT, stages 1 and 2 (Lake and Fen at Dusk: "The Dark Lantern" and "Lily Steps"; a lazy chunk on the place story host, docs/story-host.md; the design is docs/research/2026-12-08-great-outdoors-stories-jobs.md section 4).
// Glim, a young firefly, sits dim by an unlit paper lantern. The cat meows and one spark answers from far off; she carries it to the lantern, and it glows. Then three sparks rest on a ring of lily pads: she hops the
// pads (the new lily-pad bounce: a soft splash and a small bounce, never a fall; a missed pad is only wading back) and carries them, one by one, to the little lanterns along the boardwalk, each lighting the planks ahead.
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake), so the story plays again on every walk; nothing is lost, nobody is chased and the path never goes dark (rules.js GLOW.floor).
// Stages 3 to 5 (the frog choir, the sleeping heron, the lantern walk) are later slices: this one ends cleanly after the third lantern. Behind lakefenOn() (on for everyone; ?lakefen=0 turns it off; src/lakefenflag.js; hook.js storyRow).
import { createRideLeap } from '../../game/rideleap.js';
import { phrase } from '../../clanphrases.js';
import { storyAnswers } from '../../answers/index.js';
import { createLakefenScene } from './scene.js';
import { BEAT, beatAfter, nudgeDue, answerAt, glowOf, pickHop, ANSWER_S, HOP_REACH, GLOW } from './rules.js';
import { LANTERN, REED_SPARK, SMALL_LANTERNS, PAD_RING, SPARK_PADS, STRETCHES } from './spots.js';
import { lakefenCue } from './cue.js';
import './words.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y?: number, z: number }} At */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };
const LANTERN_REACH = 2.4, SMALL_REACH = 1.9;
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ player?: { halt?: () => void }, audio?: { trill?: (v?: number, p?: number) => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const S = createLakefenScene(host);
  const leap = createRideLeap({ floor: (x, z) => host.ground.y(x, z), reducedMotion: host.reducedMotion });
  const session = /** @type {Record<string, unknown> & { perched?: unknown }} */ (/** @type {unknown} */ (host.session));
  let beat = /** @type {number} */ (BEAT.CALL), lit = 0, answerT = 0, idle = 0, nudges = 0, lastHeld = /** @type {string | null} */ (null);
  let hinted = false;
  const delivered = [false, false, false]; // sparks set in a lantern (they are gone from the pads)
  /** @type {{ text: string, run(): void } | null} */ let lastAct = null;

  const held = () => host.holding();
  const left = () => SPARK_PADS.map((_, k) => k).filter((k) => !delivered[k] && held() !== `spark${k}`).map((k) => SPARK_PADS[k]);
  const facts = () => ({ beat, held: held() !== null, lit, left: left() });
  const progress = () => { idle = 0; nudges = 0; S.beacon(null); };
  const glow = () => STRETCHES.forEach((_, i) => { S.glowTarget[i] = glowOf(i, lit, beat >= BEAT.PADS); });
  const LINES = Object.freeze({ call: () => phrase('lakefen.story.call'), answer: () => phrase('lakefen.story.answer'), spark: () => phrase('lakefen.story.spark'), lit: () => phrase('lakefen.story.lit'), pad: () => phrase('lakefen.story.pad'), small: () => phrase('lakefen.story.small'), rest: () => phrase('lakefen.story.rest'), nudgeCall: () => phrase('lakefen.nudge.call'), nudgeReed: () => phrase('lakefen.nudge.reed'), nudgeBring: () => phrase('lakefen.nudge.bring'), nudgePad: () => phrase('lakefen.nudge.pad'), nudgeLantern: () => phrase('lakefen.nudge.lantern') });
  const tell = (/** @type {keyof typeof LINES} */ k) => host.say(LINES[k]());
  const say = storyAnswers(host, walk); // (a press answers in the world: a ring, a chime, the lantern's own glow)

  function layFirst() {
    host.addItem({ id: 'spark', kind: 'ribbon', label: 'a spark', mesh: S.sparkMesh(), x: REED_SPARK.x, z: REED_SPARK.z });
  }
  function enterPads() {
    S.padsShow(true);
    SPARK_PADS.forEach((pad, k) => host.addItem({ id: `spark${k}`, kind: 'ribbon', label: 'a spark', mesh: S.sparkMesh(), x: PAD_RING[pad].x, z: PAD_RING[pad].z }));
  }
  function call() { // the first meow (or a nudge doing it for her): one spark answers from far off
    beat = beatAfter(beat, 'meow');
    if (beat !== BEAT.ANSWER) return;
    answerT = 0;
    walk.audio?.trill?.(0.3, 2.4);
    tell('answer');
    progress();
  }
  function arrived() {
    beat = beatAfter(beat, 'arrived');
    S.farAt(null);
    layFirst();
    tell('spark');
    progress();
  }
  /** a lantern is lit by the spark she holds */
  function setLantern(/** @type {number} */ which) {
    const id = held();
    if (!id) return;
    host.removeItem(id);
    if (which === 0) {
      beat = beatAfter(beat, 'lit');
      S.lamp(0, true); glow(); enterPads();
      tell('lit');
    } else {
      delivered[Number(id.slice(5))] = true;
      S.lamp(which, true); lit = which;
      glow();
      if (lit === SMALL_LANTERNS.length) { beat = beatAfter(beat, 'allLit'); tell('rest'); } else tell('small');
    }
    progress();
  }
  /** help, every NUDGE_S without progress: a line and a warm column over what is wanted (the first call is answered for her) */
  function nudge() {
    idle = 0; nudges++;
    if (beat === BEAT.CALL) { tell('nudgeCall'); call(); return; }
    const f = facts(), cue = lakefenCue(f);
    const id = beat === BEAT.ANSWER ? null : beat === BEAT.FETCH ? (f.held ? 'nudgeBring' : 'nudgeReed') : beat === BEAT.PADS ? (f.held ? 'nudgeLantern' : 'nudgePad') : null;
    if (id) tell(id);
    S.beacon(cue?.goal ? { x: cue.goal.x, z: cue.goal.z } : null);
  }
  /** the lily-pad bounce: a leap aimed at pad `i`, a splash where she lands, then one small soft bounce */
  function hop(/** @type {number} */ i) {
    const pad = PAD_RING[i], to = () => ({ x: pad.x, y: host.ground.y(pad.x, pad.z), z: pad.z });
    const who = { cat: host.cat, player: walk.player, session: /** @type {never} */ (session) };
    leap.begin(who, { to, land() { S.splash(i); if (!host.reducedMotion) leap.begin(who, { to }); } });
  }

  const live = {
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ _p) {
      const d = Math.min(Math.max(dt, 0), 0.25);
      leap.step(d);
      S.update(d);
      const h = held();
      if (h !== lastHeld) { lastHeld = h; progress(); } // (a spark picked up is progress)
      if (beat === BEAT.ANSWER) {
        answerT += d;
        S.farAt(answerAt(answerT / ANSWER_S, host.reducedMotion));
        if (answerT >= ANSWER_S) arrived();
      }
      if (!hinted && beat >= BEAT.PADS && PAD_RING.some((p) => dist(p, host.cat.position) <= HOP_REACH)) { hinted = true; tell('pad'); } // (the first time a pad is within hop: how to hop)
      if (beat === BEAT.REST) return; // (this slice's end: nothing more to wait for)
      idle += leap.on ? 0 : d;
      if (nudgeDue(idle)) nudge();
    },
    prompt(/** @type {At} */ p) {
      const h = held();
      lastAct = null;
      if (!h) return null;
      if (beat === BEAT.FETCH && h === 'spark' && dist(p, LANTERN) <= LANTERN_REACH) {
        lastAct = { text: phrase('lakefen.prompt.big'), run() { setLantern(0); say('give', { x: LANTERN.x, y: 1.8, z: LANTERN.z }); } };
      } else if (beat === BEAT.PADS && h.startsWith('spark') && lit < SMALL_LANTERNS.length && dist(p, SMALL_LANTERNS[lit]) <= SMALL_REACH) {
        const at = SMALL_LANTERNS[lit];
        lastAct = { text: phrase('lakefen.prompt.small'), run() { setLantern(lit + 1); say('give', { x: at.x, y: 1.7, z: at.z }); } };
      }
      return lastAct?.text ?? null;
    },
    interact() { const a = lastAct; lastAct = null; a?.run(); },
    meow() { if (beat === BEAT.CALL) call(); },
    // the lily-pad bounce takes the jump button where a pad is near and lined up (anywhere else the ordinary jump runs)
    jump() {
      if (leap.on) return true;
      if (beat < BEAT.PADS || session.perched) return false;
      const i = pickHop(host.cat.position, host.cat.rotation.y);
      if (i === null) return false;
      hop(i);
      return true;
    },
    noClimb: () => leap.on || (beat >= BEAT.PADS && pickHop(host.cat.position, host.cat.rotation.y) !== null),
    cue: () => lakefenCue(facts()),
    targets: () => { const c = lakefenCue(facts()); return c?.goal ? [{ x: c.goal.x, z: c.goal.z, h: 1 }] : []; },
    dispose() {
      leap.finish();
      S.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get lit() { return lit; },
    get idle() { return idle; },
    get nudges() { return nudges; },
    get leaping() { return leap.on; },
    get scene() { return S; },
    floor: GLOW.floor,
  };
  glow();
  tell('call');
  running.now = live;
  return live;
}

export const story = { start };
