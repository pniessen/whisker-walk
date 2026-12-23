// THE STAR OBSERVATORY'S STORY (spec section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?starobservatory=1 with the world). The owl who keeps the old star house never needs real language: he nods,
// hums and points, and his icon bubble (a lamp, a star, the Moon) says what he wants. The three steps (beats.js): wake the 24 lamp stones with her paws; look at three stars from the three sight stones on the ring walk;
// answer the Moon's small blink, and every lamp blinks back. WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so it plays again on every walk and a missed day
// costs nothing. No danger, no chase, no loss, no timer on screen, nothing wrong to do. It cannot stall: 60 seconds with nothing done and the story takes the next step itself (a firefly lights a lamp; the tube finds
// the star). The owl, the fireflies and the moths are the life's (src/world/starobservatorylife.js); the story only adds its own lights. Every line is in words.js. No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { LAMP_STONES, DOME, CHART_TABLE } from '../../world/starobservatoryplan.js';
import { QUILL } from '../../world/starobservatorylifeplan.js';
import { BEAT, STONES, SIGHT_R, NUDGE_S, ECHO_S, STAR_SET, MOON, SIGHTS, MOON_SIGHT, starAt, skyPoint, nextStone, stonesWoken, notePitch, beatAfter, grow } from './beats.js';
import { lampGlows, lampBeam, sightStone, skyStar, moon as makeMoon, chartGlow, bubble as makeBubble } from './props.js';
import { starobservatoryCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const BUBBLE_AT = Object.freeze({ x: QUILL.x, y: QUILL.y + 3.9, z: QUILL.z });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number, p?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => host.ground.y(x, z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p.x, p.z) + up, z: p.z });

  // ---- what she finds in the world: the lamp glows, three sight stones, the stars and the Moon, the chart's glow, the owl's bubble ---------------------------------------------------------------
  const lamps = lampGlows(gy);
  host.add(lamps.mesh);
  const beam = lampBeam();
  host.add(beam.mesh);
  const sights = [...SIGHTS, MOON_SIGHT].map((p) => { const s = sightStone(); s.group.position.set(p.x, gy(p.x, p.z), p.z); s.group.visible = false; host.add(s.group); return s; });
  const stars = STAR_SET.map((_, k) => { const s = skyStar(), p = skyPoint(starAt(k)); s.group.position.set(p.x, p.y, p.z); s.group.lookAt(DOME.x, 12, DOME.z); s.group.visible = false; host.add(s.group); return s; });
  const moon = makeMoon();
  { const p = skyPoint(MOON); moon.group.position.set(p.x, p.y, p.z); moon.group.lookAt(DOME.x, 12, DOME.z); moon.blink(0); host.add(moon.group); }
  const chart = chartGlow();
  chart.mesh.position.set(CHART_TABLE.x, gy(CHART_TABLE.x, CHART_TABLE.z) + 1.02, CHART_TABLE.z);
  chart.set(0);
  host.add(chart.mesh);
  const bubble = makeBubble();
  bubble.group.position.set(BUBBLE_AT.x, BUBBLE_AT.y, BUBBLE_AT.z);
  bubble.group.scale.setScalar(1.3);
  host.add(bubble.group);

  // ---- the story's state (in memory only) --------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.LAMPS);
  let clock = 0, idle = 0, gone = false, echoT = -1, answered = false, chartAge = -1;
  const lit = /** @type {boolean[]} */ (Array(STONES).fill(false));
  const litAge = /** @type {number[]} */ (Array(STONES).fill(-1)); // seconds since each stone woke
  const starAge = /** @type {number[]} */ (STAR_SET.map(() => -1)); // seconds since each star was looked at
  const litCount = () => lit.filter(Boolean).length;
  const starCount = () => starAge.filter((a) => a >= 0).length;
  const progress = () => { idle = 0; };

  // ---- step 1: the lamp stones --------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function wake(/** @type {number} */ i) {
    if (lit[i]) return;
    lit[i] = true; litAge[i] = 0;
    progress();
    walk.audio?.trill?.(0.45, notePitch(i));
    session.fx?.burst({ x: LAMP_STONES[i].x, y: gy(LAMP_STONES[i].x, LAMP_STONES[i].z) + 0.4, z: LAMP_STONES[i].z }, 0xffe9a8, 5);
    const n = litCount();
    if (n === 1) host.say(phrase('starobservatory.story.first'));
    else if (n === Math.floor(STONES / 2)) host.say(phrase('starobservatory.story.half'));
  }

  // ---- step 2: the three stars ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function lookAtStar() {
    const k = starCount();
    if (k >= STAR_SET.length || starAge[k] >= 0) return;
    starAge[k] = 0;
    progress();
    say('success', at(SIGHTS[k], 0.9), { line: [phrase('starobservatory.story.star1'), phrase('starobservatory.story.star2'), phrase('starobservatory.story.star3')][k] });
    if (k + 1 === STAR_SET.length) chartAge = 0;
  }

  // ---- step 3: the Moon's blink, answered by every lamp ------------------------------------------------------------------------------------------------------------------------------------
  function answerMoon() {
    if (echoT >= 0) return;
    echoT = 0;
    progress();
    say('success', at(MOON_SIGHT, 0.9));
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.STARS) { walk.audio?.chime?.(); host.say(phrase('starobservatory.story.lamps')); }
    else if (next === BEAT.MOON) { walk.audio?.findChime?.(); host.say(phrase('starobservatory.story.moon')); }
    else if (next === BEAT.TOLD) { walk.audio?.findChime?.(); host.say(phrase('starobservatory.story.told')); }
  }
  /** Sixty seconds with nothing done: the story takes the next step itself (a firefly wakes the next lamp; the tube finds the star; the Moon is answered), so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.LAMPS) { const i = nextStone(lit); if (i >= 0) wake(i); } else if (beat === BEAT.STARS) lookAtStar(); else if (beat === BEAT.MOON) answerMoon();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.STARS && starCount() < STAR_SET.length && dist(p, SIGHTS[starCount()]) <= SIGHT_R) return { text: phrase('starobservatory.prompt.star'), run: lookAtStar };
    if (beat === BEAT.MOON && echoT < 0 && dist(p, MOON_SIGHT) <= SIGHT_R) return { text: phrase('starobservatory.prompt.moon'), run: answerMoon };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  /** What each thing looks like this frame: lamps come up and (in the echo) blink in turn; the stars come up; the Moon blinks. */
  function draw(/** @type {Pt & { y?: number }} */ p) {
    for (let i = 0; i < STONES; i++) {
      if (litAge[i] < 0) continue;
      let k = grow(litAge[i], reduced);
      if (echoT >= 0 && !reduced) k *= 1 + 0.5 * Math.max(0, 1 - Math.abs(echoT - (i / STONES) * ECHO_S) / 0.45); // the blink runs along the path
      lamps.set(i, k);
    }
    const nx = beat === BEAT.LAMPS ? nextStone(lit) : -1;
    if (nx >= 0) { const q = LAMP_STONES[nx]; beam.to(q.x, gy(q.x, q.z), q.z); beam.mesh.scale.x = beam.mesh.scale.z = reduced ? 1 : 0.85 + 0.15 * Math.sin(clock * 2); } else beam.show(false); // (the next dark stone shows a soft column from afar)
    const waiting = beat === BEAT.STARS ? starCount() : -1;
    sights.forEach((s, i) => { const on = i === waiting || (i === STAR_SET.length && beat === BEAT.MOON && echoT < 0); s.group.visible = on; if (on) s.glow(reduced ? 1 : 0.5 + 0.5 * Math.sin(clock * 2.4)); });
    stars.forEach((s, k) => {
      s.group.visible = beat >= BEAT.STARS && (starAge[k] >= 0 || k === waiting);
      s.size(starAge[k] >= 0 ? grow(starAge[k], reduced) : 0.1 + (reduced ? 0 : 0.1 * (0.5 + 0.5 * Math.sin(clock * 2 + k)))); // a small dim star waits; a looked-at star comes up and stays
    });
    // the Moon's small steady blink (from step 3); it blinks three times back in the echo, in time with the lamps
    const blinking = beat >= BEAT.MOON;
    const slow = reduced ? 1 : 0.5 + 0.5 * Math.sin(clock * 3.2);
    moon.blink(!blinking ? 0 : echoT >= 0 ? (reduced ? 1 : Math.max(0, Math.sin((echoT / ECHO_S) * Math.PI * 6))) : slow);
    if (chartAge >= 0) chart.set(grow(chartAge, reduced));
    bubble.icon(beat === BEAT.LAMPS ? 'lamp' : beat === BEAT.STARS ? 'star' : beat === BEAT.MOON ? 'moon' : null);
    if (bubble.group.visible) { bubble.group.lookAt(p.x, p.y ?? BUBBLE_AT.y, p.z); if (!reduced) bubble.group.position.y = BUBBLE_AT.y + 0.12 * Math.sin(clock * 1.6); }
  }

  host.say(phrase('starobservatory.story.look'));
  const live = {
    targets: () => (beat === BEAT.LAMPS ? [LAMP_STONES[Math.max(0, nextStone(lit))]] : beat === BEAT.STARS ? [SIGHTS[Math.min(starCount(), SIGHTS.length - 1)]] : beat === BEAT.MOON ? [MOON_SIGHT] : []),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt & { y?: number }} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      if (beat === BEAT.LAMPS) stonesWoken(p, lit).forEach(wake);
      for (let i = 0; i < STONES; i++) if (litAge[i] >= 0) litAge[i] += d;
      starAge.forEach((a, k) => { if (a >= 0) starAge[k] = a + d; });
      if (chartAge >= 0) chartAge += d;
      if (echoT >= 0 && !answered) { echoT += d; if (echoT >= ECHO_S) { echoT = ECHO_S; answered = true; } }
      idle += d;
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const next = beatAfter(beat, { lit: litCount(), stars: starCount(), answered });
      if (next !== beat) enter(next);
      draw(p);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the owl only hums)
    cue: () => starobservatoryCue({ beat, lit: litCount(), next: nextStone(lit), stars: starCount() }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, lit: litCount(), stars: starCount(), echo: echoT, answered, chart: chartAge >= 0, idle, icon: bubble.group.visible }; },
    get parts() { return { lamps, beam, sights, stars, moon, chart, bubble }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
