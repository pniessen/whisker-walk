// SNOWVILLE beauty pass "big plants": where the kit conifer's upper skin is, so things hung on a fir (the strung lights, the village fir's baubles and garland, the Great Fir's show bulbs) lie ON its tiers, not in the air
// where the old cones were. Pure (no THREE, no clock, no random number); the kit's tiers are natureplantwoody.js's (seven on HIGH, at scale 1: a tier's tip ring at 0.9 + 3.3 t, radius 1.25 (1 - 0.82 t), height 1.1 - 0.3 t).
import { snowY } from './snowvilleplan.js';

/** Snow's depth round a trunk: a crown's foot is sunk this far (the kit's trunk flares into it). */
export const SINK = 0.14;
const TIERS = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return { y: 0.9 + t * 3.3, r: 1.25 * (1 - t * 0.82), h: 1.1 - 0.3 * t }; });

/** The height of the crown's upper skin at radius `rho` from the trunk (scale 1): the mean of the tip-direction and the notch-direction cones, highest over every tier; 0 outside. */
export function skin(/** @type {number} */ rho) {
  let best = 0;
  for (const t of TIERS) {
    if (rho >= t.r) continue;
    const tip = t.y - 0.1 * t.r + ((t.r - rho) / t.r) * (t.h + 0.1 * t.r);
    const notchR = t.r * 0.62, notch = rho < notchR ? t.y + 0.08 + ((notchR - rho) / notchR) * (t.h - 0.08) : t.y + 0.08 - ((rho - notchR) / (t.r - notchR)) * 0.1 * t.r;
    best = Math.max(best, (tip + notch) / 2);
  }
  return best;
}

/**
 * `count` places spiralling up a crown of scale `sc` standing at (x, z): world x, z and y (`dy`: the same height over the snow at the trunk's foot, for stand()). `turn` starts the spiral elsewhere.
 * @param {number} x @param {number} z @param {number} sc @param {number} count @param {number} [turn] @param {number} [from] share of the height to start at @param {number} [to] share to end at
 */
export function spiral(x, z, sc, count, turn = 0, from = 0.04, to = 0.9) {
  const out = /** @type {{ x: number, z: number, y: number, dy: number }[]} */ ([]);
  for (let j = 0; j < count; j++) {
    const f = from + (to - from) * (j / count), env = 1.25 * (1 - 0.82 * f), rho = env * (0.5 + 0.35 * ((j * 5) % 3) / 2), a = j * 2.4 + turn;
    const dy = -SINK + skin(rho) * sc + 0.02;
    out.push({ x: x + Math.cos(a) * rho * sc, z: z + Math.sin(a) * rho * sc, y: snowY(x, z) + dy, dy });
  }
  return out;
}
