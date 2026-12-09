// =============================================================================
// THE CRYSTAL CAVE: BEAUTY PASS 14 (2026-11-28), festive evenings, her voice and moves, a calm aurora. No THREE here: these are more slots of pass 11's one pooled normal-blend `crystal:echo` Points
// (crystalecho.js owns the geometry and the sprite atlas and draws them; each slot may ask for a sprite SHAPE: 0 soft dot, 1 faceted crystal, 2 four-point star, 3 ear). NET ZERO triangles, no mesh, no caster,
// no light, no collider, no word, no gameplay effect, no progress, no save. Lives in the lazy story stage; nothing here is in the start-up chunk.
//   (a) FESTIVE EVENINGS through the game's own holiday mechanism (holidays.js activeHolidays and nightOf, the Settings choice 'holidayDecor' the walk hands in, `?holiday=` as everywhere; 'off' shows none, harvest
//       included; the same rule as marketfest.js, greenhousefeast.js and junglebeauty14.js, a test holds it equal): the crystals' glow temperature shimmers gently (Christmas red, green and gold; Hanukkah blue-white;
//       Winter Lights gold and ice; amber-orange in an autumn without a holiday), a lit CRYSTAL TREE (tiers of little faceted crystals, a spiral of lights, a star, tiny sparkles) stands in the main chamber, and
//       the hero crystals wear a small twinkling star each. The date is read once at the start (`now`); nothing here reads a clock, so the cave is the same at every hour.
//   (b) HER VOICE AND MOVES: a meow makes the nearest crystals ring ONE pure note and the bats call back (a tiny chirp, a glint at each roost); a landing sends a soft puff of crystal dust, and a landing by a
//       stalagmite (or on a stepping crystal) plinks one pentatonic note (one at a time, never over the cave's voice cap); calling or chatting near the sleeping stone cat makes its ears twitch.
//   (d) A CALM SURPRISE: once in a while (every two to four minutes of the walk, never during the lullaby) a slow aurora of colour drifts across the cave ceiling for about forty seconds.
// Reduced motion: the festive colours and lights stand still, no puff, no ear flick, the aurora hangs still and fades in and out (every sound still answers; sound is not motion). Lower rungs draw fewer
// slots; the bare rung builds nothing (crystalecho.js returns first). Draws no random number (a hash of a counter) and reads no clock of its own: time arrives as `t`, the date as `now`.
// Audio is the game's own object and every call is optional-safe. Memory is fixed: every array is made once.
// =============================================================================
import { crystalY, domeY } from './crystalplan.js'; import { deco, decoRgb } from '../cues.js';
import { planBeauty2, planDecor, ZONE_RGB } from './crystaldecor.js';
import { STATUE } from './crystaltalesplan.js';
import { hangPose } from './cavelife.js';
import { claimVoice } from './crystallife.js';
import { calm } from './crystalcalm.js';
import { activeHolidays, nightOf } from '../holidays.js';
import { bus } from '../events.js';

