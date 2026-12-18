# Review: does docs/PLAYTEST-SCRIPT.md still ask for things the game has? (2026-12-18)

Docs only; `main` at 85b26a4d5. Each task was checked against the source. The rules for the grown-up (don't help, count to ten, and the rest) are untouched, word for word.

## The tasks

| # | What it checks | Screen or button it names | Where it is today | Verdict |
|---|---|---|---|---|
| 1 | Changing place, starting | Place card, "a Start button" | `src/ui/placecard.js:6` (button is **Go here**, or **Open for N 🐾**); drawn by `src/ui/dressingroom.js:552` | Fixed: the script now names Go here / Open for |
| 2 | Icon-only walk buttons | Round buttons, the cat face | `src/ui/touchui.js:129-136` (paw pounce, 😺 meow, 📷 photo, ⏸ pause, zoom + −); word label until used twice, `src/ui/buttonwords.js:12,14` | Fixed: lists the buttons and the fading word |
| 3 | Messages stay long enough | Toasts | `src/ui/hud.js:236` (`showToast`), life `src/ui/toastlife.js:6-12` (3 s to 9 s, about 0.55 s a word) | Still valid; the timing is now stated |
| 4 | Ending a walk | Pause, then end; edge swipe | Pause `touchui.js:133`; **Head home** `src/game/walkcards.js:75` (`btn-end`); Back/edge-swipe `src/ui/backstack.js:1` | Fixed: "end" is **Head home** |
| 5 | Dress up, buying by accident | "Get it?" card | `src/ui/confirmcard.js:40-55`: text is "Get the X for N 🐾?", buttons **Yes, get it** / **Not now** (no "Get it?" on the card; the comment names it) | Fixed: wording renamed |
| 6 | Finding the Journal | Menu, Journal 📖 | `src/ui/homemenu.js:166` | Valid |
| 7 | Finding the Album | Menu, Album 📸 | `src/ui/homemenu.js:174` | Valid |
| 8 | Play together, name box, codes | Menu, Play together 👫 | `src/ui/homemenu.js:153`; no-name-yet prompt `src/ui/hometogetherclick.js:100` | Valid; location added |
| 9 | Menu numbers (rank, golden mouse) | Top line of the Menu | `src/ui/homemenu.js:31` ("N 🐾 more to <rank>", or "Top rank!"); golden tally `homemenu.js:43` | Valid; wording added |
| 10 | Settings, sliders | Music 🎵 slider | `src/ui/homesettingsview.js:72-74` (0-100, step 5) | Valid; where to look added |
| 11 | Free play | none | n/a (no screen) | Valid |
| 12 | Reason to come back | none | n/a | Valid |
| 13 | Does the home line point anywhere | Home line | `src/ui/nextthing.js:199-201` (job takes the place of every line below); `src/nextjob/pointer.js` | Valid (line numbers in the script were already right) |
| 14 | Fair shared walk | Co-walk | Co-walks pay both cats (the script's own claim; not re-checked here) | Valid, unchecked in code |
| (cat rename) | Cat builder vs Play together name | Name box | `src/ui/catbuilder.js:149` (aria "Cat name"); Play together as task 8 | Valid |

## Other lines fixed

- **Build number** (Before you start): was "the last line in Game settings"; it is `Build …` inside the "For the game maker" fold, `src/ui/settingsmaker.js:35`.
- **Sniff help** (Place jobs, what to note): there is no sniff button on touch; the cat sniffs by itself after standing still for two seconds (`src/game/autosniff.js:1-5`), E on a keyboard.
- **What gets used** lives in the same maker fold (`src/usage.js:97`; job table `src/jobs/logview.js:35`); the script now says so.

## Added for what is new

A paragraph before tasks 11 to 13 on what a young reader meets first with no switch to press: jobs on for everyone (`src/jobs/jobflag.js:6`, `jobsOn`; `?jobs=0` off) and cue marks on for everyone (`src/cues.js:10`, `cuesOn`; `?cues=0` off; the four marks are in `docs/cue-coverage.md` section 1). The Place jobs section also says cues are on and cannot be turned off in iOS.

## The citing docs

- `docs/superpowers/plans/2026-12-03-job-sets.md:210` promised an iOS note: **it is there** (Place jobs, "Jobs are on", third bullet: iOS has jobs from the build made on 2026-12-04, cannot be switched off).
- `docs/superpowers/plans/2026-11-29-place-jobs.md:425` promised a "Place jobs" section: **it is there** (`## Place jobs`).
- `docs/SESSION-HANDOFF.md:142`, `docs/review-followups-status.md:86`, `docs/game-strategy-review-2026-12.md:657`: they cite the script's rules or say the playtest has not been done; still true, nothing to change.

## Not changed

The Place jobs place list, the watch list and the six end questions were not re-verified against each place here (`docs/jobs-blindtest.md` is their source). Nobody has run the script with the children yet.
