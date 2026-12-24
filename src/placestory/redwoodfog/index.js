// THE RANGER'S LANTERN (Redwood Fog's story, design 2026-12-10 section 6; a lazy chunk on the place story host, docs/story-host.md; behind ?redwoodfog=1 with the world). Nobody speaks and no ranger is shown: the little jay hops,
// points and sings (a bubble: a trail, a slug, a lantern, a door). Five beats, any pace, always ending well (beats.js has them):
//   1 The Jay      it waits by the creek landing and flutters up the trail a stretch at a time, waiting when she falls behind (never faster than a walk)
//   2 The Slugs    a glow shows the next of three banana slugs in the fern meadow; coming near each is a find, nothing is dug
//   3 The Lantern  it lies in a hollow of the roots (a glow, a Twinkle): the walk's own pick-up
//   4 The Hook     she carries it along the trail and over the footbridge to the empty hook by the cabin door: no spill, no timer
//   5 The Door     the lantern glows, the fog turns golden for a minute, the jay sings; at the tree with the little green door, the door opens by itself (a tiny lit room, not a place)
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself (the jay hops on, a slug slides up, the jay hangs the lantern, a breeze opens the door). No random number, no clock (the caller's dt).
// Reduced motion gives the end states (the jay jumps from stop to stop, the door is open at once, no pulse, and the fog keeps its colour).
import * as THREE from 'three';
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, JAY_SPEED, JAY_FLY, JAY_WAIT_R, GLINT_S, SLUG_GLINT_R, JAY_FAR, JAY_BACK, GOLD_S, REACH, JAY_ROUTE, SLUGS, LANTERN_AT, HOOK_AT, HOOK_STAND, JAY_PORCH, DOOR_AT, DOOR_FACE, JAY_DOOR, beatAfter } from './beats.js';
import { jay as makeJay, lantern as makeLantern, halo, doorway, bubble } from './props.js';
import { coop } from '../../coopseam.js';
import { lightColumn, placeColumn } from '../lightcolumn.js';
import { redwoodfogCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const GOLD = new THREE.Color(0xf6d890);
const FADE_S = 4; // seconds the fog takes to turn golden, and again to come back
const CAM_CLEAR = 6; // metres the drawn jay keeps from the walk's camera (it filled a corner of the view when the camera swung past it)

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ camera?: { position: Pt }, audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const fog = host.scene.fog instanceof THREE.Fog ? host.scene.fog : null;
  const fogWas = fog ? fog.color.clone() : null;

  // ---- the things she finds in the world ------------------------------------------------------------------------------------------------------------------------------------------------------------
  const jay = host.add(makeJay());
  const bub = bubble();
  host.add(bub.group);
  const slugGlow = host.add(halo(1.1, 0xf3e27a)); // (play-fix 17: big and bright, seen over the ferns)
  const lanternGlow = host.add(halo(0.6));
  lanternGlow.position.set(LANTERN_AT.x, gy(LANTERN_AT) + 0.4, LANTERN_AT.z);
  lanternGlow.visible = false;
  const hookGlow = host.add(halo(1.2)); // (play-fix 17: seen down the trail from the roots)
  hookGlow.position.set(HOOK_AT.x, gy(HOOK_AT) + 1.4, HOOK_AT.z);
  hookGlow.visible = false;
  const doorGlow = host.add(halo(0.7));
  doorGlow.position.set(DOOR_AT.x, gy(DOOR_AT) + 0.7, DOOR_AT.z);
  doorGlow.visible = false;
  const door = host.add(doorway());
  const column = host.add(lightColumn('redwoodfog-story', 0xfff1c0));
  door.position.set(DOOR_AT.x, gy(DOOR_AT) + 0.6, DOOR_AT.z);
  door.rotation.y = DOOR_FACE;
  door.visible = false;
  /** @type {import('three').Object3D | null} */ let hung = null;

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.JAY);
  let wp = 1, jayDone = false, slugs = 0, taken = false, hungOn = false, opened = false, gone = false;
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ q, color = 0xf3e27a, n = 8) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(q, color, n); };
  let glintT = 0;
  let idle = 0, clock = 0, best = Infinity, goldT = -1, openT = -1;
  const jayAt = { x: JAY_ROUTE[0].x, z: JAY_ROUTE[0].z, y: 0.9, flying: false };
  const seen = { x: jayAt.x, y: jayAt.y, z: jayAt.z }; // where the jay is drawn: its spot, pushed out of the camera's way when the camera comes too close
  /** @type {Pt | null} */ let dest = null; // the jay flies on to wait somewhere new (not leading)
  let lastHeld = { x: LANTERN_AT.x, z: LANTERN_AT.z };
  const progress = () => { idle = 0; };
  /** She is getting nearer the goal: any new best of three metres is a step forward (a long carry never counts as idle). */
  const nearer = (/** @type {Pt} */ p, /** @type {Pt} */ goal) => { const d = dist(p, goal); if (d < best - 3) { best = d; progress(); } };

  // ---- the jay: it leads (beat 1) or flies on to wait (a new place) ------------------------------------------------------------------------------------------------------------------------------------
  function moveJay(/** @type {number} */ d, /** @type {Pt} */ cat1) {
    jayAt.flying = false;
    const mate = coop.secondPos?.();
    const p = mate && dist(mate, jayAt) < dist(cat1, jayAt) ? mate : cat1; // (the nearer of the two cats leads it: either player's cat counts)
    if (!dest && beat === BEAT.JAY && !jayDone && dist(p, jayAt) > JAY_FAR) { // she has wandered off: the jay flies back to her, calls, and leads again
      const gap = dist(p, jayAt);
      dest = { x: p.x + ((jayAt.x - p.x) / gap) * JAY_BACK, z: p.z + ((jayAt.z - p.z) / gap) * JAY_BACK };
      walk.audio?.trill?.(1);
      host.say(phrase('redwoodfog.story.jaycall'));
    }
    if (dest) {
      const gap = dist(jayAt, dest);
      if (reduced || gap <= JAY_FLY * d) { jayAt.x = dest.x; jayAt.z = dest.z; dest = null; }
      else { jayAt.x += ((dest.x - jayAt.x) / gap) * JAY_FLY * d; jayAt.z += ((dest.z - jayAt.z) / gap) * JAY_FLY * d; jayAt.flying = true; }
    } else if (beat === BEAT.JAY && !jayDone && dist(p, jayAt) <= JAY_WAIT_R) {
      const to = JAY_ROUTE[wp], gap = dist(jayAt, to);
      if (reduced || gap <= JAY_SPEED * d) { jayAt.x = to.x; jayAt.z = to.z; wp++; progress(); if (wp >= JAY_ROUTE.length) { jayDone = true; wp = JAY_ROUTE.length - 1; } }
      else { jayAt.x += ((to.x - jayAt.x) / gap) * JAY_SPEED * d; jayAt.z += ((to.z - jayAt.z) / gap) * JAY_SPEED * d; jayAt.flying = true; progress(); }
    }
    const rest = gy(jayAt) + 0.9;
    jayAt.y = rest + (jayAt.flying && !reduced ? 0.5 + 0.3 * Math.sin(clock * 9) : reduced ? 0 : Math.max(0, Math.sin(clock * 5.5)) ** 6 * 0.1);
    const eye = walk.camera?.position, ex = eye ? jayAt.x - eye.x : 0, ez = eye ? jayAt.z - eye.z : 0, near = Math.hypot(ex, ez), push = eye && near < CAM_CLEAR ? CAM_CLEAR / Math.max(near, 0.01) : 1;
    seen.x = eye ? eye.x + ex * push : jayAt.x; seen.z = eye ? eye.z + ez * push : jayAt.z; seen.y = jayAt.y; // (drawn clear of the camera, never filling the view; where it waits in the story is unchanged)
    jay.position.set(seen.x, seen.y, seen.z);
    const face = dest ?? (beat === BEAT.JAY && !jayDone && dist(p, jayAt) <= JAY_WAIT_R ? JAY_ROUTE[wp] : p); // (waiting: turned to her)
    jay.rotation.y = Math.atan2(face.x - seen.x, face.z - seen.z);
  }

  // ---- the beats ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function hang(/** @type {boolean} */ byJay) {
    host.removeItem('lantern');
    hung = host.add(makeLantern(true));
    hung.position.set(HOOK_AT.x, gy(HOOK_AT) + 1.38, HOOK_AT.z);
    hungOn = true;
    goldT = reduced ? FADE_S : 0;
    progress();
    walk.audio?.chime?.();
    walk.audio?.trill?.(1);
    say('give', { x: HOOK_AT.x, y: 1.6, z: HOOK_AT.z });
    host.say(phrase(byJay ? 'redwoodfog.story.gust' : 'redwoodfog.story.hung'));
  }
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    best = Infinity;
    if (next === BEAT.SLUGS) host.say(phrase('redwoodfog.story.meadow'));
    else if (next === BEAT.LANTERN) {
      host.addItem({ id: 'lantern', kind: 'ribbon', label: phrase('redwoodfog.item.lantern'), mesh: makeLantern(false), x: LANTERN_AT.x, z: LANTERN_AT.z });
      host.say(phrase('redwoodfog.story.slugs'));
    } else if (next === BEAT.CARRY) { dest = { x: JAY_PORCH.x, z: JAY_PORCH.z }; host.say(phrase('redwoodfog.story.carry')); }
    else if (next === BEAT.DOOR) { dest = { x: JAY_DOOR.x, z: JAY_DOOR.z }; door.visible = true; host.say(phrase('redwoodfog.story.door')); }
    else if (next === BEAT.TOLD) { openT = reduced ? 1.5 : 0; walk.audio?.findChime?.(); walk.audio?.trill?.(1); say('success', at(DOOR_AT, 0.8)); host.say(phrase('redwoodfog.story.open')); host.say(phrase('redwoodfog.story.told')); }
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.JAY) { jayAt.x = JAY_ROUTE[JAY_ROUTE.length - 1].x; jayAt.z = JAY_ROUTE[JAY_ROUTE.length - 1].z; jayDone = true; dest = null; host.say(phrase('redwoodfog.story.jaynudge')); }
    else if (beat === BEAT.SLUGS) { slugs++; say('look', at(SLUGS[slugs - 1], 0.3)); host.say(phrase('redwoodfog.story.slugnudge')); best = Infinity; }
    else if (beat === BEAT.LANTERN) { host.hold('lantern'); taken = true; host.say(phrase('redwoodfog.story.lanternnudge')); }
    else if (beat === BEAT.CARRY) hang(true);
    else if (beat === BEAT.DOOR) opened = true;
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.CARRY && host.holding() === 'lantern' && dist(p, HOOK_AT) <= REACH.hook) return { text: phrase('redwoodfog.prompt.hang'), run: () => hang(false) };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  // ---- drawing (every frame) ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function draw() {
    const held = host.holding();
    slugGlow.visible = beat === BEAT.SLUGS && slugs < SLUGS.length;
    if (slugGlow.visible) slugGlow.position.set(SLUGS[slugs].x, gy(SLUGS[slugs]) + 0.3, SLUGS[slugs].z);
    lanternGlow.visible = beat === BEAT.LANTERN || (beat === BEAT.CARRY && held !== 'lantern');
    if (lanternGlow.visible && beat === BEAT.CARRY) lanternGlow.position.set(lastHeld.x, gy(lastHeld) + 0.4, lastHeld.z);
    hookGlow.visible = beat === BEAT.CARRY && held === 'lantern';
    doorGlow.visible = beat === BEAT.DOOR;
    for (const h of [slugGlow, lanternGlow, hookGlow, doorGlow]) if (h.visible) h.pulse(clock, reduced);
    if (openT >= 0) door.open(Math.min(1, openT / 1.5));
    /** @type {'trail' | 'slug' | 'lantern' | 'door' | null} */ let icon = null;
    if (!gone) icon = beat === BEAT.JAY ? 'trail' : beat === BEAT.SLUGS ? 'slug' : beat === BEAT.LANTERN || beat === BEAT.CARRY ? 'lantern' : beat === BEAT.DOOR ? 'door' : null;
    bub.show(icon);
    bub.group.position.set(seen.x, seen.y + 0.95 + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), seen.z);
  }
  /** The fog turns golden for a minute once the lantern is hung (a nudge of its colour, still bright), and comes back. */
  function goldFog(/** @type {number} */ d) {
    if (goldT < 0 || !fog || !fogWas || reduced) return;
    goldT += d;
    const k = Math.min(1, goldT / FADE_S) * Math.min(1, Math.max(0, (GOLD_S + FADE_S - goldT) / FADE_S));
    fog.color.copy(fogWas).lerp(GOLD, 0.7 * k);
    if (goldT >= GOLD_S + FADE_S) goldT = -1;
  }

  host.say(phrase('redwoodfog.story.look'));
  const live = {
    targets: () => (beat === BEAT.JAY ? [jayAt] : beat === BEAT.SLUGS ? [SLUGS[Math.min(slugs, SLUGS.length - 1)]] : beat === BEAT.LANTERN ? [LANTERN_AT] : beat === BEAT.CARRY ? [host.holding() === 'lantern' ? HOOK_STAND : lastHeld] : beat === BEAT.DOOR ? [DOOR_AT] : []).map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      if (host.holding() === 'lantern') lastHeld = { x: p.x, z: p.z };
      if (beat === BEAT.SLUGS && slugs < SLUGS.length && dist(p, SLUGS[slugs]) <= REACH.slug) {
        const s = SLUGS[slugs++];
        best = Infinity;
        progress();
        walk.audio?.findChime?.();
        say('look', at(s, 0.3));
        if (slugs < SLUGS.length) host.say(phrase('redwoodfog.story.slug'));
      }
      // (the slugs are a few metres apart: only a find is a step forward, so a newcomer circling in the ferns has the nudge after NUDGE_S, play-fix 17)
      if (beat === BEAT.LANTERN) { nearer(p, LANTERN_AT); if (host.holding() === 'lantern') { taken = true; progress(); } }
      if (beat === BEAT.CARRY && host.holding() === 'lantern') nearer(p, HOOK_STAND);
      if (beat === BEAT.DOOR) { nearer(p, DOOR_AT); if (dist(p, DOOR_AT) <= REACH.door) opened = true; }
      if (openT >= 0 && openT < 1.5) openT += d;
      moveJay(d, p);
      // the jay waits in sight (a glint on it, turned to her) until she is near, and a banana slug glints when she is near it
      glintT += d;
      if (!reduced && glintT >= GLINT_S) {
        glintT = 0;
        if (beat === BEAT.JAY && !jayDone && dist(p, jayAt) > JAY_WAIT_R) sparkle(at(jayAt, 0.6), 0xf3e27a, 6);
        if (beat === BEAT.SLUGS && slugs < SLUGS.length && dist(p, SLUGS[slugs]) <= SLUG_GLINT_R) sparkle(at(SLUGS[slugs], 0.3), 0xf3e27a, 6);
      }
      goldFog(d);
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const next = beatAfter(beat, { jayDone, slugs, taken, hung: hungOn, opened });
      if (next !== beat) enter(next);
      draw();
      const g = live.targets()[0] ?? null; // (play-fix 17: a tall light over the next place, seen through the fog)
      placeColumn(column, host.marks ? null : g, g ? gy(g) : 0, p); // (with the cue marks here, their light stands on the thing: goalmark.js)
    },
    prompt(/** @type {Pt} */ p) { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the jay only hops and points)
    cue: () => redwoodfogCue({ beat, holding: host.holding(), jay: jayAt, wp, slugs, lastHeld, next: jayDone ? null : JAY_ROUTE[wp] }),
    dispose() {
      gone = true;
      if (fog && fogWas) fog.color.copy(fogWas);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, wp, jayDone, slugs, taken, hung: hungOn, opened, idle, jay: { x: jayAt.x, z: jayAt.z }, gold: goldT, door: openT }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
