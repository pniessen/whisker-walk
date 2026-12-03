// The soft tumble after a hazard hit: a short scripted fall to the ground under her, so a hit reads as a stumble, not a
// teleport. 1.2 s, or 0.6 s with reduced motion (which also leaves out the roll). Ends grounded, upright, at ground.y.

/** @param {import('three').Object3D} cat @param {{ y(x: number, z: number): number }} ground @param {{ reducedMotion?: boolean, player?: { perchY: number } | null }} [o] */
export function createTumble(cat, ground, { reducedMotion = false, player = null } = {}) {
  const total = reducedMotion ? 0.6 : 1.2;
  let t = total;
  let y0 = 0;
  let y1 = 0;
  return {
    /** @param {{ x: number, y: number, z: number }} from */
    start(from) {
      t = 0;
      y0 = from.y;
      y1 = Math.min(from.y, ground.y(from.x, from.z));
    },
    /** @param {number} dt @returns {boolean} done */
    update(dt) {
      if (t >= total) return true;
      t = Math.min(total, t + (dt > 0 ? dt : 0));
      const k = t / total;
      cat.position.y = y0 + (y1 - y0) * k * k; // a fall: slow, then quick
      cat.rotation.z = reducedMotion ? 0 : Math.sin(k * Math.PI * 2) * 0.5 * (1 - k);
      if (t >= total) { cat.position.y = y1; cat.rotation.z = 0; if (player) player.perchY = 0; return true; }
      return false;
    },
  };
}
