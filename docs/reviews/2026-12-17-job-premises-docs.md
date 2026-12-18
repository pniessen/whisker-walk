# Review: docs/job-premises/ against src/jobs/places (2026-12-17)

Checked `town.md`, `clan.md` and `fair-roofs.md` (drafted 2026-12-03, folder last touched 2026-12-11) against `src/jobs/places/*.js`, `src/jobs/recipe.js`
and `docs/superpowers/plans/2026-12-03-job-sets.md` (line 115: all premises approved, built from these files). Method: grep for `id: '<job>'` in `src/`,
then compare each recipe's step kinds with the premise's steps.

| File | Premises | Built | Not built | Superseded |
|---|---|---|---|---|
| `town.md` | 8 | 8 | 0 | 0 |
| `clan.md` | 8 | 8 | 0 | 0 |
| `fair-roofs.md` | 4 | 4 | 0 | 0 |

Every recipe's step kinds match its premise. Differences worth knowing (none is a gap):

- `fair-fortune`: the ball is `itemKind: 'egg'` (`src/jobs/places/fair.js:106`), the stand-in the draft offered; no new `ball` item kind.
- `seaside-ball`: ends on `reach` with no carry, as drafted (`seaside.js:181`).
- `moor-skylark`: `clan.md` already says it replaced `moor-kite` (plan line 11).
- `gorge-glitter`: the listen step adds lit pads up to the cave mouth (`gorge.js:6`); the draft only had a chime.
- `stats`: the drafts say recipes had no `stats` field. The River and Moor jobs set it (`river.js:99`, `moor.js:99`); the others do not. Not a premise gap.

## Edits

A status table at the top of each of the three files (job, status, file and line, a count line). The premises themselves are untouched, so the old
"nothing is built" sentence in `town.md` line 3 stays and the table says it is out of date. No change to `src/`, `test/` or `scripts/`.
