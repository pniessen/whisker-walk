# Job sets and errands: design

Status: design, from the owner's decisions of 2026-12-03. Not built. Read alongside:
- `docs/superpowers/specs/2026-11-29-place-jobs-design.md` (the Big Jobs system)
- `docs/superpowers/specs/2026-11-28-story-cards-design.md` (the preview card)
- `docs/superpowers/specs/2026-12-03-cat-stats-design.md` (branch `cat-stats-design`)
- `docs/superpowers/specs/2026-12-03-long-dry-design.md` (branch `long-dry-design`)
- `docs/fun-review-2026-12.md` (branch `fun-review-2026-12`) and `docs/jobs-blindtest.md`

## 1. Why

The fun review scored **goals and direction 2/5** (`docs/fun-review-2026-12.md`, "Goals and direction"):
- Each walk deals three goals from one pool of 12 (`src/goals.js:6-20`). They are the same chores in every place. "Spot 4 animals" is the same in the Docks and the Reef.
- Crystal Cave, Jungle, Reef and Snowville have only three goal types, so they deal the identical three goals every walk.
- On a phone the goals box is one collapsed line. The reviewer's Market walks finished 1/3 and 0/3.
- The goals pay 15 each plus a 40 jackpot (`AWARDS.goal`, `AWARDS.jackpot` in `src/discoveries.js`). They add to a drip of paws that was already too plentiful: 139 paws in 150 seconds of aimless wandering.

The review also found that the fix for "children lose interest when there isn't a clear job to do" (owner, `place-jobs-design.md:10`) is **already built and switched off**. There are 28 Big Job recipes in 22 places (`src/jobs/places/*.js`), blind-tested in three rounds (`docs/jobs-blindtest.md`). They only run with `?jobs=1` (`src/jobs/jobflag.js:4-12`), and the iOS app the children use cannot set that.

The owner has now decided how the pieces fit. This document turns those decisions into a build plan.

## 2. The model

Every place has three layers.

| Layer | What it is | How many | How it is offered |
|---|---|---|---|
| **Story** | the place's one tale, told once across walks | 1 (some places have none yet) | a chapter waits; the preview card names it |
| **Job set** | the place's own jobs, folded into one set | at least 3 per place | one offered per walk, repeatable |
| **Errands** | the six shared errands, one per cat stat | the same six everywhere | start spots in the world; the child walks to one |

### 2.1 The job set

A place's job set is every job it has, folded together:
- its **hand-built jobs**: Farm 4 (`src/farmjobs.js`), Market 6 missions (`src/world/marketerrands.js`), Lighthouse 2 (lamp, kitten: `src/world/lighthouselife.js`, `lighthousecats.js`), Greenhouse 2 (seeds, water: `src/world/greenhouselife.js`);
- its **Big Jobs** from the place-jobs system (`src/jobs/places/*.js`);
- in the six story places, the **post-story "errand of the day" kinds**, which become that place's jobs: Reef (`src/world/reeferrand.js`, 6), Moon (`moonjob.js`, 6), Crystal Cave (`crystalerrand.js` 6 and `crystaldeeperrand.js` 4), Snowville (`snowvillejob.js`, 5), Treehouse (`treehousejob.js`, 5), Jungle (`junglejob.js`, 6).

Under the hood the hand-built jobs keep their own code. What unifies them is how they are **offered**:
1. **One per walk.** The pick uses the rule `src/jobs/pick.js` already has: a hash, never the same job twice in a row, and the same job for every cat in a room.
2. **Named on the start-of-walk preview card** (the story card, `src/ui/storycard.js`). One line, in the child's own word set.
3. **Tagged with one or two cat stats** it leans on (section 2.4).

A new small module, `src/jobs/jobset.js` (lazy; start-up never imports it), holds the list. One row per job: `{ id, place, source, stats, nameKey }`. `source` is `recipe`, `farm`, `market`, `lighthouse`, `greenhouse` or `errand-of-day`. The row says which code runs the job. The pick, the card and a test that counts jobs per place all read this one list.

### 2.2 Story first

While a story chapter is waiting in a place, that chapter is the walk's one main thing, and **no job is offered there**. The rule already exists: `STORY_DONE_STEP` and `jobsApply` in `src/jobs/jobflag.js` (`storyDone`). It holds today for the six story places.

- The preview card names **one thing, never two**: the chapter, or the job.
- The rule extends to the new stories as they land: Lighthouse and Rooftops each get a row in `STORY_DONE_STEP`. The Long Dry gets rows for the five clan places, keyed so that "a chapter is waiting here" is true only in the place where the next chapter happens. In the other four clan places the job set is offered as normal.
- Errands are not blocked by a story. They live in the world and are the child's own choice.

