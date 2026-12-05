# Is Whisker Walk fun? A review of play, engagement and retention (3 December 2026)

This reviews Whisker Walk as a game, not as code. No game code was changed. The evidence is:

- the design record (README, ROADMAP, SESSION-HANDOFF, PLAYTEST-SCRIPT, the menu review, the jobs blind test, the beauty backlog, CHANGELOG, and the specs and plans in `docs/superpowers/`);
- a map of every loop, read from `src/`;
- about 25 minutes of play in headless Chromium, driven by Playwright, at phone size (390×844) and tablet size (820×1180).

I played three saves: a brand-new player, a "day 7" save (16 visits, 14 walks, 9 places open), and a "day 30" save (64 visits, every place open, every story finished). Pictures are in `docs/pictures/fun-review-2026-12/`.

What I could not check:
- Sound (the browser was muted).
- How the touch stick feels under a real thumb.
- Frame rate (software graphics).
- The family's own word set, which is sealed. I played the public "everyday words", where the town is Peopleville and the clan is a "crew".
- Co-walks and the shared colony, because cloud play isn't set up in a local build. Nothing was written to the live Supabase project. The browser was blocked from every host except the local server.

Three docs the brief names (`whisker-walk-players.md`, `whisker-walk-playtester-backlog.md`, `whisker-walk-fair-backlog.md`) are not in the repository on any branch. They are memory notes from another session (`docs/engineering-review-2026-11-27d.md:23` cites one as "memory note"). Where I quote what the children asked for, it comes from the specs, which record it.

## Verdict

1. Whisker Walk is a lovely place to be a cat. There are 22 places that look alive, and it's generous: something pays every few seconds, nothing can go wrong, and the first walk teaches without words getting in the way.
2. My estimate, which only a playtest can confirm: it holds a child for about a week. During that week a new place opens every two walks and the shop is still full.
3. After that it becomes a large toy box. A walk has no shape, the three goals are the same chores everywhere, rank is a number, and paws stop meaning anything once the shop is bought out. Everything costs about 2,650 paws, which is roughly ten good walks.
4. **The biggest thing holding it back is that a child has no reason to go to a particular place and do something only that place has.** The fix is already built: place jobs, in all 22 places, blind-tested. It is switched off (`?jobs=1`), and the iOS app the children use can't switch it on.
5. Turn jobs on after one short playtest. Make co-walks pay both cats. Then give the 11-year-old's love of the clan books a real path: becoming a warrior by doing things, not by counting walks.

## Scorecard

### Core walk loop: 3/5

Walking is pleasant. The cat is well animated and the places are dense. There is a lot to touch:
- pounce, climb, swim, carry and stalk prey that really runs and hides (`src/critters.js:52-67`, `:826`);
- knock things over, dig, sit in boxes, drink at the fountain, ride a seal.

The weakness is that most pay comes from being **near** things, not from doing them:
- "Spotted a cooing pigeon +5", "Nice view: the fountain +8" (`src/game/interactions.js:193`, `:759-765`).
- In 150 seconds of my bot wandering the Market at random, the game counted **20 discoveries and 139 paws** (picture 04). A second 150-second run gave 19 and 121.

When aimless wandering earns that much, the toasts become wallpaper, and the special moments (a legendary cat, a golden mouse, a story ending) don't stand out from the drip. Nothing ends a walk but "Head home", and nothing is at stake: the worst outcome is a 5-paw scuffle (`src/enemies.js:362`). That is right for the 9-year-old. But it also means a walk is never a story with a beginning and an end unless a place story or a job gives it one.

### Goals and direction: 2/5

Each walk deals three goals from one pool of 12 (`src/goals.js:6-20`): "Spot 4 animals", "Knock 3 things over", "Take 2 photos", and so on. They pay 15 each, plus a 40 jackpot (`src/goals.js:70`).
- They are the same chores in every place. Crystal, Jungle, Reef and Snowville have only three goal types, so they deal **the identical three goals every walk** (`src/world/reef.js:107`; on my Reef walk: special places, treasures, photos).
- On a phone the goals box is one collapsed line (picture 07), so a child mostly doesn't see them. My Market walks finished 1/3 and 0/3.

