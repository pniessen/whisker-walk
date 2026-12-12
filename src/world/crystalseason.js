// =============================================================================
// THE CRYSTAL CAVE: BEAUTY PASS 12 (2026-11-28), seasons, creatures and one secret. No THREE here: this is the extra slots of pass 11's pooled `crystal:echo` Points (see crystalecho.js,
// which owns the geometry and draws these). NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress, no save.
//   * THE DATE: the crystals' glow temperature follows the season (warm amber in autumn and winter, cool blue-green in spring and summer: `glowTint`, eased into the decor shader's uSeason),
//     ceiling glow-worms (on stalactite tips) breathe slowly in the season's colour, and at NOON (about 11:00 to 14:00 by the player's own clock) three daylight beams of drifting dust fall
//     through cracks in the roof. Under reduced motion the dust holds still.
//   * CREATURES: a few bats lift from their roost when she calls, flutter off and come back; tiny glass-winged moths shimmer round the hero crystals; the pool's salamander blinks its one
//     bright eye; three slow drips fall and ring on a pentatonic scale (very soft, only near her, never over two louder cave events).
//   * THE SECRET: stand very still beside the sleeping stone cat for 4 s and the crystals rise in a slow chord while a small cat-head constellation of stars (each over a soft dark halo) appears in the air ahead of her,
//     holds, and fades (10 s). It cannot come again until she has walked 9 m away and come back.
// Everything is pooled: the slots are fixed, every array is made once, nothing grows. Draws no random number and reads no clock of its own: time arrives as `t`, the date through `now()`.
// Audio is the game's own object and every call is optional-safe. Lite and low rungs have fewer slots; the bare rung builds nothing (crystalecho.js returns before it).
// =============================================================================
import { crystalY, scatterStalactites } from './crystalplan.js';
import { planBeauty2, ZONE_RGB } from './crystaldecor.js';
import { STATUE } from './crystaltalesplan.js';
import { hangPose, salamanderPose } from './cavelife.js';
import { humNote } from './crystallife.js';
import { calm } from './crystalcalm.js';
import { bus } from '../events.js';