const TAU = Math.PI * 2;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const hash = (/** @type {number} */ n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const R = [0, 0, 0]; const rgb = (/** @type {{ rgb?: number[] }} */ o, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => { R[0] = a; R[1] = b; R[2] = c; o.rgb = R; }; // (one scratch colour: the caller copies it at once)
const TIER_R = Object.freeze([0.95, 0.62, 0.3]); const TIER_Y = Object.freeze([0.55, 1.45, 2.3]); const TIER_S = Object.freeze([1.6, 1.3, 1.1]);
const PENTA = Object.freeze([1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]); // a major pentatonic: any two notes together agree

export const CF = Object.freeze({
  tiers: Object.freeze({ high: [6, 4, 3], low: [5, 4, 2], lite: [4, 3, 0] }), lights: Object.freeze({ high: 12, low: 9, lite: 6 }), sparks: Object.freeze({ high: 6, low: 4, lite: 2 }),
  glints: Object.freeze({ high: 14, low: 9, lite: 5 }), puff: Object.freeze({ high: 8, low: 6, lite: 4 }), aurora: Object.freeze({ high: 28, low: 18, lite: 8 }),
  tree: Object.freeze({ x: -6.5, z: 14, h: 3.2 }), shimmer: 0.5, earR: 9, gap: 1.5, plinkGap: 0.8, stagR: 3.2,
  auroraFirst: 50, auroraLen: 38, auroraGapMin: 100, auroraGapSpan: 120, auroraAhead: 20, auroraSpan: 17,
});

// ---- (a) the festival ---------------------------------------------------------------------------------------------------------------------------------------------
/** the festival the cave wears: { kind: 'christmas'|'hanukkah'|'both'|'winter'|'harvest', christmas, hanukkah, night } or null. The same rule as marketfest.js. Pure. */
export function festivalOf(pick = 'auto', now = /** @type {Date | undefined} */ (undefined), season = /** @type {string | null} */ (null)) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas'); let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false;
  else if (pick === 'hanukkah' && hanukkah) christmas = false;
  if (christmas || hanukkah) return { kind: christmas && hanukkah ? 'both' : christmas ? 'christmas' : 'hanukkah', christmas, hanukkah, night: hanukkah ? nightOf(now) : 0 };
  if (on.includes('winter')) return { kind: 'winter', christmas: false, hanukkah: false, night: 0 };
  if (season === 'autumn') return { kind: 'harvest', christmas: false, hanukkah: false, night: 0 };
  return null;
}
/** 'autumn' for September to November (the northern year, as every other place's date season), else null. Pure. */
export const autumnOf = (/** @type {unknown} */ d) => { const m = d instanceof Date ? d.getMonth() : -1; return m >= 8 && m <= 10 ? 'autumn' : null; };

const PAL = Object.freeze({
  christmas: [[1, 0.16, 0.14], [1, 0.8, 0.28], [0.2, 0.92, 0.38], [1, 0.97, 0.9]], hanukkah: [[0.3, 0.55, 1], [0.95, 0.98, 1], [0.6, 0.82, 1]],
  winter: [[1, 0.84, 0.42], [0.78, 0.92, 1], [1, 0.94, 0.72]], harvest: [[1, 0.56, 0.16], [0.96, 0.36, 0.14], [1, 0.8, 0.26]],
});
// the glow-temperature multipliers the crystals' shader takes (gentle: blended half way toward the colour)
const TINT = Object.freeze({
  christmas: [[1.32, 0.7, 0.7], [0.72, 1.2, 0.76], [1.3, 1.1, 0.6]], hanukkah: [[0.76, 0.95, 1.32], [0.95, 1.08, 1.32]], winter: [[1.26, 1.1, 0.68], [0.84, 1.06, 1.32]], harvest: [[1.32, 0.92, 0.54], [1.26, 0.78, 0.5]],
});
const BOTH_PAL = Object.freeze([...PAL.christmas.slice(0, 3), ...PAL.hanukkah]); const BOTH_TINT = Object.freeze([...TINT.christmas, ...TINT.hanukkah]); // (Christmas and Hanukkah together alternate)
/** @typedef {NonNullable<ReturnType<typeof festivalOf>>} Fest */
const palOf = (/** @type {Fest} */ fest) => (fest.kind === 'both' ? BOTH_PAL : PAL[/** @type {keyof typeof PAL} */ (fest.kind)]);
const tintOf = (/** @type {Fest} */ fest) => (fest.kind === 'both' ? BOTH_TINT : TINT[/** @type {keyof typeof TINT} */ (fest.kind)]);
/** The festive glow-temperature multiplier at walk time t (a slow shimmer through the festival's colours; the plain average, steady, when `still`). Pure but for `out`. */
export function festTint(/** @type {Fest | null} */ fest, /** @type {number} */ t, /** @type {boolean} */ still, out = [1, 1, 1]) {
  if (!fest) { out[0] = out[1] = out[2] = 1; return out; }
  const L = tintOf(fest); const n = L.length; let c0; let c1; let f;
  if (still) { for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < n; i++) s += L[i][k]; out[k] = 1 + (s / n - 1) * CF.shimmer; } return out; }
  const p = ((t / 9) % n + n) % n; const i = Math.floor(p); f = sst(p - i); c0 = L[i % n]; c1 = L[(i + 1) % n];
  for (let k = 0; k < 3; k++) out[k] = 1 + (c0[k] + (c1[k] - c0[k]) * f - 1) * CF.shimmer;
  return out;
}

