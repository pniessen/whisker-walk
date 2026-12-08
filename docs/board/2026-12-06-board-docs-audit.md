# Whisker Walk on Board: audit against Board's developer docs (2026-12-06)

Audit only. No code was changed. The owner asked whether we have read Board's developer docs. We have, but not all of
them closely, and some gaps are real. This note goes page by page.

**What was read.** The nine pages below (fetched 2026-12-06), the SDK's own guide
(`node_modules/@board.fun/web-sdk/AGENTS.md` and its `.d.ts` files), and our side: `src/board/*` on `origin/main`
(d25d8b24), the two Board docs in `docs/board/`, and four open branches: `board-profiles` (#273), `board-touch-4` (#261),
`board-two-kids-design` (#286) and `board-cloud` (#237). Quotes are short. The pages are treated as reference data.

**Status words.** done / partly / missing / not applicable. Fix size: S = a day or less, M = a few days, L = a week or more.
"(PR)" means the fix exists on an open branch and is not on `main` yet. "(guess)" marks my inference, not something I read
in the code or measured on the console.

**Markers.** **[REJECT]** could get the app turned down for the Board store, or fail to install. **[BREAKS]** could break
play or lose a child's cat. **[CONTRADICTS]** the docs say something different from what we built.

I found nothing in the nine pages that is a stated rule for store review. The install page lists the install checks. The
rest are guides ("requirements and recommendations"). So "reject" below means a failed install check or a plain
requirement from a guide, not a known review rule. Whether Board Playground review exists for us at all is still the open
question in `2026-12-05-board-native-plan.md` (question 1).

---

## 1. Touch: [touch-input](https://docs.dev.board.fun/guides/touch-input)

**What Board asks.** Touch is a stream of contacts (finger or piece) with a stable contact id, position, phase and, for
pieces, orientation and a touched flag. On the web, check `Board.isOnDevice`, then `Board.input.subscribe`. Phases are
Began, Moved, Stationary, Ended and Canceled. When the pause screen opens, every contact is Canceled, so clean up per-contact
state. Web coordinates are display pixels, top-left origin, Y down (panel 1920x1080). Fingers are glyph id 0, pieces 1 and up.
Spawn a visual on Began, update on Moved, remove on Ended or Canceled.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| Guard with `Board.isOnDevice`, subscribe once | `startBoard` returns early off-device; one `Board.input.subscribe` (`src/board/boot.js`) | done | - |
| Clean up on Canceled | Bridge ends the finger as a `touchcancel` (`boot.js` `end`); `touchplay.js` listens for `touchcancel`; piece tracker drops a canceled piece (`pieces.js`) | done | - |
| The pause menu cancels contacts the page may never hear about | `stuck.js` ends fingers the page still holds when the feed shows an empty glass; `releaseAll` on Resume or a custom button | done | - |
| Fingers are glyph id 0, pieces 1+ (web) | `c.glyphId !== 0` skip in the bridge; `glyphId > 0` plus `type === Glyph` in `pieces.js` | done | - |
| Use pixels as given, Y down | Divides by `devicePixelRatio` to get CSS pixels (`boot.js` `toCss`). `AGENTS.md` says "Don't add coordinate transforms". On a 1920x1080 panel with a dpr of 1 this is a no-op, but if the WebView reports dpr above 1 the page is in CSS pixels and the divide is right. The trial log prints css size and dpr (`readout`) so this can be checked. | partly (check the log once) | S |
| Use enum values, not magic numbers | `pieces.js` hard-codes `GLYPH = 1`, `ENDED = 3`, `CANCELED = 4` so the file stays SDK-free. They match `types.d.ts` today. The enums are append-only, so this is safe, but it is a copy. | done (note) | S |
| Contact id is stable for the contact's life | Our notes say contact ids churn for pieces, so `pieces.js` keys by glyph id. Not wrong, but the page says contact id is stable. Fingers are keyed by contact id (`live` map), which matches. | done | - |
| `isTouched` tells a held piece from a resting one | Read into the toy (`touched`). Fingers are always touched and are skipped. | done | - |
| Filter by type | Fingers by `glyphId === 0`, pieces by type and id. Blobs ignored. | done | - |

**Contradicts:** nothing here. One thing to watch: the touch model. Without any model there is no input at all
(`build-and-deploy`, via the 2026-12-05 plan). We pack a model from the developer portal and keep it out of git (`board-model.tflite`
is gitignored, `scripts/packboard.mjs`). The SDK guide says "Don't bundle or fetch the touch model" in the app: we pass it to
`web-pack`, which is the intended route. Fine.

---

## 2. Piece interaction design: [piece-interaction-design](https://docs.dev.board.fun/guides/piece-interaction-design)

**What Board asks.** Pieces are the controller: place, lift, slide, rotate, twist, hold. "Tracking is fragile in motion", so
be forgiving. Sort pieces into Pawn, Action and Reaction. Use a 200 ms hold to confirm a placement; over 1.5 s feels stuck.
Confirm with sight and sound. Show a blocked target for a bad placement and do not auto-correct. Do not add your own
smoothing on top of the SDK's. Do not require two hands at once. Players sit on all sides. Test on hardware early.
The test: the game should be understandable with the screen removed.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| Pieces are the core input | We are finger-first. A piece is an optional "cat toy" (`pieces.js`, `docs/board/2026-12-06-full-screen-touch-ideas.md` 4.1). | **[CONTRADICTS]** in spirit (a deliberate choice; see below) | - |
| 200 ms hold to confirm a placement | `CONFIRM_MS = 200`, plus a 500 ms drop window for glyph flicker (`pieces.js`; on `board-touch-4`) | done (PR #261 branch; `pieces.js` is also on main) | - |
| Do not use glyph position or type to tell pieces apart; use glyph id | Toy needs no identity; keyed by glyph id | done | - |
| Forgiving thresholds | Tap radius raised to 24 px (`BOARD_TAP_PX`); toy halo wider than the plastic | done | - |
| No extra smoothing | I found no smoothing in `src/board/` | done | - |
| Confirm placement with visual and audible feedback | Halo (`.board-toy`) is visual. A sound plays for taps and pings (`sound` in `touchplay.js`). Whether placing the toy plays a sound is not clear from the code. | partly | S |
| Invalid placement: show why, do not auto-correct | Unreachable tap gets a faint ring and the cat does not move (`.board-ring-no`). No spoken or written reason. | done (ring only) | - |
| Do not require two hands at once | Camera and zoom need two fingers (`touchplay.js`). Walking needs one. Camera is optional. | partly | - (accept) |
| Players sit on all sides; rotate UI per player | "Turn the screen around" turns the whole page 180 degrees (`html.flipped`, `pagePoint`). `board-touch-4` adds a mirrored edge tray for the far side (PR #261). `board-two-kids-design` adds a helper finger (#286). | partly (PR) | M |
| Use sound generously | Chime on ring and volume sliders. Not audited beyond that. | partly | S |
| Test on hardware early | Trial runs on a real console; piece toy is unit-tested only. The 2026-12-06 pieces work has not been tried with a real piece yet (guess: the docs say simulators do not show the feel). | partly | S |
| Strata blocks never report touched | n/a: we do not use Strata. Our toy works whether or not a piece reports touched. | not applicable | - |

**The one real tension.** Board's core premise is that physical pieces are the game. Ours is a 3D third-person walk, played by
a finger. The docs do not say that a finger-led game is refused. The page's own "remove the screen" test does not suit us.
It is a design position, not a bug: say so out loud if we ever submit to Board Playground. The earlier plan already says
pieces are optional.

---

## 3. Profile switcher: [profile-switcher](https://docs.dev.board.fun/guides/profile-switcher)

**What Board asks.** The switcher is an OS button in the top-left corner. The game only shows or hides it. Show it at natural
stopping points (menu, lobby, between rounds). Hide it in play, cutscenes, modal flows and loading screens. After a switch,
player-scoped state (saves, preferences, avatars) is stale: re-query. On the web there is no players-changed event: re-read
after a roster flow or when the game regains focus. Web calls throw off-device.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| Show at stopping points, hide in play and loading | Shown only while `#homebase` is visible, hidden otherwise; checked every 2 s (`boot.js` `boardProfiles`) | done | - |
| Use `Board.application.*`, not the deprecated `Board.session.*` variants | `Board.application.showProfileSwitcher()` | done | - |
| Guard off-device; calls can throw | Whole `startBoard` is gated; the call sits in a `try` | done | - |
| Track visibility yourself (no getter) | `switcher` variable in `boardProfiles` | done | - |
| Re-query after a switch | Polls `getActiveProfile()` every 2 s on the home screen, then reloads into that profile's cat | done | - |
| Re-read on focus or visibility | Missing on `main`. `board-profiles` adds `focus` and `visibilitychange` listeners (PR #273) | partly (PR) | S |
| Make the switcher visible to players so they know it is there | Home screen only; `board.css` keeps a gap for it. No hint tells a child what it is. | partly | S |
| Do not clash with the OS corner | Back buttons moved 230 px right while it shows (`html.board-switcher`) | done | - |
| A guest or missing profile | The save page says a missing profile becomes a Guest with a fresh player id. Our `decide()` adds a new cat for any profile id it has not seen, until `MAX_PLAYERS`. If a Guest gets a new id each launch, every launch could add a cat. **[BREAKS] if so**; I did not test it. | missing (unverified risk) | M |

---

## 4. Pause menu: [pause-menu](https://docs.dev.board.fun/guides/pause-menu)

**What Board asks.** BoardOS owns the menu. The game registers a context (title, optional save option, custom buttons,
audio sliders) before the player can pause: without one the tap does nothing. The OS does not pause your loop and never
saves for you. Your job: pause gameplay while the overlay is open, resume on Resume, save on Exit & Save, quit through the SDK,
apply returned audio values (first, in the handler). Limits: button id 64 chars, label 128, rows of two, five icons. Cover all
standard actions even as no-ops. If saving fails on quit, log and quit anyway: "Don't trap the player." Pause the game with
lifecycle hooks (`visibilitychange`), not with the result, which only fires on dismissal.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| Register a context early | `Board.pause.setContext` runs in `startBoard`, right after the home screen starts | done | - |
| Title | `gameName: 'Whisker Walk'` | done | - |
| Custom buttons within limits | "Turn the screen around" (`circulararrow`), "Joystick or finger"; ids and titles are far under 64 and 128 | done | - |
| Icon fits the job | "Joystick or finger" and (PR) "Home" and "Photo mode" use no icon. The docs suggest `doorwitharrow` for leave or exit. | partly | S |
| Audio sliders 0-100, ids under 64 | "Sounds" and "Music" tied to the game's volumes (`menu.js`) | done | - |
| Apply audio first, on every dismissal | `applyTracks` runs before the action branches (`boot.js`) | done | - |
| Live slider updates use `updateContext`, not a full `setContext` | `updateContext({ audioTracks })` every 2 s when the home Settings sliders change | done | - |
| Handle all standard actions | resume, quit, save_and_quit, custom_button all handled; the string literals match the docs' web strings | done | - |
| Save before quit; do not trap the player if saving fails | `saves.then(flush).catch().finally(quit)`. A failed save does not stop the quit, **but a save that never settles would**: there is no timeout. Board's own save call has no stated timeout. | partly | S |
| Offer "Exit & Save" | `offerSaveOption: false` on `main` (Quit saves first anyway). `board-profiles` turns it on (PR #273). Not required. | partly (PR) | S |
| Pause gameplay while the overlay is up | **Missing.** The code only releases held fingers when the menu closes (`stuck.releaseAll`, `play.reset`). Nothing stops the walk, the timers or the sound while the menu is open. The page says the OS "does not pause your game loop". `stuck.js` logs `visibilitychange`, `blur` and `pagehide` only "to learn it". We have not confirmed that the page is hidden when the menu opens. | **[BREAKS]** (a cat can wander, a fight or a job timer can run behind the menu; the child cannot see it) | S to M |
| Quit through the SDK, never `window.close()` | `Board.application.quit()` | done | - |
| Omit empty keys in the context (`AGENTS.md`) | We spread `audioTracks` only if settings exist. Buttons and strings are always set. | done | - |
| Clear the context when leaving gameplay | Never cleared; one context for the whole app. Fine: the menu is useful everywhere. | not applicable | - |
| Use the named string values, not guesses | Uses `'resume'`, `'quit'`, `'save_and_quit'`, `'custom_button'` | done | - |

---

## 5. Save games: [save-games](https://docs.dev.board.fun/guides/save-games)

**What Board asks.** A save is an opaque byte blob plus metadata, linked to the session's players when created. Loading a save
replaces the session roster to match it (a missing profile becomes a Guest with a fresh player id). There is no delete: the OS
deletes a save once no players remain, "silent and final". Put a schema version in every payload and stamp the game version on
each write. Only one save operation in flight at a time. Create once, then update; do not duplicate. Read the storage limits at
runtime (defaults 16 MB a save, 64 MB an app, 100-character description) and check size before saving. List returns metadata
sorted newest first. You get one window to persist before the app ends, and the OS can cut power with no warning, so save at
checkpoints.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| Schema version in the payload | `FORMAT = 1`; `restoreInto` refuses another format (`src/board/save.js`) | done | - |
| Game version stamped | `version: BUILD_STAMP` cut to 32 chars | done | - |
| One operation at a time | Writes chained on a `busy` promise | done | - |
| Create first, then update; track the id | `create` once, then `update(current.id, ...)`; re-finds the newest on failure | done | - |
| Played time in the right unit | Web wants milliseconds; we pass `before + (clock() - started)` in ms | done | - |
| Description within the limit | `'Whisker Walk'` (12 chars) | done | - |
| **Read the limits at runtime and check payload size before saving** | **Missing.** No call to `getMaxDataSize`, `getMaxAppStorageSize` or `getAppStorageInfo` anywhere. The blob holds every player's cat and the **photo album** (`whisker-walk-album`). Six cats with photos could pass 16 MB (guess: I did not measure a real album). A failed save only logs and retries every 5 s forever. | **[BREAKS]** (saves would silently stop for a child with many photos) | S to M |
| Save at checkpoints, not on exit only | Quiet-period flush (5 s after the last write), on hide and on Quit | done | - |
| Flush when the page goes away | Hooks `visibilitychange` (hidden). Not `pagehide`. | partly | S |
| **Do not mirror transient keys** | `whisker-walk-resume` is written every 5 s of walking (`walkframe.js`) and is not in the mirror's skip list (`DEVICE_ONLY`). So during a walk the mirror is marked dirty every 5 s, which is the same as its 5 s quiet window: either it never flushes mid-walk, or it uploads the whole save, photos included, every 5 s (guess; not measured). A restore would also bring back a stale half-walk. | **[BREAKS]** (load or lost play-time) | S |
| Handle the roster change after a load | A restore reads the newest save and reloads. We never read the players back. Board may change the session roster to the save's players and turn missing ones into Guests (the page's own warning). Our profile map (`whisker-walk-board-profiles`) is keyed by the old profile ids. After a reinstall plus a profile mismatch, the first profile could be treated as "new" and given an empty cat instead of the restored one (guess, from `decide()`). | partly | M |
| A save's players decide who sees it | `Board.save.list()` may be tied to the active profile (page says Unity and Web can filter). We take the newest save with our name and never filter. One save holds every child's cat. If a child's profile is removed from the Board, and it was the last player in our save, **the OS deletes the save, silently.** | **[BREAKS]** (a family reset or profile clean-up could erase the only backup) | M |
| Warn before removing the last player | n/a: we never call `removePlayersFromSave` | not applicable | - |
| One save versus many | We keep one save for the app. The page's model is one save per game session or world, with a cover image. Cover images cannot be written from the web SDK yet. | not applicable | - |
| Show friendly message if too large | Missing (same as the limits row) | missing | S |

---

## 6. Avatars: [avatars](https://docs.dev.board.fun/guides/avatars)

**What Board asks.** Avatars belong to the OS. You never store or upload art. Ask for a player's image and render it; id 0 is
the default and always works. Loading is async; the SDK caches. On the web: `Board.avatar.forPlayer(player)` gives a PNG data
URI; there is no players-changed event, so re-read after roster flows. `clearCache()` is only for a forced refresh.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| Use the OS avatar, never our own copy | Not used on `main`. `board-profiles` adds a small round badge beside the cat's name on the home screen, set only as an `<img src>` and only if the string starts `data:image/png;base64,` (PR #273) | missing on main (PR) | S |
| Handle a missing or failed load | `.catch` leaves no badge | done in PR | - |
| Default avatar (id 0) as a placeholder | Not used. No profile means no badge. | missing | S |
| Re-read after roster change | The profile poll and focus listener refresh it (PR) | partly (PR) | - |

Safe by our own rule: the picture is never put into HTML as markup (`CLAUDE.md`, htmlsink rules).

---

## 7. App lifecycle: [app-lifecycle](https://docs.dev.board.fun/guides/app-lifecycle)

**What Board asks.** There are **no SDK lifecycle events**. Foreground and background come from the engine; on the web, use
`visibilitychange` and `document.hidden` (also `pagehide` and `pageshow`). The app goes to the background when the pause
overlay or profile switcher is up. Pause on loss of foreground, resume on return. Every active contact is Canceled when the
app leaves the foreground. Register the pause context at start-up. Quit through the SDK. "Board is wall-powered and has no
graceful shutdown": the OS can end the app without warning, so save at checkpoints. Off-device, web calls throw, so branch on
`Board.isOnDevice`.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| Gate on `Board.isOnDevice` | Yes, and `areServicesReady()` before saving (waits up to 15 s) | done | - |
| Pause context at start-up | Yes | done | - |
| Pause gameplay on loss of foreground | **Missing in the Board layer.** The general game does react to a hidden page: a fight is aborted, the purr stops, a walk-resume note is written (`src/boot/pagelife.js`). The render loop is not stopped and no clock is paused on hide (grep: no pause on `document.hidden` in the frame loop). Whether Board hides the page for the menu is unknown; the logging in `stuck.js` is there to find out. | **[BREAKS]** (same finding as the pause menu) | S to M |
| Handle Canceled contacts | Done (see section 1) | done | - |
| Quit with `Board.application.quit()` | Done | done | - |
| Power can go with no warning: save at checkpoints | Debounced mirror plus the game's own writes. Weak spots: the resume note defeats the debounce (see section 5), and no flush on `pagehide`. | partly | S |
| `pagehide` and `pageshow` | Logged only; the mirror flushes on `visibilitychange` only | partly | S |
| Do not use `window.close()` | Not used | done | - |
| Minimum OS version | `AGENTS.md` says OS 1.10.0 or newer; check with `board-connect capabilities`. Our docs do not mention this. | missing (doc only) | S |
| Never gate on version numbers | `Board.sdkVersion` is only logged | done | - |

---

## 8. Board Connect: [board-connect](https://docs.dev.board.fun/tools/board-connect)

**What Board asks.** Install, launch and inspect apps over the local network. Pair once (`board-connect pair`, approve on
the Board). `board-connect install ./dist/X.webapp.zip --launch`. Logs: `logs <id>` with `--tag`, `--level`, `--follow`.
`--follow` does not stream live for web apps. `cleanup` removes all dev-managed apps. `version` is the Board OS, `--version`
is the CLI. Same network only. macOS: use the `curl` installer to avoid Gatekeeper.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| Deploy as a `.webapp.zip` | `npm run pack:board` (`scripts/packboard.mjs`) calls `web-pack`; installed with `board-connect install ... --launch` (comment at top of the script) | done | - |
| Read logs with `board-connect logs <appId>` | `boot.js` prints a `[board]` readout, perf rows and touch-path notes for this | done | - |
| `logs --follow` is a one-shot for web apps | Our perf mirror prints a row every 10 s, which works with repeated `logs` calls. Our notes should not promise a live stream. | partly (doc) | S |
| Same-network only | n/a (home Wi-Fi). Note for the build box: the mini and the laptop must be on the same network as the Board. | not applicable | - |
| `cleanup` is destructive | We do not call it. Worth a line in `docs/board/` so no session runs it on the family's console. | missing (doc) | S |
| Screenshots with `board-connect screenshot` | Not used in our notes | not applicable | - |

I found no Board Connect run-book in `docs/` outside the two Board notes. A short one would help (pair, install, logs,
screenshot, the `cleanup` warning).

---

## 9. Install errors: [install-errors](https://docs.dev.board.fun/tools/install-errors)

**What Board asks.** Web bundles must reference `@board.fun/web-sdk`, include `harness-config.json` (made by the packer) with a
canonical-UUID `appId`, include every entry file it names, and be one kind of bundle only (not APK and web at once). Pack with
the Board packer rather than zipping by hand. APKs have extra rules (SDK library, no forbidden permissions, arm64): not ours.
Errors: `no_sdk`, `missing_config`, `missing_entry`, `invalid_app_id`, `invalid_bundle`, `webapp_install_failed`,
`browser_unavailable`, `unrecognized_bundle`, `ambiguous_bundle`, `incomplete_transfer`, `internal`.

| Requirement or recommendation | What we do (file or PR) | Status | Fix |
|---|---|---|---|
| References the Board SDK | `src/board/boot.js` imports `@board.fun/web-sdk`; loaded by dynamic import in Board mode only (`main.js`). The bundle installs today. Risk: a future build change that tree-shakes it out would give `no_sdk`. No test pins it. | partly (works; no guard) | S |
| `harness-config.json` and a UUID `appId` | Made by `web-pack`; the app id is a UUID in `board.config.json` | done | - |
| Pack with the packer, not by hand | `scripts/packboard.mjs` runs `web-pack`. The page names the tool `board-pack`; the installed package is `@board.fun/web-pack` with the command `web-pack`. Names differ; the tool works. Check the page is current if an install ever says `missing_config`. | done | - |
| Complete entry file, relative paths | Vite builds with a relative base for the Board modes (`AGENTS.md` asks for `base: './'`). The trial installs and runs. Not pinned by a test (guess). | done (unpinned) | S |
| One bundle kind only | Web zip only | done | - |
| Touch model bundled | `packboard.mjs` refuses to pack without `board-model.tflite` | done | - |
| Same `appId` for the plain and family builds | Both use `board.config.json`, so one replaces the other and they share Board saves (comment in `packboard.mjs`). Wanted, but see "a family build installed over the public build keeps the same saves". | done | - |
| Public build carries the cloud settings | Added by `board-cloud` (#237): `packboard.mjs` refuses a public Board build with no cloud origin. | partly (PR) | - |
| Retry once on `webapp_install_failed`, reboot on `browser_unavailable` | Not in our notes | missing (doc) | S |
| Keep the exact `[code] message` line when asking for help | Not in our notes | missing (doc) | S |

**[REJECT] check:** none of the install checks fails today. The install works on the family console. If a build ever fails
install, the list above is the first place to look.

---

## What could get us rejected or break for players

Ranked by how much a child would feel it.

1. **[BREAKS] No pause while the system menu is open** (sections 4 and 7). The OS does not stop our loop. We stop held
   fingers but not the world. Fix: on `visibilitychange` hidden (and on `focus`/`blur`, whichever the log shows Board
   sends) stop the frame loop, the game clock and audio; start them on return. Then check on the console that the menu
   really hides the page.
2. **[BREAKS] The resume note is mirrored** (section 5). `whisker-walk-resume` rewrites every 5 s mid-walk and the mirror
   waits 5 s of quiet. It should be device-only. One line in `DEVICE_ONLY` in `src/board/save.js`, plus a test.
3. **[BREAKS] No size check on the Board save** (section 5). Photos plus up to six cats in one blob, no read of
   `getMaxDataSize`, and a failing save retries forever in silence. Measure a real album; read the limit; warn the grown-up.
4. **[BREAKS] A save with no players left is deleted by the OS** (section 5). One save holds every child's cat and is tied to
   whichever profiles were active when it was created. If those profiles go, the backup goes with no warning. Needs a
   design decision, and the owner's ask-first rule covers any change to what the save holds.
5. **[BREAKS] Guest profiles may add a cat each launch** (section 3). Unverified. Test with a Guest on the console.
6. Quit can hang if the save never settles (section 4): add a short timeout so the child is never trapped.

I found no hard rejection risk: no failed install check, no forbidden call. The docs do not describe a store review at all.

---

## Where our build disagrees with the docs

- **Pieces are the controller; ours is a finger.** A design choice. See section 2.
- **Pause the game while the overlay is open.** We do not (section 4).
- **Check the storage limits before saving.** We do not (section 5).
- **Hide the switcher in modal flows and loading.** We do, but we also keep it on the home screen's sheets (Change place,
  Settings), which are not "stopping points" in the page's sense. Fine in practice.
- **Per-player UI.** The page says rotate UI per player. We rotate the whole screen, or (PR #261) mirror a tray.
- **"Unity has no on-device gate"** and similar notes do not apply to a web build.

---

## Ranked fixes

| # | Fix | Size | Why now |
|---|---|---|---|
| 1 | Pause the world, clock and sound when the page is hidden or the menu opens; confirm what Board sends | S to M | Players see it every time they open the menu |
| 2 | Add `whisker-walk-resume` to `DEVICE_ONLY` in `save.js` (and a test) | S | Cheap; stops a 5 s upload loop and a stale restore |
| 3 | Read `getMaxDataSize` / `getAppStorageInfo`; check blob size; log and show a calm message; consider dropping old photos from the mirror first | S to M | Silent save failure loses cats |
| 4 | Timeout on the Quit save so a stuck save cannot trap the child | S | The page says never trap the player |
| 5 | Decide how the save relates to profiles: what happens when a profile is removed or a Guest plays, and what a restore does to the profile map | M | Owner decision first (the saved-game rule) |
| 6 | Also flush the mirror on `pagehide`; merge the profile re-read on focus (PR #273) | S | Power can go at any time |
| 7 | Merge the avatar badge and the Home, Photo mode and Exit & Save buttons (PR #273), with a `doorwitharrow` icon for Home | S | Already built |
| 8 | A test that the Board bundle references `@board.fun/web-sdk` and has relative asset paths | S | Guards `no_sdk` |
| 9 | A short Board Connect and install-errors run-book in `docs/board/` (pair, install, logs, screenshot, never `cleanup` on the family console, the OS 1.10.0 minimum) | S | The docs gap is ours |
| 10 | Placement sound for the toy; a visible hint for the profile switcher | S | Polish from the design page |
