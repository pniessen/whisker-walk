// THE TICKET CAT (Hazel Halt's story, design section 6; a lazy chunk on the place story host, docs/story-host.md; behind ?railwayhalt=1 with the world). Nobody speaks: the stationmaster and the hen point, hum, ring and nod
// (a bubble: a ticket, a pond, a flag). Four beats, any pace, always ending well:
//   1 The Blown Ticket   a paper ticket lies under the shelter bench; she carries it to the stationmaster, who stamps it (a green stamp)
//   2 Along the Footpath she carries the stamped ticket east along the footpath to the little post at Far End (the train ride is a later slice: the footpath is the way, as the design says it always is)
//   3 The Pond           she sits a moment by the Far End bench; the hen wades the shallows and three ducks come
//   4 Home               back on the platform the stationmaster rings her bell and the flag goes up; end
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// It cannot stall: 90 seconds without a step forward and the story takes the next step itself (a breeze carries the ticket on; the hen and the ducks come by themselves). No random number, no clock (the caller's dt).
// Reduced motion gives the end states (a still hen, still ducks, no pulse).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, REACH, TICKET_AT, MASTER_AT, POST_AT, BENCH_AT, HEN_BANK, HEN_WADE, DUCKS, beatAfter } from './beats.js';
import { ticket as makeTicket, post as makePost, halo, hen as makeHen, duck as makeDuck, bubble } from './props.js';
import { railwayhaltCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const WATER_Y = 0.04;

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });

  // ---- the things she finds in the world ------------------------------------------------------------------------------------------------------------------------------------------------------------
  const postMesh = host.add(makePost());
  postMesh.position.set(POST_AT.x, gy(POST_AT), POST_AT.z);
  const glowTicket = host.add(halo(0.8)); // (taller, so it is seen over the shelter wall from any side)
  glowTicket.position.set(TICKET_AT.x, gy(TICKET_AT) + 1.3, TICKET_AT.z);
  const glowMaster = host.add(halo(0.7));
  glowMaster.position.set(MASTER_AT.x, gy(MASTER_AT) + 1.1, MASTER_AT.z);
  glowMaster.visible = false;
  const glowPost = host.add(halo(0.55));
  glowPost.position.set(POST_AT.x, gy(POST_AT) + 1.0, POST_AT.z);
  glowPost.visible = false;
  const glowBench = host.add(halo(0.6));
  glowBench.position.set(BENCH_AT.x, gy(BENCH_AT) + 0.4, BENCH_AT.z);
  glowBench.visible = false;
  const bub = bubble();
  host.add(bub.group);
  const hen = makeHen();
  hen.visible = false;
  host.add(hen);
  const ducks = DUCKS.map((d) => { const m = makeDuck(); m.position.set(d.x, WATER_Y, d.z); m.visible = false; host.add(m); return m; });
  host.addItem({ id: 'ticket', kind: 'ribbon', label: phrase('railwayhalt.item.ticket'), mesh: makeTicket(false), x: TICKET_AT.x, z: TICKET_AT.z });

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.TICKET);
  let idle = 0, clock = 0, lingered = 0, wade = 0, ducksIn = false;
  let stamped = false, posted = false, home = false, ticketTaken = false, gone = false;
  const progress = () => { idle = 0; };

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function stamp() {
    host.removeItem('ticket');
    host.addItem({ id: 'stamped', kind: 'ribbon', label: phrase('railwayhalt.item.stamped'), mesh: makeTicket(true), x: MASTER_AT.x + 0.5, z: MASTER_AT.z + 0.5 });
    host.hold('stamped'); // (straight into her mouth; if that cannot be, it lies by the stationmaster and the cue points at it)
    stamped = true;
    progress();
    walk.audio?.findChime?.();
    say('give', at(MASTER_AT, 1.4), { line: phrase('railwayhalt.story.stamp') });
  }
  function post() {
    host.removeItem('stamped');
    posted = true;
    progress();
    walk.audio?.chime?.();
    say('give', at(POST_AT, 1.3), { line: phrase('railwayhalt.story.post') });
  }
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.POND) { hen.visible = true; hen.position.set(HEN_BANK.x, gy(HEN_BANK), HEN_BANK.z); host.say(phrase('railwayhalt.story.sit')); }
    if (next === BEAT.HOME) { host.say(phrase('railwayhalt.story.pond')); walk.audio?.trill?.(1); ducksIn = true; ducks.forEach((d) => { d.visible = true; }); wade = reduced ? 1 : wade; }
    if (next === BEAT.TOLD) { walk.audio?.findChime?.(); host.say(phrase('railwayhalt.story.told')); }
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.TICKET) { host.say(phrase('railwayhalt.story.gust')); stamp(); }
    else if (beat === BEAT.FAREND) { host.say(phrase('railwayhalt.story.gust')); post(); }
    else if (beat === BEAT.POND) lingered = 99;
    else if (beat === BEAT.HOME) home = true;
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const held = host.holding();
    if (beat === BEAT.TICKET && held === 'ticket' && dist(p, MASTER_AT) <= REACH.master) return { text: phrase('railwayhalt.prompt.stamp'), run: stamp };
    if (beat === BEAT.FAREND && held === 'stamped' && dist(p, POST_AT) <= REACH.post) return { text: phrase('railwayhalt.prompt.post'), run: post };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  // ---- drawing (every frame) ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function draw() {
    const held = host.holding();
    glowTicket.visible = beat === BEAT.TICKET && held !== 'ticket';
    glowMaster.visible = (beat === BEAT.TICKET && held === 'ticket') || (beat === BEAT.FAREND && held !== 'stamped');
    glowPost.visible = beat === BEAT.FAREND && held === 'stamped';
    glowBench.visible = beat === BEAT.POND;
    for (const h of [glowTicket, glowMaster, glowPost, glowBench]) if (h.visible) h.pulse(clock, reduced);
    // the hen walks into the shallows (3 s), then nods
    if (hen.visible) {
      const k = ducksIn ? wade : 0;
      hen.position.set(HEN_BANK.x + (HEN_WADE.x - HEN_BANK.x) * k, k > 0.6 ? WATER_Y : gy(HEN_BANK), HEN_BANK.z + (HEN_WADE.z - HEN_BANK.z) * k);
      hen.rotation.x = reduced ? 0 : 0.2 * Math.max(0, Math.sin(clock * 2.4));
    }
    ducks.forEach((d, i) => { if (d.visible) { d.position.y = WATER_Y + (reduced ? 0 : 0.03 * Math.sin(clock * 1.6 + i * 2)); d.rotation.y = reduced ? 0 : 0.6 * Math.sin(clock * 0.5 + i); } });
    // the stationmaster's bubble: what she points at
    /** @type {'ticket' | 'pond' | 'flag' | null} */ let icon = null;
    let spot = at(MASTER_AT, 2.5);
    if (!gone) {
      if (beat === BEAT.TICKET) { if (held === 'ticket') icon = 'ticket'; else { icon = 'ticket'; spot = at(TICKET_AT, 1.4); } }
      else if (beat === BEAT.FAREND) icon = 'pond';
      else if (beat === BEAT.HOME) icon = 'flag';
    }
    bub.show(icon);
    bub.group.position.set(spot.x, spot.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), spot.z);
  }

  host.say(phrase('railwayhalt.story.look'));
  const live = {
    targets: () => (beat === BEAT.TICKET ? [host.holding() === 'ticket' ? MASTER_AT : TICKET_AT] : beat === BEAT.FAREND ? [host.holding() === 'stamped' ? POST_AT : MASTER_AT] : beat === BEAT.POND ? [BENCH_AT] : beat === BEAT.HOME ? [MASTER_AT] : []).map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      if (!ticketTaken && host.holding() === 'ticket') { ticketTaken = true; progress(); host.say(phrase('railwayhalt.story.ticket')); }
      if (beat === BEAT.POND && dist(p, BENCH_AT) <= REACH.bench) { lingered += d; progress(); }
      if (beat === BEAT.HOME && dist(p, MASTER_AT) <= REACH.home) { home = true; progress(); }
      if (ducksIn && wade < 1 && !reduced) wade = Math.min(1, wade + d / 3);
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const next = beatAfter(beat, { stamped, posted, lingered, home });
      if (next !== beat) enter(next);
      draw();
    },
    prompt(/** @type {Pt} */ p) { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the stationmaster only points)
    cue: () => railwayhaltCue({ beat, holding: host.holding() }),
    dispose() {
      gone = true;
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, stamped, posted, lingered, home, idle, wade, ducks: ducksIn }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
