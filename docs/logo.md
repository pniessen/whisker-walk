# The logo

The game is called **Whisker Walk** (no "2"; the owner, 2026-12-10). The logo is "Peekaboo": the cream tabby peeks over
the name, both paws hooked over the letters. The browser tab shows her plain face (from the "Cat in the A" design).

## Which file is used where

The sources are in `design/logo/svg/` (`1-peekaboo/`, and the two icons of `4-cat-in-the-a/`). Everything the game ships
is written from them by `node scripts/make-icons.mjs`; do not edit those files by hand.

| Shipped file | Made from | Used by |
|---|---|---|
| `public/logo-header.svg` | `1-peekaboo/header-navy.svg`, without its navy backing | The start screen's heading (`src/ui/homerender.js`) |
| `public/favicon.svg`, `public/favicon-32.png` | `4-cat-in-the-a/icon-small.svg` | The browser tab (`index.html`) |
| `public/icon.svg`, `icon-192.png`, `icon-512.png` | `1-peekaboo/icon-512.svg` | The web manifest, `apple-touch-icon`, the Board pack |
| `public/icon-maskable-512.png` | the same, square, shrunk into the safe zone, the ledge running to the edges | The web manifest (Android) |
| `ios/AppIcon.svg`, `.../AppIcon-1024.png` | the same, square with no rounded corners (iOS rounds them) | The iPhone and iPad app |

There is no Android project in the repository. The other files in `design/logo/svg/` (lockups, white versions, the splash
mock) are kept for later use. The loading screen (`?splash=flat`) does not use these files: its lockup is inline markup
in `index.html`, printed by `node design/logo/src/stage.mjs` from the shapes in `design/logo/src/parts.mjs`.

## Changing the drawing

The SVGs are written by a generator, `design/logo/src/build.mjs`, which lives on the branch `logo-options` with the other
four designs. To redraw:

1. Check out `logo-options`, edit `design/logo/src/parts.mjs` or `build.mjs`, run `node design/logo/src/build.mjs`.
2. Bring the changed files under `design/logo/svg/1-peekaboo/` (and the two `4-cat-in-the-a` icons) to your branch:
   `git checkout <that branch or commit> -- design/logo/svg/1-peekaboo`.
3. Run `node scripts/make-icons.mjs`, look at the results, and commit.