// ---- (d) the aurora ------------------------------------------------------------------------------------------------------------------------------------------------
const AUR = Object.freeze([[0.04, 0.95, 0.42], [0.08, 0.62, 1], [0.55, 0.18, 1], [1, 0.2, 0.72]]); // (saturated: the cave's tone-mapping lifts a pale colour to grey)
/** The aurora's strength s seconds after it begins: slowly up, held, slowly down (0 to 1). Pure. */
export const auroraEnv = (/** @type {number} */ s) => (s < 0 || s > CF.auroraLen ? 0 : sst(s / 7) * (1 - sst((s - (CF.auroraLen - 9)) / 9)));
/** The next aurora's start after the one that began at `from`, n-th: two to four minutes later (never before the first). Pure. */
export const auroraNext = (/** @type {number} */ from, /** @type {number} */ n) => from + CF.auroraGapMin + hash(n * 13 + 5) * CF.auroraGapSpan;

// ---- the sounds (the walk's own audio object only; silent when muted; optional-safe) --------------------------------------------------------------------------------
/** @typedef {{ x: number, y: number, z: number, a: number, s: number, h: number, rgb?: number[] }} Slot */
/** @typedef {{ getContext?: () => AudioContext | null, isMuted?: () => boolean, getMaster?: () => AudioNode | null } | null | undefined} SoundHost */
function soundCtx(/** @type {SoundHost} */ audio) {
  if (!audio || typeof audio.getContext !== 'function' || audio.isMuted?.()) return null;
  return audio.getContext() ?? null;
}
/** One pure bell note (a sine and its quiet octave) with a soft fall, for the nearest crystal answering a meow. Quiet; false when muted or the cave's voices are all in use. */
export function ringRaw(/** @type {SoundHost} */ audio, ratio = 1) {
  const ac = soundCtx(audio); if (!ac) return false;
  const now = ac.currentTime; if (!claimVoice(ac, now, 0.7)) return false;
  const dest = audio?.getMaster?.() ?? ac.destination; const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.022, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2); g.connect(dest);
  [[880, 1], [1760, 0.18]].forEach(([f, v]) => { const o = ac.createOscillator(); const h = ac.createGain(); o.type = 'sine'; o.frequency.value = f * ratio; h.gain.value = v; o.connect(h); h.connect(g); o.start(now); o.stop(now + 2.3); });
  return true;
}
/** The bats' answer: two tiny high chirps. Very quiet. */
export function chirpRaw(/** @type {SoundHost} */ audio, k = 0) {
  const ac = soundCtx(audio); if (!ac) return false;
  const now = ac.currentTime; if (!claimVoice(ac, now, 0.3)) return false;
  const dest = audio?.getMaster?.() ?? ac.destination;
  for (let n = 0; n < 2; n++) {
    const at = now + n * 0.13; const f = 3100 + 500 * hash(k * 3 + n); const o = ac.createOscillator(); const g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 1.35, at + 0.06);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.0034, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.09); o.connect(g); g.connect(dest); o.start(at); o.stop(at + 0.1);
  }
  return true;
}
/** A short crystal plink for a landing by a stalagmite: a triangle blip with a fast fall. Quiet. */
export function plinkRaw(/** @type {SoundHost} */ audio, ratio = 1) {
  const ac = soundCtx(audio); if (!ac) return false;
  const now = ac.currentTime; if (!claimVoice(ac, now, 0.4)) return false;
  const dest = audio?.getMaster?.() ?? ac.destination; const o = ac.createOscillator(); const g = ac.createGain();
  o.type = 'triangle'; o.frequency.value = 1046.5 * ratio; g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.02, now + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
  o.connect(g); g.connect(dest); o.start(now); o.stop(now + 0.6);
  return true;
}

