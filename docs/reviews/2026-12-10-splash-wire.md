# Review: the loading screens (#784 and #837), 2026-12-10

Read as one set: #784 `splash-wire` at `58ad707` (contains #729 and #720) and #837 `splash-logo` at `212090b` (contains
#784). Nothing in `src/` was changed. File and line numbers are at `212090b`.

**What this review did not do:** the VM has no browser, so nothing was watched on screen and no device was used.
Findings marked "confirmed" follow from the code or from GitHub's own check results. "Likely" ones need a browser to settle.

## Findings

| # | PR | Where file:line | What is wrong | What a player sees | Severity | Status |
|---|----|-----------------|---------------|--------------------|----------|--------|
| 1 | #784, #837 | `test/splashshow.test.js:224`, `test/splashchoice.test.js:196` | The **required** CodeQL check fails: two high "bad HTML filtering regexp" alerts (the `<script>` match is case-sensitive). #837 also adds three medium warnings in `design/logo/src/page.mjs:30-32`. | Nothing. Neither PR can be merged. | High (blocks merge) | Confirmed (check-run annotations; ruleset "Protect main") |
| 2 | #784, #837 | `src/ui/homesettingsview.js:70`, `src/ui/homesettingsclick.js:208` | With nothing chosen, the `<select>` already shows "Drawn". The choice is saved only on `change`, and picking the option already shown fires none. | A player cannot turn the drawn screen on. They must pick 3D, then pick Drawn. The row also says "Drawn" while the old screen is what plays. The #784 text "tapping it turns the drawn one on" is not so. | High | Confirmed (HTML `select` behaviour; no test covers it) |
| 3 | #784, #837 | `src/visitboot.js:14`, `src/boot/colonynews.js:50`, `src/splash/show.js:13` | The greeting waits at most 5 s for the splash. The timer starts while the game starts; the show starts after that, runs 4 s after its code arrives (3-D: up to 1.5 s more), waits for page load, and can last 12 s. | With a new screen chosen, on a slower device or network the welcome bubble (z-index 4, under the splash's 50; gone after 4.6 s) is partly or wholly spent behind the cat. This is what `visitboot.js` was written to stop. | Medium | Confirmed from the numbers; how often depends on the device |
| 4 | #837 | `index.html:28-58` (old logo), `index.html:64-90` (new logo) | The new Peekaboo logo is only on the new stage. The first paint, and the default screen, still draw the old logo. | A player who chose Drawn or 3D sees the old logo, then plain navy, then the new logo. Everyone else never sees the new logo, only the dropped "2". | Medium | Confirmed (markup); the owner may want the default to stay old |
| 5 | #784, #837 | `src/splash/boot.js:31-32, 48` | The old logo is hidden before the renderer chunk is asked for. Tap and key skip are attached only once it has arrived. | Blank navy screen while the chunk loads (3-D: up to 1.5 s, then the drawn chunk too); tapping does nothing. Today's splash never goes blank. | Medium (first online visit or slow network; precached afterwards) | Confirmed |
| 6 | #784, #837 | `src/splash/show.js:24` | Only the device's `prefers-reduced-motion` is read, not the game's own Settings "Reduced motion" (`settings.js:14`). | A child who turned Reduced motion on, and then picked a screen, still gets the full walk, pounce, tumble and butterfly. | Medium | Confirmed |
| 7 | #784, #837 | `src/splash/show.js:43, 47-48` | A tap finishes on `pointerdown`, and `.hide` sets `pointer-events: none` at once. On a touch screen the following click is hit-tested again and can land on the home screen underneath. A skipping key also reaches the page. | Tapping to skip may also press whatever button is under the finger (for example, start a walk). The default splash has no tap handler, so this is new. | Medium | **Likely, not proved**: needs a touch browser or device |
| 8 | #784, #837 | `src/splash/flat.js:16`, `src/splash/flat.css:6`, `vite.config.js` `applyBoardSplash` | The new stage copies only the first `.splash-edition`; the old block, with the Board's second line, is hidden. | On a Board build with a new screen chosen, "Board edition" is gone. | Low | Confirmed |
| 9 | #837 | `src/ui/homerender.js:27` | The PR renames the splash `aria-label` to "Whisker Walk", but the first home render overwrites it with `gameTitle()` ("Whisker Walk 2…") while the splash is still up. The updated test reads only the static HTML. | A screen reader can announce "Whisker Walk 2" over lettering that says "Whisker Walk". | Low | Confirmed |
| 10 | #784, #837 | `src/ui/homesettingsview.js:70` | The row offers only Drawn and 3D. Once chosen, nothing goes back to today's screen. | A child who tries the row cannot undo it. | Low | Confirmed; may be intended |
| 11 | #784, #837 | `src/splash/splash3d.js:232-240` | An error inside a 3-D frame after the first stops the frame loop and never calls `onDone`. | A frozen cat for up to 12 s (a tap ends it). Named in #784 as uncertain. | Low | Confirmed |
| 12 | #837 | `index.html` (6.5 kB on main, 37.0 kB here; 7.2 kB gzip built) | The whole drawn stage is inline, so every player downloads it, chosen or not. The start-up figure does not count HTML, so no budget sees it. | Nothing much on a good connection; a little later first paint on a weak one. | Low | Confirmed |

