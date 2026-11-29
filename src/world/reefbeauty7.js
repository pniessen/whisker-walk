// =============================================================================
// THE REEF: BEAUTY PASS 7 ("a sea-star constellation, and a ring of glass fish"). Lives in the lazy story stage; it has NO object of its own: its dots are
// extra slots of pass 6's pooled normal-blend Points 'reef:voice' (the sheet gained a white star and two tiny glass fish), so no mesh, caster or triangle.
//   * THE CONSTELLATION: seven sea stars lie on the sand in a gentle arc, each barely a glimmer. When she swims or walks over the NEXT one in the pattern
//     (the one that breathes a little) it lights, in its own soft colour, with one low chime (a rising five-note scale), and a thread of tiny dots joins it to
//     the one before. Over all seven the whole arc glows together once, a while, and fades; far away from it and it starts again. No reward, nothing to
//     win: a pretty thing to find. Wrong order: nothing happens. Reduced motion: no breathing and no wave, the same lights and chimes.
//   * THE GLASS FISH: now and then (a rare chance every so often of her own walk time, never the clock) a school of tiny glass fish gathers round her in a
//     slow ring, turns with her for a few seconds and drifts off. Reduced motion: never.
// Draws no random number and reads no clock or date (hashes of a counter and the walk's own seconds), so it is the same at every hour and on every date.
// Lite rung: a smaller school. Bare rung: not made (pass 6 is not made there).
// =============================================================================

import * as P from './reefplan.js';
import { hash01 } from './reefhash.js';
import { TAU, smooth } from './reefkit.js';

const SALT = 0x72656637;
export const CELLS = Object.freeze({ star: 6, fishR: 4, fishL: 5 });
export const SEA = Object.freeze({ x: -14, z: 0, radius: 4.3, stars: 7, reach: 1.1, high: 2.4, show: 22, rearm: 26, hold: 9, lift: 0.14, size: 3.6, halo: 6.4, dots: 3, chime: 0.03 });
export const GLASS = Object.freeze({ n: 14, every: 50, chance: 0.4, come: 1.7, hold: 6.5, go: 2.6, radius: 1.8, spin: 0.9 });
export const NOTES = Object.freeze([523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66]); // a rising pentatonic: C D E G A C D
const HUES = Object.freeze([[0.4, 1, 0.9], [0.4, 0.9, 1], [0.5, 0.78, 1], [0.66, 0.68, 1], [0.8, 0.62, 1], [1, 0.64, 0.92], [1, 0.78, 0.7]]);
const ZIG = Object.freeze([0, 0.3, -0.2, 0.3, -0.15, 0.3, 0]);

/** Where the seven stars lie on the sand: a gentle arc of a crescent, a little off a straight line. */
export function starSpots() {
  return Array.from({ length: SEA.stars }, (_, k) => {
    const a = Math.PI * (1.08 - (0.95 * k) / (SEA.stars - 1));
    const x = SEA.x + Math.cos(a) * SEA.radius; const z = SEA.z + Math.sin(a) * SEA.radius * 0.6 + ZIG[k];
    return { x, z, y: P.reefY(x, z) + SEA.lift };
  });
}

/** One soft sine and its octave-and-a-half partial for a star (optional-safe: only a real, un-muted audio object; one note at a time via `busy`). */
export function chimeNote(audio, hz, busy) {
  try {
    if (!audio || typeof audio.getContext !== 'function' || audio.isMuted?.()) return false;
    const ac = audio.getContext(); if (!ac?.createOscillator || !ac.createGain) return false;
    const t = ac.currentTime; if (busy && t < busy.until) return false;
    if (busy) busy.until = t + 0.9;
    const dest = audio.getMaster?.() ?? ac.destination;
    [[hz, 1], [hz * 2, 0.18]].forEach(([f, k]) => {
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(SEA.chime * k, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 1.6);
    });
    return true;
  } catch { return false; }
}

