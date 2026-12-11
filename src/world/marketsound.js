// =============================================================================
// THE MARKET'S SOUNDS (Market step 3, V9). Part of the Market chunk: made per
// walk by the square's life (marketlife.js) when the walk hands it the game's
// audio; update(dt, catPos, t) every frame, bell() when she lands in the
// bicycle's basket (Task 6), dispose() at the walk's end.
//
// SYNTHESISED HERE, as the Rooftops' birds are (roofssound.js, whose pigeon
// coo and loudness this borrows). Every sound is a few short tones or noise
// bursts made on the game's own AudioContext (audio.getContext()), each
// through its own gain envelope into the game's master (audio.getMaster()),
// so the volume setting is the master's. No samples, nothing downloaded. No
// node is made, and the context is never asked for, until the first sound
// she would hear is due. The fountain's water and the town's hum are not
// here: they are audio.js's 'market' ambience.
//
// MUTED. While audio.isMuted?.() is anything but false, nothing plays and the
// context is never asked for: an audio without isMuted (a stub, a test's) is
// silent. Muted mid-walk, the next frame stops whatever is still sounding
// (eased to silence over HUSH s, so it does not click). The clocks run on
// while muted, so unmuting brings no burst of everything missed. A context
// that is suspended (iOS before her first tap) or closed plays nothing; one
// that throws silences the rest of the walk.
//
// THE SOUNDS, each one's gain x loudness(d, ear), d her distance from it:
//   * THE TUNE (MUSIC): the street musician's fiddle, 16 soft triangle notes
//     (none longer than 0.35 s), then a rest of MUSIC.rest s, then again,
//     heard within MUSIC.ear. Each note is scheduled a moment ahead of its
//     time (LOOKAHEAD), at her distance then, so walking off fades it.
//   * THE PIGEONS: each coos (roofssound.js CALLS.pigeon) every 6 to 12 s,
//     within EAR.pigeon, unless it is flying or fleeing.
//   * THE CHATTER (CHATTER): by each of the four treat stalls, a murmur of two
//     or three short bursts of softly filtered noise every 1.4 to 3.6 s, heard
//     within CHATTER.ear: a busy, calm market, never words.
//   * THE BELL (BELL): bell(level) rings the bicycle's bell twice, at once:
//     at its full gain when she lands in its basket (level 1), at
//     loudness(d, BELL.ear) when her partner does, d her distance from it
//     (marketlife.js); level 0 rings nothing.
//
// THE SCHEDULE. Each caller keeps its clock in walk seconds (the sum of the dt
// it is given): the tune's first play starts MUSIC.rest x hash01(0, 0, salt)
// in; a pigeon's or a stall's next sound is due its gap after its last, the
// gap from hash01(caller, its count, MARKET_SOUND_SALT), as is the shape of
// each murmur. The chatter's noise is one short buffer painted once from
// hash01. A sound due while she is out of earshot (or muted) is skipped and
// counted, so the schedule is the same whatever she does. No randomness, no
// clock: the same walk makes the same sounds.
// =============================================================================
import { hash01 } from './warehouselook.js';
import { CALLS, EAR, loudness } from './roofssound.js';
import { MARKET_SOUND_SALT, MUSIC, TUNE_LEN, BELL, CHATTER, DAYPART, CROWD, FIDDLE, MUSICBOX, CHIME, ZONES, VOICE, MAX_SOUNDING, BIRD_N, LOOKAHEAD, LATE, QUIET, FLOOR, MUSIC_N, STALL_N, PIGEON_N, posOf, dist, gapOf } from './marketsoundconfig.js';
import { createSoundKit } from './marketsoundkit.js';
import { newBed, stepAir, stepZones, disposeBeds } from './marketsoundbeds.js';

// the numbers live in marketsoundconfig.js; every name this file used to export still comes from here
export { MARKET_SOUND_SALT, MUSIC, BELL, CHATTER, DAYPART, CROWD, FIDDLE, MUSICBOX, CHIME, ZONES, VOICE, BED_MAX, capBeds } from './marketsoundconfig.js';

