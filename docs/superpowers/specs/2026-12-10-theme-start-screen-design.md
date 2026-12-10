# The theme song on the start screen (design, 2026-12-10)

Owner put "theme song start screen" on the Next line (L8). Design only: nothing in `src/` or `features/` changes in this PR.
Read with `docs/music-demo.md` (what the tune is) and `2026-11-05-launch-screen-design.md` (the home screen is "who, where, go").

## What exists today (read from the code, main at 0bec508)

**The tune.** `src/music2.js:104` `THEME_SONG` ("Whisker Walk", G major, 92 bpm, 14 bars, music box + harp + pad), `:119` `THEME_SECONDS`
(14 bars x 2.6 s = about 36.5 s, the last note rings a little longer), `:122` `playTheme(ctx, dest, when, { seed, bars })`. Pure synthesis, no audio files.

**The player.** `src/music2live.js:60` `playSong(kind)` with `LEVELS = { menu: 0.5, quiet: 0.28, hook: 0.85 }` (`:9`). `menu` and `quiet` fade in over 1.5 s,
then come round again after the song plus an 8 s rest, while `want === kind` and no walk is on (`:70`). `hook` (bars 0, 1, 2, 13) plays once. `cue(kind)` is at `:134`:
`'off'` fades 1.5 s; `'hook'` plays over a walk and ducks the area music; `menu`/`quiet` are ignored while an area's music is playing, and only change the level if a song already plays.
`startArea` (`:127`) sets `want = 'off'` and fades the theme 1.5 s as the walk's own music begins.

**How it is switched on.** Only behind `?music2=1` (`src/boot/sound.js:19`, `features/editions.json` "music-two", status flag everywhere). Without it
`themeCue` (`src/music.js:81`) is a no-op, so **today a family hears none of this**. With the flag on, the four composed areas get new music and the new sound effects too.

**Who cues the song** (grep of `themeCue`): `menu` at `src/worldwalk/index.js:315` (the map is closed) and at `onAudioWake` (`src/main.js:350`, called from
`src/ui/homeflair.js:31` and `src/ui/homesettingsclick.js:115`, the first tap after the birthday song is armed, and the redeem-code submit); `quiet` at `src/worldwalk/index.js:303`
(map open) and `src/game/walk.js:257` (a place is loading); `hook` for celebrations, rank-ups, clan pick, the Gathering. **Nothing cues `menu` when the home screen simply appears**, and I found
nothing that brings it back when a walk ends. So even with the flag on, the start screen is silent on an ordinary launch.

**Volume and quiet settings.** The song's gain is `LEVELS[kind]` into `bus`, whose gain is `musicVolume` (Settings slider, default 0.5; `settings.js:10`) or 0 when `muted`
(`music2live.js:30`), into the master bus whose gain is the sound `volume` slider (default 0.8). So the default menu theme is about 0.5 x 0.5 x 0.8 = 0.2 of full scale.
`muted` is the one speaker setting for sound and music (`main.js:259-261`). `settings.js:136` starts a dev window muted (`devquiet.js`: dev server, webdriver, `?quiet`); never saved.
`reducedMotion` does not touch sound. There is no separate "theme" setting.
**Likely bug:** `install()` (`music2live.js:171`) starts with `vol = 1, mute = false` and only learns the real values on the next `music.setVolume`/`setMuted` call. `applySettings` runs at boot, probably before the lazy chunk
has loaded, so the first song may play at slider-100% until the player moves the slider. Slice 1 pins this with a test and seeds the values at install.

**The first tap.** The audio context is built lazily (`audio.js:133`) and browsers keep it suspended until a tap or key. Only `onAudioWake` resumes it. Today's other start-of-game sounds
also wait for the first button press, so nothing in the game plays unprompted.

**The splash and the greeting.** `index.html:26` is the drawn splash; its boot script hides it at load + 750 ms (fallback 4 s), sets `window.__splashDone` and fires `splash-hidden`.
`src/visitboot.js:6-16` `whenSplashGone` makes the greeting wait for that (5 s fallback). The splash is silent and nothing in it touches audio.

