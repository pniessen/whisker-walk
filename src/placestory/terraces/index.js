// QUILLA AND THE HIDING CLOUD, Andean Terraces' story (a lazy chunk on the place story host, docs/story-host.md; the design is section 6 of docs/superpowers/specs/2026-12-09-andean-terraces-design.md).
// A baby llama, Quilla, has wandered onto the high terrace and a cloud keeps hiding the way. Her bleat drifts down; standing on the plank bridge lifts the first cloud, the climb lifts the next two, and at the ledge she is found.
// She trots after the cat down to the llama pen, the family hums, and a postcard (flagged, postcard.js) says one true thing about terraces.
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake), so the story plays again on every walk; nothing is lost, nobody is chased and the child may ignore all of it and just walk.
// Behind the terraces flag (terracesflag.js; hook.js storyRow). The beats are rules.js, the drawing scene.js, the words words.js. The name Quilla was checked by a native speaker (2026-12-19).
import { leadMover } from '../../jobs/movers.js';
import { phrase } from '../../clanphrases.js';
import { storyAnswers } from '../../answers/index.js';
import { getHerd } from '../../world/terracesherdlink.js';
import { createTerracesScene } from './scene.js';
import { BEAT, beatAfter, liftStep, foundBy, nudgeDue, BLEAT_S, POSTCARD_AFTER_S } from './rules.js';
import { LEDGE, QUILLA_HOME, VEILS } from './spots.js';
import { POSTCARD_LINES } from './postcard.js';
import { terracesCue } from './cue.js';
import './words.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y?: number, z: number }} At */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };
const PAT_REACH = 2.2, GLIDE = 1.5;
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ player?: { speed?: number }, audio?: { trill?: (v?: number, p?: number) => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const S = createTerracesScene(host);
  const say = storyAnswers(host, walk); // (a press answers in the world: a ring, a chime, her bleat)
  let beat = /** @type {number} */ (BEAT.CALL);
  let ls = { lifted: [false, false, false], hold: 0 };
  let idle = 0, bleatIn = 2, postcardIn = -1, postcardLine = 0;
  /** @type {ReturnType<typeof leadMover> | null} */ let mover = null;
  let ms = /** @type {ReturnType<ReturnType<typeof leadMover>['init']> | null} */ (null);
  /** @type {{ text: string, run(): void } | null} */ let lastAct = null;

  const progress = () => { idle = 0; S.beacon(null); };
  const bleat = (vol = 0.3) => { walk.audio?.trill?.(vol, 2.2); S.bleat(); };
  const goal = () => terracesCue({ beat })?.goal ?? null;
  const foundNow = () => beat >= BEAT.FOLLOW;
  const quillaAt = () => S.quilla.at;

  function lifted(/** @type {number} */ i) {
    S.lift(i); progress();
    const at = { x: VEILS[i].x, y: VEILS[i].y + 1.4, z: VEILS[i].z };
    S.sparkle(at, 0xffffff, 10);
    walk.audio?.findChime?.();
    if (i === 0) host.say(phrase('terraces.story.lift1'));
    else if (i === 1) host.say(phrase('terraces.story.lift2'));
  }
  function found(/** @type {At} */ cat) {
    S.show(true); S.face(cat);
    S.sparkle({ x: LEDGE.x, y: host.ground.y(LEDGE.x, LEDGE.z) + 1, z: LEDGE.z }, 0xffd47a, 14);
    walk.audio?.findChime?.(); bleat(0.4);
    host.say(phrase('terraces.story.found'));
    mover = leadMover({ start: { x: LEDGE.x, z: LEDGE.z }, home: QUILLA_HOME, near: 1.8, far: 6, call: 12, speed: 1.9, trail: true });
    ms = mover.init();
    progress();
  }
  function arrive() {
    S.liftAll(); S.walking(0);
    S.sparkle({ x: QUILLA_HOME.x, y: host.ground.y(QUILLA_HOME.x, QUILLA_HOME.z) + 1, z: QUILLA_HOME.z }, 0xfff0b0, 16);
    walk.audio?.findChime?.(); bleat(0.4);
    getHerd()?.call(); // (the family answers, when the life stage is there)
    host.say(phrase('terraces.story.home'));
    postcardIn = POSTCARD_AFTER_S;
    progress();
  }
  function nudge() {
    idle = 0;
    const g = goal();
    host.say(phrase(beat === BEAT.CALL ? 'terraces.nudge.call' : beat === BEAT.CLIMB ? 'terraces.nudge.climb' : 'terraces.nudge.follow'));
    if (beat < BEAT.FOLLOW) bleat();
    S.beacon(g ? { x: g.x, z: g.z } : null);
  }

  const live = {
    targets: () => { const g = goal(); return g ? [{ x: g.x, z: g.z, h: 1 }] : []; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      const d = Math.min(Math.max(dt, 0), 0.25);
      const cat = { x: p.x, y: host.cat.position.y, z: p.z };
      const was = ls.lifted;
      ls = liftStep(ls, cat, d);
      ls.lifted.forEach((on, i) => { if (on && !was[i]) lifted(i); });
      if (ls.lifted[1] && beat < BEAT.FOLLOW) S.show(true);
      if (beat === BEAT.CLIMB && foundBy(ls.lifted, cat)) { beat = beatAfter(beat, { lifted: ls.lifted, found: true, home: false }); found(cat); }
      else beat = beatAfter(beat, { lifted: ls.lifted, found: false, home: false });

      if (foundNow() && mover && ms && beat === BEAT.FOLLOW) {
        const before = { x: ms.x, z: ms.z };
        const sp = walk.player?.speed ?? 0;
        ms = mover.step(ms, { x: cat.x, z: cat.z, speed: sp, running: sp > 3.5, stalking: false, pounced: false, interacted: false }, d);
        S.place(ms, S.quilla.g.rotation.y);
        if (dist(before, ms) > 1e-4) S.face({ x: ms.x + (ms.x - before.x), z: ms.z + (ms.z - before.z) }); else S.face(cat);
        S.walking(Math.min(1.5, dist(before, ms) / Math.max(d, 1e-3) / 1.9));
        if (ms.mode === 'call') { bleatIn -= d; if (bleatIn <= 0) { bleatIn = BLEAT_S; bleat(0.25); } } // (she stands and calls when the cat is far off)
        if (ms.done) { beat = beatAfter(beat, { lifted: ls.lifted, found: true, home: true }); arrive(); }
      } else if (beat === BEAT.HOME) {
        const q = quillaAt(), left = dist(q, QUILLA_HOME), most = GLIDE * d;
        if (left > 1e-3) { S.place(left <= most ? QUILLA_HOME : { x: q.x + ((QUILLA_HOME.x - q.x) / left) * most, z: q.z + ((QUILLA_HOME.z - q.z) / left) * most }, S.quilla.g.rotation.y); S.walking(left > most ? 0.6 : 0); } else S.face(cat);
        if (postcardIn > 0) { postcardIn -= d; if (postcardIn <= 0) { host.say(POSTCARD_LINES[postcardLine++]); postcardIn = postcardLine < POSTCARD_LINES.length ? 6 : -1; } }
      } else if (beat < BEAT.FOLLOW) {
        bleatIn -= d; // (until she is found, Quilla calls every few seconds: a bleat to follow)
        if (bleatIn <= 0) { bleatIn = BLEAT_S; bleat(0.25); }
      }
      S.update(d);
      if (beat !== BEAT.HOME) { idle += d; if (nudgeDue(idle)) nudge(); }
    },
    prompt: (/** @type {At} */ p) => {
      lastAct = null;
      const q = quillaAt();
      if (beat >= BEAT.FOLLOW && dist(p, q) <= PAT_REACH) {
        lastAct = { text: phrase('terraces.prompt.pat'), run() { S.face(p); bleat(0.3); say('accept', { x: q.x, y: host.ground.y(q.x, q.z) + 1, z: q.z }, { line: phrase('terraces.story.pat') }); } };
      }
      return lastAct?.text ?? null;
    },
    interact() { const a = lastAct; lastAct = null; a?.run(); },
    meow() { // calling: Quilla bleats back, and a ring shows where the way goes next
      if (beat >= BEAT.FOLLOW) return;
      const g = goal();
      bleat(0.35);
      if (g) say('look', { x: g.x, y: host.ground.y(g.x, g.z) + 1, z: g.z }, { line: phrase('terraces.story.bleat') });
    },
    cue: () => terracesCue({ beat }),
    dispose() {
      S.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get lifted() { return ls.lifted; },
    get idle() { return idle; },
    get scene() { return S; },
  };
  S.place(LEDGE, Math.PI); // (hidden under her cloud, facing south, down the terraces)
  host.say(phrase('terraces.story.call'));
  running.now = live;
  return live;
}

export const story = { start };
