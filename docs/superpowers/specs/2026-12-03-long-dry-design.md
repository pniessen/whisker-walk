# The Long Dry: the clan territories' story (design)

Status: design, agreed with the owner in conversation on 2026-12-03; builder check done; all questions answered. Not built. Read alongside:
- `docs/superpowers/specs/2026-12-03-skill-trials-design.md`
- `docs/superpowers/specs/2026-12-03-long-leap-stories-design.md`

## 1. Why

On 2026-12-03 the owner set out how the game's activities should fit together:
- **Each place has one story of its own.** It is told once, across walks.
- **Each place has its own set of jobs.** One is offered per walk, and they repeat.
- **All places share a common set of errands.** Each one trains a cat stat.
- **Stories lead, and skills and cat stats serve them.**

The five clan territories (Woods, River, Moor, Pines, Gorge) share camps, borders, patrols, intruders and the island Gathering. They therefore get **one story that spans all five**, instead of five small ones. The owner chose its shape: **a crisis that threatens all five clans, and carrying it raises the child's cat from apprentice to warrior.** The crisis is **the Long Dry**.

The fun review of the same day (`docs/fun-review-2026-12.md`) found two things this story answers. Clan rank is earned by counting walks, which it called "the flattest possible version of the books' central moment". And 17 of the 23 places have no story.

## 2. The story

### 2.1 The geography (new story facts; no map change)

- The territories' water comes from a **stream that rises at CliffClan's spring in the Gorge**.
- It runs down across **the Moor**, where a **beaver family** has built a dam to make a safe pond for their kits.
- The dammed water spills sideways into **the Pines swamp**. DuskClan's swamp is rising while everyone else is dry.
- Downstream, **the River** (BrookClan) and **the Woods** (StormClan) go dry.

The clans are StormClan, BrookClan, GaleClan, DuskClan and CliffClan (`HOMAGE_PREFIXES`, `src/clanwords.js`). In the everyday word set they are crews.

### 2.2 The shape (any order)

1. **Prologue: your own territory.** Each child has picked a home clan (`src/clanhomes.js`, `picksOf`).
   - Her home territory's chapter (§2.3) plays first.
   - The camp's water is failing. Her mentor makes her an apprentice and sends her out.
   - Her own territory gives the first clue.
2. **The other four territories, in any order.** Each clan has a trouble that leans on different cat stats. Helping gives a clue and wins that clan's trust.
3. **The Gathering**, on the Pines island, once all four other clans trust her. She calls it under the truce and lays out the five clues, and together the clans work out: beavers.
4. **The dam**, on the Moor.
   - She finds the beaver family and their kits, and sees they only wanted a safe pond.
   - She guides them to the swamp, which is wet and better for them.
   - The clans help carry sticks for the new lodge.
   - The old dam opens, and **the water comes back** to the River and the Woods.
5. **Home: the warrior ceremony.** Her clan gathers and gives her a warrior name from the existing closed list (`src/catrole.js`, `stem`). The den gets a keepsake: a beaver-gnawed stick.

No clan is ever the villain, because each child plays from her own clan. Nothing is lost, and there is no failure that sets her back.

### 2.3 The five territory chapters

Each chapter is written **once**. It plays as the prologue when it is the child's home, and as a visit otherwise. Each is one or two walks.

| Territory | Their trouble | What she does | Leans on | The clue |
|---|---|---|---|---|
| **Woods** (StormClan) | The brook is down to a trickle, and the elders are thirsty | Follows the scent of damp moss to a hidden spring and leads the elders there. The Woods' south spring (`SPRING` in `src/world/woodssouth.js`) is the natural spot. | Curiosity, Heart | Sticks floating down with **tooth marks** all over them |
| **River** (BrookClan) | The reed beds are drying, and a heron raids the last fish pool | Swims the last deep channel and sees the heron off | Swim, Courage | A strange **flat-tailed print** in the mud |
| **Moor** (GaleClan) | GaleClan blames DuskClan for stealing the water (the Pines swamp is rising, so it looks that way), and a border fight is about to start at the Moor–Pines border | Races to the border in time and talks both sides down. A **scripted scene with its own two casts** (job-style actors), independent of the patrol and fight systems. If the child is GaleClan or DuskClan, she stands with her own side and still talks it down. | Speed, Charm | A loud **slap… slap** on the water upstream at dusk |
| **Pines** (DuskClan) | The opposite: the swamp is **rising** and flooding the nursery | Carries the kits across the logs to high ground (carry, `src/carry.js`) | Calm, Balance, Heart | "The missing water is coming **here**" |
| **Gorge** (CliffClan) | They trust no one from below | Climbs to the High Ledge to earn a hearing | Climb, Courage | From the top: **a new pond on the Moor** that wasn't there before |