The real direction lives elsewhere:
- **Place stories** in 6 places (Marlo, Lumi, Pip, Tilly, Nutmeg, Mossy). They are good, but each is told once and then drops to an "errand of the day" for 25 paws.
- **Market missions** and the **villager quests**.

The owner's own observation is the most important line in the record: "The kids go back to places to explore, but lose interest when there isn't a clear job to do" (`docs/superpowers/specs/2026-11-29-place-jobs-design.md:10`). The answer to it is built:
- 28 job recipes in 22 places;
- three blind-test rounds, with fails falling from 9 to 2 (`docs/jobs-blindtest.md:265-279`);
- a help ladder with no text.

But it is off by default (`src/jobs/jobflag.js:4-12`). The playtest script itself notes that the iOS app can't turn it on (`docs/PLAYTEST-SCRIPT.md:75`).

### Rewards and economy: 2/5

One currency, "paw points", is the right call, and the menu review's "one name for points" landed (`src/ui/hud.js:127`). The problem is the size of the pot against the size of the shop:

| | Paws |
|---|---|
| Earnings per walk: my random-wandering bot, 150 s at the Market | 121–139 |
| Earnings per walk: practised player, a full walk (estimate from the award table, `src/discoveries.js:6-103`) | 250–500 |
| Shop accessory | 20–45 (`src/progression.js:346-373`) |
| All places | about 1,050 |
| Everything permanent | about 2,650 |

So a child can afford a hat every few minutes, and after about two weeks there is nothing left to want. Rank needs 12,000 lifetime paws and gives nothing (`src/progression.js:306-316`).

Two screens show the result:
- On my day-30 save with 2,350 paws, the home screen's best suggestion was "You have enough for the Cozy Beanie. Tap Dress up!", a 20-paw hat (picture 10; `src/ui/nextthing.js:133`). The save was made by hand, so it still lacked the Beanie. But the rule is the point: when there's no new place, the game's answer to "what next?" is the cheapest thing to buy, and after that it's the next rank (`:167`).
- The walk summary is a page of numbers ("139 paw points, 20 discoveries, 1/3 goals done", picture 04) with no line about what to do next time.

The rewards that do carry weight are **finds, not purchases**:
- 39 found outfits, one hidden find a walk (`src/foundwear/rules.js:22-29`);
- 78 golden mice (`src/goldmice.js:268`);
- visit prizes;
- colony milestones that give accessories, not points (`src/colony.js:365-370`).

### Variety and novelty across the 22 places: 4/5

This is the game's strongest pillar. The places don't just recolour each other:
- an underwater Reef where the cat floats in a dive suit and rides a seal (picture 09);
- a Moon, a Crystal Cave, Snowville with skis and a snowmobile, a Fairground with rides;
- clifftops in the Gorge, rooftops with planks and gaps.

They open quickly and in a readable order on a good map (picture 05). Most are free, and each needs two walks in the place before it.

What pulls the score down is that the verbs and goals inside the places are mostly shared. A Reef walk asks for "2 photos" the way the Park does. The novelty is in looking, and looking runs out. Each place has a story or a job list, but once that is done the place is scenery plus generic goals. The beauty backlog rightly calls more decoration "FILLER" (`docs/beauty-backlog.md:9`).

### Mastery and progression: 2/5

There is very little to get better at:
- **Skills** (14, `src/skills.js:168-481`) are the best idea here. Each is earned by doing a thing ("reach 10 high perches") and changes how the cat moves. But they are quiet: "1 of 14 earned" in the menu (picture 11).
- **Fights** are fair by design. They are about reading an honest clue, with 4 seconds to answer, taps in the first quarter second ignored, and losing takes nothing (`src/fight.js`). There are four special moves to earn (`src/fightmoves.js:12-17`).
- **The daily race** is the only timed skill test, and its best time is kept only on that device.

Everything else is counted, not mastered:
- rank by lifetime paws;
- the clan role (kit, apprentice at 3 walks, warrior at 10: `src/catrole.js:32-33`);
- places opened by "explore X 2 more times".

