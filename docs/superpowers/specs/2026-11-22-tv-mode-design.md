# TV mode: couch play with a DualSense

Original status: design for owner approval (2026-11-22). Plan: `docs/superpowers/plans/2026-11-22-tv-mode.md`.
Builds on the controller layer merged at 34112f3e (`src/gamepad.js`, `gamepadinput.js`, `gamepadnav.js`, `gamepadnavcore.js`).

## Status (checked 2026-12-18)

Checked by reading the source and tests (file:line proof below); no browser was run and no real pad was used, so every row is "checked in code, not on a screen". Plan: `docs/superpowers/plans/2026-11-22-tv-mode.md`.

| Item | State | Proof |
|---|---|---|
| Decision 1: Mac on HDMI in Chrome first; iPad/WKWebView later | built (as scoped); iOS still later | `src/tvseam.js:30-40` offer looks for a big screen with no touch; `features/editions.json:127` lists ios as "on" only because it follows the web bundle |
| Decision 2: one player, one pad, nothing blocks two | built; two pads was since designed and partly landed separately | `src/gamepad.js:80-83` still follows one pad; second player is the couch spec (`2026-11-22-couch-coop-design.md`, `src/coop/`) |
| Decision 3: letter-picker card for cat name, pad and touch | built | `src/tv/letterpickerview.js:50`, `src/tv/letterpicker.js`, wired in `src/ui/dressingroomview.js:133-141` and `src/ui/hometogetherclick.js:50` (the walking name too) |
| Decision 4: Settings switch plus an offer, never automatic | built | switch `src/ui/settingsadvanced.js:38`, `src/ui/homesettingsclick.js:94-96`; offer `src/tv/offer.js`, `src/tvseam.js:148` (stays quiet once declined); `?tv=1`/`?tv=0` `src/profile.js:6` |
| Decision 5: offline-first, in the precache | built | `test/tvoffline.test.js:10-27` |
| Own lazy chunk, tiny seam | built (changed: seam is 153 lines, not a ~1.5 kB flag only) | `src/tv/index.js`, `src/tvseam.js`, `scripts/buildjson.mjs:242-250` (chunk size ceiling 30 kB gz, per the couch spec) |
| One setting: `tvMode`, `tvOfferDeclined`, no save change | built | `src/settings.js:49-50,119-120` |
| Look = CSS in the chunk (`--tv-s`, safe margins) | built | `src/tv/scale.js:15-22`, `src/tv/tv.css`; the 24 px text floor in `src/tv/fonts.css` is an addition (`scripts/tvfonts.mjs`) |
| Words: pad wording table, set-aware, glyph tokens | built | `src/tv/padwords.js:7,90-96` (`PAD_LINES`), `src/tv/glyphs.js` |
| Glyphs follow the last input; PlayStation vs Xbox | built | `src/tv/input.js:17`, `src/tv/glyphs.js:26`, `test/tvglyphs.test.js` |
| Quality: pixel budget in `adaptquality.js` | **not built** | no `adaptquality.js`, and no pixel-budget code anywhere in `src/` (`src/render/adaptive.js` has none); the couch spec mentions it as if it existed |
| Pause safety: pad disconnect, tab hidden or blur pauses and raises a card | **not built** | `tvHooks.padDisconnect` is called (`src/boot/controls.js:78`) but nothing ever assigns it (`src/tvseam.js:9,57` only declare and clear it); no `visibilitychange` or blur handler under `src/tv/` |
| Anti-goal: never turns on without a yes | built | `src/tvseam.js:148`, `src/tv/offer.js` |
| Anti-goal: no TV code in start-up beyond the seam; TV off is unchanged | built (checked by tests only) | `test/tvchunk.test.js`, `test/tvsettings.test.js` |
| Anti-goal: no database, save or cloud change | built | settings only (`src/settings.js`) |
| Out of scope notes (iPad, 2nd player, volume, code boxes) | unchanged; second player now has its own spec | `features/editions.json:127` note: Moon telescope pad pages not done |

Beyond the spec (added later): a "lite" mode that says pad buttons without TV mode (`src/tv/index.js` `startLite`, `src/boot/tvwiring.js:20`), TV toast timing (`src/tv/toasttime.js`), strip fade and scroll cue (`src/tv/stripfade.js`, `src/tv/scrollcue.js`).

Recommendation: the spec is built except two items, the pixel budget and the disconnect/tab-hidden pause card; list those as the open items (or decide they are dropped), and the status can then read "built".

## What it is
Full-screen play from a Mac plugged into a TV by HDMI, in Chrome, with the owner's Sony DualSense over Bluetooth. Nobody touches the keyboard, mouse or screen from start to finish. Everything reads from a sofa: bigger text, bigger HUD, button pictures instead of key names.

## Owner decisions (binding)
1. First delivery: Mac/laptop on HDMI in Chrome. iPad AirPlay / the iOS WKWebView is a later step (notes only).
2. One player, one cat, one pad. Nothing here may make two pads impossible later; nothing is built for two.
3. Cat-builder name entry is an on-screen letter-picker card that works for pad AND touch.
4. TV mode turns on from a Settings switch, plus an offer when a pad is used full-screen on a big display. Never silently automatic.
5. Offline-first: every TV file is in the precache, nothing is fetched at play time.

## Shape (decisions)
- **Own lazy chunk.** `src/tv/index.js` and everything under `src/tv/` load by dynamic `import()` only when TV mode is on. Start-up gets a seam of at most ~1.5 kB gzipped (`src/tvseam.js`: the on/off flag, `padText()` identity function, hook slots). Start-up is 703.5 kB against a 720 ceiling that is never raised; the build fails if the TV chunk lands in start-up.
- **One setting.** `tvMode` (boolean) and `tvOfferDeclined` (boolean) in `settings.js` (localStorage `whisker-walk-settings`, per device). Not in the save, not in the cloud save: no save migration, no cloud sanitiser change.
- **Look = CSS in the chunk.** `src/tv/tv.css` is imported by the chunk, so it loads with it. `html.tv` carries `--tv-s` (UI scale from window width: 1 at 1920 CSS px, up to 2 at 3840), safe margins `--tv-safe-x/-y` (5 %), and per-selector overrides. Nothing in `style.css` changes.
- **Words.** Pad wording lives in `src/tv/padwords.js`, one table keyed by the same ids as `tutorialwords.js`, resolved through a set-aware lookup (a word set may carry its own `PAD_LINES`, as it may carry `LINES`). Lines carry glyph tokens (for example `⟦cross⟧`); `padText()` turns them into inline SVG where the caller sets HTML and into plain symbols where it sets text. Both word sets are tested.
- **Glyphs follow the last input.** `body[data-input="pad|keys|touch"]` is set by the last real input. PlayStation glyphs for a Sony pad, Xbox glyphs for any other standard pad.
- **Quality.** A pixel budget (ceiling on drawn pixels) joins the existing rung cap in `adaptquality.js`; Auto still steps down below it.
- **Pause safety.** Pad disconnect, tab hidden or window blur while TV mode is on pauses the walk and raises a "controller disconnected" card.

## Anti-goals
- TV mode never turns itself on without a yes. "Not now" is remembered.
- No TV code, CSS or word table in start-up beyond the seam.
- Touch, mouse and keyboard play with TV mode off is byte-for-byte what it is now (seam functions are identity).
- No change to the live database, the save format, or the cloud save.

## Out of scope (noted)
iPad AirPlay and WKWebView pass-through; a second player; sound design for living-room volume (only a note: check master/music levels on the TV); text boxes for gift, friend, pair, join and sync codes (grown-up/online features, keyboard still needed).
