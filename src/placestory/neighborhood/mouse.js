// The Odd Sock Mystery's mouse: where it is and what it does. It sits by its nest (or stands in her way), follows her once she
// has meowed it out, squeezes in where only it fits, and goes home. Nothing here saves.
import { PORCH, NEST, BLOCK_AT, CRACK, HOLLOW } from './layout.js';

const SPEED = 3.4;
export const SQUEEZE_S = 2;
export const HEAR_R = 20; // from the porch: it hears her meow, and follows no further than this
const HELP_S = 30; // with no case open it trots with her this long
const DEN = Object.freeze({ x: NEST.x - 0.3, z: NEST.z + 0.1 });

/** @typedef {'nest' | 'follow' | 'home' | 'squeeze'} MouseMode */
/** @typedef {{ mode: MouseMode, x: number, z: number, h: number, yaw: number, t: number, at: 'crack' | 'hollow', seen: boolean }} Mouse */
/** @typedef {{ named: boolean, caseOpen: boolean, blocked: boolean, onRoof: boolean, perched: boolean, reducedMotion: boolean, squeak(): void, fetch(): void }} World */

/** @returns {Mouse} */
export const createMouse = () => ({ mode: 'nest', x: DEN.x, z: DEN.z, h: 0, yaw: 0, t: 0, at: 'crack', seen: false });

// A step toward (x, z), stopping `stop` short. True once it is there.
function toward(/** @type {Mouse} */ m, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ dt, /** @type {number} */ stop) {
  const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz);
  if (d <= stop) return true;
  const step = Math.min(SPEED * dt, d - stop);
  m.x += (dx / d) * step;
  m.z += (dz / d) * step;
  m.yaw = Math.atan2(dx, dz);
  return false;
}

/** @param {Mouse} m @param {number} dt @param {{ x: number, y: number, z: number }} cat @param {World} w */
export function stepMouse(m, dt, cat, w) {
  m.seen = w.named;
  m.t += dt;
  if (m.mode === 'follow') {
    if (Math.hypot(cat.x - NEST.x, cat.z - NEST.z) > HEAR_R || (!w.caseOpen && m.t > HELP_S)) m.mode = 'home';
    else if (w.onRoof) { m.h = cat.y; toward(m, cat.x, cat.z, dt, 0.4); } else { m.h = 0; if (!w.perched) toward(m, cat.x, cat.z, dt, 0.7); }
  } else if (m.mode === 'squeeze') {
    const at = m.at === 'crack' ? CRACK : HOLLOW;
    m.h = m.at === 'crack' ? PORCH.roof + 0.04 : 0;
    m.seen = !toward(m, at.x, at.z, dt, 0.05) || m.t > SQUEEZE_S * 0.8; // (gone inside, then out again)
    if (m.t >= SQUEEZE_S) {
      m.mode = 'home';
      w.squeak();
      if (m.at === 'crack') w.fetch();
    }
  } else if (m.mode === 'home') {
    m.h = 0;
    if (toward(m, DEN.x, DEN.z, dt, 0.05)) m.mode = 'nest';
  } else {
    const to = w.blocked ? BLOCK_AT : DEN;
    if (toward(m, to.x, to.z, dt, 0.05)) m.yaw = w.blocked ? Math.atan2(cat.x - m.x, cat.z - m.z) : 0.3;
    m.h = w.blocked && !w.reducedMotion ? Math.abs(Math.sin(m.t * 7)) * 0.08 : 0;
  }
}