const DOTS = (SEA.stars - 1) * SEA.dots;
/** Slots this pass takes in the pooled Points: stars (a star and a halo each), the threads between them, the glass fish. */
export const slotCount = (rung) => SEA.stars * 2 + DOTS + (rung === 'lite' ? 8 : GLASS.n);

// createReefBeauty7({ reducedMotion, rung, audio }) -> { slots, update(dt, cat, camera, level, base, put, off), force, state, dispose }
export function createReefBeauty7({ reducedMotion = false, rung = 'high', audio = null }) {
  const nFish = rung === 'lite' ? 8 : GLASS.n;
  const spots = starSpots();
  const lit = new Float32Array(SEA.stars); // 0..1 each, eased
  const on = new Uint8Array(SEA.stars);
  const busy = { until: 0 };
  const st = { next: 0, done: 0, completions: 0, chimes: 0, glass: 0, phase: 'none', fish: nFish };
  let clock = 0; let opp = 0; let nextOpp = GLASS.every; let wasNear = false; let allT = -1; let away = 0;
  let ringT = -1; let forceRing = false; const centre = { x: 0, y: 0, z: 0, ok: false };
  const slots = slotCount(rung);

  const lightNext = (k) => { on[k] = 1; st.next = k + 1; st.chimes++; chimeNote(audio, NOTES[k], busy); if (k === SEA.stars - 1) { allT = 0; st.completions++; } };

  const api = {
    slots, spots, get state() { return { ...st, lit: Array.from(lit), on: Array.from(on) }; },
    force(kind) { if (kind === 'glass') forceRing = true; },
    update(dt, cat, camera, level, base, put, off) {
      dt = Math.max(0, Math.min(dt, 0.5)) || 0; clock += dt;
      const calm = reducedMotion; const tm = calm ? 0 : clock; const lvl = calm ? 0.85 : 0.7 + 0.3 * level; // (reduced motion: one steady level, the same at every hour)
      const near = !!cat && Math.hypot(cat.x - SEA.x, cat.z - SEA.z) < SEA.show;
      // ---- the constellation
      if (cat) {
        const far = Math.hypot(cat.x - SEA.x, cat.z - SEA.z) > SEA.rearm;
        away = far ? away + dt : 0;
        if (away > 3 && (st.next > 0)) { on.fill(0); st.next = 0; allT = -1; } // (it begins again once she has been away a while)
        if (near && st.next < SEA.stars) {
          const s = spots[st.next];
          if (Math.hypot(cat.x - s.x, cat.z - s.z) < SEA.reach && cat.y < s.y + SEA.high) lightNext(st.next);
        }
      }
      if (allT >= 0) { allT += dt; if (allT > SEA.hold) allT = -1; }
      const finale = allT >= 0 ? Math.sin(Math.PI * Math.min(1, allT / SEA.hold)) : 0;
      if (near || wasNear) {
        for (let k = 0; k < SEA.stars; k++) {
          const want = on[k] ? 1 : 0; lit[k] += (want - lit[k]) * Math.min(1, dt * 2.4); if (!on[k] && lit[k] < 0.002) lit[k] = 0;
          const s = spots[k]; const c = HUES[k]; const i0 = base + k * 2;
          const breath = calm ? 0.5 : 0.5 + 0.5 * Math.sin(tm * 1.6 + k);
          const hint = k === st.next ? 0.16 + 0.12 * breath : 0.07; // the next one breathes a little; the rest barely glimmer
          const wave = finale * (calm ? 0.35 : 0.35 + 0.3 * Math.sin(tm * 3 - k * 0.9));
          const a = near ? Math.min(1, (hint + lit[k] * 0.82 + wave * lit[k]) * lvl) : 0;
          put(i0, CELLS.star, s.x, s.y, s.z, SEA.size * (0.8 + 0.2 * lit[k]), c[0], c[1], c[2], a);
          put(i0 + 1, 0, s.x, s.y + 0.05, s.z, SEA.halo * (0.7 + 0.5 * lit[k]), c[0], c[1], c[2], near ? Math.min(0.6, lit[k] * 0.5 * lvl + wave * 0.15 * lit[k]) : 0);
        }
        const d0 = base + SEA.stars * 2;
        for (let k = 0; k < SEA.stars - 1; k++) for (let j = 0; j < SEA.dots; j++) { // a thread of tiny dots between two stars that are both lit
          const i = d0 + k * SEA.dots + j; const u = (j + 1) / (SEA.dots + 1); const a = spots[k]; const b = spots[k + 1];
          const e = Math.min(lit[k], lit[k + 1]); const c = HUES[k];
          put(i, 3, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + 0.04, a.z + (b.z - a.z) * u, 0.7, c[0], c[1], c[2], near ? e * 0.55 * lvl : 0);
        }
        wasNear = near;
      }
      // ---- the glass fish: a rare ring round her (never under reduced motion)
      const f0 = base + SEA.stars * 2 + DOTS;
      if (!calm && cat) {
        if (ringT < 0 && (forceRing || clock > nextOpp)) {
          if (forceRing || hash01(opp, SALT) < GLASS.chance) { ringT = 0; st.glass++; centre.x = cat.x; centre.y = cat.y; centre.z = cat.z; centre.ok = true; }
          forceRing = false; nextOpp = clock + GLASS.every; opp++;
        }
        if (ringT >= 0) {
          ringT += dt;
          const total = GLASS.come + GLASS.hold + GLASS.go;
          const kc = 1 - Math.min(1, dt * 3); centre.x = cat.x + (centre.x - cat.x) * kc; centre.z = cat.z + (centre.z - cat.z) * kc; centre.y = cat.y + (centre.y - cat.y) * kc;
          const come = smooth(ringT / GLASS.come); const go = smooth((ringT - GLASS.come - GLASS.hold) / GLASS.go);
          st.phase = ringT < GLASS.come ? 'come' : ringT < GLASS.come + GLASS.hold ? 'hold' : 'go';
          const ew = camera?.matrixWorld?.elements; const rx = ew ? ew[0] : 1; const rz = ew ? ew[2] : 0; // her camera's right, to turn each little fish the way it swims
          for (let f = 0; f < nFish; f++) {
            const ph = (f / nFish) * TAU + hash01(f, SALT + 1) * 0.3; const ang = ph + GLASS.spin * ringT;
            const r = (GLASS.radius * (0.9 + 0.2 * hash01(f, SALT + 2)) + 0.18 * Math.sin(ringT * 1.3 + f)) * (0.25 + 0.75 * come) + go * 2.2;
            const x = centre.x + Math.cos(ang) * r + (1 - come) * (hash01(f, SALT + 3) - 0.5) * 8; const z = centre.z + Math.sin(ang) * r + (1 - come) * (hash01(f, SALT + 4) - 0.5) * 8;
            const y = Math.max(P.reefY(x, z) + 0.4, centre.y + 0.55 + (hash01(f, SALT + 5) - 0.5) * 0.9 + 0.1 * Math.sin(ringT * 1.7 + f * 2) + go * 0.9 + (1 - come) * 0.6);
            const right = -Math.sin(ang) * rx + Math.cos(ang) * rz > 0; // (she turns anticlockwise: the tangent is (-sin, cos))
            const a = Math.min(1, come * 1.4) * (1 - go) * 0.9;
            put(f0 + f, right ? CELLS.fishR : CELLS.fishL, x, y, z, 1.3 + 0.4 * hash01(f, SALT + 6), 0.82, 0.96, 1, a);
          }
          if (ringT > total) { ringT = -1; st.phase = 'none'; for (let f = 0; f < nFish; f++) off(f0 + f); }
        }
      } else if (ringT >= 0) { ringT = -1; st.phase = 'none'; for (let f = 0; f < nFish; f++) off(f0 + f); }
      return (near || wasNear) || ringT >= 0;
    },
    dispose() { on.fill(0); lit.fill(0); },
  };
  return api;
}
