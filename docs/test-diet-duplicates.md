# Test diet: duplicates found by per-file coverage (step 5)

A report only. Nothing was deleted, merged or edited. Made by `node scripts/testdup.mjs` (`--run` then `--analyze --report`).

## How it was measured

- 299 of the 1317 test files were run **alone** with vitest v8 coverage over `src/`; the covered statement lines and covered branches of each were kept.
- **This is a sample** (a seeded random one, `--sample` with `--seed=7`): a file is only compared with the others that were measured, so every real duplicate whose container was not sampled is missing, and the list grows with more measuring (`--run` skips files already kept, so it can be continued). Run times are inflated: the box ran other jobs (load average about 35) and 8 runs went at once.
- File A is a **candidate** when every line and every branch A covers is also covered by one other file B (identical coverage: the later name is the candidate).
- Files covering fewer than 40 lines+branches are left out (a tiny test fits inside anything and says little).
- Ranked by lines+branches covered, so the biggest wholly-covered files come first. Time is the file's run time alone, with its start-up.
- Protected files (`docs/test-diet.md` rule (b)) are matched by file name, a little wider than the rule on purpose; they are counted, not listed as candidates.
- Measuring took 58 minutes (3450 s) for the files measured (8 at a time, a busy machine).

## Result

- 15 files are wholly contained in another file: **15 may be touched**, 0 are protected, not candidates.
- Contained in is not the same as redundant: coverage says the code ran, not that the same thing was asserted. The next step must check (rule (c)) that the kept file asserts what the folded one did.

## Top 15 candidates

| # | File | Lines | Branches | Seconds | Also covered by (count, first three) |
|---|---|---|---|---|---|
| 1 | `test/fairfootprints.test.js` | 4325 | 1181 | 61 | 4: `test/coopm5gaps.test.js`, `test/fairsim.test.js`, `test/gorgelife.test.js` |
| 2 | `test/reefdecor.test.js` | 4032 | 675 | 58.9 | 11: `test/foundspots.test.js`, `test/gorgelife.test.js`, `test/jobsreef.test.js` |
| 3 | `test/junglerace.test.js` | 4101 | 209 | 36.3 | 2: `test/gorgelife.test.js`, `test/platformaudit.test.js` |
| 4 | `test/walkcombatlazy.test.js` | 3817 | 191 | 71.2 | 6: `test/gorgelife.test.js`, `test/longdry.contract.test.js`, `test/longdryguide3.test.js` |
| 5 | `test/waterfoam.test.js` | 2860 | 314 | 26.7 | 11: `test/ambient.test.js`, `test/borderpost.world.test.js`, `test/borderposts.test.js` |
| 6 | `test/gorgemeadow-contrast.test.js` | 1475 | 256 | 58.5 | 21: `test/ambient.test.js`, `test/borderposts.test.js`, `test/caveroom.test.js` |
| 7 | `test/islanddressing.test.js` | 1200 | 183 | 61.4 | 17: `test/ambient.test.js`, `test/birthdaygathering.test.js`, `test/borderpost.world.test.js` |
| 8 | `test/fireflylook.test.js` | 1235 | 105 | 63.3 | 1: `test/critters.test.js` |
| 9 | `test/editions.test.js` | 655 | 64 | 64.7 | 128: `test/birthdaygathering.test.js`, `test/brain.test.js`, `test/catbackitems.test.js` |
| 10 | `test/brain.test.js` | 655 | 64 | 56.5 | 127: `test/birthdaygathering.test.js`, `test/catbackitems.test.js`, `test/catkey.test.js` |
| 11 | `test/profilepin.test.js` | 34 | 25 | 42.7 | 1: `test/hud.test.js` |
| 12 | `test/tvchunk.test.js` | 35 | 6 | 87.6 | 41: `test/birthdaygathering.test.js`, `test/buildsize.test.js`, `test/bundlewords.test.js` |
| 13 | `test/buildsize.test.js` | 35 | 6 | 76.1 | 38: `test/birthdaygathering.test.js`, `test/bundlewords.test.js`, `test/crashhunt.moon.test.js` |
| 14 | `test/iosbundle.test.js` | 35 | 6 | 43.7 | 39: `test/birthdaygathering.test.js`, `test/buildsize.test.js`, `test/bundlewords.test.js` |
| 15 | `test/telechunk.test.js` | 35 | 6 | 35.1 | 40: `test/birthdaygathering.test.js`, `test/buildsize.test.js`, `test/bundlewords.test.js` |

## Protected, not a candidate

Wholly contained in another file, but the diet rules protect them. The largest 0:

| File | Lines | Branches | Rule |
|---|---|---|---|

