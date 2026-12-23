// OLD MARROW'S MAP (Pirate Cove's story, slice 3, section 5 of docs/superpowers/specs/2026-12-10-pirate-cove-design.md; a lazy chunk on the place story host, docs/story-host.md; behind ?piratecove=1 with the world).
// Nobody speaks and nobody is seen: the gulls in their paper hats look where the next cross is (the bubble floats over it), and Old Marrow, the old sailor, left his bench, a hat on a post, a carved gull and a map. The beats
// (beats.js) in order, any pace, always ending well:
//   1 Open the old map on the chart table on the ship's deck (its three red crosses come alight)   2 Cross one, in the sand by the biggest tide pool (a shell)   3 Cross two, on the deck by the glowing hatch (a button)
//   4 Cross three, on the lookout stack over the rope bridge (a gold coin and a picture board)   5 told: a wooden cat turns on the lookout mast, and the three finds shine on the old bench
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written) and the three finds are not kept, so the hunt plays again on every walk; no danger, no chase, no loss, no weapon, no flag,
// and a missed day costs nothing. It cannot stall: 90 seconds without a step forward and the story takes the next step itself. The gulls, crabs and tide are the life's (src/world/piratecovelife.js); the story only adds
// a gull on the rope rail. No random number, no clock (the caller's dt). Reduced motion gives the end states (no pulsing, no bobbing, no turning).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, HEAR, TABLE, TABLE_REACH, X_SPOTS, X_REACH, BARREL, BOARD, POST, BENCH_SPOTS, BENCH_Y, RAIL_MID, BOARDWALK_FOOT, onBridge, beatAfter } from './beats.js';
import { chartTable, xMark, finds as makeFinds, sailorPost, lookoutBarrel, pictureBoard, railGull, bubble, boardwalkMark } from './props.js';
import { pirateCoveCue } from './cue.js';
import { bridgeAt } from '../../world/piratecoveplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const ICON = Object.freeze({ [BEAT.MAP]: 'map', [BEAT.X1]: 'x1', [BEAT.X2]: 'x2', [BEAT.X3]: 'x3', [BEAT.TOLD]: null });
const BUBBLE_UP = Object.freeze({ [BEAT.MAP]: 2.3, [BEAT.X1]: 1.8, [BEAT.X2]: 1.8, [BEAT.X3]: 3.4 });

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {{ x: number, y: number, z: number }} */ p, color = 0xfff0b0, n = 12) => { /** @type {{ fx?: { burst(at: object, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); };

  // ---- the things in the world: Old Marrow's own, there from the start (each solid ones a small circle) --------------------------------------------------------------------------------------------
  const table = chartTable();
  table.group.position.set(TABLE.x, gy(TABLE), TABLE.z);
  host.add(table.group);
  host.addCollider({ x: TABLE.x, z: TABLE.z, r: TABLE.r });
  const xs = X_SPOTS.map((p, i) => {
    const m = xMark(i + 1);
    m.group.position.set(p.x, gy(p) + 0.03, p.z);
    if (i === 1) m.group.rotation.x = 0.21; // (the deck leans 12 degrees: the cross lies along it)
    host.add(m.group);
    return m;
  });
  const finds = makeFinds();
  finds.forEach((f, i) => { f.position.set(BENCH_SPOTS[i].x, BENCH_Y, BENCH_SPOTS[i].z); host.add(f); });
  const post = sailorPost();
  post.position.set(POST.x, gy(POST), POST.z);
  host.add(post);
  host.addCollider({ x: POST.x, z: POST.z, r: POST.r });
  const lookout = lookoutBarrel();
  lookout.group.position.set(BARREL.x, gy(BARREL), BARREL.z);
  host.add(lookout.group);
  host.addCollider({ x: BARREL.x, z: BARREL.z, r: BARREL.r });
  const board = pictureBoard();
  board.position.set(BOARD.x, gy(BOARD), BOARD.z);
  board.rotation.y = Math.atan2(BARREL.x - BOARD.x, BARREL.z - BOARD.z);
  host.add(board);
  host.addCollider({ x: BOARD.x, z: BOARD.z, r: BOARD.r });
  const foot = boardwalkMark();
  foot.position.set(BOARDWALK_FOOT.x, gy(BOARDWALK_FOOT) + 0.05, BOARDWALK_FOOT.z);
  host.add(foot);
  const rail = railGull();
  const railAt = bridgeAt(RAIL_MID.s);
  rail.group.position.set(RAIL_MID.x, gy(railAt) + 1.1, RAIL_MID.z);
  rail.group.rotation.y = Math.atan2(railAt.x - RAIL_MID.x, railAt.z - RAIL_MID.z); // (it looks across the planks)
  host.add(rail.group);
  const bubbleApi = bubble();
  const bub = host.add(bubbleApi.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.MAP);
  let idle = 0, clock = 0, chimed = 0, spin = 0;
  let mapOpen = false, crossed = false;
  const found = X_SPOTS.map(() => false);
  const progress = () => { idle = 0; };
  const foundCount = () => found.filter(Boolean).length;
  const goal = () => (beat === BEAT.MAP ? TABLE : beat >= BEAT.X1 && beat <= BEAT.X3 ? X_SPOTS[beat - BEAT.X1] : null);

  /** After the map is open every unfound cross shows: the next one bright, the others faint (the lookout's view of all three). */
  function levels() {
    const next = found.findIndex((f) => !f);
    xs.forEach((m, i) => m.level(!mapOpen || found[i] ? 'hidden' : i === next ? 'bright' : 'faint'));
    foot.visible = mapOpen && next === 2; // (the way up to the third cross is marked at the boardwalk's foot)
  }
  function openMap() {
    if (mapOpen) return;
    mapOpen = true; progress();
    table.open(true);
    levels();
    say('success', at(TABLE, 1.6), { line: phrase('piratecove.story.map') });
    walk.audio?.findChime?.();
    sparkle(at(TABLE, 1.4), 0xfff0b0, 14);
  }
  function findX(/** @type {number} */ i) {
    if (found[i]) return;
    found[i] = true; progress();
    finds[i].visible = true;
    levels();
    const line = i === 0 ? phrase('piratecove.story.x1') : i === 1 ? phrase('piratecove.story.x2') : phrase('piratecove.story.x3');
    say('take', at(X_SPOTS[i], 0.6), { line });
    walk.audio?.findChime?.();
    sparkle(at(X_SPOTS[i], 0.5), 0xffe9a0, 14);
    if (i === 2) { board.visible = true; lookout.cat.visible = true; sparkle(at(BOARD, 1.2), 0xfff6d0, 10); }
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.TOLD) host.say(phrase('piratecove.story.told'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.MAP) openMap();
    else if (beat >= BEAT.X1 && beat <= BEAT.X3) findX(beat - BEAT.X1);
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    if (beat === BEAT.MAP && dist(p, TABLE) <= TABLE_REACH) return { text: phrase('piratecove.prompt.map'), run: openMap };
    const i = beat - BEAT.X1;
    if (i >= 0 && i < X_SPOTS.length && !found[i] && dist(p, X_SPOTS[i]) <= X_REACH) {
      return { text: i === 0 ? phrase('piratecove.prompt.x1') : i === 1 ? phrase('piratecove.prompt.x2') : phrase('piratecove.prompt.x3'), run() { findX(i); } };
    }
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => { const g = goal(); return g ? [g] : []; };

  host.say(phrase('piratecove.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      const next = goal();
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      if (next && !chimed && dist(p, next) <= HEAR) { chimed = 1; walk.audio?.chime?.(); }
      // the gull on the rope rail makes room, the first time she steps onto the bridge (once)
      const y = /** @type {{ y?: number }} */ (p).y ?? gy(p);
      if (!crossed && onBridge(p, y)) { crossed = true; progress(); say('look', at(RAIL_MID, 1.4), { line: phrase('piratecove.story.bridge') }); }
      if (!reduced && dist(p, RAIL_MID) < 9) { // (the rail gull turns its head to her, gently)
        const want = Math.atan2(p.x - RAIL_MID.x, p.z - RAIL_MID.z) - rail.group.rotation.y, turn = Math.atan2(Math.sin(want), Math.cos(want));
        rail.head.rotation.y += (Math.max(-0.9, Math.min(0.9, turn)) - rail.head.rotation.y) * Math.min(1, d * 3);
      }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { map: mapOpen, found });
      if (after !== beat) enter(after);
      if (beat === BEAT.TOLD && !reduced) { spin += d; lookout.cat.rotation.y = Math.sin(spin * 0.7) * 1.2; } // the wooden cat turns in the wind
      // the gulls' bubble floats over what they look at; the glints breathe
      const g = goal();
      bubbleApi.show(ICON[/** @type {keyof typeof ICON} */ (beat)]);
      if (g) { // (bigger the further she is, so it can be read from the beach)
        const s = at(g, BUBBLE_UP[/** @type {keyof typeof BUBBLE_UP} */ (beat)]);
        bub.position.set(s.x, s.y + (reduced ? 0 : 0.07 * Math.sin(clock * 2.2)), s.z);
        bub.scale.setScalar(1.8 * Math.min(2.4, Math.max(1, 0.55 + dist(p, g) * 0.035)));
      }
      const breathe = reduced ? 1 : 0.75 + 0.25 * Math.sin(clock * 3);
      xs.forEach((m) => { m.halo.scale.setScalar(breathe); });
      table.halo.scale.setScalar(breathe);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the gulls only look)
    cue: () => pirateCoveCue({ beat }),
    dispose() {
      gone = true;
      table.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, map: mapOpen, found: foundCount(), crossed, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
