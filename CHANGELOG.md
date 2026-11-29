# Changelog

All notable changes to Whisker Walk. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Release tags are calendar versions (`v2026.11.29`); see `docs/RELEASING.md`. A tagged release's section is
copied into its draft GitHub release by `.github/workflows/release.yml`, so each heading is `## [YYYY.MM.DD] - date`.

## [Unreleased]

Engineering work of 2026-11-28 and 2026-11-29. Almost all of it is tooling and guard rails; the two player-visible
changes are marked **Changed** and **Fixed**.

### Changed

- **Reef weather schedule shifts.** `weatherOf` in `src/world/reefbeauty6.js` called `hash01(block, 1, SALT)` but
  `hash01` takes `(n, salt)`, so the salt was always the literal 1. It now uses the file's own salted helper. Which
  3-hour blocks are stormy or showery changes; the mix (storm 12%, rain 38%) does not. The Reef's weather will not
  match what it was before this release.
- A pet name read back from a save or a cloud copy now loses HTML-significant characters (`< > & " ' `` ` `` / \`)
  before the 16-character cap. Names typed in (letters, spaces, hyphens) come back unchanged, and other harmless
  legacy names (accents, digits) are kept.

### Added
- CLAUDE.md: the rules for AI sessions (the gates and how to fix each, security and Supabase rules, and the owner's merge policy: an AI session may merge its own green pull requests and Dependabot's, tells the owner afterwards, reverts a merge that breaks the deploy, and asks first only for four rare things: the live database or saved-game format, secrets, privacy wording and `three` updates); test/claudemd.test.js keeps it accurate.
- Checks on pull requests (.github/workflows/ci.yml): the same static checks, sharded test suite and build as the deploy workflow, run before a merge, with no secrets and no deploy; test/ciworkflow.test.js keeps it in step with deploy.yml.
- Recovery plan (docs/RECOVERY.md): what is lost if what, the Supabase Pro backups to confirm, an encrypted offline dump script (scripts/backup-cloud.sh) that refuses to write inside the public repo, a rebuild-from-migrations path and a restore drill. Corrected the live function count in supabase/README.md (35, not 36).
- Security tooling: CodeQL code scanning (.github/workflows/codeql.yml), .github/SECURITY.md for private reports, and docs/security-settings.md listing the repository settings only the owner can switch on (secret scanning with push protection, Dependabot alerts, branch protection).
- Seven stricter type checks on at no cost (alwaysStrict, strictBindCallApply, useUnknownInCatchVariables, noFallthroughCasesInSwitch, noImplicitReturns, noImplicitThis, strictFunctionTypes); docs/strictness-plan.md has the plan for strictNullChecks and noImplicitAny.

- **Type-check ratchet** (`npm run typecheck`, `jsconfig.json` with `checkJs`, `scripts/typecheck-baseline.json`):
  a file fails only if it gets more errors than its baseline. Errors went from 2,301 in 373 files to 190 in 54 files
  (the committed baseline) through JSDoc casts, global DOM/three/vite declarations, and real types in
  `src/types/save.d.ts` and `src/types/net.d.ts` for the save, rules and net modules. Plan: `docs/typing-plan.md`.
- **ESLint** (`npm run lint`, `eslint.config.js`): real-bug rules plus bans on HTML sinks (`document.write`, `eval`,
  `new Function`, `innerHTML +=`, non-literal `insertAdjacentHTML`, `href`/`src`/`on*` assignment).
- **`{any}` ratchet** (`npm run anycheck`, `scripts/anyratchet.mjs`, `scripts/any-baseline.json`): fails if the count of
  `{any}` annotations in `src/`, or in any one file, goes up.
- **Content-Security-Policy** as a `<meta>` in `index.html` (GitHub Pages cannot send headers). `vite.config.js`
  re-computes the inline boot script's hash and adds the Supabase origin (`https` and `wss`) at build time; the iOS
  build also allows `whiskerwalk://app`. The four inline `onerror=` handlers were replaced. See `docs/csp.md`.
- **HTML-escaping audit and check:** `docs/security-audit.md`, an AST scan over every `src/**/*.js`
  (`test/htmlsink.scan.test.js`, allowlist in `test/htmlsink.allow.json`) and the lint bans. See `docs/htmlsink-check.md`.
- **Supabase SQL as ordered migrations** (`supabase/migrations/0001` to `0008`, with `supabase/README.md` and
  `test/supabase-schema.test.js` checking schema and RLS rules without a database). The README also records a
  read-only check of the live project: v11 to v13 are applied, RLS is on for all public tables.
- **CI static gate:** typecheck, lint and anycheck run once in a `static` job before the four test shards start.
- **Dependabot** (weekly npm; `three`, `@types/three` and `three-mesh-bvh` grouped), a pull-request template,
  `CONTRIBUTING.md`, `.github/CODEOWNERS`, `.nvmrc`, `.editorconfig` and `engines.node >= 26`.
- **Pin-test helper:** source-text ("pin") tests now read files through the comment-tolerant `readSource`
  (`test/helpers/readsrc.js`), so type comments cannot break them. 108 files use it; nine text pins became behavior
  tests. Inventory: `docs/pin-tests.md`.
- **Soak harness:** per-box limits, a "box overloaded" harness kind, recovery from the designed stuck notice, and
  injected WebGL context loss no longer read as the wrong GPU.
- **Beauty passes** (2026-11-28/29) across the Treehouse, Lighthouse, Old House, Greenhouse, Snowville, Jungle Lodge,
  Reef, Market, Fairground and Crystal Cave: small living things, sound beds, seasons, festive evenings, weather and
  night life, each inside the existing triangle/mesh budgets.

### Fixed
- Accessibility (docs/a11y-audit.md findings 2 to 5): Escape from the dressing room puts focus back on Dress up; the game canvas has a text label; HUD pills are darker (0.55 to 0.7 alpha) so white text passes contrast on snow and sky; the goals box is a named group. test/a11y-names.test.js checks every button, image and input on the main screens has a name.
- Pause / Ready / Welcome-back card: opens with keyboard focus on its main button, is a labelled modal dialog, and the HUD and touch buttons behind it are inert, so Tab stays inside the card (src/ui/pausecard.js; docs/a11y-audit.md finding 1).

- Reef weather salt (see Changed).
- A Reef kit's Sealab show used `blending: undefined`, which raised a three.js warning once per run; it now uses
  `AdditiveBlending`.
- `endWalk` now frees each light's shadow map (one 2048 px depth map per walk was left to the garbage collector).
- Five calls that passed extra arguments the callee ignored, and the Treehouse weather's unused fourth update
  argument, were cleaned up with no change in behavior.
- Several tests that passed alone but failed under full-suite load (import-order cycles and too-short timeouts) were
  fixed without weakening assertions; see `docs/flaky-tests.md`.

### Removed

- `tools/verify` pictures and films are no longer tracked (about 990 files, 594 MB). The harness pages and notes
  stay; new pictures are git-ignored. See `tools/verify/README.md`.

## Earlier

The game's own history before 2026-11-28 is not in this repository's git log (it starts on 2026-11-28), so the
months below come from the dated design specs in `docs/superpowers/specs/` and from `docs/ROADMAP.md`, and are
approximate. No version was ever tagged; `package.json` still says `0.1.0`.

### 2026-07 to 2026-08: the game, together and on phones

- The first walkable neighbourhood: prowl, pounce, climb, goals, whisker points and rank titles (2026-07-31).
- Spice, cat life and a "real game" pass: critters, hidden spots, photos, weather and time of day (v2 to v4).
- Walking together: up to four players in a shared seeded world, noses, duets and yarn rallies (v5), then phone
  and tablet controls (v6), online play and cloud saves on Supabase (v7), chat and talk-to-cats (v8, v10), and home
  base tabs (v9).
- Roadmap waves v11 to v17 (all shipped by 2026-08-14 per `docs/ROADMAP.md`): Cat Couture (hats, capes, collars),
  Juice and Polish, Alive World, Cat Athletics (parkour), Collector's Journal, Together, Cozy Den.
- Cat skills (v18) and ruffled fur (v20) in mid and late August.

### 2026-10: clans, editions and a better cat

- A reason to come back (v21): the clan, redeem codes and visit milestones (late October).
- The cat builder and a new cat body; clan life (leader, deputy, warriors, camp, intruders, border patrols);
  editions and the five territories (Woods, Moor, River and Marshes, Pines and Swamp, Gorge); a minimap; swimming
  (2026-10-31).

### 2026-11: more places, more ways to play

- Fight moves and scars, and the Gorge (11-01); a launch screen (11-05).
- **Whisker Walk 2 for iPhone and iPad** (11-09): a signed home-screen app in `ios/` that carries its own copy of
  the game and renews itself nightly with `npm run ios:schedule`.
- New places: the Fairground and Appletree Farm (11-18); bigger Woods, Moor, Pines and River areas, found outfits,
  rooftops and the world map (11-19); the Market Square, the Old House and lifelike people (11-20); the Greenhouse
  and the Lighthouse (11-22); the Moon (11-23); Snowville, the Treehouse, the Jungle Lodge, the Reef and the Crystal
  Cave in the following days.
- Controls and devices: gamepad menus (11-21); cat login across devices, couch co-op, TV mode and device profiles
  (11-22); teleport gates (11-23); an Android design (11-28).
- Seasonal and story content: holiday merchandise, Market missions, builder scars (11-27); story cards, a map
  rework and the Viking boat (11-28).
- Two sets of words in one edition, with a private family set opened by a family code (`npm run build:family`); the
  older Legacy Edition was retired on 2026-11-28 and its saves move over intact.
- Operations: the nightly iOS refresh, a post-deploy smoke check (`scripts/smoke.mjs`), a four-shard CI test run,
  and a soak harness for long-run stability.
