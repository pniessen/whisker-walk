// THE LANTERN WALK (Mangrove Boardwalk; a lazy chunk on the place story host, docs/story-host.md; the design is section 6 of docs/superpowers/specs/2026-12-10-mangrove-boardwalk-design.md). Brine, the keeper cat of the stilt hut, keeps
// the lanterns along the boardwalk, and the storms have left them dark. She never talks: she hums, points, nods and rings a little bell (her bubble: a lantern). Six lanterns, four stages:
//   1 A dark walk    the Landing's lantern and the Long Walk's: the sky warms a little with each        2 The first gap   hop the broken span (either chain) to the Heron Bend's lantern; the heron steps aside, two fireflies arrive
//   3 The low path   the Fork's lantern, then one more: on the low spur when the real tide is out, on the upper loop when it is in. Never shut: both are always open to walk, and both finish the stage
//   4 The hut        the last lantern, at the hut; the fireflies fill the roots and Brine curls up in her hammock. A finale, no score.
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk, all four stages in one; no danger, no chase, no loss, no timer, and a missed day costs nothing.
// The tide is the real one (src/tide.js, the Tidepool Cove's module: no second one), read ONCE when the walk starts. The dusk (sky and haze) deepens with the lanterns lit and is put back when the walk ends.
// A lantern is lit by a press beside it (no carrying, no hop to hit, nothing to miss), so the story cannot stall: whatever she does, the next dark lantern is where Brine points, and the cue marks lead her there.
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import { tideLevelAt, cleanLevel } from '../../tide.js';
import { skyBackground } from '../../render/sky.js';
import { LOOK } from '../../world/mangroveboardwalkplan.js';
import './words.js';
import { BEAT, TOTAL, FADE_S, DUSK_S, WALK_MPS, stageLanterns, tideIsLow, beatAfter, duskStep, fireflyCount, ramp, mix } from './beats.js';
import { LANTERNS, REACH, HAMMOCK, LAMP_Y, HUT_LAMP_Y, FIREFLY_MAX, ROOT_HOMES } from './spots.js';
import { lantern, brine as makeBrine, bubble as makeBubble, fireflies as makeFireflies } from './props.js';
import { mangroveCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests), and the tide a test hands in (`level` 0 low .. 1 high; null: the real one). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null), tide: /** @type {number | null} */ (null) };

