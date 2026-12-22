// THE BALLOON MORNING (Chimney Valley's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?chimneyvale=1 with the world). Nobody speaks: Berrin the balloon keeper and the
// baker point, hum and nod (a bubble: a bun, a red line, a yellow bow, a basket). Three steps, any pace, always ending well:
//   1 The Quiet Field         the lane smells of bread; the baker's warm bun is hers to carry to Berrin (a cheer, never needed); at the field one of the six baskets (drawn by this walk's seed) still has loose red lines: reading which is step 1
//   2 Three Little Knots      carry each red line to the glowing stake and tie it (a soft chime each, a yellow bow); a line set down anywhere stays; the third tie fills the balloon and the basket rises a little and floats snug on its ropes
//   3 The Valley From Low Down step into the basket for one slow lap at 5 m on its three ropes (the ride kit, ride.js), with a level camera; "Come down" lowers it over 4 s; a small card, "A Morning of Balloons"; ride again whenever
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself (a breeze ties a line; the card comes). No random number but the host's seeded stream, no clock (the caller's dt).
// Reduced motion gives the end states (a still basket, top height 2 m, no flutter or pulse).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { RINGS } from '../../world/chimneyvaleplan.js';
import { BEAT, NUDGE_S, SEE_R, LINES, REACH, LIFT, RIM_H, ringFor, stakesFor, linesFor, stoolFor, ovalFor, BUN_AT, KEEPER_AT, beatAfter } from './beats.js';
import { redLine, bun as makeBun, bow as makeBow, halo, stool as makeStool, basket as makeBasket, bubble } from './props.js';
import { createBalloonRide } from './ride.js';
import { chimneyvaleCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const smooth = (/** @type {number} */ u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
const tiedLine = (/** @type {number} */ k) => (k === 0 ? phrase('chimneyvale.story.tied1') : k === 1 ? phrase('chimneyvale.story.tied2') : phrase('chimneyvale.story.tied3'));

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void }, player?: import('../../world/ridekit.js').Rider, camera?: import('three').Camera }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xfff2c0, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };

  // ---- this walk's waiting basket (the host's own seeded draw: the field changes between visits without a save) ------------------------------------------------------------------------------------------------
  const ring = ringFor(host.rng());
  const home = RINGS[ring], stakes = stakesFor(ring), lineAt = linesFor(ring), stoolAt = stoolFor(ring), oval = ovalFor(ring);
  const side = /** @type {1 | -1} */ (ring < 3 ? -1 : 1);

  // ---- the things she finds in the world --------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const stool = host.add(makeStool());
  stool.position.set(stoolAt.x, gy(stoolAt), stoolAt.z);
  const basket = makeBasket(side);
  host.add(basket.group);
  for (const t of basket.tethers) host.add(t);
  host.add(basket.mist);
  const cx = oval.reduce((s, p) => s + p.x, 0) / oval.length, cz = oval.reduce((s, p) => s + p.z, 0) / oval.length;
  basket.mist.position.set(cx, gy({ x: cx, z: cz }) + 2.8, cz);
  host.addCollider({ x: home.x, z: home.z, r: 0.75 }); // the basket's own solid circle (she steps in from the stool)
  const bows = stakes.map((s) => { const b = host.add(makeBow()); b.position.set(s.x, gy(s) + 0.82, s.z); return b; });
  const stakeGlow = stakes.map((s) => { const h = host.add(halo(0.38)); h.position.set(s.x, gy(s) + 0.86, s.z); h.visible = false; return h; });
  const lineGlow = lineAt.map((p) => { const h = host.add(halo(0.5)); h.position.set(p.x, gy(p) + 0.2, p.z); return h; });
  const bub = bubble();
  host.add(bub.group);
  const lineMeshes = lineAt.map((p, i) => {
    const m = redLine();
    host.addItem({ id: `line${i}`, kind: 'ribbon', label: phrase('chimneyvale.item.line'), mesh: m, x: p.x, z: p.z });
    return m;
  });
  host.addItem({ id: 'bun', kind: 'ribbon', label: phrase('chimneyvale.item.bun'), mesh: makeBun(), x: BUN_AT.x, z: BUN_AT.z });

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.QUIET);
  let idle = 0, clock = 0, tied = 0, fillT = -1, read = false, risen = false, bunTaken = false, bunGiven = false, ridingSaid = false;
  /** @type {Set<string>} */ const done = new Set();
  const progress = () => { idle = 0; };
  const holding = () => host.holding();
  const lineIds = [0, 1, 2].map((i) => `line${i}`);

  const ride = createBalloonRide({
    ground: (x, z) => host.ground.y(x, z), player: walk.player, reducedMotion: reduced, ring,
    say: (line) => { say('look', at(home, 1.4), { line }); },
    onRisen: () => { risen = true; progress(); },
    onDown: (finished) => { ridingSaid = false; say('give', at(stoolAt, 0.8), { line: finished ? phrase('chimneyvale.story.land') : undefined }); },
  });

  function tie(/** @type {string} */ id) {
    if (done.has(id) || tied >= LINES) return -1;
    done.add(id);
    host.removeItem(id);
    const k = tied++;
    bows[k].visible = true;
    basket.tethers[k].visible = true;
    progress();
    walk.audio?.chime?.();
    sparkle(at(stakes[k], 0.9), 0xfff2a0, 10);
    if (tied >= LINES) { fillT = reduced ? LIFT.FILL_S : 0; walk.audio?.findChime?.(); sparkle(at(home, 2.4), 0xf6c0c8, 16); }
    return k;
  }
  /** The tie and its answer in the world: a soft ring at the stake, the line of the step. */
  const answerTie = (/** @type {number} */ k) => { if (k >= 0) say('use', at(stakes[k], 1.1), { line: tiedLine(k) }); };
  /** The lines that are not tied yet and still lie in the world (or are in her mouth). */
  const loose = () => lineIds.filter((id) => !done.has(id));
  const giveBun = () => { bunGiven = true; host.removeItem('bun'); progress(); say('give', at(KEEPER_AT, 1.4), { line: phrase('chimneyvale.story.given') }); walk.audio?.findChime?.(); };

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.TOLD) { walk.audio?.findChime?.(); sparkle(at(home, 6), 0xffe9a8, 18); host.say(phrase('chimneyvale.story.told')); }
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.QUIET) { read = true; host.say(phrase('chimneyvale.story.field')); }
    else if (beat === BEAT.KNOTS) {
      const id = holding()?.startsWith('line') ? /** @type {string} */ (holding()) : loose()[0];
      if (id) { host.say(phrase('chimneyvale.story.gust')); answerTie(tie(id)); }
    } else if (beat === BEAT.VALLEY && ride.ready) risen = true;
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const lit = () => (tied < LINES ? stakes[tied] : null);
  function act(/** @type {Pt} */ p) {
    const held = holding();
    if (held?.startsWith('line') && beat === BEAT.KNOTS && lit() && dist(p, /** @type {Pt} */ (lit())) <= REACH.stake) return { text: phrase('chimneyvale.prompt.tie'), run: () => { answerTie(tie(/** @type {string} */ (held))); } };
    if (held === 'bun' && !bunGiven && dist(p, KEEPER_AT) <= REACH.keeper) return { text: phrase('chimneyvale.prompt.give'), run: giveBun };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const lyingLines = () => lineIds.map((id, i) => ({ id, ...lineAt[i] })).filter((l) => !done.has(l.id) && holding() !== l.id);
  const goals = () => {
    if (beat === BEAT.QUIET) return [home];
    if (beat === BEAT.KNOTS) return holding()?.startsWith('line') && lit() ? [/** @type {Pt} */ (lit())] : lyingLines();
    if (beat === BEAT.VALLEY) return [stoolAt];
    return [];
  };

  // ---- drawing (every frame) -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const rim = { x: 0, y: 0, z: 0 };
  function draw(/** @type {number} */ dt) {
    const r = ride.rider.ride, k = fillT < 0 ? 0 : Math.min(1, fillT / LIFT.FILL_S);
    basket.fill(k);
    const lift = ride.ready || ride.phase !== 'rest' ? ride.lift : LIFT.REST * smooth(k);
    const bob = reduced || lift < 1 ? 0 : 0.03 * Math.sin(clock * 1.3);
    basket.group.position.set(r.x, gy(r) + lift + bob, r.z);
    rim.x = r.x; rim.y = gy(r) + lift + bob + RIM_H; rim.z = r.z;
    basket.tethers.forEach((t, i) => t.between({ x: stakes[i].x, y: gy(stakes[i]) + 0.82, z: stakes[i].z }, rim));
    const m = /** @type {import('three').MeshBasicMaterial} */ (basket.mist.material), mist = 0.3 * smooth((lift - 1) / 3);
    m.opacity = mist; basket.mist.visible = mist > 0.01;
    // the glow and the flutter: the loose lines' warm halos pulse, their tails flutter; the lit stake pulses
    const lying = new Set(lyingLines().map((l) => l.id));
    lineGlow.forEach((h, i) => { h.visible = lying.has(lineIds[i]) && beat <= BEAT.KNOTS; h.pulse(clock + i, reduced); });
    lineMeshes.forEach((m2, i) => m2.flutter(reduced || done.has(lineIds[i]) ? 0 : Math.sin(clock * 3.1 + i * 2) * 0.9));
    stakeGlow.forEach((h, i) => { h.visible = beat === BEAT.KNOTS && i === tied; h.pulse(clock, reduced); });
    // Berrin's bubble: what she points at
    const held = holding();
    /** @type {'bun' | 'line' | 'bow' | 'basket' | null} */ let icon = null; let spot = at(home, 2.4);
    if (!ride.riding && !gone) {
      if (beat === BEAT.QUIET) { icon = !bunTaken && !bunGiven ? 'bun' : 'basket'; spot = icon === 'bun' ? at(BUN_AT, 1.4) : at(home, 2.4); }
      else if (beat === BEAT.KNOTS) { if (held?.startsWith('line') && lit()) { icon = 'bow'; spot = at(/** @type {Pt} */ (lit()), 1.5); } else { const l = lyingLines()[0]; icon = 'line'; spot = l ? at(l, 1.4) : at(home, 2.4); } }
      else if (beat === BEAT.VALLEY && ride.ready && ride.phase === 'rest') { icon = 'basket'; spot = at(stoolAt, 2.0); }
    }
    bub.show(icon);
    bub.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
    void dt;
  }

  host.say(phrase('chimneyvale.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      // step 1: she has read which basket it is (she is near the field and the glow and the flutter are in view)
      if (!read && dist(p, home) <= SEE_R) { read = true; progress(); host.say(phrase('chimneyvale.story.field')); walk.audio?.findChime?.(); }
      if (!bunTaken && holding() === 'bun') { bunTaken = true; progress(); host.say(phrase('chimneyvale.story.bun')); }
      // the third tie: the balloon fills (a slow ease), and then the step is open
      if (fillT >= 0 && !ride.ready) { fillT += d; if (fillT >= LIFT.FILL_S) { ride.ready = true; host.say(phrase('chimneyvale.story.step')); } }
      ride.frame(d, walk.camera, host.session);
      if (ride.riding && ride.phase === 'rise' && !ridingSaid) { ridingSaid = true; progress(); host.say(phrase('chimneyvale.story.rise')); if (bunGiven) say('give', at(home, 2), { line: phrase('chimneyvale.story.bunup') }); }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD && !ride.riding) nudge();
      const next = beatAfter(beat, { read, tied, risen });
      if (next !== beat) enter(next);
      draw(d);
    },
    prompt(/** @type {Pt} */ p) {
      const rp = ride.promptAt({ x: p.x, y: /** @type {{ y?: number }} */ (p).y ?? 0, z: p.z }); // (the kit's own offer is always asked, so a press never meets a stale one)
      lastAct = ride.riding ? null : act(p);
      return lastAct?.text ?? rp;
    },
    interact() { if (lastAct) lastAct.run(); else ride.interact(); lastAct = null; },
    jump: () => ride.riding, // no jumping out in mid-air: the paw is taken while she is in the basket
    meow() {}, // (calling: the help is the cue marks'; Berrin only points)
    cue: () => chimneyvaleCue({ beat, ring: home, stake: lit(), stool: stoolAt, holding: holding(), lines: lyingLines(), ready: ride.ready }),
    dispose() {
      gone = true;
      ride.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get ring() { return ring; },
    get ride() { return ride; },
    get state() { return { beat, tied, read, risen, ready: ride.ready, idle, fillT, bunTaken, bunGiven, phase: ride.phase, lift: ride.lift }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