const TAU = Math.PI * 2;
const sstep = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (/** @type {number} */ n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const CS = Object.freeze({
  worms: Object.freeze({ high: 14, low: 10, lite: 6 }), cracks: Object.freeze({ high: 3, low: 2, lite: 1 }), bats: Object.freeze({ high: 4, low: 3, lite: 2 }), moths: Object.freeze({ high: 6, low: 4, lite: 2 }),
  drips: Object.freeze({ high: 3, low: 2, lite: 1 }), stars: Object.freeze({ high: 12, low: 9, lite: 6 }), lines: Object.freeze({ high: 18, low: 18, lite: 0 }), beamDots: 17, ringDots: 3,
  secretStill: 4, secretR: 2.6, secretAway: 9, secretLen: 10, batGap: 8, batLen: 5, readEvery: 20,
});
const R = [0, 0, 0]; const rgb = (/** @type {{ rgb: readonly number[] }} */ o, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => { R[0] = a; R[1] = b; R[2] = c; o.rgb = R; }; // (one scratch colour: the caller copies it at once)
const PENTA = Object.freeze([1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]); // a major pentatonic: any drips together agree
const CHORD = Object.freeze([1, 1.25, 1.5, 2]);
const CRACKS = Object.freeze([[-10, 10], [12, 6], [0, -8]]);
const DRIPS = Object.freeze([{ x: 13, z: 6, every: 9 }, { x: -8, z: 14, every: 12 }, { x: -18, z: 3, every: 15 }]);
// a cat-head constellation, most telling stars first (u across, v up; metres at scale 1.4)
const OUTLINE = Object.freeze([5, 9, 7, 4, 11, 10, 3, 6, 8]); // (chin, cheek, ear base, ear tip, between the ears, ear tip, ear base, cheek: a closed outline of the head)
const CAT = Object.freeze([[-0.4, 1.1], [0.4, 1.1], [0, 0.75], [-0.95, 2.35], [0.95, 2.35], [0, 0.1], [-1.2, 1.0], [1.2, 1.0], [-0.75, 0.3], [0.75, 0.3], [-0.3, 1.75], [0.3, 1.75]]);

/** The northern year as a warmth 0 (high summer) to 1 (midwinter). Pure. */
export const warmth = (/** @type {Date} */ d) => { const doy = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5; return 0.5 + 0.5 * Math.cos(TAU * (doy - 355) / 365); };
const AMBER = Object.freeze([1.3, 1.0, 0.6]); const COOL = Object.freeze([0.66, 1.08, 1.3]); // (pass 13: a wider swing, so the season reads at the play camera)
/** The decor shader's glow tint for a warmth (a multiplier, never past 1.3). Pure. */
export const glowTint = (/** @type {number} */ w, /** @type {number[]} */ out = [0, 0, 0]) => { for (let k = 0; k < 3; k++) out[k] = COOL[k] + (AMBER[k] - COOL[k]) * w; return out; };
/** How much daylight falls through the roof cracks at hour h (0 to 24): full around 12:30, none outside 11:00 to 14:00. Pure. */
export const noonBeam = (/** @type {number} */ h) => sstep((1.6 - Math.abs(h - 12.5)) / 1.2);
/** A drip's fall and ring at s seconds into its cycle: { fall: 0..1 (0 not falling), ring: 0..1 (0 no ring) }. Pure. */
export const dripPhase = (/** @type {number} */ s, /** @type {{ fall: number, ring: number }} */ o = { fall: 0, ring: 0 }) => { o.fall = s >= 0 && s < 0.7 ? s / 0.7 : 0; o.ring = s >= 0.7 && s < 1.9 ? (s - 0.7) / 1.2 : 0; return o; };
/** The salamander's eye: 1 open, 0 shut for 0.18 s every 4.7 s. Pure. */
export const eyeOpen = (/** @type {number} */ t) => ((t % 4.7) < 0.18 ? 0 : 1);

export function createSeasonLayer({ rung = 'high', reducedMotion = false, audio = null, now = null } = /** @type {{ rung?: 'high' | 'low' | 'lite', reducedMotion?: boolean, audio?: Parameters<typeof humNote>[0], now?: (() => Date) | null }} */ ({})) {
  const NW = CS.worms[rung]; const NC = CS.cracks[rung]; const NB = CS.bats[rung]; const NM = CS.moths[rung]; const ND = CS.drips[rung]; const NT = CS.stars[rung]; const NL = CS.lines[rung];
  const o0 = /** @type {{ w: number, c: number, b: number, m: number, e: number, d: number, s: number, h: number, t: number, l: number }} */ ({ w: 0, c: NW, b: NW + NC * CS.beamDots }); o0.m = o0.b + NB; o0.e = o0.m + NM; o0.d = o0.e + 1; o0.s = o0.d + ND * (1 + CS.ringDots); o0.h = o0.s; o0.t = o0.h + NT; o0.l = o0.t + NT; const n = o0.l + NL; // (stars: a soft dark halo each, then the star, so a star reads over a pale crystal)
  const stal = scatterStalactites(); const step0 = Math.max(1, Math.floor(stal.length / NW));
  const worms = Array.from({ length: NW }, (_x, i) => { const s = stal[(i * step0 + 3) % stal.length]; return { x: s.x, z: s.z, y: s.y - s.h - 0.05, ph: hash(i + 5) * TAU }; });
  const sites = planBeauty2('high').hero.map((/** @type {{ x: number, z: number, s: number, hue: string }} */ h) => ({ x: h.x, z: h.z, mid: crystalY(h.x, h.z) + 0.9 + h.s * 0.5, s: h.s, rgb: /** @type {Record<string, readonly number[]>} */ (ZONE_RGB)[h.hue] ?? AMBER }));
  const bat = Array.from({ length: NB }, () => ({ x: 0, y: 0, z: 0, dx: 1, dz: 0 }));
  const pose = /** @type {{ x: number, y: number, z: number, yaw: number }} */ ({}); const eye = { x: 0, y: -50, z: 0 }; const tint = [1, 1, 1]; const want = [1, 1, 1]; const d = new Date(0);
  const c = { x: 0, z: 0 }; const DP = { fall: 0, ring: 0 }; const drip = ND ? DRIPS.slice(0, ND).map(() => ({ n: -1 })) : [];
  const st = /** @type {{ clock: number, warm: number, noon: number, nextRead: number, meowed: boolean, batAt: number, nextBat: number, still: number, armed: boolean, fired: boolean, secretAt: number, secretCount: number, fx: number, fz: number, lastX: number, lastZ: number, drips: number, bats: number, tint: number[], sx: number, sy?: number, sz: number }} */ ({ clock: 0, warm: 0.5, noon: 0, nextRead: 0, meowed: false, batAt: -99, nextBat: 0, still: 0, armed: true, fired: false, secretAt: -99, secretCount: 0, fx: 0, fz: -1, lastX: 1e9, lastZ: 1e9, drips: 0, bats: 0, tint });
  const read = () => { d.setTime(now ? now().getTime() : Date.now()); st.warm = warmth(d); st.noon = noonBeam(d.getHours() + d.getMinutes() / 60); glowTint(st.warm, want); };
  read();
  tint[0] = want[0]; tint[1] = want[1]; tint[2] = want[2];
  const off = [bus.on('tip:did', (/** @type {{ id?: string } | undefined} */ e) => { if (e && e.id === 'call') st.meowed = true; })];

  function step(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {{ perched?: boolean } | null | undefined} */ session) {
    st.clock += reducedMotion ? 0 : dt;
    if (t >= st.nextRead) { st.nextRead = t + CS.readEvery; read(); }
    const k = Math.min(1, dt * 0.4); for (let i = 0; i < 3; i++) tint[i] += (want[i] - tint[i]) * k;
    if (!cat) return;
    const mv = Math.hypot(cat.x - st.lastX, cat.z - st.lastZ);
    if (mv > 0.02 && mv < 5) { st.fx = (cat.x - st.lastX) / mv; st.fz = (cat.z - st.lastZ) / mv; }
    const slow = dt > 0 && mv / dt < 0.3 && !(session && session.perched);
    st.lastX = cat.x; st.lastZ = cat.z; c.x = cat.x; c.z = cat.z;
    // the bats: on her call they lift, flutter off and come back (once per gap)
    if (st.meowed) { st.meowed = false; if (t >= st.nextBat && NB) { st.nextBat = t + CS.batGap; st.batAt = t; st.bats++; for (let i = 0; i < NB; i++) { hangPose(i, st.clock, pose); const b = bat[i]; b.x = pose.x; b.y = pose.y; b.z = pose.z; const a = Math.atan2(pose.z - cat.z, pose.x - cat.x) + (i - NB / 2) * 0.7; b.dx = Math.cos(a); b.dz = Math.sin(a); } } }
    // the secret: still beside the stone cat for secretStill seconds (once until she has gone away and come back)
    const near = Math.hypot(cat.x - STATUE.x, cat.z - STATUE.z) < CS.secretR;
    if (!near && Math.hypot(cat.x - STATUE.x, cat.z - STATUE.z) > CS.secretAway) st.armed = true;
    st.still = near && slow ? st.still + dt : 0;
    if (st.armed && st.still >= CS.secretStill && calm.allow('gold')) {
      st.armed = false; st.fired = true; st.secretAt = t; st.secretCount++; st.sx = cat.x + st.fx * 5.5; st.sz = cat.z + st.fz * 5.5; st.sy = crystalY(cat.x, cat.z) + 3.4;
      CHORD.forEach((r, i) => { try { humNote(audio, i % 3, r, i * 0.8, { level: 0.32, tail: 1.3 }); } catch { /* a chord is a nicety */ } });
    }
    for (let i = 0; i < ND; i++) { // a drip rings where it lands
      const q = DRIPS[i]; const cyc = Math.floor((t + i * 3.7) / q.every);
      if (cyc !== drip[i].n) { drip[i].n = cyc; if (cyc > 0 && st.drips < 1e9) { st.drips++; if (Math.hypot(q.x - cat.x, q.z - cat.z) < 18 && calm.allow('mood')) { try { humNote(audio, i, PENTA[Math.floor(hash(cyc * 3 + i) * 5)], 0.7, { level: 0.1 }); } catch { /* optional */ } } } }
    }
  }
  /** Slot j (0 to n) at time t: fills out { x, y, z, a, rgb, s } (s = size scale). Pure but for the shared `out`. */
  function at(/** @type {number} */ j, /** @type {number} */ t, /** @type {{ x: number, y: number, z: number, a: number, s: number, rgb: readonly number[] }} */ out) {
    out.a = 0; out.y = -50; out.x = c.x; out.z = c.z; out.s = 1; out.rgb = COOL;
    const w = st.warm; const cl = st.clock; const rm = reducedMotion;
    if (j < o0.c) { // ceiling glow-worms
      const q = worms[j]; const g = rm ? 0.6 : 0.5 + 0.5 * Math.sin(cl * 0.5 + q.ph);
      out.x = q.x; out.y = q.y; out.z = q.z; out.s = 5; out.a = (0.5 + 0.5 * g) * (1 - 0.5 * st.noon);
      if (j & 1) rgb(out, 0.5 + 0.5 * w, 1 - 0.18 * w, 0.8 - 0.4 * w); else rgb(out, 0.4 + 0.6 * w, 0.95 - 0.1 * w, 0.85 - 0.55 * w); return out;
    }
    if (j < o0.b) { // daylight beams: drifting dust in a column, and a pool of light on the floor
      const k = j - o0.c; const ci = Math.floor(k / CS.beamDots); const m = k % CS.beamDots; const bx = CRACKS[ci][0]; const bz = CRACKS[ci][1]; const beam = st.noon * (0.7 + 0.3 * (1 - w));
      if (beam <= 0.01) return out;
      const fy = crystalY(bx, bz);
      if (m === CS.beamDots - 1) { out.x = bx; out.z = bz; out.y = fy + 0.15; out.s = 10; out.a = 0.6 * beam; rgb(out, 1, 0.8, 0.35); return out; }
      const u = rm ? (m + 0.5) / (CS.beamDots - 1) : ((cl * 0.06 + m / (CS.beamDots - 1) + ci * 0.31) % 1);
      out.x = bx + Math.sin(cl * 0.4 + m * 2.1 + ci) * 0.25; out.z = bz + Math.cos(cl * 0.33 + m * 1.7) * 0.25; out.y = fy + 0.4 + (1 - u) * 9.5;
      out.s = 5.5; out.a = 0.62 * beam * Math.sin(u * Math.PI); rgb(out, 1, 0.8, 0.3); return out;
    }
    if (j < o0.m) { // bats flutter off and come back
      const i = j - o0.b; const age = t - st.batAt; if (age < 0 || age > CS.batLen) return out;
      const u = age / CS.batLen; const b = bat[i]; const r = 8 * Math.sin(u * Math.PI);
      out.x = b.x + b.dx * r; out.z = b.z + b.dz * r; out.y = b.y - 2.2 * Math.sin(u * Math.PI) - 0.2; out.s = 2.4; rgb(out, 0.1, 0.05, 0.16);
      out.a = 0.85 * Math.min(1, Math.sin(u * Math.PI) * 4) * (rm ? 1 : 0.65 + 0.35 * Math.sin(t * 17 + i * 2)); return out;
    }
    if (j < o0.e) { // glass-winged moths round the hero crystals
      const i = j - o0.m; const s = sites[(i * 3 + 1) % sites.length]; const ph = hash(i + 40) * TAU; const dir = i & 1 ? -1 : 1;
      const a = ph + (rm ? 0 : cl * 0.7 * dir); const r = s.s * 0.35 + 0.9 + 0.2 * Math.sin(cl * 0.6 + ph);
      out.x = s.x + Math.cos(a) * r; out.z = s.z + Math.sin(a) * r; out.y = s.mid + (rm ? 0 : 0.5 * Math.sin(cl * 1.3 + ph)); out.s = 1.1;
      rgb(out, s.rgb[0] * 0.4 + 0.6, s.rgb[1] * 0.4 + 0.6, s.rgb[2] * 0.4 + 0.6); out.a = 0.6 + (rm ? 0.1 : 0.4 * (0.5 + 0.5 * Math.sin(cl * 22 + ph))); return out;
    }
    if (j < o0.d) { // the salamander's blink (its bright eye, where the walk's cave life has it)
      salamanderPose(cl, pose); out.x = pose.x - Math.sin(pose.yaw) * 0.14; out.z = pose.z + Math.cos(pose.yaw) * 0.14; out.y = pose.y + 0.16; out.s = 0.28;
      rgb(out, 1, 0.85, 0.35); out.a = 0.8 * (rm ? 1 : eyeOpen(cl)); return out;
    }
    if (j < o0.s) { // drips: a falling bead and a small ring where it lands
      const k = j - o0.d; const q = DRIPS[Math.floor(k / (1 + CS.ringDots))]; const m = k % (1 + CS.ringDots); const i = Math.floor(k / (1 + CS.ringDots));
      if (rm) return out;
      const ph = dripPhase((t + i * 3.7) % q.every, DP); const fy = crystalY(q.x, q.z);
      rgb(out, 0.75, 0.9, 1);
      if (m === 0) { if (ph.fall <= 0) return out; out.x = q.x; out.z = q.z; out.y = fy + 0.25 + (1 - ph.fall * ph.fall) * 6; out.s = 0.5; out.a = 0.7; return out; }
      if (ph.ring <= 0) return out;
      const a = ((m - 1) / CS.ringDots) * TAU + i; const r = 0.1 + ph.ring * 0.45; out.x = q.x + Math.cos(a) * r; out.z = q.z + Math.sin(a) * r; out.y = fy + 0.06; out.s = 0.35; out.a = 0.55 * (1 - ph.ring); return out;
    }
    const line = j >= o0.l; const halo = !line && j < o0.t; const i = line ? j - o0.l : halo ? j - o0.h : j - o0.t; const age = t - st.secretAt; if (age < 0 || age > CS.secretLen || st.sy === undefined) return out;
    let u; let v; if (line) { const q = i >> 1; const f = (1 + (i & 1)) / 3; const a = CAT[OUTLINE[q]]; const b = CAT[OUTLINE[(q + 1) % OUTLINE.length]]; u = a[0] + (b[0] - a[0]) * f; v = a[1] + (b[1] - a[1]) * f; } else { u = CAT[i][0]; v = CAT[i][1]; }
    const rx = -st.fz; const rz = st.fx; // (right of the way she faces)
    const tw = rm ? 1 : 0.75 + 0.25 * Math.sin(age * 5 + i * 1.9);
    out.x = st.sx + rx * u * 3.4; out.z = st.sz + rz * u * 3.4; out.y = st.sy + v * 3.4; const e = sstep((age - i * (line ? 0.12 : 0.28)) / 0.8) * (1 - sstep((age - 7.5) / 2.5));
    if (halo) { out.s = 4.2; rgb(out, 0.12, 0.04, 0.3); out.a = 0.6 * e; return out; }
    if (line) { out.s = 1.4; rgb(out, 1, 0.8, 0.22); out.a = e * tw; return out; } // (the outline of the head: ears, cheeks and chin, so the shape reads as a cat)
    out.s = 2.4; rgb(out, 1, 0.86, 0.3); out.a = e * tw; return out;
  }
  return { n, o0, step, at, st, tint, worms, bat, dispose() { for (const f of off) { try { f?.(); } catch { /* gone */ } } } };
}
