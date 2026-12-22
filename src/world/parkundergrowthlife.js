// City Park undergrowth, the small door park.js's life calls. It holds no kit code itself: the kit and the drifts (parkundergrowth.js) load on a dynamic import the first time a walk asks, so the park's own
// chunk stays as it was. `ready` resolves once the plants stand in the scene (the pictures wait on it); a walk that ends before then adds nothing.

/** @param {{ scene?: import('three').Scene, reducedMotion?: boolean, tier?: Parameters<typeof import('./natureplantbase.js').tierName>[0] } | undefined} ctx */
export function createUndergrowthLife(ctx) {
  /** @type {null | { update(t: number, cat?: { x: number, z: number }): void, dispose(): void }} */ let drawn = null;
  let gone = false;
  const scene = ctx?.scene;
  const ready = scene ? import('./parkundergrowth.js').then((m) => {
    if (gone) return;
    drawn = m.drawUndergrowth(scene, { tier: ctx.tier, reducedMotion: !!ctx.reducedMotion });
  }) : Promise.resolve();
  return {
    ready,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { drawn?.update(t, cat); },
    dispose() { gone = true; drawn?.dispose(); drawn = null; },
  };
}
