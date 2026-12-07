# Music and sound: step 1, the listening demo

Branch `music-demo`. Nothing here is loaded by the game yet: `src/music2.js` is a lazy module that nothing imports,
so start-up size is unchanged. It is all synthesised (no audio files) and writes into any destination node, so the same
code plays live and renders offline.

## Hear it

- Files: run `node scripts/music-demo-render.mjs`. It serves the repo locally, drives
  `tools/verify/music-demo.html` in headless Chrome with an `OfflineAudioContext` (44.1 kHz stereo), and writes
  16-bit WAVs and `marks.json` to `tools/verify/music-demo/` (gitignored). About 30 seconds.
- Live: `npm run dev`, open `/tools/verify/music-demo.html?music2=1`, and press the buttons (theme, area x time, effects).
- Before and after share one bus: both go through the game's own master gain, compressor and reverb (`createAudio`),
  and the new pieces are level-trimmed to about today's loudness.
- The code was checked by measuring (length, peak, loudness per segment), not yet by ear.

## The files

- `theme-song.wav` (41 s). "Whisker Walk", G major, 92 bpm, 14 bars. Bars 1-8: a music-box hook that rises and dips
  (B D E D B), then a lifted answer; bars 9-14 climb an octave with a celesta doubling and a lydian-tinted F-sharp
  over C, and settle on a long G. Under it: harp arpeggio, warm sine bass, a slow detuned-triangle pad, a few random
  sparkles (seeded, so the same each time). Cosy first, a little magical in the second half.
- `area-neighborhood.wav`, `area-woods.wav`, `area-seaside.wav`, `area-old-house.wav` (84.5 s each). Four 20-second
  segments with 1.5 s gaps, each faded in and out. Order and start times: today (day) 0 s, new day 21.5 s, new dusk 43 s,
  new night 64.5 s (also in `marks.json`).
  - Neighborhood: today is the random pentatonic lofi. New is the theme's own first eight bars in A major, swung, on an
    electric-piano voice with a 7th-chord loop (Amaj7, F#m7, Dmaj7, E7sus): home sounds like the theme song.
  - Woods: today is sparse fifths on a soft pluck. New is a slow D dorian tune on a breathy flute over Dm9, Bb, C,
    with a plucked arpeggio.
  - Seaside: today is swung random ukulele notes. New is a composed tune in C (C, Am, F, G7) on a swung ukulele,
    with a slow swelling pad like the tide.
  - Old House: today is the soft random pentatonic. New is a waltz (3 beats to the bar) in A minor on a music box:
    oom-pah-pah, Am, F, C, E.
- Times of day (same tune, same chords, different treatment):
  - Day: full texture, bright, bass twice a bar, sparkles.
  - Dusk: 22% slower, notes ring 30% longer, filters closed to about 60%, half the arpeggio, a warmer louder pad, a
    softer swing, quieter.
  - Night: a lullaby. 70% slower, only the tune's strong notes (held half a bar), no arpeggio: a slow rocking
    root-and-fifth bass instead, a hushed pad, music-box or celesta lead, more high "star" notes, quieter again.
- `effects-before-after.wav` (52 s). For each of meow, purr, paw-point chime, discovery, jump and land, and button tap:
  today's sound at the start of an 8 s block, then three new playings (+2 s, +4 s, +6 s) with different seeds so
  you can hear the variation. Marks are in `marks.json`.
  - Meow: today is one voice through two vowel bands. New adds two detuned saws plus an octave and a low throat layer,
    a third formant, a vibrato that grows through the note, an "m" onset and a trailing breath; pitch, speed and pan
    wander by a few percent.
  - Purr: today is a noise rumble with a 25 Hz wobble. New breathes (a slow in/out swell), the flutter rate
    drifts, and it has a low saw and 50/100 Hz body.
  - Chime: today is two plain sines. New is two bell strikes a fifth apart, each with an inharmonic overtone and
    a shimmer, plus a tick of sparkle; the pitch comes from three notes of one scale.
  - Discovery (today: `collectArp`): today is three triangle notes. New is a rising pentatonic harp run (5 or 6
    notes, one of three keys) into a held celesta bell, under a swelling pad and a breath of air.
  - Jump and land (today: `pounceWhoosh` then `landThump`): today is a noise burst and a sine thump. New is an
    airy rising whoosh with a tiny boing, then a landing thump with a soft paw-pad of noise and, sometimes, a collar-bell ring.
  - Button tap: there is no tap sound today, so the "before" is `bell()`, the nearest existing tick. New is a woody
    pop with a glassy overtone; the pitch is picked from a pentatonic set, so a run of taps is musical.

## What is not done (step 2 onwards)

- Wiring: the game does not use `music2.js`. The moods today are day, sunset, dusk and rain; the natural mapping is
  day to day, sunset to dusk, dusk to night. The area scheduler here lays a span down at once (`playArea`); a live
  version would schedule a bar at a time like `createMusic` and follow `setVolume`, `setMuted` and `duck`.
- Only four areas are composed; the other eighteen would take the same shape (a melody, a chord loop, an arpeggio,
  three leads) and could start from their current themes.
- Reduced motion does not apply to sound, so nothing here reads it. Mute and volume come for free from the master bus.
- Size: `music2.js` is about 24 kB of source (unminified), to be loaded on first use only.
