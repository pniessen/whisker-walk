# Code review: the merges to `main` after #933

First-parent merges on `main` after `d5137c643` (#933) up to `a6714f863` (#959), merge trains opened up (#937, #941, #814,
#881, #884, #879, #977, #983 and later). It starts where `2026-12-10c-code-review.md` (PR #949) stopped. Findings of that
review and of the other `2026-12-10` reviews are not written out again; the ones that still hold on `main` are listed by number
in the second table. Line numbers are at `a6714f863`. `main` moved on while this was checked: the first-parent merges after
`a6714f863`, including skateboard slices 3 and 4, are **not** read here and are where the next review starts.

## How it was checked

- **Type-annotation merges** (the noImplicitAny steps, the `builder.js` split's callers and the rest): every changed `.js` file under
  `src/` was parsed before and after, ignoring comments and parentheses, and the files whose code differed were read.
- **Read:** the other behaviour changes in `src/`: the "where next" flag on the walk-around map, the Park story's per-frame
  lists, the phone skill card, the player and collider speed-ups (`playermove.js`, `player.js`, `farmsimcore.js`,
  `fairsimoff.js`, `houseguards.js`, `housewalls.js`), the couch, settings and switch glue, and the clarity changes as they
  landed after conflicts.
- **Reproduced:** finding 1 only. The guard test passes on `main` while a text search finds what it is meant to stop.
  Everything else here comes from reading. Nothing was tried in a browser or on a device.
- **Gates**, on `a6714f863` plus this file: `typecheck` (0), `typecheck:nia` (12366, at baseline), `anycheck` (594, at baseline),
  `filesize`, `cycles`, `fnlength`, `lint`, `build` and `headroom` (start-up 625.1 kB of 720) pass. The full suite ran in 24 shards
  on a VM with a load average near 70 on 16 cores, with `--testTimeout=240000` on the command line (nothing in the repository
  changed). 29,215 tests; the ones that failed hit their own time limits or timers firing late, and all passed when their files were
  run again.
- **Not reviewed:** the test diffs, including the test diet and the test speed-up (open reviews #999 and #967 cover them; a
  search found no added `skip`, `only` or `todo`), design documents and their pictures, `tools/verify/`, and the files the
  `2026-12-10` reviews already read (`src/skate/`, Skyreach, the horizon split).
- **Repository rules:** no baseline was raised (they only fell). The flat-trace fixtures, `save-keys.json`, `saveformat.js`,
  `supabase/`, `.github/`, `public/sw.js` and `docs/PRIVACY.md` are unchanged in the range.

Severity: **high** breaks play for many players, or a CLAUDE.md privacy rule; **medium** a player can get stuck or sees
something clearly wrong; **low** rare, cosmetic, or a cost with no visible effect.

## New findings

| # | PR | Where file:line | Input | Wrong result | Severity | How checked |
|---|---|---|---|---|---|---|
| 1 | #891, #911 and older files | `test/noages.scan.test.js:14-17` (pattern), `:22` (folders) | Run the guard on `main` | It passes, but several design files (two of the statements arrived in this range) and a number of comments in `src/` and `test/` still give the children's ages, in wordings the pattern does not match. The guard also skips `features/`, `ios/`, `supabase/`, `public/`, `scripts/` and `README.md`. | **high** (public repo, CLAUDE.md rule) | **Reproduced** |
| 2 | train #937 (`003681578`, #843) | `src/style.css:1253` against `src/ui/phonehud.css:27-30` | A phone at most 480 px wide, a screen reader, a new skill card | `display: none` takes the kicker and the feat out of the accessibility tree. The phone sheet means to hide them only from the eye and keep them for a screen reader; it sets no `display`, so it cannot win. | low | Read |

Finding 1's exact lines are left out on purpose, so this file does not point at them. They are in the job's report to the owner.
Removing them from `main` does not remove them from git history, which CLAUDE.md says is not to be rewritten.

## Earlier findings that merged anyway and still hold on `main`

These PRs were reviewed while open and then merged; the code concerned has not changed since.

| Review | Findings still on `main` | Worst | Note |
|---|---|---|---|
| `2026-12-10-fight-flow-on.md` (#807, #861) | 1, 2, 3 | **high** (1: the clue icon is not over the other cat, now for every player) | Finding 1 has an open fix, PR #1019. Findings 2 and 3 have none there. |
| `2026-12-10-skateboard.md` (#814, #857) | 1 to 6 | medium | At `a6714f863`, `src/skate/` is identical to what was reviewed; it has changed since, so check these again. Behind `?skate=1`. |
| `2026-12-10-skyreach.md` (#838, #863) | 1 to 5 | medium | `skyreach.js` still has no `strays: false`. Behind `?skyreach=1`. |
| `2026-12-10-clarity-stories.md` (#858, #869, #874, #882, #890) | 1 to 9 | medium (1 prey size in 14 places, 2 coil stars, 3 two Pillars) | Finding 10 (the conflicts) was resolved correctly: both fixes survived. These are on for everyone. |
| `2026-12-10-map-lock-thumbs.md` (#888) | 1, 2, 3 | low | Behind `?maplocks`. |

The `builder.js` comment nits of `2026-12-10-filesize-builder.md` were not rechecked.

## Nothing found

- The noImplicitAny steps change no behaviour that matters. Where code differs it is casts, defaults for arguments that are
  never read, and reordering.
- The speed-ups (`clearance`, the Fair's `nearPath`, the collider push-out, `drop` in the house guards, the wall test) give the
  same answers by reading. The Fair's two paths are built before the boxes are made from them.
- The Park story's reused lists: every caller reads or copies them at once.
- The "where next" fix marks the place `markNext` picked, as intended.
- The couch's `mate` flag, the `fightButtons` setting (off unless saved as `true`, per device, not in the save) and the switch
  glue for Skyreach and the skateboard.

## Fix jobs

- fix job: noages-guard-wider | Reword every statement of the children's ages on `main` (docs, `src/` comments, test comments) to "a young reader" or "two children", then widen `test/noages.scan.test.js` to spelled-out and "are N and M" wordings and to all tracked text files, so that it fails before the rewording and passes after.
- fix job: skill-card-reader-text | In `src/style.css`'s 480 px block, hide the kicker and feat visually (as `phonehud.css` rule 5 does) instead of `display: none`; update `test/celebrate.test.js` and the profile golden for that deliberate change.
- For the earlier findings, use the fix jobs in their own reviews. Fight-flow finding 1 is PR #1019.