Each trouble is solved with the cat's existing moves: no new inputs (owner's rule). **The cat's stats change how easy each part is, but never whether she can do it** (the cat-stats rule; that design is to follow). If a chapter step needs a skill (for example a deep channel needing Sea Legs), the step must also have a way round without it, or it must follow the skill-trials rule: see it first, want it, then earn the skill. The default is a way round.

## 3. Guidance (the owner's rule: world first, no cue toasts)

- **The preview card at the start of a walk** (the story card, `docs/superpowers/specs/2026-11-28-story-cards-design.md`) gives the setup in one or two lines, never the full arc. Examples: "The water is failing. Find out why." "Three clans trust you. One to go." The story-card coverage test will require a card for each of the five territories.
- **Inside a walk, the world shows the way:**
  - the trouble is visible: dry reeds, thirsty elders, the angry border, the flooded nursery;
  - the clan's cats look and walk toward it;
  - paw prints, sound and scent pull her along (the place jobs' tools: `src/jobs/glimpse.js`, `cuesound.js`, `ladder.js`);
  - a clue is found by touching or seeing it in the world.
- **The clues are kept as pictures,** not text, on a "Long Dry" page in the Journal: a stick with tooth marks, a flat-tailed print, ripples, a rising swamp, a new pond. At the Gathering, those pictures are the "case" she lays out.
- **Which clans she still has to visit** shows on the world map as the five territories with a paw mark on the ones that trust her. The map is a picture, not a list of instructions.
- **The help ladder** (ears, then a few steps, then a scent trail) kicks in only after time without progress.

## 4. Who it belongs to

- **Story progress belongs to the child (the player),** like every story: chapters done, clues, trust and the Gathering. It counts whichever cat she walks.
- **The warrior ceremony is for a cat.** It is given to the cat she walks on the final chapter. Rank today is *derived* from the cat's walk count (`earnedRank`), never stored, so recording a ceremony needs a new per-cat field (for example `catRole.deed: 'warrior'`, read by `effectiveRole`). That is a second save change. The child picks the name ending (`stem`) from the existing closed list at the ceremony.
  - A cat **already a warrior** by today's walk count keeps her rank. She plays the story as a seasoned warrior sent on the mission, and at the end she gets a story title instead (for example "Riverbringer", from both word sets).
  - Rank for other cats is an open question for the owner (§9).
- **Co-walks (builder check, my call):** chapters, the Gathering and the dam play on **solo walks** in the first release, like the skill trials. A co-walk in a territory is ordinary clan play. Because the two children's saves can be at different steps, "counts for both" would need room-level agreement (the `jobsAgreed`/`sd` pattern). That is a later step, after the children have played.
- **Clan changes and no pick (my call):** the prologue uses `longdry.home`, fixed when it starts. The ceremony and "your clan" lines use her clan *now* (`clanPick.mine`). If she has no clan picked, the story waits: picking a clan is already a story moment.
- **Unlocks (my call):** the story never bypasses a place's unlock. Chapters in places she hasn't opened wait, and the map shows them as not yet trusted. That gives opening the Moor or the Gorge a purpose.

## 5. The world changes

1. **The water drops, then returns,** in the River's and the Woods' water. **This is a look change only (builder check, my call).** The waters' footprints are fixed data (`RIVER_WATERS`, `WOODS_WATERS`) that feed colliders, trails and `test/water.test.js`, and they stay exactly as they are. During the Long Dry, the surface is drawn lower with mud banks and a trickle, so where she can wade or swim never changes. Because it is a look only, each device draws its own child's state, and co-walk devices don't need to agree.
   - During the Long Dry, before the dam opens, those waters are drawn lower: dry banks, mud flats, a trickle.
   - Afterwards they are full again, which is what the child sees on every later walk.
   - This is the largest piece of world work. Its rules:
     - it is a look and a depth change only; no path that is open today closes;
     - every collectible and spot stays reachable dry, as `test/water.test.js` already pins;
     - it is chosen per walk from the story's saved step, so both devices on a co-walk agree.
2. **The Pines swamp rises** during the Long Dry: the nursery's flood. **This is a look and set-dressing change only:** the surface is raised a little, and puddles cover the nursery floor. No footprint changes and no path closes. The camp's disc stays. The nursery kits wait on a dry rock beside it during the chapter. The kits are carried **one at a time as transient job-style items** (no keepsake, no drop mark, no rain slip), not through the keepsake path in `carry.js`. Afterwards the beavers' new lodge sits in the swamp.
3. **The beaver family:** a new animal, two adults and two kits, with a lodge.
   - It appears on the Moor at the dam.
   - Afterwards it lives in the Pines swamp, and can be visited on any later walk.
4. **The Gathering** reuses the birthday Gathering's pure parts (`planGathering`, `gatheringCast`, `gatheringGround`, `src/world/birthdaygathering.js`), as a **plain ring with no cake and no candles**. It starts on **any solo Pines walk once four clans trust her**, with no forced start. The preview card says the clans are waiting on the island.
5. **Clue props:** the gnawed sticks, the print, the ripples and the pond view. They are small, and they live in the story's lazy chunk.

## 6. Jobs, errands and the clan systems during the story

- **The place-jobs rule "a place's jobs wait until its story is told" (`STORY_DONE_STEP`, `src/jobs/jobflag.js`) applies per territory.** Today that rule reads one number per area, so it needs a small extension to read a chapter bit from `state.longdry.trust` (with a `JOBS_KEY` bump). Jobs are still switched off by default, so this matters only once they are on.
  - While a territory's chapter is waiting, that chapter is the walk's main thing, and no job is offered there.
  - Once the chapter is done (or the whole story), the territory's jobs come back.
  - The preview card names one thing, never two.
- **Ordinary clan life continues around the story:** patrols, intruders, fights, marks and the island. Intruders and border fights in a territory pause while that territory's chapter is open, so the Moor chapter's border scene is the only fight in the way.
- **Common errands** (a separate design) stay available on every walk.

## 7. Saved state (on the owner's approval list before merge)

One additive record on the save, `state.longdry`:
- `home`: the territory id the story started in, fixed at the prologue so a later clan change can't scramble it
- `trust`: a five-bit mask of chapters done
- `clues`: a five-bit mask
- `step`: 0 not started, 1 prologue done, 2 Gathering done, 3 dam done, 4 ceremony done

Rules:
- The sanitiser keeps only these shapes.
- The merge rule (`src/catmerge.js`) takes the larger `step` and ORs the masks. It keeps the `home` of the save with the higher `step`; on a tie, the alphabetically first id, so both devices agree.
- Within a walk, the step's sub-progress (seen the trouble, at the clue) is not saved: a walk restarts the current chapter from its beginning.
- The warrior ceremony writes through the existing `catRole` field of the cat walked (`src/catrole.js`). Whether that needs a field change depends on §9's answer.

## 8. Constraints

- **Start-up size:** the story's code, words and props are lazy chunks, loaded on a walk in one of the five territories (or the island). `npm run headroom` must not move beyond noise.
- **Size baselines:** `src/game/walk.js`, `src/progression.js` and `src/main.js` are at their size baselines, so edits there must be line-neutral. No new file over 800 lines, and no function over 300.
- **Words:** both word sets (`phrase()`), with no book names. The everyday set reads as crews, and its ranks are kitten → scout → ranger (`RANK_WORDS`).
- **HTML:** through `escapeHtml`, with no inline handlers.
- **Another session edits `src/world/` often** (beauty passes): keep world-file edits small, and merge `origin/main` before each PR.
- **Ordinary clan play keeps working** for a child who never starts the story, and for one who has finished it.

## 9. Questions for the owner (all answered 2026-12-03)

1. ~~How do other cats become warriors?~~ **Decided (owner, 2026-12-03): deeds for every cat.**
   - Walk counts stop giving rank.
   - Cats already an apprentice or a warrior by walk count keep that rank when this ships, recorded once so nothing is lost.
   - From then on, a cat becomes an apprentice in the Long Dry's prologue (or a later cat's own apprentice start) and a warrior at a ceremony.
   - Later cats earn warrior through short apprentice trials of their own, designed later.
   - This needs a stored per-cat rank (§4), which is a save change.
