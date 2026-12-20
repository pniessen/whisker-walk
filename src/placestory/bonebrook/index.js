// DOTTIE FINDS HER HERD, the first half (a lazy chunk on the place story host, docs/story-host.md; the design is section 6 of docs/research/2026-12-08-great-outdoors-stories-jobs.md). Bonebrook Valley's Digby, a round mole
// in goggles, runs the dig tent and the museum frame; Dottie is a young long-neck who lost her herd in the dust: big, gentle, shy, and never chasing or stomping. Nobody talks: they point, hum and rumble (their bubbles: map, bone,
// footprint, heart). This slice has stages 1 and 2 (the nest, the dusty pass and the herd are later).
//   1 The Bone Map      Digby has a map but cannot see the glints. She sniffs the cliff (the glint), digs a heap of dust, carries the toe bone to the museum frame, and it clicks in: a glow runs along the frame.
//   2 Big Footprints    Huge footprints cross the mud. She sniffs the first and follows them past the ferns; a long shadow slides over the mud and stops; Dottie's head rises behind a tree, and she steps out
//                       when the cat has sat still long enough (no new verb: her stillness is the walk's own).
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing. On for everyone, ?bonebrook=0 turns it off (hook.js storyRow).
// It cannot stall: 90 seconds without a step forward and the story takes the next step (a little breeze, Digby's own paws). Digby and Dottie are the life's (src/world/bonebrooklife.js); the story only moves them (life.story).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, SNIFF_S, DIG_S, GLOW_S, SHADOW_S, NUDGE_S, STILL_NEED_S, EMERGE_S, PRINTS_NEEDED, beatAfter, ramp, headBowed, sittingStill, shadowWay, litAfter } from './rules.js';
import { GLINT, DIG_SPOT, HEAP, SNIFF_R, BONE_SPOT, FRAME_REACH, TOE, GLOW_WAY, PRINTS, PRINT_R, TREE, TREE_NEAR, HIDE, OUT, SHADOW_FROM, SHADOW_TO, DIGBY_LOOKS } from './spots.js';
import { glint, dustHeap, toeBone, toeFitted, glowBall, printRing, longShadow, hidingTree } from './props.js';
import { bonebrookCue } from './cue.js';
import { FRAME } from '../../world/bonebrookplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../../world/bonebrookbubble.js').Icon} Icon */
/** @typedef {{ story?: { dottie(at: { x: number, z: number, yaw: number, graze: number, stride: number } | null): void, icon(who: 'digby' | 'dottie', name: Icon | null): void, look(at: Pt | null): void } }} Life */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void, landThump?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ sniffTime?: number, areaLife?: Life, fx?: { burst(at: { x: number, y: number, z: number }, color: number, count?: number): void } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const life = () => (session.areaLife?.story ? session.areaLife : null);
  const spark = (/** @type {Pt} */ p, /** @type {number} */ y, /** @type {number} */ color, /** @type {number} */ n) => session.fx?.burst({ x: p.x, y: gy(p) + y, z: p.z }, color, n);

  // ---- the things in the world: the tree Dottie hides behind is there from the start (a tree in the valley), solid; the rest comes with its beat -------------------------------------------
  const tree = hidingTree(TREE.trunk);
  tree.position.set(TREE.x, gy(TREE), TREE.z);
  host.add(tree);
  host.addCollider({ x: TREE.x, z: TREE.z, r: TREE.r });
  const star = host.add(glint());
  star.position.set(GLINT.x, gy(DIG_SPOT) + GLINT.y, GLINT.z + 0.05);
  const heap = host.add(dustHeap());
  heap.position.set(HEAP.x, gy(HEAP), HEAP.z);
  heap.visible = false;
  const toes = host.add(toeFitted());
  toes.position.set(TOE.x, TOE.y, TOE.z);
  toes.visible = false;
  const ball = host.add(glowBall());
  ball.visible = false;
  const rings = PRINTS.map((p) => { const r = host.add(printRing()); r.position.set(p.x, gy(p) + 0.07, p.z); r.scale.setScalar(1.15); r.visible = false; return r; });
  const shadow = host.add(longShadow());
  shadow.visible = false;

  // ---- the story's state (in memory only) ------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.SNIFF);
  let idle = 0, clock = 0, sniffT = -1, digT = -1, glowT = -1, shadowT = -1, emergeT = -1, thumpT = 0, still = 0, lit = 0, risen = false;
  let sniffed = false, dug = false, fitted = false, glowed = false, shadowed = false, out = false, boneLying = false;
  let last = /** @type {Pt | null} */ (null);
  /** @type {{ x: number, z: number, yaw: number, graze: number, stride: number }} */ let dottie = { x: HIDE.x, z: HIDE.z, yaw: HIDE.yaw, graze: 1, stride: 0 };
  const progress = () => { idle = 0; };
  const thump = () => { if (!reduced) walk.audio?.landThump?.(); };

  // ---- stage 1: sniff the cliff, dig, carry the toe bone to the frame ---------------------------------------------------------------------------------------------------------------------------
  function doSniff() {
    if (sniffT >= 0) return;
    sniffT = 0;
    session.sniffTime = SNIFF_S;
    progress();
    say('look', { x: GLINT.x, y: gy(DIG_SPOT) + GLINT.y, z: GLINT.z });
  }
  function doDig() {
    if (digT >= 0 || dug) return;
    digT = 0;
    progress();
    say('use', { x: DIG_SPOT.x, y: gy(DIG_SPOT) + 0.3, z: DIG_SPOT.z });
  }
  function digUpdate(/** @type {number} */ d, /** @type {Pt} */ p) {
    if (digT < 0) return;
    if (dist(p, DIG_SPOT) > SNIFF_R + 1.2) { digT = -1; return; } // she walked off: the dig simply stops
    digT += d;
    if (Math.floor((digT - d) * 4) !== Math.floor(digT * 4)) spark(HEAP, 0.3, 0xe6c88e, 6);
    heap.scale.setScalar(1 - 0.5 * ramp(digT, DIG_S, reduced));
    if (digT >= DIG_S) finishDig();
  }
  function finishDig() {
    digT = -1; dug = true; boneLying = true; heap.visible = false; star.visible = false;
    if (!host.addItem({ id: 'toebone', kind: 'ribbon', label: 'a toe bone', mesh: toeBone(), x: BONE_SPOT.x, z: BONE_SPOT.z })) boneLying = false;
    spark(HEAP, 0.5, 0xfff2c0, 10);
    say('success', { x: BONE_SPOT.x, y: gy(BONE_SPOT) + 0.5, z: BONE_SPOT.z }, { line: phrase('bonebrook.story.dig') });
    host.say(phrase('bonebrook.story.bone'));
  }
  function doFit() {
    host.removeItem('toebone');
    boneLying = false; fitted = true; toes.visible = true;
    say('give', { x: FRAME.x, y: 1.5, z: FRAME.z }, { line: phrase('bonebrook.story.fit') });
    progress();
  }

  // ---- stage 2: the prints, the shadow, the waiting, the step out --------------------------------------------------------------------------------------------------------------------------------
  function showRings() { rings.forEach((r, i) => { r.visible = i <= lit && i < PRINTS.length; /** @type {import('three').MeshBasicMaterial} */ (/** @type {import('three').Mesh} */ (r).material).opacity = i < lit ? 0.85 : 0.4; }); }
  function light(/** @type {number} */ i, answered = false) {
    const first = lit === 0;
    lit = litAfter(lit, i);
    showRings();
    progress();
    if (!answered) say('look', { x: PRINTS[i].x, y: gy(PRINTS[i]) + 0.3, z: PRINTS[i].z });
    if (first) host.say(phrase('bonebrook.story.print'));
    if (lit === 4) host.say(phrase('bonebrook.story.follow'));
  }
  function shadowUpdate(/** @type {number} */ d) {
    shadowT += d;
    const s = shadowWay(reduced ? SHADOW_S : shadowT);
    shadow.position.set(mix(SHADOW_FROM.x, SHADOW_TO.x, s.way), gy(SHADOW_TO) + 0.02, mix(SHADOW_FROM.z, SHADOW_TO.z, s.way));
    shadow.rotation.y = Math.atan2(SHADOW_TO.x - SHADOW_FROM.x, SHADOW_TO.z - SHADOW_FROM.z);
    if (s.done && !shadowed) { shadowed = true; thump(); }
  }
  function waitUpdate(/** @type {number} */ d, /** @type {Pt} */ p) {
    if (dist(p, TREE) <= TREE_NEAR && last && sittingStill(dist(p, last), d)) still += d;
    dottie = { ...dottie, graze: headBowed(still), stride: 0 };
    if (!risen && still >= STILL_NEED_S / 2) { risen = true; thump(); host.say(phrase('bonebrook.story.rise')); }
  }
  function emergeUpdate(/** @type {number} */ d) {
    emergeT += d;
    const k = ramp(emergeT, EMERGE_S, reduced);
    dottie = { x: mix(HIDE.x, OUT.x, k), z: mix(HIDE.z, OUT.z, k), yaw: mix(HIDE.yaw, OUT.yaw, k), graze: mix(0.1, 0.5, k), stride: reduced ? 0 : Math.sin(k * Math.PI) * 0.8 };
    if (k >= 1 && !out) out = true;
  }

  /** Ninety seconds with nothing done: the story takes the next step itself (a little breeze; Digby's own paws), so no walk can stall. */
  function nudge() {
    idle = 0;
    host.say(phrase('bonebrook.story.gust'));
    if (beat === BEAT.SNIFF) doSniff();
    else if (beat === BEAT.DIG) { if (digT < 0) digT = 0; digT = DIG_S; finishDig(); }
    else if (beat === BEAT.CARRY) { if (boneLying || host.holding() === 'toebone') doFit(); }
    else if (beat === BEAT.PRINTS) light(Math.min(lit, PRINTS.length - 1));
    else if (beat === BEAT.WAIT) still = STILL_NEED_S;
  }

  // ---- the beats -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  /** @type {Record<number, [Icon | null, Pt | null]>} */
  const stage = { [BEAT.SNIFF]: ['map', DIGBY_LOOKS.cliff], [BEAT.DIG]: ['map', DIGBY_LOOKS.cliff], [BEAT.CARRY]: ['bone', DIGBY_LOOKS.frame], [BEAT.CLICK]: ['spark', null], [BEAT.PRINTS]: ['paw', DIGBY_LOOKS.prints], [BEAT.SHADOW]: ['paw', DIGBY_LOOKS.prints], [BEAT.WAIT]: ['paw', DIGBY_LOOKS.prints], [BEAT.EMERGE]: ['paw', DIGBY_LOOKS.prints], [BEAT.TOLD]: ['heart', null] };
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.DIG) { heap.visible = true; host.say(phrase('bonebrook.story.sniff')); }
    else if (next === BEAT.CLICK) { glowT = 0; ball.visible = true; walk.audio?.findChime?.(); host.say(phrase('bonebrook.story.click')); }
    else if (next === BEAT.PRINTS) { ball.visible = false; showRings(); host.say(phrase('bonebrook.story.prints')); }
    else if (next === BEAT.SHADOW) { shadowT = 0; shadow.visible = true; dottie = { x: HIDE.x, z: HIDE.z, yaw: HIDE.yaw, graze: 1, stride: 0 }; thump(); host.say(phrase('bonebrook.story.shadow')); }
    else if (next === BEAT.WAIT) { host.say(phrase('bonebrook.story.hide')); }
    else if (next === BEAT.EMERGE) { emergeT = 0; shadow.visible = false; thump(); walk.audio?.chime?.(); host.say(phrase('bonebrook.story.out')); }
    else if (next === BEAT.TOLD) { thump(); walk.audio?.findChime?.(); host.say(phrase('bonebrook.story.told')); }
  }
  function glowUpdate(/** @type {number} */ d) {
    glowT += d;
    const k = ramp(glowT, GLOW_S, reduced), at = k * (GLOW_WAY.length - 1), i = Math.min(GLOW_WAY.length - 2, Math.floor(at)), f = at - i, a = GLOW_WAY[i], b = GLOW_WAY[i + 1];
    ball.position.set(mix(a.x, b.x, f), mix(a.y, b.y, f), mix(a.z, b.z, f));
    ball.scale.setScalar(1 + (reduced ? 0 : 0.2 * Math.sin(clock * 12)));
    if (Math.floor((glowT - d) * 5) !== Math.floor(glowT * 5)) session.fx?.burst({ x: ball.position.x, y: ball.position.y, z: ball.position.z }, 0xffe6a0, 4);
    if (glowT >= GLOW_S + 0.4) glowed = true;
  }

  // ---- what she is offered ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const held = host.holding();
    if (beat === BEAT.SNIFF && sniffT < 0 && dist(p, DIG_SPOT) <= SNIFF_R) return { text: phrase('bonebrook.prompt.sniff'), run: doSniff };
    if (beat === BEAT.DIG && digT < 0 && dist(p, DIG_SPOT) <= SNIFF_R) return { text: phrase('bonebrook.prompt.dig'), run: doDig };
    if (beat === BEAT.CARRY && held === 'toebone' && dist(p, FRAME) <= FRAME_REACH) return { text: phrase('bonebrook.prompt.fit'), run: doFit };
    if (beat === BEAT.PRINTS && lit === 0 && dist(p, PRINTS[0]) <= PRINT_R + 0.6) return { text: phrase('bonebrook.prompt.print'), run() { session.sniffTime = SNIFF_S; light(0, true); say('use', { x: PRINTS[0].x, y: gy(PRINTS[0]) + 0.3, z: PRINTS[0].z }); } };
    if (beat === BEAT.WAIT && dist(p, TREE) <= TREE_NEAR) return { text: phrase('bonebrook.prompt.wait'), run() { say('look', { x: TREE.x, y: gy(TREE) + 1.2, z: TREE.z }, { line: phrase('bonebrook.story.hide') }); } };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  const goals = () => {
    if (beat === BEAT.SNIFF || beat === BEAT.DIG) return [{ x: DIG_SPOT.x, z: DIG_SPOT.z }];
    if (beat === BEAT.CARRY) return boneLying && host.holding() !== 'toebone' ? [{ x: BONE_SPOT.x, z: BONE_SPOT.z }] : [{ x: FRAME.x, z: FRAME.z }];
    if (beat === BEAT.PRINTS) return [PRINTS[Math.min(lit, PRINTS.length - 1)]];
    if (beat === BEAT.WAIT) return [{ x: TREE.x, z: TREE.z }];
    return [];
  };

  let gone = false;
  host.say(phrase('bonebrook.story.look'));
  const live = {
    targets: () => goals(),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      if (!reduced) star.scale.setScalar(1 + 0.18 * Math.sin(clock * 4));
      if (sniffT >= 0) { sniffT += d; if (sniffT >= SNIFF_S) { sniffT = -1; sniffed = true; } }
      digUpdate(d, p);
      if (beat === BEAT.CLICK && glowT >= 0) glowUpdate(d);
      if (beat === BEAT.PRINTS) {
        const near = lit > 0 ? PRINTS.reduce((best, q, i) => (i >= lit && dist(p, q) <= PRINT_R && (best < 0 || dist(p, q) < dist(p, PRINTS[best])) ? i : best), -1) : -1; // (the nearest print she has not lit yet, when she is within reach of one)
        if (near >= 0) light(near);
        if (lit >= 2 && !reduced) { thumpT += d; if (thumpT >= Math.max(1.4, Math.min(4, dist(p, TREE) / 5))) { thumpT = 0; thump(); } }
      }
      if (beat === BEAT.SHADOW) shadowUpdate(d);
      if (beat === BEAT.WAIT) waitUpdate(d, p);
      if (beat === BEAT.EMERGE) emergeUpdate(d);
      last = { x: p.x, z: p.z };
      if (beat !== BEAT.CLICK && beat !== BEAT.SHADOW && beat !== BEAT.EMERGE && beat !== BEAT.TOLD) idle += d;
      if (idle >= NUDGE_S) nudge();
      const next = beatAfter(beat, { sniffed, dug, fitted, glowed, prints: lit, shadowed, still, out });
      if (next !== beat) enter(next);
      const L = life()?.story;
      if (L) {
        L.icon('digby', stage[beat][0]);
        L.look(stage[beat][1]);
        L.icon('dottie', beat >= BEAT.EMERGE ? 'heart' : null);
        L.dottie(beat >= BEAT.WAIT ? dottie : null); // (she is in her place behind the tree from the moment the shadow has stopped: the herd's own Dottie is out of sight in the meadow)
      }
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Digby only points and Dottie only rumbles)
    cue: () => bonebrookCue({ beat, holding: host.holding(), boneLying, prints: lit }),
    dispose() {
      gone = true;
      const L = life()?.story;
      L?.dottie(null); L?.icon('digby', null); L?.icon('dottie', null); L?.look(null);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, idle, lit, still, risen, sniffed, dug, fitted, glowed, shadowed, out, boneLying, dottie: { ...dottie }, heap: heap.visible, glint: star.visible, toes: toes.visible, glow: ball.visible, shadow: shadow.visible, rings: rings.filter((r) => r.visible).length }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
