# Review: the December game-strategy review, what was done and what is still the owner's call (2026-12-17)

Review only. No game code changed. Checked on `origin/main` (merge `61cc07dd3`, 2026-12-18) against
`docs/game-strategy-review-2026-12.md` (written 2026-12-06): its roadmap (section 9, 20 items) and its 15 decisions for the owner
(section 11). No earlier review of this doc exists. Sister doc: `docs/review-followups-status.md`.

Status words: **done** (on main, with a file or PR), **partly** (some of it is on main), **in progress** (an open PR), **owner** (the
owner decided it, with the record), **open** (nothing built or decided that I could find). Where I did not open the code, the row says
"unverified". The owner's dated decisions come from `~/tripq/lanes.md`, which I only searched for these topics; it names no decision
on most of the 15 questions, and where it is silent I say "no decision found", not "not decided".

## Headline

- The doc's first move (a two-week content freeze and watched play) was **not adopted as written**: the owner's lanes kept new worlds
  (L8 ladder), beauty passes, people passes and cat-motion work going (`lanes.md` L8, E2, E3, E5). The watched playtest of the two
  young players is still not recorded in the repository (`docs/SESSION-HANDOFF.md:141-142`).
- What **was** built from the doc: the Long Dry is on for everyone, the home line points at the next job or story step, one walk goal
  at a time for new players, the apprentice ceremony, role quests (behind a flag), the movement-skill trials with rewards, and a shared
  cue language with "quiet hints" tiers.
- What was **not** built: the whole "rhythm" family (camp duties, the weekend Gathering), the play diary and story-step log, the
  one-ladder screens, a shared guidance kit on the story host, a second cat as story helper, the economy pass, the second saga.