**The two open loading-screen PRs (read with `gh pr diff`).** #784 (loading-screen design, `docs/editions.md`, `ww.splash`, `src/splash/`) and #837 (Peekaboo logo and kitten) both keep `splash-hidden` as the
single hand-off, run a show of about 4 s that a tap or key skips (12 s cap), and list "sounds" under **Not now**. They never import `music*`. This design therefore adds **no sound code to the splash**
and couples to it only through the same two things the greeting already uses: the `splash-hidden` event and the user's first tap (a tap that skips the show is also our first tap).
No file overlap: we touch `src/boot/sound.js`, `src/music2live.js`, `src/music.js`, a new tiny boot shim, `homebase` show, and tests; they touch `index.html`, `src/splash/`, `design/logo/`.

## Decisions (one line each; the recommendation is what slice 1-3 build)

1. **Switch.** A new `?theme` switch (off by default) turns on the theme on the start screen without needing `?music2=1`'s area music. *Rec:* `?theme=1` loads `music2live` for the song and the song's cues only; area music and new sound effects stay behind `?music2`. Needs its line in `features/editions.json`.
2. **Before the first tap.** *Rec:* total silence, no `AudioContext` created, no "tap for sound" banner and no speaker icon; browsers block it and a hint on a children's start screen is clutter.
3. **What the first tap does.** *Rec:* the first `pointerdown`, `keydown` or pad button anywhere (a tap that skips the splash counts) resumes the context and cues `menu` 250 ms later; the tap itself still does its normal job.
4. **If the first tap is "Start".** *Rec:* cancel the pending cue; no song is begun just to be cut. The walk's own `quiet`/area cues take over as today.
5. **Level.** *Rec:* keep `menu` at 0.5 of the music slider, through the existing bus, so the theme follows the Settings music slider and the master sound slider exactly like the walk music; add no new level.
6. **Quiet settings.** *Rec:* `muted` or `musicVolume 0` means the song is **not scheduled at all** (today notes are laid at gain 0); raising the slider from 0 while home is showing starts it; dev-window quiet starts stay quiet. No new "theme" setting; no link to reduced motion.
7. **Seeding.** *Rec:* `install()` is handed the current volume and mute so the first song never plays at slider-100%.
8. **How long.** *Rec:* the existing play, 8 s rest, play loop, but stop after 3 plays (about 2.5 minutes) and stay quiet until the next tap or return home, so an iPad left on the start screen is not a music box all evening.
9. **Hand-over to the walk.** *Rec:* unchanged: `quiet` under a loading place, `startArea` fades the theme 1.5 s as area music begins; a non-composed area fades it with `cue('off')`. Only change: pressing Start before the first song cancels it (decision 4).
10. **Hand-back from a walk.** *Rec:* the home screen's show cues `menu` once the context is running (a walk has already had its first tap), after the 8 s rest rather than at once, so the walk's last bars are not talked over.
11. **Celebrations.** *Rec:* `hook` keeps priority: a hook while the menu song plays replaces it (as `playSong` already does), and the menu song resumes after its next rest, never during the hook.
12. **TV mode.** *Rec:* same cue and level; the pad's first button press is the first tap (needs a real-browser check that a pad press unlocks audio; if it does not, the TV offer card's confirm, which the pad presses, is the unlock).
13. **Offline.** *Rec:* the tune is synthesised, so only the lazy chunk matters; a failed chunk fetch is caught, noted with `note('audio', err)`, and the screen carries on silent. Slice 1 checks the service worker (`public/sw.js`) keeps the chunk once fetched; if not, it is added to the cached set.
14. **No sound at all** (muted, slider 0, blocked context, no Web Audio, chunk missing). *Rec:* the start screen is pixel-identical: nothing waits on audio, nothing is shown for sound, the greeting still waits only for `splash-hidden`, no visual is timed to the music.
15. **Splash.** *Rec:* the splash stays silent; sound begins on the tap, never under the logo.

