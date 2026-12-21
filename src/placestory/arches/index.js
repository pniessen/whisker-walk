// RAIN ON THE ROCKS (Arches' story, design section 5; a lazy chunk on the place story host, docs/story-host.md; behind ?arches=1 with the world). Nobody speaks: Rusk, a young bighorn lamb, points (her bubble: an arrow, a window,
// a cloud, a drop, the sun), hums and nods. The beats, in order, any pace, always ending well (the window can come first: it is a flag, not a lock):
//   1 Follow Rusk to the first fin's ramp    2 Cross to the far side of the fins (the wren starts to sing)    3 Look through the little window: the herd waits on a far ledge
//   4 Sit in the shade of the Balanced Rock: clouds gather, a short soft shower, the dishes fill, a rainbow    5 Sit by two filled pools (the herd walks down to drink)    6 Sit on the frame stone as the sun sets through the arch
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// The shower is soft and short and never floods (a thin sheet in dishes 0.15 m deep). It cannot stall: 90 seconds without a step forward and the story takes the next step itself. The cast is the life's
// (src/world/archeslife.js: Rusk and the herd walk their routes until the story sends them with life.story.place). No random number, no clock (the caller's dt). Reduced motion gives the end states (no streaks, the dishes full).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, HEAR, RAMP, RAMP_NEAR, FAR_SIDE, FAR_NEAR, WINDOW_LOOK, WINDOW_NEAR, ROCK_SHADE, ROCK_REACH, POOLS, POOL_REACH, DISHES, DRINK, FRAME_AT, FRAME_REACH, ARCH_MID, RUSK_FRAME, GLOW_S, WALK_MPS, BALANCED_AT, frameFit, cloudsAt, rainAt, fillAt, bowAt, rainOver, stepToward, beatAfter } from './beats.js';
import { shadeStone, clouds, rain, water, tinyLife, rainbow, sun, bubble } from './props.js';
import { archesCue } from './cue.js';
import { HERD } from '../../world/archeslifeplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ x: number, z: number, yaw: number, go?: boolean }} Hand */
/** @typedef {{ state?: () => { animals: { name: string, x: number, z: number }[] }, story?: { place(name: string, at: Hand | null): void } }} ArchesLife */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: ArchesLife }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const life = () => session.areaLife?.story ? session.areaLife : null;
  const ruskNow = () => session.areaLife?.state?.().animals.find((a) => a.name === 'rusk') ?? RAMP;

  // ---- the things in the world ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const stone = host.add(shadeStone());
  stone.position.set(ROCK_SHADE.x, gy(ROCK_SHADE), ROCK_SHADE.z);
  const sky = clouds();
  sky.group.position.set(BALANCED_AT.x + 2, gy(BALANCED_AT) + 15, BALANCED_AT.z);
  host.add(sky.group);
  const shower = rain();
  shower.group.position.set(BALANCED_AT.x + 1, gy(BALANCED_AT), BALANCED_AT.z);
  host.add(shower.group);
  const sheets = DISHES.map((d) => { const w = water(d.r); w.group.position.set(d.x, gy(d), d.z); host.add(w.group); return w; });
  const tiny = POOLS.map((p) => { const t = tinyLife(); t.group.position.set(p.x, gy(p), p.z); host.add(t.group); return t; });
  const bow = rainbow();
  bow.group.position.set(-19, gy({ x: -19, z: -36 }), -36);
  host.add(bow.group);
  const sunset = sun();
  sunset.group.position.set(ARCH_MID.x - 0.6, gy(ARCH_MID) + 3.3, ARCH_MID.z);
  host.add(sunset.group);
  const bub = bubble();
  host.add(bub.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.LAND);
  let idle = 0, clock = 0, chimed = 0, rainT = -1, glowT = -1;
  let arrived = false, fins = false, peeked = false, rained = false, framed = false;
  /** @type {number[]} */ const sat = [];
  /** @type {{ x: number, z: number }[]} */ let herd = HERD.map((h) => ({ x: h.x, z: h.z }));
  /** @type {Pt | null} */ let rusk = null;
  let herdGo = false, ruskGo = false;
  const progress = () => { idle = 0; };
  const poolSat = (/** @type {number} */ i) => sat.includes(i);

  function arrive() {
    if (arrived) return;
    arrived = true; progress();
    walk.audio?.chime?.();
    host.say(phrase('arches.story.ramp'));
  }
  function crossFins() {
    if (fins) return;
    fins = true; progress();
    walk.audio?.chime?.();
    walk.audio?.trill?.(0.4); // (the wren starts)
    host.say(phrase('arches.story.fins'));
  }
  function lookThrough() {
    if (peeked) return;
    peeked = true; progress();
    say('look', at(WINDOW_LOOK, 0.8), { line: phrase('arches.story.window') });
  }
  function sitInShade() {
    if (rainT >= 0) return;
    progress();
    rainT = reduced ? 1e6 : 0;
    say('accept', at(ROCK_SHADE, 0.6), { line: phrase('arches.story.sat') });
    if (reduced) paint();
  }
  let here = /** @type {Pt} */ ({ x: 0, z: 0 }); // (where she stood at the last prompt)
  /** The press at a pool: she sits by the nearest dish that is still new to her. */
  function sitByNearby() { const i = POOLS.findIndex((q, k) => !poolSat(k) && dist(here, q) <= POOL_REACH); if (i >= 0) sitByPool(i); }
  function sitByPool(/** @type {number} */ i) {
    if (poolSat(i)) return;
    sat.push(i); progress();
    say('look', at(POOLS[i], 0.3), { line: phrase('arches.story.pool') });
  }
  function sitOnFrame() {
    if (framed) return;
    framed = true; progress();
    glowT = reduced ? GLOW_S : 0;
    say('success', at(FRAME_AT, 0.8), { line: phrase('arches.story.told') });
    walk.audio?.findChime?.();
    sendRusk();
    paint();
  }

  // ---- the weather and the water (a pure function of the seconds since she sat) ---------------------------------------------------------------------------------------------------
  function paint() {
    const t = rainT;
    sky.show(t < 0 ? 0 : cloudsAt(t));
    shower.show(t < 0 ? 0 : reduced ? 0 : rainAt(t) / 0.6, t);
    const fill = t < 0 ? 0 : fillAt(t);
    for (const w of sheets) w.show(fill);
    tiny.forEach((x, i) => { x.show(fill >= 0.99 ? 1 : 0); x.drift(clock + i); });
    bow.show(t < 0 ? 0 : bowAt(t));
    sunset.show(glowT < 0 ? 0 : smooth(glowT / GLOW_S));
  }
  function afterRain() {
    if (rained) return;
    rained = true; progress();
    walk.audio?.findChime?.();
    host.say(phrase('arches.story.rain'));
    herdGo = true;
  }
  /** Sends the herd down to the water (and Rusk to the frame): they walk there, or stand there at once under reduced motion. */
  function sendRusk() { ruskGo = true; if (!rusk) { const r = ruskNow(); rusk = { x: r.x, z: r.z }; } }
  function moveCast(/** @type {number} */ dt) {
    const l = life();
    if (!l?.story) return;
    if (herdGo) {
      herd = herd.map((h, i) => { const s = reduced ? { ...DRINK[i], yaw: Math.PI / 2 } : stepToward(h, DRINK[i], WALK_MPS, dt); l.story?.place(`bighorn${i}`, { x: s.x, z: s.z, yaw: dist(s, DRINK[i]) < 0.05 ? -Math.PI / 2 : s.yaw, go: dist(s, DRINK[i]) >= 0.05 }); return { x: s.x, z: s.z }; });
    }
    if (ruskGo && rusk) {
      const s = reduced ? { ...RUSK_FRAME, yaw: Math.PI } : stepToward(rusk, RUSK_FRAME, WALK_MPS * 1.4, dt);
      const there = dist(s, RUSK_FRAME) < 0.05;
      l.story.place('rusk', { x: s.x, z: s.z, yaw: there ? Math.PI : s.yaw, go: !there });
      rusk = { x: s.x, z: s.z };
    }
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.WINDOW) host.say(phrase('arches.story.window'));
    else if (next === BEAT.WAIT) host.say(phrase('arches.story.wait'));
    else if (next === BEAT.POOLS) { host.say(phrase('arches.story.pools')); }
    else if (next === BEAT.FRAME) { host.say(phrase('arches.story.frame')); sendRusk(); }
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.LAND) arrive();
    else if (beat === BEAT.FINS) crossFins();
    else if (beat === BEAT.WINDOW) lookThrough();
    else if (beat === BEAT.WAIT) { if (rainT < 0) sitInShade(); else rainT = Math.max(rainT, 1e6); }
    else if (beat === BEAT.POOLS) { const i = POOLS.findIndex((_, k) => !poolSat(k)); if (i >= 0) sitByPool(i); }
    else if (beat === BEAT.FRAME) sitOnFrame();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (!peeked && (beat === BEAT.FINS || beat === BEAT.WINDOW) && dist(p, WINDOW_LOOK) <= WINDOW_NEAR) return { text: phrase('arches.prompt.window'), run: lookThrough };
    if (beat === BEAT.WAIT && rainT < 0 && dist(p, ROCK_SHADE) <= ROCK_REACH) return { text: phrase('arches.prompt.sit'), run: sitInShade };
    if (beat === BEAT.POOLS) {
      here = p;
      if (POOLS.some((q, k) => !poolSat(k) && dist(p, q) <= POOL_REACH)) return { text: phrase('arches.prompt.pool'), run: sitByNearby };
    }
    if (beat === BEAT.FRAME && !framed && dist(p, FRAME_AT) <= FRAME_REACH && frameFit(FRAME_AT) > 0) return { text: phrase('arches.prompt.frame'), run: sitOnFrame };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.LAND) return [RAMP];
    if (beat === BEAT.FINS) return [FAR_SIDE];
    if (beat === BEAT.WINDOW) return [WINDOW_LOOK];
    if (beat === BEAT.WAIT) return [ROCK_SHADE];
    if (beat === BEAT.POOLS) return POOLS.filter((_, k) => !poolSat(k));
    return beat === BEAT.FRAME ? [FRAME_AT] : [];
  };

  host.say(phrase('arches.story.look'));
  paint();
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      if (rainT >= 0) { rainT += d; paint(); if (!rained && rainOver(rainT)) afterRain(); }
      if (glowT >= 0 && glowT < GLOW_S) { glowT += d; paint(); }
      moveCast(d);
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = goals()[0];
      if (next && !chimed && dist(p, next) <= HEAR) { chimed = 1; if (beat === BEAT.WINDOW) walk.audio?.trill?.(0.3); else walk.audio?.chime?.(); }
      if (beat === BEAT.LAND && !arrived && dist(p, RAMP) <= RAMP_NEAR) arrive();
      if (beat === BEAT.FINS && !fins && dist(p, FAR_SIDE) <= FAR_NEAR) crossFins();
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { arrived, fins, peeked, rained, pools: sat.length, framed });
      if (after !== beat) enter(after);
      // Rusk's bubble floats over what she points at
      const g = goals()[0];
      const icon = beat === BEAT.LAND || beat === BEAT.FINS ? 'arrow' : beat === BEAT.WINDOW ? 'window' : beat === BEAT.WAIT ? 'cloud' : beat === BEAT.POOLS ? 'drop' : beat === BEAT.FRAME ? 'sun' : null;
      const where = g ? at(g, 2.1) : at(ruskNow(), 1.6);
      bub.show(icon);
      bub.group.position.set(where.x, where.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), where.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Rusk only points)
    cue: () => archesCue({ beat, rusk: ruskNow(), sat }),
    dispose() { gone = true; life()?.story?.place('rusk', null); for (let i = 0; i < 3; i++) life()?.story?.place(`bighorn${i}`, null); if (running.now === live) running.now = null; },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, arrived, fins, peeked, rained, pools: sat.length, framed, idle, rainT }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
