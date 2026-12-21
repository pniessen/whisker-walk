import { isIndoor } from './indoor.js';

// The ambience: looping and timed layers per area, split out of audio.js (review F).
// createAmbientLayers() returns the layer builders (each { stop(), mix? }) and
// loopedNoiseSource; buildAmbient() picks the layers for an area, weather and hour.

/**
 * @param {{ ensure: () => AudioContext, getMaster: () => GainNode, isMuted: () => boolean, tone: import('./audiovoices.js').Voices['tone'], vocal: import('./audiovoices.js').Voices['vocal'] }} deps
 */
export function createAmbientLayers({ ensure, getMaster, isMuted, tone, vocal }) {
  // --- Ambient layers -------------------------------------------------
  // Each builder below returns { stop() } and connects its own audio graph
  // to `master` (never straight to ac.destination), same as tone()/vocal().
  // startAmbient() composes a set of these per area/weather/dusk and keeps
  // them in `ambient` (an array) so stopAmbient() can tear every one down —
  // no leaked intervals or dangling buffer sources across walks.
  // A layer may also return mix(m): setAmbientMix(m) hands it the area's live
  // mix (the Gorge's { high, cave }: high 0 on the floor to 1 on the
  // clifftop, cave 0 outside to 1 at a cave's far end). A layer
  // without one ignores it, so every other area sounds as it always has.

  function loopedNoiseSource(durationSec) {
    const ac = ensure();
    const size = Math.floor(ac.sampleRate * durationSec);
    const buffer = ac.createBuffer(1, size, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * 0.3;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }

  // filtered looping noise swelled by a slow LFO = waves. Seaside only.
  function wavesLayer() {
    const ac = ensure();
    const src = loopedNoiseSource(2);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = ac.createGain();
    // Routed through the master bus, so this long-lived node stays in sync
    // with any later setVolume() call instead of freezing at the volume
    // factor present when it started.
    g.gain.value = 0.05;
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 0.035;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(getMaster());
    src.start();
    lfo.start();
    return { stop: () => { src.stop(); lfo.stop(); } };
  }

  // Same technique as wavesLayer, but lower-passed and much quieter — a
  // soft backdrop for neighborhood/park walks.
  // gain and cutoff default to the generic wind, so every existing area sounds
  // the same; the Moor passes a stronger, brighter one. `scale(m)`, when given,
  // multiplies the gain by the live mix (the Gorge's wind rises up high).
  function windLayer({ gain = 0.03, cutoff = 300, scale = null } = /** @type {{ gain?: number, cutoff?: number, scale?: ((m: import('./types/net.js').AmbientMix) => number) | null }} */ ({})) {
    const ac = ensure();
    const src = loopedNoiseSource(2);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ac.createGain();
    g.gain.value = gain;
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.07;
    const swell = 0.012;
    lfoGain.gain.value = swell;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(getMaster());
    src.start();
    lfo.start();
    return withMix({ stop: () => { src.stop(); lfo.stop(); } }, [[g.gain, gain], [lfoGain.gain, swell]], scale);
  }

  // A mix(m) for a layer whose level follows the live mix; none without a
  // scale. `params` is [[AudioParam, base], ...]: the gain AND the LFO's
  // depth, so the swell scales with the level and never swings through zero.
  function withMix(layer, params, scale) {
    if (scale) layer.mix = (m) => { const k = scale(m); for (const [p, base] of params) p.value = base * k; };
    return layer;
  }

  // Looping noise band-passed to a hiss = rain wash.
  function rainLayer() {
    const ac = ensure();
    const src = loopedNoiseSource(2);
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 400;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2800;
    const g = ac.createGain();
    g.gain.value = 0.045;
    src.connect(hp).connect(lp).connect(g).connect(getMaster());
    src.start();
    return { stop: () => src.stop() };
  }

  // Bog frogs: now and then two low square-wave croaks, well under the 1500 Hz
  // where birdsong starts, so a swamp never sounds like a hedge.
  function frogLayer() {
    const id = setInterval(() => {
      if (!isMuted() && Math.random() < 0.4) {
        tone(180 + Math.random() * 60, 0.09, { type: 'square', gain: 0.016, slideTo: 140 });
        tone(180 + Math.random() * 60, 0.09, { type: 'square', gain: 0.016, slideTo: 140, delay: 0.13 });
      }
    }, 3200);
    return { stop: () => clearInterval(id) };
  }

  // Occasional distant birdsong. Seaside doesn't use this (gulls instead);
  // callers also skip it during rain/dusk (birds go quiet).
  function birdsongLayer(k = 1) {
    const id = setInterval(() => {
      if (!isMuted() && Math.random() < 0.45) {
        tone(1500 + Math.random() * 700, 0.1, { gain: 0.025 * k, slideTo: 1900 });
        tone(1700 + Math.random() * 500, 0.08, { gain: 0.02 * k, delay: 0.14 });
      }
    }, 2600);
    return { stop: () => clearInterval(id) };
  }

  // Occasional gull cries: two descending sawtooth "calls" 0.3s apart, on a
  // randomized 6–14s cadence. Seaside only.
  function gullLayer() {
    let id = /** @type {number | null} */ (null);
    const schedule = () => {
      const wait = 6000 + Math.random() * 8000;
      id = setTimeout(() => {
        if (!isMuted() && Math.random() < 0.45) {
          tone(1400, 0.25, { type: 'sawtooth', gain: 0.02, slideTo: 900 });
          tone(1400, 0.25, { type: 'sawtooth', gain: 0.02, slideTo: 900, delay: 0.3 });
        }
        schedule();
      }, wait);
    };
    schedule();
    return { stop: () => clearTimeout(/** @type {number} */ (id)) };
  }

  // Water slapping against pilings — the Docks' base layer (Task 4.0). Same
  // noise → lowpass → LFO'd gain shape as wavesLayer, retuned for a canal
  // rather than an open shore: the cutoff sits lower (260Hz vs 420) so there
  // is no surf hiss, and the LFO runs faster with a deeper swing (0.26Hz /
  // 0.03 on a 0.038 floor) so it reads as short chop slapping woodwork
  // instead of long rollers arriving. Quieter than the seaside too — the
  // canal is a narrow strip of water, not the sea. `scale(m)` as windLayer's
  // (the Gorge's stream fades as she climbs away from it).
  function waterLapLayer({ scale = null } = /** @type {{ scale?: ((m: import('./types/net.js').AmbientMix) => number) | null }} */ ({})) {
    const ac = ensure();
    const src = loopedNoiseSource(2);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    const g = ac.createGain();
    // Through the master bus like every other long-lived layer, so a later
    // setVolume() moves it instead of leaving it frozen at start volume.
    const gain = 0.038;
    g.gain.value = gain;
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.26;
    const swell = 0.03;
    lfoGain.gain.value = swell;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(getMaster());
    src.start();
    lfo.start();
    return withMix({ stop: () => { src.stop(); lfo.stop(); } }, [[g.gain, gain], [lfoGain.gain, swell]], scale);
  }

  // The Gorge's far cries, from up high only (mix.high over 0.5): about every
  // 9 s a hawk's falling two-tone cry far off, or 1 time in 4 a short nasal
  // bleat from a goat on the crags. Both quiet: they are across the gorge.
  function cryLayer() {
    let high = 0;
    const id = setInterval(() => {
      if (isMuted() || high <= 0.5) return;
      if (Math.random() < 0.25) {
        vocal({ f0: 520, f1: 560, f2: 470, filt0: 1100, filt1: 900, dur: 0.35, gain: 0.03, vibrato: 14 });
      } else {
        tone(2500, 0.45, { type: 'sawtooth', gain: 0.012, slideTo: 1700 });
        tone(2100, 0.5, { type: 'sawtooth', gain: 0.01, slideTo: 1400, delay: 0.5 });
      }
    }, 9000);
    return { stop: () => clearInterval(id), mix: (m) => { high = m.high ?? 0; } };
  }

  // Gorge part 3 (C7): soft drips in a cave. A high plink at random gaps of
  // 0.8-2.2 s, never a beat, at gain 0.02 x mix.cave: silent while cave is 0
  // (everywhere outside a cave), and never louder than 0.02, each fading in
  // over DRIP_ATTACK (review M1). Math.random is right here: audio is
  // per-device and never on the wire.
  const DRIP_ATTACK = 0.008; // seconds: a soft start, never a click
  function dripLayer() {
    let cave = 0;
    let id = /** @type {number | null} */ (null);
    let stopped = false;
    const schedule = () => {
      id = setTimeout(() => {
        if (stopped) return;
        if (!isMuted() && cave > 0) tone(1800 + 600 * Math.random(), 0.05, { gain: 0.02 * cave, attack: DRIP_ATTACK });
        schedule();
      }, 800 + Math.random() * 1400);
    };
    schedule();
    return {
      stop: () => { stopped = true; clearTimeout(/** @type {number} */ (id)); },
      mix: (m) => { cave = Math.min(1, Math.max(0, m.cave ?? 0)); },
    };
  }

  // A distant ship's horn — the Docks' signature (Task 4.0). Two long low
  // triangle tones a fifth apart, the upper one quieter, both sagging in
  // pitch as they fade: that beat between the two is what makes a horn read
  // as a horn rather than as a bass note. Deliberately RARE (24–52s, and
  // only a 55% chance when the timer fires) and very quiet — it is a sound
  // from across the water, and a foghorn on a short loop would be
  // unbearable on a long walk. Same self-rescheduling setTimeout shape as
  // gullLayer, so the cadence never locks into a metronome.
  function hornLayer() {
    let id = /** @type {number | null} */ (null);
    const schedule = () => {
      const wait = 24000 + Math.random() * 28000;
      id = setTimeout(() => {
        if (!isMuted() && Math.random() < 0.55) {
          tone(108, 1.6, { type: 'triangle', gain: 0.03, slideTo: 96 });
          tone(162, 1.5, { type: 'triangle', gain: 0.014, slideTo: 146, delay: 0.05 });
        }
        schedule();
      }, wait);
    };
    schedule();
    return { stop: () => clearTimeout(/** @type {number} */ (id)) };
  }

  // Fireplace crackle — the den's only ambience (Task 7.2): looped noise
  // narrowed to a warm low-mid band, with a slow randomized LFO on the gain
  // so it swells and settles like an actual fire instead of a flat hiss.
  function crackleLayer(base = 0.03) {
    const ac = ensure();
    const src = loopedNoiseSource(2);
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 500;
    bp.Q.value = 0.7;
    const g = ac.createGain();
    g.gain.value = base;
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    // "slow random-ish": a low, non-round frequency so the swell doesn't
    // read as a metronomic pulse the way a clean 0.1Hz LFO would.
    lfo.frequency.value = 0.37;
    lfoGain.gain.value = base * 0.4;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(bp).connect(g).connect(getMaster());
    src.start();
    lfo.start();
    return { stop: () => { src.stop(); lfo.stop(); } };
  }

  // Rapid triple-tick crickets on a fixed 700ms cadence. Dusk only, any
  // area — layered on top of whichever base layers are already playing.
  function cricketLayer() {
    const id = setInterval(() => {
      if (!isMuted() && Math.random() < 0.7) {
        for (let i = 0; i < 3; i++) {
          tone(4200, 0.02, { gain: 0.012, delay: i * 0.045 });
        }
      }
    }, 700);
    return { stop: () => clearInterval(id) };
  }
  return { loopedNoiseSource, wavesLayer, windLayer, rainLayer, frogLayer, birdsongLayer, gullLayer, waterLapLayer, cryLayer, dripLayer, hornLayer, crackleLayer, cricketLayer };
}

/**
 * The layers for one area: the area's base layers, then crickets at dusk.
 * @param {string} areaKey
 * @param {{ dusk?: boolean, rain?: boolean }} opts
 * @param {ReturnType<typeof createAmbientLayers>} Ly
 * @returns {import('./types/net.js').AmbientLayer[]}
 */
export function buildAmbient(areaKey, { dusk = false, rain = false }, Ly) {
  const { wavesLayer, windLayer, rainLayer, frogLayer, birdsongLayer, gullLayer, waterLapLayer, cryLayer, dripLayer, hornLayer, crackleLayer, cricketLayer } = Ly;
  const layers = /** @type {import('./types/net.js').AmbientLayer[]} */ ([]);
    if (isIndoor(areaKey)) {
      // Indoor (the den, the Old House; indoor.js): just the fireplace,
      // never crickets. Dusk doesn't apply to the den (it never surfaces the
      // dusk toggle), and a house dusk walk lights its lamps but stays
      // indoors, so this stays explicit rather than relying on the caller
      // never passing dusk: true.
      if (areaKey === 'house') {
        // The Old House's quiet bed (beauty pass 2, 2026-11-28): the hearth's crackle turned down (housesound.js adds the pops near the fire), a low draught
        // in the chimney, and distant garden birds through the glass by day (none at dusk).
        layers.push(crackleLayer(0.016));
        layers.push(windLayer({ gain: 0.012, cutoff: 150 }));
        if (!dusk) layers.push(birdsongLayer(0.4));
      } else layers.push(crackleLayer());
    } else if (areaKey === 'seaside' || areaKey === 'lighthouse') {
      // Lighthouse Point has the Seaside's surf and gulls (its own bell, horn and echo are the place's, lighthousesound.js).
      layers.push(wavesLayer());
      layers.push(gullLayer());
      // The Lighthouse's headland is windy (beauty pass 2, 2026-11-28): a low sea wind under the surf, its own layer (still muted when muted)
      if (areaKey === 'lighthouse') layers.push(windLayer({ gain: 0.026, cutoff: 360 }));
    } else if (areaKey === 'docks') {
      // v18 Task 4.0. Without this branch the Docks fell through to the
      // generic case below and a NIGHT DOCK PLAYED BIRDSONG. Harbour, not
      // hedgerow: chop against the pilings, the same gulls the seaside
      // uses (they are harbour gulls either side of the headland), and a
      // rare horn from out on the water. Birdsong is never added here at
      // any hour, so unlike the generic branch there is nothing for dusk
      // to have to suppress; crickets still layer on below, as they do
      // for every outdoor area.
      //
      // Rain DOES get its wash here, which the seaside branch above does
      // not do. That is a deliberate divergence rather than a copy slip:
      // adding it to the seaside would change a shipped area's sound,
      // while the Docks has never had ambience at all, so there is no
      // behaviour to preserve — and a rainy dock that sounds identical to
      // a dry one is the same kind of gap as the birdsong this branch
      // exists to fix.
      layers.push(waterLapLayer());
      layers.push(gullLayer());
      layers.push(hornLayer());
      if (rain) layers.push(rainLayer());
    } else if (areaKey === 'river') {
      // The River and Marshes: wind, a quiet water lap under the usual
      // birdsong (owner's decision), and never gulls. Same rain/dusk rule
      // as the generic branch; crickets come from the shared line below.
      layers.push(windLayer());
      layers.push(waterLapLayer());
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    } else if (areaKey === 'polder') {
      // Tulip Polder: a soft wind over the flat fields, the canal's quiet lap, birdsong by day (the lambs, ducks and barge sounds are the life's own, polderlife.js).
      layers.push(windLayer({ gain: 0.03, cutoff: 260 }));
      layers.push(waterLapLayer());
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    } else if (areaKey === 'canallock') {
      // Canal Lock: soft wind, the pounds' lap, birdsong by day (the ducks' and the lock's own sounds are later slices).
      layers.push(windLayer({ gain: 0.03, cutoff: 260 }));
      layers.push(waterLapLayer());
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    } else if (areaKey === 'floatingmarket') {
      // Floating Market: soft wind, the canal's lap, birdsong by day (existing layers only; the wind chime is floatingmarketlifepose.js soundMix()).
      layers.push(windLayer({ gain: 0.03, cutoff: 260 }));
      layers.push(waterLapLayer());
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    } else if (areaKey === 'fjord') {
      // Fjord Harbour: wind between the walls, the water's lap and a few gulls over the racks (existing layers only); no birdsong in the blue hour.
      layers.push(windLayer({ gain: 0.03, cutoff: 280 }));
      layers.push(waterLapLayer());
      layers.push(gullLayer());
      if (rain) layers.push(rainLayer());
    } else if (areaKey === 'moor') {
      // The Moor: open ground, so a stronger wind (owner's decision), then
      // birdsong or rain by the generic rule. No water, so no lap.
      layers.push(windLayer({ gain: 0.06, cutoff: 480 }));
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    } else if (areaKey === 'gorge') {
      // The Gorge: wind that rises as she climbs (x2.2 on the clifftop), the
      // stream's lap that fades away above it (x0.2 up there), and the far
      // cries, heard only from up high; gorgelife.js sets the mix from her
      // height. Rain and dusk as the generic branch, but never birdsong.
      // Soft drips by how deep into a cave she is (mix.cave, part 3).
      layers.push(windLayer({ gain: 0.03, cutoff: 300, scale: (m) => 1 + 1.2 * (m.high ?? 0) }));
      layers.push(waterLapLayer({ scale: (m) => 1 - 0.8 * (m.high ?? 0) }));
      layers.push(cryLayer());
      layers.push(dripLayer());
      if (rain) layers.push(rainLayer());
    } else if (areaKey === 'roofs') {
      // The Rooftops: a far town hum (a low wind layer, the quietest of
      // them), and never birdsong at any hour. Rain gets its wash; crickets
      // at dusk come from the shared line below.
      layers.push(windLayer({ gain: 0.022, cutoff: 160 }));
      if (rain) layers.push(rainLayer());
    } else if (areaKey === 'market') {
      // The Market Square: the town's hum (a low wind layer) and the
      // fountain's running water, and never birdsong at any hour. Rain gets
      // its wash; crickets at dusk come from the shared line below.
      layers.push(windLayer({ gain: 0.022, cutoff: 160 }));
      layers.push(waterLapLayer());
      if (rain) layers.push(rainLayer());
    } else if (areaKey === 'greenhouse') {
      // The Greenhouse: the fountain's trickle and a hush of wind; birdsong by day, rain's wash in rain (greenhousesound.js,
      // milestone G5, adds the drips, the sparrow bath and the rain patter on the glass).
      layers.push(windLayer({ gain: 0.03, cutoff: 260 }));
      layers.push(waterLapLayer());
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    } else if (areaKey === 'crystal') {
      // The Crystal Cave: no wind, birds or crickets; its hum and drips are crystalsound.js's.
    } else if (areaKey === 'snowville') {
      // Snowville: a very soft low hush of snow-wind, never birdsong or crickets (its bells and crunch come with a later milestone).
      layers.push(windLayer({ gain: 0.016, cutoff: 180 }));
    } else if (areaKey === 'treehouse') {
      // The Treehouse (beauty pass 2, 2026-11-28): a richer forest bed, a soft rustle of wind in the leaves (a brighter wind layer) over the low breath of the trunk, then the usual
      // birdsong by day (none in rain or at dusk, as everywhere else). Its creaks and chimes are the place's own (treehousecritters.js).
      layers.push(windLayer({ gain: 0.026, cutoff: 700 }));
      layers.push(windLayer({ gain: 0.022, cutoff: 190 }));
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    } else if (areaKey === 'alpine') {
      // Alpine Village: a soft high-meadow wind and the fountain's trickle (a low water lap), birdsong by day, rain's wash in rain. The herd's bells are a later slice.
      layers.push(windLayer({ gain: 0.03, cutoff: 380 }));
      layers.push(waterLapLayer());
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    } else if (areaKey === 'moon') {
      // The Moon has no air: nothing here (moonbaselive.js also stops the ambience, but never let wind or crickets start first).
    } else if (areaKey === 'reef') {
      // The Reef, under the sea: a very soft low water hush, never birdsong or crickets (its own sounds are reefsound.js's).
      layers.push(windLayer({ gain: 0.014, cutoff: 120 }));
      layers.push(waterLapLayer());
    } else if (areaKey === 'pines') {
      // The Pines and Swamp: a low hush of wind and the bog frogs, never
      // birdsong at any hour. Crickets at dusk come from the shared line.
      layers.push(windLayer({ gain: 0.035, cutoff: 220 }));
      layers.push(frogLayer());
      if (rain) layers.push(rainLayer());
    } else {
      layers.push(windLayer());
      // Birdsong is suppressed when it's raining (rainLayer takes its
      // place) or at dusk (birds have gone quiet, crickets take over).
      if (rain) layers.push(rainLayer());
      else if (!dusk) layers.push(birdsongLayer());
    }
    if (dusk && !isIndoor(areaKey) && areaKey !== 'crystal' && areaKey !== 'reef' && areaKey !== 'moon' && areaKey !== 'snowville') layers.push(cricketLayer());
  return layers;
}
