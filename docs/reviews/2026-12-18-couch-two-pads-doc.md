# Review: couch-two-pads assessment, which findings are fixed on main (2026-12-18)

Question: `docs/couch-two-pads-assessment-2026-11-28.md` was written when couch play was a hidden `?coop=1` flag. Which of its findings are fixed on `origin/main` (85b26a4d5)?

Method: read the assessment and its own "Status 2026-12-17" table, then re-read the code each row names. Nothing was played and no real pad was used, so nothing here says how it feels on real pads (only the owner can test those). Verdicts: DONE (fixed, code proves it), PARTLY, OPEN, INFO (a statement that was true when written, or a note, not a defect). Line numbers are for this commit.

## Findings

| Doc line | What it said | Proof on main | Verdict |
|---|---|---|---|
| 15 (Verdict, WORK) | Works on a Mac in Chrome behind a hidden flag | Flag is no longer hidden: `features/editions.json` line 121 `couch-play`, default "off; ?coop=1 / ?coop=0 override one page load", `settings: ["couchMode"]`, status "on" in all editions | DONE |
| 16 (Verdict, EASY) and 54 (problem 1) | Nobody can start it without typing `?coop=1`; no Settings switch | Settings row "Two-player couch mode" `src/ui/settingsadvanced.js:42-45`, handler `src/ui/homesettingsclick.js:207`, saved key `src/settings.js:54,122`; `src/coopseam.js:6-7` `coopMode`: `?coop=0/1` beat the switch; wired `src/main.js:293`. The claim in `src/coop/index.js:190` is true. Still no home-screen button; the switch is in Settings only | DONE |
| 38 | A second pad cannot join before the walk is live; pill only in a live walk | `src/coop/index.js:213` `joinOpen: (engaged \|\| ready) ...` and `:246` `joinPill(pads, live2 \|\| ready, true)`: join is open on the Ready card too | DONE |
| 38 | "Two cats do not play here yet" in an unready place; Reef not ready | Line kept: `src/coop/lines.js:66-68`, `src/coop/words.js:19`. The Reef is now ready: `src/coop/table.js:15` `reef: true` (doc said "every place except the Reef") | INFO |
| 39 | Only via `?coop=1`, not in Settings, not saved; needs `tv` or `laptop` profile; phones and tablets excluded | Switch is saved per device (above). Profile rule now: `src/coop/index.js:189-191` lets a phone or tablet in when couch play was asked for and a second pad is present or seated | DONE |
| 40, 56 (problem 3) | First press is slot 0 = cat one; no swap-sides action | First-press rule kept on purpose: `src/coop/padhub.js:1-12`. Swap added: Y on pad two emits `swap` (`padhub.js:83`), `swap()` at `:46`; Y is masked on the Ready card (`index.js:~236`). Test: `test/couchmenus.test.js` | DONE (swap); first-press INFO |
| 40 | Two identical DualSenses fine; reconnect takes the lost seat | `padhub.js:5-9` (slot is the identity, lost seat reserved) ; tested in `src/coop/coophub.test.js` | INFO |
| 41 | Pad connected before load only shows after a press | Browser rule, unchanged; `padhub.js` treats the first press as the seat | INFO |
| 42, 58 (problem 5) | No way for pad two to leave; unplug only | Hold Select 0.8 s on pad two: `padhub.js:16-17,90-94`, event `leave`. Cat two still carried only within a walk (`src/coop/cattwo.js:23,70,122`), so after a trip home a new A press is needed (read, not played) | DONE (leave); carry INFO |
| 43, 55 (problem 2) | Menus, map, Ready card, confirms are pad one's only | Ready, pause and map go to whichever pad was used last: `src/coop/index.js:210-218` (`SHARED`, `menuOwner`). Home, dressing room, shops and priced place cards stay pad one's on purpose. No "whose turn" text found in `src/coop/words.js` or `lines.js` | PARTLY |
| 44 | Button map | Not re-derived (gamepad feel not checkable here). Split view changed the sticks: right stick orbits each cat's own camera, `src/coop/padsplit.js`, `padhub.js:114-125`, `docs/split-screen-s4.md` | INFO |
| 45, 60 (7c), 76 (R5) | No standing pad hints after joining; spec's 10 s strip not built | `src/coop/lines.js:56-61` `hintStrip`, `src/coop/words.js:17-18`, called `index.js:245` | DONE |
| 46 | One shared camera and a leash | Now splits when the cats part: `src/coop/splitrule.js`, `splitview.js`, `docs/split-screen-s1.md`; leash is off while split. Shared camera and leash still hold near each other | INFO (superseded) |
| 47, 59 (problem 6) | Cat two's identity thin: no picker; outfit from the hidden `whisker-walk-coop` key | No picker in `src/coop/`; outfit still `state.outfits` or the key (`index.js:79`) | OPEN |
| 48 | Missions; "a ride is for cat one to earn" | Rides now credit the household once per ride key (`src/coop/rides.js:9-10`, `cattwo.js:20`); cat two has seats on Dot, Reef seals, pillion (`src/coop/seats.js`, `seatpillion.js`, `seatreef.js`, `seatskate.js`; tests `coopseats.test.js`, `coopseatsmore.test.js`). Farm-job animals and fights record not rechecked | PARTLY |
| 49 | TV / AirPlay: `?tv=1&coop=1` is the intended path; AirPlay is later | Unchanged in this review; TV mode docs not re-read | INFO |
| 50 | iPad Safari pads unverified; iPad excluded by `tablet` profile | Profile exclusion lifted (`index.js:189-191`). Real iPad pads still unverified: `src/gamepad.js` standard mapping only | PARTLY |
| 57 (problem 4), 38 | Second player must discover "press A mid-walk"; Ready card mentions nothing | Ready card line: `src/coop/words.js:13` `coop.ready.join`, shown by `lines.js:36-52` `readyLine` (called `index.js:247`). Pill text `words.js:11` ("Press ⟦jump⟧ on a second controller to play together") is unchanged, in the walk and on the Ready card. No join sound found in `cards.js`, `cattwo.js` or `hud.js` | PARTLY (sound missing) |
| 60 (7a) | Prompt chip drawn over the Pause card | `src/coop/index.js:232` clears per-cat prompts while paused. Test: `test/couchmenus.test.js` | DONE |
| 60 (7b) | Pause card offers view size Close/Middle/Far/Farther, which couch framing overrides | Row still built: `src/game/pausebits.js:15,24`. Not checked whether couch play hides or ignores it | OPEN (not rechecked) |
| 61 (problem 8) | One shared pot; cat one earns rides and farm credit | See line 48. Shared pot is by design; a second profile is not built | PARTLY |
| 62 (problem 9) | Real-hardware unknowns and frame rate | No real-pad or TV reading exists in the repo. Split view costs about double draws (`docs/split-screen-s0.md`); see `docs/couch-frame-cost-2026-11-27.md` | OPEN |
| 67 (Fun) | Nothing requires two players | `src/coop/finds.js`, `together.js`: per-cat finds, groom, tag; no both-cats goal | OPEN |
| 68 (Fun, risk) | No free camera for either kid | Right stick orbits and L1/R1 zoom per cat in split view (`padsplit.js`; `test/padsplit.test.js`). Shared picture keeps a fixed heading | DONE (in split view) |
| 72 (R1) | A visible start, seats set before the walk, one-tap swap | Settings switch (above) and Ready-card swap (`lines.js:44`, `padhub.js:83`). No home-screen "Two cats" button | PARTLY |
| 73 (R2) | Two-pad join on the Ready card, plus a sound | Join on the card done (`index.js:213`); sound not found | PARTLY |
| 74 (R3) | Either pad in safe menus, cat picker, "whose turn", Select hand-over | Either pad in Ready, pause, map done. No picker, no "whose turn"; Select is step-out, not hand-over | PARTLY |
| 75 (R4) | One real shared goal | Same as line 67 | OPEN |
| 78-89 (Hand-test checklist) | Ten steps with two real pads | Needs real pads. Step 9 changed: pad B now works on the Ready card, pause card and map. Step 5 also applies to the split picture | OPEN |