### 2.3 What a walk offers

1. **The preview card** (once, at the start): the story chapter, or the day's job. Nothing else.
2. **The world** shows the way inside the walk, per the owner's rule: the goal is visible, a path pulls the eye, and the cat notices if she is stuck. This is the existing help ladder (`src/jobs/ladder.js`: ears, the cat walking a few steps, a scent trail). **No in-walk cue toasts.**
3. **Errand start spots** (section 4), always there, never announced.
4. **Moments** (section 5): small things that pay a little and grow a stat a little, with no list.

The card shows on **every walk that has something to name**, for 30 seconds of walk time, with the same close keys and "Story so far" re-open as the story card (`story-cards-design.md`, "The card"). Today it shows only on the first two walks in a place. Keep it to two lines on a phone: playtesters said messages take a quarter of the screen.

### 2.4 Stats

Every job and every errand is tagged with **one or two** of the six stats (💨 Speed, 🐾 Agility, 🤫 Stealth, 👃 Senses, 🦁 Courage, 💗 Heart). The tags feed the growth in the cat-stats design (§6 there): **a moment grows a stat a little, an errand more, a job more again** (its starting sizes: +0.02, +0.1, +0.25 of a star). **No job or errand ever requires a stat level**: a stronger stat makes it easier (a longer clock, an earlier warning), never possible.

The jobs' tags live in `src/jobs/jobset.js` rows for the hand-built ones and in each recipe (`stats: [...]`) for the Big Jobs. The cat-stats design keeps one table for everything (`src/catstats/tags.js`); the job rows should read from it once it exists.

## 3. Place by place

22 places: all in `JOB_PLACES` (`src/jobs/jobflag.js`). The den and the private `family` area are left out.

**Story status:** *has* = built and told once; *designed* = a design exists, not built; *none* = no story yet.
**Jobs now:** H hand-built, B Big Jobs, E errand-of-day kinds (count of each). Counts are read from `src/jobs/places/*.js`, `src/farmjobs.js`, `src/world/*errand*.js`, `*job.js`.
**New** = jobs to write so the set reaches 3. Hand-built and errand-of-day jobs count; they exist and the children have played them.

