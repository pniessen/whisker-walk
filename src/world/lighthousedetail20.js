// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 20 (2026-11-28), fishing nets drying, a ship's lights at night, a rare kite on the strand. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's two pooled Points (lighthousetide.js calls drawDetail20 each frame; fixed slots, nothing made or grown while she walks):
//   THE NETS         by day (calm to breezy) a pair of poles and a draped fishing net with cork floats stand by the upturned boat; the net stirs a little in the wind.
//   RARE (1 in 3)    a far cargo ship passes on the east horizon at night, a dark long hull with a white masthead light, a green light and a red one, and a faint glitter under it; it takes
//                    about four minutes and is gone. Fog dims its lights; in a storm it is not there.
//   RARE (1 in 5)    by day a child on the strand flies a kite: a small figure with an arm up, a thin line and a bright kite bobbing over the water.
// Reduced motion: the nets hang still, the kite and the child hold one pose, no ship. Lite: the nets only.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { BOAT } from './lighthouseplan.js';

const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const D20 = Object.freeze({ solid: 7, glow: 4, solidLite: 1, glowLite: 0, shipEvery: 3, kiteEvery: 5, shipAt: 20, shipLen: 240, shipX: 92, shipZ: 62 });
const NETS = Object.freeze({ x: BOAT.x + 4.4, z: BOAT.z - 3.4 });
const CHILD = Object.freeze({ x: 29.4, z: 19 });
const KITE = Object.freeze({ x: 37.6, y: 7.4, z: 13.5 });

/** Whether a walk in room `seed` sees the night ship (1 in 3) / the kite on the strand (1 in 5). Pure. */
export const shipWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 23 + 5) * D20.shipEvery) === 0;
export const kiteWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 29 + 13) * D20.kiteEvery) === 0;
/** The ship at 0..1 of its passing: { z, e (fade 0..1) }. It crosses the whole east sea from the south end to the north end. Pure. */
export const shipAt = (u) => ({ z: D20.shipZ - 2 * D20.shipZ * u, e: sst(u / 0.08) * sst((1 - u) / 0.08) });
/** The hours the nets hang out (0..1), the kite flies (0..1) and the ship may pass (0..1). Pure. */
export const netsHour = (h) => { const x = ((h % 24) + 24) % 24; return x >= 7 && x < 19 ? sst((x - 7) / 0.8) * sst((19 - x) / 0.8) : 0; };
export const kiteHour = (h) => { const x = ((h % 24) + 24) % 24; return x >= 8 && x < 17.5 ? sst((x - 8) / 0.6) * sst((17.5 - x) / 0.6) : 0; };
export const shipHour = (h) => { const x = ((h % 24) + 24) % 24; return x >= 19.6 ? sst((x - 19.6) / 0.5) : x < 4.8 ? sst((4.8 - x) / 0.5) : 0; };

/** One frame of pass 20. `put` is the tide module's; `st` its state. Returns the glow weight. */
export function drawDetail20({ put, st, t, hour, motion, lite, wx, seed, gy, ship, kite, frozen }) {
  let gw = 0; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const h24 = ((hour % 24) + 24) % 24; st.ship = 0;
  // ---- THE NETS, by day
  const nk = netsHour(h24) * (1 - Math.min(1, storm * 1.2));
  if (nk > 0.05) { const sw = motion ? 0.05 * Math.sin(t * 0.9) * (0.4 + storm) : 0; put(0, NETS.x + sw, gy(NETS.x, NETS.z) + 0.95 * nk, NETS.z, 2.0 * nk, 0.62, 0.5, 0.34, KIND.nets); }
  if (lite) return gw;
  // ---- THE KITE, on a rare walk by day
  const kk = kiteHour(h24) * (1 - Math.min(1, storm * 1.5));
  if ((kite === 'now' || (!frozen && kiteWalk(seed))) && kk > 0.05) {
    const bob = motion ? 0.45 * Math.sin(t * 0.8) : 0; const sx = motion ? 0.6 * Math.sin(t * 0.55 + 1) : 0; const kx = KITE.x + sx; const ky = KITE.y + bob; const kz = KITE.z + (motion ? 0.9 * Math.sin(t * 0.37) : 0);
    const cy = gy(CHILD.x, CHILD.z); put(0, CHILD.x, cy + 0.55 * kk, CHILD.z, 1.15 * kk, 0.85, 0.35, 0.3, KIND.kidkite);
    put(0, kx, ky, kz, 2.6 * kk, 0.95, 0.42, 0.55, KIND.kite); // (the kite hangs on its string, a sag in the line)
    for (let k = 1; k <= 3; k++) { const f = k / 4; put(0, CHILD.x + (kx - CHILD.x) * f, cy + 1.1 + (ky - cy - 1.1) * f - 0.5 * Math.sin(f * Math.PI) * (motion ? 1 : 0.6), CHILD.z + (kz - CHILD.z) * f, 0.2 * kk, 0.3, 0.3, 0.32); }
  }
  // ---- THE SHIP at night: dark hull on the horizon and its three lights
  const sh = shipHour(h24) * (1 - Math.min(1, storm * 1.5));
  if (motion && sh > 0.05 && (ship === 'now' || (!frozen && shipWalk(seed)))) {
    const u = (t - (ship === 'now' ? 1 : D20.shipAt)) / D20.shipLen;
    if (u > 0 && u < 1) {
      const p = shipAt(u); const e = p.e * sh; const x = D20.shipX; const bob = 0.05 * Math.sin(t * 0.7); st.ship = e; const li = e * (1 - 0.6 * fog);
      put(0, x, 2.1 + bob, p.z, 11 * e, 0.16, 0.18, 0.25, KIND.ship);
      put(1, x, 2.8 + bob, p.z + 0.8, 2.2 * li, 1, 0.97, 0.85); put(1, x + 0.2, 1.8 + bob, p.z - 1.25, 1.4 * li, 0.4, 1, 0.5); put(1, x - 0.2, 1.8 + bob, p.z + 1.25, 1.3 * li, 1, 0.35, 0.3);
      put(1, x - 3, 0.3, p.z, 4.0 * li * (0.7 + 0.3 * Math.sin(t * 1.9)), 0.9, 0.85, 0.6); gw += 0.03 * li;
    }
  }
  return gw;
}
