# Review: which of `docs/phone-hud-proposal.md` has landed, and what is still open for phones? (2026-12-11)

Review only: no code and no test changed. The one edit outside this file is a status line at the top of `docs/phone-hud-proposal.md`
(it still said "proposal only"). Checked on `origin/main` at `120474bcf`. Feeds lane L6 (phone + UX).

## Verdict

**All eight proposal items are live; none is open as written.** Some went in changed (12 px type became 14 px; the rank pill was removed,
not just shortened), and one half-item (item 8's "not in the mockup" extras: fold the badge row, drop the map caption on a short phone)
was never built. What is still open follows from the proposal rather than being on its list: the 360x640 walk start has not been
re-measured since the last two cuts, the job box shows a premise, the iPad question, and a left-handed re-check. Of the three owner
questions, two are answered by merged work and one is not.

## Where it landed

- #278 (merged 2026-12-07) built the owner-approved items: `src/ui/phonehud.css` (lazy), the short story card, the guide line yielding to the chip.
- `e72a7d2ce` (owner's decision 2026-12-08) took the rank pill off the walk screen.
- #436 (2026-12-09) set the 14 px floor and the quarter cap; #555 the job box; #468 the 44 px taps.
- Since 2026-12-09, from `docs/superpowers/specs/2026-12-09-phone-small-screen-design.md`: #1242 (furniture waits for a card or pill),
  #1202 (card keeps its first sentence), #1229 (taps reach the sound button, errands pill, toasts, job box), #1240 and #1262 (the stars card:
  screen reader, waits its turn), #1249 (Load cat box). #1369 (stars-card rules in one place) is still open and changes no look.

## Table

| Proposal item (line) | What main does now | Status |
|---|---|---|
| 1. One voice while the story card is up (179) | `src/ui/phonehud.css:8` (card first), `:24-25` toast, then hint, then line and chip; `:28` and `:48-49` also wait for the new-skill pill and hide goals, badges, caption, job box (#1242, #1262). | **Landed**, wider than proposed |
| 2. Story card two lines, no OK, tap closes, 12 s (180) | `src/ui/storycard.js:20` `PHONE_SHOW_SECS = 12`; `:194`, `:215`, `:256` (`short`, tap closes); `:240` first sentence only (#1202); the pause card's Story button keeps the full card. | **Landed**, now one sentence (proposal said two lines) |
| 3. Top-left one row; rank words on the pause card (181) | No rank pill on the walk screen: `src/ui/hud.js:278` `setRank` only plays the cue. Goals pill sits under the points (`phonehud.css:5`). | **Landed, differently**: removed outright. `src/game/walkcards.js:45` says the rank line is not on the pause card either |
| 4. Direction line small, yields to the chip (182) | `phonehud.css:11` (14 px, two lines); `src/world/guideroom.js:52-63` `placeLine(..., chipOn)` hides the line on a phone; the four guide files pass the flag. | **Landed** (14 px, not 12) |
| 5. Hint card a smaller pill (183) | `phonehud.css:14-17` (14 px, no picture, two lines). | **Landed** (14 px, not 13) |
| 6. New skill is one pill; no second toast (184) | `phonehud.css:31-35` (kicker and feat clipped, not hidden: #1240). No unlock toast exists to suppress (design page; `src/game/walk.js:197`). | **Landed**. The 2026-12-10 phone review's finding 3 (a `src/style.css` `display: none` winning on an upright phone) is the subject of #1240 and open #1369; not re-checked here |
| 7. Job box a band (185) | `phonehud.css:38-43` (14 px, two lines, stamps beside, `::before` 44 px hit area, #555, #1229); `:52` sideways, one line. | **Landed** (14 px, not 12) |
| 8a. Short phone gets a 72 px map (186) | `phonehud.css:55`; `VALUES.phone.map` still 88 (`src/profilevalues.js:4`, `src/style.css:2835`). | **Landed** |
| 8b. Fold the badge row into one chip; drop the area caption on short phones (186) | Neither built. Badges and caption only wait while a card or pill is up (`phonehud.css:48`). | **Open** |
| 12% target at 360x640 (194) | #278 measured 16.6% (Reef start), 16.9% (Farm start), 16.1% (skill card). The design page's later cuts (#1242, #1202) aimed at 11.3% or less; **not re-measured since both landed**. | **Partly**: unmeasured |
| Risks (212-222): every selector starts `html.phone`; touch lint reads the sheet; do not append to `style.css`; left-handed check | `test/phonehud.test.js` exists, `test/touchlint.test.js` reads the sheet, nothing appended. Left-handed: #278 checked it by picture; the design page says "not run" for its own pass. | **Landed**; left-handed not re-checked since #1242 and #1202 |
| Start-up cost (224) | #278: +0.12 kB. The sheet is loaded by `src/ui/phonesheetload.js:9` from boot on a phone (not by `createHud()` as proposed). | **Landed** |

## Owner questions (line 228)

1. *Rank name on the walking screen?* **Answered by merged work.** The owner decided on 2026-12-08 that a walk has no rank pill
   (`e72a7d2ce`), which is stronger than the proposal. A rank-up still says "RANK UP" and plays its cue.
2. *Tap closes the story card, 12 s on a phone?* **Answered.** #278 was built as owner-approved (`phonehud.css:1`) and #1202 kept it.
3. *Same trim on the iPad?* **Not answered.** No merged change touches the tablet's walk screen; every phone rule starts `html.phone`.

Still unanswered, from the design page (line 195): is it fine that the goals pill and skill badges go quiet for the 12 s of the story
card and the pill's seconds, and is one sentence enough on the card? Both are built (#1242, #1202), so they are decisions awaiting a
yes, not a go-ahead.

## Checked, nothing found

- Every selector in `phonehud.css` starts `html.phone`; nothing in `src/style.css` was appended for this work.
- The 14 px type floor (#436) holds across the sheet; no 12 px rule from the proposal's appendix remains.
- `VALUES.phone` is `{ map: 88, toasts: 1, cap: 1.5 }`, as pinned.
- The direction line yields to the chip through `placeLine` for the Reef, Moon, Crystal and Greenhouse guides.
- The PR bodies of #1229, #1242, #1202, #1249 and #1262 match what is in `phonehud.css` and `storycard.js`. #1262 is merged (2026-12-11), not open.
- The proposal's "no toast to remove" for item 6 holds: no unlock toast exists.
- Nothing was run in a browser or on a device; this is a read of source, PR bodies and the design page.

## Suggested follow-up jobs (one per still-open item)

- **`phone-small-remeasure`**: re-run the picture harness (`tools/verify/phone-small/`) on today's `main` at 390x844, 360x640 and 640x360 and
  write the table into the design page. Goal: know whether every moment is at or under 12%.
- **`phone-badges-one-chip`**: on a phone under 700 px tall, fold the skill badge row into one chip and drop the map's area caption while a
  message is up (item 8b). Only if the re-measure shows 360x640 is still over; needs pictures.
- **`phone-job-title`**: the job box shows the job's short title, not the premise (`src/jobs/live.js:189` passes `premiseText` as `heading`), so
  the sideways box is not cut mid-sentence (design page job 3). It touches the wrap pin in `test/phonecard.test.js`, so look first.
- **`phone-left-handed-recheck`**: picture check of the walk start, a skill pill and a job box with left-handed on, now that the goals pill,
  badges and caption hide and show. Check only.
- **`tablet-walk-trim-question`**: not a build. Put the iPad question (proposal line 232) to the owner with the 18.8% and 14.3% walk-start numbers.
- **`phone-owner-yes`**: ask the owner the two design-page questions (furniture waits; one sentence) so #1242 and #1202 stop being unconfirmed.
