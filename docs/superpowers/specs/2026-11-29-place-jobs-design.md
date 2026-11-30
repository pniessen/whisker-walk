# Place jobs — design

Date: 2026-11-29. Owner: Peter. Status: draft for the owner's approval.
Branch: `place-jobs`. Pilot places: the Docks, the Reef, the Woods.

## 1. Why

From a player's-eye review and the owner's own watching:

- The kids go back to places **to explore, but lose interest when there isn't a clear job to do.**
- The jobs that exist (each place's "errand of the day") are **too small** (one fetch, 25 🐾) and **not clearly presented**: a single toast after 2.5 s, no goal row, nothing on screen afterwards.
- Multi-step jobs are **badly guided**. The designer knows the whole arc (step 1 → step 2 → … → goal); the player, standing in the world, often can't tell what to do next and hits "what do I do now?"
- The three goals per walk come from one pool of 12 for every place. Four places (Crystal, Reef, Jungle, Snowville) restrict that pool to three types, so they deal the **identical three goals on every walk**.

The fix: **every walk in a place deals one job that only that place can give — longer, harder, and guided by the world and the cat rather than by text.**

## 2. What the player sees

A walk at the Docks, told from the kid's side:

1. The Ready card shows today's job in one line, the **premise**: *"Old Salty is hungry, and the fish market is full of sardines."* Tapping Start plays a 3-second **glimpse**: the camera drifts past the crane where Lord Lantern sits, then over the fish market, then settles behind the cat. Now the kid knows *where it ends* before working out *how*.
2. The goals box is now the job: the premise as its heading and four numbered blanks (①○ ②○ ③○ ④○). Each blank fills with a small picture when that step is done. No instructions.
3. Gulls wheel over the fish-market roof; a faint smell-puff drifts from it; Old Salty's head follows the market. The kid walks over.
4. At the shed the fishmonger stands by the sardine crate, turning his head on a slow rhythm. When he's about to turn, he lifts his chin first. Stacked crates and a barrow make hiding places. The kid creeps (stalk), waits for the turn, slips behind the crates. If he spots her: he stamps and shoos, she hops back to the last crate she hid behind, nothing lost. She tries again.
5. She has the sardine in her mouth. Old Salty stands up on the crane and calls (the sound comes from his direction). She climbs the crane's crates and container, four hops, and drops the sardine at his paws.
6. Finish: a 3-second scene (he eats, purrs, gives her a slow blink), one line (*"Old Salty purrs. He'll remember that."*), the reward, and a postcard for the place's album.

**No text appears between the premise and the finish.** If she had stood around confused, her cat would have pricked its ears and turned its head toward the market, then the gulls would have got louder, then the cat would have taken a few steps toward the shed and looked back at her. Only if she *asked* (sniff key / tap the job row) would a scent trail have appeared.

## 3. Goals, non-goals, anti-goals

**Goals**
- One clear, place-specific job on every walk in every place with jobs (pilot: Docks, Reef, Woods).
- Jobs are **longer** (3–5 steps, about 4–8 minutes) and **harder** (at least one step needs a real cat move: climb/leap, sneak, stalk-and-pounce, follow without rushing, swim/wade).
- The next step is always **discoverable from where the last one ended**, without text.
- Enough variety that the same place doesn't feel the same twice in a row (3 jobs per pilot place, never the same job two walks running).
- Both kids together on a co-walk share the job and can split it (one sneaks, one climbs).
- We can see where kids get stuck (a device-only log of time per step and how far up the help ladder they went).

**Non-goals (this pilot)**
- Jobs for places other than the three pilots. Their errands of the day stay as they are.
- Rewriting the existing story guides (Reef Marlo, Moon, Crystal, Greenhouse). They keep their written guides for now; a later pass may move them onto this system.
- Fights. Jobs never force a fight.
- New places, new outfits beyond one optional job reward per place.

**Anti-goals — the design has failed if any of these happen**
1. **"If we wind up adding a bunch of cue cards / toasts to show what the next step is, we've failed."** (Owner, verbatim.) Words appear only in the premise (one line) and the finish (one line). The job system **has no way** to show text for a step: the step schema has no text field, and a test runs every pilot job end to end and fails if any toast, hint, objective line, guide line or chip appears between start and finish.
2. A step that only makes sense to someone who already knows the arc. Every step passes the blind test (§9).
3. Speed or reflex deciding success, or one sibling beating the other. No timers on jobs; sneak rhythms are slow and readable; co-walk progress is shared.
4. Losing anything on failure. Being seen, falling, or a creature fleeing resets that step only, from a retry spot right by it. Carried items are kept.
5. A permanent purple trail or arrow doing the work. The scent trail is opt-in and last.
6. Something only legible to readers of the books. Clan flavour lives in the words; the jobs work in the everyday word set.
7. More clutter on the phone. The job box replaces the goals box while the job runs; it adds no new line, banner or chip.

## 4. Constraints

- **Determinism.** `createGoals` must keep making exactly three `walkRng` draws (co-walkers share `walkRng`). The job is chosen by a pure hash of `roomSeed` (room) or the place's walk count (solo), like today's errands (`world/reeferrand.js` `planReefErrand`). No new `walkRng` consumer. Scent trails laid by the job pass their own `rand` (never the walk's).
- **Resume.** A walk closed mid-job resumes at the same job and step. `restoreGoals` only rebuilds from `GOAL_POOL` today; the job row needs its own restore.
- **Size budgets.** Start-up gzip ceiling 720 kB (currently ~679). The job engine lives in its own lazy chunk; start-up may grow by at most ~1 kB (a loader). Per-place job content lives in each place's lazy stages:
  - Reef: total stages ~16 kB spare of 150; the story stage is the fullest. Reef jobs go in a **new lazy `reefjobs` stage**. Reef triangles are already over the street budget (row 74,200): **no new static geometry**; reuse existing models (Sela, octopus, glowfish, corals, divers) and at most a few tiny props.
  - Woods: about 620 triangles under its row of 70,000. **No new static geometry**; reuse cat, kitten, critter and clan-cat models. Raising the row needs the owner's OK.
  - Docks: chunk 36 of 110 kB, plenty of triangle headroom. Small new props are fine (sardine crate, barge cabin door, key).
- **Word sets.** Every player-facing line exists in the everyday set (`addPhrases`, literal ids) and, where it names clan things, has a family-set override. No series word in public files (`scripts/bundlewords.mjs`). Lines ≤ 90 characters.
- **Devices.** Touch, keyboard, game pad, TV and couch (split screen) layouts; reduced motion; graphics rungs down to "bare"; sound muted.
- **Co-walk wire.** Job step events ride the existing `area-life` channel (`areaLifeSender` / `credit(ev)`), at most a few per second.
- **Process.** Built by Sonnet/Haiku subagents from a detailed plan; Opus designs and does the final review. One or two builds at a time.

## 5. Approaches considered

1. **Hand-write each job in each place** (today's errand pattern: one pure file + one live file + one words file per errand). Maximum freedom per job, but every job rebuilds its own guidance, so the guidance stays inconsistent — the exact problem we're fixing — and ~60 jobs across 21 places is a lot of bespoke code.
2. **A shared job system, rolled out to all places at once.** Steps, guidance, start, row and finish built once; jobs are recipes. Right architecture, but we'd write ~60 jobs before knowing whether the size and guidance feel right.
3. **The shared system, piloted on three places (chosen).** Same as 2, but the first release has 9 jobs at the Docks (town, no errands), the Reef (has a story and errands) and the Woods (clan territory). The kids play them; we tune; then the remaining places get jobs. Slower to full coverage, much cheaper to correct.

The owner chose 3, and asked that new machinery be built wherever it makes the jobs more interesting, clear and fun — not limited by what exists.

## 6. How jobs fit the walk

- **Where the job sits: the goals box becomes the job (owner, 2026-11-29).** While a job is running, the goals box shows only the job:

  ```
   Help Momma cat find her kit      ← heading = the premise line
   ① ✓ 🐾                            ← done: a small picture stamp, no words
   ② ✓ 🌿
   ③ ○                               ← current / to come: blank
   ④ ○
  ```

  The player sees the goal, how many steps there are, and how far along they are, never what a step is. When the last step is done the box shows the finish line ("You helped Momma find her kit!") for about 6 s.
- **The three goals become "today's extras".** They are rolled exactly as today (three `walkRng` draws, the co-walk duo goal in slot 0 as today) and still advance and pay as today while the job runs, but they are shown on the pause card, not on the walk screen. When the job is finished (or the walk has no job) they take the goals box back. The jackpot stays "all three extras", unchanged. The job pays its own reward.
- **When a job is dealt.** Docks and Woods: from the first walk in the place (after the guided first walk of the game, which keeps its own goals). Reef: from the walk after Marlo's story is finished, and it **replaces the Reef's errand of the day** (the errand isn't dealt on a walk that has a job). Den: never.
- **Which job.** Pure pick from the place's recipe list by hash, never the job done on that device's previous walk in that place (solo). Room: by `roomSeed`, the same job for every cat in the room.
- **Reward.** A new award type `placejob`: 60 🐾 once a walk, plus a postcard in the place's album (the Reef's existing 12-postcard album; new albums for the Docks and the Woods). First completion of each job ever: +20 🐾 bonus and a journal line. (Errands paid 25; the bigger payout is intended.)
- **Turning it on.** Behind `?jobs=1` while it's being built; on by default for the three places once the owner has seen it, then the kids playtest.

## 7. The job model

A **job** is a recipe (plain data, one file per place):

```js
{
  id: 'docks-sardine',
  place: 'docks',
  icon: 'oldsalty',             // picture on the job box and Ready card
  premise: 'docks.job.sardine.premise',   // ONE line, phrase id
  finish:  'docks.job.sardine.finish',    // ONE line, phrase id
  glimpse: [ {x,y,z,lookAt}, ... ],       // 2-3 camera stops, ends at the goal
  steps: [ /* 3-5 steps, below */ ],
  ending: 'lantern-eats',       // finish scene id (place code)
}
```

A **step** has a kind and a **guidance contract**. The contract is required; a recipe with a step missing any of it fails validation (a unit test runs `validateJob` on every recipe):

| Field | Meaning |
|---|---|
| `kind` | One of the step kinds in §8 |
| `where` | Target point/area (and height for climb steps) |
| `handoff` | How this step announces itself **the moment the previous step finishes**: a positional sound, a sight event (something moves, lights, flies off toward it), a smell-puff, or a character's act (looks, walks, calls). Must be perceivable from where the previous step ended: within hearing range (sound) or in view and within sight range (sight). Validation checks the distances. |
| `beacon` | The steady world cue while the step is active: a repeating positional sound, the job sparkle on the target, a character pacing or watching. Never text. |
| `notice` | The point the cat's ears and head turn toward (usually the beacon). |
| `state` | What changes visibly when the step is done (item in mouth, lantern lit, creature follows). |
| `retry` | For steps that can fail: the spot the cat is returned to, right by the step. |
| `stamp` | The small picture that fills this step's blank in the goals box when it's done (a paw print, a leaf, a sardine). A picture only, never words. |
| `kidSays` | The sentence a kid would say at the hand-off ("I hear a kitten up high!"). **Never shown in the game.** Used by the blind test and code review. Required. |

There is **no player-facing text field** on a step.

## 8. Step kinds (the engine's building blocks)

Each kind is a small pure state machine (testable headless) plus a live part.

1. **Listen-and-find** — reach the source of a positional sound. Done on arrival within radius.
2. **Reach high** — get to a point at a height (climb/leap chains, or floating up at the Reef). Done when standing within radius and at height. Fall = no loss; the beacon stays.
3. **Sneak** — reach a target inside a **watcher's** guarded area without being seen. New watcher machinery (below). Seen → watcher reacts, cat hops back to `retry`.
4. **Follow** — keep near a moving creature that moves on only while the cat is within a band; it **waits** if she falls behind and **hides** if she rushes (running within the near radius). Done when it reaches its destination.
5. **Lead** — a creature follows the cat at a distance, but only while she moves slowly (walk or stalk); if she runs it stops and waits; if she gets too far ahead it sits and calls. Done when it reaches the target with her.
6. **Carry** — pick up an item and bring it to a target. Uses the existing mouth/carry system (`src/carry.js`) with `job: true` items. Dropping it leaves it where it fell (it never resets on its own).
7. **Search** — find N hidden items in an area; each gives itself away up close (rustle, glint, fleeing fish) and only up close. Any order.
8. **Watch-and-repeat** — something shows an order (glowfish visit corals in turn); she repeats it. Wrong order: everything dims and the show replays. Nothing lost.
9. **Hunt** — stalk and pounce a critter that bolts if she runs near it; a missed pounce sends it to a nearby spot, where she can try again.
10. **Wade/swim** — reach a point in water. (Most uses are a route inside another step; as its own kind it's for "fetch from the pool".)

**New machinery the kinds need** (none exists today):

- **Positional cue sounds.** A small WebAudio layer: a `StereoPannerNode` + distance gain per cue, panned by the angle between the camera's forward and the cue, so "it's to my left" is audible. A handful of synthesized cue voices (kitten mew, rat rattle, gull cry, bubble-chime, mouse squeak, call meow). Respects mute/volume. Off when muted, so sight cues must always carry the step alone too.
- **The cat notices.** An ear-aim API (ears turn toward a point; the animator's ear pose blends to it) and a head-aim that also works while walking slowly and can look down. A `notice(point, strength)` call: a short sharp "perk" (ears up, head snaps, 1.2 s) at a hand-off, and a sustained look while idle.
- **Watchers.** A watcher has a head direction, a slow **readable rhythm** (look one way for 3–5 s, a 0.8 s "chin lift" tell, turn, look), a view cone (depth/side like `marketrules.js stallSees`, shrunk when stalking), and **hides** (behind props, under things, up high). When near a watcher (≤ 8 m) a faint ground shading shows the cone so the kid can learn the rule; it fades when she's hidden. A spotted reaction (stamp + shoo, bark, squawk) and the hop back.
- **Creature movers** for Follow, Lead and Hunt: wait/hide/flee behaviours on top of the existing critter and cat models.
- **The job sparkle.** One shape (small four-point twinkles drifting up), one colour, used for everything that belongs to today's job, and nothing else. The colour must read against grass, grey pavement and the blue Reef, and differ from the violet quest trail, the yellow Twitchy Nose trail, the pink collectible orbs and the golden mice. Chosen by a contrast check across the three places (builder's job; picture sheet for the owner).
- **The help ladder** (per step, automatic, no words). "Progress" = a step event, or the cat getting meaningfully closer to the step's target (best distance improved by ≥ 3 m). The clock pauses while paused, in a menu, or riding.
  - **Rung 1 — ~40 s without progress:** the cat perks (ears + head toward the beacon); the beacon pulses brighter and its sound repeats louder.
  - **Rung 2 — ~90 s without progress, and the player isn't moving the cat:** the cat walks 3–4 m toward the target by itself, stops, and looks back at the camera with a tail flick. Any input cancels it at once.
  - **Rung 3 — only when asked** (the sniff key, standing still to sniff, or tapping the job row on touch / the pad's sniff button): a scent trail in the job colour toward the step's target. During a job, sniffing **does not** show its usual "You smell something…" toast.
  - Progress resets the ladder. The rung timings are constants to tune after the playtest.
- **Start: premise + glimpse.** The premise line goes on the existing Ready card (no new card). The glimpse is a 3 s camera move through the recipe's stops, skippable with any input; under reduced motion it's a still framed view of the goal for 2 s. On a resumed walk there's no glimpse.
- **The job box.** A new mode of the goals box (§6): heading = premise line, one numbered row per step, blank until done, then filled with the step's `stamp` picture (a small pop when it fills: the per-step reward moment); the current row pulses gently (still under reduced motion). The box holds no other text. On phones it is shown whole (it is short); on TV it uses the goals column. The extras appear on the pause card under a small "Today's extras" heading while the job runs.
- **Finish.** A short scene (2–4 s, place code), the finish line as one toast, the reward popup, the postcard. Under reduced motion the scene is a still.
- **Muting other guidance during a job step.** Generic hints (`src/hints.js`) that would point at something else, the Reef's written guide, and the errand line stay quiet while a job step is active.

## 9. The blind test (how a job earns its place)

Two levels, both required before the pilot ships:

1. **Agent blind test (in the plan, automated where possible).** For every step of every job: a picture sheet from the hand-off spot (the moment the previous step ends, camera behind the cat, sound described in one plain sentence since pictures can't carry it: "a kitten's mew from the upper left"). A fresh Haiku or Sonnet agent that has **not** seen the recipe is asked "You are a cat in this game. What would you do next, and where?" A step passes if the answer names the right target and action. Fails go back to the recipe (stronger hand-off, better beacon), never to text.
2. **Kid playtest.** Add a section to `docs/PLAYTEST-SCRIPT.md`: each kid plays one job per pilot place; the grown-up notes every pause over ~20 s and what the kid said. Plus the device log (below).

**Device log.** A local, device-only record per job: time per step, highest help rung reached per step, retries, and whether the job was finished or abandoned. Shown in Game settings' "What gets used" area, so the owner can see where the kids got stuck without asking them. No upload.

## 10. The pilot jobs

Nine jobs. Coordinates are from the recon (x east, z south). Exact spots, rhythms and radii are the builder's to tune, then checked by the blind test.

### The Docks (town harbour; chunk has room; small new props allowed)

**D1 — Old Salty's sardine** (sneak, carry, climb)

*Old Salty* is a new job-only dock cat (owner, 2026-11-29): a big, scruffy, one-ear-nicked harbour tom made from the cat body, present on the crane only on walks dealt this job. "Old Salty" is a placeholder; the kids may rename him. Lord Lantern, the Docks' rare legendary stray, is untouched and still turns up on his usual odds (if both are present, they are two different cats).
1. *Listen/See* — Old Salty on the crane cab (-17,-13,y5.4) stares at the fish market; gulls wheel over the shed (6.5,-23.5). Reach the market yard. Kid: "The cat wants the fish!"
2. *Sneak* — the fishmonger watches the sardine crate; crates and a barrow are hides. Reach the crate unseen.
3. *Carry* — sardine in mouth; Old Salty stands and calls from the crane (positional).
4. *Reach high* — climb chain C (crate → container → deck → cab, 4 hops) and drop it at his paws.
Ending: he eats, purrs, slow blink.

**D2 — The rat with the key** (search, hunt, follow)
1. *Listen-and-find* — a rattle from the dark alley (-15.6,16.6). Kid: "Something's rattling in the alley."
2. *Search* — three rat holes along the alley walls; each squeaks when she's close; the third rat bolts with a glinting key.
3. *Follow* — the rat runs, stops and looks back when she falls behind, hides if she rushes it; route over the plank bridge (-24,0) to the container yard (-30,-10).
4. *Hunt* — the rat cornered by the containers; stalk and pounce; it drops the key and scampers off (unharmed).
5. *Carry* — the key to the moored west barge (-14,0); its cabin door swings open: a surprise inside (a found-outfit-style prize or a box to sit in, builder's choice from what fits).
Ending: the barge's lantern lights.

**D3 — The kitten on the roof** (listen, climb, carry)
1. *Listen-and-find* — a mother cat on the quay calls; a thin mew answers from the north warehouse (20,16). Kid: "There's a kitten somewhere over there."
2. *Reach high* — at the warehouse the mew is overhead; the kitten peeks over the parapet. Climb chain A (5 hops) to the roof tank (18.6,13.6,y6.2).
3. *Carry* — pick up the kitten (it mews in her mouth; the mother calls back, positional).
4. *Listen-and-find* — carry it down and across the main bridge to the mother at the quay.
Ending: the kitten nuzzles its mother; she grooms it.

### The Reef (after Marlo's story; replaces the errand of the day; no new static geometry)

**R1 — Sela's lost hatchling** (search, follow, lead)
1. *See* — Sela, normally on her slow loop, circles fast at the edge of the Kelp Garden and keeps turning toward it. Kid: "The turtle's looking for something in the seaweed."
2. *Search* — seahorses scatter from the kelp where the hatchling is; up close the kelp rustles.
3. *Follow* — the hatchling darts off and hides in the kelp if she rushes; approach slowly until it calms (it turns to face her).
4. *Lead* — it follows her slowly back to Sela.
Ending: the hatchling tucks under Sela's flipper; they swim off together.

**R2 — The divers' camera** (listen, sneak-light, carry, reach high)
1. *See* — a white flash pulses from the Deep (-36,-33). Kid: "Something's flashing down there!"
2. *Listen-and-find* — near the Sunken Boat the flashing comes from the octopus den (-36.3,-24.5): the octopus holds the camera.
3. *Sneak (soft)* — the octopus inks and jets to the other den (7,-10) if she comes in fast; creep close.
4. *Carry* — it won't give the camera up; it eyes her shiny things. Bring it a piece of sea-glass (any of reef-6..8); it swaps.
5. *Reach high* — carry the camera up to the divers, who loop at 3 m or higher over the sand east of the Coral Garden; float up to them.
Ending: a diver takes a photo of her (it goes in her album).

**R3 — The dark lanterns** (follow, lead, watch-and-repeat)
1. *See* — at walk start the three lantern corals (12.5,-15.5), (16.6,-19.6), (21.2,-16.4) are dark; a faint glow pulses from the Glow Cave cleft (-39,-37). Kid: "The lights went out… there's a glow over there."
2. *Reach* — the glowfish school sleeps in the Glow Cave; it wakes when she arrives.
3. *Lead* — the school follows her wake (slow movement) out of the Deep to the corals.
4. *Watch-and-repeat* — the fish circle the corals in an order (a different order each walk, from the job hash); she touches them in that order. Wrong order: dim, replay.
Ending: the coral parade (reuse the story's parade, shortened).

### The Woods (clan territory; no new static geometry; two word sets)

**W1 — The lost kitten** (listen, wade/route, search, lead)
1. *Listen-and-find* — at the walk start the camp (2,-43) is far north; the glimpse shows a mother cat pacing at the camp edge. A thin mew comes from the south strip. Kid: "A kitten is crying somewhere."
2. *Listen-and-find* — the mew leads down the faint trail to the sandy hollow (-14,71).
3. *Search* — the kitten is in the hollow and can't climb its 0.72 m bank; the two gaps (N and SE) are the way out. She finds the kitten, then finds a gap it can manage (the kitten trots to the gap she stands in).
4. *Lead* — lead it all the way to camp, crossing the river by the log bridge or the stepping stones (the kitten won't swim; she must pick a dry crossing).
Ending: the mother grooms the kitten; the camp kits tumble round it.

**W2 — Border trouble** (sniff, follow, sneak, reach)
1. *See* — a clan warrior at the north path (46,-20) sniffs the ground and bristles, looking north. Kid: "Something's wrong up there."
2. *Follow (scent)* — sniffing at that spot shows a strange scent in the rival's colour (this is the one job where sniffing is part of the job, not the help ladder); it leads to the Moor border.
3. *Sneak* — the Moor cat lurks inside the border by (40,-45), watching; stalk close enough, unseen, to see it slip out through a gap.
4. *Reach* — mark the two border posts by the gap (woods-moor-path (43.4,-47.5) and woods-moor-river (25.5,-47.5)).
Ending: the warrior relaxes and touches noses with her; in the family set the leader acknowledges her from the camp.

**W3 — Hungry elders** (hunt, carry, wade)
1. *See/Listen* — the elders at camp grumble, looking toward the clearing; mouse squeaks from the brambles south of the clearing (positional). Kid: "The old cats are hungry."
2. *Hunt* — stalk and pounce a mouse in the brambles (-9,25)→(-4,30).
3. *Carry* — bring it back to the camp's food pile, crossing by a dry route.
4. *Wade + Hunt* — the elders still look hungry and one looks toward the spring pool; a fish flicks in the spring pool (-6.2,77.6): wade in, pounce it.
5. *Carry* — back to camp.
Ending: the elders eat and share tongues with her.

(W3 is the longest; the builder may cut step 4–5 if playtests show it's too long.)

## 11. Co-walk

- Both cats get the same job (hash of `roomSeed`). Step progress is **shared**: any cat finishing a step advances it for both (an `area-life` event `{kind:'job-step', job, step}`; the receiver advances and pays nothing extra, then each device pays its own finish reward when the last step completes).
- A carried job item is held by one cat; the other can't take it. Either can do sneak or climb steps; a watcher spotting one cat sends only that cat back.
- Leads/follows key on the nearest cat.
- Couch (split screen) works the same; the glimpse plays once in the shared view.

## 12. Saved state

- Per place: the last job dealt (for "never twice running"), a count per job finished, the album bits.
- Mid-walk resume: job id, step index, the step's own small state (items found, carried item id), the help-ladder clock (reset to 0 on resume is fine).
- Sanitised and merged like other place state (`progression.js` sanitisers, `catmerge.js` unions/max).

## 13. Decided vs left to the builder

**Decided in this conversation (owner):** pilot on Docks/Reef/Woods; longer and harder; shared system with recipes; new machinery welcome; no cue cards or step toasts (anti-goal 1); help ladder without words, scent trail opt-in and last; the blind test.

**Owner, later in the conversation:** while a job runs the goals box *is* the job (premise heading, numbered blank steps filled with a picture stamp when done, finish line at the end); the three goals become extras on the pause card until the job is done.

**Owner chose:** D1's sardine goes to a new job-only dock cat (placeholder "Old Salty"); Lord Lantern stays a rare legendary find.

**My calls (owner to check while reading):**
- The job pays 60 🐾 + postcard; +20 on a job's first completion ever; the jackpot stays "all three extras".
- Reef jobs replace the Reef's errand of the day (errand code kept behind a switch).
- Docks and Woods jobs from the first walk there.
- The premise goes on the existing Ready card, not a new card.
- Rung timings 40 s / 90 s to start.
- Rung 2 moves the cat a few steps by itself (cancelled by any input).
- Watcher cones are faintly shaded on the ground when near (teaches the rule without words).
- Device-only stuck log shown in "What gets used".

**Left to the builder (with the plan's guidance):** exact spots, radii, rhythms, cue voices, the sparkle colour (by contrast check), finish-scene staging, the D2 barge surprise, file layout within the constraints above.

## 14. Settled after the builder check

A reviewer read this doc as the builder. Its questions, and the answers (all my calls unless marked):

1. **The job is its own object, not a goal.** (Revised after the owner chose the job-box layout, §6.) `session.job` holds the recipe id, the step index and the step's state; the goals object is untouched (three draws, `note()`, jackpot, duo goal all as today). The HUD gets a job-box mode that `session.job` drives; `hud.setGoals` keeps drawing the extras when no job is running.
2. **Resume.** Goals resume exactly as today. The job resumes from its own saved block (§12); an unknown job id drops the job for that walk rather than crashing.
3. **Rooms.** Unchanged from today for the goals (duo goal in slot 0 of the extras). The job is shared as in §11.
4. **Sound is never the only cue.** Validation requires every `handoff` and every `beacon` to include a **sight** component; sound is an extra. Muted play must pass the blind test with pictures alone. Examples: D2's rattle comes with a tin can wobbling and dust puffing at the alley mouth; W1's mew comes with the mother cat walking to the trailhead and staring down the trail, and ferns twitching at the hollow.
5. **Who the characters are.** Job NPCs reuse existing models: cats from the cat body (any coat; kittens at the Ribbonkit kitten scale), people from the shared people kit (the Docks already loads it, so the fishmonger is a people-kit figure with a head-turn), rats/mice/fish from the critter kit, Reef creatures from their existing models. Small Docks props (sardine crate, key, barge cabin door with a tiny interior) are inside the Docks budget. The Woods and Reef get no new static geometry.
6. **The cat notices.** `aimHead` gains a separate `notice` mode (allowed while walking at stalk/walk speed, may look down) without changing the existing `follow`/`requestPet` behaviour, which keeps its tests. Ears get a new aim blend in the animator. Both are tested on all breeds including Hagrid (a hen: ears are skipped).
7. **Reef entry.** "Story finished" = the same check the errand uses (`normalize(state.reef).step >= STEP.done`). When a Reef walk has a job, the errand of the day is simply not created (one check where the Reef's story life builds the errand), so its once-a-walk log key is never used. `?jobs=0` restores the errand.
8. **Reef reuse.** R2's sea-glass is a job carryable placed at one sea-glass spot (not the collectible itself, which stays collectible). R3's "glowfish" are the errand's fish-school mover recoloured to glow (no new mesh); the ending reuses `world/reefparade.js` `paradeAt(k)` shortened.
9. **Saved state** follows the existing per-place state pattern (`state.reef`-style field per place, sanitiser in `progression.js`, union/max in `catmerge.js`). Bump the save version only if that pattern requires it.
10. **Reward total.** A finished job pays **60 🐾** (`placejob`), +20 on a job's first completion ever. It is not a goal, so no goal award is added on top.
11. **W2.** The rival's scent uses the rival clan's existing colour. The lurking Moor cat stands inside the Woods (x 40, z −45; Woods bounds are ±50), so no border-crossing machinery is involved; it leaves past the posts as scenery.
12. **W1 needs the Woods' south strip,** which exists only with "bigger areas" on (on by default in browsers and the app; `?grow=0` turns it off). With the strip off, W1 is left out of the Woods' rotation.

## 15. Done looks like

- With `?jobs=1`, each pilot place deals one of its three jobs per walk, never the same one twice running; each job is playable start to finish on keyboard, touch and pad; co-walk shares progress; resume restores the step.
- No text appears between premise and finish (test enforced).
- Every step passes the agent blind test; picture sheets of every hand-off sent to the owner.
- Budgets green: start-up ≤ +1 kB, new lazy chunks under their ceilings, Reef and Woods triangle rows unchanged, full suite green.
- Owner sees it on his devices, switches it on for the three places, and the kids play the playtest section.
