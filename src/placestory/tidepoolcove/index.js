// BUTTON'S NEW HOUSE (Tidepool Cove's story; a lazy chunk on the place story host, docs/story-host.md; the design is section 6 of docs/superpowers/specs/2026-12-10-tidepool-cove-design.md). Button the hermit crab has outgrown his shell.
// He never talks: he squeaks, hums and hops (his bubble: a shell, a heart, a house).
//   1 Meet    stand still at the rim of his pool for a second (or press E there): squeeze, squeak, the shell is too tight
//   2 Shells  three shells lie on whatever is dry today (the tide picks the spots: tidepoolcovetide's shore); she carries each to Button: too big, too wobbly, just right
//   3 Fit     he steps into the shell that fits; his old shell stays in the pool and a tiny young crab moves in
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing. Every verb works at every tide (no step needs a
// covered pool). It cannot stall: 90 seconds without a step forward and the story takes the next step. Button and his pool are the life's (src/world/tidepoolcovelife.js); the story only moves him (life.story).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, SHELLS, BUTTON_STAND, REACH, TRY_S, FIT_S, NUDGE_S, SHELL_TINTS, atPool, peerStep, pickShellSpots, verdictOf, tryPose, beatAfter } from './beats.js';
import { shell, tryShell, retint } from './props.js';
import { tidepoolcoveCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ story?: { stand(at: { x: number, z: number, yaw: number } | undefined): void, icon(name: 'shell' | 'heart' | 'house' | null): void, swap(tint: number | null): void, bare(on: boolean): void } }} Life */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const TRY_LINE = Object.freeze({ big: () => phrase('tidepoolcove.story.big'), wobbly: () => phrase('tidepoolcove.story.wobbly'), right: () => phrase('tidepoolcove.story.right') });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: Life }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const life = () => (session.areaLife?.story ? session.areaLife : null);
  const shore = /** @type {{ tide?: { shore?: number } }} */ (/** @type {unknown} */ (host.areaData)).tide?.shore ?? 16; // the tide, read once when the walk began (tidepoolcove.js)
  const button = { x: BUTTON_STAND.x, y: 0.7, z: BUTTON_STAND.z };

  // ---- the story's state (in memory only) ----------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.MEET);
  let peerT = 0, peered = false, brought = 0, fitT = 0, told = 0, idle = 0, clock = 0, swapped = false;
  let prev = /** @type {Pt | null} */ (null);
  let wornTint = SHELL_TINTS[SHELLS - 1];
  /** @type {{ kind: 'big' | 'wobbly' | 'right', t: number } | null} */ let trying = null;
  const lying = /** @type {Map<string, Pt>} */ (new Map()); // the shells lying in the world, by item id
  /** @type {'shell' | 'heart' | 'house' | null} */ let icon = 'shell';
  const tryMesh = host.add(tryShell());
  const progress = () => { idle = 0; };
  const held = () => { const h = host.holding(); return h?.startsWith('shell') ? h : null; };

  // ---- step 1: peer into the pool ------------------------------------------------------------------------------------------------------------------------------------------------------------
  function peek() {
    if (peered) return;
    peered = true;
    progress();
    walk.audio?.trill?.(0.6);
    say('look', { x: button.x, y: button.y, z: button.z });
    host.say(phrase('tidepoolcove.story.peek'));
  }

  // ---- step 2: the shells, and the try-on ---------------------------------------------------------------------------------------------------------------------------------------------------
  function layShells() {
    pickShellSpots(shore, host.rng).forEach((p, i) => {
      if (host.addItem({ id: `shell${i}`, kind: 'ribbon', label: 'a shell', mesh: shell(SHELL_TINTS[i]), x: p.x, z: p.z })) lying.set(`shell${i}`, p);
    });
    host.say(phrase('tidepoolcove.story.shells'));
  }
  function show(/** @type {string} */ id) {
    if (trying) return;
    const kind = verdictOf(brought);
    const tint = SHELL_TINTS[Number(id.slice(5))] ?? SHELL_TINTS[0];
    host.removeItem(id);
    lying.delete(id);
    brought++;
    progress();
    if (kind === 'right') wornTint = tint;
    trying = { kind, t: 0 };
    retint(tryMesh, tint);
    tryMesh.visible = true;
    life()?.story?.bare(true);
    say('give', button);
    host.say(TRY_LINE[kind]());
  }
  function poseTry(/** @type {'big' | 'wobbly' | 'right'} */ kind, /** @type {number} */ t) {
    const k = tryPose(kind, t, reduced);
    tryMesh.position.set(BUTTON_STAND.x, gy(BUTTON_STAND) + k.lift, BUTTON_STAND.z);
    tryMesh.rotation.set(0, 0, k.tilt);
    tryMesh.scale.setScalar(2.3 * k.scale); // (the life draws Button at 2.3 times)
  }
  function endTry() {
    if (!trying) return;
    const was = trying.kind;
    trying = null;
    if (was !== 'right') { tryMesh.visible = false; life()?.story?.bare(false); } // (back into his tight shell, for now)
  }

  // ---- the beats ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    progress();
    if (next === BEAT.SHELLS) layShells();
    else if (next === BEAT.FIT) { fitT = 0; icon = 'heart'; poseTry('right', 0); }
    else if (next === BEAT.TOLD) { icon = 'house'; told = 0; walk.audio?.findChime?.(); host.say(phrase('tidepoolcove.story.told')); }
  }
  function fit(/** @type {number} */ dt) {
    fitT += dt;
    if (!swapped) poseTry('right', fitT);
    if (!swapped && fitT >= FIT_S * 0.5) { // the new shell goes on for good; the old one is left in the pool
      swapped = true;
      tryMesh.visible = false;
      const L = life()?.story;
      L?.bare(false); L?.swap(wornTint);
      say('success', button);
      host.say(phrase('tidepoolcove.story.fit'));
    }
  }

  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.MEET) peek();
    else if (beat === BEAT.SHELLS && !trying) { const id = held() ?? [...lying.keys()][0]; if (id) show(id); }
  }

  // ---- what she is offered ----------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.MEET && atPool(p)) return { text: phrase('tidepoolcove.prompt.peek'), run: peek };
    const h = held();
    if (beat === BEAT.SHELLS && !trying && h && dist(p, BUTTON_STAND) <= REACH) return { text: phrase('tidepoolcove.prompt.show'), run() { show(h); } };
    return null;
  }
  let gone = false;
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  host.say(phrase('tidepoolcove.story.look'));
  const live = {
    targets: () => (beat === BEAT.SHELLS && lying.size ? [...lying.values()] : beat <= BEAT.SHELLS ? [{ x: BUTTON_STAND.x, z: BUTTON_STAND.z }] : []),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      const speed = prev && d > 0 ? dist(prev, p) / d : 0;
      prev = { x: p.x, z: p.z };
      if (beat === BEAT.MEET) { peerT = peerStep(peerT, atPool(p), speed, d); if (peerT >= 1) peek(); }
      if (trying) { trying.t += d; poseTry(trying.kind, trying.t); if (trying.t >= TRY_S) endTry(); }
      if (beat === BEAT.FIT) fit(d);
      if (beat === BEAT.TOLD) { told += d; if (told > 10) icon = null; }
      idle += d;
      if (idle >= NUDGE_S && (beat === BEAT.MEET || beat === BEAT.SHELLS)) nudge();
      const next = beatAfter(beat, { peered, brought: brought >= SHELLS && !trying, fitted: fitT >= FIT_S });
      if (next !== beat) enter(next);
      const L = life()?.story;
      if (L) { L.stand({ x: BUTTON_STAND.x, z: BUTTON_STAND.z, yaw: BUTTON_STAND.yaw }); L.icon(icon); }
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Button only squeaks)
    cue: () => tidepoolcoveCue({ beat, holding: !!held(), brought, trying: !!trying, lying: [...lying.entries()].map(([id, v]) => ({ id, x: v.x, z: v.z })) }),
    dispose() {
      gone = true;
      const L = life()?.story;
      L?.stand(undefined); L?.icon(null); L?.bare(false);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, peered, peerT, brought, lying: [...lying.keys()], trying: trying?.kind ?? null, fitT, swapped, idle, icon, clock, shore }; },
    get tryShell() { return tryMesh; },
  };
  running.now = live;
  return live;
}

export const story = { start };
