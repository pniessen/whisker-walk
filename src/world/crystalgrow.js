// =============================================================================
// THE CRYSTAL CAVE: BEAUTY PASS 13 (2026-11-28), the cave grows, and a lullaby. No THREE here: these are more slots of pass 11's pooled `crystal:echo` Points (crystalecho.js owns the geometry).
// NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress, no save.
//   * SPROUTS: where she lingers (a few seconds nearly still on the floor) a small cluster of three new crystals sprouts beside her and grows over about a minute, then chimes once, softly, on a
//     fixed pentatonic note for its cluster (one chime at a time, not over two louder cave events). At most 24 sprouts (8 clusters; fewer on the low and lite rungs); a full ring reuses its oldest slot.
//   * THE LULLABY: after about 20 s of stillness anywhere in the main chamber the crystals dim like a night-light and, a few seconds later, one slow falling star with a small train of sparkles crosses
//     the ceiling. It happens once; it can come again only after she has walked away (10 m) and settled again. Under reduced motion the star does not travel: its sparkles appear in place, one by one.
// Draws no random number and reads no clock (time arrives as `t`). Memory is fixed: every array here is made once. Audio is the game's own object and optional-safe.
// =============================================================================
import { crystalY, domeY, CRYSTAL_BOUNDS } from './crystalplan.js';
import { planBeauty2, ZONE_RGB } from './crystaldecor.js';
import { humNote } from './crystallife.js';
import { calm } from './crystalcalm.js';

/** @param {number} u */
const sstep = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const CG = Object.freeze({
  clusters: Object.freeze({ high: 8, low: 6, lite: 4 }), perCluster: 3, trail: Object.freeze({ high: 14, low: 10, lite: 6 }), sparks: Object.freeze({ high: 8, low: 6, lite: 4 }),
  linger: 5, lingerR: 1.5, space: 2.4, reach: 1.3, grow: 60, chimeGap: 4, chimeNear: 16, stillFor: 20, away: 10, dimLen: 28, dim: 0.7, starDelay: 3, starLen: 13,
});
const PENTA = Object.freeze([1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2]); // a major pentatonic: one fixed note per cluster, so any two together agree
const H = Object.freeze([0.5, 0.34, 0.27]); const OX = Object.freeze([0, 0.3, -0.26]); const OZ = Object.freeze([0, -0.12, 0.2]);
const DIR = Object.freeze([0.8, -0.6]); // the falling star's way across the ceiling
/** @param {number} x @param {number} z */
export const inChamber = (x, z) => x > CRYSTAL_BOUNDS.minX && x < CRYSTAL_BOUNDS.maxX && z > CRYSTAL_BOUNDS.minZ && z < CRYSTAL_BOUNDS.maxZ;
/** A sprout's growth s seconds after it was planted, 0 to 1 (eased). Pure. */
/** @param {number} s */
export const growth = (s) => sstep(s / CG.grow);

