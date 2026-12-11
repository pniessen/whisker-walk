# Review: which id families in `src/` comments are missing from `docs/GLOSSARY.md`?

Checked on `origin/main` at `d8a7ef8b3` (2026-12-11). Review only: no game code, test or baseline changed. The glossary
(74 lines) covers the August to early-November families (`v1` to `v21`, `CF-`, `Stream`, `Polish`, `Pass`, `R`, `D`, `G`,
`C`, `K`, `B`, `P`). Nothing newer than 2026-11-04 is in it.

## How it was checked

- Counted id-shaped words in `src/` with `grep -rhoE "[A-Z]{2,4}-[0-9]+" src`, then listed every distinct id per prefix with
  its first file and line.
- For each prefix, searched `docs/` for the file that lists it.
- Read `docs/GLOSSARY.md`, `docs/beauty-backlog.md` sections 1, 3 and 8, and the file names (not the text) of
  `docs/superpowers/plans` and `specs`.

## Families

| Id family | Example file:line | Defined in | In the glossary |
|---|---|---|---|
| Beauty ids: `NBH-` `PRK-` `DCK-` `SEA-` `FRM-` `ROF-` `MKT-` `HSE-` `LGT-` `GRN-` `REF-` `CRY-` `MON-` `WDS-` `RIV-` `MOR-` `PIN-` `GRG-` `CMP-` `FAI-` `DEN-` (about 100 uses in `src/world/`; for example `MKT-3`, `MON-2`, `FRM-4`, `GRG-2`) | `src/world/marketawnings.js:1` (`MKT-3`), `src/world/moonrovertracks.js:2` (`MON-2`), `src/world/farmsmoke.js:1` (`FRM-4`) | `docs/beauty-backlog.md` section 3 ("IDs: area prefix + number"), the per-area briefs in section 5, and the done-log in section 8 | **no** |
| `round N` of cat work: `cat realism round 3`, `cat jump round 1`, `cat gait round 2 item 5`, `cat motion round 10`, `Landing round 1`, `Fix round 2` (about 175 uses, mostly `src/cat/`) | `src/cat/jumppose.js:1`, `src/cat/startstop.js:1`, `src/cat/pawwipe.js:1` | `specs/2026-12-07-cat-jump-design.md`, `specs/2026-12-07-cat-gait-design.md`, `specs/2026-12-09-cat-motion-round-design.md`, `specs/2026-12-10-cat-motion-round-N-design.md` (N = 2 to 10); the "cat realism" rounds 1 to 4 have **no committed file** (origin not found) | **no** (the glossary's `R1`-style rulings are a different thing) |
| `slice N` of a feature: trials slices 1 and 2, Mochi slice 2 | `src/trials/courses/park.js:37`, `src/ui/nextthing.js:154` | `specs/2026-12-03-skill-trials-design.md` and `plans/2026-12-03-skill-trials.md` (trials); `docs/mochi.md` "Slice 2" and `specs/2026-12-06-new-arcs-design.md` (Mochi) | **no** |
| Cue language (`cues.js`, `cuemarks.js`, `?cues=0`) | `src/cues.js:1` | `specs/2026-12-08-cue-language-design.md` (marks, palette, limits). It has **no numbered ids**; comments cite the file path | **no** |
| Skateboard (`src/skate/`, `?skate=1`) | `src/skate/boardsim.js:1` | `specs/2026-12-10-skateboard-design.md` ("Build order") and `plans/2026-12-10-skateboard.md`. No numbered ids in `src/`. `docs/reviews/2026-12-10e-code-review.md` names `2026-12-10-skate-3-4.md`, which is **not in `plans/`** here | **no** |
| `Task N` in trials, job and long-leap comments (`place jobs, Task 14`; `Task 4 and its Amendment`) | `src/cat/headaim.js:89`, `src/trials/longleap-roofs.js:2` | `plans/2026-12-03-job-sets.md`, `plans/2026-12-03-skill-trials.md`, `specs/2026-12-09-long-leap-job-design.md` (matched by file name only, not read) | partly (the generic `Task N` row says "the plan for that feature"; these plans are not named) |
| `Stage A` / `stage N` (staged chunks of big areas) | `docs/beauty-backlog.md` section 4 | `docs/beauty-backlog.md` section 4, `docs/file-splitting.md` | **no** (not needed to read code; low priority) |

## Checked, nothing found (look like ids, are not)

- `SHA-256`, `AES-256` (`src/redeem.js:30`, `src/seriescrypto.js:5`, `src/seriesvault.js:2`): algorithm names.
- `CROW-42` (`src/savecode.js:49`): an example save code.
- `T-1`, `T-5` (`src/world/moonlaunch.js:6`, `moonlaunchparts.js:7`, `moonplan.js:222`): rocket countdown seconds.
- `M-86`, `L-112`, `V-18` and the like in `src/ui/logo-header.svg`: SVG path commands.
- `G-2` as the brief spells it: it is `GRG-2` (Gorge beauty, `src/world/gorgehang.js:6`); no `G-N` exists in `src/`.
- `Step N` (about 600 uses): already in the glossary and local to each comment. The families `Stream`, `Phase`, `CF-`, `R`,
  `D`, `K`, `B`, `Task N.N` are still explained by the glossary (the plan files it names exist by name).
- The glossary's own "origin not found" claims (`v19`, `Polish 2/3`, `Survey 9/11`, `R22` and above): not re-checked.

## Suggested follow-up jobs

1. **glossary-new-families** (done in this PR): a "Newer families" section in `docs/GLOSSARY.md` with rows for the beauty
   ids, cat `round N`, `slice N`, the cue language and the skateboard, each naming where it is defined.
2. **glossary-refresh-rule**: a small scan test or a CONTRIBUTING line so a new id prefix in `src/` that the glossary never
   names is noticed. Goal: stop the glossary going stale again (its newest family dates from 2026-11-04). The owner decides
   on a new rule; a test would be a new file, not a change to an existing one.
3. **cat-realism-origin**: the "cat realism round 1 to 4" ids have no spec in `docs/superpowers/`. Goal: commit a one-page
   pointer, or leave them as "origin not found".
4. **skate-plan-name**: confirm whether `2026-12-10-skate-3-4.md` exists on another branch, and name it in the glossary row
   if it lands.
5. **glossary-task-plans**: name the three December plans (`job-sets`, `skill-trials`, long-leap) in the `Task N` row, after
   reading them to confirm their numbering.
