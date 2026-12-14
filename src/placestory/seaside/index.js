// THE DRIFTWOOD RAFT, slice 1 (docs/superpowers/specs/2026-12-07-third-arc-options.md, option A; docs/story-host.md is the
// host). A lazy chunk, only with ?raft=1 (src/raftflag.js). A glint and a circling gull show on a sandbar past the pier; an old
// raft frame lies half buried on the south beach. She digs three heaps of sand off it, then carries three driftwood planks from
// the tide line and lays each on its glowing mark.
//
// Saved: only state.placeStories.seaside, in the shape every story has:
//   step    1 the frame is dug free, 2 the planks are on (later slices: floats, rope, mast, sail, sailed)
//   slot 0  the day of the last fitting (days since 2026-01-01, % 255 + 1), for the next slice's one fitting a day
// A half-done stage starts again on the next walk. The story says nothing in toasts.
import * as P from './props.js';
import { createGlimpseLive } from '../../jobs/glimpselive.js';
import { storyAnswers } from '../../answers/index.js';
import { RAFT, DIGS, PLANKS, SLOTS, SANDBAR, R, GLIMPSE } from './layout.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */

const BURIED = -0.12; // how far down the frame lies before it is dug free
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The day as the record keeps it: 1..255. @param {Date} [now] */
export const dayCode = (now = new Date()) => ((Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 0, 1)) / 864e5) % 255 + 255) % 255) + 1;

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ camera?: import('three').Camera, audio?: { landThump?(): void, chime?(): void, creak?(v: number): void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ glimpseHold?: boolean, fx?: { burst?(at: object, color: number, count: number): void } }} */ (/** @type {unknown} */ (host.session));
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => host.ground.y(x, z);
  const say = storyAnswers(host, walk); // every press answers (src/answers/index.js): the reaction at `at`, its sound, its line
  const put = (/** @type {import('three').Mesh} */ o, /** @type {number} */ x, /** @type {number} */ z, lift = 0) => {
    o.position.set(x, gy(x, z) + lift, z);
    host.add(o);
    return o;
  };

  const frame = put(P.frame(), RAFT.x, RAFT.z);
  const decks = SLOTS.map((s, i) => put(P.deck(i), s.x, s.z));
  const heaps = DIGS.map((d, i) => put(P.heap(i), d.x, d.z));
  const mark = put(P.mark(), SLOTS[0].x, SLOTS[0].z, 0.17);
  const sparks = [0, 1, 2].map((i) => put(P.glint(`spark${i}`), RAFT.x, RAFT.z, 0.8));
  put(P.sandbar(), SANDBAR.x, SANDBAR.z);
  const star = put(P.glint('farglint', 0.45), SANDBAR.x - 0.3, SANDBAR.z + 0.1, 1.5);
  const bird = put(P.gull(), SANDBAR.x, SANDBAR.z, 3.2);

  const dug = DIGS.map(() => host.step() >= 1);
  let laid = host.step() >= 2 ? SLOTS.length : 0;
  const ids = PLANKS.map((_, i) => `plank${i}`);
  const gone = PLANKS.map(() => host.step() >= 2); // laid on the raft
  let glimpse = /** @type {ReturnType<typeof createGlimpseLive> | null} */ (null);
  let t = 0;

  const addPlanks = () => PLANKS.forEach((p, i) => { host.addItem({ id: ids[i], kind: 'driftwood', label: 'driftwood plank', mesh: P.plank(i), x: p.x, z: p.z }); });
  if (host.step() === 1) addPlanks();

  function show() {
    const free = host.step() >= 1;
    frame.position.y = gy(RAFT.x, RAFT.z) + (free ? 0 : BURIED);
    heaps.forEach((h, i) => { h.visible = !dug[i]; });
    decks.forEach((d, i) => { d.visible = i < laid; });
    const holding = host.holding();
    mark.visible = holding !== null && laid < SLOTS.length;
    if (mark.visible) mark.position.x = SLOTS[laid].x;
    // a sparkle over what there is to do: the heaps, then the planks still lying about
    sparks.forEach((s, i) => {
      s.visible = !host.marks && (!free ? !dug[i] : host.step() === 1 && !gone[i] && holding !== ids[i]); // (the cue Twinkle marks them, when it is here)
      const at = free ? PLANKS[i] : DIGS[i];
      s.position.set(at.x, gy(at.x, at.z) + (free ? 0.55 : 0.7) + (host.reducedMotion ? 0 : Math.sin(t * 3 + i) * 0.07), at.z);
    });
  }

  function dig(/** @type {number} */ i) {
    dug[i] = true;
    if (!dug.every(Boolean)) return;
    host.advance(1);
    addPlanks();
    walk.audio?.chime?.();
    if (walk.camera) glimpse = createGlimpseLive({ camera: walk.camera, stops: GLIMPSE, reduced: host.reducedMotion, session });
  }
  function lay(/** @type {string} */ id) {
    host.removeItem(id);
    gone[ids.indexOf(id)] = true;
    laid++;
    walk.audio?.creak?.(0.5);
    if (laid < SLOTS.length) return;
    host.advance(2);
    host.setSlot(0, dayCode());
  }

  let lastPrompt = /** @type {{ text: string, run: () => void } | null} */ (null);
  /** What she can do where she stands. @returns {{ text: string, run: () => void } | null} */
  function act(/** @type {{ x: number, z: number }} */ p) {
    if (glimpse?.active) return null;
    if (host.step() === 0) {
      const i = DIGS.findIndex((d, k) => !dug[k] && dist(p, d) <= R.dig);
      return i < 0 ? null : { text: 'E — dig the sand away', run: () => { dig(i); say('take', DIGS[i], { lineId: 'answer.take.sand' }); } };
    }
    const id = host.holding();
    if (id === null || laid >= SLOTS.length || dist(p, SLOTS[laid]) > R.lay) return null;
    // the last plank makes the raft: a success, not a plain put-down
    const at = SLOTS[laid], last = laid + 1 >= SLOTS.length;
    return { text: 'E — lay the plank on the raft', run: () => { lay(id); say(last ? 'success' : 'give', at, { lineId: last ? 'answer.success.raft' : 'answer.give.plank' }); } };
  }

  const stopLooking = () => { glimpse?.dispose(); glimpse = null; };
  show();

  return {
    update(/** @type {number} */ dt) {
      t += dt;
      const still = host.reducedMotion;
      const a = still ? 0.8 : t * 0.5;
      bird.position.set(SANDBAR.x + Math.cos(a) * 3, gy(SANDBAR.x, SANDBAR.z) + 3.2 + (still ? 0 : Math.sin(t * 1.3) * 0.25), SANDBAR.z + Math.sin(a) * 3);
      bird.rotation.y = -a; // nose along the circle
      star.scale.setScalar(still ? 1 : 0.8 + 0.4 * Math.abs(Math.sin(t * 1.7)));
      show();
    },
    prompt: (/** @type {{ x: number, z: number }} */ p) => { lastPrompt = act(p); return lastPrompt?.text ?? null; },
    // what the open step wants of her, for the cue marks (?cues=1)
    cue() {
      if (host.step() >= 2) return null;
      const here = host.cat.position, near = (/** @type {{ x: number, z: number }[]} */ l) => [...l].sort((a, b) => dist(a, here) - dist(b, here))[0];
      if (host.step() === 0) { const left = DIGS.filter((_, i) => !dug[i]); return { key: 'dig', goal: near(left), take: left, n: left.length }; }
      if (host.holding() !== null) return { key: `lay${laid}`, goal: SLOTS[laid], n: laid };
      const lying = PLANKS.filter((_, i) => !gone[i]);
      return { key: `fetch${laid}`, goal: near(lying), take: lying, n: laid };
    },
    interact() { lastPrompt?.run?.(); show(); },
    afterCamera(/** @type {number} */ dt) { glimpse?.update(dt); },
    settled: show,
    paused: stopLooking,
    dispose: stopLooking,
  };
}

export const story = { start };
