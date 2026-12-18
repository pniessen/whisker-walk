# Game strategy review, December 2026

> **Status (2026-12-17):** what was acted on and what is still the owner's call is in `docs/reviews/2026-12-17-game-strategy-doc.md`.

Date: 2026-12-06. Docs only: no game code was changed. This is a strategy for making Whisker Walk more of a game: things
to do, problems to solve, rewards that matter and reasons to come back. It builds on the fun review of 3 December
(`docs/fun-review-2026-12.md` on branch `fun-review-2026-12`, draft PR #65) and on the owner's decisions since then. It does
not reopen those decisions.

**What this is based on**

- The design record: the fun review, the guidance standard and audit (branch `guidance-audit-2026-12`, draft PR #66),
  `docs/SESSION-HANDOFF.md`, `docs/PLAYTEST-SCRIPT.md`, `docs/jobs-blindtest.md`, the couch assessment, and the December specs
  and plans in `docs/superpowers/` (skill trials, cat stats, job sets and errands, the Long Dry).
- The code that defines the loop, read on `origin/main` at `fea62c08`: `src/progression.js`, `src/skills.js`, `src/catrole.js`,
  `src/catranks.js`, `src/catstats/`, `src/jobs/`, `src/errands/`, `src/placestory/`, `src/trials/`, `src/ui/nextthing.js`,
  `src/game/walk.js`, `src/game/walkcards.js`, `src/colony.js`, `src/coop/`, `src/game/netevents.js`.
- What merged since 3 December (`git log --first-parent origin/main`) and the pull requests' own notes, above all the five
  Long Dry playthrough rounds (#152, #158, #164, #169, #180).
- Counts taken by loading the game's own tables in Node (jobs, errand spots, shop prices, skills).

**What it is not based on**

- I did not play the game for this review, and no child was watched. Where I say what a player "sees", it comes from the code,
  from the fun review's 25-minute headless play of 3 December, or from the builders' playthrough notes. Where I predict how a
  child will react, I say it is a prediction.
- Sound, touch feel and frame rate are unjudged.

Effort sizes used below: **S** up to two days of one builder, **M** up to a week, **L** more than a week.

---

## One-page summary

### The diagnosis, in five bullets

1. **On paper the game stopped being a toy box three days ago; in play nobody knows yet.** Since the fun review, main gained
   seven new place stories, a five-territory saga with rank by deeds, 100 jobs, 115 errand start spots, six cat stats and a
   trial that can be failed. No playtest of any of it by the young playtesters is recorded in the repository. Every check so
   far was made by an agent, a headless browser or still pictures. The bottleneck is no longer content or code. It is watched
   play. A story is told once, so with two young players each chapter has exactly two first plays, and they are being spent
   unobserved.
2. **The loop has no spine a child can say in one sentence.** There are about eighteen separate meters (section 3). The home
   screen's "next thing" still falls back to the cheapest hat or to a paw-count rank (`src/ui/nextthing.js:136-141`, `:172-176`).
   The end-of-walk card is still a page of numbers (`src/game/walk.js:2704-2722`). Nothing tells a child what is waiting, and
   nothing is different tomorrow: every job is offered every day and every story is told once. My estimate is 30 to 40
   sessions of real content, then collection mop-up.
3. **Stories are the heart of the game and its least well guided part.** The game speaks three guidance dialects. The best
   one (the place jobs' glimpse, cue sounds and help ladder) cannot be used by stories, because of download-size ceilings. The
   Long Dry, the backbone, is the most text-led story in the game: its code speaks a toast in 74 places, with route
   directions on cards ("Go left. At the fork, turn sharp right"), gold arrows and "Drag the screen to turn round". Five agent
   playthroughs patched each stuck point with more words, and pay-offs have fired out of view.
4. **Challenge now exists, but only in a few new, solo, unplayed corners.** The Long Leap trial, the Fairground show, the
   Docks punt and the stalking errand can go wrong. Everywhere else the cat gets better and the child does not. One of 14
   skills is a key.
5. **Playing together gets the weakest game, and breadth is still growing faster than depth is checked.** The seven new
   stories, the saga and the trials run on solo walks only (`src/placestory/hook.js:19-21`, `src/game/trialhook.js:39-44`).
   Co-walk pick-ups are first come (`src/game/netevents.js:229-234`). Meanwhile 105 merges landed on main in four days, ten
   of them beauty passes, across four surfaces (web, iPad, TV with controllers, the Board).

### The top five moves, in priority order

1. **Freeze content for two weeks and watch the two players play.** No new places, stories, jobs or beauty passes. Switch the
   Long Dry on, and sit beside each child for their first play of each part, saying nothing (section 8). Add a small play
   diary and a story-step log on the device so the game reports what happened when nobody watched.
2. **Make the world lead the stories.** One shared guidance kit, lifted out of the jobs code, with fixed rules for when each
   cue fires (section 2). Apply it to the Long Dry first: take route directions out of cards and toasts, let a clan cat lead,
   let sound come from the goal, and never fire a pay-off the camera cannot see.
3. **One ladder: a cat's rise in her clan.** Rank by deeds is the spine. Skills are keys, stats are practice, jobs and errands
   are how you practise, paws are pocket money, and the passport shows how much of the world is done. Retire the paw-count rank,
   the three walk goals and the best-walk record from view. One function, `whatsNext`, feeds the home line, the last line of
   the walk card and a pin on the map (section 3).
4. **Give tomorrow and next week a reason.** End each walk on the next want. Three camp duties a day, picked from jobs that
   already exist. A Gathering on the island every weekend where the week's deeds are told and the next trouble is named.
   Give paws something worth saving for (section 1).
5. **Put challenge and company where they are safe.** Trials for the other four movement skills, each with a wanted place it
   opens and one to three ribbons, with silent help for the younger player (section 5). Let a second cat be a helper in
   stories and trials, and pay both cats for what either finds (section 6).

---

## 0. What changed since the fun review of 3 December

The fun review's verdict was "a lovely place to be a cat" that holds a child for about a week and then becomes "a large toy box".
Its ranked changes, against main today:

| Fun review's change | State on main, 6 December |
|---|---|
| 1. Jobs on by default | **Done** 4 December (`src/jobs/jobflag.js:4`). All 22 places have a job set; 100 rows in `src/jobs/jobset.js:24`. |
| 1b. Home line and walk card point at the next job or story | **Not done**, except for the Long Dry's last three stops (`src/ui/nextthing.js:78-83`). |
| 2. Co-walks pay both cats | **Not done.** "got there first" is still there (`src/game/netevents.js:232`), and the couch tally still compares (`src/coop/words.js:35`). |
| 3. The apprentice path | **Built** as the Long Dry (ten milestones, five guidance rounds), rank by deeds merged (#178). Still behind `?longdry=1` (`src/longdryflag.js`); PR #177 switches it on. |
| 4. One paw sink worth wanting | **Not done.** Jobs added a large new source of paws instead. |
| 5. Fewer, bigger rewards | **Not done.** |
| 6. A "needs two" moment | **Not done.** |
| 7. Couch: second child's own cat and paws | **Not done.** Couch mode gained a Settings switch, split screen by default (#173) and tidy control bars (#174). |
| 10. Daily race as personal best | **Changed shape:** the race is now one of six errands with a visible start flag. |
| 13. Pause new places | **Half.** No new public place, but ten beauty passes merged on 5 December alone. |

Also new since then, none of it in the fun review: six cat stats per cat with growth from play (`src/catstats/`), skills as
milestones on the stats (`src/catstats/milestones.js:6-21`), the Long Leap trial with two courses (`src/trials/`), six errands
in every place (`src/errands/`), and seven wordless place stories on a shared host (`src/placestory/list.js`).

So the review's main complaint (nothing particular to do in a particular place) has been answered with a great deal of
building. What has not happened is the step the review put first each time: "after one short playtest". `docs/SESSION-HANDOFF.md`
says it plainly: "the children's playtest of the whole set ... has not been done."

---

## 1. Core loop and reasons to come back

### What a player does, minute to minute

Reading the walk code, a minute of walking today is made of four layers that run at once:

1. **The drip.** Being near things pays: a spotted animal 5 paws, a view 8, a treasure 10 (`src/discoveries.js:7`). The fun
   review measured about 20 paid "discoveries" and 120 to 140 paws in 150 seconds of random wandering. Nothing has changed
   there.
2. **Errands.** Up to six start spots per place (a flag, a chalk mark, a scented bush). Walk to one and it starts: a race, a
   hop course, a stalk, a scent trail, a brave crossing, a delivery. 15 paws, and the matching stat grows (`src/discoveries.js:105`,
   `src/catstats/tags.js`).
3. **Jobs.** Each place's troubles wait in the world as a sound, a twinkle and a small creature. Walk within six metres and
   one starts with a three-second camera glimpse of where it ends (`src/jobs/notice.js`, `src/jobs/glimpse.js`). No step text;
   help comes from the cat (`src/jobs/ladder.js`).
4. **A story,** in 18 of the 22 places. The seven new town stories and the saga play on a walk alone only.

On top of those sit the three walk goals (`src/goals.js:6-20`), which jobs demoted to "today's extras" on the pause card but
which still take a box on the screen.

This is a much better minute than a week ago. There is nearly always a specific thing within sight that wants doing. The
weakness has moved: it is now **too many kinds of thing, with no order among them**, and the drip under all of it makes every
kind feel the same size.

### One sitting

A sitting is: home screen, pick a place, a 30-second welcome card naming one story chapter or one job, walk until the child
chooses "Head home" on the pause card (`src/game/walkcards.js:86`), then a card of numbers. Three things flatten it:

- **Nothing helps choose the place.** With 22 places, the home line knows only about places about to open, an affordable hat,
  a half-fed stray, and the next paw rank (`src/ui/nextthing.js`). The map's place card shows a story's title and first line
  only where there is room; on a phone it is hidden (`src/ui/placeteaser.js:2-3`).
- **A walk has no end.** No job, story or errand closes it. The child leaves when attention runs out, which is the weakest
  moment to leave on.
- **The second job of a walk appears to pay nothing.** A finished job is paid with `awardOnce('placejob', 'place-job', ...)`
  (`src/jobs/finish.js:13`). That key is the same for every job, so, as I read it, the second and third job finished in one
  walk pay no paws, grow no stat and show no finish toast. That rule was right when a walk had one job. Job sets now offer
  several. This needs a test and a decision (section 11).

### Over a week

Over a week the pull is "a new place opens" (each needs two walks in the place before it; a walk counts as soon as it is ended,
with no minimum, `src/progression.js:2466-2467`), then the stories, then the Long Dry once it is on. The economy does not
last the week. Everything permanent in the shop costs about 2,750 paws (cats 430, places 1,050, 28 accessories 830, 12 den
pieces 415, extra cat slots 30). The first job of a walk pays 60, plus 20 the first time ever (`src/discoveries.js:30-31`),
on top of the drip. A practised child buys everything in seven to ten walks.

### The first session, the tenth and the fiftieth

These are predictions from the code. The playtest in section 8 is how to check them.

**The first session (about 25 minutes, three or four walks).** The guided first walk is still the best-made part of the game.
Then the second walk shows a new child, all at once: a welcome card, the Odd Sock Mystery, three job troubles twinkling, five
errand start spots, three goals, skill badges and, back home, a card with six stats and a progress bar. After two walks the
Park, the Woods and the Market open and the clan pick arrives. This session is strong on "there is a lot here" and weak on
"this is the one thing I am doing". I expect the first "what do I do now?" on walk two.

**The tenth session (about 30 walks in).** Most of the map is open. The Long Dry is half told, two or three town stories are
done, the Long Leap trial has been met, and the shop is nearly bought out. This is where the game is at its best and where
its seams show: the child must remember by herself which story was half done and where, a repeated job plays out exactly as
it did the first time, and paws have stopped meaning anything.

**The fiftieth session.** Every story has been told (each is told once). The cat is a warrior, and there is no deed-based step
after warrior: the special roles still unlock by walk counts of 20 to 30 (`src/catrole.js:38-44`), all long passed. Most jobs
have been done at least once. Stats are at four or five stars. One trial has been passed. What remains is the colony (only if
both players and the cloud are in use), 78 golden mice, 39 found outfits, and whatever the owner ships next. The fun review's
sentence still holds at this point: retention is carried by new content, which is the most expensive way to keep a child.

### Where it goes flat

1. Choosing where to go and why (no pointer, 22 doors).
2. The end of a walk (numbers, no hook).
3. The day after (nothing has changed; nothing is scarce; nothing was promised).
4. The second visit to a finished place (jobs repeat identically; the story is over).
5. Paws after the first week.
6. Any time the two players want to play together (section 6).

### What would pull a child back

All of these reuse systems that exist.

1. **One pointer, three places.** A pure function `whatsNext(state)` that returns the one most wanted thing, in this order:
   a saga stop that waits in one place; a story chapter left open; a trial that is ready; a locked thing she has seen and
   cannot reach yet; a place where she has never done a job; a colony cat one feed from tame; a place about to open. The
   home line shows it, the walk card ends with it ("Next time: ..."), and the map puts a pin on it. The hat, "15 more paws" and
   paw-rank rules (8, 10 and 12 in `nextthing.js`) go to the bottom or go away. Effort S to M. The catch: `nextthing.js` is
   start-up code and the start-up budget is nearly full, so the function must stay tiny and read facts other modules already
   compute.
2. **End on the next want.** When a chapter, job or trial ends, show the next locked or unfinished thing for a few seconds
   before the walk card: the nest on Gull Rock, the dry reeds of the next territory, the roof she cannot leap to yet. The
   Rooftops and Lighthouse stories already work this way ("want before can"). Make it the rule for every chapter end.
3. **Three camp duties a day.** On a walk in her home territory, a clan cat at camp gives today's three duties, picked by the
   date from jobs, errands and patrols that already exist in the five territories. The same three for both players that day,
   so they can talk about them. Three, not thirty: scarcity is what makes tomorrow different. Finishing them changes the camp
   visibly (the food pile fills). No penalty for a missed day.
4. **A Gathering every weekend.** On Saturday and Sunday the island holds a Gathering (the code is there:
   `src/placestory/longdry/gathering.js`, `src/world/birthdaygathering.js`). The leader tells the week's deeds from a small weekly
   tally, rank steps and new skills are honoured there, and one piece of news names next week's trouble. A missed week is told
   at the next one. This is the appointment, and it is the fantasy the older player already loves.
5. **The colony, surfaced.** It is still the best-designed come-back system (one bar per cat, shy cats that need both players,
   "While you were out"). It is one tile in the Menu. The pointer in item 1 should name it when a cat is close to tame, and
   the weekend Gathering can mention it.
6. **Something to save for.** After the first week paws need two or three large, visible things: camp gifts in her home
   territory (a bigger food pile, new nests, a lookout perch), and den rooms. These tie money to the clan fantasy. Do not
   reprice the old shop.
7. **Seasons.** The Long Dry is one saga. A second, in the spring, is the next rank step (section 7). One saga a quarter is
   a realistic pace and a better use of building time than one place a week.

What to avoid: streaks that punish, timers that expire, anything lost for staying away. The existing rule ("a missed day costs
only the streak") is right.

---

## 2. Making stories easy to join and easy to follow

The owner's standard: no "do this next" toasts; the path to the next chapter is built into play, so that the child is led by
what she sees and hears, without being told and without the surprise being spoiled. A short preview card when a walk starts
is fine. The guidance standard on the `guidance-audit-2026-12` branch (`docs/guidance.md` there) puts it in one line: **want
before path, path before help, help before words.** I agree with that standard and build on it here. Note that it is still
on a draft branch. It is not on main, so no builder is held to it.

### 2.1 Where joining a story is hard today

"Joining" means: how does a child find out that a story exists, and begin it?

| Where | What happens | Evidence |
|---|---|---|
| **Any walk with the other player** | None of the seven new stories, and no part of the Long Dry, runs in an online co-walk or with a second cat on the couch. Nothing on screen says so. (The six older far-place stories were built before this rule and can be shared in a room.) Two children who mostly play together may never meet the saga. | `src/placestory/hook.js:19-21` |
| **The home screen** | It names a story only for the Long Dry's Gathering, dam walk and ceremony. A half-told Odd Sock Mystery or a waiting Pebble is never mentioned. | `src/ui/nextthing.js:78-83` |
| **The map on a phone** | The place card's story teaser is hidden on phones. | `src/ui/placeteaser.js:2-3` |
| **Rooftops, Lighthouse** | The story begins only once Long Leap is held or its trial is ready, and at the Lighthouse only after the kitten has been brought home twice. A child cannot know a story is coming. | `src/placestory/roofs/rules.js:22`, `src/placestory/lighthouse/index.js:5-7` |
| **The Long Dry** | It waits until a clan is picked, and each part plays only in one territory. Fine in itself, but until its last three stops only the journal says where to go. | `src/placestory/longdry/nextwords.js` |
| **The Jungle's arrival** | In the audit's blind play, nothing on screen said there was a story; the natural way forward led into the gate out of the place; the story's character was a small shape among bunting. | guidance audit, "Blind play" |
| **The Farm** | A child learns that there are jobs only by coming within three metres of a giver. | guidance audit, worst steps, 4 |

The pattern: **a story's opening depends on the child being in the right place, alone, at the right moment, and the game does
not arrange that.**

### 2.2 Where following a story is hard today

**The six older stories (Moon, Reef, Crystal Cave, Jungle, Snowville, Treehouse).** The audit of 3 December traced 58 steps.
About one in five had only words to go on. About 30 lean on an always-on goal line with metres and an edge arrow (Moon, Reef,
Crystal Cave, and the Greenhouse's jobs). None has a help ladder, none uses sound that comes from a direction, and the story
characters follow the cat instead of leading her. PR #86 fixed the cheapest items (Pip now leads to the power cell, Tilly goes
to the hearth, the story card opens again). The structural findings stand.

**The Long Dry.** This is the story that matters most, and it is the furthest from the standard:

- It is told in toasts. `host.say` is a toast (`src/placestory/host.js:86`), and the Long Dry calls it in 74 places, drawing on about
  190 lines of words in all (spoken lines, prompts, cards and journal lines). The five wordless town stories (Fairground, Lighthouse, Docks, Rooftops, Market) call it zero times.
- Its instructions are words: "Mentor: I smell damp moss behind you. Follow the pale spots" (`longdry/woodswords.js:16`); "Go
  left. At the fork, turn sharp right" on the River's card (`longdry/words.js:22`); "Too far! Drag the screen to turn round"
  (`longdry/damwords.js:21`, `longdry/pineswords.js:34`); "look for the gold arrow" (`longdry/words.js:13`).
- Five playthrough rounds (#152, #158, #164, #169, #180) each found stuck points and fixed most of them by adding a line, a
  trail of pale spots or a gold arrow. Still open after round five, by the builders' own notes: the Gorge climb's start is
  hard to find, and the Gathering's route was reported as missing its stepping stones and could not be reproduced. Fixed in
  round five but unseen on a device: toasts popping over story moments, the dam giving way out of view, the dam's arrow.
- Every one of those rounds was an agent in a headless browser at phone size. "The look is checked by picture only" appears
  in each.

**The seven new town stories.** They aim to be wordless, which is right. Reading their rules, several rest on verbs the game
has never taught, and I expect stalls there (predictions, to be tested):

- *Docks:* sit still until the old cat trusts you. Doing nothing is the action.
- *Old House:* find where the artist sat, face the same way, and meow. It depends on turning the camera.
- *Neighbourhood:* a suspect is caught only after the cat has been more than 15 metres away for 20 seconds. A hidden rule with
  a hidden clock.
- *Market:* a chain of swaps, then two boards to earn for a way up.
- *Fairground:* practise, then a show that can be lost.

### 2.3 Why: five structural causes

1. **Three guidance dialects in one game.** (a) Goal line, arrow and metres (Moon, Reef, Crystal Cave, Greenhouse). (b) The
   jobs' kit: glimpse, positional cue sounds, sparkle, help ladder at 40 and 90 seconds (`src/jobs/ladder.js:7`). (c) Each new
   story's own cues, including a second ladder with different timings, 25, 45 and 70 seconds (`src/placestory/longdry/core.js:64`).
   A child has to learn each. The audit also lists 13 clashes of look, where one colour or shape means two things.
2. **Byte ceilings decide guidance design.** The jobs' tools live in the jobs core chunk, which is 0.1 kB under its 40 kB
   ceiling. A story that imported them would exceed its own 30 kB ceiling. So the Long Dry plan chose to build "a small help
   ladder of their own" (`docs/superpowers/plans/2026-12-05-long-dry.md`, section 2, item 7), and the Moon's fix had Pip's
   waiting hop cut for want of 30 bytes (#86). The story host offers a megaphone (`say`) and no stage directions.
3. **The camera is the child's, and pay-offs do not wait for it.** The view turns only when the child drags it. So the dam
   breaks behind her, the leader speaks off screen, the view from the Gorge ledge is a rock wall. The fixes asked the child to
   drag, or turned the camera in single special cases. Many young players on a touch screen never use the second thumb at all.
   Whether these two do is the first thing to watch.
4. **Everything talks at once.** Drip toasts, pick-up prompts, skill badges, the goals box and job troubles compete with a
   story beat. The Long Dry now holds them back while a part plays (`setToastHold` in `src/ui/hud.js`, #180). The other
   thirteen stories do not.
5. **Clarity has been tested on agents, not children.** The jobs' "blind test" readers and the Long Dry's five playthroughs
   find bugs and dead ends. They cannot tell you what a child notices, reads or ignores.

### 2.4 The toolkit

Ten channels, from quietest to loudest. Most exist somewhere in the code already; the last column says where.

| # | Channel | What it is | Exists today |
|---|---|---|---|
| 1 | **Staging** | The trouble is the first thing in view from where she arrives. She arrives facing it. A character acts out the want and does not say it. | The jobs' troubles; the Gorge start now faces the stepping stones (#134) |
| 2 | **Camera framing** | A skippable glimpse at a chapter's start that ends on the goal. A two-to-four-second framing of every pay-off. A gentle look-assist: while she is not dragging, the view eases toward the open story target. | `src/jobs/glimpse.js`; `longdry/climbview.js` for one place |
| 3 | **Light** | One warm sparkle means "this matters to the story", everywhere. Lamps or glow that come on along the way after a step. A light column only as help. | `src/jobs/sparkle.js`, `src/jobs/fx.js`; the Crystal Cave's passage lamps |
| 4 | **Sound from a direction** | The goal calls every few seconds, panned and fading with distance. One chime from the next goal when a step ends. | `src/jobs/cuesound.js` (nine voices), used by jobs only |
| 5 | **Warmer, colder** | A sense that rises as she closes in: a music layer that fills out, her cat's tail lifting and step quickening, a purr. It falls away when she turns from it. Never a number. | Not built. Senses already scales how far away finds show (`src/catstats/effects.js`) |
| 6 | **Animals** | Birds that lift from the path ahead and settle further along it; fish that dart the way to go; pigeons at the next landing. | `src/world/roofsflock.js` on the Rooftops only |
| 7 | **Paths** | A worn path, stepping stones that catch the light, bent grass, prints. A scent trail only when asked. | `src/questscent.js`; the Long Dry's pale spots (always on today) |
| 8 | **Her own cat** | Ears and head turn to the goal; she stops and stares at a thing she cannot reach yet; after longer, she trots a few steps that way. | `session.notice`, `session.autoTrot` (`src/game/avatar.js`), set by jobs only |
| 9 | **A cat who leads** | Goes ahead no more than about eight metres, stops, looks back, waits, calls. Comes back if she does not follow. | The Gorge guard, the Moor runner, the jobs' follow kind, the guide cat of the first walk |
| 10 | **Words** | The preview card (the hook, two lines, no directions). What a character says, shown over that character. "Story so far" when asked. | `src/ui/storycard.js` |

### 2.5 The rules for when each fires

1. **Always on while a step is open:** staging (1), one sound source at the goal (4), warmer and colder (5), and a leading cat
   where the story has one (9). These are the world. They are not help.
2. **Once, when a step opens:** a camera beat on the goal (2), then the view returns to her.
3. **A pay-off is never fired off screen.** It waits until it is in view, or takes the view for a few seconds. The Long Dry's
   dam now does this (#180). Make it a host rule, not a per-scene fix.
4. **Help waits for time without progress.** Progress is three metres closer or any step event. The clock stops while she
   rides, rests, reads a card, runs an errand or chases something: a child who is exploring is never nagged.
   - About 30 seconds: her cat's ears and head turn to the goal, the call gets a little louder, the sparkle pulses (8).
   - About 75 seconds, and only with the stick idle: her cat trots three or four metres that way.
   - One set of timings for jobs and stories (today 40/90 and 25/45/70), tuned in the playtest.
5. **Asking is an action, and it escalates.** The first ask (a meow or a sniff) lays a scent trail for 15 seconds. A second
   ask within a minute adds a picture thought over the character and the light column. A third gives one line of words.
6. **One voice at a time.** While a story beat plays, every ambient toast, prompt, badge and job trouble waits, in every story.
7. **Every finished step changes the world, and the change points at the next step.** The next goal flares once and calls once.
8. **A budget for words.** At most one line per beat and about twelve words per line, shown over the speaker and staying
   until she moves on. No line may contain a route ("left", "right", "behind you"), a control ("drag the screen") or a HUD
   object ("the gold arrow"). If a step cannot be understood without one of those, the step is the bug.
9. **Never:** metres, a compass arrow, an always-on goal line, a "do this next" toast. The goal lines and arrows of the Moon,
   Reef, Crystal Cave and Greenhouse stay for now, as the owner decided. Once the kit is there they should become the answer
   to a third ask, and go when both players have finished one of those stories with them hidden.
10. **Stats and skills tune the help; they never gate it.** Higher Senses brings the first notice sooner and from further
    away; Twitchy Nose makes the asked trail longer. This is where the cat stats earn their place in stories.

### 2.6 How to apply it, in order

1. **The Long Dry's first parts, before each child reaches them (M).** For the prologue and the next two chapters each child
   will meet: remove route directions from cards and lines; make a clan cat lead every leg (the Gorge and Moor already do);
   put a call at each goal; give each pay-off a camera beat; hold ambient toasts. Keep the dialogue that is story (the mentor
   making her an apprentice). Cut the dialogue that is instruction.
2. **One shared kit on the story host (L).** Move the ladder, cue sounds, sparkle and effects, glimpse and the follow-me mover
   out of the jobs core into a lazy chunk both jobs and stories load. This needs the owner to grant that chunk a byte budget
   (section 11). It is the audit's proposal, and I think it is the most valuable engineering item on the list.
3. **The six older stories (M).** The ladder and the "next step announces itself" beat, from the audit's cheapest fixes.
4. **The seven town stories (S each),** only after watching where the two players actually stall.
5. **One look per meaning (M),** from the standard's table, taught once in the guided first walk.

### 2.7 How to test it with the young playtesters

- **Silent first play.** One child, one chapter, the adult beside them saying nothing, the device's own screen recording on.
- **For each beat, note:** seconds from the beat opening to the first purposeful move toward the goal; every stall over 20
  seconds and what was on screen; wrong turns; whether they dragged the view; whether they read a line aloud or skipped it;
  the highest help rung reached; each ask.
- **After each beat, one question: "How did you know to go there?"** Code the answer: saw it, heard it, followed someone, my
  cat showed me, read it, guessed, was told. The target is four beats in five answered with one of the first four.
- **The mute test.** A debug switch that hides every story line except the preview card. If a child still gets through a
  chapter, those words can go. If not, the stall shows which channel is missing.
- **The retelling, next day.** "Tell me what is happening in the Long Dry." Can she say who wants what, and why? Can she name
  three of the five clues? Guidance that gets a child through a story she cannot retell has failed in a different way.
- **Older first, then fix, then younger.** With two children there are two first plays of each chapter. Let one child play a
  chapter raw, fix what stalled, and let the other play the fixed version. Alternate who goes first, chapter by chapter.
- **A pass, per step:** a purposeful move within about a minute, help no higher than the first rung, for both children, with
  no adult help.

---

## 3. One progression ladder

### 3.1 What a child is asked to track today

| Meter | Where it shows | What it gives |
|---|---|---|
| Paw points | HUD, home | Shop purchases |
| Paw-count rank, nine titles to 12,000 lifetime paws | HUD pill, home line, Menu | Nothing (`src/progression.js:299-320`) |
| Clan rank: kit, apprentice, warrior | Role card, name tag, size of a made cat | By deeds once the Long Dry is on (`src/catranks.js`) |
| Special roles: medicine cat, queen, deputy, elder, leader | Role card | Picked after 20 to 30 walks (`src/catrole.js:38-44`) |
| Six stats, one to five stars each, per cat | Home card, cat picker, walk card | Pace, reach of the nose, prey distance, trial clock |
| 14 skills | Skills sheet, badges on the HUD | Better moves; one of them opens places |
| Three walk goals and a jackpot | HUD box, walk card | 15 paws each, 40 for all three |
| Best walk score | Walk card, confetti | Nothing |
| Daily streak | Walk card | 5 to 25 paws |
| Visit count and ten visit prizes | Home greeting | A wearable at visits 1, 5, 10, 20 ... (counts page loads, `src/progression.js:2205`) |
| Places open, each after two walks in another | Map | New places |
| Passport stamps | Journal | A stamp per place walked |
| Story records: 13 stories and the saga | Journal pages | A wearable or a shortcut per story |
| Jobs done, postcards | Device log, journal | 60 paws, once a walk |
| Golden mice (78), found outfits (39), journal animals, album | Menu, journal | Wearables, completion counts |
| Colony: six feeds per cat, 24 cats | Colony panel, den | Den residents, wearables |
| Fights won, four moves, scars | Journal, the cat's body | Fight options |
| Race best time | The finish pad | Nothing |

That is about eighteen meters. They do not add up to one feeling of getting better and getting further, because no single
one of them is what the others serve. Two different things are called "rank". The HUD's most prominent progress bar belongs to
the one meter that gives nothing.

### 3.2 The ladder I propose: a cat's rise in her clan

The test is whether a child can say it in a sentence: *"My cat is an apprentice of StormClan. To become a warrior I have to
finish the Long Dry. The River part is easier with Sea Legs, so I am practising at the Seaside."*

| Layer | Its one job | What moves it | Where it shows |
|---|---|---|---|
| **Rank** (the spine) | Who my cat is | Saga deeds only | The HUD pill, under the cat's name at home, the role card |
| **Stories** | What I did | Playing chapters | The journal; a keepsake to wear; a new shortcut or helper in that place |
| **Skills** (keys) | What my cat can now reach | Practice, then a trial | A badge on the cat's card and the same badge in the world on what it opens |
| **Stats** (practice) | How close the next skill is | Errands, jobs, chapters | One card: six stats and "next skill" |
| **Jobs and errands** | How I practise, and something to do today | Repeatable | In the world; the day's three camp duties |
| **Paws** (pocket money) | Things to wear, the den, gifts for the camp | Everything pays a little | The shop. Never a gate to progress |
| **Passport** (breadth) | How much of the world I have done | Per place: story, jobs, finds, trial ribbons | One page per place, replacing five separate counters |

Rank is the spine because it is the older player's fantasy, because it is already built by deeds, and because the everyday word
set has an equal of it (kitten, scout, ranger) for a public build.

### 3.3 What to merge or drop

| System | Verdict | Why |
|---|---|---|
| Paw-count rank titles | **Retire from view.** Keep the stored title as one journal line; never take it away. | It gives nothing and takes the HUD's best spot from the real rank. |
| Three walk goals and the jackpot | **Retire wherever a job set exists** (all 22 places). Keep the HUD space empty. | They are the same chores everywhere, and jobs replaced their purpose. |
| Best walk score and its confetti | **Drop from the walk card.** | It rewards hoovering up the drip. Replace with "what you did" and "next time". |
| Special roles by walk count | **Move to deeds,** with the second saga. | The last place a count stands in for a deed. |
| Place opens after "2 walks" | **For new saves, open by a deed** in the place before it (a job or a chapter). A few far places open by a skill. | A walk counts even if it lasts ten seconds. Existing saves keep everything. |
| Skill counters | Already replaced by stats. Finish it: 13 skills still arrive silently at a star. | See section 5. |
| Golden mice, found outfits, place finds, journal animals, job postcards | **Fold into the passport,** one page per place. | Five counters in five menus become one picture of a place. |
| Daily streak | **Keep quietly or drop.** The weekend Gathering does this job better. | 5 to 25 paws means nothing by week two. |
| Visit prizes | **Keep as a small surprise.** Count days, not page loads. Not part of the ladder. | Cheap and kind. |
| Colony | **Keep as its own shared track.** The leader role already needs it. | It is the two players' joint project. |
| Fights, moves, scars | **Leave as Courage's flavour.** | Not a ladder. |

Two small faults in the stats layer to fix while doing this, both as I read the code:

- The welcome card says a job trains a named stat, for example "could get sneakier here today" (`src/ui/storycardwords.js:181-188`,
  from the job's own tags in `src/jobs/jobset.js`). But every recipe job grows Agility and Courage, whatever its tags
  (`src/catstats/tags.js:38`). The card promises one thing and the stats do another.
- The card is meant to promote the job that trains the cat's weakest stat, but it is handed no stats (`catStats: null`,
  `src/jobs/card.js:38`), so the pick is by seed only.

---

## 4. Cut and focus

There are 22 walkable places and the den. Nothing should be deleted: a deleted place takes passport stamps, story keepsakes and
found outfits out of two children's saves and gives a player nothing. The cut is in **attention**. For the next three months,
each place is in one of three tiers.

| Tier | Places | What happens there |
|---|---|---|
| **A. The spine: deepen** | Woods, River, Moor, Pines (with the island), Gorge; the Neighbourhood; the Rooftops and Lighthouse Point | The saga and what follows it; camp duties; the Gathering; guidance work; the skills pilot. All new design effort goes here. |
| **B. The town: finish and hold** | Park, Farm, Fairground, Market, Old House, Docks, Seaside | Guidance fixes that a playtest proves are needed. No new story, job or decoration. Park, Farm and Seaside become trial and practice grounds (below). |
| **C. The far places: freeze** | Greenhouse, Moon, Reef, Crystal Cave, Treehouse, Jungle, Snowville | Nothing, except bugs. They were built in four days (759 commits on main from 26 to 29 November) and each has a full story and six or more jobs. They are a second game beside the clan game. |

Place by place, where I would be uncomfortable:

- **Park, Seaside, Farm, Greenhouse have no story.** The owner's rule is one story per place. I would break it on purpose for
  these four. Four more stories is a month of building in the least-loved places. Give three of them a different job instead:
  the Seaside hosts the Sea Legs trial (waves and deep water are there), the Park hosts Spring Paws (benches, the fountain rim),
  the Farm hosts a stealth course in the barn. A place that is where you earn a key does not need a tale.
- **The Greenhouse is the thinnest place:** three jobs, three errands, no story, and its main use is the gate to the Jungle. I
  would stop presenting it as a place of its own for new players and treat it as the Park's glasshouse, a passage. Existing
  stamps stay.
- **The seven far places are the hardest call.** They are good, varied and finished, and they are where the goal lines and
  arrows live. They do nothing for the clan spine, and each beauty pass or fix there is time not spent on the saga. Later,
  for new saves, they are the natural destinations for keys (the Reef behind Sea Legs, the Crystal Cave behind Night Eyes),
  which would turn finished content into rewards without building anything. Until then: frozen.
- **The Old House, the Market and the Fairground** have the most intricate new stories and the least evidence that a child can
  follow them. Hold until watched.

### What kinds of work to stop for now

See the list in section 10. The short version: no new places, no beauty passes, no new stories outside tier A, no new surfaces,
no new meters, and no more agent playthroughs offered as proof that something is clear or fun.

The uncomfortable part is the pace itself. Main took 105 merges between 3 and 6 December. The two players cannot have played
a tenth of it. Each merge is small and green, and together they move the game further from anything a child has confirmed.
The fortnight's freeze in the roadmap is the most valuable item on it and the cheapest.

---

## 5. Challenge and mastery

### Where a player can fail, learn and improve today

A week ago the answer was "the daily race". Today, reading the code:

| Where | What can go wrong | What is learned |
|---|---|---|
| Long Leap trial, Rooftops and Lighthouse (`src/trials/`) | A clock, touching the ground, washing, a waking cat, pigeons, waves, wind | Rhythms with a tell about a second ahead |
| Fairground story | A show against a rival that can be lost; zero to three ribbons per trick | Timing; practice before the show |
| Docks story | The punt glides at one speed; push off at the wrong moment and miss | Timing |
| Stalk errand, and prey in general | Rush and it flees | Patience; Stealth shortens the distance |
| Odd Sock Mystery | A wrong accusation gets a shrug and another theft | Reasoning from clues |
| Fights | A wrong read of the clue | Reading, not speed |
| Race and hop course errands | Only your own time | Routes |

All but the fights and the race are less than a week old, run only on solo walks, and have not been played by a child. And
outside them nothing can be missed: leaps land exactly (`planHop` and `hopAt` in `src/traversal.js`), which is right for
ordinary walking.

Of 14 skills, one has a trial and opens places. The other 13 arrive by themselves when a stat reaches a star
(`src/catstats/milestones.js`; `src/skills.js:530`). One of them still carries the comment "STILL A SHORTCUT, NEVER A KEY"
(`src/skills.js:277`). The owner's decision (skills are keys, earned by practice and then a trial) is so far one-fourteenth
built.

### Where challenge should live

1. **Trials, one per movement skill.** After the Long Leap pilot has been watched: Sea Legs (Seaside or River: swells and a
   current), Sure Claws (Gorge: holds that crumble on a rhythm), Tightrope Tail (Lighthouse gallery or Docks ropes: gusts),
   Spring Paws (Park or Treehouse). Each follows the pilot's rules: seen and wanted first, offered in play, no new inputs,
   falls only inside the trial, nothing ever lost.
2. **Ribbons.** One to three per course: finished, finished without a tumble, finished with time to spare. The Fairground
   story already keeps ribbons (`rec.best` in `src/placestory/fair/`), so the idea is in the game. The trials spec ruled out
   medals for the pilot; I would add ribbons after it, because a ribbon is what makes a passed trial worth playing again, and
   replay is where mastery lives. Never show one player's ribbons beside the other's.
3. **Saga set pieces.** The Moor's race to the border and the Pines' kit carry are the right size: one tense minute inside a
   story, where being late changes a line and not the outcome.
4. **Stealth.** The jobs have a watcher with a view cone. "Do not be seen" is the one kind of challenge that suits a cat
   perfectly and needs no new input. It deserves a trial of its own for the Stealth stat, which has no skill yet.

### Keeping it kind to the younger player

- A fail resets within five seconds, with "Again" under the thumb, and costs nothing.
- A weaker stat means a longer clock and an earlier tell, never a locked door (the cat-stats rule, already built for Long
  Leap: `src/trials/clock.js`).
- **Silent assist:** after the third fail in a row, the next attempt is a little kinder (the wind drops, the sleeper dozes
  longer). Nothing says so. After a pass it goes back.
- A trial is always one child's own. No race against the other player, no shared scoreboard.
- Either player can stop at any time and the offer stays.

---

## 6. Playing together

### What is true today

- **The seven new stories, the saga and the trials run only alone.** Never in an online room, never with a second cat on the
  couch (`src/placestory/hook.js:19-21`, `src/game/trialhook.js:39-44`). The six older far-place stories can be shared in a
  room (`src/reefmission.js:13`). The reason for the rule is sound (two saves at different steps), but the effect is that
  together the two players get mostly the toy box, and alone each gets the game.
- **Online co-walks** share jobs when both devices are on the same build (`JOBS_KEY`, `src/jobs/jobflag.js:31`). Errands are
  each cat's own. Treasures, knock-overs and digs go to whoever arrives first, and the other sees "got there first"
  (`src/game/netevents.js:229-234`).
- **Couch mode** (two controllers, one screen) now has a Settings switch (`src/settings.js:41-43`), split screen when the cats
  part (#173) and a control bar each (#174). The second cat still plays out of the first player's save: one pot of paws, the
  first cat's skills, and an end tally that names who found more (`src/coop/words.js:35`). The assessment of 28 November found
  that "nothing requires two players"; that has not changed.
- **The shared colony** remains the best thing the two players have in common, and it works without both being present.

### What to do, in order

1. **Pay both, compare nobody (S).** Every pick-up in a room or on the couch pays both cats; the tally becomes "Together you
   found 15". This was the fun review's second item and is still the cheapest fairness fix in the game.
2. **Let a second cat help in a story (M to L).** A part may run when it is due for the player who started the walk (the host).
   Only the host's save advances, so the two saves never need to agree. The helper earns paws, stat growth and a "helped"
   line in her journal, and plays her own turn later with the roles swapped. Start with the Long Dry's Pines kit carry and
   the Moor border, where a second cat has an obvious part.
3. **Trials with a friend (M).** One cat runs the course. The other can do one helpful thing per hazard: sit on the washing
   line's post so it swings less, keep the sleeper purring. The younger player can take either part.
4. **One step that needs two in each territory's job set (M).** Two cats on two stones; one holds the gate while the other
   carries.
5. **The second couch player's own progress (L).** The device already supports several players, each with their own save
   (`src/players.js`). Couch mode could seat player two with their own cat, skills and paws. It changes how saves are used, so
   it is for the owner to approve, and it is the last item here for a reason: items 1 to 4 make playing together better with
   no save change at all.

A caution for the playtest: watch which of the two modes the children choose when nobody suggests one. If they mostly play
together, item 2 moves to the top of the whole roadmap, because otherwise the saga will be played in the minority of their
time.

---

## 7. The Warrior Cats fantasy as backbone

The older player's love of the clan books is the strongest motive in this project, and the game has the pieces: five
territories with camps, patrols, borders, intruders and fights; a pick-your-clan moment; mentors and elders; a truce island;
rank; name endings from a closed list; and a second word set so that a public build names no series.

**The Long Dry is the right first saga.** A problem that threatens all five clans, no clan as the villain, clues gathered by
helping each in turn, a Gathering where the clues are laid out, a kind ending, and a ceremony. Its design is good. Its telling
is the risk (section 2).

**What it leaves open**

1. **Nothing follows warrior.** After the ceremony the role card's next step reads "after a trial that is coming later" (#178).
   The special roles still open by walk count.
2. **A second cat cannot become a warrior.** Only the Long Dry raises rank (`src/placestory/host.js:45` is the only caller of
   `raiseRank`), and it does not replay. Every other cat stays an apprentice or a kit.
3. **Daily clan life is thin beside the saga.** Patrols and intruders pay a few paws and ask nothing.

**What comes after**

- **Clan life as the everyday loop.** The three camp duties and the weekend Gathering from section 1. These turn "being in a
  clan" from a story told once into a place to return to.
- **The apprentice path for later cats.** A second cat becomes an apprentice by being presented at a Gathering, and a warrior
  by passing two trials and a week of duties, named at the next Gathering. No story replay is needed, and it gives trials and
  duties a purpose beyond themselves.
- **After warrior: a mentor.** The second saga gives her an apprentice of her own: a young clan cat who follows her, whom she
  shows the routes she has mastered. To teach a skill she must hold it, which makes every key worth earning twice. In a walk
  together, the apprentice's part can be the other player's cat.
- **The roles as paths, not picks.** Medicine cat through the Senses and Heart skills and a herb-finding saga part; deputy
  through leading patrols; leader last, and still needing the colony.
- **One saga a season.** Dry season now; then the thaw, the newleaf floods, a lost kit. One a quarter.

For a public build, test the everyday words (kitten, scout, ranger; crews) on a child who has not read the books. The fantasy
is weaker without the series' words, and the first-week path must carry more of the weight there.

---

## 8. Measuring with three players

Three players give no statistics. They give something better if it is used properly: you can watch all of them. The method is
direct observation, plus what the game already writes down, compared for the same child before and after a change.

### What the game already records

| Source | Where | What it can tell |
|---|---|---|
| Walks per place | `state.walks` in the save | Which places they actually go to. Read this before any decision in section 4. |
| Screens opened | `state.usage` (`src/usage.js:19-22`), shown under Game settings, "What gets used" | Which menus are dead. |
| The job log | On the device, same panel (`src/jobs/logview.js`) | Per job: finished or left, seconds per step, highest help rung, retries. |
| Story records | `state.placeStories`, and the six older stories' steps | Where each story stopped. |
| Stats and skills per cat | `state.catStats` | What kind of play they do; whether a trial was reached. |
| Visits and streak | `state.visits`, `state.streak` | Opens (page loads, not days) and consecutive days. |
| The performance log | On the device, 300 rows, one per 30 seconds, each with the minute and the place (`src/perflogcore.js:9-10`) | The last two and a half hours of play, as a timeline of where. A session clock by accident. |
| Race best, fights won, colony feeds | The save | Small signs of repeated, chosen play. |

### What to add (small, on the device)

1. **A play diary (S).** One row per day for 60 days: minutes played, walks, places, chapters advanced, jobs and errands done,
   trials tried and passed, minutes walked together. Shown under "For grown-ups". It answers "did they come back, for how
   long, to do what" without anyone watching. If it is to ride the cloud save so that both devices can be read in one place,
   the privacy page needs a line, and that wording is the owner's.
2. **A story-step log (S),** the same shape as the job log: seconds per step, highest help rung, asks, whether the walk was
   left during the part.
3. **A trial log (S):** attempts, how each failed (clock, ground, which hazard), and the attempt that passed.

### What to watch in a playtest

Behaviour, not opinions:

- The first thing tapped on the home screen, each day.
- The minute of the first "what do I do now?", and what was on screen.
- Whether they choose a place for a reason they can name ("to finish the sock one") or at random.
- How a session ends: asked to stop, or drifted away. A child who has to be told to stop was held.
- Unprompted return: did they open the game without it being suggested, and what did they do first?
- Whether they ever drag the view.
- Whether they read toasts, and which.
- Whether they talk about the game away from it, and about what.
- When they choose to play together and when alone.

### A light protocol

- **Twice a week, fifteen minutes, one child, silent.** The rules of `docs/PLAYTEST-SCRIPT.md` (do not help, write what they do).
  Use section 2.7's notes for any story part.
- **Once a week, both together, ten minutes, silent.** Count each "that was mine", each time one waits for the other, and who
  leads.
- **Once a week, read the diary and the logs** on each device. Five minutes.
- **One question a week, asked away from the game:** "What are you going to do next in Whisker Walk?" An answer with a goal in
  it is the best single measure of whether the loop works.
- **Change one thing between sessions** where possible, and note which build each session used (Game settings shows it).
- **Keep a one-page log in the repository** (dates, build, what was seen), with no names and no personal details.

---

## 9. The roadmap

Ranked within each period.

### The next two weeks: watch, and fix only what watching finds

| # | Item | Why | Effort | Depends on | Risk |
|---|---|---|---|---|---|
| 1 | **Content freeze and the playtest protocol** (section 8) | Nothing built since 3 December has been seen in a child's hands | S (the owner's time) | Nothing | Two quiet weeks feel like lost momentum |
| 2 | **Switch the Long Dry on, with observed first plays** (older first on one chapter, younger first on the next) | It is the spine; first plays are scarce | S | PR #177 | A first play spent on a part that is not ready |
| 3 | **World-first pass on the Long Dry parts each child will reach next** (section 2.6, item 1) | The backbone is the most text-led story | M | Nothing | Chunk size ceilings; changes to tests that pin the lines |
| 4 | **`whatsNext`: home line, the walk card's last line, a map pin** | The cheapest fix for "where do I go and why" | S to M | Nothing | Start-up budget is nearly full |
| 5 | **Check and settle job pay and stat tags:** the second job of a walk (`src/jobs/finish.js:13`); recipe jobs' growth (`src/catstats/tags.js:38`); the card's stat pick (`src/jobs/card.js:38`) | The loop's main reward may be silently missing | S | An owner's ruling on the second job | `JOBS_KEY` bump for rooms |
| 6 | **Co-walk and couch pay both; "Together you found"** | The cheapest fairness fix | S | Nothing | Both earn more paws, so item 14 matters more |
| 7 | **Play diary, story-step log, trial log** | The game reports what nobody watched | S to M | The owner's word on privacy wording if it syncs | Scope creep into analytics; keep it on the device |
| 8 | **Hold ambient toasts and prompts during every story's beats** | One voice at a time | S | Nothing | A held toast shown late and out of context |

### One to three months: one kit, one ladder, a rhythm

| # | Item | Why | Effort | Depends on | Risk |
|---|---|---|---|---|---|
| 9 | **The shared guidance kit on the story host;** apply to the rest of the Long Dry, the six older stories, then the town stories where the playtest showed stalls | Stories are the heart; three dialects become one | L | A byte budget for the kit (decision 5); the standard merged to main | Regressions in finished stories; conflicts with any work in `src/world/` |
| 10 | **The one-ladder screens:** clan rank on the HUD and home; a cat page with rank, keys and stats; the passport per place; paw rank, three goals and best walk retired from view | A child can say where she is and what is next | M | Items 2 and 4 | The everyday word set must read as well; nothing earned may vanish |
| 11 | **Trials for the other four movement skills, with ribbons and silent assist** | Skills as keys is one-fourteenth built; mastery needs replay | L (about M each) | What the Long Leap playtest shows | Frustration for the younger player; each needs a wanted place to open |
| 12 | **Three camp duties a day and the weekend Gathering** | A reason for tomorrow and for next week | M | The Long Dry finished by at least one player | Duties that feel like chores; date handling across devices |
| 13 | **A second cat as helper in stories and trials** | Together currently means no saga, no town story and no trial | M to L | Item 6; what the playtest shows about how they play | Room rules; story chunk sizes |
| 14 | **Economy pass:** less drip, camp gifts and den rooms to save for | Paws stop mattering in a week | M | Asking the players whether paws matter to them | Feels like something was taken away; never reprice what is owned |
| 15 | **A later cat's path to warrior** (two trials, a week of duties, named at a Gathering) | Second cats are stuck below warrior | M | Items 11 and 12 | A grind if the numbers are wrong |

### Three to six months: the next season, and the world outside the family

| # | Item | Why | Effort | Depends on | Risk |
|---|---|---|---|---|---|
| 16 | **The second saga, with the step after warrior** (a mentor with her own apprentice) | The ladder needs a next rung, and a saga a season is the renewable hook | L | Items 9 to 12 | Repeating the Long Dry's telling problems; build it on the kit from the first line |
| 17 | **For new saves: places open by deeds, far places by keys** | Finished content becomes rewards | M | Item 11; a decision on public launch | None for existing saves if nothing is ever taken away |
| 18 | **The second couch player's own progress** | Fairness on the big screen | L | Owner's approval (saves) | Save handling across player slots |
| 19 | **A first-week path in the everyday words,** tested on a child who has not read the books | A public build has no second player and no series words | M | Items 4 and 10 | The fantasy is thinner without the books |
| 20 | **Only then: new places, and beauty passes where the diary shows the players walk** | Breadth after depth | per place | Everything above | Sliding back to the old habit |

---

## 10. Stop doing, for now

1. **New places.** Twenty-two and a den are enough for a year.
2. **Beauty passes.** Ten merged on 5 December. Resume only where the play diary shows the players spend time, or where a
   playtest finds something ugly or confusing.
3. **New stories outside the spine.** No stories for the Park, Seaside, Farm or Greenhouse; no second chapters in the far places.
4. **New surfaces.** Keep the web, the iPad app, TV mode and the Board build working. No Android port and no native rewrite
   while the game itself is being found.
5. **New meters, badges, counters or currencies.** Section 3 removes some; add none.
6. **Words and arrows as the fix for a stuck point.** If a step needs a direction in text, change the step.
7. **Agent playthroughs and picture "blind tests" as evidence of clarity or fun.** They are good regression checks. They are
   not players.
8. **Merging faster than the two players can play.** Batch what is built and release it to them at the pace of the playtests.
9. **Seasonal shelves and merchandise beyond what is built.**

---

## 11. Decisions for the owner

1. **A two-week content freeze** while the two players are watched: yes or no?
2. **The Long Dry:** switch it on now with observed first plays and fix ahead of the children (my recommendation), or hold it
   a week for the world-first pass?
3. **The spine:** is clan rank (kit, apprentice, warrior; kitten, scout, ranger in the everyday words) the one ladder shown on
   the HUD and home, with the paw-count rank retired from view?
4. **The three walk goals and the best-walk record:** retire them?
5. **A byte budget for a shared guidance chunk** that both jobs and stories load. Today the size ceilings are deciding how
   stories guide.
6. **Goal lines and arrows** in the Moon, Reef, Crystal Cave and Greenhouse: agreed that they stay for now. What is the test
   for removing them? I suggest: both players finish one of those stories with them hidden.
7. **"One story per place":** exempt the Park, Seaside, Farm and Greenhouse, and make three of them trial grounds?
8. **The seven far places:** frozen for three months?
9. **Ribbons on trials** after the pilot (the trials spec ruled medals out for the pilot itself)?
10. **A second cat as a story helper,** where only the host's save advances: acceptable?
11. **A real-calendar rhythm:** three duties a day and a weekend Gathering, with no penalty for missing either?
12. **The play diary:** on the device only, or carried with the cloud save? The second needs privacy wording, which is yours.
13. **The second job of a walk:** should it pay? (If my reading of `src/jobs/finish.js:13` is right, today it does not.)
14. **The drip:** pay "spotted a pigeon" only the first time per kind per walk? Ask the two players first whether they enjoy
    it.
15. **Public launch:** this roadmap is ordered for the two players. If a public build is wanted before the spring, item 19
    moves up and item 17 with it.
