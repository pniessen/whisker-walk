# Cue language: one look, one meaning (DRAFT for the owner, 2026-12-08; status checked 2026-12-18)

## Status (checked 2026-12-18, `main` at `9b9e3097b`)

Read against the code; no code was run. The per-place audit is `docs/cue-coverage.md` (reviewed in #1358, not redone here), and the
four cue PRs that were open on 2026-12-18 (#1659, #1648, #1642, #1452) are all **merged**.

**The switch is on by default.** `cuesOn()` (`src/cues.js:10-13`) is true unless the address has `?cues=0`; `?cues=1` is harmless. It went
on for everyone in #573 (2026-12-09). Older lines of this page that say "behind `?cues=1`" are corrected below. The old looks still
exist behind `!cuesOn()` (about 38 sites, `docs/cue-coverage.md` section 5), so the "old constants go" step is **not done**.

**Palette and sizes against the code.**
- `CUE` (`src/cues.js:3`): take `0xffc83c`, go `0xffd466`, call `0xe7f3ff`, trail `0x35d3e6`. The Pillar's gold is a slightly lighter gold than the Twinkle's (two golds, as the code has it, not "the same"); the trail is turquoise (the one colour for all trails).
- Limits (`src/cuemarks.js:35-38`): `STARS = 2`, `STAR_RANGE = 8` m, `RING_RANGE = 15` m, `RING_FAINT = 0.4`, `STAR_SIZE = 0.5` m. They match the Limits section. The old "seen from about 20 m" for the Twinkle is superseded by the 8 m rule.
- Help timings (`src/cueladder.js:10-12`): Pillar after 30/45/20 s (errand/job/story), head turn 15/20/10 s, `LINE_ASK` jobs 3, stories 2, errands never. Match the owner's table.
- Map pin (`src/ui/mappin.js`): teardrop in `CUE.take` with a dark outline, beat every 1500 ms (still under reduced motion), on the rim pointing toward a far goal, other markers dimmed (`minimapmath.js:114`). Whether it is "twice any other marker" and reads on every ground was not measured here.

**The test that stops cue colours outside `src/cues.js`: none found.** `grep -rn "CUE\." test` finds no scan of `src/` for `CUE` or the hex values
(nothing in `src/` outside `cues.js` writes `0xffc83c`, `0xffd466` or `0x35d3e6` today, so the rule holds by habit, not by a test).
What exists is narrower: `test/cuedeco.test.js` (each listed decoration file uses no `CUE.` and no gold, via `isCueGold`) and
`test/cuejobs.test.js:283` (the confetti is never the two golds).

**Per section.**

| Section | Built | Left | Owner's call |
|---|---|---|---|
| Limits | all three (`cuemarks.js`) | none | none |
| The rule / how much help | one ladder, `cueladder.js`; jobs, stories, errands use it; meow asks | goal places (Moon, Reef, Greenhouse, Jungle, Treehouse, races) have the Pillar only, no ladder timings, no pin | tuning of the table in the kids' playtest |
| The marks | Twinkle, Pillar, Call rings, paw trail, Map pin, celebration | the world-map pin (owner decision 3, last bullet): not built, nothing outside the corner map calls `drawCuePin` | none |
| Decoration rule | `deco`, `decoHex`, `decoRgb`; 31 files | not audited row by row | none |
| How it gets built | `cues.js`, `cuemarks.js`, `cuesigns.js`, `cueladder.js` | the colour guard test; removing the old looks behind `!cuesOn()` | whether to remove them |
| Decided 6 | switch on in #573 | none | **was it the owner's approval of the pictures?** The PR is titled "on for everyone"; nothing here shows the pictures were approved. |

**The passes** (the list under "How it gets built"):
1. Jobs kit: **built** (#428 and later; every job of every place, `docs/cue-coverage.md` table 1).
2. Finds: **partly built**: Reef, Crystal, Market, Greenhouse, Treehouse, Jungle, Snowville have Twinkles, plus collectibles, found outfits, errands (six kinds, #1659) and the Crystal deeper errand (#1648, merged). Farm, Fair, Roofs, House, Lighthouse and Moon have find systems with **no mark** (cue-coverage gap D). The Reef galleon hunt is done (#1642, merged).
3. Place stories: **built** (#451, #488 and later; 17 place stories, Mochi, Lantern Night). Timed cut-scene steps return no mark on purpose.
4. Goal places: **built** as the one Pillar (`cuegoal.js`); the old ring is gone in the Crystal Cave too.
5. Decoration: **built** (`cuedeco.test.js`).
6. Minimap pin: **built** for the corner map (jobs and stories); the world map pin is **not started**.

**For the owner to decide:** (a) confirm the switch going on in #573 counts as the pictures being approved (decided item 6); (b) whether to delete
the old looks behind `!cuesOn()`; (c) whether the six find systems with no mark (gap D) and the world-map pin are wanted; (d) whether a test
should stop cue colours outside `src/cues.js`.

## Why

The owner saw gold stars beside his cat on the Fairground and could not tell what they meant. They were the juggler's
lost pin: a place job saying "pick this up". The fair also scatters the same kind of star as decoration, and other places use
near-identical gold for "next goal", "a find" or "a race". A survey of the code (2026-12-08) found:

- six slightly different golds for "pick this up", each built separately;
- two different "official job colours" in the jobs kit itself (`src/jobs/fx.js` 0xffe08a, `src/jobs/sparkle.js` 0xfff2c8);
- a light pillar that means "go here" in jobs, "always-on goal" on the Moon, and "for six seconds after a meow" in the Reef and the Crystal Cave;
- decoration (fair sparkles, sun glints, the Unicorn's halo) drawn in the same star shape and gold as real cues;
- no minimap mark for jobs, stories or finds.

A child should learn each mark once, anywhere in the game, and trust it everywhere after that. This page fixes the *look*
of each mark. *When* help fires (waiting, escalating, one voice at a time) is already set out in the strategy review
(`docs/game-strategy-review-2026-12.md`, section 2.5); this page does not change it.

## Limits (the owner, 2026-12-10: "a bit overwhelming")

The marks help; they never fill the screen. These replace the sizes and distances below where they differ (code: `src/cuemarks.js`).

- **Twinkle:** about the size of the thing under it (0.5 m), the same at any distance, with a gentle swell. At most **two** on screen, the
  nearest to the cat and within 8 m; the current job's or story's own thing comes before a lying collectible.
- **Call rings:** at most **one** set, the current step's caller first, faint and small, within 15 m, and none while a story card or popup is up.
- **Far targets** keep only the map pin, and the Pillar when the help ladder asks.

## The rule (the owner, 2026-12-08)

**Every story, job and errand gets the same level of cueing, with the same marks, in every area.** No system has its own
look, and none goes without: today the place stories (Mochi, the Long Dry, the Old House, the Market and the others) use no
marks at all, the jobs use the full kit, and the goal places use their own arrows and rings. After this, a step that wants
her somewhere shows the same Pillar; a thing to take shows the same Twinkle; a caller sends the same Call rings; the
current goal gets the same Map pin. All systems share one help ladder, with one set of timings (the strategy review's
section 2.5; today jobs use 40/90 s and the Long Dry 25/45/70 s).

### How much help: same marks, different amounts (the owner, 2026-12-08)

The marks never change their look. What changes is **how soon and how much** of the ladder a step uses. Errands are
repetitive and simple, so they need the least. Jobs are harder and unique to each area, so they need more. Stories are the
longest and least familiar, so they need the most. Draft levels, to be tuned in the kids' playtest:

| | Errands | Jobs | Stories |
|---|---|---|---|
| Twinkle on the thing to take | always | always | always |
| Call rings from a caller | n/a | always | always |
| Camera beat on the goal when a step opens | no | first step only | every step |
| Her cat turns its head to the goal | after 15 s | after 20 s | after 10 s |
| Pillar over the goal | when asked, or after 30 s | when asked, or after 45 s | when asked, or after 20 s |
| Paw trail | when asked | when asked | when asked |
| Map pin | no | yes, while a step is open | yes, while a step is open |
| One line from a character | never | on a third ask | on a second ask |

**The timings are the owner's (2026-12-08):** the Pillar comes after 30 s for an errand, 45 s for a job and 20 s for a story
without progress (sooner than today's 90 s job rung, `src/jobs/ladder.js`). Progress is getting 3 m closer or any step event, and the
clock stops while she rides, rests, reads a card, or chases something. The head turn comes at about half that time, so the cat
looks first and the light comes later. All are tuned in the kids' playtest. A job is a small puzzle where finding is the fun, so it gets
the longest wait; a story step carries the plot, so a stuck child gets help soonest. **Daily tallies** ("Spot 4 animals"), now
errands too, get no marks at all: they are done anywhere, by doing the thing.

**Asking for help: one way, everywhere.** Today there are three. In a job she taps the job card or sniffs. In the Park story
she meows near the oak. In the Reef and the Crystal Cave any meow shows the goal ring for 6 s. From now on: **meow is asking**
(the V key, the meow button on touch, a pad button), in every errand, job and story. Tapping the task card does the same.
The sniff stays the Nose (scent and the paw trail). Each ask within a minute climbs one rung: first the Pillar,
then the paw trail, then one line from a character, whichever of those the task's level allows.

**The first time counts as harder.** The first errand of each kind gets job-level help. A job she has finished once drops to
errand-level help when it comes round again. The owner decided this (2026-12-08): help follows what she has not seen yet, not only the kind of task.

## The marks (one meaning each)

| Mark | Means | Look | Never used for |
|---|---|---|---|
| **Twinkle** | "This is something you can take or use." A job item, a find, an errand prize, a found outfit, a collectible. | One four-point star, warm gold (one colour, `CUE.take`), slow twinkle, upright to the camera, seen from about 20 m (now 8 m, see Limits). Fades once it is taken. | Decoration, scenery, weather, celebrations. |
| **Pillar** | "Go here." The one place the open step wants her to reach. | A soft column of light in the same warm gold, fading as she gets close. **At most one in view.** | A game piece (the memory game's coloured columns get a different shape). |
| **Call rings** | "Someone is calling you." A character or animal wants her attention. | Pale rings spreading on the ground from the caller, with the caller's sound, every few seconds. | A goal on the ground with nobody there. |
| **Paw trail** | "Follow this." Asked for with a sniff or a meow, or laid by the guided first walk. | Paw prints in **one** colour for every trail (today there are yellow, violet and turquoise ones). | Decoration. |
| **Map pin** | "Your current goal is here." | One pin on the minimap, whatever system the goal comes from: a job, a story, a quest or a race. | Places she has finished. |
| **Celebration** | "You did it." | Confetti or burst, white and many colours, short, **never gold four-point stars**. | Anything still to do. |

**Decoration rule.** Nothing that is only for looks uses the Twinkle star or the cue gold. Fair sparkles, sun glints, the
Unicorn's halo, fireflies and festival bursts become round, white or many-coloured, and they never sit still on the ground.

**Words.** Toasts keep their job (the preview card, what characters say, one line, no routes). They are not a mark here.
A toast never tells her where to go; the marks do.

**Goal lines and arrows** in the Moon, the Reef, the Crystal Cave and the Greenhouse stay for now (the owner's decision).
Their ground rings become the Pillar, so the meaning matches everywhere else.

## How it gets built

- **One small shared module**, `src/cues.js`, in the start-up code: the palette (`CUE.take`, `CUE.go`, `CUE.call`,
  `CUE.trail`) and the four builders (twinkle, pillar, rings, trail). It is small (estimated 2-3 kB) and stays inside the start-up
  budget, so stories and areas can import it without breaking the jobs chunk's size ceiling. That ceiling is why each
  system built its own copy.
- **One shared help ladder**, `src/cueladder.js`, beside it: it decides when a mark appears for an open step, and all
  systems call it with the same timings.
- **One pass per system**, each its own small pull request, first behind `?cues=1`; **on by default since #573, `?cues=0` turns it off** (status above):
  jobs kit, then finds (Reef, Crystal, Market, Greenhouse, found outfits, errands), then the place stories (which gain marks
  for the first time: each story step names its target, and the story host shows the marks), then goal places, then
  decoration, then the minimap pin. The flag went on (#573) before every pass landed; the old constants have not gone yet.
- **A test** stops new code from using the cue colours outside `src/cues.js`.
- No save change. No new words.

## Decided by the owner (2026-12-08)

1. **The Pillar** shows when she asks, or after the waits above (errands 30 s, jobs 45 s, stories 20 s).
2. **One trail colour** for every paw trail (sniff, quest and errand trails all become `CUE.trail`).
3. **The Map pin** shows only while a job or story step is open, and goes when it's done. It must be **very obvious** (the owner):
   - the biggest mark on the minimap: a teardrop pin about twice the size of any other marker, in the cue gold with a dark
     outline, so it reads on grass, sand, snow and water;
   - it pulses gently (a scale beat every 1.5 s; steady under reduced motion);
   - when the goal is beyond the minimap's edge, the pin sits on the rim pointing toward it, never hidden;
   - while it shows, the other minimap markers dim, so nothing competes with it;
   - the same pin, larger, on the world map (Change place), on the place where the step waits.
   Checked in pictures at phone size before it ships.
4. Every story, job and errand gets the same marks; how much help depends on the kind (the table above); meow is asking.
5. First time counts as harder (the owner, 2026-12-08): the first errand of a kind gets job-level help; a job finished before drops to errand-level.
6. The switch goes on for everyone once the owner approves the pictures. **Done in #573: it is on by default and `?cues=0` turns it off** (`src/cues.js:10-13`).

The pictures with this draft show today's marks and the proposed ones, side by side, in the same spots. The filmed clarity
checks of every job (and next, every story and errand) are the measured "before"; their fix lists are written in these terms.