/** The stone cat's ear tips (world x, y, z) for ear sd (-1 left, 1 right). Pure. */
export function earTip(/** @type {number} */ sd, out = /** @type {{ x: number, y: number, z: number }} */ ({})) {
  const k = STATUE.k; const lx = sd * 0.12 * k; const lz = 0.4 * k; const c = Math.cos(STATUE.yaw); const s = Math.sin(STATUE.yaw);
  out.x = STATUE.x + lx * c + lz * s; out.z = STATUE.z - lx * s + lz * c; out.y = crystalY(STATUE.x, STATUE.z) + 0.49 * k; return out;
}

export function createFestLayer({ rung = 'high', reducedMotion = false, audio = null, now = null, holidayDecor = 'auto' } = /** @type {{ rung?: 'high' | 'low' | 'lite', reducedMotion?: boolean, audio?: SoundHost, now?: Date | (() => Date) | null, holidayDecor?: string }} */ ({})) {
  const when = typeof now === 'function' ? now() : now instanceof Date ? now : new Date();
  const fest = festivalOf(holidayDecor, when, autumnOf(when)); const rm = reducedMotion;
  const TR = CF.tiers[rung]; const NL = CF.lights[rung]; const NK = CF.sparks[rung]; const NG = CF.glints[rung]; const NP = CF.puff[rung]; const NA = CF.aurora[rung];
  const NT = TR[0] + TR[1] + TR[2];
  const o = /** @type {Record<string, number>} */ ({ t: 0 }); o.l = o.t + NT; o.s = o.l + NL; o.k = o.s + 2; o.g = o.k + NK; o.m = o.g + NG; o.b = o.m + 3; o.p = o.b + 3; o.q = o.p + NP; o.e = o.q + 2; o.a = o.e + 4; const n = o.a + NA;
  const warm = deco(0.65, 1); const topStar = deco([1, 0.95, 0.7], [1, 1, 1]); const topHalo = deco([1, 0.86, 0.4], [1, 0.8, 0.92]); const pal = (fest ? palOf(fest) : PAL.christmas).map(decoRgb); const hero = planBeauty2('high').hero; const stag = planDecor('high').stag;
  const sites = hero.map((/** @type {{ x: number, z: number, s: number, hue: string }} */ h) => ({ x: h.x, z: h.z, top: crystalY(h.x, h.z) + 1.4 + h.s * 1.2, rgb: /** @type {Record<string, readonly number[]>} */ (ZONE_RGB)[h.hue] ?? [1, 0.8, 0.5] }));
  const treeY = crystalY(CF.tree.x, CF.tree.z); const pose = /** @type {{ x: number, y: number, z: number }} */ ({}); const tip = /** @type {{ x: number, y: number, z: number }} */ ({});
  const tint = [1, 1, 1];
  const st = { fest, meowed: false, chatted: false, landed: false, meowAt: -99, nextMeow: 0, ringT: -1, chirpT: -1, near: [0, 1, 2], lastPlink: -99, plinkAt: -99, plinkI: 0, plinks: 0, rings: 0, chirps: 0, puffAt: -99, px: 0, pz: 0, ears: 0, earAt: -99, nextEar: 0,
    aurNext: /** @type {number} */ (CF.auroraFirst), aurAt: -99, aurX: 0, aurZ: 0, aurDX: 0, aurDZ: 1, auroras: 0, meows: 0, puffs: 0, fx: 0, fz: -1, clock: 0, sx: 0, sz: 0 };
  const c = { x: 0, z: 0, y: 0 };
  const off = [bus.on('tip:did', (/** @type {{ id?: string } | null | undefined} */ e) => { if (e && e.id === 'call') { st.meowed = true; st.chatted = true; } else if (e && e.id === 'chat') st.chatted = true; }), bus.on('pounce:land', () => { st.landed = true; })];
  const tintNow = (/** @type {number} */ tt) => festTint(fest, tt, rm, tint);
  tintNow(0);

  function step(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y?: number, z: number } | null | undefined} */ cat, /** @type {{ perched?: boolean } | null | undefined} */ session, x = /** @type {{ fx?: number, fz?: number, lull?: number }} */ ({})) {
    st.clock += rm ? 0 : dt; if (Number.isFinite(x.fx)) { st.fx = /** @type {number} */ (x.fx); st.fz = /** @type {number} */ (x.fz); }
    tintNow(t);
    if (!cat) return;
    c.x = cat.x; c.z = cat.z; c.y = Number.isFinite(cat.y) ? /** @type {number} */ (cat.y) : crystalY(cat.x, cat.z);
    if (st.meowed) {
      st.meowed = false;
      if (t >= st.nextMeow) { // the nearest three crystals: one rings, the bats call back
        st.nextMeow = t + CF.gap; st.meowAt = t; st.meows++; let d0 = 1e9; let d1 = 1e9; let d2 = 1e9; let i0 = 0; let i1 = 1; let i2 = 2;
        for (let i = 0; i < sites.length; i++) { const d = Math.hypot(sites[i].x - c.x, sites[i].z - c.z); if (d < d0) { d2 = d1; i2 = i1; d1 = d0; i1 = i0; d0 = d; i0 = i; } else if (d < d1) { d2 = d1; i2 = i1; d1 = d; i1 = i; } else if (d < d2) { d2 = d; i2 = i; } }
        st.near[0] = i0; st.near[1] = i1; st.near[2] = i2; st.ringT = t + 0.22; st.chirpT = t + 1.2;
      }
    }
    if (st.ringT >= 0 && t >= st.ringT) { st.ringT = -1; if (calm.allow('voice') && ringRaw(audio, PENTA[st.near[0] % PENTA.length])) st.rings++; }
    if (st.chirpT >= 0 && t >= st.chirpT) { st.chirpT = -1; if (calm.allow('voice') && chirpRaw(audio, st.meows)) st.chirps++; }
    // her call or chat near the sleeping stone cat: its ears twitch
    if (st.chatted) { st.chatted = false; if (Math.hypot(c.x - STATUE.x, c.z - STATUE.z) < CF.earR && t >= st.nextEar) { st.nextEar = t + 4; st.earAt = t; st.ears++; } }
    if (st.landed) {
      st.landed = false;
      if (t >= st.puffAt + 0.6) { st.puffAt = t; st.px = c.x; st.pz = c.z; st.puffs++; }
      if (t >= st.lastPlink + CF.plinkGap) { // a landing by a stalagmite group, or on a stepping crystal (perched), plinks one pentatonic note
        let near = -1; let bd = /** @type {number} */ (CF.stagR);
        for (let i = 0; i < stag.length; i++) { const d = Math.hypot(stag[i].x - c.x, stag[i].z - c.z); if (d < bd) { bd = d; near = i; } }
        if (near >= 0 || (session && session.perched)) {
          st.lastPlink = t; const k = near >= 0 ? near : st.plinks; st.plinkI = k; st.plinkAt = t; st.plinks++;
          if (near >= 0) { st.sx = stag[near].x; st.sz = stag[near].z; } else { st.sx = c.x; st.sz = c.z; }
          plinkRaw(audio, PENTA[k % PENTA.length] * (k % 2 ? 1 : 2) / 2);
        }
      }
    }
    // the aurora: now and then, never during the lullaby or while the cave already has two louder events
    if (t >= st.aurNext && !(/** @type {number} */ (x.lull) > 0.05) && calm.allow('mood')) {
      st.aurAt = t; st.auroras++; st.aurNext = auroraNext(t, st.auroras);
      st.aurX = c.x + st.fx * CF.auroraAhead; st.aurZ = c.z + st.fz * CF.auroraAhead; st.aurDX = -st.fz; st.aurDZ = st.fx;
    }
  }

  /** Slot j at time t: fills out { x, y, z, a, rgb, s, h } (s = size scale, h = sprite shape 0 dot, 1 crystal, 2 star, 3 ear, 4 a dot the haze hardly touches). Pure but for the shared `out`. */
  function at(/** @type {number} */ j, /** @type {number} */ t, /** @type {Slot} */ out) {
    out.a = 0; out.y = -50; out.x = c.x; out.z = c.z; out.s = 1; out.h = 0;
    const ck = rm ? 0 : t; const dayOn = fest ? 1 : 0;
    if (j < o.m) { // the festive slots
      if (!dayOn) return out;
      if (j < o.l) { // the crystal tree: tiers of little faceted crystals
        const tier = j < TR[0] ? 0 : j < TR[0] + TR[1] ? 1 : 2; const i = j - (tier === 0 ? 0 : tier === 1 ? TR[0] : TR[0] + TR[1]); const nn = TR[tier]; const R = TIER_R[tier]; const a = (i / nn) * TAU + tier * 0.7;
        out.x = CF.tree.x + Math.cos(a) * R; out.z = CF.tree.z + Math.sin(a) * R; out.y = treeY + TIER_Y[tier] + 0.12 * Math.sin(ck * 0.9 + i + tier); out.h = 1; out.s = TIER_S[tier];
        const p = pal[(i + tier) % pal.length]; out.rgb = p; out.a = 0.92; return out;
      }
      if (j < o.s) { // the spiral of lights, twinkling in sequence
        const i = j - o.l; const u = NL > 1 ? i / (NL - 1) : 0.5; const a = u * TAU * 2.5; const r = 1.0 * (1 - u) + 0.14;
        out.x = CF.tree.x + Math.cos(a) * r; out.z = CF.tree.z + Math.sin(a) * r; out.y = treeY + 0.3 + u * 2.55; out.s = 1.0; out.rgb = pal[i % pal.length];
        out.a = rm ? 0.9 : 0.62 + 0.38 * Math.max(0, Math.sin(t * 2.1 - i * 0.8)) ** 2; return out;
      }
      if (j < o.k) { // the star on top and its halo
        const i = j - o.s; out.x = CF.tree.x; out.z = CF.tree.z; out.y = treeY + CF.tree.h + 0.1; const top = i ? topHalo : topStar; rgb(out, top[0], top[1], top[2]);
        if (i) { out.s = 3.2; out.a = 0.35; return out; } out.h = 2; out.s = 2.6; out.a = rm ? 0.95 : 0.8 + 0.2 * Math.sin(t * 2.6); return out;
      }
      if (j < o.g) { // tiny sparkles that come and go round the tree
        const i = j - o.k; const per = 3.2; const cyc = Math.floor(t / per + i * 0.37); const ph = ((t / per + i * 0.37) % 1 + 1) % 1; const a = hash(cyc * 7 + i) * TAU; const r = 0.3 + 1.0 * hash(cyc * 5 + i);
        out.x = CF.tree.x + Math.cos(a) * r; out.z = CF.tree.z + Math.sin(a) * r; out.y = treeY + 0.4 + CF.tree.h * 0.8 * hash(cyc * 3 + i + 1); out.h = 2; out.s = 1.8; out.rgb = pal[(cyc + i) % pal.length];
        out.a = rm ? 0.5 : Math.sin(ph * Math.PI) * 0.85; return out;
      }
      const i = j - o.g; const s = sites[Math.floor((i * sites.length) / NG) % sites.length]; // a little star on each of a few hero crystals
      out.x = s.x; out.z = s.z; out.y = s.top + 0.15; out.h = 2; out.s = 1.5; const p = pal[i % pal.length]; out.rgb = p;
      out.a = rm ? 0.55 : 0.28 + 0.4 * Math.max(0, Math.sin(t * 1.7 - i * 1.3)) ** 2; return out;
    }
    if (j < o.p) { // her call: the nearest crystals ring, the bats call back
      const age = t - st.meowAt; if (age < 0) return out;
      if (j < o.b) { const i = j - o.m; const e = sst((age - 0.22) / 0.15) * (1 - sst((age - 0.5) / 1.4)); if (e <= 0) return out; const s = sites[st.near[i] % sites.length]; out.x = s.x; out.z = s.z; out.y = s.top + 0.5; out.h = 2; out.s = (i ? 1.6 : 2.4) * (0.9 + 0.1 * e); rgb(out, s.rgb[0] * 0.4 + 0.6, s.rgb[1] * 0.4 + 0.6, s.rgb[2] * 0.4 + 0.6); out.a = e * (i ? 0.5 : 0.9); return out; }
      const i = j - o.b; const e = sst((age - 1.2) / 0.12) * (1 - sst((age - 1.4) / 0.9)); if (e <= 0) return out; hangPose(i, st.clock, pose);
      out.x = pose.x; out.z = pose.z; out.y = pose.y + 0.3; out.h = 2; out.s = 1.1; rgb(out, 1, 0.9, warm); out.a = e * 0.85; return out;
    }
    if (j < o.q) { // a landing's soft puff of crystal dust
      if (rm) return out;
      const i = j - o.p; const age = t - st.puffAt; if (age < 0 || age > 1.3) return out;
      const u = age / 1.3; const a = (i / NP) * TAU + 0.4; const r = 0.15 + 0.7 * Math.sqrt(u);
      out.x = st.px + Math.cos(a) * r; out.z = st.pz + Math.sin(a) * r; out.y = crystalY(out.x, out.z) + 0.1 + 0.5 * u - 0.3 * u * u * (i % 2); out.s = 1.3 + 0.7 * u; if (i % 2) rgb(out, 0.82, 0.9, 1); else rgb(out, 1, 0.9, warm); out.a = 0.75 * (1 - u) * (1 - u) * Math.min(1, age / 0.06); return out;
    }
    if (j < o.e) { // the plink: a glint where the note came from
      const age = t - st.plinkAt; if (age < 0 || age > 1.1) return out;
      const i = j - o.q; const u = age / 1.1; out.x = st.sx; out.z = st.sz; out.y = crystalY(st.sx, st.sz) + (i ? 0.9 : 1.2) + 0.3 * u; out.h = i ? 1 : 2; out.s = i ? 1.0 : 1.8; if (i) rgb(out, 0.8, 0.9, 1); else rgb(out, 1, 0.9, warm); out.a = (1 - u) * (1 - u) * (i ? 0.6 : 0.85); return out;
    }
    if (j < o.a) { // the stone cat's ears twitch: each flicks up and out for a moment, left, right, left
      if (rm) return out;
      const k = j - o.e; const ear = k >> 1; const sd = ear ? 1 : -1; const age = t - st.earAt; const s = ear ? age - 0.3 : age >= 0.7 ? age - 0.7 : age; if (age < 0 || s < 0 || s > 0.4) return out;
      const e = Math.sin((s / 0.4) * Math.PI); earTip(sd, tip);
      if (k & 1) { out.x = tip.x; out.z = tip.z; out.y = tip.y + 0.35; out.h = 2; out.s = 1.1; rgb(out, 1, 0.95, 0.8); out.a = 0.8 * e; return out; }
      out.x = tip.x; out.z = tip.z; out.y = tip.y - 0.2 + 0.1 * e; out.h = 3; out.s = 1.0; rgb(out, 0.9, 0.86, 0.97); out.a = 0.7 * e; return out;
    }
    // the aurora: a soft ribbon of colour across the ceiling, drifting slowly
    const age = t - st.aurAt; const e = auroraEnv(age); if (e <= 0) return out;
    const i = j - o.a; const row = i & 1; const col = i >> 1; const NC = Math.max(2, NA >> 1); const u = col / (NC - 1); const sl = rm ? 0 : age * 0.35; const lat = (u - 0.5) * 2 * CF.auroraSpan + sl - (row ? 0.8 : 0);
    const wob = rm ? 0 : 2.2 * Math.sin(age * 0.18 + u * 5.1);
    out.x = st.aurX + st.aurDX * lat + st.aurDZ * wob; out.z = st.aurZ + st.aurDZ * lat - st.aurDX * wob; out.y = domeY(Math.hypot(out.x, out.z)) - 2.4 - row * 4.8 - 1.2 * Math.sin(u * Math.PI) - (rm ? 0 : 0.6 * Math.sin(age * 0.3 + u * 7 + row)); // (two rows: a curtain whose lower hem hangs low enough to be seen from the play camera)
    const w = (u * 2.2 + (rm ? 0 : age * 0.02)) % AUR.length; const k0 = Math.floor(w) % AUR.length; const f = w - Math.floor(w); const A = AUR[k0]; const B = AUR[(k0 + 1) % AUR.length];
    rgb(out, A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f); out.h = 4; out.s = 11 + 2 * Math.sin(u * 6 + 1); out.a = (row ? 0.6 : 0.4) * e * (0.7 + 0.3 * Math.sin(u * Math.PI)); return out;
  }
  return { n, o, step, at, st, fest, tint, dispose() { for (const f of off) { try { f?.(); } catch { /* gone */ } } } };
}