For a Warrior Cats reader, becoming a warrior because you went on ten walks is the flattest possible version of the books' central moment.

### Expression (cat builder, outfits, den): 4/5

This is strong, and the 11-year-old asked for it ("make their own cat from scratch", `docs/superpowers/specs/2026-10-31-cat-builder-design.md:7`):
- The cat builder is free, with three slots (`src/progression.js:2064-2080`). Picture 06 is the dress-up screen.
- Outfits come in seven slots, with saved outfits and a cat that sits or stands.
- There are about 80 things to wear, from the shop, finds, visit prizes and holidays.

Two weaknesses:
- The den is small: 12 pieces for 415 paws in total (`src/den.js:24-39`), so it is finished in a day.
- Being seen is the point of a cosmetic for a Roblox player, and only a sibling on a co-walk or the colony ever sees the outfit.

### Social play: 3/5 for the family, 1/5 for a stranger

For the siblings, the async colony is the best-designed retention system in the game:
- one shared bar per cat;
- shy cats that need both children's feeding (`src/colony.js:125`, `:168-226`);
- a "While you were out" card;
- add-only rules so neither child can undo the other's work.

Two things break the design's own rule that "any mechanic that pits the partners directly against each other on reflex or speed will be lost by the younger one" (`docs/superpowers/specs/2026-10-24-whisker-walk-v21-reason-to-come-back-design.md:144-146`):
- **In an online co-walk, treasures, knock-overs and digs go to whoever gets there first.** The other child sees "Pip got there first!" (`src/game/netevents.js:225-234`).
- **Couch co-op ends on a score card**, "A found 12, B found 3" (`src/coop/words.js:35`, `src/coop/index.js:239`).

That is exactly the comparison the 9-year-old loses. The couch review also found that "nothing requires two players" (`docs/couch-two-pads-assessment-2026-11-28.md:63`), and that the second child can't pick their own cat or earn their own paws.

For a stranger's child there is no social play at all, by design: no strangers, friend codes only. That is the right safety call, but it means the public game is single-player.

### Retention hooks (day 2, 7, 30): 2/5

| | What pulls a child back |
|---|---|
| **Day 2** (strong) | Two new places are about to open ("One more walk here and … opens!"). The streak bonus grows (+10). The race course is new. A visit prize is near (visit 5; `src/visits.js:8-17`). |
| **Day 7** (thinning) | Most of the map is open. The shop's best items are bought. The home line is about a hat (on my day-7 save too: "You have enough for the Cozy Beanie"). Visit prizes count page loads, not days (`src/progression.js:2171`), so they say nothing about coming back. |
| **Day 30** (empty) | Paws are pointless, the rank is near the top, every story is finished (each ends in "watch it again", as at the Reef), and the found outfits in visited places are done. What is left: the colony (only with both children and the cloud), the holiday shelf (300 paws, gone in a walk), and whatever new place the owner ships next. |

So far, retention has been carried by the owner shipping a new place every few days. That works for two children with a parent who builds. It won't work for a public launch, and it is the most expensive way to keep a child.

## The first ten minutes (from the Playwright run)

**0:00, home (picture 01).** One cat on a stage, a speech bubble ("Hi! This is our first visit together. I found something for you…"), a big present, and one pink button, Explore. Tapping the present gives a Party Crown, and the line becomes "A friend is waiting outside. Tap Explore!". It is clear, warm and needs one tap. Everything fits on one phone screen.

**0:15, first walk in Peopleville.** The steps go one at a time, about ten seconds each if the child does them:
1. "Push the circle to walk." After ten idle seconds it adds "Put your thumb on the circle. Slide it up."
2. A guide cat appears: "Walk to Pumpkin."
3. "Tap the button to say hello."
4. "Pumpkin is hungry. Tap the button again" (picture 02).
5. "Follow Pumpkin!"

Nothing can go wrong (`src/tutorial.js:8-13`). This is the best-made part of the game.

**Where a new child could stumble:**
- The feeding toast says "Fed Pumpkin 🐟 — 1/6". Six of what is never explained on the first walk.
- While following, my bot strayed to a border post: "🔒 The Moor opens after you explore the Woods 2 times · 0/2" (picture 03). On the first walk that names two places the child has never heard of and can't reach.
- After the guided walk, the second walk is free play with three generic goals and nothing pointing anywhere.

