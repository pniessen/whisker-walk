# Trials for the other movement skills: design

Status: decisions made 2026-12-06 (§8); slice 1 and step 0 in build. This is step 5 of the "later steps" in
`docs/superpowers/specs/2026-12-03-skill-trials-design.md` (the Long Leap pilot, live). Read that spec first. This one only
says what changes for the other skills.

## 1. Where things stand

- There are 14 skills (`src/skills.js`). Since the cat-stats work (`docs/superpowers/specs/2026-12-03-cat-stats-design.md` §5),
  each skill opens at a star on one stat (`src/catstats/milestones.js`). The skill then belongs to that cat.
- **Long Leap** is the only trial skill (`trial: true`). Reaching Agility 3 makes its trial ready. Passing a course on the
  Rooftops or at Lighthouse Point earns it, and the cat leaps the lantern-roof gap or the Gull Rock gap as the finale.
- **The other 13 arrive silently.** `hasSkill` grants them as soon as the star is reached, and `src/game/bornskills.js` writes them
  to the walked cat's record at the next walk's start. The only sign is the unlock card.
- **Most of them open nothing.** Spring Paws, Tightrope Tail and Long Zoomies make a move better. Sea Legs is pinned as
  "a shortcut, never a key" (`test/water.test.js`). Sure Claws opens about 49 climbable props, and none of them carries a find or a view.
  So a child who earns them has nothing she wanted and nothing to go and do.

The owner's rules for this step:
- Skills stay passive upgrades of moves she already has. There are no new buttons or combinations.
- Guidance is built into the world: want before path, path before help, help before words. No toast streams.
- It must be a game: things to do, problems, rewards, reasons to return.
- The players are a young reader Warrior Cats fan and a young reader. Both word sets must work.

## 2. The skills and their trials

### 2.1 Movement skills: a trial each, in two slices

Each trial follows the same pattern as the pilot:
- the route uses only moves she already has;
- the clock is a ring, and failing costs nothing;
- the last hoop sits at the keyed spot, and on a pass the cat does the new move at once as the finale.

| Skill (stat, star) | The trial, in one line | Host place | The want (seen before she can do it) | The key (what passing opens) |
|---|---|---|---|---|
| **Slice 1** | | | | |
| 🦘 Spring Paws (Agility 2) | **Garden hop:** bins, fences and the shed in one run without touching the ground. The hazards are a sprinkler's sweep and a dozing dog that wakes behind the fence. | Neighborhood | A bird's nest with a glint on the shed roof, one hop too high. The cat crouches, wiggles her rump and doesn't go. 🦘 on the gutter. | A keyed perch on the shed roof: the nest (a find), a golden mouse, a view. |
| 🎪 Tightrope Tail (Agility 3) | **Washing-line run:** a ridge, a gutter, a plank, then the long line, with gusts swinging the line and pigeons on a landing. | Rooftops | A new high line from the roof terrace to a chimney nook, with a kitten's lost toy pegged at the far end. She steps on, wobbles and steps back. 🎪 on the first post. | That line (`requires` on a crossing) to the chimney nook: the toy (a find), a golden mouse, a view. |
| 🧗 Sure Claws (Agility 4) | **Park climb:** benches, the wall and the higher seats in one run, with squirrels that scold and burst and a branch that sways in the wind. | Park | Squirrels race up the big tree to a drey with a glint. She scrabbles at the trunk and slides down. 🧗 on the trunk. | The tree's top fork: the drey's glint (a find), a golden mouse, a view. The 49 existing claw perches stay as shortcuts. |
| **Slice 2** | | | | |
| 🌊 Sea Legs (Courage 3) | **Rock hop:** shallows and rocks along the beach to the last rock, between waves, with gulls on the landing rocks. | Seaside | Something glinting on an offshore rock where a seal sunbathes. She paddles to the shallow line and stops, as she does today. 🌊 on a buoy. | The seal's rock: a message in a bottle (a find), a golden mouse, a view. |
| 🚧 Fence Runner (Agility 5) | **Paddock fence:** post to post round the goat paddock. Goats butt the posts and hens flap up. This is the last trial and the hardest. | Farm | An egg on the far post of a fence run across the paddock to the hayloft door. The posts are too far apart for her. 🚧 on the first post. | A keyed perch chain to the hayloft: the egg (a find), a golden mouse, a view over the farm. |
| 💨 Long Zoomies (Speed 3) | **Squirrel race:** beat the squirrel down the long path through the hoops. A jogger's bell warns that a runner is about to cross. Only the clock can fail her. | Park | Every Park walk, a squirrel dashes past her down the long path and wins. | A weak key (decision D2): she can now beat the squirrel on any walk, and its acorn stash at the finish pays a find once. |

