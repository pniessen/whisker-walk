// CASTLE HILL'S STORY, "The Supper Bell" (a lazy chunk on the place story host, docs/story-host.md; the design is section 6 of docs/superpowers/specs/2026-12-10-castle-hill-design.md; beats.js has the beats).
// Merlon the old grey cat and the jackdaws never talk: they point, hum and tilt their heads, with a picture in a bubble (a bell, a ball of twine). No danger, no chase, no loss: a missed day costs nothing.
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk. Castle Hill is on for everyone (?castlehill=0 turns it off; src/castlehillflag.js).
// The cast is the life's (src/world/castlehilllife.js: 'castlehill:merlon' by name in the scene); the story only reads where Merlon stands. It cannot stall: 90 seconds with no step forward and the story takes the next one itself.
// No random number, no clock (the caller's dt). After the story the bell stays easy to ring.
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, WHEEL_S, CHIME_GAP, SAUCER_S, HELLO_REACH, NEST_REACH, BELL_REACH, TWINE_REACH, beatAfter, ramp, inNook, wheelAt } from './beats.js';
import { MERLON_AT, GATE_AT, LOOKOUT_AT, TWINE_AT, NEST_AT, NEST_Y, ROPE_AT, BELL_AT, BELL_Y, SAUCERS, WHEEL } from './spots.js';
import { twineBall, ropeCoil, nestRope, bellRope, saucers, storyJackdaw, bubble } from './props.js';
import { castlehillCue } from './cue.js';
import { NOOK_GATE, NOOK_LOOKOUT, BELL_TOWER, BROKEN_CORNER } from '../../world/castlehillplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ camera?: { position: Pt }, audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const cam = walk.camera;
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const life = (/** @type {string} */ name) => host.scene.getObjectByName(`castlehill:${name}`) ?? null;

  // ---- the things in the world: the rope's end on the nest, the rope on the bell, the saucers (put away until the end), the jackdaws' ring (put away until the ring) --------------------------------------------
  const hang = nestRope();
  hang.group.position.set(NEST_AT.x - 0.4, gy(NEST_AT) + NEST_Y, NEST_AT.z + 0.3);
  host.add(hang.group);
  const brope = bellRope();
  brope.position.set(BELL_AT.x + 0.5, gy(BELL_AT) + BELL_Y - 0.1, BELL_AT.z + 0.5);
  host.add(brope);
  const dishes = saucers(SAUCERS);
  host.add(dishes.group);
  dishes.items.forEach((s, i) => { s.position.y = gy(SAUCERS[i]); });
  const birds = Array.from({ length: WHEEL.count }, () => { const b = storyJackdaw(); b.group.visible = false; host.add(b.group); return b; });
  const bub = { group: /** @type {import('three').Object3D | null} */ (null), icon: /** @type {'bell' | 'twine' | null} */ (null) };

  // ---- the story's state (in memory only) ------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.HELLO);
  let greeted = false, gate = false, lookout = false, twine = false, swapped = false, rung = false, told = false;
  let idle = 0, clock = 0, ringT = -1, chimed = 0, chimeT = 0, again = 0;
  const lying = /** @type {Set<string>} */ (new Set()); // the things still on the ground
  const progress = () => { idle = 0; };
  const whereOf = (/** @type {string} */ name, /** @type {Pt} */ fallback) => { const o = life(name); return o ? { x: o.position.x, z: o.position.z } : fallback; };
  const setBubble = (/** @type {'bell' | 'twine' | null} */ icon) => {
    if (bub.icon === icon) return;
    bub.group?.removeFromParent();
    bub.group = icon ? host.add(bubble(icon)) : null;
    bub.icon = icon;
  };
  const here = () => ({ x: host.cat.position.x, y: host.cat.position.y, z: host.cat.position.z });
  const lay = (/** @type {string} */ id, /** @type {string} */ label, /** @type {() => import('three').Object3D} */ make, /** @type {Pt} */ at) => { if (host.addItem({ id, kind: 'ribbon', label, mesh: make(), x: at.x, z: at.z })) lying.add(id); };

  // ---- step 1: say hello to Merlon; sit in the Gate nook ---------------------------------------------------------------------------------------------------------------------------------------------
  function hello() {
    greeted = true;
    progress();
    const m = whereOf('merlon', MERLON_AT);
    say('look', { x: m.x, y: gy(m) + 0.6, z: m.z }, { line: phrase('castlehill.story.hello') });
  }
  function sitGate() {
    gate = true;
    progress();
    say('look', { x: GATE_AT.x, y: NOOK_GATE.floorY + 0.8, z: GATE_AT.z }, { line: phrase('castlehill.story.gate') });
  }
  // ---- step 2: sit in the Lookout nook and spot the nest; take the twine; swap it at the nest ------------------------------------------------------------------------------------------------------
  function sitLookout() {
    lookout = true;
    progress();
    say('look', { x: LOOKOUT_AT.x, y: NOOK_LOOKOUT.floorY + 0.8, z: LOOKOUT_AT.z }, { line: phrase('castlehill.story.lookout') });
    lay('twine', 'the gardener’s ball of string', twineBall, TWINE_AT);
  }
  function tidyFinds() {
    if (host.holding() === 'twine' && !twine) {
      twine = true;
      lying.delete('twine');
      progress();
      walk.audio?.findChime?.();
      host.say(phrase('castlehill.story.twine'));
    }
    if (host.holding() === 'rope' && lying.has('rope')) { lying.delete('rope'); progress(); walk.audio?.findChime?.(); }
  }
  function swap() {
    host.removeItem('twine');
    swapped = true;
    hang.gone();
    progress();
    lay('rope', 'the bell rope', ropeCoil, ROPE_AT);
    host.hold('rope');
    say('success', { x: NEST_AT.x, y: gy(NEST_AT) + NEST_Y + 0.8, z: NEST_AT.z }, { line: phrase('castlehill.story.swap') });
  }
  // ---- step 3: ring the bell; the jackdaws wheel, saucers by the well ----------------------------------------------------------------------------------------------------------------------------------
  function ring() {
    const first = !rung;
    if (first) { host.removeItem('rope'); lying.delete('rope'); brope.visible = true; rung = true; ringT = 0; for (const b of birds) b.group.visible = !reduced; }
    chimed = 0;
    chimeT = 0;
    again++;
    progress();
    say('success', { x: BELL_AT.x, y: gy(BELL_AT) + BELL_Y + 0.8, z: BELL_AT.z }, { line: phrase('castlehill.story.ring') });
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.HELLO) hello();
    else if (beat === BEAT.GATE) sitGate();
    else if (beat === BEAT.LOOKOUT) sitLookout();
    else if (beat === BEAT.TWINE) { if (lying.has('twine') && !host.holding()) host.hold('twine'); }
    else if (beat === BEAT.SWAP) { if (host.holding() === 'twine') swap(); else if (!host.holding() && lying.has('twine')) host.hold('twine'); }
    else if (beat === BEAT.BELL) { if (host.holding() === 'rope') ring(); else if (!host.holding() && lying.has('rope')) host.hold('rope'); }
  }

  // ---- what she is offered: every press says what it does -----------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const c = here();
    if (beat === BEAT.HELLO && dist(p, whereOf('merlon', MERLON_AT)) <= HELLO_REACH && Math.abs(c.y - gy(MERLON_AT)) < 2.5) return { text: phrase('castlehill.prompt.hello'), run: hello };
    if (beat === BEAT.GATE && inNook(c, NOOK_GATE)) return { text: phrase('castlehill.prompt.gate'), run: sitGate };
    if (beat === BEAT.LOOKOUT && inNook(c, NOOK_LOOKOUT)) return { text: phrase('castlehill.prompt.lookout'), run: sitLookout };
    if (beat === BEAT.SWAP && host.holding() === 'twine' && dist(p, NEST_AT) <= NEST_REACH && c.y >= BROKEN_CORNER.stumpY - 1.8) return { text: phrase('castlehill.prompt.swap'), run: swap };
    const atBell = dist(p, BELL_AT) <= BELL_REACH && c.y >= BELL_TOWER.floorY - 1.2;
    if (beat === BEAT.BELL && host.holding() === 'rope' && atBell) return { text: phrase('castlehill.prompt.ring'), run: ring };
    if (beat === BEAT.TOLD && atBell && chimed >= 3) return { text: phrase('castlehill.prompt.again'), run: ring };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;

  host.say(phrase('castlehill.story.look'));
  setBubble('bell');
  const live = {
    targets: () => (beat === BEAT.HELLO ? [MERLON_AT] : beat === BEAT.GATE ? [GATE_AT] : beat === BEAT.LOOKOUT ? [LOOKOUT_AT] : beat === BEAT.TWINE ? [TWINE_AT] : beat === BEAT.SWAP ? (host.holding() === 'twine' ? [NEST_AT] : [TWINE_AT]) : beat === BEAT.BELL ? (lying.has('rope') ? [ROPE_AT] : [BELL_AT]) : []),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ _p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      tidyFinds();
      if (ringT >= 0) {
        ringT += d;
        const k = ramp(ringT, WHEEL_S, reduced);
        birds.forEach((b, i) => {
          const p = wheelAt(WHEEL.centre, WHEEL.radius, WHEEL.height, i, WHEEL.count, k);
          b.group.position.set(p.x, p.y, p.z);
          b.group.rotation.y = p.yaw;
          b.flap(Math.sin(clock * 14 + i) * 0.7);
          if (k >= 1) b.group.visible = false;
        });
        dishes.show(ramp(ringT - 1.5, SAUCER_S, reduced));
      }
      if (chimed < 3) { chimeT -= d; if (again > 0 && chimeT <= 0) { walk.audio?.chime?.(); chimed++; chimeT = CHIME_GAP; } }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const next = beatAfter(beat, { greeted, gate, lookout, twine, swapped, rung: rung && chimed >= 3 && ringT >= WHEEL_S && ringT - 1.5 >= SAUCER_S }); // (the notes, the wheel and the saucers are told before the end)
      if (next !== beat) {
        beat = next;
        idle = 0;
        if (beat === BEAT.TOLD) { told = true; walk.audio?.findChime?.(); host.say(phrase('castlehill.story.told')); }
        else if (beat === BEAT.BELL) host.say(phrase('castlehill.story.rope'));
      }
      // the bubble: a bell over Merlon and the Gate nook, a ball of twine over the Lookout nook, the twine and the nest, a bell again over the rope and the tower; face the cat
      const mer = whereOf('merlon', MERLON_AT);
      let at = { x: mer.x, y: gy(mer) + 1.1, z: mer.z };
      if (beat === BEAT.GATE) at = { x: GATE_AT.x, y: NOOK_GATE.floorY + 2.2, z: GATE_AT.z };
      else if (beat === BEAT.LOOKOUT) { setBubble('twine'); at = { x: LOOKOUT_AT.x, y: NOOK_LOOKOUT.floorY + 2.2, z: LOOKOUT_AT.z }; }
      else if (beat === BEAT.TWINE || (beat === BEAT.SWAP && host.holding() !== 'twine' && lying.has('twine'))) { setBubble('twine'); at = { x: TWINE_AT.x, y: gy(TWINE_AT) + 1.1, z: TWINE_AT.z }; }
      else if (beat === BEAT.SWAP) { setBubble('twine'); at = { x: NEST_AT.x, y: gy(NEST_AT) + NEST_Y + 1.1, z: NEST_AT.z }; }
      else if (beat === BEAT.BELL) { setBubble('bell'); at = lying.has('rope') ? { x: ROPE_AT.x, y: gy(ROPE_AT) + 1.1, z: ROPE_AT.z } : { x: BELL_AT.x, y: gy(BELL_AT) + BELL_Y + 1.6, z: BELL_AT.z }; }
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
    cue: () => castlehillCue({ beat: told ? BEAT.TOLD : beat, merlon: whereOf('merlon', MERLON_AT), holding: host.holding(), lying: [...lying] }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, greeted, gate, lookout, twine, swapped, rung, told, idle, lying: [...lying], chimed, wheel: ringT, birdsUp: birds.filter((b) => b.group.visible).length, saucers: dishes.group.visible }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