The end-of-walk card (picture 04) is numbers, a streak line and "Continue". A child doesn't learn what is waiting next time. I would expect the first "what do I do now?" on walk two or three. Only a playtest can confirm that.

**Phone clutter, measured.** The playtest feedback in `docs/superpowers/specs/2026-11-28-story-cards-design.md:36` was that messages take a quarter of a phone screen.

I sampled the walk screen every 4 to 5 seconds and measured every visible text panel as a union of rectangles on a 4-pixel grid. I left out the fixed parts: the paw count, rank, mini-map, the three round buttons and pause.

| Walk | Size | Busiest moment | Average |
|---|---|---|---|
| First walk (tutorial), both measures agree | phone | 13% (hint bubble + toast + the feed prompt, picture 02) | 9% |
| Market, day 7, first run | phone | 11% | 4% |
| Market, day 7, wider measure that counts any panel | phone | 7.8% | 2.9% |
| Reef, day 30, wider measure | tablet | 6.6% | 5.0% |

So the quarter-screen problem is fixed:
- phones show one toast at a time;
- toasts move to the top in portrait (`src/ui/hud.js`, `src/style.css:246-341`);
- the goals collapse to one line.

What still covers the play area:
- **The prompt pill** sits over the cat's feet. "feed Pumpkin 🐟" is about 200×80 pixels.
- **The hint bubble** is full width at the top.

On the tablet, one moment stacked five lines at once (picture 09):
- "Hold on! Steer gently with the stick.", which is **drawn over the rank pill**;
- "Marlo's errand of the day";
- "Drag here to look around.";
- a toast that reads "**You spotted You rode a seal!**", a wording slip;
- "Hop off the seal".

That is not a quarter of the screen, but it is five things to read while steering a seal.

**A new job on a phone (picture 08).** The job box shows the premise on **one line with an ellipsis**: "A sneaky rat has run off with t…". This happens on every touch screen, iPad included (`src/jobs/jobbox.js:34-35`). The full line shows only during the 3-second camera glimpse at the start, and the premise is the only text a job ever shows.

## What's working: keep these

- **The guided first walk and the launch screen.** One tap to play, a present, one instruction at a time, and nothing can go wrong. The menu review's 15 changes were mostly made: 12 done, 1 partly, 2 not done or dropped. Examples: sound on the Paused card (picture 12), "paw points", "My cats", "explore" wording.
- **No timers and no failure** in the walk, fights or jobs. A missed day costs only the streak.
- **Fights that are about reading, not speed.** The honest clue, a 4-second answer and losing takes nothing (`src/fight.js`).
- **Finds as rewards:** found outfits, golden mice, legendary cats. This is "wander and find a new hat", exactly as the owner asked.
- **The colony's rules:** one bar per cat, add-only, shy cats needing both children, and "While you were out".
- **The places.** Their variety and look are the game's main asset. The world map makes them legible.
- **Place jobs as designed:** no step text, a help ladder in the world (ears, the cat walking a few steps, a scent trail), no timers, and in a room the same job for both cats with shared progress.
- **The cat builder and dress-up.**

## Ranked changes

I checked each one against what is already built or switched off.