Props the table names that a place lacks today (the seal and buoy at the Seaside, the drey, the nest, the high line) are new dressing at the keyed spot, part of its small data edit. All six places are in the one edition today, and Neighborhood, Park and Farm are among the first places a child unlocks. Spring Paws,
Sure Claws and Long Zoomies can therefore never be stuck waiting on a place she hasn't bought. Sea Legs needs the Seaside, and
Tightrope Tail needs the Rooftops. Until then the sheet says where to go, which is itself a reason to go there.

### 2.2 The other six skills: no trial for now (decision D2)

These are senses, social and mischief skills. The pilot spec calls them "helpers", not keys. My recommendation: they keep opening
at their star, with today's card. If the owner wants them later, here is one line each:

- 👃 **Twitchy Nose** (Senses 2): follow a fading scent through the Woods to five hidden finds before it's gone.
- 🐱 **Whisker Sense** (Senses 3): find the golden mouse in the dark Crystal Cave by the shimmer alone, in time.
- 🌙 **Night Eyes** (Senses 4): cross the Old House at dusk with the lamps out, lighting five lamps on the way.
- 💕 **Charmer** (Heart 2): win over a shy stray in three slow, quiet approaches.
- 📣 **Far Call** (Heart 3): call three lost kittens home across the Moor before the light goes.
- 🎁 **Gift Paws** (Heart 4): leave gifts at three scenic spots in one walk for a friend to find.
- 💥 **Big Swat** (Courage 4): topple five crate stacks at the Docks, each in one swat, before the clock runs out.

## 3. Build slices