## Specific checks asked for

- **Tests named in line 6.** All 11 remaining files exist, but the coop ones live in `src/coop/`, not `test/`: `src/coop/{coophub,coopplay,coopm2,coopm4,coopm4fights,coopwords,coopseam,coopm5jungle}.test.js`; `test/{gamepad-menu,gamepad-hooks,fightpad}.test.js`. `coopframing` is gone (folded into `coopplay`, as the doc already says). Newer couch tests in `test/`: `couchsettings`, `couchmenus`, `couchjoin`, `telecouch`, `padsplit`; in `src/coop/`: `coopseats`, `coopseatsmore`, `coopreef`, `coopbudget`, `coopchunk`, `coopversion`, `skate.coop`, and the other `coopm5*` place files. The brief's name `test/coophub.test.js` is `src/coop/coophub.test.js`. I did not re-run the 11 files individually (the doc's "212 green on 2026-12-17" stands); `npm run test:quick` is the gate for this PR.
- **"The pad that pressed first owns cat one."** Still true and intended (`padhub.js:1-12`). `src/coop/seatlend.js` is not about pad ownership: it lends a place's own prompts to cat two (header comment, lines 1-6), so it neither supports nor contradicts the line.
- **Join pill and "A on a second controller".** Text in `src/coop/words.js:11`, drawn by `joinPill` in `src/coop/lines.js:63-73` through `cards.showJoin` (`src/coop/cards.js`). The pill still has no sound, and `hud.js` is the per-cat prompt and marker code, not the pill.

## Tally (29 rows)

DONE 9, PARTLY 8, OPEN 6, INFO 6 (the DONE with an INFO side-note are counted as DONE). The 2026-12-17 table in the assessment agrees with this on every item it covers; this review adds the Reef now ready, the correct test locations, `seatlend.js` being unrelated to pad order, and the missing join sound as its own line.

Not claimed anywhere above: how any of it works on real DualSense or Xbox pads, Bluetooth, an iPad or a TV.