## Text timeline of the first ten seconds (web, `?theme=1`, default sliders, fresh load, the player taps at about 2 s)

```
0.0 s  page loads. Splash covers the screen. Silent. No AudioContext exists.
0.8 s  splash starts to fade (flat/3-D show: up to ~4 s, a tap skips it). 'splash-hidden' fires. Still silent.
1.5 s  welcome greeting appears (waits for splash-hidden). Still silent.
2.0 s  FIRST TAP (anywhere, key or pad too). Context resumes. The tap does its normal job (skip splash / press a button).
2.25 s cue('menu'): song starts, bar 1 (the music-box hook). Fade 0 -> 0.5 x slider over 1.5 s (full at 3.75 s).
4.9 s  bar 2 (harp arpeggio and bass already under it).   7.5 s  bar 3.   10.1 s  bar 4 (the tune's first answer).
(taps Start at 3.0 s instead) no song would have begun if the tap were the first; here: the song is at level 0.28 ('quiet') under the loading place,
then startArea fades it over 1.5 s as the place's own music begins.
(no tap ever) silence, for as long as the screen is open.
(muted, or music slider 0) the same timeline with no song and nothing different on screen.
```

## Tests to add (named)

- `test/themestart.test.js` (new): no `AudioContext` before a gesture; the first `pointerdown`/`keydown`/pad press resumes and cues `menu` after 250 ms, once only; a walk starting inside 250 ms cancels it; the 3-play cap and the rest; the home show cues `menu` after a walk; `cue('menu')` with `muted`/slider 0 schedules nothing and a later slider raise starts it.
- `test/music2live.test.js` (rows): `install()` seeds volume and mute from the settings handed in; first song gain equals slider x level; a `hook` during the menu song replaces it and the menu does not restart under it.
- `test/themenosound.test.js` (new): with no `AudioContext`, with a rejecting `resume()`, and with a failing `import()`, the home screen's markup is identical to the silent case and the greeting still resolves on `splash-hidden` alone.
- `test/splash.test.js` / `test/visitboot.test.js` (rows): the splash modules never import `music*` (via `readSource`), and `whenSplashGone` has no audio dependency.
- `test/editions.test.js` is satisfied by the new `features/editions.json` line (`theme-start`, `?theme`, off).

## Start-up cost

Under 0.3 kB gzip, well inside the 0.5 kB budget: one change to the existing `?music2` test in `src/boot/sound.js:19` (accept `?theme`) and a one-shot gesture listener (about 10 lines) that dynamic-imports `music2live` on the first tap. All sound code stays in the lazy chunk
(`music2.js`, `music2live.js`). Check with `npm run build && npm run headroom`; the 720 kB ceiling is not touched.

## Build order (3 slices)

1. **The first tap.** `?theme` switch and editions line; seed `install()` with the settings (fixes the volume bug); the one-shot gesture shim; first-tap `menu` cue with the Start cancel; the offline/no-sound handling and its tests. Owner can hear it on an iPad behind `?theme=1`.
2. **Home and quiet.** The home screen's show cues `menu` after a walk; not scheduling when muted/slider 0 and starting on a slider raise; the 3-play cap; TV/pad first-press check; `hook` priority row.
3. **Default on.** After the owner has listened: flip `?theme` on by default (`?theme=0` turns it off), update `features/editions.json` and `docs/music-demo.md`. This slice is one line plus docs.

## What the owner must decide

1. **Default on for everyone?** The theme would play on every start screen after the first tap (Settings music slider and mute still silence it). *Rec:* no, not at first: build behind `?theme=1`, listen on the family iPads, then flip it (slice 3).
2. **Stop after three plays?** *Rec:* yes, about 2.5 minutes, then silence until the next tap or return home, so a tablet left open never plays all evening. The alternative is looping for as long as the screen is open.
3. **The game's own first launch, with a brand-new family device:** may the theme start there at the very first tap, or only from the second visit? *Rec:* the first tap, at the usual level; it is the point of the feature and the slider is one tap away.
