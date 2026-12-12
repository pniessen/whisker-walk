// =============================================================================
// THE MARKET'S SOUND BEDS (split out of marketsound.js): the zone beds (the
// water's hush, the bees' hum, the burble, the banter, the accordion), the
// weather's air bed, their gains easing toward her nearness, and their clean-up.
// The bed record is made by newBed() and kept by createMarketSound; each step
// takes the sound kit (marketsoundkit.js) it plays through.
// =============================================================================
import { CALLS, loudness } from './roofssound.js';
import { ZONES, capBeds, dist, gapOf } from './marketsoundconfig.js';

/** @typedef {import('./marketsoundconfig.js').Pt} Pt */
/** @typedef {import('./marketsoundconfig.js').ZoneSpots} ZoneSpots */
/** @typedef {ReturnType<typeof import('./marketsoundkit.js').createSoundKit>} SoundKit */
/** @typedef {{ kind: string, src: AudioBufferSourceNode | null, osc: OscillatorNode[], g: GainNode }} ExtraBed */
/** @typedef {ReturnType<typeof newBed>} Bed */

// The beds: two always-on voices (the water's hush, the bees' hum) whose gains ease toward her nearness, and two that
// call now and then (a gull's cry, a bakery bell) at that loudness. All off while muted.
export function newBed() {
  return { air: /** @type {{ src: AudioBufferSourceNode, f: BiquadFilterNode, g: GainNode } | null} */ (null), made: false, extra: /** @type {{ burble: ExtraBed, banter: ExtraBed, accordion: ExtraBed } | null} */ (null), tillDue: 6, tillN: 0, chord: -1, water: /** @type {{ src: AudioBufferSourceNode, g: GainNode } | null} */ (null), bees: /** @type {{ o: OscillatorNode, lfo: OscillatorNode, g: GainNode } | null} */ (null), wGain: 0, bGain: 0, gullDue: 0, bellDue: 0, gullN: 0, bellN: 0, greeted: false };
}

export const ease = /** @param {{ gain: AudioParam }} node @param {number} to @param {number} now */ (node, to, now) => {
  try {
    node.gain.setTargetAtTime(to, now, ZONES.ease);
  } catch {
    // an odd node: leave it
  }
};

/** @param {SoundKit} kit @param {Bed} bed @param {AudioContext} c */
function makeBeds(kit, bed, c) {
  const master = kit.getMaster();
  bed.made = true;
  try {
    const src = c.createBufferSource();
    src.buffer = kit.noiseBuffer(c);
    src.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = 1900;
    lp.Q.value = 0.45;
    const g = c.createGain();
    g.gain.value = 0;
    src.connect(lp).connect(g).connect(/** @type {GainNode} */ (master));
    src.start();
    bed.water = { src, g };
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 190;
    const lfo = c.createOscillator();
    lfo.frequency.value = 23;
    const lg = c.createGain();
    lg.gain.value = 9;
    lfo.connect(lg).connect(o.frequency);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 380;
    bp.Q.value = 3;
    const g2 = c.createGain();
    g2.gain.value = 0;
    o.connect(bp).connect(g2).connect(/** @type {GainNode} */ (master));
    o.start();
    lfo.start();
    bed.bees = { o, lfo, g: g2 };
    // beauty pass 13: the fountain's bubbling (noise through a narrow band that sweeps, chopped quickly), the fish stall's banter (a murmur
    // through a vowel-like band, chopped at a syllable's pace) and an accordion (three triangles in a chord that changes slowly, a little tremolo)
    const mk = /** @param {string} kind @param {number} band @param {number} q @param {[string, number, number][]} lfos */ (kind, band, q, lfos) => {
      const src = c.createBufferSource(); src.buffer = kit.noiseBuffer(c); src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = band; bp.Q.value = q;
      const am = c.createGain(); am.gain.value = 0.5;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(bp).connect(am).connect(g).connect(/** @type {GainNode} */ (master));
      const osc = /** @type {OscillatorNode[]} */ ([]);
      for (const [to, f, depth] of lfos) { const l = c.createOscillator(); l.frequency.value = f; const lg = c.createGain(); lg.gain.value = depth; l.connect(lg).connect(to === 'f' ? bp.frequency : am.gain); l.start(); osc.push(l); }
      src.start();
      return { kind, src, osc, g };
    };
    const acc = c.createGain(); acc.gain.value = 0;
    const alp = c.createBiquadFilter(); alp.type = 'lowpass'; alp.frequency.value = 1500; alp.Q.value = 0.4;
    const am = c.createGain(); am.gain.value = 0.85; const trem = c.createOscillator(); trem.frequency.value = 5.2; const tg = c.createGain(); tg.gain.value = 0.15; trem.connect(tg).connect(am.gain);
    const voices = ZONES.accordion.chords[0].map((f, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.connect(alp); o.start(); return o; });
    alp.connect(am).connect(acc).connect(/** @type {GainNode} */ (master));
    trem.start();
    bed.extra = { burble: mk('burble', 1100, 5, [['f', 3.1, 380], ['a', 6.3, 0.5]]), banter: mk('banter', 520, 1.4, [['f', 0.37, 140], ['a', 3.9, 0.5]]), accordion: { kind: 'accordion', src: null, osc: [...voices, trem], g: acc } };
  } catch {
    bed.water = bed.bees = bed.extra = null; // no beds on a context that cannot make them; the rest plays on
  }
}

