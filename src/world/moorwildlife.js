// The Moor's wild animals, loaded lazily: the world's `life` is a handle that fetches moorwild.js (the nature kit and the plan) after the walk starts, so none of it is in
// the Moor's landing or in start-up. Until the chunk arrives (or if it never does) the handle does nothing.
/** @param {Parameters<typeof import('./moorwild.js').createMoorWild>[0]} ctx */
export function moorWildLife(ctx) {
  /** @type {{ update(dt: number, t: number, cat?: { x: number, z: number } | null): void, dispose(): void } | null} */ let live = null;
  let gone = false;
  import('./moorwild.js').then((m) => { if (!gone) live = m.createMoorWild(ctx); }).catch(() => {});
  return {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { live?.update(dt, t, cat); },
    dispose() { gone = true; live?.dispose(); live = null; },
  };
}
