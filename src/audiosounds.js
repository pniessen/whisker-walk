// The one-shot sounds (calls, chimes, fanfares), split out of audio.js (review F).
// Each is a method of the object createAudio() returns; the bus and the voices are handed in.

/**
 * @param {{ ensure: () => AudioContext, tone: import('./audiovoices.js').Voices['tone'], vocal: import('./audiovoices.js').Voices['vocal'], isMuted: () => boolean }} deps
 */
export function createSounds({ ensure, tone, vocal, isMuted }) {
  return {
    // volume: 0..1 multiplier applied to every tone's gain (default 1 = full
    // volume, used for the local cat's own voice); co-walk remote meows scale
    // this down by distance so far-off pets sound farther away.
    // pitch: multiplier applied to every tone frequency (default 1 = normal
    // pitch); co-walk duets layer a second voice at pitch 1.26 (+4 semitones)
    // on top of the normal-pitch voice to sound harmonized rather than just louder.
    cluck(volume = 1, pitch = 1) {
      tone(700 * pitch, 0.08, { type: 'square', gain: 0.07 * volume, slideTo: 500 * pitch });
      tone(650 * pitch, 0.1, { type: 'square', gain: 0.06 * volume, slideTo: 420 * pitch, delay: 0.12 });
      tone(760 * pitch, 0.07, { type: 'square', gain: 0.05 * volume, slideTo: 520 * pitch, delay: 0.26 });
    },
    trill(volume = 1, pitch = 1) {
      // "brrrup?" — short rising note with a fast pitch wobble
      vocal({ f0: 340 * pitch, f1: 560 * pitch, f2: 620 * pitch, filt0: 900 * pitch, filt1: 1400 * pitch, dur: 0.28, gain: 0.1 * volume, vibrato: 26 });
    },
    bell() {
      tone(1800, 0.14, { gain: 0.045 });
      tone(2400, 0.1, { gain: 0.03, delay: 0.02 });
    },
    chime() {
      tone(880, 0.12, { gain: 0.07 });
      tone(1320, 0.18, { gain: 0.07, delay: 0.1 });
    },
    // Appletree Farm (farmanimals.js). A cow's moo: one long low voice that
    // rises a little and sags, soft at both ends. Friendly, never sudden.
    moo(volume = 1) {
      vocal({ f0: 118, f1: 152, f2: 104, filt0: 420, filt1: 300, dur: 1.15, gain: 0.13 * volume, vibrato: 4 });
    },
    // A goat's short nasal "meh".
    bleat(volume = 1) {
      vocal({ f0: 430, f1: 470, f2: 390, filt0: 1300, filt1: 1000, dur: 0.38, gain: 0.07 * volume, vibrato: 16 });
    },
    // A chick's or a duckling's peep: two tiny rising notes.
    peep(volume = 1) {
      tone(2600, 0.06, { gain: 0.03 * volume, slideTo: 3300 });
      tone(2800, 0.06, { gain: 0.025 * volume, slideTo: 3500, delay: 0.11 });
    },
    // The Old House's quiet ambience (housesound.js): a clock's click, a stair's creak.
    tick(volume = 1) {
      const v = Math.max(0, Math.min(1, volume));
      if (v > 0) tone(2200, 0.03, { gain: 0.012 * v });
    },
    creak(volume = 1) {
      const v = Math.max(0, Math.min(1, volume));
      if (v > 0) tone(170, 0.35, { type: 'sawtooth', gain: 0.018 * v, slideTo: 130 });
    },
    // The Fairground's music box (fairlive.js): one small bright note, with a
    // softer octave above it. Quiet: it plays for as long as she is near.
    musicBoxNote(freq, volume = 1) {
      const v = Math.max(0, Math.min(1, volume));
      if (v <= 0) return;
      tone(freq, 0.5, { type: 'triangle', gain: 0.028 * v, attack: 0.004 });
      tone(freq * 2, 0.22, { gain: 0.008 * v, attack: 0.004 });
    },
    // The Fairground's calliope (fairlive.js MIDWAY): an oom-pah-pah for one
    // bar of three beats. A low note, then the two notes of its chord twice
    // (`beat` seconds apart): bright, reedy, quiet, and none at volume 0.
    calliope(freq, chord = [], volume = 1, beat = 0.26) {
      const v = Math.max(0, Math.min(1, Number(volume) || 0));
      if (v <= 0 || isMuted()) return;
      tone(freq, 0.3, { type: 'sawtooth', gain: 0.014 * v, attack: 0.01 });
      for (let b = 1; b <= 2; b++) {
        for (const f of chord) tone(f, 0.18, { type: 'square', gain: 0.0045 * v, attack: 0.01, delay: b * beat });
      }
    },
    // A ride's bell: two small bright rings.
    rideBell(volume = 1) {
      const v = Math.max(0, Math.min(1, Number(volume) || 0));
      if (v <= 0 || isMuted()) return;
      for (const d of [0, 0.16]) {
        tone(1900, 0.5, { gain: 0.02 * v, attack: 0.002, delay: d });
        tone(2850, 0.3, { gain: 0.008 * v, attack: 0.002, delay: d });
      }
    },
    // A short tune on the music box (the birthday song, src/birthdaysong.js):
    // notes [{ at, freq, dur }], `at` seconds from now. Each is musicBoxNote's
    // shape, a touch louder because it is the thing to hear. Muted, or at
    // volume 0, nothing is made. Called from a tap: a context the browser
    // still holds (suspended, or iOS's interrupted) is asked to start, and
    // the notes are laid down once it runs, never queued to burst out later.
    // Returns how many notes it plays.
    playTune(notes, volume = 1) {
      const v = Math.max(0, Math.min(1, Number(volume) || 0));
      if (isMuted() || v <= 0 || !Array.isArray(notes)) return 0;
      const good = notes.filter((n) => n && Number.isFinite(n.freq) && Number.isFinite(n.at));
      const ac = ensure();
      const lay = () => {
        if (isMuted()) return;
        for (const note of good) {
          const dur = Number.isFinite(note.dur) ? note.dur : 0.5;
          tone(note.freq, dur, { type: 'triangle', gain: 0.06 * v, attack: 0.004, delay: note.at });
          tone(note.freq * 2, Math.min(0.25, dur), { gain: 0.016 * v, attack: 0.004, delay: note.at });
        }
      };
      if (ac.state === undefined || ac.state === 'running') { lay(); return good.length; }
      try {
        const p = ac.resume?.();
        if (!p || typeof p.then !== 'function') return 0;
        p.then(() => { if (ac.state === 'running') lay(); }, () => {});
      } catch { return 0; }
      return good.length;
    },
    bark() {
      tone(230, 0.12, { type: 'sawtooth', gain: 0.09, slideTo: 140 });
      tone(210, 0.12, { type: 'sawtooth', gain: 0.09, slideTo: 120, delay: 0.18 });
    },
    shutter() {
      tone(1300, 0.03, { type: 'square', gain: 0.09 });
      tone(700, 0.04, { type: 'square', gain: 0.07, delay: 0.05 });
    },
    collectArp() {
      tone(660, 0.09, { type: 'triangle', gain: 0.07 });
      tone(880, 0.09, { type: 'triangle', gain: 0.07, delay: 0.07 });
      tone(1320, 0.16, { type: 'triangle', gain: 0.08, delay: 0.14 });
    },
    // Her birthday fireworks (world/birthdaygathering.js): a soft, far-off
    // boom and a little crackle. Through the master, so the sound switch
    // and the volume hold it like every other sound.
    firework(volume = 1) {
      const v = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 1));
      if (v <= 0) return;
      tone(70, 0.45, { type: 'sine', gain: 0.07 * v, slideTo: 38 });
      tone(1800, 0.05, { gain: 0.012 * v, delay: 0.12 });
      tone(2300, 0.04, { gain: 0.01 * v, delay: 0.2 });
      tone(1500, 0.05, { gain: 0.01 * v, delay: 0.29 });
    },
    // Low thud on landing after a pounce.
    landThump() {
      tone(90, 0.1, { type: 'sine', gain: 0.08, slideTo: 55 });
    },
    // Near-subliminal footstep tick while walking/running.
    step() {
      tone(1900, 0.012, { gain: 0.006 });
    },
    fanfare() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => tone(f, i === 3 ? 0.35 : 0.12, { type: 'triangle', gain: 0.09, delay: i * 0.11 }));
    },
    // v18 Task 2.7 — the in-walk skill-unlock celebration.
    //
    // Deliberately fanfare()'s shape rather than a new sound: the jackpot
    // fanfare is already the game's "you did the big thing" noise, and
    // earning an ability should land in the same emotional register a player
    // has learnt. Same C-major triangle arpeggio, same 0.09 gain, extended
    // one scale step to E6 and held longer on the top note, then a two-note
    // sine sparkle over the tail so it is recognisably the fanfare's bigger
    // sibling rather than a second, unrelated jingle.
    unlockFanfare() {
      const notes = [523, 659, 784, 1047, 1319];
      const last = notes.length - 1;
      notes.forEach((f, i) => tone(f, i === last ? 0.5 : 0.12, { type: 'triangle', gain: 0.09, delay: i * 0.1 }));
      tone(2093, 0.3, { type: 'sine', gain: 0.05, delay: 0.52 });
      tone(1568, 0.32, { type: 'sine', gain: 0.04, delay: 0.6 });
    },
    // v18 Whisker Sense ('whisker-sense') — the "ping" half of the ability's
    // shimmer/ping. Two short high sines, quiet enough (0.035 / 0.028) to sit
    // under ambience the way bell() does, because this repeats on a timer
    // while a golden mouse is near rather than firing once on an action.
    //
    // `closeness` runs 0 (at the edge of Whisker Sense's range) to 1 (right
    // on top of the mouse) and lifts the pitch by up to a fifth, so the
    // player can hear themselves getting warmer without reading a number.
    whiskerPing(closeness = 0) {
      const k = 1 + Math.max(0, Math.min(1, closeness)) * 0.5;
      tone(1500 * k, 0.06, { type: 'sine', gain: 0.035 });
      tone(2200 * k, 0.09, { type: 'sine', gain: 0.028, delay: 0.06 });
    },
    // Found outfits: "a soft chime when she is within about 6 m" of the walk's
    // find (src/foundwear/live.js). Three rising sines (G6, B6, D7), each
    // 0.16 s and 0.09 s apart, at 0.03: under chime()'s 0.07, a hint, never
    // an alarm. It rings once on coming near and again only after she has
    // walked well away (rules.js createChime).
    findChime() {
      [1568, 1976, 2349].forEach((f, i) => tone(f, 0.16, { type: 'sine', gain: 0.03, delay: i * 0.09 }));
    },
  };
}
