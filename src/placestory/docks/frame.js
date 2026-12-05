// Keeping the grey cat in view while she follows it (chapter 1). The view eases round only when the cat is leaving the picture,
// and never against her: a drag of her own rests it for a while, and a push already held keeps its world direction while the
// camera turns (as on a balance walk), until she lets go or pushes another way. Not under reduced motion.
import { easeYawToward, behindYaw, wrapPi } from '../../traversal.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ viewYaw?(): number, setViewYaw?(v: number): void, setInputYaw?(v: number | null): void, inputActive?: boolean, stickInput?(out: Pt): Pt }} Viewer */

export const FRAME = Object.freeze({ edge: 0.2, rate: 1.4, max: 0.8, rest: 3, near: 1.5, far: 22, turned: 0.45 });

/** @param {Viewer} player @param {boolean} [still] reduced motion */
export function createFraming(player, still = false) {
  let left = /** @type {number | null} */ (null); // the yaw as it was last left: any other is her own turning
  let rest = 0;
  let held = /** @type {number | null} */ (null);
  const stick = { x: 0, z: 0 }, first = { x: 0, z: 0 };

  function release() {
    if (held === null) return;
    held = null;
    player.setInputYaw?.(null);
  }
  const heading = () => (player.stickInput ? player.stickInput(stick) : stick);

  return {
    release,
    /** @param {number} dt @param {Pt} her @param {Pt | null} cat the cat to keep in view; null: none just now */
    step(dt, her, cat) {
      if (still || !player.viewYaw || !player.setViewYaw) return;
      const yaw = player.viewYaw();
      if (left !== null && Math.abs(wrapPi(yaw - left)) > 1e-4) { rest = FRAME.rest; release(); }
      left = yaw;
      // a held push she has let go, or swung another way, is by what she sees again
      if (held !== null) {
        const s = heading();
        const swung = Math.abs(wrapPi(Math.atan2(s.x, s.z) - Math.atan2(first.x, first.z))) > FRAME.turned;
        if (!player.inputActive || swung) release();
      }
      rest = Math.max(0, rest - dt);
      if (!cat || rest > 0) return;
      const d = Math.hypot(cat.x - her.x, cat.z - her.z);
      if (d < FRAME.near || d > FRAME.far) return;
      const want = behindYaw((cat.x - her.x) / d, (cat.z - her.z) / d);
      const off = wrapPi(want - yaw);
      if (Math.abs(off) <= FRAME.edge) return;
      if (held === null && player.inputActive && player.setInputYaw) {
        held = yaw;
        const s = heading();
        first.x = s.x;
        first.z = s.z;
        player.setInputYaw(held);
      }
      const next = easeYawToward(yaw, want - Math.sign(off) * FRAME.edge, dt, FRAME.rate, FRAME.max);
      player.setViewYaw(next);
      left = next;
    },
  };
}
