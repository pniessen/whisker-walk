// THE CANYON LAMP HAS GONE OUT (Rock Canyon's story, design section 8; a lazy chunk on the place story host, docs/story-host.md; on for everyone, ?canyon=0 turns it off). Nobody speaks: the fox kit points (its bubble: a drop, a note, a jar, a flame),
// the stones hum, the lamp glows. The four jobs' order is the story's order, and any order of doing still ends well:
//   1 Follow the water  three glints along the channel, then the cistern's rim stone: the cistern brims      2 Echo the door  three stones hum a tune, she touches them back; the lamp bowl by the hall door glows
//   3 Carry the jar     the clay jar from the potter's shelf, up the stair, set down on the terrace         4 Light the lamp  one press at the lamp wall (alone: no friend is ever waited for)
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself. The kit is the life's (src/world/canyonlife.js); the story only reads where it is. No random number of its own, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, GLINTS, NUDGE_S, SHOW_AGAIN_S, SHOW_R, BRIM_S, LIGHT_S, PITCH, orderFrom, touch, shownAt, showLength, beatAfter } from './rules.js';
import { GLINT_SPOTS, GLINT_R, RIM, RIM_REACH, STONE_SPOTS, STONE_REACH, DOOR, SHELF, SHELF_R, JAR_SPOT, JAR_DOWN, JAR_REACH, LAMP, LAMP_REACH } from './spots.js';
import { glint, stoneGlow, bowl, jar, shelf as makeShelf, brim, lampFlame, bubble } from './props.js';
import { lightColumn, placeColumn } from '../lightcolumn.js';
import { canyonCue } from './cue.js';
import { CISTERN, TERRACE } from '../../world/rockcanyonplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.WATER]: 'drop', [BEAT.ECHO]: 'note', [BEAT.JAR]: 'jar', [BEAT.LAMP]: 'flame', [BEAT.TOLD]: null });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: { state?: () => { kit?: Pt } } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const kitAt = () => session.areaLife?.state?.().kit ?? SHELF;

  // ---- the things she finds in the world: the potter's shelf (solid), the glints, the glows on the pads, the bowl, the cistern's water, the lamp's flame, the kit's bubble --------------------------------------
  const shelf = host.add(makeShelf());
  shelf.position.set(SHELF.x, gy(SHELF), SHELF.z);
  host.addCollider({ x: SHELF.x, z: SHELF.z, r: SHELF_R });
  const glints = GLINT_SPOTS.map((p) => { const g = glint(); g.group.position.set(p.x, gy(p), p.z); host.add(g.group); return g; });
  const glows = STONE_SPOTS.map((p) => { const s = stoneGlow(); s.group.position.set(p.x, gy(p), p.z); host.add(s.group); return s; });
  const doorBowl = bowl();
  doorBowl.group.position.set(DOOR.x, gy(DOOR), DOOR.z);
  host.add(doorBowl.group);
  const water = brim(CISTERN.r);
  water.mesh.position.set(CISTERN.x, TERRACE_Y() + 0.58, CISTERN.z);
  host.add(water.mesh);
  const lamp = lampFlame();
  lamp.group.position.set(24.85, TERRACE_Y(), LAMP.z);
  lamp.group.rotation.y = -Math.PI / 2; // (the wall's own frame: out of the wall is -x)
  host.add(lamp.group);
  const bub = bubble();
  host.add(bub.group);
  function TERRACE_Y() { return gy({ x: TERRACE.minX + 1, z: TERRACE.minZ + 1 }); }
  const jarDown = host.add(jar());
  const column = host.add(lightColumn('canyon-story', 0xffe8c4));
  jarDown.position.set(JAR_DOWN.x, gy(JAR_DOWN), JAR_DOWN.z);
  jarDown.visible = false;

  // ---- the story's state (in memory only) ------------------------------------------------------------------------------------------------------------------------------------------------------
  const order = orderFrom(() => host.rng());
  let beat = /** @type {number} */ (BEAT.WATER);
  let idle = 0, clock = 0, brimT = -1, litT = -1, rimmed = false, door = false, jarred = false, lit = false, jarOut = false, got = 0, told = -1, heldJar = false;
  let showT = -1, wait = SHOW_AGAIN_S, lastShown = -1, tuneSaid = false, atStones = false, wasAt = false; // (atStones: the cat is where the tune shows, so the card says it waits)
  const woken = glints.map(() => false);
  const progress = () => { idle = 0; };

  // ---- stage 1: the glints and the cistern ---------------------------------------------------------------------------------------------------------------------------------------------------------
  function wake(/** @type {number} */ i, /** @type {string | null} */ line) {
    if (woken[i]) return;
    woken[i] = true;
    glints[i].wake();
    progress();
    say('look', at(GLINT_SPOTS[i], 0.3), line ? { line } : {});
    if (woken.every(Boolean)) host.say(phrase('canyon.story.rim'));
  }
  function touchRim() {
    if (brimT >= 0) return;
    brimT = 0;
    progress();
    say('use', at(RIM, 1));
    host.say(phrase('canyon.story.rim'));
  }

  // ---- stage 2: the stones ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const showing = () => showT >= 0 && showT < showLength(order) + 0.4;
  function answerStone(/** @type {number} */ i) {
    const r = touch(order, got, i);
    const p = STONE_SPOTS[i];
    if (r.kind === 'wrong') { // (play-fix 17: the stones already right stay right, and a wrong touch is not a step forward, so the nudge still comes)
      say('notyet', at(p, 0.5), { line: phrase('canyon.story.dim') });
      wait = SHOW_AGAIN_S - 1.5; // (the tune shows again soon)
      return;
    }
    got = r.got;
    progress();
    wait = 0; // (a right touch: the tune waits its full time again before it shows once more)
    walk.audio?.trill?.(PITCH[i]);
    say('use', at(p, 0.5), { line: phrase('canyon.story.stone') });
    if (r.done) { door = true; doorBowl.light(true); walk.audio?.findChime?.(); host.say(phrase('canyon.story.door')); }
  }
  const nearStone = (/** @type {Pt} */ p) => STONE_SPOTS.findIndex((s) => dist(p, s) <= STONE_REACH);

  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.WATER) { const i = woken.indexOf(false); if (i >= 0) wake(i, null); else touchRim(); }
    else if (beat === BEAT.ECHO) answerStone(order[got]);
    else if (beat === BEAT.JAR) { if (jarOut || host.holding() === 'jar') host.removeItem('jar'); jarOut = false; answerJar(); }
    else if (beat === BEAT.LAMP) lightLamp();
  }
  function answerJar() { jarDown.visible = true; jarred = true; progress(); say('give', at(JAR_DOWN, 0.9), { line: phrase('canyon.story.jarDown') }); }
  function lightLamp() { if (litT >= 0) return; litT = 0; progress(); say('success', at(LAMP, 1.5)); }

  // ---- the beats -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.ECHO) { wait = SHOW_AGAIN_S; host.say(phrase('canyon.story.brim')); }
    else if (next === BEAT.JAR) {
      if (host.addItem({ id: 'jar', kind: 'ribbon', label: 'a clay jar', mesh: jar(), x: JAR_SPOT.x, z: JAR_SPOT.z })) jarOut = true;
    } else if (next === BEAT.TOLD) { told = 0; walk.audio?.findChime?.(); host.say(phrase('canyon.story.postcard')); }
  }
  function tune(/** @type {number} */ d, /** @type {Pt} */ p) {
    if (beat !== BEAT.ECHO || door) return;
    if (showT >= 0) {
      showT += d;
      const on = shownAt(order, showT);
      if (on !== lastShown) { lastShown = on; if (on >= 0) walk.audio?.trill?.(PITCH[on]); }
      if (showT >= showLength(order) + 0.4) { showT = -1; wait = 0; lastShown = -1; }
    } else if ((atStones = dist(p, STONE_SPOTS[1]) <= SHOW_R && p.z <= TERRACE.maxZ)) { // (story-findable 3: only up on the terrace; from the stair foot she could not see them)
      wait += d;
      if (wait >= SHOW_AGAIN_S) { showT = 0; if (!tuneSaid) { tuneSaid = true; host.say(phrase('canyon.story.tune')); } }
    }
    glows.forEach((g, i) => {
      const on = showT >= 0 && shownAt(order, showT) === i;
      const kept = showT < 0 && order.slice(0, got).includes(i);
      g.show(on ? 1 : kept ? 0.6 : 0.2); // (a faint glow on every stone still to touch, so she sees all three from the stair head)
    });
  }

  // ---- what she is offered ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const held = host.holding();
    if (beat === BEAT.WATER && brimT < 0 && woken.every(Boolean) && dist(p, RIM) <= RIM_REACH) return { text: phrase('canyon.prompt.rim'), run: touchRim };
    if (beat === BEAT.ECHO && !door && !showing()) { const i = nearStone(p); if (i >= 0) return { text: phrase('canyon.prompt.stone'), run() { answerStone(i); } }; }
    if (beat === BEAT.JAR && held === 'jar' && dist(p, JAR_DOWN) <= JAR_REACH) return { text: phrase('canyon.prompt.jar'), run() { host.removeItem('jar'); jarOut = false; answerJar(); } };
    if (beat === BEAT.LAMP && litT < 0 && dist(p, LAMP) <= LAMP_REACH) return { text: phrase('canyon.prompt.lamp'), run: lightLamp };
    return null;
  }
  let gone = false;
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  const goals = () => {
    if (beat === BEAT.WATER) return woken.every(Boolean) ? [RIM] : GLINT_SPOTS.filter((_, i) => !woken[i]);
    if (beat === BEAT.ECHO) return [...STONE_SPOTS];
    if (beat === BEAT.JAR) return [holdingJar() ? JAR_DOWN : JAR_SPOT];
    return beat === BEAT.LAMP ? [LAMP] : [];
  };
  const holdingJar = () => host.holding() === 'jar';

  host.say(phrase('canyon.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      if (beat === BEAT.WATER) {
        glints.forEach((g, i) => { if (!woken[i]) { g.pulse(clock + i, reduced); if (dist(p, GLINT_SPOTS[i]) <= GLINT_R) wake(i, woken.filter(Boolean).length === 0 ? phrase('canyon.story.glint') : null); } });
      }
      if (brimT >= 0 && !rimmed) { brimT += d; water.rise(reduced ? 1 : brimT / BRIM_S); if (brimT >= BRIM_S) { rimmed = true; water.rise(1); } }
      tune(d, p);
      if (litT >= 0 && !lit) { litT += d; lamp.grow(reduced ? 1 : Math.min(1, litT / LIGHT_S)); if (litT >= LIGHT_S) { lit = true; lamp.grow(1); host.say(phrase('canyon.story.lamp')); } }
      if (told >= 0) { told += d; if (told >= 4 && told - d < 4) host.say(phrase('canyon.story.lookfor')); }
      if ((holdingJar() !== heldJar && (heldJar = !heldJar)) || (atStones !== wasAt && (wasAt = atStones))) idle = 0; // (story-findable 3: picking up the jar, and coming back up to the stones, are steps; the search's idle time fired the nudge)
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const next = beatAfter(beat, { rimmed, door, jarred, lit });
      if (next !== beat) enter(next);
      // the kit's bubble floats over its head, showing what it points at
      const k = kitAt(), icon = ICON[/** @type {keyof typeof ICON} */ (beat)];
      bub.show(icon);
      bub.group.position.set(k.x, gy(k) + 1.0 + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), k.z);
      const near = goals().reduce((/** @type {Pt | null} */ a, g) => (!a || dist(p, g) < dist(p, a) ? g : a), null); // (play-fix 17: the light over the nearest place wanted)
      placeColumn(column, host.marks ? null : near, near ? gy(near) : 0, p, beat === BEAT.ECHO ? 7 : 5); // (with the cue marks here, their light stands on the thing: goalmark.js)
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the kit only points)
    cue: () => canyonCue({ beat, kit: kitAt(), holding: host.holding(), woken, got, next: order[Math.min(got, order.length - 1)], jarOut, showing: showing(), glow: showing() ? shownAt(order, showT) : -1, near: atStones }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get order() { return order; },
    get state() { return { beat, woken: [...woken], got, door, rimmed, jarred, lit, jarOut, idle, showing: showing(), told: told >= 0 }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
