// The cue language's Twinkles for finds in places (docs/superpowers/specs/2026-12-08-cue-language-design.md). Lazy chunks only; on by default, ?cues=0 turns it off.
// This file decides WHERE and WHEN a Twinkle is up; its look is cuemarks.js's alone. Nothing here pays, saves or sends anything.
// (The walk's collectibles live in cuecollectibles.js to keep walklive.js's chunk size down.)
import { cuesOn, takeKit } from './cues.js';
import { STAR_RANGE, twinkle } from './cuemarks.js';

export const TAKE_RANGE = STAR_RANGE; // metres: only what is close by; of those, the two nearest show (cuemarks.js)

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {{ add(o: unknown): void }} SceneLike */

/**
 * A set of Twinkles by id. set(id, at, tag) puts or moves one (at.y: the thing's own foot; the builder lifts the star), set(id, null) takes it away
 * (it was taken); update(dt, cat) twinkles them and shows only those within TAKE_RANGE of the cat.
 */
export function createTakeMarks(/** @type {SceneLike} */ scene, { reduced = false, range = TAKE_RANGE } = {}) {
  /** @type {Map<string, ReturnType<typeof twinkle>>} */ const marks = new Map();
  /** @type {(id: string, at?: Pt | null, tag?: import('./cuemarks.js').HintTag) => void} */
  const set = (id, at, tag) => {
    let m = marks.get(id);
    if (!at) { if (m) { m.dispose(); marks.delete(id); } return; }
    if (!m) { m = twinkle(at, { reduced, tag }); scene.add(m.obj); marks.set(id, m); } else m.move(at);
  };
  return {
    set,
    get size() { return marks.size; },
    ids: () => [...marks.keys()],
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      for (const m of marks.values()) {
        m.obj.visible = !!cat && Math.hypot(cat.x - m.obj.position.x, cat.z - m.obj.position.z) <= range;
        if (m.obj.visible) m.update(dt, cat);
      }
    },
    dispose() { for (const id of [...marks.keys()]) set(id, null); },
  };
}

/** The finds of a place that are found by being there (Reef, Crystal Cave, Market): a Twinkle on each not yet found on this walk. null with ?cues=0 or when marks are lost. */
export function createFindMarks(/** @type {SceneLike} */ scene, /** @type {Record<string, Pt>} */ spots, /** @type {import('./cues.js').FindOpts} */ { reduced = false, found, log, key, y, marksLost }) {
  if (!cuesOn() || marksLost?.()) return null;
  const takes = createTakeMarks(scene, { reduced });
  const rows = Object.entries(spots).map(([id, p]) => /** @type {[string, Pt]} */ ([id, y ? { x: p.x, y: y(p.x, p.z), z: p.z } : p]));
  return {
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      for (const [id, at] of rows) takes.set(id, found.has(id) || (log?.count(key(id)) ?? 0) > 0 ? null : at, { cls: 3 });
      takes.update(dt, cat);
    },
    dispose: () => takes.dispose(),
  };
}

Object.assign(takeKit, { takes: createTakeMarks, finds: createFindMarks }); // (the place chunks ask cues.js)
