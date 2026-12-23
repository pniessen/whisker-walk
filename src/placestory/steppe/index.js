// WHERE DID THE HERD GO? (the Steppe's story; a lazy chunk on the place story host, docs/story-host.md; behind ?steppe=1 with the world). Animals only: Felt, the camp's cat, points and purrs, with a little icon
// bubble. The arc is spec section 5 (the dust, the cranes' way, the rise, home by the sun). WALK-SCOPED: nothing is saved (no record, no step; the reserved place id is never written, so there is no save-format
// change), so the story plays again on every walk. No danger, no chase, no loss, no timer: it waits as long as she likes. No random number, no clock (the caller's dt). Reduced motion gives the end states.
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, HELLO_REACH, SIT_REACH, TOP_REACH, LAND_S, FOAL_S, CALL_WAIT_S, CRANE_FROM, CRANE_LEAD, CRANE_MPS, CRANE_H, CRANE_STANDS, FOAL_PATH, SUN_DIR, SUN_M, SUN_H, beatAfter, jobsDone } from './beats.js';
import { FAR, FELT_AT, HOME_TENT, arrived } from './farplaces.js';
import { felt, crane, foal as makeFoal, dust, sun as makeSun, doorLight, callRing, bubble } from './props.js';
import { steppeCue } from './cue.js';
import { campButton } from './camp.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const facing = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.atan2(b.x - a.x, b.z - a.z);
const ease = (/** @type {number} */ k) => Math.min(1, Math.max(0, k));

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void }, player?: { halt?: () => void, perchY?: number, setViewYaw?: (y: number) => void }, camera?: import('three').Camera }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ idleTime?: number, fx?: { burst(at: object, color: number, count?: number): void } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {Pt} */ p, up = 0.6, color = 0xf6f0cf) => session.fx?.burst(at(p, up), color, 12);
  const put = (/** @type {import('three').Object3D} */ o, /** @type {Pt} */ p, up = 0) => { o.position.set(p.x, gy(p) + up, p.z); return host.add(o); };

  // ---- the things the story puts in the world --------------------------------------------------------------------------------------------------------------------------------------------------
  const companion = put(felt(), FELT_AT);
  host.addCollider({ x: FELT_AT.x, z: FELT_AT.z, r: 0.35 });
  const ring = put(callRing(), FELT_AT, 0.08);
  const bubbleApi = bubble();
  const bub = host.add(bubbleApi.group);
  const dustApi = dust();
  put(dustApi.group, FAR.herd);
  const birds = CRANE_STANDS.map(() => { const c = crane(); host.add(c.group); c.group.visible = false; return c; });
  const colt = makeFoal();
  host.add(colt.group);
  colt.group.visible = false;
  const evening = host.add(makeSun());
  evening.visible = false;
  const door = doorLight();
  const out = facing(HOME_TENT, FELT_AT);
  put(door, { x: HOME_TENT.x + Math.sin(out) * 3.15, z: HOME_TENT.z + Math.cos(out) * 3.15 });
  door.rotation.y = out;
  door.visible = false;

  // ---- the story's state (in memory only) -----------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.HELLO);
  let clock = 0, lead = 0, satT = -1, listenT = -1, leaving = 0;
  let hello = false, looked = false, landed = false, drank = false, called = false;
  const here = { x: host.cat.position.x, z: host.cat.position.z };

  const camp = campButton(typeof document === 'undefined' ? undefined : document, {
    reducedMotion: reduced,
    go() {
      const spot = { x: FELT_AT.x + Math.sin(out) * 2.2, z: FELT_AT.z + Math.cos(out) * 2.2 };
      const c = host.cat.position, x = c.x, y = c.y, z = c.z;
      walk.player?.halt?.();
      if (walk.player) walk.player.perchY = 0;
      c.set(spot.x, gy(spot), spot.z);
      walk.camera?.position.set(walk.camera.position.x + c.x - x, walk.camera.position.y + c.y - y, walk.camera.position.z + c.z - z);
      walk.player?.setViewYaw?.(facing(FELT_AT, spot)); // (the view looks on at Felt and the tent)
      here.x = spot.x; here.z = spot.z;
      say('use', at(spot, 0.7), { line: phrase('steppe.story.back') });
      sparkle(spot, 0.4);
    },
  });

  // ---- the steps ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function greet() {
    if (hello) return;
    hello = true;
    walk.audio?.chime?.();
    say('success', at(FELT_AT, 1), { line: phrase('steppe.story.hello') });
  }
  function ask() {
    const line = beat === BEAT.DUST ? phrase('steppe.story.again1') : beat === BEAT.CRANES ? phrase('steppe.story.again2') : beat === BEAT.SIT ? phrase('steppe.story.again3') : phrase('steppe.story.again4');
    walk.audio?.chime?.();
    say('use', at(FELT_AT, 1), { line });
  }
  function nose() {
    walk.audio?.chime?.();
    say('success', at(FELT_AT, 0.9), { line: phrase('steppe.story.nose') });
    sparkle(FELT_AT, 1, 0xf4a8bc);
  }
  function sit() {
    if (satT >= 0) return;
    satT = reduced ? LAND_S : 0;
    session.idleTime = 60;
    say('use', at(FAR.spring, 0.6), { line: phrase('steppe.story.sat') });
  }
  function look() {
    if (looked) return;
    looked = true;
    walk.player?.setViewYaw?.(facing(HOME_TENT, here)); // (the view swings round to the camp's smoke)
    walk.audio?.chime?.();
    say('success', at(here, 1), { line: phrase('steppe.story.seen') });
  }
  function listen() {
    if (listenT >= 0) return;
    listenT = 0;
    session.idleTime = 60;
    say('use', at(here, 0.6), { line: phrase('steppe.story.listen') });
  }

  function enter(/** @type {number} */ next) {
    beat = next;
    if (next === BEAT.CRANES) { host.say(phrase('steppe.story.herd')); walk.audio?.findChime?.(); sparkle(here, 1); leaving = 3.5; }
    else if (next === BEAT.SIT) host.say(phrase('steppe.story.spring'));
    else if (next === BEAT.RISE) { host.say(phrase('steppe.story.drank')); walk.audio?.findChime?.(); sparkle(FAR.spring, 1, 0xbfe4ff); }
    else if (next === BEAT.TOP) { host.say(phrase('steppe.story.top')); walk.audio?.chime?.(); }
    else if (next === BEAT.HOME) { host.say(phrase('steppe.story.called')); walk.audio?.findChime?.(); sparkle(here, 1, 0xffc46a); }
    else if (next === BEAT.DONE) { say('success', at(FELT_AT, 1), { line: phrase('steppe.story.home') }); walk.audio?.findChime?.(); sparkle(FELT_AT, 1.1, 0xf4a8bc); sparkle(here, 0.9); }
  }

  // ---- the moving things ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const way = { x: FAR.spring.x - CRANE_FROM.x, z: FAR.spring.z - CRANE_FROM.z };
  const wayLen = Math.hypot(way.x, way.z);
  way.x /= wayLen; way.z /= wayLen;

  /** The cranes: waiting ahead of her on the way to the spring, circling it, then down. */
  function flyCranes(/** @type {number} */ dt) {
    if (beat < BEAT.CRANES) return;
    if (beat === BEAT.CRANES) {
      const mine = (here.x - CRANE_FROM.x) * way.x + (here.z - CRANE_FROM.z) * way.z;
      lead = Math.min(wayLen, Math.max(lead, Math.min(lead + CRANE_MPS * dt, mine + CRANE_LEAD)));
    }
    const down = satT < 0 ? 0 : ease(satT / LAND_S);
    birds.forEach((b, i) => {
      const stand = CRANE_STANDS[i];
      b.group.visible = true;
      const flap = reduced ? 0.4 : Math.sin(clock * 4.5 + i * 1.7) * 0.8;
      if (beat === BEAT.CRANES && lead < wayLen) {
        const p = { x: CRANE_FROM.x + way.x * (lead - i * 2.6) - way.z * (i - 1) * 2.4, z: CRANE_FROM.z + way.z * (lead - i * 2.6) + way.x * (i - 1) * 2.4 };
        b.group.position.set(p.x, gy(p) + CRANE_H - i * 0.4, p.z);
        b.group.rotation.y = Math.atan2(way.x, way.z);
        b.wings(flap);
        return;
      }
      const a = (reduced ? 0 : clock * 0.55) + (i * Math.PI * 2) / 3;
      const high = { x: 254 + Math.cos(a) * 7, z: 193 + Math.sin(a) * 7 };
      const p = { x: high.x + (stand.x - high.x) * down, z: high.z + (stand.z - high.z) * down };
      b.group.position.set(p.x, gy(p) + CRANE_H * 0.7 * (1 - down), p.z);
      b.group.rotation.y = down < 1 ? Math.atan2(-Math.sin(a), Math.cos(a)) : facing(stand, { x: 254, z: 193 });
      b.wings(down < 1 ? flap || 0.3 : 0);
    });
  }
  /** The foal: in from the grass, its head down to the water, a look at her, and away again. */
  function foalWalk() {
    if (satT < LAND_S) { colt.group.visible = false; return; }
    const t = satT - LAND_S, { from, water } = FOAL_PATH;
    const k = t < 3 ? ease(t / 3) : t < FOAL_S - 2 ? 1 : ease(1 - (t - (FOAL_S - 2)) / 3);
    const p = { x: from.x + (water.x - from.x) * k, z: from.z + (water.z - from.z) * k };
    colt.group.visible = t < FOAL_S + 1;
    colt.group.position.set(p.x, gy(p), p.z);
    colt.group.rotation.y = t < 3 ? facing(from, water) : t < 5.5 ? facing(water, { x: 254, z: 193 }) : t < FOAL_S - 2 ? facing(water, here) : facing(water, from);
    colt.head(t >= 3 && t < 5.5 ? 1 : 0);
  }

  // ---- what she is offered --------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const press = (/** @type {string} */ text, /** @type {() => void} */ run) => ({ text, run });
    if (dist(p, FELT_AT) <= HELLO_REACH) {
      if (beat === BEAT.HELLO) return press(phrase('steppe.prompt.hello'), greet);
      if (beat === BEAT.DONE) return press(phrase('steppe.prompt.nose'), nose);
      if (beat !== BEAT.HOME) return press(phrase('steppe.prompt.ask'), ask);
    }
    if (beat === BEAT.SIT && satT < 0 && dist(p, FAR.spring) <= SIT_REACH) return press(phrase('steppe.prompt.sit'), sit);
    if (beat === BEAT.TOP && dist(p, FAR.rise) <= TOP_REACH + 3) {
      if (!looked) return press(phrase('steppe.prompt.look'), look);
      if (listenT < 0) return press(phrase('steppe.prompt.listen'), listen);
    }
    return null;
  }

  const cue = () => steppeCue({ beat, cat: here, sat: satT >= 0, looked, listening: listenT >= 0 });
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  /** The bubble: what it shows, and over where. */
  function picture() {
    if (beat === BEAT.HELLO || beat === BEAT.DUST) return { name: /** @type {const} */ ('horse'), p: FELT_AT, up: 1.5 };
    if (beat === BEAT.CRANES) return { name: /** @type {const} */ ('crane'), p: FELT_AT, up: 1.5 };
    if (beat === BEAT.SIT) return landed ? null : { name: /** @type {const} */ ('crane'), p: FAR.spring, up: 1.9 };
    if (beat === BEAT.RISE) return { name: /** @type {const} */ ('eye'), p: FAR.rise, up: 1.9 };
    if (beat === BEAT.TOP) return looked ? null : { name: /** @type {const} */ ('eye'), p: FAR.rise, up: 1.9 };
    if (beat === BEAT.HOME) return { name: /** @type {const} */ ('tent'), p: FELT_AT, up: 2.3 };
    return { name: /** @type {const} */ ('heart'), p: FELT_AT, up: 1.5 };
  }

  host.say(phrase('steppe.story.look'));
  const live = {
    targets: () => { const c = cue(); return c?.goal ? [{ x: c.goal.x, z: c.goal.z }] : []; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      here.x = p.x; here.z = p.z;
      camp.update(d);
      camp.show(dist(p, FELT_AT) > 14);
      if (satT >= 0 && satT < LAND_S + FOAL_S + 1) satT += d;
      if (!landed && satT >= LAND_S) { landed = true; host.say(phrase('steppe.story.landed')); walk.audio?.chime?.(); }
      drank = drank || satT >= LAND_S + FOAL_S - 2;
      if (listenT >= 0 && !called) { listenT += d; called = listenT >= CALL_WAIT_S; }
      const after = beatAfter(beat, { hello, atHerd: arrived('herd', p), atSpring: arrived('spring', p), drank, atTop: arrived('rise', p), called, home: arrived('camp', p) });
      if (after !== beat) enter(after);
      flyCranes(d);
      foalWalk();
      if (leaving > 0 && (leaving -= d) <= 0 && beat === BEAT.CRANES) host.say(phrase('steppe.story.cranes')); // (the herd's line first, then the cranes')
      dustApi.group.visible = beat <= BEAT.DUST && dist(p, FAR.herd) > 35;
      if (!reduced) dustApi.drift(clock);
      const dusk = beat >= BEAT.HOME;
      evening.visible = door.visible = dusk;
      if (dusk) evening.position.set(p.x + SUN_DIR.x * SUN_M, gy(p) + SUN_H, p.z + SUN_DIR.z * SUN_M);
      // Felt sits facing the grass the step is about, and turns to her when she is close
      const c = cue();
      const look = dist(p, FELT_AT) < 9 || !c?.goal || beat === BEAT.HOME ? p : c.goal;
      companion.rotation.y = facing(look, FELT_AT); // (the cat model faces -z)
      ring.visible = beat === BEAT.HELLO || beat === BEAT.HOME;
      const pic = picture();
      bubbleApi.show(pic ? pic.name : null);
      if (!pic) return;
      bub.position.set(pic.p.x, gy(pic.p) + pic.up + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), pic.p.z);
      if (dist(p, pic.p) > 0.3) bub.rotation.y = facing(pic.p, p); // (the little picture turns to her, never edge on)
    },
    paused() { camp.show(false); },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow(/** @type {Pt} */ p) { if (beat === BEAT.HELLO && dist(p, FELT_AT) <= HELLO_REACH + 2) greet(); },
    cue,
    dispose() {
      gone = true;
      camp.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    backToCamp: () => camp.go(),
    get beat() { return beat; },
    get state() { return { beat, hello, looked, landed, drank, called, sat: satT >= 0, jobs: jobsDone(beat) }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
