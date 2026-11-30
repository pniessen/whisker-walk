// =============================================================================
// THE OLD HOUSE: BEAUTY PASS 9 (2026-11-28), THE SEASON AT THE WINDOWS AND THE HOUSE'S LITTLE STORIES. No mesh, triangle, light, caster, Points or texture: the look is in the shaders that were
// already there (houseglow.js: the panes' season and runnels, the sun patches' season colour; housestories.js: the diary, the piano's photographs, the kids' drawings, the toy train and the jigsaw).
// This file is the small amount of life behind them, three numbers and two soft sounds, nothing pooled and nothing that grows:
//   * puzzle  the jigsaw on the kitchen table gets a piece more each time she comes into the kitchen this walk (a soft tick marks it); 0 at the start of every walk
//   * gust    a draught now and then swells the curtains for a few seconds (1 when calm; held at 1 under reduced motion)
//   * thunder on a rainy day a far rumble, muffled as if by the glass, every minute or so (sound only, quiet, on the game's own audio object by optional calls; never on a storm night, which has its own)
// Seeded by the date (no random draw) and the clock is the sum of dt. Audio calls are optional-safe.
// =============================================================================
import { hash01 } from './builder.js';

export const TALES = Object.freeze({
  maxPieces: 9, // more than the table's gaps: the last visit finishes the picture
  leaveGap: 4, // s outside the kitchen before the next visit counts
  kitchen: Object.freeze({ minX: 4, maxX: 14, minZ: -8, maxZ: 2, maxY: 1.2 }), // the same box housestories.js calls the kitchen
  gustEvery: 36, gustLen: 5, gustPeak: 1.4,
  thunderEvery: 58, thunderFirst: 22,
});
// beauty pass 10: a piece going in now rings a small bright two-note snap and sparkles over the table (it was one quiet tick, and a glint of the shader, that nobody saw)
export const SNAP = Object.freeze([[1568, 0], [2093, 0.09]].map(([freq, at]) => Object.freeze({ freq, at, dur: 0.16 })));
export const TABLE_TOP = Object.freeze({ x: 8.7, y: 0.9, z: -3.3 });
export const THUNDER_FAR = Object.freeze([[41, 0, 2.6], [47, 0.7, 2.2], [36, 1.6, 2.4]].map(([freq, at, dur]) => Object.freeze({ freq, at, dur })));
const bump = (x) => { const c = x < 0 ? 0 : x > 1 ? 1 : x; return Math.sin(c * Math.PI) ** 2; };

export function inKitchen(cat) { const k = TALES.kitchen; return !!cat && cat.y < k.maxY && cat.x >= k.minX && cat.x <= k.maxX && cat.z >= k.minZ && cat.z <= k.maxZ; }

/** createHouseTales({ audio, reducedMotion, rainy, dayKey, mood, voice }) -> { out: { puzzle, gust }, update(dt, cat), visits }. `mood`: housemood's live out (a storm night keeps its own thunder). */
export function createHouseTales({ audio = null, reducedMotion = false, rainy = false, dayKey = 0, mood = null, voice = null } = /** @type {any} */ ({})) {
  const out = { puzzle: 0, gust: 1 };
  let clock = 0, inside = false, away = /** @type {number} */ (TALES.leaveGap), visits = 0, nextGust = TALES.gustEvery * (0.5 + hash01(dayKey, 3, 0x9a1)), gustAt = -1, nextThunder = TALES.thunderFirst + 30 * hash01(dayKey, 4, 0x9a2), strikes = 0;
  const say = (fn) => { try { fn(); } catch { /* the walk's audio only, and optional */ } };
  return {
    out,
    get visits() { return visits; },
    update(dt, cat) {
      if (!(dt > 0)) return out;
      clock += dt;
      const now = inKitchen(cat);
      if (now) {
        if (!inside && away >= TALES.leaveGap && visits < TALES.maxPieces) { visits++; out.puzzle = visits - 1; if (visits > 1) { say(() => { if (audio && !audio.isMuted?.()) { audio.tick?.(0.5); audio.playTune?.(SNAP, 0.3); } }); if (!reducedMotion) voice?.glints?.(TABLE_TOP.x, TABLE_TOP.y, TABLE_TOP.z, 5, 1.6, [1, 0.84, 0.46], 0.45); } } // the first visit only shows the picture as it was
        inside = true; away = 0;
      } else { inside = false; away += dt; }
      if (!reducedMotion) {
        if (clock >= nextGust) { gustAt = clock; nextGust = clock + TALES.gustEvery * (0.8 + 0.4 * hash01(dayKey, 5 + strikes++, 0x9a3)); }
        out.gust = gustAt >= 0 ? 1 + (TALES.gustPeak - 1) * bump((clock - gustAt) / TALES.gustLen) : 1;
      }
      if (rainy && clock >= nextThunder) {
        nextThunder = clock + TALES.thunderEvery * (0.8 + 0.4 * hash01(dayKey, 40 + strikes++, 0x9a4));
        if (mood?.kind !== 'storm') say(() => { if (audio && !audio.isMuted?.()) audio.playTune?.(THUNDER_FAR, 0.22); });
      }
      return out;
    },
  };
}
