// "Reduce motion", from either place a family can ask for it. A leaf: it imports nothing, so any module may use it.

// The in-game setting OR the OS setting. Tests (and old browsers) have no
// matchMedia; then the setting alone decides.
export function prefersReducedMotion(/** @type {{ get?(key: string): unknown } | null} */ settings = null) {
  if (settings?.get?.('reducedMotion')) return true;
  const mm = globalThis.matchMedia;
  if (typeof mm !== 'function') return false;
  try { return !!mm('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/** Should a cue mark hold still? The in-game switch as the caller hands it in, OR the device's setting. Read as a mark is made, not per frame. */
export const stillMotion = (inGame = false) => prefersReducedMotion({ get: () => inGame });
