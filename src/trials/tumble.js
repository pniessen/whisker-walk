// The soft tumble after a hazard hit: a short scripted fall to the ground under her, so a hit reads as a stumble, not a
// teleport. With a `to` (a wave washing her back to the sand) she is carried there as she falls. 1.2 s, or 0.6 s with reduced motion (which also leaves out the roll). Ends grounded, upright, at ground.y.

/** @param {import('three').Object3D} cat @param {{ y(x: number, z: number): number }} ground @param {{ reducedMotion?: boolean, player?: { perchY: number } | null }} [o] */
export function createTumble(cat, ground, { reducedMotion = false, player = null } = {}) {
  const total = reducedMotion ? 0.6 : 1.2;
  let t = total;
  let y0 = 0;
  let y1 = 0;
  let x0 = 0, z0 = 0, x1 = 0, z1 = 0;
  let carried = false; // a wash moves her along the ground; a plain tumble leaves her x and z alone
  return {
    /** @param {{ x: number, y: number, z: number }} from @param {{ x: number, z: number }} [to] where she is carried (a wash), else straight down */
    start(from, to) {
      t = 0;
      carried = !!to;
      y0 = from.y;
      x0 = from.x; z0 = from.z; x1 = to?.x ?? from.x; z1 = to?.z ?? from.z;
      y1 = to ? ground.y(x1, z1) : Math.min(from.y, ground.y(from.x, from.z));
    },
    /** @param {number} dt @returns {boolean} done */
    update(dt) {
      if (t >= total) return true;
      t = Math.min(total, t + (dt > 0 ? dt : 0));
      const k = t / total;
      cat.position.y = y0 + (y1 - y0) * k * k; // a fall: slow, then quick
      if (carried) { cat.position.x = x0 + (x1 - x0) * k; cat.position.z = z0 + (z1 - z0) * k; }
      cat.rotation.z = reducedMotion ? 0 : Math.sin(k * Math.PI * 2) * 0.5 * (1 - k);
      if (t >= total) { if (carried) cat.position.set(x1, y1, z1); else cat.position.y = y1; cat.rotation.z = 0; if (player) player.perchY = 0; return true; }
      return false;
    },
  };
}
