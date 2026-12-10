# Contributing

Whisker Walk is a plain-JavaScript three.js game, deployed to GitHub Pages.

## Setup

    nvm use          # Node version comes from .nvmrc (mise.toml also pins it)
    npm ci
    npm run dev      # then open the printed localhost URL

## Scripts

From package.json:

- `npm run dev`, `build`, `preview`: Vite dev server, production build, preview.
- `npm run build:ios`, `build:family`, `preview:family`: iOS and family-edition builds.
- `npm test`: full vitest run. `npm run test:quick` sets `WW_TEST_QUICK=1` for a faster pass.
- `scripts/remote-run.sh -- <command>`: runs a command (a full suite, a build) on the build box, the M2 Pro Mac mini, against this checkout. See `docs/build-box.md`.
- `scripts/balanced-run.sh <command>`: runs a heavy command where there is room, so the laptop and the Mac mini are both used fully: a test run goes to whichever Mac is less busy per core, a build stays on the laptop. `node scripts/macs.mjs` shows both. See `docs/build-box.md`.
  `npm run test:watch` watches; `npm run test:pins` runs the budget and layout pin tests.
- `npm run typecheck`: type-check ratchet (see below).
- `npm run typecheck:nia`: the same ratchet for noImplicitAny (see below).
- `npm run lint`: ESLint over `src`.
- `npm run anycheck`: `any` ratchet (see below).
- `npm run headroom`: after a build, how much room each size ceiling has left.
- `npm run smoke`: post-deploy smoke check.
- `npm run series:init`, `series:code`, `series:seal`: series tooling (`scripts/series.mjs`).
- `npm run ios:refresh`, `ios:schedule`: renew the iOS app install (see `ios/README.md`).

Before opening a PR, run test, typecheck, typecheck:nia, lint, anycheck and build. Adding a world? See `docs/new-world.md`.
Never skip, disable or weaken a test to get green; the one exception is a test-diet PR (`docs/test-diet.md`), which also runs `node scripts/testdiet.mjs --check`.
New beauty passes add rows to the area's `*.contract.test.js`, not a new test file.

## Formatting

Prettier is enforced on changed files only; the existing code is not reformatted. `npm run format` fixes the files you changed
against `origin/main`, `npm run format:check` verifies them (`--base <ref>` picks another base). See `docs/formatting.md`.

## Ratchets

The ratchets only allow numbers to go down.

- **Type check** (`npm run typecheck`): `jsconfig.json` turns on checkJs (not strict).
  `scripts/typecheck-baseline.json` maps each file to its current error count. A file
  with more errors than its baseline fails; a file absent from the baseline counts as 0.
  After fixing errors, run `npm run typecheck -- --write` and commit the lower numbers.
- **noImplicitAny** (`npm run typecheck:nia`): fails when a file has more noImplicitAny errors than
  `scripts/typecheck-nia-baseline.json`. The fix is one-line JSDoc types; re-record with
  `npm run typecheck:nia -- --write` only after the count went down.
- **`any` count** (`npm run anycheck`): counts `any` in JSDoc types in `src/` and in
  `.d.ts` files against `scripts/any-baseline.json`, in total and per file. Replace `any`
  with real types, then run `npm run anycheck -- --write` to record the lower count.

Never raise a baseline to make a check pass. Fix the code instead. See
`docs/typing-plan.md` for the rollout.

## Tests that read source text

Some tests read source files as text and match on them, so added type comments can break
those pins. `test/helpers/readsrc.js` exports `readSource()`, which neutralises single-line
JSDoc annotation comments before the test sees the text. Use it for new text-reading tests
rather than raw regexes.

## Privacy

**Never write the children's ages, grades or names into the repo** (it is public): say "two children" or "a young reader". `test/noages.scan.test.js` fails on them.

## Size ceilings

`npm run build` runs `scripts/buildjson.mjs` as a postbuild step. It fails the build if
start-up (the entry plus its static imports) or any place's own download grows past its
ceiling. Run `npm run headroom` to see the room left. Raising a ceiling is the owner's
decision.

## Where things are

- `docs/`: design notes, setup guides, SQL for Supabase, handoff and review docs.
- `ios/`: the iPhone/iPad home-screen app; `ios/README.md` has the details.
- `src/`, `test/`, `scripts/`: game code, tests, tooling.

## The feature list (editions)

Every player-facing feature, place and `?switch` has one line in `features/editions.json` saying, for each edition (web, ios, android, board, family, swift), whether it is on, off, behind a switch, not applicable, a deliberate difference (with a reason) or missing. `test/editions.test.js` fails when a switch or setting in `src/` has no entry (the top of that test shows how to add one). `npm run editions` prints the gaps; `npm run editions -- --md` regenerates `docs/editions.md`.
