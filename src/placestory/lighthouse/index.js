// PEBBLE ON GULL ROCK (Lighthouse Point; docs/story-host.md is the host). A lazy chunk on the place story host.
// Biscuit's kitten is out on Gull Rock and the keeper's old basket line has snapped. She finds the one rope that reaches and
// holds, carries it across the long gap and hooks it up, fetches Pebble's blanket, and hauls Pebble home in the basket.
//
// It comes once, on a walk alone, after she has brought Pebble home twice, when she has Long Leap or its trial is ready.
// Without Long Leap it rests (Pebble is home next walk) after a failed course try or three such walks, and comes back for
// good once she holds the skill. Saved: only state.placeStories.lighthouse:
//   step    1 she has seen Pebble, 2 the line is up, 3 done
//   flags   bits 0..2: walks without Long Leap, counted 1, 3, 7 (they only turn on, so two devices keep the larger)
//   slot 0  1 while this walk is a chapter walk (a walk picked up again is the same walk)
import { hasSkill, trialReady } from '../../skills.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { TOP, NEAR_POST, FAR_POST, PEBBLE_AT, PORCH, LIP, BLANKET_AT, RIGHT, TAKE_R, NEAR_R, FAR_R, SEEN_R, OFFER_WAIT, PULLS } from './spots.js';
import { buildThings, blanket } from './things.js';
import { createRopes } from './ropes.js';
import { createRescue } from './rescue.js';
import { pebbleCue } from './cue.js';
import { cuesOn } from '../../cues.js';

const LEAP = 'long-leap';
// (host.addItem names a story's items story-<place>-<id>)
export const WALKS = 3; // chapter walks without Long Leap before it rests
const WAITS = Object.freeze([0, 1, 3, 7]);
export const waitsOf = (/** @type {number} */ flags) => (flags & 4 ? 3 : flags & 2 ? 2 : flags & 1 ? 1 : 0);

// Whether the chapter is on this walk. `again`: a walk picked up again that was a chapter walk (it was counted already).
/** @param {import('../../types/save.js').State} state @param {{ done: number, flags: number }} rec @param {boolean} again */
export function chapterDue(state, rec, again = false) {
  if (rec.done || !((state.journal?.lhjobkitten ?? 0) >= 2)) return false;
  return hasSkill(state, LEAP) || (trialReady(state, LEAP) && (again || waitsOf(rec.flags) < WALKS));
}

/** @typedef {{ mother: import('three').Object3D, kitten: import('three').Object3D }} Cats */
/** @typedef {{ takeOver(): Cats, release(home: boolean): void, storyTrail(from: { x: number, z: number }, to: { x: number, z: number }): import('three').Object3D | null }} KeeperCats */
/** @typedef {{ player?: { halt?(): void } | null, audio?: { meow?(v: number, p: number, voice: object, kind: string): void, purr?(s: number): void, creak?(v: number): void, chime?(): void, waterSplash?(k: string): void } | null }} Walk */
/** @typedef {{ job?: { active?: boolean, done?: boolean, over?: boolean } | null, carry?: import('../../types/placestory.js').StorySession['carry'], areaLife?: { cats?: KeeperCats } | null, trialStory?: { holdOffer(): boolean, failed(): void } | null }} Sess */

const near = (/** @type {{ x: number, y: number, z: number }} */ p, /** @type {{ x: number, z: number }} */ s, /** @type {number} */ r) => Math.abs(p.y - TOP) < 1 && Math.hypot(p.x - s.x, p.z - s.z) < r;

const soundsOf = (/** @type {Walk['audio']} */ audio) => (/** @type {string} */ name) => {
  if (name === 'mew') audio?.meow?.(0.55, 1.5, {}, 'mew');
  else if (name === 'purr') audio?.purr?.(1.4);
  else if (name === 'creak') audio?.creak?.(0.8);
  else if (name === 'chime') audio?.chime?.();
  else if (name === 'splash') audio?.waterSplash?.('shake');
};

