// THE QUIET CHIMES (Bamboo Mist's story, design section 5; a lazy chunk on the place story host, docs/story-host.md; behind ?bamboo=1 with the place). Nobody speaks: the frog hops and points its nose, the heron lifts and glides, the tabby
// stretches and steps out, and the chimes ring (the guides' bubble: a chime, then a note). Three wind-chimes are gone from the grove's three posts; she finds one by the stream, one at the heron's post, one in the tabby's basket, and hangs
// each on a free post, in ANY order. With all three hung the wind plays the three-note figure, the heron comes back to its post, and the tabby purrs.
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing (the design's one stage a day
// has no saved day to count, so all three finds are open on every walk). It cannot stall: 90 seconds without a step forward and the story takes the next step itself. No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { FIND, FINDS, NUDGE_S, HOP_S, GLIDE_S, STRETCH_S, STEP_S, NOTE_GAP_S, GUST_S, TOLD_S, REEDS, FROG_SPOT, FROG_PAD, FROG_NEAR, HERON_FOOT, HERON_NEAR, POND_SPOT, BASKET_AT, BASKET_REACH, RAIL, HOOK_REACH, HEIGHT, CHIME_ID, CHIME_AT, freePost, ramp, lerp2 } from './beats.js';
import { chime, lyingChime, lilyPad, frog, bubble } from './props.js';
import { bambooCue } from './cue.js';
import { CHIME_POSTS } from '../../world/bamboomistplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ story?: { heron(at: { x: number, y: number, z: number, yaw: number } | null): void, tabby(at: { x: number, z: number, yaw: number } | null, stretch?: number): void } }} BambooLife */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const yawTo = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.atan2(b.x - a.x, b.z - a.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, peep?: (v?: number) => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: BambooLife }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const life = () => session.areaLife?.story ? session.areaLife : null;

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------
  const pad = host.add(lilyPad());
  pad.position.set(FROG_PAD.x, gy(FROG_PAD), FROG_PAD.z);
  const fr = frog();
  fr.group.position.set(FROG_SPOT.x, gy(FROG_SPOT), FROG_SPOT.z);
  fr.group.rotation.y = yawTo(FROG_SPOT, FROG_PAD);
  host.add(fr.group);
  const inReeds = host.add(lyingChime()); // the first chime, half in the reeds under the frog (the carried one takes its place)
  inReeds.position.set(REEDS.x, gy(REEDS), REEDS.z);
  const onPost = host.add(chime().group); // the second hangs from the heron's post, just under its feet
  onPost.position.set(HERON_FOOT.x + 0.2, HEIGHT.post - 0.3, HERON_FOOT.z);
  onPost.scale.setScalar(1.3);
  const bub = bubble();
  host.add(bub.group);
  const hooks = CHIME_POSTS.map((q) => ({ x: q.x + 0.62, y: q.h - 0.17, z: q.z }));
  /** @type {(ReturnType<typeof chime> | null)[]} */ const hangs = [null, null, null]; // the chime on each post's hook

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  const open = [true, true, true]; // a find not yet uncovered, by find
  const out = [false, false, false]; // its chime lies in the world, by find
  const done = [false, false, false]; // its chime is hung, by find
  const hung = [false, false, false]; // a post holds a chime, by post
  let idle = 0, clock = 0, hopT = -1, heronT = -1, heronBack = false, tabbyT = -1, swayT = -1, figureT = -1, toldT = -1, told = false, purred = false, lastFigure = 0;
  /** @type {number[]} */ let notes = []; // the seconds (on the story's clock) at which a chime note is still to sound
  const progress = () => { idle = 0; };
  const count = () => hung.filter(Boolean).length;
  const note = (/** @type {number} */ n) => { for (let i = 0; i < n; i++) notes.push(clock + i * NOTE_GAP_S); };

  function lay(/** @type {number} */ i) {
    out[i] = true;
    if (i === FIND.FROG) inReeds.removeFromParent();
    else if (i === FIND.HERON) onPost.removeFromParent();
    host.addItem({ id: CHIME_ID[i], kind: 'ribbon', label: phrase('bamboo.item.chime'), mesh: lyingChime(), x: CHIME_AT[i].x, z: CHIME_AT[i].z });
  }
  function hopFrog() {
    if (!open[FIND.FROG]) return;
    open[FIND.FROG] = false; hopT = 0; progress();
    say('look', at(FROG_SPOT, 0.3), { line: phrase('bamboo.story.frog') });
  }
  function liftHeron() {
    if (!open[FIND.HERON]) return;
    open[FIND.HERON] = false; heronT = 0; progress();
    say('look', at(HERON_FOOT, HEIGHT.post), { line: phrase('bamboo.story.heron') });
  }
  function wakeTabby() {
    if (!open[FIND.TABBY]) return;
    open[FIND.TABBY] = false; tabbyT = 0; progress();
    say('use', at(BASKET_AT, 0.6), { line: phrase('bamboo.story.tabby') });
  }
  function hangOn(/** @type {number} */ post, /** @type {number} */ find) {
    host.removeItem(CHIME_ID[find]);
    out[find] = false; done[find] = true; hung[post] = true; progress();
    const c = chime();
    c.group.position.set(hooks[post].x, hooks[post].y, hooks[post].z);
    c.group.scale.setScalar(1.4);
    host.add(c.group);
    hangs[post] = c;
    swayT = 0;
    note(count());
  }
  const hangLine = (/** @type {number} */ n) => (n === 1 ? phrase('bamboo.story.hang1') : n === 2 ? phrase('bamboo.story.hang2') : phrase('bamboo.story.hang3'));
  /** Hangs the chime she carries (or `find`'s) on the free post nearest (or `post`): the press that answers with a note, a ring and a line. */
  function hangHeld(find = heldFind(), post = freePost(host.cat.position, hung)) {
    if (find === null || post < 0) return;
    hangOn(post, find);
    const n = count();
    say(n === 3 ? 'success' : 'give', { x: hooks[post].x, y: hooks[post].y, z: hooks[post].z }, { line: hangLine(n) });
  }
  /** The find whose chime she holds (or null). */
  const heldFind = () => { const h = host.holding(); const i = h ? CHIME_ID.indexOf(h) : -1; return i < 0 ? null : i; };

  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    const h = heldFind();
    if (h !== null) { hangHeld(h); return; }
    const lying = out.findIndex((v, i) => v && !done[i]);
    if (lying >= 0) { hangHeld(lying, freePost(CHIME_AT[lying], hung)); return; }
    if (open[FIND.FROG]) hopFrog();
    else if (open[FIND.HERON]) liftHeron();
    else if (open[FIND.TABBY]) wakeTabby();
  }

  // ---- the guides' poses ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const heronPose = (/** @type {number} */ k, /** @type {boolean} */ back) => {
    const a = back ? POND_SPOT : HERON_FOOT, b = back ? HERON_FOOT : POND_SPOT, p = lerp2(a, b, k);
    const y0 = back ? 0 : HEIGHT.post, y1 = back ? HEIGHT.post : 0;
    return { x: p.x, y: y0 + (y1 - y0) * k + (reduced ? 0 : Math.sin(k * Math.PI) * 1.4), z: p.z, yaw: yawTo(a, b) };
  };
  const guideAt = () => ({
    frog: hopT >= 0 && hopT < HOP_S ? lerp2(FROG_SPOT, FROG_PAD, ramp(hopT, HOP_S, reduced)) : open[FIND.FROG] ? FROG_SPOT : FROG_PAD,
    heron: heronT < 0 ? HERON_FOOT : heronBack ? (heronT >= GLIDE_S ? HERON_FOOT : lerp2(POND_SPOT, HERON_FOOT, ramp(heronT, GLIDE_S, reduced))) : (heronT >= GLIDE_S ? POND_SPOT : lerp2(HERON_FOOT, POND_SPOT, ramp(heronT, GLIDE_S, reduced))),
    tabby: tabbyT < STRETCH_S ? BASKET_AT : lerp2(BASKET_AT, RAIL, ramp(tabbyT - STRETCH_S, STEP_S, reduced)),
  });

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const h = heldFind(), post = h === null ? -1 : freePost(p, hung);
    if (h !== null && post >= 0 && dist(p, CHIME_POSTS[post]) <= HOOK_REACH) return { text: phrase('bamboo.prompt.hang'), run: hangHeld };
    if (open[FIND.TABBY] && dist(p, BASKET_AT) <= BASKET_REACH) return { text: phrase('bamboo.prompt.sit'), run: wakeTabby };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    const h = heldFind();
    if (h !== null) { const i = freePost(host.cat.position, hung); return i >= 0 ? [CHIME_POSTS[i]] : []; }
    const lying = CHIME_AT.filter((_, i) => out[i] && !done[i]);
    if (lying.length) return lying;
    return [REEDS, HERON_FOOT, BASKET_AT].filter((_, i) => open[i]);
  };

  host.say(phrase('bamboo.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      const L = life()?.story;
      // the finds open as she steps close (the frog and the heron), or when she sits by the basket (the tabby)
      if (open[FIND.FROG] && dist(p, FROG_SPOT) <= FROG_NEAR) hopFrog();
      if (open[FIND.HERON] && dist(p, HERON_FOOT) <= HERON_NEAR) liftHeron();
      if (hopT >= 0 && hopT < HOP_S) {
        hopT += d;
        fr.hop(ramp(hopT, HOP_S, reduced));
        const q = guideAt().frog;
        fr.group.position.set(q.x, gy(q), q.z);
        if (hopT >= HOP_S) { fr.hop(0); fr.group.position.y = gy(FROG_PAD) + 0.06; lay(FIND.FROG); }
      }
      if (heronT >= 0 && heronT < GLIDE_S) {
        heronT += d;
        const k = ramp(heronT, GLIDE_S, reduced);
        L?.heron(heronPose(k, heronBack));
        if (heronT >= GLIDE_S) {
          if (heronBack) L?.heron(null); // (home on its post: the life's own pose again)
          else { L?.heron({ x: POND_SPOT.x, y: 0, z: POND_SPOT.z, yaw: yawTo(HERON_FOOT, POND_SPOT) }); lay(FIND.HERON); }
        }
      }
      if (tabbyT >= 0 && tabbyT < STRETCH_S + STEP_S) {
        tabbyT += d;
        const g = guideAt().tabby;
        const k = tabbyT < STRETCH_S ? (reduced ? 1 : Math.sin((tabbyT / STRETCH_S) * Math.PI)) : 0;
        L?.tabby({ x: g.x, z: g.z, yaw: tabbyT < STRETCH_S ? -0.6 : yawTo(BASKET_AT, RAIL) }, k);
        if (tabbyT >= STRETCH_S + STEP_S) { L?.tabby({ x: RAIL.x, z: RAIL.z, yaw: -1.4 }, 0); lay(FIND.TABBY); }
      }
      // the chimes: a note is due, and the hung ones sway after it (a gust)
      const due = notes.filter((n) => n <= clock);
      if (due.length) { notes = notes.filter((n) => n > clock); for (let i = 0; i < due.length; i++) walk.audio?.chime?.(); }
      if (swayT >= 0) swayT += d;
      hangs.forEach((c, i) => { if (c) c.sway(reduced ? 0 : Math.sin(clock * 2.2 + i) * 0.18 * Math.max(0.25, Math.exp(-swayT / 6))); });
      // all three hung: the wind plays the figure, the heron comes home, the frogs sing, the tabby purrs; then the story is told
      if (count() === FINDS) {
        if (toldT < 0) { toldT = 0; figureT = 0; heronT = 0; heronBack = true; }
        toldT += d;
        if (!told && toldT >= TOLD_S) {
          told = true;
          walk.audio?.peep?.(0.5);
          walk.audio?.trill?.(0.4);
          say('success', at(HERON_FOOT, 1), { line: phrase('bamboo.story.told') });
          purred = true;
        }
        if (toldT >= GUST_S * (lastFigure + 1)) { lastFigure++; note(3); }
      }
      if (idle >= NUDGE_S && !told) nudge();
      // the bubble floats over whoever is guiding now, showing a chime (a note once it is told)
      const g = guideAt();
      const who = open[FIND.FROG] ? g.frog : open[FIND.HERON] ? g.heron : open[FIND.TABBY] ? g.tabby : [g.frog, g.heron, g.tabby][Math.max(0, out.findIndex((v, i) => v && !done[i]))];
      bub.show(count() === FINDS ? 'note' : 'chime');
      bub.group.position.set(who.x, gy(who) + (who === g.heron ? (open[FIND.HERON] ? HEIGHT.post + 1.9 : 2.6) : 1.1) + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), who.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the guides only point, hop and ring)
    cue: () => { const g = guideAt(); return bambooCue({ cat: host.cat.position, holding: host.holding(), open, out, done, hung, guides: [g.frog, g.heron, g.tabby] }); },
    dispose() {
      gone = true;
      const L = life()?.story;
      L?.heron(null); L?.tabby(null, 0);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get state() { return { open: [...open], out: [...out], done: [...done], hung: [...hung], told, purred, idle, notes: notes.length, figure: figureT >= 0, heronBack, frogOnPad: hopT >= HOP_S }; },
    get beat() { return told ? 3 : count(); },
  };
  running.now = live;
  return live;
}

export const story = { start };
