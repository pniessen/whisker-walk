# Skill trials: design

Status: design, agreed with the owner on 2026-12-03 in conversation. Not built. Pilot: **Long Leap**, with a trial course on the **Rooftops** and one at **Lighthouse Point**.

## 1. Why

The owner, on 2026-12-03: "It's a good visual experience, but a 'game' needs things to do, problems to solve, rewards, and a reason to come back other than cool visuals."

The fun review of the same day (`docs/fun-review-2026-12.md`, draft PR #65) scored "mastery and progression" 2/5. It called the 14 skills (`src/skills.js`) "the best idea here", but they are quiet. Three things hold them back:

1. **They are earned by repeating, not by doing well.** Every skill is "do X N times". A child earns one by accident.
2. **They open almost nothing.** The catalogue's rule is "STILL A SHORTCUT, NEVER A KEY" (the Sea Legs note in `src/skills.js`). Only Long Leap gates anything:
   - three Rooftops gaps (`gaps` with `requires: LONG_LEAP_ID` in `src/world/roofsplan.js`), one of which leads to the lantern roof, which is empty;
   - Gull Rock at Lighthouse Point (`long-gull-out` / `long-gull-back` in `src/world/lighthouseplan.js`), a bonus scenic spot.
3. **The cat gets better; the child doesn't.** A leap can't be missed: `planHop`/`hopAt` in `src/traversal.js` land exactly every time, and `balanceStep` only ever steps off at a crossing's end. The daily zoomies race is the only thing that tests the player.

Competence ("I got better at this") is one of the three needs that keep players playing (Self-Determination Theory; Ryan, Rigby & Przybylski 2006), and it is Whisker Walk's weakest.

## 2. Where this fits: stories lead, skills serve them

The owner decided this on 2026-12-03. It frames everything below.

- **Two tracks feed each other.** **Stories and jobs** are what the child did, and the main reason to play: the place stories (Pip, Marlo, Lumi, Mossy, Tilly, Nutmeg), the job places and the place jobs. **Skills** are what the cat can do.
- **Skills serve the stories.** **Movement skills are keys**: Long Leap, Sea Legs, Sure Claws, Spring Paws and Tightrope Tail reach places and story steps that are otherwise unreachable. **Senses and social skills are helpers** that make tasks easier: Twitchy Nose's trail, Far Call, Whisker Sense.
- **A skill is also a challenge in its own right.** It is earned by practice and then a trial, and it is celebrated.
- **A child should see what a skill is for before she earns it.** The locked thing is visible and wanted first.
- **Practice comes from playing.** Doing the stories and jobs fills the skill bars. Later, the three walk goals become an optional nudge toward the skill she currently needs (not in this pilot).
- **Guidance is built into the world, not delivered by cue-card toasts.** The order is: want before path, path before help, help before words. A brief **preview card** when a walk starts in a place is welcome (the owner, 2026-12-03): it gives the setup, not the full arc, which is the existing story card (`docs/superpowers/specs/2026-11-28-story-cards-design.md`). What is not wanted is an endless series of in-walk cue toasts, which is repetitive and crowds out real play. The standard is being written as `docs/guidance.md` by a separate session (branch `guidance-audit-2026-12`). This design follows it.

**Later steps, each its own design and PR, not part of this one:**
1. Switch the place jobs on (the review's #1).
2. Second-tier, harder jobs and later story chapters that use a skill as their key.
3. Rank and clan role from deeds and skills, not paws or walk count (the review's apprentice path).
4. Walk goals as skill practice.
5. Trials for the other movement skills.

## 3. What the player sees (the Long Leap pilot)

### 3.1 The want (before she can do anything about it)

- **Rooftops.** The first time she stands on the warehouse roof, a pigeon flaps past with something shiny and drops it on the lantern roof, where it glints from then on. When she walks to the gap's lip, the cat crouches, looks across and backs off (`spotFor` already returns a view-only `look` for a gap she can't use). The lip shows a small **🏹** badge.
- **Lighthouse.** Gull Rock already has gulls. A gull's nest with something glinting sits on top, visible from the plateau's west lip, and the long gap's chalk ring shows the **🏹** badge.

There is no toast in either place. The cat's look and the badge are the whole explanation.

### 3.2 Practice

As today, the leaps she *can* make fill the Long Leap bar (`feats.leap`, need 15). That counter counts every landed leap in any area, so leaps at the Lighthouse count too. The Rooftops pigeons already perch at the ends of moves (`src/world/roofsflock.js`), so they hop along the leaps she can make, which draws her along them.

### 3.3 The offer

When the bar is full, the next time she is in **a place with a Long Leap course** (the Rooftops or Lighthouse Point), a pop-up appears: **"🏹 Level up Long Leap now?"** with **Yes!** and **Not now**. It never appears mid-hop or over another card, and only on a solo walk (§6.8).
- If the bar fills elsewhere, the offer waits for the next walk in either place.
- **Not now:** the course's start spot shows a soft glowing 🏹 marker. Walking onto it offers the trial again. The offer also returns at the start of her next walk in either place.
- **There is no menu path.** The Skills tab shows a full bar as "Trial ready: look for 🏹 on the Rooftops or at the Lighthouse". That is information, not a button.

### 3.4 The trial

**Yes!** sets out a route of hoops (the race's candy hoops, `src/race.js`) from the course's start, starts a generous clock, and brings out the course's hazards. The route uses only moves she can already make. **Passing either course earns the skill.** There is one skill, with two places to prove it.

**Rooftops course.** The trial brings its own props, which exist only while it runs:
- **washing on a line** strung across one of the `return-k-*` gaps, swinging in gusts. Tell: a gust sound, and the washing bellies out about a second before the swing.
- **a dozing cat on a sill** beside the route, waking on a rhythm. Tell: an ear flick, then the head lifts. Slip past while its eyes are shut.
- **pigeons on a landing.** Tell: they bob and coo. Land beside them and they burst up, and a burst while she is mid-leap knocks her off course.

**Lighthouse course**, built from the place's own life (`src/world/lighthouselife.js`: gulls, the bell, weather; `lighthousetide.js`):
- **waves breaking over the Pinnacle's top** on a rhythm. Tell: the swell rises and spray hangs. Leap between waves.
- **wind on the railing walk** round the gallery (the Tightrope crossing). Tell: a gust sound and flapping. Wait at a post.
- **gulls on the landings**, which burst up like the pigeons.

### 3.5 Falls, fails and passing

- **Fail:** her feet touch the ground below the course (the yard or the street; on the Lighthouse course, the plateau below the tower or the sea's edge), or the clock runs out. A hazard hit is a short soft tumble down, so every failure is "you ended up on the ground", which is one rule to learn.
- **On fail:** "Whoops! Try again?" with **Again** (the default focus, so one tap or button press retries) and **Stop**. Again resets her to the course's start. Nothing is lost, ever.
- **Stop**, the pause card, or leaving the place ends the trial quietly. The offer stays ready.
- **Pass:** every hoop in order, in time, without touching the ground. The skill-unlock card plays (`src/game/celebrate.js`), and `long-leap` is written to `state.skills`. The long gaps work immediately.
- **The clock** is shown as a shrinking ring, not as numbers. It starts at about twice a careful adult's time and is tuned in the playtest.

### 3.6 The key

- **The lantern roof** (`flat('lantern', …)`, "Long Leap only"): the pigeon's shiny thing to pick up, which pays as a find and gets a coo of thanks from the pigeon; a new golden mouse; a find-only outfit themed on the lantern or night sky; and a view over the town (a scenic award).
- **Gull Rock:** the nest's glinting thing (a find), on top of the scenic spot that is already there.

**Ordinary walks don't change.** Outside a trial, leaps can't be missed, there are no hazards and there are no falls.

## 4. Goals, non-goals, anti-goals

**Goals**
- A child can say "I earned that" and mean she did something hard.
- Every skill opens something she saw and wanted first.
- One reusable system: the next skill mostly needs data (courses, hazards, keyed spots) and props.

**Non-goals (for this pilot)**
- Trials for any other skill. The senses and social skills keep today's counters.
- Medals, best times or leaderboards. The clock is a limit to beat, not a score.
- Switching on place jobs, second-tier jobs, story chapters keyed by skills, rank changes, the apprentice path, walk goals as practice (all in §2's later steps).

**Anti-goals (a failure even if it works)**
- Any new input: no combinations, no "super jump" button, no hold-to-charge. Skills make the ordinary moves better automatically.
- A menu as the way into a trial.
- Falls or hazards outside a trial.
- Any loss: a failed attempt costs nothing.
- An earned skill taken away.
- A cue-card toast where the world could show the way.

## 5. Constraints

- **Save format:** on the owner's approval list before merge (`CLAUDE.md`). §8 has the one new field.
- **Start-up size:** the trial runner, its props and its words are lazy chunks. Start-up gets only the "bar full in a course place" check and the start-marker hook. `npm run headroom` must not move beyond noise.
- **File size:** `src/world/roofs.js` and the Lighthouse files are large and baselined. Trial props and hazards live in new files (for example `src/trials/roofsprops.js`, `src/trials/lighthouseprops.js`). Any edit to an existing world file stays line-neutral.
- **Another session edits `src/world/` often** (beauty passes): keep the footprint there tiny, and merge `origin/main` before opening the PR.
- **Words:** through the word sets (`phrase(...)`), in both the Clan Edition and everyday sets.
- **HTML:** through `escapeHtml`, with no inline handlers (CSP). `test/htmlsink.scan.test.js` must stay green.
- **Inputs:** touch, keyboard and game controller all reach the pop-up's and the fail card's buttons.
- **Reduced motion:** hazards keep their tells, and their motions are shortened.
- **Existing tests stay valid:** `test/traversal.test.js`, `test/roofsplan.test.js`, `test/roofs.test.js`, and the Lighthouse suites. The gaps keep their `requires`. Only how Long Leap is earned changes.

## 6. How it works

### 6.1 The rule change for a trial skill

Today `hasSkill(state, id)` is true when the id is in `state.skills` **or** its counter is met. For a **trial skill** (catalogue entry `trial: true`; only `long-leap` in the pilot):
- `hasSkill` reads `state.skills` only;
- a new pure export, `trialReady(state, id)`, is true when the counter is met and the skill is not in `state.skills`;
- passing a trial writes the id through the existing single writer of `state.skills` (`src/progression.js`, around line 2656).

Non-trial skills keep the union rule. `moveAbilities` (`src/traversal.js`) reads `hasSkill`. The builder confirms nothing caches it per walk, and refreshes it on a pass if something does.

### 6.2 Existing saves: nobody loses a skill

A save that already meets Long Leap's counter holds the skill today through the predicate. It must get `long-leap` written into `state.skills` once, on the first load under the new rule. A one-time marker, `state.trialRule: 1`, stops a counter that fills *later* from being granted automatically.

- The migration runs as **a one-time step after load**, not inside `sanitize`.
- The marker merges across devices (`catmerge.js`) as the maximum of the two values.
- In a rare cross-device case (an old-client save syncs before the marker), the game errs toward **granting** a skill, never taking one away. That is acceptable.

A child whose skill came through the migration can still play either course for fun (§6.3).

### 6.3 Offers, markers and replays

- The check runs when the leap counter goes up, and at the start of a walk in a course place.
- The start marker stays while the trial is ready. Once the skill is held it stays, dimmer, and walking onto it offers "Try the Long Leap trial for fun?". Passing again plays a smaller cheer and grants nothing new.

### 6.4 Course data

A course is plain data in the trial chunk, for example `src/trials/longleap-roofs.js` and `src/trials/longleap-lighthouse.js`. Each has:
- `skill`, `area`, `start`
- `hoops`: points on existing moves; a test proves the route can be done with `BASE_ABILITIES`, using the existing `validateTraversal` and flood helpers
- `seconds`
- `hazards`: by kind, with their props' positions
- `key`: what passing opens

The hoops reuse `src/race.js`'s look, and a hoop counts by its 3D position.

### 6.5 Falling without changing ordinary leaps

During a trial, `hopAt` keeps its exact arc. The runner checks each hazard's active window while the cat is in the air or on a crossing. A hit hands the cat to a short scripted tumble to the ground below, a trial-only motion in the trial chunk. Outside a trial the runner isn't loaded, so nothing changes.

### 6.6 Hazard rhythms

Each hazard has a cycle: idle, then a **tell** of about 1 s, then the active window, then idle again. The cycles come from the walk's clock and the room seed (the Lighthouse beam's `beamAngle` pattern), not from random rolls mid-attempt, so a child can learn them. The starting values are the builder's, tuned in the playtest.

### 6.7 Showing the key

- The 🏹 badge (from `src/ui/skillbadgewords.js`) floats on the long gaps' take-offs and over the keyed spot.
- The `look` prompt on a locked gap gains "Needs 🏹 Long Leap".
- Both come through the word sets.

### 6.8 Co-walks and couch co-op

For the pilot, trials and offers run on solo walks only. In an online co-walk or couch co-op the offer waits. There are no new network events and no changes in `src/coop/`.

## 7. Saved state

- **`state.trialRule`** (absent or `1`): the migration marker of §6.2. The sanitiser keeps only the number 1, and `catmerge` takes the maximum. **This is the save-format change the owner approves before merge.**
- **Passing a trial** writes to the existing `state.skills`.
- **The new rewards** (a golden mouse id, find ids, an outfit id, a scenic award key) extend the existing allowlists the same way every new place has. They are not a new save shape.
- **Nothing else is saved:** no attempts, no times, no trial in progress.

## 8. Decided vs left to the builder

**Decided with the owner (2026-12-03)**
- Stories lead and skills serve them. Earning a skill is also a challenge of its own.
- No new inputs: skills improve the ordinary moves automatically.
- Skills become keys to otherwise unreachable places and story steps.
- A skill is earned by practice, then a trial. Earned skills stay.
- The trial is offered in play by a pop-up, never from a menu.
- A trial combines a clock, a don't-touch-the-ground rule, moving hazards, and leaps that can end in a fall.
- Falls and hazards happen only inside trials.
- Movement skills come first. Locked spots show the skill's badge.
- The pilot is Long Leap, with courses on the Rooftops **and** at Lighthouse Point.
- It is built as a trial system of its own.
- Guidance is built into the world, not delivered by cue cards.

**My calls, open to the owner's correction**
- Every failure is "ended up on the ground" or "out of time".
- Solo walks only. A replay-for-fun marker.
- The clock is shown as a ring.
- The trial brings its own props on the Rooftops: washing over a gap, a dozing cat, pigeons.
- The want moments: the pigeon's shiny thing, the gull's nest.
- The rewards.
- The migration runs after load, with merge-by-maximum, and errs toward granting.

**Left to the builder**
- Routes, timings, rhythms and radii.
- The props' look and the tumble.
- The file layout under `src/trials/`.
- How the runner reads the Rooftops' birds and the Lighthouse's gulls, waves and wind (through small interfaces in new files, not by growing existing world files).

## 9. Done looks like

- **New save, Rooftops:** she sees the pigeon's drop and the 🏹 lip, practises to 15 leaps, gets the offer, and fails by each hazard and by the clock, retrying each time. Then she passes, sees the unlock card, leaps to the lantern roof, and finds the shiny thing, the golden mouse, the outfit and the view there.
- **New save, Lighthouse:** the same, ending on Gull Rock's nest.
- **Either course** earns the skill, and the other course then becomes a replay.
- **An existing save** that met the counter loads with `long-leap` in `state.skills`, and its long gaps still work.
- **Ordinary walks** behave exactly as today, and a test pins that.
- **Touch, keyboard and controller** can all accept, retry and stop.
- **All gates are green:** `typecheck`, `anycheck`, `filesize`, `cycles`, `fnlength`, `lint`, `test:quick` and the full suite, `build` and `headroom`.
- **The owner approves** the `trialRule` save change before merge.
- **Then a playtest with both children**, free play on the Rooftops and at the Lighthouse. Note:
  - whether they notice the shiny thing and the badge without help;
  - whether they accept the offer;
  - how many attempts a pass takes;
  - what they say when they pass.

  That decides the next skills.