const DUSK = Object.freeze({ top: 0x5e4a7a, horizon: 0xf0a070 }); // the last of the light: violet overhead, rose and amber at the haze
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void }, camera?: { position: Pt } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const level = cleanLevel(running.tide) ?? tideLevelAt(Date.now()); // the real tide, read once
  const low = tideIsLow(level);
    const all = Object.values(LANTERNS).filter((l) => l.id !== (low ? LANTERNS.loop.id : LANTERNS.spur.id)); // (the lantern the tide does not ask for is never drawn)

  // ---- the lanterns: each a post with a dark lamp (the hut's own post is the world's: only its lamp is the story's) --------------------------------------------------------------------------------------
  const lamps = new Map(all.map((l) => {
    const p = lantern(l.post, l.post ? LAMP_Y : HUT_LAMP_Y);
    p.group.position.set(l.at.x, gy(l.deck), l.at.z);
    host.add(p.group);
    if (l.post) host.addCollider({ x: l.at.x, z: l.at.z, r: 0.15 });
    p.set(0);
    return [l.id, p];
  }));
  const lampAt = (/** @type {import('./spots.js').Lantern} */ l) => ({ x: l.at.x + (l.post ? 0.26 : 0), y: gy(l.deck) + (l.post ? LAMP_Y : HUT_LAMP_Y), z: l.at.z });

  // ---- Brine, her bubble and the fireflies ----------------------------------------------------------------------------------------------------------------------------------------------------------------
  const cat = makeBrine();
  host.add(cat.group);
  const bubble = makeBubble();
  host.add(bubble);
  const flies = makeFireflies();
  host.add(flies.object);

  // ---- the story's state (in memory only) ------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.DARK);
  const lit = /** @type {Set<string>} */ (new Set());
  const order = /** @type {string[]} */ ([]); // the ids in the order they were lit
  const litT = /** @type {Map<string, number>} */ (new Map());
  const DARK_GLINT_S = 2.5; // seconds between the glints on the dark lanterns
  let glintT = 0;
  let clock = 0, gone = false, dusk = 0, duskShown = -1, ended = false;
  const was = { bg: host.scene.background, fog: /** @type {import('three').Color | null} */ (host.scene.fog ? host.scene.fog.color.clone() : null) };
  let stand = { x: LANTERNS.landing.brine.x, z: LANTERNS.landing.brine.z, y: gy(LANTERNS.landing.brine) };
  let from = { ...stand }, to = { ...stand }, travelled = 0, span = 0, yaw = Math.PI / 2;
  let flyN = 0;
  const flyHome = /** @type {{ x: number, y: number, z: number, r: number }[]} */ ([]);

  const goalsNow = () => /** @type {import('./spots.js').Lantern[]} */ (stageLanterns(beat, low).filter((id) => !lit.has(id)).map((id) => all.find((l) => l.id === id)).filter((l) => !!l));
  const goalPts = () => goalsNow().map((l) => ({ x: l.at.x, z: l.at.z }));

  /** Brine's next place: beside the next dark lantern, or the hammock when the walk is lit. */
  function sendBrine() {
    const g = goalsNow()[0];
    const spot = g ? g.brine : HAMMOCK;
    const end = { x: spot.x, z: spot.z, y: g ? gy(g.brine) : gy(HAMMOCK) + 0.75 };
    from = { ...stand };
    to = end;
    span = dist(from, to);
    travelled = reduced ? span : 0;
  }
  sendBrine();

  // ---- the dusk: the sky and the haze take on the evening a twelfth at a time (at most thirteen paintings, each freed when the next comes) -----------------------------------------------------------------
  function paintDusk(/** @type {number} */ k) {
    try {
      const next = skyBackground(mix(LOOK.top, DUSK.top, k), mix(LOOK.horizon, DUSK.horizon, k));
      host.scene.background = next; // (the sky module keeps each painting for the next time: nothing here to free)
    } catch { /* no canvas (a test, a headless run): the sky stays as it was, the lanterns still glow */ }
    if (host.scene.fog) host.scene.fog.color.setHex(mix(LOOK.horizon, DUSK.horizon, k));
  }
  function duskUpdate(/** @type {number} */ dt) {
    const target = duskStep(lit.size);
    if (reduced) dusk = target; else dusk += Math.sign(target - dusk) * Math.min(Math.abs(target - dusk), (dt / DUSK_S) * (1 / TOTAL));
    const shown = Math.round(dusk * 12) / 12;
    if (shown !== duskShown) { duskShown = shown; paintDusk(shown); }
  }

  // ---- lighting a lantern -----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function light(/** @type {import('./spots.js').Lantern} */ l) {
    if (lit.has(l.id)) return;
    lit.add(l.id); order.push(l.id); litT.set(l.id, 0);
    walk.audio?.chime?.();
    const at = lampAt(l);
    const next = beatAfter(beat, lit, low);
    say('use', at);
    if (next !== beat) enter(next);
    else if (lit.size === 1) host.say(phrase('mangroveboardwalk.story.first')); // (the first lantern of the walk)
  }
  function enter(/** @type {number} */ next) {
    beat = next;
    if (next === BEAT.HOP) host.say(phrase('mangroveboardwalk.story.near'));
    else if (next === BEAT.FORK) host.say(phrase('mangroveboardwalk.story.bend'));
    else if (next === BEAT.LOW) host.say(phrase(low ? 'mangroveboardwalk.story.spur' : 'mangroveboardwalk.story.loop'));
    else if (next === BEAT.HUT) { walk.audio?.trill?.(0.5); host.say(phrase('mangroveboardwalk.story.hut')); }
    else if (next === BEAT.TOLD) {
      ended = true;
      walk.audio?.findChime?.();
      say('success', lampAt(LANTERNS.hut));
      host.say(phrase('mangroveboardwalk.story.told'));
    }
    sendBrine();
  }

  // ---- what each frame shows ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function glowUpdate(/** @type {number} */ dt) {
    for (const [id, t] of litT) {
      if (t >= FADE_S) continue;
      const n = t + dt;
      litT.set(id, n);
      lamps.get(id)?.set(ramp(n, FADE_S, reduced));
    }
  }
  function brineUpdate(/** @type {number} */ dt) {
    if (travelled < span) travelled = Math.min(span, travelled + WALK_MPS * dt);
    const k = span > 0 ? travelled / span : 1;
    const hop = span > 6 && k < 1 ? Math.sin(k * Math.PI) * 0.35 : 0; // a long way is a trot with a little leap in it (she crosses the broken span in one)
    stand = { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k, y: from.y + (to.y - from.y) * k };
    const goal = goalsNow()[0];
    if (k < 1 && span > 0) yaw = Math.atan2(to.x - from.x, to.z - from.z);
    else if (goal) yaw = Math.atan2(goal.at.x - stand.x, goal.at.z - stand.z); // (she faces the lantern she points at)
    else yaw = Math.PI * 0.5; // (the walk is lit: she lies in her hammock, looking out to the sea)
    cat.group.position.set(stand.x, stand.y + hop, stand.z);
    cat.group.rotation.y = yaw;
    cat.bob(clock, reduced);
    cat.lie(beat === BEAT.TOLD && k >= 1 ? 1 : 0);
    const cam = walk.camera?.position;
    bubble.visible = beat < BEAT.TOLD;
    bubble.position.set(stand.x, stand.y + hop + 1.0 + (reduced ? 0 : Math.sin(clock * 2) * 0.04), stand.z);
    bubble.rotation.y = cam ? Math.atan2(cam.x - stand.x, cam.z - stand.z) : 0;
  }
  function fliesUpdate() {
    const n = fireflyCount(lit.size, beat === BEAT.TOLD, FIREFLY_MAX);
    if (n !== flyN) { // new fireflies come: each home is a lit lantern (the first ones) or, at the end, the roots beside the walk
      flyN = n;
      flyHome.length = 0;
      for (let i = 0; i < n; i++) {
        const root = beat === BEAT.TOLD && i >= 8;
        if (root) { const h = ROOT_HOMES[i % ROOT_HOMES.length]; flyHome.push({ x: h.x, y: 2.5, z: h.z, r: 1.4 }); } else {
          const l = all.find((q) => q.id === order[i % Math.max(1, Math.min(order.length, 5))]) ?? LANTERNS.bend;
          const a = lampAt(l);
          flyHome.push({ x: a.x, y: a.y + 0.1, z: a.z, r: 0.7 + (i % 3) * 0.35 });
        }
      }
      flies.show(n);
    }
    const t = reduced ? 0 : clock;
    for (let i = 0; i < flyN; i++) {
      const h = flyHome[i], w = t * (0.5 + (i % 4) * 0.12) + i * 2.399;
      flies.place(i, h.x + Math.cos(w) * h.r, h.y + Math.sin(w * 1.3) * 0.3, h.z + Math.sin(w * 0.9) * h.r);
    }
    if (flyN) /** @type {import('three').BufferAttribute} */ (flies.object.geometry.attributes.position).needsUpdate = true;
  }

  // ---- what she is offered ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const l = goalsNow().find((q) => dist(p, q.at) <= REACH);
    if (!l) return null;
    return { text: phrase('mangroveboardwalk.prompt.light'), run() { light(l); } };
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  host.say(phrase('mangroveboardwalk.story.look'));
  const live = {
    targets: () => goalPts(),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ _p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      glowUpdate(d);
      duskUpdate(d);
      brineUpdate(d);
      fliesUpdate();
      // a dark lantern can be told from afar: a small warm glint on each unlit lantern of this stage, every few seconds
      glintT += d;
      if (!reduced && glintT >= DARK_GLINT_S) {
        glintT = 0;
        for (const l of goalsNow()) (/** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session)).fx?.burst(lampAt(l), 0xf3d58a, 6);
      }
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Brine only hums)
    cue: () => mangroveCue({ beat, brine: stand, goal: goalPts()[0] ?? null, lit: lit.size }),
    dispose() {
      gone = true;
      host.scene.background = was.bg;
      if (was.fog && host.scene.fog) host.scene.fog.color.copy(was.fog);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, low, level, lit: [...lit], order: [...order], dusk: duskShown, fireflies: flyN, brine: { ...stand }, told: ended, goals: goalPts() }; },
    light(/** @type {string} */ id) { const l = all.find((q) => q.id === id); if (l) light(l); },
  };
  running.now = live;
  return live;
}

export const story = { start };
