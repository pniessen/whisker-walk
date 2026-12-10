# Code review: the merges to `main` after #723

First-parent merges from #827 (`04a468cef`) to #933 (`d5137c643`), merge trains opened up. It starts where the review of PR #831
stopped (#723, `d71ccd5a1`), and the findings of that review and of `2026-12-09-late-code-review.md` are not repeated. `main` had moved
past the `05de11798` the brief named, so #786, #916, #921, #924, #929 and #933 are included. Line numbers are at `d5137c643`.

## How it was checked

- **Reading.** Every changed file under `src/`, `.github/` and `index.html` was compared per merge with comments stripped and the code
  reformatted, and the behaviour differences were read. New files were read where they run for players (`dadshow`, `neighborhoodwet`,
  `dendust`, `whiskerlife`, `reducedmotion`, the fight tag-team files, `devworlds`). The Harvest Hollow world files (`?hollow=1` only),
  `gorgemouthlight.js`, the CSS, the iOS assets, the new scripts and the design and plan documents were **not** read closely.
  Test diffs were not reviewed (a search found no added `skip`, `only` or `todo`).
- **Reproduced:** finding 1, with a throwaway test on the fake cloud of `test/saveguard.test.js` (not committed). Findings 2 and 3 come
  from reading the code; none was tried in a browser.
- **Gates**, on `d5137c643`: `typecheck` (0), `typecheck:nia` (13673, at baseline), `anycheck` (599, at baseline), `filesize`, `cycles`,
  `fnlength`, `lint`, `build` and `headroom` (start-up 624.5 kB of 720) all pass. Full suite: 1263 files, 29047 tests, all pass.
- **Baselines:** no number was raised. `fnlength-baseline.json` gained 15 entries because #767 widened the gate to `src/world/` files.

Severity: **high** breaks play for many players; **medium** a player can get stuck or loses something;
**low** rare, behind a trial switch, or a cost with no visible effect.

| # | PR | Severity | In one line |
|---|---|---|---|
| 1 | #747 fix-save-guard-missing-key | medium (a linked device whose save is lost) | The next catch-up sends the fresh save's default choices to the cloud, over the real ones. |
| 2 | #759 cue-chunk-fails-soft (train #883) | low (a failed download) | A story whose cue chunk failed has neither the new marks nor the old hints, until the page is reopened. |
| 3 | #782 logo-apply | low | The header logo is not precached, so it can be a broken picture offline. |
| 4 | #915 ci-eight-shards (train #916) | nit | `ci.yml` still says the suite runs on four machines. |

## Findings

### 1. Medium: a lost save's defaults win over the cloud's choices (#747)

`src/progression.js:87-88` forgets the sync base and writes a fresh save. On the next load the catch-up merges with no base
(`src/game/catsync.js:148`, `localAt: now()`), and for a choice both sides hold, the side saved later wins
(`src/catmerge.js`, `newer()`; `equipped` at `:249`). The fresh save has `changedAt` 0, so it counts as saved "now" and beats the
cloud, even when the cloud's save has a real `changedAt`.

- **Input:** the cloud save has `equipped.cat: "black"`. A linked device has lost its save key but kept the link and the base. Open the
  game (held, nothing sent: correct), then open it again.
- **Wrong result (reproduced):** the cloud's `equipped.cat` becomes `"tabby"`, in one write. Paws (120) and unlocked things are kept.
  By the same rule (read, not run) `area`, `den.placed`, `mapMode`, `wordSet` and the worn outfit go back to the defaults, and the
  player's other devices then take them as the newer change.
- Before #747 this case was worse (the old base made the defaults look deliberate and the paws were summed against it), so #747 leaves
  the loss rather than adding it. The "save failed to load" path (`loadState` failed) merges the same way.

### 2. Low: a failed cue chunk leaves a story with no guidance (#759)

`src/placestory/hook.js:47-48` turns a failed `cuestory.js` download into `cue: null` and stores that in `loaded`; `:45` never fetches
that place again. The stories decide to hide their old help from `cuesOn()`, not from whether the marks exist
(`src/placestory/park/index.js:45`, `src/placestory/farm/index.js:35` and `:85`), and cues are now on for everyone.

- **Input:** the Farm's walk starts while the connection drops after `host.js` and the story arrived but not `cuestory.js`.
- **Wrong result:** the story runs with no pillar, trail or stars, and also no glints and no first-visit glimpse, on every walk there until a reload.

### 3. Low: the header logo is missing offline after a first visit (#782)

`src/ui/homerender.js:138` shows `logo-header.svg` from the site root. `scripts/precache.mjs:12` and `public/sw.js:36` precache only
`assets/`, so the picture is cached only if it is requested while the worker already controls the page.

- **Input:** a new player opens the site once (the home screen draws before the worker has finished installing), then opens it offline.
- **Wrong result:** the top bar shows a broken image with the words "Whisker Walk" where the old header was plain text.
  The same list is the one in finding 7 of `2026-12-10-service-worker-offline.md` (place pictures).

### 4. Nit (#915)

`.github/workflows/ci.yml:42` says "four machines" above an eight-shard matrix. `deploy.yml`'s comment was updated.

## Nothing found

Save format and cap (#776, #788), the leap in rooms (#733), job cue and frame-allocation changes (#728, #730, #739, #743, #754, #715),
cat motion (#741, #761, #781), the Dad Show signs (#787: own strokes, no link, nothing loaded, no CSP change), reduced motion (#756),
the fight changes behind `?flow=1` (#794, #807), the merge queue and eight shards (#749, #915).

## Fix briefs

**`save-lost-cloud-wins`** (finding 1). Files: `src/catmerge.js` (`mergeSaves`, the `cloudNewer` line), `test/saveguard.test.js`,
`test/catmerge*.test.js`. Done: with no base, a local save that never recorded a choice (`changedAt` 0) does not beat a cloud save
that did (`changedAt` above 0); the test above ends with `"black"` still in the cloud and on the device. Paws and unions are unchanged,
and a device that did make a choice after the loss keeps the present rule. No new save key, so no format bump. It changes how saves
merge, so treat it as the CLAUDE.md save rule asks.

**`cue-chunk-retry`** (finding 2). Files: `src/placestory/hook.js`, the `cued` line in the Park, Farm, greenhouse and Snowville stories (or `src/placestory/host.js`),
`test/placestory*.test.js`. Done: when `cuestory.js` fails, the story keeps its old glints and hints (`cued` follows whether the marks
exist), and a later walk tries the chunk again. Browsers may remember a failed `import()` until reload, so the fallback matters more
than the retry.

**`precache-header-logo`** (finding 3). Files: `scripts/precache.mjs` and `public/sw.js` (`precacheUrls`), or import the SVG so it
lands in `assets/`; `test/swprecache.test.js`. Done: after one online visit the logo loads offline; the start-up size check still passes.

**finding 4:** change the comment in `ci.yml` in the next CI change.