| Place | Story | H | B | E | Jobs now | New needed |
|---|---|---|---|---|---|---|
| Neighborhood | none | 0 | 1 | 0 | 1 | **2** |
| Park | none | 0 | 1 | 0 | 1 | **2** |
| Seaside | none | 0 | 1 | 0 | 1 | **2** |
| Docks | none | 0 | 3 | 0 | 3 | 0 |
| Woods | designed (Long Dry) | 0 | 3 | 0 | 3 | 0 |
| River | designed (Long Dry) | 0 | 1 | 0 | 1 | **2** |
| Moor | designed (Long Dry) | 0 | 1 | 0 | 1 | **2** |
| Pines | designed (Long Dry) | 0 | 1 | 0 | 1 | **2** |
| Gorge | designed (Long Dry) | 0 | 1 | 0 | 1 | **2** |
| Farm | none | 4 | 1 | 0 | 5 | 0 |
| Fair | none | 0 | 1 | 0 | 1 | **2** |
| Rooftops | designed (the magpie) | 0 | 1 | 0 | 1 | **2** |
| Market | none (6 missions) | 6 | 1 | 0 | 7 | 0 |
| Old House | none | 0 | 1 | 0 | 1 | **2** |
| Lighthouse | designed (Pebble on Gull Rock) | 2 | 1 | 0 | 3 | 0 |
| Greenhouse | none | 2 | 1 | 0 | 3 | 0 |
| Moon | has (Pip) | 0 | 1 | 6 | 7 | 0 |
| Reef | has (Marlo) | 0 | 3 | 6 | 9 | 0 |
| Crystal Cave | has (Lumi; Tink's second story behind `crystalDeepOn()`) | 0 | 1 | 6 + 4 | 11 | 0 |
| Treehouse | has (Nutmeg) | 0 | 1 | 5 | 6 | 0 |
| Jungle | has (Mossy) | 0 | 1 | 6 | 7 | 0 |
| Snowville | has (Tilly) | 0 | 1 | 5 | 6 | 0 |

**New jobs needed: 20 in total**, 2 each in 10 places: Neighborhood, Park, Seaside, River, Moor, Pines, Gorge, Fair, Rooftops, Old House. The other 12 places already have 3 or more.

Notes on the counts:
- Docks, Woods and Reef have 3 Big Jobs each; every other place has 1 (`src/jobs/places/`). 3 + 3 + 3 + 19 = 28, the review's figure.
- In the six story places the errand-of-day kinds count only after the story is told (`storyDone`), so a child on her first Reef walk gets the story, not a job. Once told, she has 9.
- The Moon's `bound` kind is swapped for `pebbles` while `moonswitch.js` has the bound off, so the Moon's count can be 6 or 7. Either way it is above 3.
- The Greenhouse and Lighthouse sit exactly at 3 and have no room to lose one. They have no prey and no strays (below), so new jobs there would have to lean on errands, not on actors.

### 3.1 Which errands fit where

The six errands (section 4): **R**ace, **H**op course, **S**talk, **N**ose (Sniff out), **B**rave it, **L**end a paw. A table of what fits, built from what each place has. Every place offers at least 3. "Builder confirms" means the actors are checked against the place's code before the spot is placed; this table is the plan, not a survey.

| Place | Fits | Start spots (a mark in the world) | Why, and what is missing |
|---|---|---|---|
| Neighborhood | R H S B L | flag at the cul-de-sac; chalk mark on a fence; scent at a hedge; the yard dog's gate; a neighbour's door | the yard dog is here (`src/world/neighborhood.js`) |
| Park | R H S N L | flag by the pond; chalk on a bench; bush scent; a villager's bench | no dog, no dark, no deep water: no Brave it |
| Seaside | R H S N B L | flag on the sand; chalk on the rocks; scent at the driftwood; the wave edge; a villager's umbrella | deep water for Brave it |
| Docks | R H S N B L | flag on the pier; chalk on crates; rat hole; fish scent; the dark hold; a stray by the nets | strays and prey |
| Woods | R H S N B L | flag at a clearing; chalk on a log; mouse hole; bush scent; a dark hollow; a clan cat | clan strays |
| River | R H S N B L | flag at the bank; chalk on the stepping stones; vole; scent; deep water; a stray | deep water is the Brave it |
| Moor | R H S N L | flag at the tor; chalk on the rocks; rabbit; scent; a stray | no dark and no deep water: no Brave it |
| Pines | R H S N B L | flag at the rotten oak; chalk on a log; prey; scent; the swamp; a stray | swamp is deep water |
| Gorge | R H S N B L | flag at the spring; chalk on the ledges (strongest Hop); prey; scent; the cliff cave; a stray | Hop course is at its best here |
| Farm | R H S N B L | flag at the barn; chalk on hay bales; barn mice; scent; the farm dog; a farmer | dog and animals |
| Fair | R H S N B L | flag at the wheel; chalk on the stalls; prey; popcorn scent; the dark tent; a visitor | confirm the dog |
| Rooftops | R H S N L | flag on the chimney; chalk on the ridge (strong Hop); pigeons; scent; the stray | no dog, no dark, no deep water: no Brave it |
| Market | R H S N L | flag at the fountain; chalk on awnings; pigeons; fish-stall scent; a stray | Lend a paw must not double the six missions: it adds a delivery between stalls |
| Old House | R H S N B L | flag in the hall; chalk on furniture; mice; scent; the cellar dark; the stray | the cellar is the dark |
| Lighthouse | R H N B | flag on the quay; chalk on the stairs and Gull Rock; shore scent; the top gallery in the dark and the sea edge | **no Stalk** (no prey), **no Lend a paw** (no villagers or strays) |
| Greenhouse | R H N | flag at the door; chalk on the planters; flower scent | **no Stalk, Brave it or Lend a paw**: it has 3 errands and no more |
| Moon | R H N B L | flag at the crater; chalk on the low-gravity rocks; dust trail; the crater edge; a delivery to Pip | **no animals: no Stalk**; Lend a paw is a delivery to Pip |
| Reef | R H N B L | flag at the shallows; chalk on coral; bubble trail; the deep wing; a delivery to Marlo | **no strays**; no prey for Stalk |
| Crystal Cave | R H N B L | flag in the hall; chalk on the ledges; glint trail; the dark Deep; a delivery to Lumi | **no strays**; no prey |
| Treehouse | R H N L | flag at the roots; chalk on the branches (strong Hop); scent; a delivery to Nutmeg | **no strays**; the Brave it height would be a fall hazard, so none |
| Jungle | R H N B L | flag at the lodge; chalk on vines; scent; the river; a delivery to Mossy | **no strays**; no prey |
| Snowville | R H N B L | flag at the square; chalk on the sled hill; track scent; the frozen pond; a delivery to Tilly | no Stalk (no prey) |

Counts: every place has at least 3 errands (the Greenhouse is the tightest at exactly 3; Lighthouse, Moor, Park, Rooftops, Market and Treehouse have 4 or 5).

## 4. The six errands

All six are **in the world, not in a menu**. Each place has start spots for the errands that suit it. The child picks one by walking to it. Errands are repeatable as often as she likes. Each errand is **place-flavoured**: the course uses this place's landmarks, the stalk uses this place's prey, the delivery goes to this place's characters.

**What every errand shares:**
- The start spot is a visible mark (a flag, a chalk mark, a bush that smells). Touching or pressing Interact starts the errand. Walking off ends it with no penalty.
- No timer that fails her. A race has a clock for her own best time only (as `src/race.js` does today).
- **Pay: 15 paws** (`AWARDS.errand`, new, replaces `AWARDS.goal`'s 15). A repeat in the same walk pays 3, and its stat growth fades to a half, then a quarter, then none within that walk. Nothing to farm.
- **Growth:** +0.1 of a star on its stat (cat-stats §6), 0.05 on a second stat.
- **In a room:** each cat does her own errand. The spots are visible to both. A race is each cat's own time, as today.
- **Both word sets:** all errand text goes through `phrase()`. The "everyday" set must not use the Warrior Cats words.
- State is per walk and not saved.

### 4.1 Race (💨 Speed)

- **Start spot:** a flag at the place's first stop (the pole and pad of `PAD_LOOK`, `src/race.js:127`).
- **What she does:** run through the hoops in order to the finish pad. The ring look (thick next ring, faint others) is `src/race.js`'s.
- **Ends:** at the finish pad. The time shows on the pad and her best is kept.
- **Pays:** 15, plus the existing best-time record (`state.race.bestMs`). Today the race pays `awardOnce('goal', 'race-done')` (a goal), so moving it to `AWARDS.errand` is the only change.
- **Place-flavoured:** the course is the place's points of interest, `raceCourse(pois, seed)` (`src/race.js:99`). A group-day share exists (`GROUP_DAY_SHARE`).
- **Built on:** `src/race.js` (`createRace`, `kind = 'daily'`), `src/game/walkextras.js`. Mostly exists. What is new: the flag as a visible start spot in the world, instead of the daily race starting by itself.

### 4.2 Hop course (🐾 Agility)

- **Start spot:** a chalk mark on a climb or leap: a fence top, a log, a roof ridge, an awning, a ledge.
- **What she does:** hop through five hoops placed over the place's climbs and leaps, in order, the next one glowing.
- **Ends:** at the last hoop; a small sparkle.
- **Place-flavoured:** hoops sit on the place's own perches and jumps (the Rooftops, Gorge and Treehouse get the best ones). Every hop is within the cat's current jump rules: the Treehouse job already says "all on the planned hops, at most 1.4 m" (`src/world/treehousejob.js`). **No hop needs a skill** the cat does not have.
- **Built on:** the ring code in `src/race.js` for the hoops, and the planned-hops lists in the place files (`treehousejob.js` lanterns, the Moon's `rounds`).

### 4.3 Stalk (🤫 Stealth)

- **Start spot:** a patch of long grass or a hole where prey is known to sit (a mouse hole, a vole mound, a pigeon table).
- **What she does:** creep up on the prey without startling it. Rushing makes it flee, which the live game already does (the blind test notes "the mouse that bolts when rushed"). Creeping (the cat's sneak pace) lets her close.
- **Ends:** she gets within pouncing range and the prey is **spotted and left alone**, or pounces (pounce is the cat's own verb already). Either way it ends with a small sparkle. A flee just resets: she can try again.
- **Pays:** 15. A higher Stealth lets her get a little closer before it flees (cat-stats §7).
- **Place-flavoured:** the prey is the place's own (mouse, vole, rabbit, pigeon, crab, rat).
- **Built on:** the prey and flee code (`src/enemies.js` is not it; prey actors in the area files and `src/jobs/movers.js`), and the sneak pace.
- **Not offered** in the Moon, Reef, Crystal Cave, Jungle, Snowville, Lighthouse, Greenhouse or Treehouse (no prey).

### 4.4 Sniff out (👃 Senses)

- **Start spot:** a bush, post or doorway with a faint scent mark where the trail begins.
- **What she does:** follow a scent trail to something hidden: a find, a fish head, a lost toy.
- **Ends:** at the hidden thing. The pay is the errand's 15; the thing itself is a moment.
- **Place-flavoured:** the trail ends at one of the place's six find spots (the seed picks, the way every place's finds do today).
- **Built on:** `src/scent.js` (`trailPoints`, `createScent`), the cue tools in `src/jobs/` (`cuesound.js`, `tools.js`, the violet prints in the Woods jobs) and `src/questscent.js`. A higher Senses reveals the trail from further (cat-stats §7, the 14 m versus 7 m rule today).

### 4.5 Brave it (🦁 Courage)

- **Start spot:** the yard dog's gate, the mouth of a dark place, or the edge of deep water.
- **What she does:** go past the thing that frightens a small cat: pass the dog without turning back, cross a dark room to a glint, or wade out to a floating thing and back.
- **Ends:** she reaches the far mark. The dog barks, the dark closes in, the water is deep: she is never hurt and nothing fails. If she backs off, the errand just waits.
- **Place-flavoured:** the Neighborhood and Farm dog; the Old House cellar and the Crystal Deep; the Reef, River, Pines and Seaside water.
- **Built on:** the yard-dog behaviour (`src/world/neighborhood.js`, `src/world/farm.js`), the swimming and float code (the River, Reef and Pines), the Deep's dark (`crystaldeep*.js`). **Needs care with the swimming and dark code before it is placed.** Higher Courage makes the dog's tell earlier and the dark brighter (cat-stats §7).
- **Not offered** where there is no dog, no dark and no deep water: the Park, Moor, Rooftops, Market and Greenhouse.

### 4.6 Lend a paw (💗 Heart)

- **Start spot:** a villager, a stray, or the place's own character who needs something (a delivery), shown by the existing quest marker.
- **What she does:** one of three small kind deeds, by what the place has: carry a thing to a person, befriend a stray (greet it enough that it trusts her), or fetch a lost item for its owner.
- **Ends:** the person or stray is glad: a small heart and a line. That is the whole ending.
- **Place-flavoured:** the delivery goes to *this* place's character (Pip, Marlo, Lumi, Nutmeg, Mossy, Tilly in the story places; a farmer; a stall-holder; a neighbour).
- **Built on:** `src/quests.js` (`QUEST_TYPES`: kitten, letter, glasses; `createQuest`), `src/questscent.js`, the deliveries in the six `*job.js` files (glove, snail, slipper), and the stray greet ladder (the Charmer skill's rungs).
- **Not for strays** in the Reef, Treehouse, Jungle and Crystal Cave. There it is always a delivery to the place's character.
- The Market's six missions stay as they are; Lend a paw there is a stall-to-stall delivery that no mission uses.

## 5. Goals become moments

### 5.1 What is removed

- **The three random walk goals** (`src/goals.js`: `GOAL_POOL`, `createGoals`, `goalFits`, the progress and `jackpot` logic).
- **The goals box** in the HUD. A walk screen with no jobs on and no goals box is simply cleaner. With a job offered, the existing job box (`src/jobs/jobbox.js`) is the one box.
- **The jackpot** (`AWARDS.jackpot`, 40) and the goal pay (`AWARDS.goal`, 15), plus `AWARDS.duogoal` (20) and the `goal-progress` co-walk event for the shared goals.
- **The first-walk `how.*` hints under goals** (`how` keys in `src/goals.js`, `src/tutorialwords.js`) are kept only where the guided first walk uses them (`docs/superpowers/specs/2026-11-15-guided-first-walk-design.md`); the goals box is not where they show any more.

### 5.2 What each goal becomes

Each goal's small action stays in the game. It is now a **moment**: it still pays a little and grows a stat a little, but nobody counts it and it is on no list. The type names stay as the keys the discoveries code already uses (`AWARDS.critter`, `.pet`, `.sits` and so on), so no save key is touched.

| Goal (`src/goals.js`) | Moment | Stat (proposed tag) |
|---|---|---|
| spot-critters | spot an animal | 👃 Senses |
| collect | pick up a treasure | 👃 Senses |
| tip-things | knock something over | 🐾 Agility |
| greet-cats | say hello to a cat | 💗 Heart |
| take-photos | take a photo | 👃 Senses |
| get-scratches | a head scratch | 💗 Heart |
| yarn-play | play with a yarn ball | 💨 Speed |
| dig-treasure | dig up a treasure | 👃 Senses |
| box-sit | sit in a box | 🤫 Stealth |
| scenic-spots | visit a special place | 👃 Senses |
| pounce-play | pounce on an animal | 🤫 Stealth |
| house-wing | find a thing in the new rooms | 👃 Senses |

Tags are proposals for `src/catstats/tags.js`. A moment grows a stat +0.02, and the same moment counts once per walk (cat-stats §6).

### 5.3 Goal bugs that go away

The review's inventory listed goals that could not be done:
- The **Moon** and **Rooftops** dealt critter and friend goals with **no cats** to find.
- The **Lighthouse** dealt a hunt goal with **nothing to hunt**.
- Crystal, Jungle, Reef and Snowville dealt the same three goals every walk.

With no goals, none of these exist. `goalFits` and `areaData.goalTypes` (`src/goals.js`, the area files) go with them.

## 6. Writing the new jobs

20 new jobs, from nothing but each place's own pieces.

1. **The owner sees the premises first.** For each of the ten places, three lines: its existing job, then two new one-line premises. The owner OKs or changes them **before** any is built.
2. **A Sonnet helper drafts the recipes** in the place-jobs recipe format (`src/jobs/recipe.js`: the step types carry, hunt, reach, lead, repeat, and the rest; `docs/superpowers/specs/2026-11-29-place-jobs-design.md`). Its input is the place's own actors and props: what `src/jobs/places/<place>acts.js`, `<place>data.js` and `<place>props.js` already register, plus the place's world file. **No new meshes** unless the owner agrees; a job that needs one is rewritten.
3. **Each job is blind-tested** before it ships (`docs/jobs-blindtest.md`): blind players see only the premise, one picture and one sound line per step, and say what they would do. A step that fails is fixed with a non-text cue (a light, a sound, a mover), not more words. The pass bar is the one the last round met (no FAILs; PARTIALs only where the live game teaches the verb with motion).
4. **Order: the places with the fewest jobs first.** That is every place at 1 job. Within them, the places with no story go first (so the job is not blocked by a story): Neighborhood, Park, Seaside, Fair, Old House; then Rooftops, then the clan places (River, Moor, Pines, Gorge), which wait on the Long Dry story rows.
5. **Stat tags and the preview-card name** come with each recipe: `stats`, and `<place>.job.<id>.name` in both word sets.
6. Each recipe lands in its place's lazy chunk (`src/jobs/places/<place>.js`), so start-up does not grow. Bump `JOBS_KEY` (`j10` today, `src/jobs/jobflag.js`) in the same PR; `test/jobskey.test.js` enforces it.

The Lighthouse and Greenhouse hand-built jobs need no new recipe. They need only a row in `src/jobs/jobset.js`.

## 7. Pay rebalance

The review found paws too plentiful (2/5 on rewards and economy). Today:

| Thing | Today (`src/discoveries.js`) | Proposed |
|---|---|---|
| Big Job | `placejob` 60 | **40** |
| First finish of each job, ever | `placejobfirst` +20 (Big Jobs only) | **+20, for any job in the set** |
| Hand-built job (Farm, Market, Lighthouse, Greenhouse) | 25 (`farmjob`, `marketjob`, `lighthousejob`, `greenhousejob`) | **40** (same as a job) |
| Errand-of-day in the six story places | 25 (`reefjob`, `moonjob`, `cavejob`, `deepjob`, `snowjob`, `treejob`, `junglejob`) | **40** |
| Errand (new) | none | **15** (`AWARDS.errand`); a repeat in a walk pays 3 |
| Goals | 15 each, jackpot 40 | **removed** |
| Moments | `critter` 5, `pet` 4, `play` 5, `sits` 8, `photo` 8, `mischief` 4, `friend` 6, `hunt` 12, `scenic` 8 | **small: at most 3 each** |
| Finds and legends | `secret` 12, `legend` 50, `rainbow` 15, `treasure` 12 | unchanged |

- **Fewer, bigger rewards:** a job is the one big thing in a walk. Errands are a steady small thing. Moments are almost nothing.
- **The target** is the review's own test: 150 seconds of wandering at the Market should pay about 40 paws, not 139. This is a goal, measured again with the same bot after the change, not a promised number.
- The shop costs (about 2,650 paws in all) are **not** repriced here. The fun review keeps that as a separate question.
- Each pay change is a constant in `src/discoveries.js`. A save does not change.
- The "first finish ever" bonus uses the jobs' record of finished jobs (`state.jobs`, `src/jobs/jobsave.js`). Errands have no first-time bonus.

## 8. The switch-on rule

Jobs turn on for everyone only when:
1. **Every one of the 22 places has 3 jobs** (counted by `src/jobs/jobset.js`; a test pins it).
2. **Each new job and each Big Job has passed the blind test** (the record in `docs/jobs-blindtest.md`). The hand-built jobs and the story places' errands of the day are not blind-tested as jobs; they were built and played as shipped content (question 2 below).
3. **A short playtest with the children**, using the jobs section of `docs/PLAYTEST-SCRIPT.md`, with both children one at a time. The script's own watch list (docs/jobs-blindtest.md, "Watch these steps live") comes first.

**The iOS app cannot set `?jobs=1`** (`docs/PLAYTEST-SCRIPT.md:75`). So the switch must be a **default in the build, not a URL flag**. Build 5 changes `jobsOn()` in `src/jobs/jobflag.js` so that it returns true unless `?jobs=0` is given (a kill switch kept for the owner, and for tests through `setJobsForced`). The default is one constant in that file and is the only change in the build.

Rooms: a room still needs every member to carry the same `JOBS_KEY` (`jobsCap`, `jobsAgreed`), so an older device simply gets no jobs and the others do not break.

## 9. Saved state

- **New: nothing is saved.** An errand's state (where she is on the course, the prey's position, the trail) lives for the walk and is dropped with the session.
- **Jobs already save** `state.jobs` (`src/jobs/jobsave.js`). The job set reads it for "first finish ever" and the no-repeat pick. No new field.
- **The albums** (`state.reef`, `state.moon`, `state.crystal`, `state.snowville`, `state.treehouse`, `state.jungle`: the twelve bits each errand-of-day fills, sanitised to 4095 in `src/progression.js`) **stay exactly as they are**. An errand-of-day kind still fills its album bit when it is the day's job.
- **Goals:** the keys and feat tallies that goals wrote (`goal` awards, the journal counts) stay in the sanitizers. Old saves load unchanged. The game just stops adding to them. **Dropping or renaming any key is a save change.**
- **The cat stats' own saved growth** is the cat-stats design's change, not this one's.

**Any change of save shape here needs the owner's approval before merge** (CLAUDE.md: "the saved-game format"). None is planned. If a builder finds that errands need one (for example a best-time record per errand), they stop and ask.

## 10. Constraints

- **Start-up size:** 720 kB ceiling, recorded in `test/fixtures/startup-kb.json`. Everything new is lazy: `src/jobs/jobset.js`, the errands (one lazy chunk, `src/errands/`), the new recipes (inside each place's chunk). The preview card already loads lazily with the story card. Run `npm run build` then `npm run headroom` in every PR that adds code.
- **Line-neutral edits** to `src/game/walk.js`, `src/progression.js` and `src/main.js` (size baselines, `scripts/filesize-baseline.json`). Removing the goals box shrinks all three, so the baselines may be lowered (never raised). New logic goes in new modules, with one-line hooks.
- **Both word sets:** every new line goes through `phrase()`. The everyday set must not use clan words (the tests that scan for banned words stay green). Errand names and job names have both forms.
- **CSP and `escapeHtml`:** no inline `on...=`, no `eval`. Player text (the cat's name on the card) goes through `escapeHtml` (`src/escapehtml.js`). Nothing new goes into `test/htmlsink.allow.json` unless it is a constant with a reason.
- **Tests that read source as text** use `readSource` from `test/helpers/readsrc.js`; annotations stay on one line.
- **Type baselines:** `npm run typecheck`, `anycheck`, `filesize` and `lint` stay green. No raising a baseline without the reason in the commit.
- **Co-walk:** the job and the errand spots are the same on every device (the room seed). Nothing about an errand is sent to a partner.
- **The Warrior Cats stories** are not touched here. The Long Dry, Pebble on Gull Rock and the magpie are separate designs; this one only needs their `STORY_DONE_STEP` rows.

## 11. Build order

Each is its own pull request, merged on green (CLAUDE.md "Pull requests and merging").

1. **The job-set plumbing and the preview-card naming.**
   - `src/jobs/jobset.js` with one row per existing job (the 4 hand-built sets, 28 Big Jobs, the errand-of-day kinds), stat tags, name keys in both word sets.
   - The one-per-walk pick over the unified list, the story-first rule unchanged.
   - The preview card names the day's job (or the chapter), on every walk that has one.
   - Jobs still off. Test: every place's set is listed, with its count.
2. **New jobs, place by place, to 3.** The 20 new jobs, fewest-first order (section 6), each with its premise OK'd by the owner and its blind test. One PR per place or per two places. `JOBS_KEY` bumped each time.
3. **The errands.** Start with **Race**, which exists (move it from a goal to an errand with a visible flag), then **Lend a paw** (it is mostly the villager quests and the deliveries), then Hop course, Sniff out, Stalk and Brave it. One PR each. The place start spots are added as each errand lands.
4. **The goals box removed and goals turned into moments.** Remove `src/goals.js`'s dealing, the HUD box, the jackpot and the duo-goal event; set the moment pay; tag the moments. Keep the `goal-progress` event handler for one release so a mixed room does not break. Measure the Market wander again.
5. **The switch turned on.** The default in `jobsOn()`, after the playtest. Update `docs/PLAYTEST-SCRIPT.md` (the iOS note) and `docs/SESSION-HANDOFF.md`.

Steps 3 and 4 can overlap with step 2 in time: they touch different files. Step 4 must not land before Race and Lend a paw exist, or a walk has nothing to aim at for a while.

## 12. Questions for the owner

1. **The Farm has 4 jobs and the Market has 6, all open at once today. With one offered per walk, what happens to the rest?** I propose they stay playable in the world and pay the errand rate (15), while the one offered pays the job rate (40). The alternative is to hide them until offered, which feels like taking things away.
2. **Do the hand-built jobs and the story places' errands of the day count as already tested?** They are not in the blind-test record, but children have played them as shipped content. I propose they count, and that the children's playtest (switch-on rule) is the check. If you want them blind-tested too, that is about 50 more jobs to test (Farm 4, Market 6, Lighthouse 2, Greenhouse 2, and 38 errand kinds in the six story places) before the switch.
3. **The five clan places wait on the Long Dry.** 8 of the 20 new jobs (River, Moor, Pines, Gorge) are in them. Is it fine that their jobs are written first as plain jobs, and the Long Dry design only adds a story row that hides them in the one place where a chapter is waiting? The other way is to hold those 8 until the Long Dry is built.

## 13. Settled after the builder check (my calls, 2026-12-03; the owner may correct any)

1. **The card is not limited to the first two walks today.** `wantsAuto` shows the story card on every arrival; only the file's header comment says otherwise. So the preview card already shows every walk, and §2.3's "today it shows only on the first two walks" is struck.
2. **The preview card is added to the 10 places that have none** (Neighbourhood, Park, Seaside, Docks, Woods, River, Moor, Pines, Gorge, Rooftops), in both word sets. `test/storycards.test.js` is extended to match. The card waits for the day's job pick, which is the room's pick on a co-walk, before it names the job, so its text always matches.
3. **The goals box is removed only after the errands are live.** Step 4 of the build order comes after step 3 is complete, not just Race and Lend a paw, so no walk loses the goals' pay without errands to replace it.
4. **What else removing goals touches, and what happens to each:**
   - The **role goal row** (`attachRoleGoal`) becomes a role moment that pays on the same deed.
   - The **race** moves from `awardOnce('goal','race-done')` to the errand award, keeping the `feats.race` tally and its once-a-walk gate (Long Zoomies and cat stats read it).
   - The **job pause card's "today's extras"** shows the errands she did this walk instead.
   - The **saved walk** (`walkresume.js`) drops its goals. **That is a save-shape change for the owner's list.**
   - **Tests of the removed goals** are replaced by tests of the moments and errands that take their place. They are not skipped or loosened, and the commit says which tests replace which.
5. **"Never the same job twice in a row" across kinds** needs `state.jobs.last[area]` written for every source, not just Big Jobs. **That is a save change for the owner's list,** additive, the same field.
6. **The 8 new clan-place jobs are written now.** Jobs are separate from the Long Dry; while a chapter waits in a territory, the story-first rule hides the job there.

## 14. Owner's decision (2026-12-03): every job is available every day, noticed in the world

This replaces any "one job per walk" or "featured job" reading of §2.1 and §2.3:
- **One set of unique jobs per place, all available every day,** to go with the place's story. To the player there is no difference between hand-built jobs and Big Jobs.
- **Each job shows its trouble in the world.** She starts the one she notices by walking up to it. **One job runs at a time,** and when it's done she can start another.
- **Every job pays the same,** counts toward the place's three, and sparks the Winter Lights.
- **Story first still holds:** while a chapter waits in a place, its jobs stay quiet.
- **Big Jobs change** from "the game starts one at walk start, with a glimpse" to "its trouble waits in the world; noticing it plays the glimpse and starts it". That is the main plumbing work. The 20 new jobs are written this way. The hand-built jobs and the errands of the day already work like this.
- **The welcome card may promote one job** that's waiting (the owner's idea). **My call:** it promotes a job that trains the walked cat's **weakest** stat among the place's jobs, with ties random, and never the same job twice in a row. The line is gentle, for example "Pickles could get braver here today". The rule can flip to strengths or pure random later, and it is one function.
- **Errands stay common and customised to each place** (§4).
