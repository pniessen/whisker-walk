// Snowville beauty pass (undergrowth): the loader. The builders (meadow tufts and ferns, in drifts) live in snowvilleundergrowthkit.js
// and load with a dynamic import(), so the story stage does not carry them. The attach returns a teardown; `.ready` resolves once the
// kit is built (the contract test and the picture page await it). A teardown before the kit lands cancels the build.
/**
 * Starts the undergrowth. `ctx`: { scene, tier, reducedMotion?, ground?: { y(x, z) } }.
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown, ground?: { y: (x: number, z: number) => number } }} ctx
 * @returns {(() => void) & { ready: Promise<void> }}
 */
export function attachUndergrowth(ctx) {
  let teardown = /** @type {(() => void) | null} */ (null), cancelled = false;
  const ready = import('./snowvilleundergrowthkit.js').then((kit) => {
    if (!cancelled) teardown = kit.buildUndergrowth(ctx);
  });
  const stop = () => {
    cancelled = true;
    if (teardown) teardown();
    teardown = null;
  };
  return Object.assign(stop, { ready });
}
