// SAHAR AND THE CRACKED JAR, Dune Oasis's story (a lazy chunk on the place story host, docs/story-host.md; the design is slice 4 of docs/superpowers/specs/2026-12-09-dune-oasis-design.md).
// Sahar's water jar has cracked and her caravan cannot leave without water. The cat finds three hidden springs: by paw prints (noon), by a tall stone's long shadow (late afternoon) and by the guide star
// (dusk). The jar's three pieces are the ones the world's own dig turns up at the slides' feet; she carries them to Sahar, who mends the jar with gold seams, and at dawn the caravan walks off.
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk; nothing is lost and nobody is hurt or chased. Behind ?dunes=1 (dunesflag.js; hook.js storyRow).
// The beats are rules.js, the places spots.js, the drawing scene.js. Five scratch-here patches (a bead or a gentle gag, never a chore) lie where this walk's seeded stream puts them.
import { phrase } from '../../clanphrases.js';
import { dunesOn } from '../../dunesflag.js';
import { storyAnswers } from '../../answers/index.js';
import { createDunesScene } from './scene.js';
import { BEAT, FIND_R, SAHAR_REACH, PIECES, DAWN_WALK_S, DAWN_LAG_S, CARAVAN_SPEED, GONE_BEFORE_END, beatAfter, openSpring, jarMended, nudgeDue, levelOf, easeLevel, along, pathLength, patchSpots } from './rules.js';
import { SAHAR, JAR, SAHAR_R, JAR_R, SPRINGS, STONE, STONE_R, EXIT, CAMEL_JOIN, PATCHES, BOUNDS, MOUND_AT } from './spots.js';
import { dunesCue } from './cue.js';
import './words.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y?: number, z: number }} At */
/** @typedef {{ board?: { found: readonly string[], riding: boolean, mounds(): string[] } | null, life?: { camels: { pos: { x: number, z: number } }[], lead(k: number, led: { x: number, z: number, yaw: number, walking: boolean, hidden?: boolean } | null): boolean } | null }} Life */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };
const RUNS = ['west', 'mid', 'east'];
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
// (each phrase id is spelled out where it is read: the phrase scan, test/clanphrases.test.js, wants a literal id at every call)
const FINDS = Object.freeze([() => phrase('dunes.scratch.bead'), () => phrase('dunes.scratch.sock'), () => phrase('dunes.scratch.button'), () => phrase('dunes.scratch.pebble'), () => phrase('dunes.scratch.camel'), () => phrase('dunes.scratch.shell')]);
const TALK = Object.freeze([() => phrase('dunes.talk.0'), () => phrase('dunes.talk.1'), () => phrase('dunes.talk.2'), () => phrase('dunes.talk.3')]);
const SPRING_LINES = Object.freeze([() => phrase('dunes.story.spring1'), () => phrase('dunes.story.spring2'), () => phrase('dunes.story.spring3')]);
const NUDGES = Object.freeze([() => phrase('dunes.nudge.0'), () => phrase('dunes.nudge.1'), () => phrase('dunes.nudge.2'), () => phrase('dunes.nudge.3')]);