// the weather's air: one noise bed, its band and gain following the rain and the wind
/** @param {SoundKit} kit @param {Bed} bed @param {number} rain @param {number} wind */
export function stepAir(kit, bed, rain, wind) {
  const c = kit.bus();
  if (!c) return;
  try {
    if (!bed.air && (rain > 0.02 || wind > 0.02)) {
      const src = c.createBufferSource();
      src.buffer = kit.noiseBuffer(c);
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 0.5;
      const g = c.createGain();
      g.gain.value = 0;
      src.connect(f).connect(g).connect(/** @type {GainNode} */ (kit.getMaster()));
      src.start();
      bed.air = { src, f, g };
    }
    if (!bed.air) return;
    const now = c.currentTime;
    const q = kit.muted() ? 0 : 1;
    bed.air.f.frequency.setTargetAtTime(rain > wind ? 3800 : 650, now, 0.4);
    ease(bed.air.g, q * (0.011 * rain + 0.016 * wind), now);
  } catch {
    bed.air = null;
  }
}

// the zone beds' gains for her spot this frame, and the calls that come now and then (till, gull, bakery bell)
/** @param {SoundKit} kit @param {Bed} bed @param {ZoneSpots} zones @param {{ walk: number, nightW: number, crowd: number }} s @param {Pt | null} catPos */
export function stepZones(kit, bed, zones, { walk, nightW, crowd }, catPos) {
  const { withBus, chirp, tone } = kit;
  const quiet = kit.muted() || !catPos;
  const c = kit.bus();
  if (!c) return;
  try {
    if (!bed.made) makeBeds(kit, bed, c);
    const now = c.currentTime;
    const fd = Math.hypot(/** @type {Pt} */ (catPos).x - ZONES.water.at.x, /** @type {Pt} */ (catPos).z - ZONES.water.at.z);
    const gains = {
      water: quiet ? 0 : (1 + 0.6 * nightW) * ZONES.water.gain * loudness(fd, ZONES.water.ear),
      bees: quiet ? 0 : ZONES.bees.gain * loudness(dist(catPos, zones.bees), ZONES.bees.ear),
      burble: quiet ? 0 : ZONES.burble.gain * loudness(fd, ZONES.burble.ear),
      banter: quiet || !zones.gulls ? 0 : ZONES.banter.gain * (1 + 0.8 * crowd) * loudness(dist(catPos, zones.gulls), ZONES.banter.ear) * (1 - nightW),
      accordion: quiet || !zones.accordion ? 0 : ZONES.accordion.gain * loudness(dist(catPos, zones.accordion), ZONES.accordion.ear) * (1 - nightW),
    };
    capBeds(gains);
    if (bed.water) ease(bed.water.g, gains.water, now);
    if (bed.bees) ease(bed.bees.g, gains.bees, now);
    if (bed.extra) {
      ease(bed.extra.burble.g, gains.burble, now); ease(bed.extra.banter.g, gains.banter, now); ease(bed.extra.accordion.g, gains.accordion, now);
      const chord = Math.floor(walk / ZONES.accordion.every) % ZONES.accordion.chords.length;
      if (chord !== bed.chord) { bed.chord = chord; bed.extra.accordion.osc.slice(0, 3).forEach((o, i) => { try { o.frequency.setTargetAtTime(ZONES.accordion.chords[chord][i], now, 0.5); } catch { /* an odd node */ } }); }
    }
    if (quiet) return;
    if (zones.till && walk >= bed.tillDue) { // a till's coins now and then, near the milk stall
      const l = loudness(dist(catPos, zones.till), ZONES.till.ear);
      if (l > 0) withBus((cc, n0) => [[3400, 0], [4500, 0.07], [3400, 0.19]].forEach(([f, at]) => tone(cc, 'sine', f, f * 0.97, n0 + at, 0.16, 0.002, ZONES.till.gain * l)));
      bed.tillN++;
      bed.tillDue = walk + gapOf(80 + bed.tillN % 7, bed.tillN, ZONES.till.every);
    }
    if (walk >= bed.gullDue) {
      const l = loudness(dist(catPos, zones.gulls), ZONES.gulls.ear);
      if (l > 0) chirp(CALLS.gull, l * ZONES.gulls.gain / CALLS.gull.gain);
      bed.gullN++;
      bed.gullDue = walk + gapOf(60 + bed.gullN % 7, bed.gullN, ZONES.gulls.every);
    }
    if (walk >= bed.bellDue) {
      const l = loudness(dist(catPos, zones.bells), ZONES.bells.ear);
      if (l > 0) {
        withBus((cc, n0) => {
          tone(cc, 'sine', 1318, 1318, n0, 1.1, 0.004, ZONES.bells.gain * l);
          tone(cc, 'sine', 1760, 1760, n0 + 0.5, 1.0, 0.004, ZONES.bells.gain * l * 0.7);
        });
      }
      bed.bellN++;
      bed.bellDue = walk + gapOf(70 + bed.bellN % 7, bed.bellN, ZONES.bells.every);
    }
  } catch {
    bed.water = bed.bees = bed.extra = null;
  }
}

/** @param {Bed} bed */
export function disposeBeds(bed) {
  for (const v of /** @type {({ src?: AudioBufferSourceNode | null, o?: OscillatorNode, lfo?: OscillatorNode, osc?: OscillatorNode[], g: GainNode } | null)[]} */ ([bed.water, bed.bees, bed.air, ...(bed.extra ? Object.values(bed.extra) : [])])) {
    if (!v) continue;
    for (const n of [v.src, v.o, v.lfo, ...(v.osc ?? [])]) { try { n?.stop(); n?.disconnect(); } catch { /* done */ } }
    try { v.g.disconnect(); } catch { /* done */ }
  }
}