2. ~~Shop breeds and family cats?~~ **Decided (owner, 2026-12-03): all cats earn rank**, including the shop breeds and family cats. Rank moves from `customCats[].catRole` to a per-cat record that every owned cat can have, which is part of the same save change.
3. ~~The everyday word set's ending?~~ **Answered from the code (2026-12-03):** the everyday set already has rank words, picked by the older child (`RANK_WORDS` in `src/offclanwords.js`: kitten → scout → ranger). The ceremony makes her cat **a ranger** ("Pickles the ranger"). The prologue makes her a scout. No new word is needed.

## 10. Build order (each its own plan and PR)

1. **The story core:** save record, chapter state machine, preview-card lines, clue journal page, map trust marks, and the job and intruder pausing rules.
2. **The five chapters,** one PR each, starting with the Woods (StormClan) and the Gorge (CliffClan), which reuse the most (the spring, the climb).
3. **The Gathering and the dam:** the beavers, the swamp lodge, and the river returning (the world-water work).
4. **The ceremony and rank rules,** after §9 is answered.

**Then a playtest with the children:**
- Do they notice each territory's trouble without help?
- Do they keep the clues in their head?
- What do they say at the Gathering and at the ceremony?

## 11. Done looks like

- A child of any home clan can play the prologue, the other four chapters in any order, the Gathering, the dam and her ceremony, guided by the world and one preview card per walk.
- The river visibly comes back.
- A child who never starts the story sees today's clan play unchanged.
- Both word sets read well.
- All gates are green.
- The owner approves the save change.
