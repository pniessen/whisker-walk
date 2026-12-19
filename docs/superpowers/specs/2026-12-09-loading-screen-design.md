# Loading screen: the player's own cat walks in (design, 2026-12-09)

> **Status (checked 2026-12-18):** built, and mostly as written. Two decisions have since changed: there are **five** endings, not four (the mouse chase, l. 12), and **3-D is now the default** (#1514), so l. 20 ("default stays today's splash") and l. 58 ("not on for anyone until they choose it") are out of date: with no `?splash=` and no stored choice, `wantedStyle` gives `'3d'`, and `?splash=off` gives today's splash. `ww.splash.next` is 1 to 5, and the Settings row shows "Choose…" until a choice is made. Also added since: a kitten that trots in behind the cat, and a key press skips like a tap. Row-by-row check: `docs/reviews/2026-12-18-loading-screen-spec.md`.


## Why
The owner wants a cuter loading screen: the Whisker Walk logo, and the player's own cat walks across and does one adorable thing. After seeing two throwaway prototypes (#701 flat drawn cat, #704 real 3D cat) he said: "Build both 2-D and 3-D loading screens".

## Decided by the owner
- The logo shows ("Whisker Walk 2" word, rounded tile, today's colours).
- The full show plays on every launch, about 4 s; a tap anywhere skips it.
- The cat is the player's own active cat; a brand-new device (no cat yet) shows the logo's cream cat.
- Four endings take turns, one per launch: (1) sit, slow blink, wave a paw; (2) bat a logo letter: crouch, bum wiggle, pounce, the letter wobbles; (3) circle twice, curl up for a nap, tail over nose, a tiny z; (4) a butterfly drifts past, she hops after it and tumbles.
- Owner, 2026-12-10: the butterfly is a real one (`splashbutterfly.js`; drawn: `#bffore`, `#bfhind`), and the nap has a soft cushion bed with a raised rim that she steps into (`splashbed.js`; drawn: `.bed`). Close-ups: `tools/verify/splash-props.html`; pictures: `docs/pictures/splash-butterfly-bed/`.
- Owner, 2026-12-10 ("cat chases mouse as a cute entry scene"): a fifth ending in the same turn-taking (`ww.splash.next` is now 1 to 5). A small round mouse scampers in, she trots after it, it zigs back, she skids, turns and loses it, it hops up her back to sit on her head, she looks up and slow-blinks at us. Nobody is caught or frightened. Reduced motion: she sits with the mouse on her head. 3-D: `splashmouse.js`; drawn: `#mouse` and the `e5-*` keyframes. The kitten sits well back and watches. Pictures: `docs/pictures/splash-mouse-chase/`.
- Both a 2-D (flat drawn, from #701) and a 3-D (real game cat, from #704) version get built.

## HQ's calls (the owner can overrule)
- No save-format change. The splash runs before the save is read, so it keeps its own tiny localStorage key `ww.splash` = { next: 1-4, style, coat: {base, belly, stripe, pattern, eye} }, written by the game whenever the active cat is loaded or changed (colours only, no names, not cloud-synced). If the coat cannot be got without touching the save or sanitizer shape: STOP and report.
- Code lives in `src/splash/` modules, never inline script (CSP, docs/csp.md). index.html keeps the static markup; the existing boot script still dispatches `splash-hidden`, now when the show ends or is skipped (the walk greeting waits for it as today).
- Reduced motion (`prefers-reduced-motion`, or the game's own Settings "Reduced motion" switch): the cat simply sits under the logo for ~1 s (on a nap's turn: already curled in her bed).
- The game keeps loading underneath; if loading takes longer than the show, the cat stays in her final pose until the game is ready. The show never delays a game that is ready, by more than its ~4 s.
- Both versions ship behind switches first: `?splash=flat` and `?splash=3d`, each with its line in features/editions.json. Default stays today's splash until the owner signs off from pictures and films. How the two share launches (the owner's question, pending) is wired in the last job.
- 3-D: the real cat (buildCat + animator poses), drawn on its own transparent canvas over the flat logo; the flat logo shows instantly, the 3-D cat walks in once the engine is ready (~0.5 s). The three missing motions (hip-only bum wiggle, true tumble, tail over nose on purpose) get built as poses local to the splash, not changes to the walk animator.
- The iOS app covers the page with its own launch cover (ios/WhiskerWalk/LaunchCover.swift): the page show must start after that cover lifts, or the cover lifts as soon as the page splash is on screen (today's signal). Check it; do not touch ios/refresh*.mjs; never install a branch build on family devices.
- Start-up size: the flat version must add under 6 kB gz to the start-up figure; the 3-D one should add no new library code (three and the cat are already in the start-up chunk). Over budget: STOP and report, never raise the 720 kB ceiling.

## Not now
New coats beyond what the cat builder has, sounds, a skip button (tap anywhere is enough), a parent setting.

## As built: the shared core and the flat version (splash-flat, 2026-12-09)

### Files (`src/splash/`)
- `store.js`: the `ww.splash` record. `readSplash(storage)` never throws and falls back whole: a missing or corrupt key, a `next` outside 1-4, or any bad colour reads as ending 1 and the logo's cream cat (a half-valid coat is never mixed). `writeSplash` merges into the record. `followingEnding(n)` is the rotation (4 wraps to 1). Tiny; it is in the start-up chunk.
- `coatof.js`: `coatFromState(state)` turns the active cat into the five colours (a made cat: its look's coat, marks, eyes and tabby stripes; a ready-made cat: its breed's colours, gold eyes). `installSplashCoat(progression, rawStorage)` writes it now and after every save (`progression.onSaved`, one line in `progression.js`'s `save`), only when it changed. It writes to the **raw, unscoped** `localStorage`, because the splash reads before a later player's scoped storage is installed. On a device with several players the splash shows the cat of whoever saved last.
- `show.js`: `runShow({ win, doc, storage, renderer, hide })`: picks the ending, writes the next one (a skipped show still counts; a reduced-motion launch uses none), starts the renderer, and ends on: the renderer done **and** the page loaded, or a tap / key, or a 12 s cap. Ending calls `hide`, which is index.html's boot-script `hide` (fade, `__splashDone`, the `splash-hidden` event).
- `gate.js`: its own module script in index.html, and the only loading-screen code in start-up besides the store: it fetches `boot.js` only when the inline script found a show asked for, and has `coatof.js` (also lazy) installed after it.
- `boot.js`: without `?splash=` or a Settings choice it does nothing. With one, it reads `ww.splash` at once (the game rewrites the coat a moment later, and a first launch must show the logo cat, not the default tabby), imports `flat.js` (a lazy chunk, with its CSS) and runs the show. In the iOS app it starts 450 ms after the page says "painted", so the cat does not walk in under the fading native cover (the cover's signal is unchanged; `ios/` is untouched).
- `flat.js` + `flat.css`: the renderer. The drawing is static markup in index.html (`#splash-stage`, hidden unless the switch is on); the motion is CSS keyframes. The renderer only sets the coat variables and `data-e` (the ending).

### The renderer interface (for the 3-D job)
```js
renderer = {
  name: 'flat' | '3d',             // written to ww.splash.style
  onDone: (() => void) | null,     // the renderer calls this when its show ends (about 4 s; about 1 s when reduced)
  start(host, { ending, coat, reducedMotion }),  // host = the #splash element; ending 1-4; coat = { base, belly, stripe, pattern: 'solid'|'stripes', eye } as '#rrggbb'
  skip(),                          // stop at once (a tap); onDone is not called
}
```
`runShow` owns timing around it (tap, load, cap, `hide`); a renderer draws, holds its last pose, and reports `onDone`. To add `?splash=3d`: write the renderer, add `3d` to the regex in index.html's boot script (the CSP hash then changes: `test/csp.test.js` names the new one) and to `boot.js`.

### index.html
The inline boot script gained one branch: with `?splash=flat` it exposes `window.__splashHide`, skips the load-and-750 ms hide and the 4 s fallback, and keeps only a 12 s fallback (in case the module never runs). Everything else (the iOS "painted" message, `splash-hidden`) is as before. Without the switch it is the old behaviour. The flat layout hides the HTML logo and shows the stage's own copy of the logo (tile, word, a "2" that wobbles in ending 2), so the cat can reach a letter exactly; the edition line under the word is not shown in this mode.

### Numbers
Start-up chunk: 624.0 kB gz after, ceiling 720 (recorded 625.93 on main at the time; the splash code itself is about 2 kB gz; the flat renderer and its CSS are a lazy chunk). Save format, sanitizer and `savekeys.test.js`: untouched.

## As built: the two together, with the Settings choice (splash-wire, 2026-12-09)

- **The choice.** Settings, "Loading screen": Drawn / 3D. It is kept in `ww.splash`'s `style` field (`'flat'` = Drawn, `'3d'` = 3D) by `chooseSplash` (`store.js`); the save, the sanitizer and `settings.js` are untouched. A show never writes `style` any more (it used to record the renderer that played last), so a forced `?splash=` or a fallback never changes the choice.
- **Which one plays** (`wantedStyle`): `?splash=flat|3d` forces one for the page load; else the stored choice; else nothing, which is today's splash. The new loading screen is therefore **not on for anyone until they choose it**; the row shows Drawn while nothing is chosen, and tapping Drawn turns the drawn one on. Flipping the default is a separate owner decision (it is one line in `wantedStyle`).
- **index.html** reads the same record in its inline boot script (so `__splashHide` is handed over for either style); its CSP hash changed with it.
- **3-D plugs into the core** through `render3d.js` (`createSplash3dRenderer`): the drawn logo shows at once, the 3-D cat walks in over it (the "2" wobbles when her paw hits it), and the core calls its new optional `dispose()` 700 ms after the fade, which closes the WebGL context.
- **Fallback to Drawn, for that launch only:** `boot.js` waits at most 1.5 s for the 3-D code (`ENGINE_MS`) and falls back if it is slower or will not load; `render3d.js` falls back when WebGL is unavailable or the cat fails to start.
- **iOS:** in the app the old logo now stays up until the show starts (the 450 ms after "painted"), instead of being hidden at boot, so the native cover (`LaunchCover.swift`, 0.25 s fade on "painted") never fades onto an empty page. `ios/` is untouched.
