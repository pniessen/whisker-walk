# Review: does docs/press-answers-list.md still match the press answers on main?

Checked at `2b3524929` (main, 2026-12-17). Read only. Compared `docs/press-answers-list.md` with `test/answers.scan.test.js`,
`test/answers.allow.json`, `src/answers/walkkinds.js`, `src/answers/index.js`, `src/placestory/venice/*`, `src/venflag.js` and
`test/fixtures/startup-kb.json`. The scan's own functions (`doorFiles`, `scanFile`) were run once from a throw-away test (not committed) to get
the live counts. Line numbers for `docs/press-answers-list.md` are before the correction in this PR.

| Claim (docs/press-answers-list.md line) | What the code says | Evidence | Verdict |
|---|---|---|---|
| 8: "82 press acts" | The scan finds **86** acts in the 17 doors. The 4 new ones are in Venice (9 acts now, 5 at slice 3): board pick-up, board laid, boots, look (S5a high water, `458c1cb45`). | `src/placestory/venice/index.js:68,90,111,130`; run of `scanFile` over `doorFiles()` | **stale, fixed (86)** |
| 8: "the same set as slice 3" | No longer: Venice S5a added acts. | as above | **stale, reworded** |
| 9: "0 without an answer" | 0 unanswered of the 86 (the 4 new acts all call `say`/`answer`). | `test/answers.scan.test.js:61,67-72` (test passes) | true |
| 9: "was 38" | History (slice 3's report; the offender list at line 161 is that report). | line 161 header says slice 3 | true (history) |
| 9: "The allowlist is empty" | `"groups": []`. | `test/answers.allow.json:3` | true |
| 3: fail mode, stale entry fails | Both rows exist. | `test/answers.scan.test.js:67,90` | true |
| 11: "32 kinds" in the walk's table | 32 keys in the table (sub-rows of `farm`, `fair`, `lift` are not counted as kinds). | `src/answers/walkkinds.js:11-48` | true |
| 11: the table gives family, line id, own sound | Row is `[family, line id, not-yet id, own]`. | `src/answers/walkkinds.js:1-4,64` | true |
| 12: `answerWalk(s, ok, audio)` in `src/answers/index.js`; `ok false` = not yet | Signature and behaviour match. | `src/answers/index.js:163-175`, `walkkinds.js:65-66` | true |
| 13: jobs answer by tag `ans`: catch, climb, hop, help | `catch` and `help` plus `climb`, `hop`; read through `data.ans`. | `src/jobs/lift.js:18,24`, `src/jobs/notice.js:218`, `walkkinds.js:30-36,62`; pinned by `test/answers.scan.test.js:86-87` | true |
| 16-18: errand starts (`markerrand.js`, `race.js`, `lendpaw.js`, `answer.js` `no`), `clearRings` on dispose | All present. | `test/answers.scan.test.js:82-85`; `src/errands/lendpaw.js:242`, `markerrand.js:11` | true |
| 8, 24: "17 doors"; the doors list (walk E branches, `starpress.js`, `errands/index.js`, each place's `index.js`) | 3 fixed files + 14 place stories = 17. Nine of the places and `starpress.js` yield 0 acts (the scan sees no shape in them), which line 27 says. | `test/answers.scan.test.js:25-32` | true |
| 8 (via 32 kinds): walk acts | 41 acts in `interacthandle.js`; 9 are `handled` in the branch (`tip`, `tip-gnome`, `quest-accept`, `quest-complete`, `clan-patrol`, `clan-bye`, `kitten`, `boop`, `star`), the other 32 are the table. | `test/answers.scan.test.js:75` | true |
| 19: start-up "617.002 kB against the recorded 616.99" | Point-in-time figure for slice 4. The recorded figure is now 619.16 kB (slack 0.5), under the 720 kB ceiling. | `test/fixtures/startup-kb.json` | history, not wrong; not changed |
| 28: "about 59" world files with `interact()` | 59 files under `src/world` contain `interact(`. | `grep -rl "interact(" src/world` | true |
| 30-31: runtime net not built | The ledger is only counted (`answer()` counts, `getLedger`/`resetLedger`); no per-chokepoint default answer. | `src/answers/index.js:38-45,187-194` | true |
| 32-33: rows in `test/interactions.test.js`, `test/errandhop.test.js` | Both files exist. Row contents not re-read. | `test/` | true (existence only) |
| 34: pictures on the build box | Not checkable here (gitignored). | n/a | not checked |
| 38 / 115: "82 press acts in 17 doors" (slice 3 and slice 2 summaries) | Were right at their slice; they are history sections. | headings "Summary (slice 3)", "(slice 2, history)" | true (history) |
| 63-70: Venice story steps are one behind the prompt's day | Still so: `lightLamp` wants `step === 0` but the prompt shows when `dayOf === 1`; the other takes want 1, 2, 3 on days 2, 3, 4. | `src/placestory/venice/rules.js:14,25,38,45,52`; `index.js:138-139` | true |
| 69: Venice on for everyone, `?venice=0` turns it off | Matches. | `src/venflag.js:1,9` | true |
| 70: the prompt shows literal `{Act}` | The text field still holds `{Act}` (the host may fill it in; not run here). | `src/placestory/venice/index.js:149` | not re-checked in play |
| 161-200: the offender list of 38 | Slice 3's report, kept as history; the scan now reports none. Line numbers in `interacthandle.js` have moved. | header at 161 | true (history); a reader should not use the line numbers |

## Checked, nothing found

- The `ANSWERS` pattern at `test/answers.scan.test.js:18` still counts a `say(` line as answered (the doc's line 87 caveat).
- `npm run test:quick` and the answers scan are green.

## Follow-up jobs

1. **press-answers-list-trim**: the file is mostly slice 2 and 3 history (200 lines). Move the history under a "History" heading or a separate file, and keep
   the offender list (lines 161-200) out of it: its line numbers no longer match the code.
2. **venice-scan-rows**: the scan finds Venice acts by the `text:` shape, so new Venice acts are counted automatically (that is why 82 became 86). The doc's
   count will go stale again with each new story act; consider saying "see the scan" instead of a number.

## Correction made in this PR (`docs/press-answers-list.md` only)

Line 8: 82 became 86 acts in 17 doors, with the reason.
