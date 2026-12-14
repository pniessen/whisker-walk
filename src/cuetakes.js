// The cue language's Twinkles for finds and collectibles (docs/superpowers/specs/2026-12-08-cue-language-design.md). Lazy chunks only; on by default, ?cues=0 turns it off.
// This file decides WHERE and WHEN a Twinkle is up; its look is cuemarks.js's alone. Nothing here pays, saves or sends anything.
import { cuesOn, takeKit } from './cues.js';
import { STAR_RANGE, twinkle } from './cuemarks.js';
import { phrase } from './clanphrases.js';
import { MOUSE_REACH } from './goldmice.js';
import './takewords.js';

export const TAKE_RANGE = STAR_RANGE; // metres: only what is close by; of those, the two nearest show (cuemarks.js)

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {{ x: number, y: number, z: number }} At */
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

/** The finds of a place that are found by being there (Reef, Crystal Cave, Market): a Twinkle on each not yet found on this walk. null with ?cues=0. */
export function createFindMarks(/** @type {SceneLike} */ scene, /** @type {Record<string, Pt>} */ spots, /** @type {import('./cues.js').FindOpts} */ { reduced = false, found, log, key, y }) {
  if (!cuesOn()) return null;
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

/** @typedef {{ material: { visible: boolean } }} OldStar */
/**
 * The walk's collectibles: the little orbs, the golden mice, a found outfit and the holiday finds. Each wears the Twinkle while it lies there
 * (an orb only while her nose shows it, as before), and the outfit's and holiday finds' own glints stay hidden. null with ?cues=0.
 */
export function createCueCollectibles(
  /** @type {{ cat: { position: Pt }, walk?: { carried: number, carryCap: number } | null, collectibleMeshes?: Map<string, { visible: boolean, position: At }> | null, goldMice?: { list: { id: string, x: number, z: number, worldY: number, called?: boolean }[] } | null,
   *   find?: { taken: boolean, worldY: number, spot: Pt, group?: { getObjectByName(n: string): unknown } } | null,
   *   holidayFinds?: { finds?: { id: string, x: number, z: number, worldY: number, taken: boolean, twinkle?: OldStar }[] } | null }} */ session,
  /** @type {SceneLike} */ scene,
  { reducedMotion = false } = {},
) {
  if (!cuesOn()) return null;
  const takes = createTakeMarks(scene, { reduced: reducedMotion });
  const seen = new Set();
  const put = (/** @type {string} */ id, /** @type {Pt} */ at) => { seen.add(id); takes.set(id, at, { cls: 3 }); };
  return {
    takes,
    update(/** @type {number} */ dt) {
      seen.clear();
      const full = !!session.walk && session.walk.carried >= session.walk.carryCap; // (no star on what she has no paw left for: the prompt says "Paws full")
      for (const [id, m] of session.collectibleMeshes ?? []) if (m.visible && !full) put(`orb:${id}`, { x: m.position.x, y: m.position.y - 0.2, z: m.position.z });
      for (const mo of session.goldMice?.list ?? []) put(`gold:${mo.id}`, { x: mo.x, y: mo.worldY, z: mo.z });
      const f = session.find;
      if (f && !f.taken) {
        const old = /** @type {OldStar | undefined} */ (f.group?.getObjectByName('find:twinkle'));
        if (old) old.material.visible = false;
        put('outfit', { x: f.spot.x, y: f.worldY, z: f.spot.z });
      }
      for (const h of session.holidayFinds?.finds ?? []) {
        if (h.taken) continue;
        if (h.twinkle) h.twinkle.material.visible = false;
        put(`holiday:${h.id}`, { x: h.x, y: h.worldY, z: h.z });
      }
      for (const id of takes.ids()) if (!seen.has(id)) takes.set(id, null); // taken
      takes.update(dt, session.cat.position);
    },
    /** What E says by a star here (starpress.js): a golden mouse (hop up, or catch it); the outfit and the holiday finds keep their secret (they are taken by standing on them). y: her paws' height. */
    offer(/** @type {Pt} */ at, /** @type {number} */ y) {
      /** @type {{ x: number, z: number, worldY: number, called?: boolean } | null} */ let mo = null;
      let d = MOUSE_REACH;
      for (const m of session.goldMice?.list ?? []) { const h = Math.hypot(m.x - at.x, m.z - at.z); if (h < d) { mo = m; d = h; } }
      if (!mo) return null;
      const near = mo;
      return Math.abs(y - near.worldY) >= 0.9 ? { line: phrase('take.mouse.hop') } : { line: phrase('take.mouse.catch'), run: () => { near.called = true; return null; } }; // (level with it: E catches it, a step away)
    },
    dispose: () => takes.dispose(),
  };
}
