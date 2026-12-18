# Review: which directions in the fluid-fights research were built? (2026-12-18)

Job review-fluid-fights-research-1218 (lane E1). Docs only: no code, test or picture changed.
Read: `docs/research/2026-12-07-fluid-fights.md` (204 lines) against `origin/main` at `f49d91155`, the brief `~/tripq/briefs/fight-flow-2.md`
(and the names of `fight-flow-1`, `-3`, `-on`, `-icon-split`, `fight-friends-design`), and `git log` for `src/fight*.js` and `src/game/*fight*.js`.
The earlier reviews `2026-12-10-fight-flow.md` and `2026-12-10-fight-flow-on.md` look at the code of slices 1 to 3; this one only asks what happened to the research's proposals.

**Short answer:** Direction A (the play-fight dance) is **built and on for everyone**: slices 1, 2, 3 and the switch-on all merged, and the
panel stayed as a Settings choice ("Fights: Dance / Buttons"). Direction B was never started (the fallback was not needed). Direction C was dropped,
as recommended. Of the owner's three questions, two were settled by action (choose A; do not wait for a playtest, 2026-12-10) and the Board tag-team is built.
**Not built: the sparring mode** (a design brief exists, `fight-friends-design`, but no design doc or PR is on `main`), and retiring the panel.
Section 1 of the research is still accurate in every checked claim except that it describes the panel as *the* fight, which it no longer is by default.

Verdicts: **true** (claim matches the code), **stale** (was true on 12-07, changed since), **built**, **queued** (a brief or open PR exists), **not started**, **dropped**.

## Section 1: how the fight works (claims checked against the code)

| Doc line | Claim | Where checked | Verdict |
|---|---|---|---|
| 9-12 | Clan Edition; home, border and away fights share one machine | `src/game/clanfight.js`, `borderfight.js`, `awayfight.js`, `walkfight.js` exist; `clanfight.js` takes the options | true |
| 12-14 | No sparring or mentor mode; never against a kid's own clan | no such file or word in `src/game/`; `grep` for `sparring` in `src/game` finds none | true (still) |
| 13-14 | A co-walker only hears "holding" and "ended" | `src/game/netevents.js:354-356` (`intruder-fight`/`-done`, `patrol-fight`/`-done`) | true |
| 15 | Pure rules in `src/fight.js`; best of three | `src/fight.js` (rules unchanged in shape; slice 3 added combo code, `5160a5514`) | true, with the combo addition |
| 16 | Square-off 1.2 s, window 4 s, first 0.25 s ignored | `src/fight.js:26` `TIMING = { squareOff: 1.2, answer: 4.0, ignoreFirst: 0.25, ... }` | true |
| 16-17 | Crouch beaten by Dodge, paw up by Pounce, backs up by Swipe | `src/fight.js:17` `COUNTER = { pounce: 'dodge', swipe: 'pounce', charge: 'swipe' }` | true |
| 18-19 | Edges: Senses / specials add 1 s; Steady, Pouncer, Napper, Bird give a second look | `src/fight.js:31` (`secondLook` for those four), `:106` | true |
| 19-21 | Specials, unlock counts and prices (3 / 300, 6 / 600, 10 earn only, 20 earn only) | `src/fightmoves.js:12-16` `FIGHT_MOVES` (`earnAt` 3, 6, 10, 20; `price` 300, 600, null, null) | true |
| 22-24 | Results play 2.4-3.4 s after a 0.35 s prelude | `src/fightactions.js:26-28` (`ACTION_LEN` 2.4-2.8, `ACTION_LEN_BIG` 3.0-3.4, `ANSWER_PRELUDE` 0.35) | true for the panel; the dance now uses `flowActionTime` (shorter) |
| 25 | Scar fades after some walks | `src/scars.js:2` "fades over five walks" | true |
| 27-29 | Panel in `src/ui/fightui.js`, E fights, Q backs off, keys 1/2/3 and 4-7 | `src/ui/fightui.js:42-43, 108, 209-218` | true for the panel |
| 27 | Buttons "at least 88 px" | not found in `fightui.js`; the 88 px I found is the dance's tell badge and mate keys (`src/ui/flowfight.css:77, 100`) | **unchecked** (the panel's button size is in CSS I did not trace) |
| 29-32 | Pad: A answers, Square fights, Circle backs off | `src/ui/fightui.js:33-35` comment names Square / Circle | true |
| 31-32 | No Board-specific fight code | now `src/board/touchplay.js:89` (`flowFighting()`), `src/board/tray.js`, `src/coop/fightmate.js` | **stale** |
| 33-34 | `hit` haptic, iPhone only | `src/haptics.js:22, 35` (`hit`), `:5-8` iPad has the bridge but no Taptic Engine | true |
| 35-39 | Tone rules and anti-goals | specs `2026-10-31-clan-life-design.md`, `2026-11-01-fight-moves-and-scars-design.md` | true (the dance keeps all of them, see section 3) |
| 41-43 | "Why it feels clunky": one choice per 8-9 s, panel in the bottom third | the default is now the dance with no panel | **stale** (this is what direction A removed) |

## Section 2: the research (no code claim)

| Doc line | Idea | Verdict |
|---|---|---|
| 47-53 | Paper Mario / Mario & Luigi action commands | idea used only as direction B, which was not built; the "leniency as a setting" lesson is reflected in the Buttons / Dance setting |
| 55-58 | Z-targeting: one foe, a fight camera | already true, kept (`src/fightcam.js`; the dance places the clue icon and ring after the camera, `5e3c5f307`) |
| 60-65 | Legends: Arceus agile / strong style | not started; no fast-or-slow choice exists |
| 67-72 | Real cats' play: tells, taking turns, the bout ends by disengaging | used: the tell is the cat's body (`src/ui/flowtell.js`: stretch, tail lash), the loser backs off |

