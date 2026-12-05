# The private family edition

The family edition is a separate build of the game (`npm run build:family`, `dist-family/`; design in
`docs/superpowers/specs/2026-11-22-family-home-design.md`). Its one extra place, the family's own house, is personal, so it
is **not in this repository**: it lives in a private repository mounted here as a git submodule at `src/family/private`.

- **A public checkout or CI** never fetches the submodule. `src/family/index.js` finds the private plan through Vite's glob
  import when the folder is there and builds the public one-room placeholder (`src/family/placeholderplan.js`) when it is not,
  so `npm run build:family` and `test/privateedition.test.js` work either way. The public build never contains the family
  place at all (the `__PRIVATE_FAMILY__` flag, the exclusion test and the deploy guard).
- **To work on the house**, on a machine with access to the private repository:
  `git submodule update --init src/family/private`. Its own tests are in `src/family/private/test` and run with the rest
  (`npx vitest run src/family/private/test`); `tsc` and `eslint` skip them as they skip `test/`. Its picture page is
  `src/family/private/tools/verify-family.html` (see its header).
- **The build box** (`scripts/remote-run.sh`) sends only this repository, so the private tests do not run there; run them
  locally.
- **Commit** a change to the house in the submodule (and push it to the private repository), then commit the submodule's
  new pointer here. The pointer and `.gitmodules` are the only trace of it in this repository; never copy its files, its
  numbers, pictures or anything personal into this one. `scripts/privacy-scan.mjs` checks tracked files and commit messages.

The house engine's options the family plan uses (stacked floors, its own lawn and look, one section per window, a dress hook)
are generic and live here, in `src/world/house*.js`, `src/world/houseplanextras.js` and `src/ground.js`; the Old House sets
none of them.