**Step 0, the write-ahead (tiny and invisible; needs the owner's yes, §6).** At each load, every owned cat, awake or asleep, gets
the skills her stars already give written into her own record. This ships at least a week before slice 1.

**Slice 1: Spring Paws, Tightrope Tail, Sure Claws.** All three are Agility skills and all use the pilot's rule ("feet on the
ground below the course"). The engineering:
- generalise the runner (§5.1);
- add per-place course chunks;
- add one new hazard kind, the sprinkler;
- add a `requires` on crossings (Tightrope's line);
- reuse the existing `requires` on perches (Spring Paws, Sure Claws).

Then the three want moments and keyed spots.

**Slice 2: Sea Legs, Fence Runner, Long Zoomies.** These need two new fail rules: "a wave washed you back" and "clock only".
- Two more hazard kinds: a goat's butt and a crossing jogger.
- The finale can now be a swim to a point.
- `test/water.test.js` gets a named exception for the seal's rock.

**Slice 3 (only if D2 says so):** the six helper skills of §2.2. Each would need its own small rule, so each is costed separately.

Each slice is one PR with the save gate already passed (step 0). Each ends with the same playtest as the pilot.

## 4. How the want shows (the guidance ladder)

The order in every place is the pilot's: the thing first, then the way, then help, and words last.

1. **Want.** The keyed spot is in sight from where she normally walks, and has something on it: a glint, a creature, a toy.
   Near its edge the cat does a short "can't" motion on her own: she crouches and backs off, wobbles, slides down, or stops at
   the shallow line. The skill's badge (`ICONS` in `src/ui/skillbadgewords.js`) floats over the edge. There is no toast.
2. **Path.** The place's own life draws her along the route she *can* do. The hens, the squirrels and the pigeons already move
   between perches. The course's start shows a soft marker with the skill's badge, but only once the trial is ready.
3. **Help.** The home card's milestone line already reads "Trial ready!" (`nearestMilestone`). The Skills sheet adds one line per
   ready skill, for example "Trial ready: look for 🌊 at the Seaside". The place name comes from the word tables. This is
   information, not a button.
4. **Words.** The offer pop-up is the only card. It appears at a quiet moment in the host place, as in the pilot
   (`quietMoment` in `src/trials/hookup.js`).

Each once-per-save want moment (the squirrels racing up the tree, the toy blowing onto the line) is keyed to its find's "seen" flag
in the journal, as the pilot's pigeon drop is. There is no new save key.

**Two trials ready in one place** (the Rooftops can hold Long Leap and Tightrope Tail): one offer per walk, the lower star first.
Each course keeps its own marker, so the other is one step away.

## 5. How it works (generalising the pilot)

### 5.1 One runner, many courses

- **The runner reads the skill from the course.** It no longer hard-codes `'long-leap'` (`src/trials/index.js`). The offer, replay
  and sheet lines take the skill's badge and name: `phrase('trial.offer', icon, name)`. Skill names read the same in both word sets.
- **Courses load per place.** The runner imports `src/trials/courses/<area>.js` only for the place being walked. Each file holds
  that place's courses, props and want moments, so a walk downloads only its own place.
- **Each course states its fail rule:**
  - `ground`: the pilot's rule, feet on the ground below the course;
  - `washed`: a wave carried her back to the sand;
  - `clock`: only the clock can fail her.
  A hazard hit is always a soft tumble, then the fail card ("Whoops! Try again?", Again or Stop), exactly as today.
- **A course states its finale:**
  - `{ gap }`, as in the pilot;
  - `{ crossing }`: walk onto the keyed line;
  - `{ perch }`: the keyed climb;
  - `{ swim: {x, z} }`: the first swim out.
- **Perch courses** (Spring Paws, Sure Claws, Fence Runner) find "on the ground" from the climbing state in `src/climbing.js`:
  not perched, at ground height. The hoops sit over perches.
- **The clock** grows with the skill's own stat (`clockScale` reads `MILESTONES[id].stat`, not Agility alone).
- **Passing** grows that stat by +0.5 through the existing `growSeam.feat(..., 'trial', ...)`, and writes the skill to the cat's
  record through `writeSkills`, the one writer.
- **Solo walks only,** as in the pilot. No network events, and no changes in `src/coop/`.

### 5.2 Hazards

The six existing kinds (`washing`, `sleeper`, `flock`, `wave`, `wind`, `gulls`) cover most of it. Three new kinds:
- `sprinkler`: a sweep across a stretch. The tell is a gurgle, then the head turns.
- `butt`: a goat bumps one post. The tell is a lowered head and a hoof scrape.
- `crosser`: a jogger crosses a stretch of path. The tell is a bell ring.

Every kind:
- runs on a fixed rhythm with a tell of about 1 s, so a child can learn it;
- exists only while a trial runs;
- has its motion shortened under reduced motion, with the tell kept.

Props borrow each place's life read-only, through small interfaces in new files. They don't grow world files.

### 5.3 Keys

- **Crossings gain `requires`,** mirroring gaps, in `src/traversal.js`. `moveAbilities` already carries `steady`.
- **Perches already support `requires`** (`perchAllowed` in `src/climbing.js`). A keyed perch now also carries a `vantage`, so
  climbing it counts as a view.
- **Every keyed reward** (a golden mouse id, find ids, a view key) extends the existing allowlists, the same way each new place has.
- **The reachability tests** get a named `SKILL_KEYED` list per place: each entry and its skill, as the pilot did. Everything else
  stays reachable with the base moves.
- **No story step is keyed** in this step. The Long Dry river already treats Sea Legs as a way round, and that stays.

## 6. Saved state

**No new field and no sanitiser change.** But one data step comes close enough to "a migration" that it goes on the owner's yes list.

- **The problem.** Turning on `trial: true` for a skill makes `hasSkill` read only the cat's record. A cat whose stars reached
  the skill, but who hasn't walked since (often a sleeping cat), has it only through her stars today. After the switch she would
  lose it, and "an earned skill is never taken away".
- **Step 0 (recommended).** At every load, for every owned cat (awake and asleep), write the non-trial skills her stars already
  give into `catStats[id].skills`. This is today's `settleBornSkills` widened from the walked cat to all cats, with no card.
  - It changes nothing anyone can see: `hasSkill` already says yes to every one of them.
  - Shipped a week or more before slice 1, it means every switched skill is already written down.
  - Skills reached after the switch go through the trial, as intended.
  - The shape is unchanged (`catStats[id].skills`), and cross-device merge is unchanged (`catmerge.js` takes the union per cat).
- **The rare hole.** A device that never loads the step-0 build before slice 1 lands, on a cat walked only on that device. Cloud
  merge closes it as soon as any other device has run step 0.
  - An old client (an iPad not yet refreshed) keeps granting by star and writing it down. The game then errs toward granting,
    as the pilot does.
- **The alternative (D4, option B).** `state.trialRule` may also hold `2`, and a one-time pass at the switch writes the skills.
  That is a sanitiser change (today it keeps only the number 1), so a save-shape change. Merge by maximum already exists.
- **Nothing else is saved:** no attempts, no times, no trial in progress, no new flags for the want moments.

## 7. Start-up cost

- **Start-up gains only:**
  - the `trial: true` flags;
  - the `COURSE_AREAS` table in `src/game/trialhook.js` (one line per skill);
  - step 0's loop.
  Together that should be under 0.3 kB gzipped. Start-up is 690 kB against the 720 kB ceiling, with 0.5 kB of recorded slack.
  `npm run headroom` must not move beyond noise.
- **The runner chunk** keeps its 25 kB ceiling (`TRIAL_GZIP_CEILING_KB`). Generalising it should not add more than about 2 kB.
- **Per-place course chunks** (`src/trials/courses/<area>.js`: courses, props, want moments) are new lazy entries with a new
  ceiling, proposed at 8 kB each. `scripts/buildjson.mjs` fails a build that folds one into start-up.
- **The keyed spots' dressing** (a nest, a line, a buoy, a toy) sits in the area's own chunk, kept small. The trial props sit in
  the trial chunk, so the area triangle budgets barely move.

## 8. Decisions for the owner

**DECIDED 2026-12-06 by the owner:** D1 (a) start now, without waiting for the Long Leap playtest. D2 (b) the seven movement
skills get trials (Long Leap is done); the six senses, social and mischief skills keep opening silently at their star.
D3 (a) Spring Paws becomes a trial, offered no earlier than the walk after the guided first walk. D4 (a) step 0, the
write-ahead (no new field, no sanitiser change; not `trialRule: 2`). D5 (a) one place per skill for now. The options below
are kept for the record.

**D1. When to build.**
- (a) Now.
- (b) After the kids' playtest of the Long Leap pilot (spec §9): do they notice the badge, take the offer, and how many tries
  does a pass take?
- **Recommend (b) for slice 1, with step 0 shipped now.** Step 0 is invisible, and the playtest decides clock lengths and hazard
  counts for every course that follows.

**D2. Which skills get trials.**
- (a) Only the five the pilot named as keys: Spring Paws, Tightrope Tail, Sure Claws, Sea Legs, and Long Leap (done).
- (b) All seven movement skills: (a) plus Fence Runner and Long Zoomies.
- (c) All 13.
- **Recommend (b).** Fence Runner has a real key (the hayloft). Long Zoomies' race is cheap and is the most "game-like" thing on
  the list, even though its key is weak. The senses and social skills are helpers: give them trials only if the playtest shows
  the children want more.

**D3. Spring Paws as the first trial.**
- It opens at Agility 2, which many cats are born with. As a trial skill, a new cat would meet a trial in her first walks
  instead of holding the skill from birth.
- (a) Make it a trial, offered no earlier than the walk after the guided first walk.
- (b) Leave Spring Paws a born skill and start trials at 3 stars.
- **Recommend (a).** It gives a new player a real goal in the first place she has, and its course is the shortest and gentlest.
  It also teaches the trial pattern before the harder ones.

**D4. Keeping earned skills when a skill becomes a trial skill** (a save step, so the owner's yes is needed).
- (a) Step 0, the write-ahead: no new field and no sanitiser change, shipped a week or more before slice 1.
- (b) `trialRule: 2`, with a one-time pass at the switch. A sanitiser change.
- (c) Nothing: rejected, because sleeping cats would lose skills.
- **Recommend (a).**

**D5. How many places host each trial.**
- (a) One place per skill now, as in the §2.1 table. A second place (Docks canal for Sea Legs, Old House plank for Tightrope
  Tail, Farm fences for Sure Claws) can come later, once the first is liked.
- (b) Two places each, as the pilot has.
- **Recommend (a).** It is about half the work, and the playtest tells us whether a second place gets used.

## 9. Done looks like

- **For each skill in a slice, on a new save:**
  - she sees the want and the badge without help;
  - she grows the stat, and the trial becomes ready;
  - she gets the offer in the host place, and fails once by each hazard and once by the clock;
  - she passes, sees the unlock card and the finale move, and reaches the keyed spot and its rewards.
- **An existing save** keeps every skill it had on every cat, sleeping cats included. A test loads a save from before step 0,
  runs step 0, switches the slice's skills, and checks that nothing is lost.
- **Each course can be done with the base moves.** A test walks it, as `test/trials.courses.test.js` does for the pilot, using
  the traversal flood for crossings and gaps, the perch reachability check for climbs, and the water data for the rock hop.
- **Ordinary walks are unchanged,** and a test pins it: no hazard, fall or marker outside a trial, apart from the want moments
  and the badges.
- **Touch, keyboard and controller** all reach the offer and fail cards. Every word goes through `phrase()` in both sets, and
  all HTML through `escapeHtml`.
- **All gates are green:** `typecheck`, `anycheck`, `filesize`, `cycles`, `fnlength`, `lint`, `test:quick`, the full suite,
  `build` and `headroom`.
  - `src/game/walk.js`, `src/progression.js` and `src/player.js` stay line-neutral.
  - The keyed spots in `src/world/` are small data edits, merged over the other session's beauty passes.
- **Then a playtest with both children,** one slice at a time. Note which wants they notice, whether they take the offers, how
  many tries a pass takes, and whether they go back to the keyed spots.