/** @typedef {'high' | 'low' | 'lite'} Rung */
/** @typedef {keyof typeof ZONE_RGB} Hue */
export function createGrowLayer({ rung = 'high', reducedMotion = false, audio = null } = /** @type {any} */ ({})) {
  let cam = /** @type {{ x: number, y: number, z: number } | null} */ (null); // the play camera's place (the echo hands it in), so the falling star can melt away when it passes close
  const NC = CG.clusters[/** @type {Rung} */ (rung)]; const NT = CG.trail[/** @type {Rung} */ (rung)]; const NS = CG.sparks[/** @type {Rung} */ (rung)]; const NP = NC * CG.perCluster; const n = NP + 1 + NT + NS;
  const hero = planBeauty2('high').hero;
  const cl = Array.from({ length: NC }, () => ({ t0: -1, x: 0, z: 0, y: 0, rgb: [1, 1, 1], chimed: true, pulse: -99 }));
  const st = { still: 0, ax: 1e9, az: 1e9, planted: 0, chimes: 0, lastChime: -99, nextPlant: 0, lull: 0, lullArmed: true, lullAt: -99, lullEnd: -1, lullX: 0, lullZ: 0, lulls: 0, held: 0, dim: 1 };
  const c = { x: 0, z: 0 };

  /** @param {number} t @param {number} x @param {number} z */
  function plant(t, x, z) {
    let k = 0; for (let i = 0; i < NC; i++) { if (cl[i].t0 < 0) { k = i; break; } if (cl[i].t0 < cl[k].t0) k = i; }
    const q = cl[k]; let b = 0; let bd = 1e9; for (let i = 0; i < hero.length; i++) { const d = Math.hypot(hero[i].x - x, hero[i].z - z); if (d < bd) { bd = d; b = i; } }
    const z0 = ZONE_RGB[/** @type {Hue} */ (hero[b].hue)] ?? ZONE_RGB.amber; q.t0 = t; q.x = x; q.z = z; q.y = crystalY(x, z); q.chimed = false; q.pulse = -99;
    q.rgb[0] = z0[0] * z0[0]; q.rgb[1] = z0[1] * z0[1]; q.rgb[2] = z0[2] * z0[2]; st.planted++; // (a deeper, more saturated colour, so a sprout reads on the pale floor)
  }
  /** @param {number} dt @param {number} t @param {{ x: number, y?: number, z: number } | null} cat @param {{ perched?: boolean } | null | undefined} session @param {number} fx @param {number} fz */
  function step(dt, t, cat, session, fx, fz) {
    if (!cat) return;
    const moved = Math.hypot(cat.x - c.x, cat.z - c.z); c.x = cat.x; c.z = cat.z;
    const grounded = !(session && session.perched) && (!Number.isFinite(cat.y) || /** @type {number} */ (cat.y) - crystalY(cat.x, cat.z) < 0.6);
    const slow = dt > 0 && moved / dt < 0.3 && grounded;
    // lingering: the cat stays within lingerR of an anchor for a few seconds
    if (!grounded || Math.hypot(cat.x - st.ax, cat.z - st.az) > CG.lingerR) { st.ax = cat.x; st.az = cat.z; st.held = 0; } else if (slow) st.held += dt;
    if (st.held >= CG.linger && t >= st.nextPlant) {
      st.held = 0; st.nextPlant = t + 2;
      const x = cat.x - fz * CG.reach; const z = cat.z + fx * CG.reach; let free = inChamber(x, z);
      for (let i = 0; free && i < NC; i++) if (cl[i].t0 >= 0 && Math.hypot(cl[i].x - x, cl[i].z - z) < CG.space) free = false;
      if (free) plant(t, x, z);
    }
    // a grown cluster chimes once (one at a time, near her only, never over two louder events)
    for (let i = 0; i < NC; i++) {
      const q = cl[i]; if (q.chimed || q.t0 < 0) continue;
      if (t - q.t0 > CG.grow + 40) { q.chimed = true; continue; }
      if (t - q.t0 >= CG.grow && t - st.lastChime >= CG.chimeGap) {
        if (Math.hypot(q.x - cat.x, q.z - cat.z) < CG.chimeNear && calm.allow('mood')) { q.chimed = true; q.pulse = t; st.lastChime = t; st.chimes++; try { humNote(audio, i % 3, PENTA[i % PENTA.length], 0, { level: 0.12 }); } catch { /* optional */ } }
      }
    }
    // the lullaby
    st.still = slow && inChamber(cat.x, cat.z) ? st.still + dt : 0;
    if (!st.lullArmed && Math.hypot(cat.x - st.lullX, cat.z - st.lullZ) > CG.away) st.lullArmed = true;
    if (st.lullArmed && st.still >= CG.stillFor && calm.allow('song')) {
      st.lullArmed = false; st.lullAt = t; st.lullEnd = t + CG.dimLen; st.lullX = cat.x; st.lullZ = cat.z; st.lulls++;
      [1, 5 / 6, 2 / 3].forEach((r, i) => { try { humNote(audio, i, r, i * 1.1, { level: 0.1, tail: 1.6 }); } catch { /* a lullaby is a nicety */ } });
    }
    const on = t < st.lullEnd && t >= st.lullAt && st.still > 0.5; // she moves: the lights come back (the star finishes on its own)
    st.lull += ((on ? 1 : 0) - st.lull) * Math.min(1, dt * (on ? 0.5 : 1.2)); st.dim = 1 - CG.dim * st.lull;
  }
  /** Slot j at time t: fills out { x, y, z, a, rgb, s }. Pure but for the shared `out`. */
  /** @param {number} j @param {number} t @param {{ x: number, y: number, z: number, a: number, s: number, h?: number, rgb?: number[] }} out */
  function at(j, t, out) {
    out.a = 0; out.y = -50; out.x = c.x; out.z = c.z; out.s = 1;
    if (j < NP) {
      out.h = 1; // (pass 14: a small faceted crystal sprite, not a soft orb)
      const i = (j / CG.perCluster) | 0; const m = j - i * CG.perCluster; const q = cl[i]; if (q.t0 < 0) return out;
      const u = growth(t - q.t0); const ch = t - q.pulse; const pulse = reducedMotion || ch < 0 || ch > 3 ? 0 : sstep(ch / 0.3) * (1 - sstep((ch - 0.3) / 2.7));
      out.x = q.x + OX[m]; out.z = q.z + OZ[m]; out.y = q.y + 0.08 + H[m] * u; out.rgb = q.rgb; out.s = (0.4 + 0.9 * u + 0.3 * pulse) * (1 - m * 0.2);
      out.a = Math.min(1, (t - q.t0) * 0.5) * (0.95 + 0.05 * u) * (reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(t * 2.3 + i * 1.7 + m)); return out;
    }
    const age = t - st.lullAt - CG.starDelay; if (age < 0 || age > CG.starLen || st.lulls < 1) return out;
    const e = sstep(age / 1.8) * (1 - sstep((age - (CG.starLen - 4.5)) / 3.5)); const f = age / (CG.starLen - 1); const k = j - NP; const tail = CG.starLen - 6;
    const L = 44; const mx = st.lullX; const mz = st.lullZ;
    /** @param {number} u */ const px = (u) => mx + DIR[0] * (-L / 2 + L * u); 
    /** @param {number} u */ const pz = (u) => mz + DIR[1] * (-L / 2 + L * u);
    if (k < 1 + NT) { // the star and its train (not under reduced motion: nothing travels)
      if (reducedMotion) return out;
      const u = Math.min(1, f) - k * 0.02; if (u < 0) return out;
      out.x = px(u); out.z = pz(u); out.y = domeY(Math.hypot(out.x, out.z)) - 1.4; out.rgb = k ? [1, 0.9, 0.62 - 0.02 * k] : [1, 0.96, 0.8];
      // (pass 14: softer and longer: a smaller, gentler head and a train of 14 that thins and shrinks; and it melts away when she is looking at it close up)
      const dc = cam ? Math.hypot(out.x - cam.x, out.y - cam.y, out.z - cam.z) : 99; const soft = sstep((dc - 4) / 12);
      out.s = k ? 1.35 - k * 0.07 : 1.9; out.a = e * soft * (k ? 0.55 * (1 - k / (NT + 1)) ** 1.5 : 0.7); return out;
    }
    const i = k - 1 - NT; const fi = (i + 0.5) / NS; const w = sstep((f - fi) / 0.15) * (1 - sstep((age - tail - 0.5) / 3.4)); if (w <= 0) return out;
    out.x = px(fi) + Math.sin(i * 7.3) * 2.5; out.z = pz(fi) + Math.cos(i * 5.1) * 2.5; out.y = domeY(Math.hypot(out.x, out.z)) - 1.8 - (i % 3) * 0.7;
    out.rgb = [1, 0.93, 0.7]; out.s = 1.6; out.a = w * (reducedMotion ? 0.8 : 0.6 + 0.4 * Math.sin(age * 4 + i * 2.3)); return out;
  }
  return { n, step, at, st, cl, get cam() { return cam; }, set cam(v) { cam = v; }, dispose() {} };
}
