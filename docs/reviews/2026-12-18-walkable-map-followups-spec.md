# Review: the walkable-map follow-ups design, against the map that is built

2026-12-18. Read from files only (no code, test, baseline or save file changed, no pictures). Checked:
`docs/superpowers/specs/2026-12-09-walkable-map-followups-design.md` (written 2026-12-09, "design only"), the code in
`src/worldwalk/`, `src/ui/walkmaphook.js`, `src/settings.js`, `features/editions.json`, the tests, and `git log`.
The earlier research is not redone here; for the 12-07 research see `2026-12-18-overworld-research.md` (landed, same folder).

## Short answer

**All six slices are built** (1, 2, 3, 5 each in their own commit; 4 and 6 across several). Of the four open questions, Q2 and Q3
were answered by the build and the two trials; Q1 and Q4 have no recorded owner answer in the repository. The design's
"What is built" block is out of date on three points: the map is **on by default** (not off), Settings **has** a Map style row,
and the editions lines are at 51, 62, 63 and 65 (not 42 and 47). No slice is missing its editions line, and none needed a new one beyond those.

## The slices

| # | Slice | Status | Evidence |
|---|---|---|---|
| 1 | Locked-place look trial `?maplocks=all\|next\|hidden` | **built** (commit 4d03aa5fc) | `src/worldwalk/card.js:51-118` (`shownLocks`, `lockedStopHtml`, `lockFlags`), `src/ui/walkmaphook.js:41` (`walkMapLocks`), `src/settings.js:44` (`mapLocks`, clamped at `:118`), `src/worldwalk/index.js:70,78-79` (read once; `hidden` re-checks as the cat walks); `test/worldwalk.views.test.js:264` and `:307-311`. The design said the code would live in `views.js`/`scene.js`; it went into a separate `card.js` to stay under the chunk ceiling. |
| 2 | List-first `?maplist=first` and "Back to the last place" | **built** (bfcdab997) | `src/ui/walkmaphook.js:49` (`walkMapListFirst`, not remembered), `src/worldwalk/index.js:62,133,272` (sheet opens on the list), `src/worldwalk/views.js:36-56` (`barHtml`, `listHtml`, the `wwm-lastplace` button), phrase `wwm.lastplace` at `src/worldwalk/words.js:12`; tests `test/worldwalk.views.test.js:588`. Still goes through `data-dr-place`, as designed. |
| 3 | Settings row for the map style | **built** (af52c5fbe) | `src/ui/homesettingsview.js:85` (Diorama / Board select, shown only with WebGL), `src/ui/homesettingsclick.js:205`, `src/settings.js:42,117`, `src/ui/walkmaphook.js:30`; `?mapstyle` still works. The design's file list (`homebase.js:563`, `homesettingsclick.js:60`) is stale: the code moved to `homesettingsview.js`. |
| 4 | Map accessibility pass | **built** (the design's own "Done" is met; one older gap is closed too) | Audit rows 13 and 14 in `docs/a11y-audit.md:29-30` and the full report `docs/reviews/2026-12-09-walkmap-a11y.md`; fixes: focus into and out of the card, canvas `aria-hidden`, no gate fade under reduced motion; the polite arrival line is in 6573c2c0c (`src/worldwalk/index.js:88`, `role="status" aria-live="polite"`). Run in a real browser at 390x844 and 320x568 (`tools/verify/world-map-a11y-run.mjs`). Left open on purpose: real screen readers untested, reduced motion read at open. |
| 5 | Thumbnails stay true | **built** (d630c8ece) | `scripts/placehash.mjs` (hash of a place's world code), `scripts/bake-places.mjs:4-7` (`--stale`, `--list-stale`), hashes in `public/places/thumb/sources.json`, 24 `.webp` pictures; `test/worldwalk.thumbs.test.js:21-48`. The design said the test would name stale places; it **warns** (does not fail), because a beauty pass cannot bake in CI. |
| 6 | Make the walk-around map the default | **built** (35707b023, owner's decision 2026-12-10) | `src/settings.js:34-37` (`walkMap: true`, plus `walkMapChosen` so a player who turned it off stays off), `src/ui/walkmaphook.js:16-22` (no WebGL keeps the flat map; `?map=old` works), `features/editions.json:51` ("on"; `swift` still missing, note says defer). **Not done:** the "docs/SESSION-HANDOFF.md map section": that page has no map section (grep finds none), so the design's last file was never updated. |

## The four open questions

| Q | Question | Status | Evidence |
|---|---|---|---|
| 1 | What does the owner remember of the Bloogs map? | **still open** | No owner answer anywhere in the repository (research line 115 is still the only record). It needs a screenshot from the owner; nothing to build. |
| 2 | Must the cat walk, or is a token enough? | **answered by the build** (the walking cat stays) | `src/worldwalk/index.js:48` (`createWalkMap` takes `makeCat`), the walker in `src/worldwalk/walker.js`; the map is now the default. The board style has tokens for the places, not for the cat (`src/worldwalk/board.js:3`). No token walker was built, as the design advised. |
| 3 | Locked places: silhouettes or hidden? | **built as a trial; the owner's pick is not recorded** | The three looks are `?maplocks=` (slice 1). Default is still `all` (`src/settings.js:44`; editions line 65 says "all"). No record of the owner choosing `next` or `hidden`, so the default is unchanged. |
| 4 | Is a plain list an acceptable fast path? | **built as a trial; verdict not recorded** | `?maplist=first` (slice 2); editions line 62 keeps it "off". The list itself (`views.js:46`) is on every map. |

## Editions lines (`features/editions.json`)

| Slice | Switch | Line | Present? |
|---|---|---|---|
| 1 | `?maplocks` | `:65` `map-locks` (settings `mapLocks`, all editions `flag`, swift missing) | yes |
| 2 | `?maplist` | `:62` `map-list-first` (off by default) | yes |
| 3 | `?mapstyle` (already existed) | `:63` `map-style` (default text names the Settings row) | yes |
| 4, 5 | none | none needed | n/a: no switch |
| 6 | `?map` | `:51` `walk-around-map` (default "on") | yes |

**Missing: none.** The design's references "lines 42 and 47" are wrong now (the lines moved to 51 and 63).

## Out-of-date parts of the design (for whoever reads it next)

- "Off by default" and "walkMap: false" (slice 6, line 10): it is on (`src/settings.js:36`).
- `createDoor` is at `src/worldwalk/index.js:331` and `createWalkMap` at `:48`; the brief's `:319` is also out of date. `setList` is at `:160`.
- "no Settings row yet" for the map style: the row exists (slice 3).
- Slice 5 file count "23 files": there are 24 `.webp` pictures now.

## What is left

1. The owner's answers to Q1, Q3 and Q4 (the trials exist; nothing records a verdict). If he picks `next`, changing the default is a one-word edit at `src/settings.js:44` plus editions line 65.
2. Slice 6's handoff note (`docs/SESSION-HANDOFF.md` has no map section; add one line if wanted).
3. Real screen reader testing, listed as open by the a11y audit (rows 13 and 14).