## Checked, nothing found

- **Splash that never goes away:** every path ends. A chosen screen: `onDone` plus load, a tap, the 12 s cap in `show.js`, and
  a 12 s fallback in the inline script if the module never runs. A renderer that throws or a chunk that fails to load calls
  `hide`. No WebGL falls back to the drawn cat. A hidden tab ends at the 12 s cap.
- **Offline and the service worker:** a build of #837 lists `flat-*.js`, `flat-*.css` and `render3d-*.js` in `precache.json`, so
  the 3-D chunk is cached with the rest. `public/sw.js` is unchanged.
- **Choice remembered and read before first paint:** the inline script reads `ww.splash` as the page is parsed; `boot.js` reads
  it before the game writes the coat; a show writes only `next`; a fallback or `?splash=` never overwrites `style`. A blocked
  or corrupt store gives today's splash.
- **Start-up size:** build of #837, `npm run headroom`: 625.5 kB of 720.
- **Default players:** with nothing chosen the inline script keeps today's timers (load + 750 ms, 4 s fallback).
- **CSP:** no inline handlers; the hash was re-computed; CI's tests, which pin it, are green.
- **Labels:** the Settings `select` is inside its `label`; both canvases and the drawn stage are `aria-hidden`; the splash
  keeps `role="img"` and a name (but see 9).
- **Reduced motion (device setting):** both renderers sit the cat and kitten still and end after 1 s.
- **3-D cleanup:** `dispose` runs after the fade and drops the WebGL context.
- **Global ids and classes in `flat.css`** (`#cat`, `#puff`, `.zz`): no other element in `src/` uses them.

## Verdicts

- **#784: not safe to merge as it stands.** CodeQL fails (1), and the Settings row cannot turn the drawn screen on (2).
  3, 6 and 7 should be fixed or tried on a device first. Players who choose nothing are not affected.
- **#837: not safe to merge as it stands.** The same as #784, plus 4 and 9. It is also marked held until the owner has seen
  the pictures. It contains #784, so one set of fixes on `splash-logo` can cover both.
- **#729 and #720** are inside #784 and need no separate merge. Both showed a failing test or build check on 2026-12-10.

Not for a fix job without the owner: whether the new logo should also replace the default splash (4), and whether Settings
should offer today's screen (10).

## Suggested fix jobs

- fix job: splash-codeql | Clear the CodeQL alerts (case-insensitive script match in the two splash tests; escape quotes in `design/logo/src/page.mjs`).
- fix job: splash-row-drawn | Let the Settings row show what really plays, so that choosing Drawn is a real change, with a test.
- fix job: splash-greeting-wait | Make `whenSplashGone`'s fallback longer than the splash's own 12 s cap, with a test.
- fix job: splash-logo-first-paint | Show no old logo before a chosen new screen (owner decides whether the default screen gets the new logo too).
- fix job: splash-blank-gap | Keep a logo on screen and let a tap skip while the renderer chunk is loading.
- fix job: splash-reduced-motion | Honor the game's Reduced motion setting as well as the device's.
- fix job: splash-tap-through | Try a tap-to-skip on a touch device and, if it clicks through, swallow that one click and key.
- fix job: splash-board-line | Copy the Board build's line onto the new stage.
- fix job: splash-label | Make the splash's spoken name match its lettering after the home screen renders.
- fix job: splash-way-back | If the owner wants it, add today's screen as a third choice in the row.
- fix job: splash-3d-frame-error | End the 3-D show if a frame throws.
- fix job: splash-stage-lazy | Move the drawn stage out of `index.html` into the lazy chunk, or record why it stays inline.