## Section 3: directions and the first slice

| Doc line | Proposal | PR / file | Verdict |
|---|---|---|---|
| 79-86 | **A.** Play-fight dance, no panel; foe's body shows the clue | `f54aafd9c` slice 1 (#400); `src/ui/flowfightui.js`, `flowtell.js`, `flowfightwords.js` | **built** |
| 83-84, 170-171 | Answer with the walk controls; sidestep = Dodge, same `answer()` | `flowfightui.js` (paw / meow / photo buttons relabelled, keys, pad, sideways push); `src/coop/fightmate.js:7, 30` | **built** |
| 84-86, 172-174 | Short results (about 1.2 s), replies run into the next square-off, 12-15 s fights | `flowActionTime`, `FLOW_BEAT` in `src/fightactions.js`; `carry()` in `flowfightui.js:86`; slice 1 (`f54aafd9c`) and slice 3 (`5160a5514`) | **built** |
| 87-92 | Phone, pad, keyboard controls | slice 1 | **built** |
| 91-93, 175-177 | Board / couch: two kids tag-team one foe, either right answer wins | `src/ui/flowteam.js` (a filter in front of `fight.js`), `flowfight.css:100` `.flow-mates`; fight-flow-2 brief item 2; PR #794; follow-up fixes in `ea9b71df3` ("tag-team only with a partner who can answer") | **built** |
| 97-100 | Long window, speed never scores; reduced motion = held pose plus sparkle ring; Dodge button for one-handed | `flowtell.js` header and `flowfightui.js:377` (sparkle ring); `src/fight.js` timing unchanged | **built** |
| 100 | Easy assist: the right button pulses | `flowfightui.js:16, 395-401` (`flow-pulse`, under "Show buttons"); the switch-on stilled it for Reduced motion (`ea9b71df3`) | **built** |
| 102-104 | Ranks and Senses: apprentice / warrior ranks unlock a second reply (a combo of two tells) | `5160a5514` slice 3 (`hasCombo(rank)`, `comboNext`, `comboMiss`); `clanfight.js:384-390, 657-660` | **built** |
| 106-107 | Reuse: poses, `fightcam.js`, sounds, haptics | the camera, poses and `fightactions.js` are reused | built |
| 111 | Risk: sidestep on a thumbstick or Board | `fightmate.js` pad push, `touchplay.js:89` (a finger on the Board glass is never a sidestep; Dodge is a button there) | **built** (Board sidestep was *avoided*, not detected) |
| 113-135 | **B.** Action-command ring after choosing a move | no ring widget in `src/` | **not started** (the research's own cheap fallback; A read well enough that none was ordered) |
| 137-154 | **C.** Real-time scuffle | none | **dropped** (the recommendation; its anti-goals still stand) |
| 156-161 | Recommendation: A in small steps | slices 1 to 3, then switch-on `ea9b71df3` | **built** |
| 165 | Flag `?flow=1`, off by default | now on by default: `features/editions.json:103` `flow-fights`, `?flow=0` or Settings "Fights: Buttons" gives the panel; Swift edition has the panel only | **built, then superseded** (the flag is the opt-out now) |
| 167-169 | No panel; foe shows the clue, a soft icon over the foe | `flowfightui.js` / `flowtell.js`; the icon placement was fixed in `5e3c5f307`; a split-screen version in `4a4252fc6`; keys and badge in `664c53dd9`; icon split in `fight-flow-icon-split` (#1205) | **built** |
| 178-181 | Playtest: does the younger child win about as often? | the owner said on 2026-12-10 "don't wait for kids playtest, move ahead" (brief `fight-flow-2`); no playtest result is in the repo | **skipped by decision** |
| 182-184 | Gate: the `?flow=1` path must not change the frozen fixture, Reduced-motion tests or pin tests | `test/flowfight.test.js` exists and grew each slice; I did not rerun the gates (docs only) | built; not re-verified here |

## Section 4: what needs the owner (doc lines 186-195)

| Doc line | Question | What happened | Verdict |
|---|---|---|---|
| 188-189 | Choose A or B; approve the trial | A chosen and then switched on for everyone (`ea9b71df3`) | answered |
| 190-191 | Two kids on a Board vs one foe | built as tag-team (above) | answered, built |
| 192-193 | Retire the panel for good | the panel is kept as the Settings choice "Fights: Buttons"; no step toward removing it | **not started** (still the owner's call) |
| 194-195 | A friendly sparring / mentor mode, no scar, after A | brief `~/tripq/briefs/fight-friends-design.md` asks for a design doc `docs/superpowers/specs/2026-12-09-fight-friends-design.md`; **that file is not on `main`, no branch or PR carries it** (`git branch -r`, `gh pr list --state all`) | **queued as a brief only, no output** |
| 188 | No save change | none made (`fight.js` rules, saved record, scars unchanged) | true |

## What is left

1. **Sparring** (doc 194-195): the design brief produced nothing visible. Either re-send it or drop it; the code has no seam for it yet.
2. **Direction B's ring**: not started, not needed unless the dance proves hard for a young reader. No playtest data exists to say.
3. **Retiring the panel**: an owner decision; no work queued.
4. **Doc upkeep**: section 1's "how it works today" and the "clunky" paragraph describe the panel as the default; the Status line at the top of the research doc now says so.
5. **Open pull requests touching fights**: only `#1600` (`fightcam.js` file split, no behaviour change) and `#722` (one-line annotations). Nothing else is queued.

Not checked: the panel's 88 px button size, and the Swift edition's panel (listed `missing` in `features/editions.json`). The brief said no earlier review existed; two do (`2026-12-10-fight-flow.md`, `2026-12-10-fight-flow-on.md`), and they are cited above, not repeated.