## A. The roadmap (section 9)

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Content freeze and playtest protocol | **open** (the freeze was not adopted; the playtest is not recorded) | `lanes.md` L8 keeps worlds coming (order override 2026-12-17); `docs/SESSION-HANDOFF.md:141-142` still says the children's playtest of the whole set has not been done. `docs/PLAYTEST-SCRIPT.md` exists |
| 2 | Switch the Long Dry on, with observed first plays | **done** for the switch; **open** for "observed" | PR #214 (merged 2026-12-06; #177 was closed in its favour); `features/editions.json:78` (`long-dry`, default on, `?longdry=0` off); `lanes.md` L8 a) "DONE". Whether first plays were watched: no record |
| 3 | World-first pass on the Long Dry parts | **done** in part | Guide rounds #210, #219, #221, #222 (`longdry-guide-7` to `-10`), #664 (guide tests); cue language for the Long Dry in #422 (stories, second half). Whether the route directions left the cards and toasts: unverified |
| 4 | `whatsNext`: home line, walk card's last line, map pin | **done** in part | Home line and end card point at the next job or story step, PR #342; `src/ui/nextthing.js:35` (`jobNext`), `:94` (`nextThing`); `src/nextjob/pointer.js`; the cue language's map pin (`features/editions.json:83`, PR #421). No single function called `whatsNext` exists, and the Long Dry's Gathering, dam and ceremony wait in one place (`src/ui/nextthing.js:124`) |
| 5 | Check and settle job pay and stat tags | **done** for the second job; the other two unverified | `src/jobs/finish.js:17-18` (a second, different job in one walk pays; the key carries the stats). Recipe-job growth (`catstats/tags.js`) and the card's stat pick (`jobs/card.js`): unverified |
| 6 | Co-walk and couch pay both; "Together you found" | **done** for co-walks; couch unverified | `src/game/netevents.js:219-232` (pays this cat too in rooms that agree; "got there first" remains where they do not); `src/coop/words.js:35` (`coop.tally`); `docs/review-followups-status.md` row A2 |
| 7 | Play diary, story-step log, trial log | **open** | Only the older use counter exists (`src/usage.js`). No diary, story-step or trial log in `src/` |
| 8 | Hold ambient toasts and prompts during story beats | **partly** | PR #227 (story card waits for the first-walk hint), #212 (visitor toast), #231 (skill toasts), #229 (walk guidance 2). A rule for every story's beats: unverified |
| 9 | Shared guidance kit on the story host | **partly, by another route** | The cue language and its shared marks (#421, #422, `src/cuemarks.js`, `src/cuesigns.js`) and the quiet-hints tiers: slice 1 #1478, slice 2 #1480, slice 3 #1484 (job beacons and story cues), slice 4b #1516; design `docs/superpowers/specs/2026-12-12-quiet-hints-design.md`. These cover marks, not the doc's single "kit with fixed firing rules" for the older six stories. The byte budget (decision 5) has no recorded answer |
| 10 | The one-ladder screens (clan rank on HUD and home, cat page, passport; retire paw rank, goals, best walk) | **partly** | The walk draws no rank (`src/ui/hud.js:279`, owner 2026-12-08); `src/ui/homemenu.js:42` still shows "Best ever"; goals still exist (`src/goals.js:6`, `src/ui/hud.js:156` "today's extras"); one goal at a time for new players, PR #235. Clan rank by deeds merged earlier (#178), ceremony #242 |
| 11 | Trials for the other four movement skills, ribbons, silent assist | **done** for the trials; ribbons and assist unverified | `src/trials/courses/` has farm, neighborhood, park, roofs, seaside; `src/trials/wants/` the same; design `docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md`; keyed rewards #294, test-diet #675. The swift app lacks them (`features/editions.json:93`) |
| 12 | Three camp duties a day and the weekend Gathering | **open** | No duties code in `src/`. The only "Gathering" hits are the birthday and the Long Dry's own (`src/ui/nextthing.js:68,109,124`), not a weekly one |
| 13 | A second cat as helper in stories and trials | **open** | Placestories and trials still solo-only as far as I could tell; `needs-two` moments exist for place jobs, behind a flag (`features/editions.json:84`). Story/trial helper: unverified, no PR found |
| 14 | Economy pass (less drip, camp gifts, den rooms) | **partly** | Den wishes are on (`src/denwishes.js`, per `docs/review-followups-status.md` row A4); weekly cart behind a flag. The drip (`src/discoveries.js:7`) is unchanged as far as I checked |
| 15 | A later cat's path to warrior | **open** | Role quests exist behind `?rolequests=1` (`features/editions.json:81`; PRs #307, #309; audit PR #1617, `docs/reviews/2026-12-09-rolequests-readiness.md`) but they are role milestones, not the doc's two-trial path for a second cat |
| 16 | The second saga | **open** | Nothing found. Worlds are being built instead (the L8 ladder) |
| 17 | For new saves: places open by deeds, far places by keys | **open** | Nothing found; also depends on decision 15 |
| 18 | The second couch player's own progress | **open**, and **owner** holds it | Changes the save format (`docs/review-followups-status.md` row A7). Couch mode itself shipped with a Settings switch and split screen by default (#173) |
| 19 | A first-week path in the everyday words | **done** behind a flag | `src/ui/firstweek.js:19` (`?firstweek=1`), `features/editions.json:90` (default off) |
| 20 | New places, beauty passes only where the diary shows | **owner**, the other way | The owner's lanes keep both: L8 d) the new-world ladder (order override 2026-12-17, Yosemite to #2), E2/E3 beauty and people passes. No diary exists to steer them by |

## B. The 15 decisions (section 11)

| # | Decision asked | Status | Evidence |
|---|---|---|---|
| 1 | A two-week content freeze | **owner**, in effect "no" | `lanes.md` L8 (ladder, "FOUR new-world builds at a time", 2026-12-10) and E2 to E5 continue. I found no sentence in `lanes.md` that answers the freeze question itself |
| 2 | Long Dry on now, or hold for the world-first pass | **owner**: on now | #214; `lanes.md` L8 a) |
| 3 | Clan rank the one ladder on HUD and home, paw rank retired | **open** | The walk screen draws no rank (`src/ui/hud.js:279`, owner 2026-12-08); no decision found on home. Paw-count rank still exists (`rankFor`, `src/ui/nextthing.js:8`) |
| 4 | Retire the three walk goals and best-walk record | **open** | Both still present (`src/goals.js`, `src/ui/homemenu.js:42`); #235 only shows one goal at a time to new players |
| 5 | A byte budget for a shared guidance chunk | **open** | No recorded answer; the quiet-hints design works within the existing ceilings |
| 6 | Goal lines and arrows: the test for removing them | **open** | No decision found |
| 7 | "One story per place": exempt Park, Seaside, Farm, Greenhouse; trial grounds | **partly decided by events** | Trials were built in Park, Farm and Seaside (`src/trials/courses/`), but no recorded ruling on the rule itself |
| 8 | The seven far places frozen for three months | **open**, probably "no" | Beauty passes on far places keep merging (the recent log shows Lighthouse and Greenhouse passes) |
| 9 | Ribbons on trials after the pilot | **open** | Keyed rewards shipped (#294); whether these are the ribbons asked about: unverified, no decision found |
| 10 | A second cat as story helper, host's save only | **open** | No decision found |
| 11 | A real-calendar rhythm, no penalty for missing | **open** | No decision found; nothing built |
| 12 | Play diary on device only, or with the cloud save | **open** | Nothing built; any synced version needs the owner's privacy wording (`CLAUDE.md`) |
| 13 | Should the second job of a walk pay | **done** (it pays) | `src/jobs/finish.js:17-18`, keyed by job |
| 14 | Drip: pay "spotted a pigeon" once per kind per walk | **open** | `docs/review-followups-status.md` row A5: held until the players are asked |
| 15 | Public launch before spring | **open** | `lanes.md` mentions Play Store "only for a public launch" with the owner's legal wording; no launch date decision found |

## C. Still the owner's call (short list)

1. Content freeze: confirm that the answer is "no, keep building", or ask for one (decisions 1, 8; roadmap 1, 20).
2. Whether the home screen keeps the paw-count rank, the three walk goals and "Best ever" (decisions 3, 4; roadmap 10).
3. A byte budget for one shared guidance chunk, and what the test is for removing goal lines and arrows (decisions 5, 6; roadmap 9).
4. Rhythm and company: camp duties, a weekend Gathering, and a second cat as story or trial helper (decisions 10, 11; roadmap 12, 13).
5. The play diary: device only, or synced, which needs the owner's privacy wording (decision 12; roadmap 7).
6. Paying the drip once per kind (decision 14) and whether a public build is wanted before spring (decision 15; roadmap 17, 19).
7. Whether "one story per place" is relaxed and ribbons added (decisions 7, 9).

Not found and worth a one-line owner answer: nothing in the repository records that the two young players have played the Long Dry
and the town stories under watch. Every roadmap item that says "after the playtest" waits on that.
