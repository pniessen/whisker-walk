# Review: does the loading-screen design match the splash code? (2026-12-18)

Spec: `docs/superpowers/specs/2026-12-09-loading-screen-design.md`. Docs only; no code, look or save change. Checked against `main` at c5495ea0d.

## Decisions by the owner

| Decision (spec line) | What the code does | Where | Verdict |
|---|---|---|---|
| The logo shows (l. 7) | The static logo markup stays in index.html; the drawn stage carries its own copy of the tile and word, and the 3-D cat is drawn on a transparent canvas over it. | `index.html:28-60`, `index.html:65-99`, `src/splash/render3d.js:1-6` | kept |
| Full show on every launch, about 4 s (l. 8) | Drawn: `SHOW_MS` 4000. 3-D: walk 1 s plus ending 3 s = 4 s. Reduced motion: 1 s. The core also waits for the page to load, and caps the show at 12 s. | `src/splash/flat.js:12-13`, `src/splash/splash3dposes.js:18-20`, `src/splash/show.js:14` | kept |
| A tap anywhere skips it (l. 8) | `pointerdown` on the splash, and any key (capture phase), skips. The rest of that touch or key is swallowed so it never reaches the home screen. This is an addition: the spec only said "tap". | `src/splash/show.js:51-52, 56-57`, `src/splash/swallow.js:16, 38` | kept (key skip and swallow added) |
| The player's own cat; a new device shows the logo's cream cat (l. 9) | `coatFromState` returns `LOGO_COAT` when no cat is equipped. Otherwise it gives the five colours, and `installSplashCoat` rewrites them after every save. | `src/splash/coatof.js:19-20`, `src/splash/store.js:10`, `src/progression.js:59` | kept |
| Four endings take turns, one per launch (l. 10) | Five endings, not four. The mouse chase was added by the owner on 2026-12-10 (spec l. 12). `followingEnding` wraps 5 to 1. A skipped show still counts; a reduced-motion launch takes no turn. Both renderers play all five (sit and wave, bat the letter, nap in the bed, butterfly, mouse). | `src/splash/store.js:8, 20`, `src/splash/show.js:59-61`, `src/splash/splash3dposes.js:15`, `src/splash/splashbutterfly.js`, `src/splash/splashmouse.js`, `src/splash/splashbed.js` | changed (4 became 5, as the spec's own l. 12 says) |
| Both a Drawn and a 3-D version (l. 13) | Both are built. The 3-D one reuses the drawn logo and falls back to Drawn for one launch when its code is not ready in 1.5 s or WebGL is missing. | `src/splash/flat.js`, `src/splash/render3d.js`, `src/splash/boot.js:12, 39-48` | kept |
| Which one plays by default (l. 20, "default stays today's splash"; l. 58, "not on for anyone until they choose") | Reversed by #1514. `wantedStyle` returns the forced `?splash=`, else the stored choice, else `'3d'`. `?splash=off` or `plain` gives the old splash. index.html's boot script mirrors the same order. | `src/splash/store.js:33-37`, `index.html:378-383` | changed (3-D is now the default) |
| The Settings choice (l. 57) | Settings, "Loading screen": Drawn / 3D, kept in `ww.splash.style` by `chooseSplash` and not in the save. While nothing is chosen the row shows "Choose…" (the spec says it shows Drawn, which is out of date). | `src/ui/homesettingsview.js:60, 97`, `src/ui/homesettingsclick.js:209`, `src/splash/store.js:40-47` | kept (row wording changed) |

## HQ's calls worth a line

| Call | Verdict |
|---|---|
| `ww.splash` = { next, style, coat }, with `next` 1-4 (l. 16) | changed: `next` is 1 to 5 (`store.js:8, 23-25`). The coat also takes the optional `patch2` and six patterns (`store.js:13-14, 49-58`). Still outside the save and the sanitizer. |
| Reduced motion: the cat sits for about 1 s (l. 18) | kept (`flat.js:58-62`, `splash3d.js:206`, `show.js:30`). The Settings switch is read raw from `whisker-walk-settings`. |
| iOS: the show starts after the native cover lifts (l. 22) | kept: `COVER_FADE_MS` 450 (`boot.js:11, 52`). |
| The three missing motions are built as poses local to the splash (l. 21) | kept (`src/splash/splash3dposes.js`). |

## Not in the spec, but in the code

- A kitten trots in behind the cat in both renderers (`src/splash/splash3dkitten.js`, kitten layer in `flat.js` / `flatkitten.css`). No decision line covers it.
- `?splash=off|plain` is a fourth value of the switch (spec says `flat` and `3d` only).

## Stale comments in code (not edited here, this is a docs-only PR)

- `src/splash/show.js:5` says `ending: 1-4`; it is 1-5.
- `src/splash/store.js:3` says `style` is "the renderer that played last"; it is the player's Settings choice, and a show never writes it.
- `src/splash/show.js:3` says "(flat.js now, the 3-D one later)".

## editions.json

Lines 54 (`loading-screen-flat`), 57 (`loading-screen-choice`) and 58 (`splash-3d`) all say 3-D is the default, with `?splash=off` for the old splash. That matches `store.js:33-37`. No line is plainly false, so none was changed. One small gap: `loading-screen-flat`'s `desc` still calls itself "flat drawn", which is fine, since it is the Drawn option.

## Tests that cover it

`test/splash.test.js`, `splashshow.test.js`, `splashchoice.test.js`, `splashwiring.test.js`, `splash3d.test.js`, `splash3dkitten.test.js`, `splashwave.test.js`, `boardsplash.test.js`.

## Bottom line

The design held. Two things changed on purpose (four endings became five; 3-D became the default). The spec's "As built" text still describes the old default and has been marked in its new status block. Nothing is left unbuilt.