/** @param {StoryHost} host */
export function start(host) {
  if (!dunesOn()) return null; // (behind ?dunes=1: the place itself is only reached with it, and the start card follows the same switch)
  const walk = /** @type {{ player?: { speed?: number }, audio?: Record<string, unknown> }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: Life | null }} */ (/** @type {unknown} */ (host.session));
  const S = createDunesScene(host);
  const say = storyAnswers(host, walk); // (a press answers in the world: a burst or a ring, a sound and a short line)
  const reduced = host.reducedMotion;
  const board = () => session.areaLife?.board ?? null;
  const life = () => session.areaLife?.life ?? null;

  let beat = /** @type {number} */ (BEAT.CRACK), springs = 0, given = 0, idle = 0, nudges = 0, level = 0, mended = false;
  /** @type {{ x: number, z: number, r: number }[]} */ const solids = [{ x: SAHAR.x, z: SAHAR.z, r: SAHAR_R }, { x: JAR.x, z: JAR.z, r: JAR_R }, { x: STONE.x, z: STONE.z, r: STONE_R }];
  for (const c of solids) host.addCollider(c); // (mutated to r 0 when Sahar leaves: the host holds this very object)
  /** @type {{ t: number, camel: { x: number, z: number }[] | null } | null} */ let dawn = null;
  /** @type {{ i: number, t: number } | null} */ let digging = null;
  /** @type {{ text: string, run(): void } | null} */ let lastAct = null;
  let gone = false, carried = false, near = -1;

  // the scratch-here patches: this walk's own seeded stream, on open sand clear of every solid, the mounds and each other
  const around = () => /** @type {{ x: number, z: number, r: number }[]} */ (host.areaData.colliders ?? []);
  const slopeAt = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot((host.ground.y(x + 0.3, z) - host.ground.y(x - 0.3, z)) / 0.6, (host.ground.y(x, z + 0.3) - host.ground.y(x, z - 0.3)) / 0.6);
  const open = (/** @type {number} */ x, /** @type {number} */ z) => around().every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + PATCHES.fromSolid) && slopeAt(x, z) <= PATCHES.maxSlope && Math.hypot(x - SAHAR.x, z - SAHAR.z) > 6;
  const spots = patchSpots(() => host.rng(), BOUNDS, open, MOUND_AT, PATCHES);

  const held = () => Math.max(0, Math.min(PIECES, board()?.found.length ?? 0) - given);
  const facts = () => ({ beat, springs, held: held(), given, mounds: (board()?.mounds() ?? ['buried', 'buried', 'buried']).map((s, i) => (s === 'buried' ? RUNS[i] : '')).filter(Boolean) });
  const progress = () => { idle = 0; nudges = 0; S.beacon(null); };
  const tell = (/** @type {string} */ text) => host.say(text);

  function enter(/** @type {number} */ next) {
    beat = next;
    if (next === BEAT.SHADOW) { S.prints.visible = false; S.shadow.visible = true; S.sparkle({ x: STONE.x, y: S.y(STONE) + 1, z: STONE.z }, 0xf0c27a, 12); }
    if (next === BEAT.STAR) S.starOn(true);
    if (next === BEAT.DAWN) startDawn();
  }
  function foundSpring(/** @type {number} */ k) {
    springs = k + 1;
    S.springsShown(springs);
    const p = SPRINGS[k];
    say('success', { x: p.x, z: p.z });
    S.sparkle({ x: p.x, y: S.y(p) + 0.6, z: p.z }, 0x9fe6da, 18);
    tell(SPRING_LINES[k]());
    progress();
  }
  function giveAll() {
    const n = held();
    if (n <= 0) return;
    given += n;
    S.mendTo(given);
    say('give', { x: JAR.x, y: S.y(JAR) + 0.9, z: JAR.z });
    S.sparkle({ x: JAR.x, y: S.y(JAR) + 0.6, z: JAR.z }, 0xe8b84a, 14);
    tell(phrase('dunes.story.give'));
    progress();
  }
  function talk() {
    const f = facts();
    const line = beat >= BEAT.MEND ? (f.held > 0 ? phrase('dunes.talk.3b') : TALK[3]()) : TALK[beat]();
    say('look', { x: SAHAR.x, y: S.y(SAHAR) + 1.5, z: SAHAR.z }, { line });
    progress();
  }
  function startDawn() {
    tell(phrase('dunes.story.mended'));
    say('success', { x: SAHAR.x, y: S.y(SAHAR) + 1.5, z: SAHAR.z });
    const camel = life()?.camels?.[0]?.pos;
    dawn = { t: 0, camel: camel ? [{ x: camel.x, z: camel.z }, ...CAMEL_JOIN, ...EXIT.slice(2)] : null };
    progress();
    if (reduced) finishDawn();
  }
  /** Sahar and the camel are over the far dunes: the camp is quiet. */
  function finishDawn() {
    if (gone) return;
    gone = true;
    if (!carried) { carried = true; S.carryJar(); }
    S.sahar.visible = false;
    solids[0].r = solids[1].r = 0; // (Sahar and her jar are gone: nobody is left to walk into; the stone stays)
    life()?.lead(0, { x: EXIT[EXIT.length - 1].x, z: EXIT[EXIT.length - 1].z, yaw: 0, walking: false, hidden: true });
    tell(phrase('dunes.story.dawn'));
  }
  function stepDawn(/** @type {number} */ d) {
    if (!dawn || gone) return;
    dawn.t += d;
    const walkS = Math.max(0, dawn.t - DAWN_WALK_S) * CARAVAN_SPEED, total = pathLength([SAHAR, ...EXIT]);
    if (dawn.t >= DAWN_WALK_S) {
      if (!carried) { carried = true; S.carryJar(); }
      const p = along([SAHAR, ...EXIT], walkS);
      S.setSahar(p, p.yaw, true);
    }
    if (dawn.camel) {
      const cs = Math.max(0, dawn.t - DAWN_LAG_S) * CARAVAN_SPEED, p = along(dawn.camel, cs);
      life()?.lead(0, { x: p.x, z: p.z, yaw: p.yaw, walking: cs > 0 && !p.end });
    }
    if (walkS >= total - GONE_BEFORE_END) finishDawn();
  }
  /** the patch the offer was made for: the press digs it */
  function scratchNear() { scratch(near); }
  function scratch(/** @type {number} */ i) {
    if (digging || S.patches[i]?.dug) return;
    digging = { i, t: 0 };
    const p = S.patches[i];
    say('use', { x: p.x, y: S.y(p) + 0.3, z: p.z });
    progress();
  }
  function stepScratch(/** @type {number} */ d, /** @type {At} */ cat) {
    if (!digging) return;
    const p = S.patches[digging.i];
    if (dist(cat, p) > PATCHES.reach + 1.2 || board()?.riding) { digging = null; return; } // she walked off: the dig simply stops
    digging.t += d;
    if (Math.floor((digging.t - d) * 4) !== Math.floor(digging.t * 4)) S.sparkle({ x: p.x, y: S.y(p) + 0.25, z: p.z }, 0xe6c88e, 6);
    if (digging.t >= PATCHES.secs) {
      const i = digging.i;
      digging = null;
      S.dugPatch(i);
      say('success', { x: p.x, y: S.y(p) + 0.4, z: p.z }, { line: FINDS[(i + (board()?.found.length ?? 0)) % FINDS.length]() });
      S.sparkle({ x: p.x, y: S.y(p) + 0.5, z: p.z }, 0xfff2c0, 10);
    }
  }
  /** help, every NUDGE_S without progress: a line and a beam over what is wanted */
  function nudge() {
    idle = 0; nudges++;
    const f = facts(), cue = dunesCue(f);
    tell(beat === BEAT.MEND ? (f.held > 0 ? phrase('dunes.nudge.3b') : NUDGES[3]()) : NUDGES[beat]());
    S.beacon(cue?.goal ? { x: cue.goal.x, z: cue.goal.z } : null);
  }

  S.layPatches(spots);
  S.prints.visible = true;
  S.mendTo(0);
  S.look(0);
  tell(phrase('dunes.story.crack'));

  const live = {
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      const d = Math.min(Math.max(dt, 0), 0.25);
      const cat = { x: p.x, z: p.z };
      // the open spring is found by walking up to it; springs come in order
      const k = openSpring(springs);
      if (k >= 0 && dist(cat, SPRINGS[k]) <= FIND_R) foundSpring(k);
      if (beat === BEAT.MEND && !mended && jarMended(springs, given)) { mended = true; S.mendTo(PIECES); }
      const next = beatAfter(beat, { springs, mended });
      if (next !== beat) enter(next);
      // the sky follows the beats, never a clock
      const want = levelOf(beat), was = level;
      level = easeLevel(level, want, d, reduced);
      if (level !== was) S.look(level);
      if (!gone && dist(cat, SAHAR) < 10 && !dawn) S.faceSahar(cat, d);
      stepDawn(d);
      stepScratch(d, cat);
      S.update(d, p);
      if (!gone && !dawn && !digging) idle += d;
      if (!gone && !dawn && nudgeDue(idle)) nudge();
    },
    prompt(/** @type {At} */ p) {
      lastAct = null;
      if (board()?.riding || digging) return null;
      if (!gone && !dawn && dist(p, SAHAR) <= SAHAR_REACH) {
        if (held() > 0) lastAct = { text: held() > 1 ? phrase('dunes.prompt.gives') : phrase('dunes.prompt.give'), run: giveAll };
        else lastAct = { text: phrase('dunes.prompt.talk'), run: talk };
      } else {
        near = S.patches.findIndex((q) => !q.dug && dist(p, q) <= PATCHES.reach);
        if (near >= 0) lastAct = { text: phrase('dunes.prompt.scratch'), run: scratchNear };
      }
      return lastAct?.text ?? null;
    },
    interact() { const a = lastAct; lastAct = null; a?.run(); },
    meow() {}, // (calling: the help is the nudge's beam and lines; Sahar does not answer a call)
    cue: () => dunesCue(facts()),
    targets: () => { const c = dunesCue(facts()); return c?.goal ? [{ x: c.goal.x, z: c.goal.z, h: 1 }] : []; },
    dispose() {
      life()?.lead?.(0, null); // (the camel back to its own ways, shown)
      S.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, idle, told: beat === BEAT.DAWN }; }, // (the harness sees the end: the dawn line is said)
    get springs() { return springs; },
    get given() { return given; },
    get mended() { return mended; },
    get dawn() { return dawn ? { ...dawn } : null; },
    get gone() { return gone; },
    get digging() { return digging ? { ...digging } : null; },
    get idle() { return idle; },
    get nudges() { return nudges; },
    get level() { return level; },
    get patches() { return S.patches.map((q) => ({ x: q.x, z: q.z, dug: q.dug })); },
    get scene() { return S; },
  };
  running.now = live;
  return live;
}

export const story = { start };