| # | Change | Effect on fun or retention | Size | Serves | Already built? |
|---|---|---|---|---|---|
| 1 | **Turn place jobs on by default, and point at them.** First run the jobs section of the playtest script. Make the home "next thing" line and the end-of-walk card name the next job or story step ("The Docks: a rat has the barge key") instead of a hat (`nextthing.js:133`) or the rank (`:167`). Let a tap open the job box's full premise on touch. | Gives every walk a reason and a shape. Fixes "lose interest when there isn't a clear job". The biggest gain for the least work. | S | Both | Jobs: built, off (`jobflag.js:4-12`). The pointer line: not built. |
| 2 | **Co-walks pay both cats.** Treasures, knock-overs, digs and yarn count for everyone in the room or on the couch. Drop "got there first" and turn the couch tally into "Together you found 15". | Removes the main place the game pits siblings against each other on speed. | S–M | Family | No. First-come is deliberate (`netevents.js:225-234`; `coop/words.js:35`). |
| 3 | **The apprentice path.** Kit to apprentice to warrior is earned by clan deeds: hunt prey and carry it to the camp's pile, walk the border, help a mentor with a territory job. The warrior step is a ceremony at camp, with a name ending from the closed list. | Turns the 11-year-old's love of the books into a goal she chooses and remembers. | M–L | 11-year-old first; a "crew" version for the public | Partly: roles by walk count (`catrole.js:32-33`), name endings from a closed list, camps, carry, prey that flees, territory jobs. |
| 4 | **One paw sink worth wanting.** Choose one: a small shelf that changes each week (the holiday-shelf code already does seasons, `holidaywear.js`); den rooms or bigger den furniture; or paws that buy something for the colony (a feast for the den cats). Don't reprice the old shop. | Keeps paws meaningful after week two. Gives day 7 and day 30 something new. | M | Both | No. Only the seasonal shelf exists. |
| 5 | **Fewer, bigger rewards.** Pay "Spotted a pigeon" only the first time ever, or once per kind per walk, so the remaining toasts are events. | Makes finds and story moments stand out. Fewer toasts on a phone. | S (tuning) | Both | No. Playtest first: the Roblox player may like the drip. |
| 6 | **One "needs two" moment in each job when two cats are walking.** One cat holds the gate while the other carries, or two cats push the crate. The younger child can take either part. | Makes a co-walk different from two solo walks. | M | Family | No ("nothing requires two players"). |
| 7 | **Couch co-op: the second child picks their own cat and earns their own paws,** with equal menu access. | Fairness on the TV. | L | Family | No (the couch spec's Option B). **Changes the save format: ask the owner.** |
| 8 | **A first week path for a stranger's child.** Five short, hand-placed nudges: Park, first job, Market, first story, first found outfit. Built from the "next thing" rules and the unlock order. | The public build has no sibling and no clan words, so it needs a pull of its own. | M | Public | Partly: the "next thing" rules and the unlock order. |
| 9 | **Small monthly events** using the holiday machinery: a find errand plus one earned piece, about one a month. | A day-30 reason that isn't a whole new place. | M | Both | Partly: the holiday code. The four Winter Lights pieces can't be earned today (`progression.js:2600` returns null for winter, and no winter finds are planned), so fix that bug first. |
| 10 | **Daily race: personal best only, never sibling against sibling.** Add a weekly "your best this week" with a small prize. | A small skill loop that doesn't hurt the 9-year-old. | S | Both | The race exists and its best is per device. |
| 11 | **First-walk and text fixes.** Explain "1/6" the first time ("6 meals and Pumpkin will trust you"). Hide locked border posts on the first walk. Fix "You spotted You rode a seal!". Move "Hold on! Steer gently" off the rank pill. | Removes three moments of confusion. | S | Both | No |
| 12 | **Prune by use.** Read "What gets used" (Game settings) on both children's devices. Fold away what neither opens (Album into Journal is waiting on this). | Fewer doors on the menu. | S | Both | The counter exists (`src/usage.js`). |
| 13 | **Pause new places until 1 to 3 are in.** | 22 is plenty. The same effort spent on reasons to return pays back longer. | 0 | Both | — |

## Design sketches for the top three

### 1. Jobs on, and the game always points at the next one

**For the player.** The home screen says what is waiting: "🧺 The Docks: a sneaky rat has the barge key." Tapping that line chooses the Docks. On the walk, the job box replaces the goals (as designed). When the job is done, the walk card ends with the next thing: "Next time: Old Salty is hungry at the Docks", or a story step somewhere else.

When the child has finished jobs everywhere they've been, the line points at the nearest place that isn't open yet. On a phone, a tap on the job box shows the whole premise.

**Systems it uses.**
- `src/jobs/` already picks a job by hash, never the same one twice in a row, and the same job for everyone in a room (`src/jobs/pick.js`).
- `src/ui/nextthing.js` is an ordered list of rules. A "job waiting" rule goes above rule 8 (the hat).
- The walk summary already adds conditional lines (`src/game/walk.js:2698-2737`).
- The jobs code is in its own lazy chunks of 3–8 kB per place, so start-up size doesn't grow.

**Risks.**
- **Sibling fairness:** jobs in a room are shared, so this is fine.
- **Save format:** none beyond what jobs already save (`state.jobs`).
- **Phone screen:** one more line on the home screen, replacing the hat line, not added to it.
- **Start-up size:** the rule is a few lines, and the job text is already lazy.
- The real risk is the two blind-test fails (docks-sardine step 3, reef-camera step 2) and the 8 wave fails. Run the playtest script's jobs section with both children first, and fix whatever both get stuck on.

**Question for the owner:** Do jobs stay on after a place's story is finished, or does the "errand of the day" come back there?

**Question for the 11-year-old:** "If the game told you on the home screen what job was waiting, would you go there, or somewhere else?"

### 2. Walking together pays both cats

**For the player.** In a room or on the couch, when either cat picks up a treasure, both get the paws and both see "You found a treasure!". At the end, the couch card says "Together you found 15 things!". The race and fights stay as they are: the race is one cat's own time, and in a fight one cat fights while the other cheers.

**Systems it uses.**
- `src/game/netevents.js` already receives each remote collect, tip and dig event. Today it removes the object and shows "got there first". Instead, it would also pay the local cat with the same award key, so it is still once per walk.
- The couch code (`src/coop/`) already counts finds per cat. Show the sum instead of the split.
- Holiday finds already do this: "A partner's cat reaching one counts for this child too" (`src/world/holidayfinds.js:10`). This is the same rule, applied everywhere.

**Risks.**
- **Fairness:** this is the fairness fix.
- **Save format:** none. It is paws and per-walk awards.
- **Wire:** no new event types, only a new reaction to existing ones. Old builds in the same room still behave the old way, which is acceptable for a family that updates together.
- **Phone:** one toast instead of a different toast.
- **Start-up size:** none.
- **Economy:** both children earn more, which makes change 4 more urgent.

**Question for the owner:** Should a treasure stay on the ground until both cats have touched it, so each child gets the pick-up moment, not just the paws?

**Question for the 11-year-old:** "When you walk with your brother, is it more fun if you both get every treasure, or if you race for them?"

### 3. The apprentice path (from kit to warrior by doing)

**For the player.** A made cat starts as a kit in the camp. The leader gives it a mentor (a named clan cat), and the cat becomes an apprentice with a short ceremony: the clan gathers, and the mentor touches noses. Apprentice tasks are clan jobs in the home territory, a handful in all:
- hunt a mouse and carry it to the camp's fresh-kill pile;
- walk the border and mark both posts;
- bring moss to the elders;
- chase off one intruder, which can be done by backing off as well as fighting.

When the tasks are done, the warrior ceremony gives the cat its warrior name, built from the game's closed list of name endings (never free text). The kits and elders greet it by that name from then on.

Then come the special roles that already exist (deputy, medicine cat, leader), each with one deed of its own instead of a walk count.

**Systems it uses.**
- `src/catrole.js`: roles, the closed name-ending pool, the "seen" step for cards. Today the steps come from walk counts (`:32-33`); they would come from deeds instead.
- The job system for the tasks: it has carry, hunt, reach, lead and repeat step types (`src/jobs/recipe.js:3-8`), and the five territories already have job files.
- `src/carry.js` and fleeing prey (`src/critters.js`).
- Clan camps and cast (`src/clancast.js`, `src/clancats.js`).
- Intruders, where backing off counts.
- All words go through the word sets, so the public build gets a "crew" version ("trainee" and "crew member", say) with no series words.

**Risks.**
- **Book knowledge:** the 9-year-old knows the books too, but the steps must read without them ("bring the mouse to the pile in the middle of camp"). Each task needs the jobs blind test.
- **Sibling fairness:** each child's cat has its own path, and nothing compares them. In a room, a partner's help counts for both children, as in sketch 2.
- **Save format:** a new per-cat field (which tasks are done). It is additive, but it is a save-shape change, so **ask the owner** before merging (CLAUDE.md).
- **Existing cats:** a cat that is already a warrior stays one. Never take a step away.
- **Phone:** the ceremony is a short in-world scene with one line of text, not a card.
- **Start-up size:** all of it lives in the territory and job chunks, which are lazy.
- **Public build:** the fantasy is weaker without the books' words. Test the "crew" version on a child who hasn't read them.

**Question for the owner:** Should existing cats that are already warriors by walk count keep their rank and get the ceremony afterwards, or start the new path from apprentice?

**Question for the 11-year-old:** "What would your cat have to do before you'd believe it deserved its warrior name?"

## What only a playtest can answer

Use `docs/PLAYTEST-SCRIPT.md` as it is, plus four new tasks.

| Question | Script task |
|---|---|
| Do the children read toasts at all, or are they wallpaper? This decides change 5. | Task 3 |
| Do jobs land with real children? This is the gate for change 1. | The "Place jobs" section, including the watch list from `docs/jobs-blindtest.md:279-283` |
| Do they go to the dressing room to buy, or because the home line told them to? | Task 5 |
| Do they notice the journal and golden mice? | Task 6, Task 9 |
| Is "Story so far" found? | New, below |

**New tasks:**

- **11. Free play.** "Play however you like for ten minutes." Don't speak. Note the minute of the first "what do I do now?", the first time they open the menu instead of walking, and when they ask to stop. This is the boredom point the whole review is about.
- **12. The next day.** The next time they open the game, note the first thing they tap and say nothing. Then ask: "Why did you open it today?"
- **13. Which place, and why.** At the home screen: "Where would you go next, and why there?" If the answer is "I don't know" or "it looks pretty", that is change 1's case. If it names a job, story or find, the game is already pointing well enough.
- **14. Together.** Both children in one co-walk for ten minutes. Note every "that was mine!", who ends up with more, and whether the 9-year-old stops collecting. Run it before and after change 2.

**For the 11-year-old alone:** run the fight check the clan-life design asked for and never recorded. That is five fights, noting wins, losses and what she says (`docs/superpowers/specs/2026-10-31-clan-life-design.md:333-336`). Then ask sketch 3's question.

**Questions only the children can answer:**
- whether the constant "+5" is a pleasure or noise;
- whether paws matter to them at all after a week;
- whether the 9-year-old feels he is losing anywhere today.

The roleplayed readers in the record guessed at all three. The children haven't been asked.

## Pictures

All are from the public build, in headless Chromium, on 3 December 2026. Pictures 01–08 and 10–12 are at phone size (390×844); picture 09 is at tablet size (820×1180).

| # | What it shows |
|---|---|
| [01](pictures/fun-review-2026-12/01-home-new-player.png) | A brand-new player's home screen |
| [02](pictures/fun-review-2026-12/02-first-walk-busiest.png) | The busiest moment of the first walk (13% of the screen) |
| [03](pictures/fun-review-2026-12/03-first-walk-locked-post.png) | A locked border post found during the first walk |
| [04](pictures/fun-review-2026-12/04-walk-summary.png) | The end-of-walk card after 150 s at the Market |
| [05](pictures/fun-review-2026-12/05-map-day7.png) | The world map on the day-7 save |
| [06](pictures/fun-review-2026-12/06-dress-up.png) | Dress-up |
| [07](pictures/fun-review-2026-12/07-market-walk-busiest.png) | A normal Market walk on a phone, with the goals as one line under the rank |
| [08](pictures/fun-review-2026-12/08-job-box-phone.png) | A Docks job on a phone, with the premise cut off |
| [09](pictures/fun-review-2026-12/09-reef-tablet.png) | The Reef on a tablet, day 30: five lines at once, one over the rank pill |
| [10](pictures/fun-review-2026-12/10-day30-home.png) | Day-30 home: 2,350 paws, the visit-60 prize, and the hat suggestion |
| [11](pictures/fun-review-2026-12/11-day30-menu.png) | The day-30 menu: 1 of 14 skills, 0 of 78 golden mice |
| [12](pictures/fun-review-2026-12/12-pause.png) | The Paused card, with sound and music switches |
