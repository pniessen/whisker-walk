// THE GOAL PLACES' PILLAR (?cues=1; docs/superpowers/specs/2026-12-08-cue-language-design.md). A place with its own "go here" mark (the Moon's ring, a lantern's
// light, a race's next hoop) shows the one shared Pillar instead. At most one is in view: among the goal places the first to ask keeps it (a higher `rank` takes it
// over), and all of them step aside while another Pillar stands in the scene (a job's, a story's, an errand's) or while a job or story step is open (`busy`).
// The look is the shared builder's (cuemarks.js); nothing here sizes or colours it. Lazy chunks only. The builder itself is fetched only with the flag on, so a
// place that has a goal mark carries none of it in its own download (test/lazybuild.test.js holds each staged place to its total).
import { cuesOn } from './cues.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */
const OWN = 'goal';
/** @type {{ rank: number, scene: unknown } | null} */ let holder = null;
/** @type {typeof import('./cuemarks.js').pillar | null} */ let build = null;
/** @type {Promise<void> | null} */ let loading = null;
/** Fetch the shared builder once; a failed fetch is tried again by the next place that asks. */
export const loadMarks = () => (loading ??= import('./cuemarks.js').then((m) => { build = m.pillar; }, () => { loading = null; }));

/** @param {{ add(o: unknown): unknown, children?: readonly unknown[] }} scene @param {{ rank?: number }} [o] @returns {{ update(dt: number, at: Pt | null | undefined, cat?: Pt | null, busy?: unknown): void, readonly shown: boolean, dispose(): void } | null} null with the flag off */
export function goalPillar(scene, { rank = 0 } = {}) {
  if (!cuesOn()) return null;
  void loadMarks();
  const me = { rank, scene };
  let mark = /** @type {ReturnType<typeof import('./cuemarks.js').pillar> | null} */ (null);
  const release = () => { if (holder === me) holder = null; if (mark) mark.obj.visible = false; };
  const other = () => !!scene.children?.some((c) => { const o = /** @type {{ name?: string, visible?: boolean, userData?: { cueOwner?: string } }} */ (c); return o.name === 'cue:pillar' && o.visible && o.userData?.cueOwner !== OWN; });
  return {
    get shown() { return !!mark?.obj.visible; },
    update(dt, at, cat, busy) {
      if (!build || !at || busy || other()) return release();
      if (!holder || holder.scene !== scene || rank > holder.rank) holder = me;
      if (holder !== me) return release();
      if (!mark) { mark = build(at); mark.obj.userData.cueOwner = OWN; scene.add(mark.obj); }
      mark.obj.position.set(at.x, at.y ?? 0, at.z);
      mark.update(dt, cat ?? at);
    },
    dispose() { release(); mark?.dispose(); mark = null; },
  };
}
