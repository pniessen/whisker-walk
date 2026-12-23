// CLOCKBEND'S STORY, "The Quiet Clock" (a lazy chunk on the place story host, docs/story-host.md; the design is section 7 of docs/superpowers/specs/2026-12-09-london-design.md; beats.js has the four beats).
// Tuppence the ginger tabby and the oldest raven never talk: they point, nod and flap, with a picture in a bubble (a clock, a key). No danger, no chase, no loss: a missed day costs nothing.
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk. Clockbend is on for everyone (?clockbend=0 turns it off; ?clockbend=1 still starts a solo walk: src/devworlds.js).
// The cast is the life's (src/world/clockbendlife.js: 'clockbend:tuppence', 'clockbend:raven0' by name in the scene); the story only reads where they stand, and swaps the oldest raven for its own while it flies.
// It cannot stall: 90 seconds with no step forward and the story takes the next one itself. No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, FLY_S, SWEEP_S, CHIME_GAP, RAINBOW_S, HELLO_REACH, RAVEN_REACH, HOOK_REACH, FIND_REACH, KEY_REACH, beatAfter, ramp, handAngles, flightAt } from './beats.js';
import { TUPPENCE_AT, RAVEN_AT, PERCH, FINDS, HOOK, HOOK_POST_R, HOOK_TOP, TOWER_FACE_Y } from './spots.js';
import { brassKey, chinaChip, button, keyHook, storyRaven, bubble, towerHands, rainbow } from './props.js';
import { clockbendCue } from './cue.js';
import { TOWER } from '../../world/clockbendplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const RAINBOW_AT = Object.freeze({ x: 14, z: -33 });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ camera?: { position: Pt }, audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const cam = walk.camera;
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const life = (/** @type {string} */ name) => host.scene.getObjectByName(`clockbend:${name}`) ?? null;

  // ---- the things in the world: the hook on its post (solid), the tower's covers and hands (the hands stand at five to four) -------------------------------------------------------------------------
  const hook = keyHook();
  hook.group.position.set(HOOK.x, gy(HOOK), HOOK.z);
  host.add(hook.group);
  host.addCollider({ x: HOOK.x, z: HOOK.z, r: HOOK_POST_R });
  const hands = towerHands(TOWER, TOWER_FACE_Y, TOWER.side);
  host.add(hands.group);
  hands.set(handAngles(0).minute, handAngles(0).hour);
  const bow = rainbow(RAINBOW_AT, 15);
  bow.show(0);
  host.add(bow.group);
  const bub = { group: /** @type {import('three').Object3D | null} */ (null), icon: /** @type {'clock' | 'key' | null} */ (null) };

  // ---- the story's state (in memory only) ------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.HELLO);
  let greeted = false, flown = false, keyTaken = false, hung = false, idle = 0, clock = 0;
  let flyT = -1, sweepT = -1, chimed = 0, chimeT = 0, bowT = -1, told = false;
  const lying = /** @type {Set<string>} */ (new Set()); // the finds still on the pebbles
  const raven = storyRaven();
  raven.group.visible = false;
  host.add(raven.group);
  const progress = () => { idle = 0; };
  const whereOf = (/** @type {string} */ name, /** @type {Pt} */ fallback) => { const o = life(name); return o ? { x: o.position.x, z: o.position.z } : fallback; };
  const setBubble = (/** @type {'clock' | 'key' | null} */ icon) => {
    if (bub.icon === icon) return;
    bub.group?.removeFromParent();
    bub.group = icon ? host.add(bubble(icon)) : null;
    bub.icon = icon;
  };

  // ---- beat 1: say hello to Tuppence -------------------------------------------------------------------------------------------------------------------------------------------------------------
  function hello() {
    greeted = true;
    progress();
    say('look', { x: TUPPENCE_AT.x, y: gy(TUPPENCE_AT) + 0.6, z: TUPPENCE_AT.z }, { line: phrase('clockbend.story.hello') });
  }

  // ---- beat 2: the oldest raven flies to the foreshore (the life's raven is hidden while the story's own is out) -------------------------------------------------------------------------------
  function sendRaven() {
    flyT = 0;
    progress();
    const o = life('raven0');
    if (o) o.visible = false;
    raven.group.visible = true;
    say('look', { x: RAVEN_AT.x, y: gy(RAVEN_AT) + 0.8, z: RAVEN_AT.z }, { line: phrase('clockbend.story.raven') });
  }
  function flyOn(/** @type {number} */ dt) {
    if (flyT < 0 || flown) return;
    flyT += dt;
    const k = ramp(flyT, FLY_S, reduced), p = flightAt(RAVEN_AT, PERCH, k);
    raven.group.position.set(p.x, gy(p) + p.lift, p.z);
    raven.group.rotation.y = Math.atan2(PERCH.x - RAVEN_AT.x, PERCH.z - RAVEN_AT.z);
    raven.flap(reduced || k >= 1 ? 0.2 : Math.sin(clock * 16) * 0.7);
    if (k >= 1) {
      flown = true;
      progress();
      layFinds();
      host.say(phrase('clockbend.story.landed'));
    }
  }

  // ---- beat 3: three shiny things on the pebbles; the key is the one that goes on -------------------------------------------------------------------------------------------------------------------------
  function layFinds() {
    /** @type {[string, string, () => import('three').Object3D][]} */
    const all = [['chip', 'a china chip', chinaChip], ['button', 'a button', button], ['key', 'a brass key', brassKey]];
    for (const [id, label, make] of all) if (host.addItem({ id, kind: 'ribbon', label, mesh: make(), x: FINDS[/** @type {'chip' | 'button' | 'key'} */ (id)].x, z: FINDS[/** @type {'chip' | 'button' | 'key'} */ (id)].z })) lying.add(id);
  }
  /** The two small finds are simply kept the moment she takes them; the key stays in her mouth for the hook. */
  function tidyFinds() {
    const held = host.holding();
    if (held === 'chip' || held === 'button') {
      host.removeItem(held);
      lying.delete(held);
      progress();
      say('take', { x: host.cat.position.x, y: host.cat.position.y + 0.5, z: host.cat.position.z });
      host.say(held === 'chip' ? phrase('clockbend.story.chip') : phrase('clockbend.story.button'));
    }
    if (held === 'key' && !keyTaken) {
      keyTaken = true;
      lying.delete('key');
      progress();
      walk.audio?.findChime?.();
      host.say(phrase('clockbend.story.key'));
    }
  }

  // ---- beat 4: hang the key; the hands move, the clock chimes its own little tune, a rainbow ---------------------------------------------------------------------------------------------------------
  function hang() {
    host.removeItem('key');
    hook.hang();
    hung = true;
    sweepT = 0;
    bowT = 0;
    chimeT = 0;
    progress();
    say('success', { x: HOOK.x, y: gy(HOOK) + HOOK_TOP, z: HOOK.z }, { line: phrase('clockbend.story.hook') });
  }

  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.HELLO) hello();
    else if (beat === BEAT.RAVEN) { if (flyT < 0) sendRaven(); }
    else if (beat === BEAT.KEY) { if (lying.has('key') && !host.holding()) host.hold('key'); }
    else if (beat === BEAT.HOOK) { if (host.holding() === 'key') hang(); else if (!host.holding()) host.hold('key'); }
  }

  // ---- what she is offered -------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.HELLO && dist(p, whereOf('tuppence', TUPPENCE_AT)) <= HELLO_REACH) return { text: phrase('clockbend.prompt.hello'), run: hello };
    if (beat === BEAT.RAVEN && flyT < 0 && dist(p, RAVEN_AT) <= RAVEN_REACH) return { text: phrase('clockbend.prompt.raven'), run: sendRaven };
    if (beat === BEAT.KEY && lying.has('key') && !host.holding() && dist(p, FINDS.key) <= KEY_REACH) return { text: phrase('clockbend.prompt.key'), run: () => { host.hold('key'); say('take', { x: FINDS.key.x, y: gy(FINDS.key) + 0.4, z: FINDS.key.z }); } };
    if (beat === BEAT.HOOK && host.holding() === 'key' && dist(p, HOOK) <= HOOK_REACH) return { text: phrase('clockbend.prompt.hook'), run: hang };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;

  host.say(phrase('clockbend.story.look'));
  setBubble('clock');
  const live = {
    targets: () => (beat === BEAT.HELLO ? [TUPPENCE_AT] : beat === BEAT.RAVEN ? [RAVEN_AT] : beat === BEAT.KEY ? [...lying].map((id) => FINDS[/** @type {'chip' | 'button' | 'key'} */ (id)]) : beat === BEAT.HOOK ? [HOOK] : []),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ _p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      flyOn(d);
      tidyFinds();
      if (sweepT >= 0 && sweepT < SWEEP_S) {
        sweepT += d;
        const a = handAngles(ramp(sweepT, SWEEP_S, reduced));
        hands.set(a.minute, a.hour);
        if (sweepT >= SWEEP_S) { chimeT = 0; host.say(phrase('clockbend.story.chime')); }
      } else if (sweepT >= SWEEP_S && chimed < 3) { // the clock's own tune: three notes of the walk's chime
        chimeT -= d;
        if (chimeT <= 0) { walk.audio?.chime?.(); chimed++; chimeT = CHIME_GAP; }
      }
      if (bowT >= 0 && bowT < RAINBOW_S) { bowT += d; bow.show(ramp(bowT, RAINBOW_S, reduced)); }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const next = beatAfter(beat, { greeted, flown, keyTaken, hung: hung && chimed >= 3 && bowT >= RAINBOW_S }); // (the chime and the rainbow are told before the end)
      if (next !== beat) {
        beat = next;
        idle = 0;
        if (beat === BEAT.TOLD) { told = true; walk.audio?.findChime?.(); host.say(phrase('clockbend.story.told')); }
      }
      // the bubble: a clock over Tuppence, then a key over the raven, then over the hook; face the cat
      const tup = whereOf('tuppence', TUPPENCE_AT);
      let at = { x: tup.x, y: gy(tup) + 1.1, z: tup.z };
      if (beat === BEAT.RAVEN || beat === BEAT.KEY) { setBubble('key'); at = flyT < 0 ? { x: RAVEN_AT.x, y: gy(RAVEN_AT) + 1.2, z: RAVEN_AT.z } : { x: raven.group.position.x, y: raven.group.position.y + 0.9, z: raven.group.position.z }; }
      else if (beat === BEAT.HOOK) { setBubble('key'); at = { x: HOOK.x, y: gy(HOOK) + HOOK_TOP + 0.7, z: HOOK.z }; }
      else if (beat === BEAT.TOLD) setBubble(null);
      if (bub.group) {
        bub.group.position.set(at.x, at.y + (reduced ? 0 : Math.sin(clock * 2) * 0.06), at.z);
        const eye = cam?.position ?? host.cat.position; // (face the walk's camera, else the cat)
        bub.group.rotation.y = Math.atan2(eye.x - at.x, eye.z - at.z);
      }
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; nobody here talks)
    cue: () => clockbendCue({ beat: hung ? BEAT.TOLD : beat, tuppence: whereOf('tuppence', TUPPENCE_AT), holding: host.holding(), lying: [...lying] }),
    dispose() {
      gone = true;
      const o = life('raven0');
      if (o) o.visible = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, greeted, flown, keyTaken, hung, idle, lying: [...lying], chimed, handsAt: sweepT, rainbow: bowT, ravenOut: raven.group.visible, told: told }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