/** @typedef {import('./marketsoundconfig.js').Pt} Pt */
/** @typedef {import('./marketsoundconfig.js').Pigeon} Pigeon */
/** @typedef {import('./marketsoundconfig.js').ZoneSpots} ZoneSpots */
/** @typedef {import('./marketsoundconfig.js').MarketAudio} MarketAudio */


// createMarketSound(audio, { pigeons, musician, stalls }) -> { update(dt, catPos, t), bell(), dispose() }.
// `audio` the game's (src/audio.js: getContext, getMaster, isMuted);
// `pigeons` a list read every frame: each a point { x, y?, z }, or a bird
// with `pos` or `group.position`, skipped while `flying` or `fleeing`;
// `musician` their pitch ({ x, z }) or null; `stalls` the four treat stalls'
// middles ({ x, z }). `t` (the walk's seconds) is not read: the clocks run on dt.
/** @param {MarketAudio} audio @param {{ pigeons?: Pigeon[] | null, musician?: Pt | null, stalls?: Pt[], chimes?: Pt[], zones?: ZoneSpots | null }} [opts] */
export function createMarketSound(audio, { pigeons = [], musician = null, stalls = [], chimes = [], zones = null } = {}) {
  let walk = 0;
  let gone = false;

  // the tune
  let tuneAt = MUSIC.rest * hash01(MUSIC_N, 0, MARKET_SOUND_SALT);
  let noteI = 0;
  // the stalls' and the pigeons' clocks
  const stallCount = stalls.map(() => 0);
  const stallDue = stalls.map((_, j) => gapOf(STALL_N + j, 0, CHATTER.every));
  let part = 0.35;
  let crowd = 0;
  let birdCount = 0;
  let birdDue = gapOf(BIRD_N, 0, DAYPART.every);
  const chimeNext = chimes.map(() => 0);
  const chimeIn = chimes.map(() => false);
  const pigeonCount = /** @type {number[]} */ ([]);
  const pigeonDue = /** @type {number[]} */ ([]);

  const kit = createSoundKit(audio);
  const { sounding, muted, hush, withBus, tone, coo, chirp, murmur } = kit;

  /** @param {boolean} quiet @param {Pt | null} catPos */
  function stepTune(quiet, catPos) {
    const notes = MUSIC.notes;
    // a long frame (or a walk picked up a long way in): no backlog of plays
    if (tuneAt + TUNE_LEN < walk - LATE) {
      const plays = Math.ceil((walk - LATE - tuneAt - TUNE_LEN) / (TUNE_LEN + MUSIC.rest));
      tuneAt += Math.max(1, plays) * (TUNE_LEN + MUSIC.rest);
      noteI = 0;
    }
    for (;;) {
      const n = notes[noteI];
      const when = tuneAt + n.at;
      if (when > walk + LOOKAHEAD) break;
      if (!quiet && musician && when >= walk - LATE) {
        const amp = MUSIC.gain * loudness(dist(/** @type {Pt} */ (catPos), musician), MUSIC.ear);
        if (amp >= QUIET) withBus((c, now) => tone(c, MUSIC.type, n.f, n.f, now + Math.max(0, when - walk), n.dur, MUSIC.attack, amp));
      }
      noteI++;
      if (noteI === notes.length) {
        noteI = 0;
        tuneAt += TUNE_LEN + MUSIC.rest;
      }
    }
  }

  let nightW = 0;
  const nightAt = { cricket: 0, box: 12, murmur: 0 };
  const bed = newBed();

  return {
    update(/** @type {number} */ dt, /** @type {Pt | null} */ catPos) {
      if (gone) return;
      walk += Number.isFinite(dt) && dt > 0 ? dt : 0;
      const quiet = muted() || !catPos;
      if (quiet) hush();
      stepTune(quiet, catPos);
      // the stalls' chatter
      for (let j = 0; j < stalls.length; j++) {
        if (walk < stallDue[j]) continue;
        if (!quiet) {
          const l = loudness(dist(catPos, stalls[j]), CHATTER.ear);
          if (l > 0) murmur(j, stallCount[j], l * (1 + DAYPART.murmur * Math.max(0, part - 0.5) * 2) * (1 + CROWD.gain * crowd));
        }
        stallCount[j]++;
        stallDue[j] += gapOf(STALL_N + j, stallCount[j], CHATTER.every) / (1 + DAYPART.quick * Math.max(0, part - 0.5) * 2) / (1 + CROWD.quick * Math.max(0, crowd));
        if (stallDue[j] <= walk) stallDue[j] = walk + gapOf(STALL_N + j, stallCount[j], CHATTER.every);
      }
      // the morning's sparrows, and the lanterns' chime as she passes a stall
      if (walk >= birdDue) {
        if (!quiet && part < DAYPART.until) {
          const at = chimes.length ? chimes[birdCount % chimes.length] : null;
          const l = at ? loudness(dist(catPos, at), DAYPART.ear) * (1 - part / DAYPART.until) : 0;
          if (l > 0) chirp(CALLS.sparrow, l);
        }
        birdCount++;
        birdDue = walk + gapOf(BIRD_N, birdCount, DAYPART.every) * (1 + 2 * part);
      }
      for (let j = 0; j < chimes.length; j++) {
        const close = !quiet && dist(catPos, chimes[j]) < CHIME.near;
        if (close && !chimeIn[j] && walk >= chimeNext[j]) {
          chimeNext[j] = walk + CHIME.gap;
          withBus((c, now) => {
            for (let n = 0; n < CHIME.f.length; n++) tone(c, 'sine', CHIME.f[n], CHIME.f[n], now + n * 0.09, CHIME.ring, 0.004, CHIME.gain);
          });
        }
        chimeIn[j] = close;
      }
      // the pigeons' coos
      const list = pigeons ?? [];
      for (let i = 0; i < list.length; i++) {
        if (pigeonDue[i] === undefined) {
          pigeonCount[i] = 0;
          pigeonDue[i] = walk + gapOf(PIGEON_N + i, 0, CALLS.pigeon.every);
        }
        if (walk < pigeonDue[i]) continue;
        const p = list[i];
        if (!quiet && !p?.flying && !p?.fleeing) {
          const at = posOf(p);
          if (at) coo(loudness(dist(catPos, at), EAR.pigeon));
        }
        pigeonCount[i]++;
        pigeonDue[i] += gapOf(PIGEON_N + i, pigeonCount[i], CALLS.pigeon.every);
        if (pigeonDue[i] <= walk) pigeonDue[i] = walk + gapOf(PIGEON_N + i, pigeonCount[i], CALLS.pigeon.every);
      }
    },
    // The bicycle's bell, twice, at once: `level` 1 (she is in its basket) or
    // her partner's loudness at her distance (0 rings nothing)
    bell(level = 1) {
      const l = Math.min(1, Math.max(0, Number.isFinite(level) ? level : 0));
      if (gone || l <= 0 || muted()) return;
      withBus((c, now) => {
        for (let s = 0; s < 2; s++) {
          const t0 = now + s * BELL.gap;
          tone(c, 'sine', BELL.f, BELL.f, t0, BELL.ring, 0.004, BELL.gain * l);
          tone(c, 'sine', BELL.f * BELL.over, BELL.f * BELL.over, t0, BELL.ring * 0.7, 0.004, BELL.gain * BELL.overGain * l);
        }
      });
    },
    // beauty pass 4: the fountain's surprise burst (marketseason.js): the first bars of the musician's tune hummed softly
    // on sines, then three bright chimes; `level` 0..1 by her distance
    sparkle(level = 1) {
      const l = Math.min(1, Math.max(0, Number.isFinite(level) ? level : 0));
      if (gone || l <= 0 || muted()) return;
      withBus((c, now) => {
        for (const n of MUSIC.notes.slice(0, 6)) tone(c, 'sine', n.f / 2, n.f / 2, now + n.at * 0.9, n.dur * 1.2, 0.05, MUSIC.gain * 0.6 * l);
        [2093, 2637, 3136].forEach((f, i) => tone(c, 'sine', f, f, now + 0.1 + i * 0.16, 0.7, 0.006, 0.012 * l));
      });
    },
    // beauty pass 6 (marketweather.js): the weather's sounds, all soft and optional. thunder far off; the rain's hiss and the wind's
    // rush as one eased bed; the dawn's chirps; the festival's little street tune (the musician's notes, a fifth up, brighter)
    thunder(level = 1) {
      if (gone || muted() || !(level > 0)) return;
      withBus((c, now) => {
        const src = c.createBufferSource();
        src.buffer = kit.noiseBuffer(c);
        src.loop = true;
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(220, now);
        lp.frequency.exponentialRampToValueAtTime(60, now + 2.6);
        const g = c.createGain();
        g.gain.value = FLOOR;
        g.gain.setValueAtTime(FLOOR, now);
        g.gain.linearRampToValueAtTime(0.05 * level, now + 0.5);
        g.gain.exponentialRampToValueAtTime(FLOOR, now + 2.8);
        src.connect(lp).connect(g).connect(/** @type {GainNode} */ (kit.getMaster()));
        src.onended = kit.letGo(src, lp, g);
        src.start(now);
        src.stop(now + 2.9);
        sounding.push({ osc: src, g, end: now + 2.9 });
      });
    },
    air(rain = 0, wind = 0) {
      if (gone) return;
      stepAir(kit, bed, rain, wind);
    },
    dawn(level = 1) {
      if (gone || muted() || !(level > 0)) return;
      chirp(CALLS.sparrow, Math.min(1, level));
    },
    festive(level = 1) {
      if (gone || muted() || !(level > 0)) return;
      withBus((c, now) => {
        MUSIC.notes.slice(0, 10).forEach((n) => tone(c, 'triangle', n.f * 1.5, n.f * 1.5, now + n.at * 0.8, n.dur, 0.02, MUSIC.gain * 0.7 * level));
      });
    },
    // beauty pass 7: the golden moment at a vista: three soft rising bells that invite a photo
    vista() {
      if (gone || muted()) return;
      withBus((c, now) => {
        [1568, 1976, 2349].forEach((f, i) => tone(c, 'sine', f, f, now + i * 0.14, 1.2, 0.006, 0.012));
      });
    },
    // beauty pass 8: the night's owl, one soft two-note hoot
    hoot() {
      if (gone || muted()) return;
      withBus((c, now) => {
        tone(c, 'sine', 420, 380, now, 0.45, 0.05, 0.02);
        tone(c, 'sine', 400, 330, now + 0.6, 0.7, 0.05, 0.02);
      });
    },
    // beauty pass 8: the night's sound (marketlife.js through the weather, every frame): w 0..1; crickets, a music-box phrase far off,
    // a low murmur of the late market and the fountain louder (zones() reads nightW)
    night(/** @type {number} */ w, /** @type {number} */ t) {
      if (gone || muted() || !(w > 0.05)) { nightW = 0; return; }
      nightW = w;
      if (t >= nightAt.cricket) {
        nightAt.cricket = t + 1.1 + 0.5 * ((Math.floor(t) * 7) % 5) / 5;
        withBus((c, now) => [0, 0.09, 0.18].forEach((d) => tone(c, 'sine', 4300, 4300, now + d, 0.05, 0.004, 0.0035 * w)));
      }
      if (t >= nightAt.box) {
        nightAt.box = t + 38;
        withBus((c, now) => [784, 988, 880, 1175, 988, 784].forEach((f, i) => tone(c, 'sine', f, f, now + i * 0.55, 1.4, 0.006, 0.01 * w)));
      }
      if (t >= nightAt.murmur) {
        nightAt.murmur = t + 4.5;
        withBus((c, now) => { tone(c, 'sine', 140, 128, now, 3.2, 0.9, 0.006 * w); tone(c, 'sine', 196, 180, now + 0.4, 3.0, 0.9, 0.004 * w); });
      }
    },
    // beauty pass 10: the crowd, every frame (marketrhythm.js): -0.6 lunch lull .. 1 afternoon rush
    crowd(/** @type {number} */ k) {
      if (Number.isFinite(k)) crowd = Math.min(1, Math.max(-0.6, k));
    },
    // beauty pass 10: the fiddler plays a few bars for her (she sat still within earshot); d her distance
    fiddle(d = 0) {
      if (gone || muted()) return;
      const l = loudness(d, FIDDLE.ear);
      if (!(l > 0)) return;
      withBus((c, now) => FIDDLE.notes.forEach(([f, at, len]) => tone(c, MUSIC.type, f, f, now + at, len, MUSIC.attack, FIDDLE.gain * l)));
    },
    // beauty pass 11: the music box plays a few bells for her (she sat still beside it at dusk); d her distance
    musicBox(d = 0) {
      if (gone || muted()) return;
      const l = loudness(d, MUSICBOX.ear);
      if (!(l > 0)) return;
      withBus((c, now) => MUSICBOX.notes.forEach(([f, at, len]) => tone(c, 'sine', f, f, now + at, len, 0.01, MUSICBOX.gain * l)));
    },
    // beauty pass 12 (marketvoice.js): her voice and moves, each a soft little sound by her distance d: 'coo' (the pigeons answer a meow),
    // 'fiddle' (the fiddler's two answering notes), 'knock' (a landing on a crate), 'bike' (the delivery bicycle's bell, two dings), 'tink' (the parked bicycle's bell trembling as she passes)
    voice(/** @type {string} */ kind, d = 0) {
      if (gone || muted()) return;
      const spec = VOICE[/** @type {keyof typeof VOICE} */ (kind)];
      if (!spec) return;
      const l = loudness(d, spec.ear);
      if (!(l > 0)) return;
      if (kind === 'toll' && sounding.length >= MAX_SOUNDING) return;
      withBus((c, now) => spec.notes.forEach(([f, to, at, len, k = 1]) => tone(c, spec.type, f, to, now + at, len, spec.attack, spec.gain * l * k)));
    },
    // the part of the day: 0 morning .. 1 evening (marketlife.js)
    setPart(/** @type {number} */ p) {
      if (Number.isFinite(p)) part = Math.min(1, Math.max(0, p));
    },
    // beauty pass 5: the zone beds' gains for her spot this frame (marketlife.js, every frame)
    zones(/** @type {number} */ dt, /** @type {Pt | null} */ catPos) {
      if (gone || !zones) return;
      stepZones(kit, bed, zones, { walk, nightW, crowd }, catPos);
    },
    // the arrival: a soft flutter of wings (bright quick sines) as the pigeons go up
    arrive() {
      if (gone || muted()) return;
      withBus((c, now) => {
        for (let i = 0; i < 6; i++) tone(c, 'triangle', 300 + i * 40, 520 + i * 30, now + i * 0.06, 0.16, 0.01, 0.006);
      });
    },
    // the first stall she comes up to says hello with three rising notes; true once it has played
    greetNear(/** @type {Pt | null} */ catPos) {
      if (gone || muted() || !catPos || !zones) return false;
      const hit = chimes.some((q) => dist(catPos, q) < ZONES.greet.near);
      if (!hit) return false;
      withBus((c, now) => {
        ZONES.greet.f.forEach((f, i) => tone(c, 'sine', f, f, now + i * 0.11, 0.7, 0.006, ZONES.greet.gain));
      });
      return true;
    },
    dispose() {
      hush();
      gone = true;
      disposeBeds(bed);
    },
    // How many sounds are sounding (or queued) now.
    get playing() {
      return sounding.length;
    },
  };
}