// The walks after: the mended line stays up.
function mended(/** @type {import('../../types/placestory.js').StoryHost} */ host) {
  const things = buildThings();
  things.stubs.visible = false;
  for (const o of [things.posts, things.line.group, things.basket]) host.add(o);
  things.basket.position.set(NEAR_POST.x - 0.4, TOP + 0.28, NEAR_POST.z);
  return {};
}

// The chapter itself, once it is known to be on.
function chapter(/** @type {import('../../types/placestory.js').StoryHost} */ host, /** @type {KeeperCats} */ keeper) {
  const session = /** @type {Sess} */ (/** @type {unknown} */ (host.session));
  const walk = /** @type {Walk} */ (host.walk);
  const sound = soundsOf(walk.audio);
  const leaps = () => hasSkill(host.progression.state, LEAP);
  const things = buildThings();
  for (const o of things.all) host.add(o);
  things.line.group.visible = false;
  const trail = keeper.storyTrail(PORCH, LIP);
  if (trail) host.add(trail);
  const rescue = createRescue(host, things, keeper.takeOver(), { sound, player: walk.player, told: () => keeper.release(true) });
  const ropes = createRopes(host, things, { leaps, sound });
  const blanketMesh = blanket();
  const putBlanket = () => host.addItem({ id: 'blanket', kind: 'ribbon', label: phrase('pebble.blanket'), mesh: blanketMesh, x: BLANKET_AT.x, z: BLANKET_AT.z });
  const lineUp = () => host.step() >= 2;
  function raise() {
    ropes.hooked();
    things.line.group.visible = true;
    things.stubs.visible = false;
    rescue.lineUp();
    putBlanket();
  }
  if (lineUp()) raise(); // hooked up on an earlier walk: straight to Pebble and the basket

  let t = 0;
  let seenAt = host.step() >= 1 ? -OFFER_WAIT : Infinity; // the course's own offer waits until she has seen Pebble
  const hooks = {
    holdOffer: () => !leaps() && t - seenAt < OFFER_WAIT,
    failed: () => { if (!leaps()) host.setFlags(WAITS[WALKS]); }, // a failed try: Pebble is home next walk (unless she passes)
  };
  session.trialStory = hooks;
  const cueNow = { step: 0, held: /** @type {string | null} */ (null), tied: false, wrong: 0, leaps: false, phase: '', pulls: 0 }; // pebbleCue's input, reused each frame

  // A place job under way, its finish scene included (it still has Biscuit then).
  const busy = () => host.jobBusy() || (!!session.job?.done && session.job.over === false);

  let lastPrompt = /** @type {{ line: string, run: () => void } | null} */ (null);
  // What the action button does where she stands, or null.
  /** @param {import('three').Vector3} p @returns {{ line: string, run: () => void } | null} */
  function action(p) {
    if (busy() || ropes.busy || rescue.lifting) return null;
    const held = host.holding();
    const thing = session.carry && !session.carry.mouth.held ? nearestOfOurs(p) : null;
    if (thing) return { line: thing.id === 'blanket' ? phrase('pebble.take.blanket') : phrase('pebble.take', thing.label), run: () => host.hold(thing.id) };
    if (near(p, NEAR_POST, NEAR_R)) {
      if (held && held !== 'blanket' && !lineUp() && !(held === RIGHT && ropes.tied)) return { line: phrase('pebble.tie'), run: () => ropes.tryRope(held) };
      if (held === 'blanket' && rescue.phase === 'blanket') return { line: phrase('pebble.put'), run: () => { host.removeItem('blanket'); rescue.sendBlanket(); } };
      if (rescue.phase === 'ride' && rescue.pulls < PULLS) return { line: phrase('pebble.pull'), run: haul };
    }
    if (held === RIGHT && ropes.tied && !lineUp() && near(p, FAR_POST, FAR_R)) return { line: phrase('pebble.hook'), run: () => { host.advance(2); sound('chime'); raise(); } };
    return rescue.canCarry(p) ? { line: phrase('pebble.carry'), run: () => rescue.carry() } : null;
  }
  // The story's own things are picked up by its own line, so a neighbour standing by one never takes the button.
  function nearestOfOurs(/** @type {import('three').Vector3} */ p) {
    for (const it of session.carry?.items.list ?? []) {
      const m = /** @type {{ mesh?: import('three').Object3D }} */ (/** @type {unknown} */ (it)).mesh;
      if (it.story && it.onGround && m && Math.hypot(p.x - m.position.x, p.z - m.position.z) < TAKE_R && Math.abs(p.y - m.position.y) < 1) {
        return { id: it.id.replace('story-lighthouse-', ''), label: it.label ?? '' };
      }
    }
    return null;
  }
  function haul() {
    if (!rescue.pull() || rescue.pulls < PULLS) return;
    host.advance(3);
    host.finish(phrase('pebble.award')); // saved on the last pull: leaving now keeps it
  }

  // Out of her mouth and back where it belongs: she has no put-down button for a story's thing.
  function letGo() {
    const held = host.holding();
    if (held === 'blanket') { host.removeItem('blanket'); putBlanket(); } else if (held) ropes.putBack(held);
  }

  return {
    paused: letGo, // a second cat is on this screen
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {import('three').Vector3} */ catPos) {
      t += dt;
      // a job has her mouth and Biscuit: what she holds of the story's goes back, Pebble naps, the story waits
      if (busy()) {
        letGo();
        rescue.nap(dt);
        return;
      }
      if (host.step() < 1 && near(catPos, PEBBLE_AT, SEEN_R)) { host.advance(1); seenAt = t; if (cuesOn()) sound('mew'); } // Pebble answers: one mew, and the cue's burst shows where she is
      if (!lineUp()) ropes.update(dt, t, catPos);
      rescue.update(dt, catPos);
    },
    prompt: (/** @type {import('three').Vector3} */ p) => { lastPrompt = action(p); return lastPrompt?.line ?? null; },
    interact() { lastPrompt?.run?.(); },
    meow() { rescue.answer(); },
    cue() {
      if (busy() || rescue.lifting) return null;
      cueNow.step = host.step(); cueNow.held = host.holding(); cueNow.tied = ropes.tied; cueNow.wrong = ropes.wrong; cueNow.leaps = leaps(); cueNow.phase = rescue.phase; cueNow.pulls = rescue.pulls;
      return pebbleCue(cueNow, host.cat.position);
    },
    jump: () => rescue.lifting, // with Pebble in the air the button does nothing: she cannot be taken across
    dispose() {
      if (session.trialStory === hooks) session.trialStory = null;
      keeper.release(host.isDone());
    },
  };
}

export const story = {
  /** @param {import('../../types/placestory.js').StoryHost} host */
  start(host) {
    const keeper = /** @type {Sess} */ (/** @type {unknown} */ (host.session)).areaLife?.cats;
    if (!keeper) return null;
    const rec = host.record();
    const state = host.progression.state;
    const again = host.resumed && rec.slot[0] === 1;
    // a walk picked up again after she hauled Pebble home: the kitten stays indoors for the rest of it
    if (rec.done) {
      if (again) { keeper.takeOver(); keeper.release(true); } else host.setSlot(0, 0);
      return mended(host);
    }
    const due = chapterDue(state, rec, again);
    if (!again) host.setSlot(0, due ? 1 : 0);
    if (!due) return null; // the place as usual: nothing shown as waiting or lost
    if (!again && !hasSkill(state, LEAP)) host.setFlags(WAITS[Math.min(WALKS, waitsOf(rec.flags) + 1)]);
    return chapter(host, keeper);
  },
};
