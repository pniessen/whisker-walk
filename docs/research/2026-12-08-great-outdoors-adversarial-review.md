# The Great Outdoors and Around the World packs: adversarial review (design research)

Parts: A (sections 0 to 11) reviews the Great Outdoors pack. **Part B (sections 12 to 17)** reviews `docs/research/2026-12-08-world-landmarks-pack.md` ("Around the World", Venice "Canal Cat" in its section 8). **Part C (sections 18 to 20)** is the head-to-head, the recommendation, and the two-bundle / World Tour season assessment (owner direction, 2026-12-08: two separate bundles, "Great Outdoors" and "World Tour").

Status: review, 2026-12-08. Docs only; nothing built or watched in play. Reviews `docs/research/2026-12-08-great-outdoors-stories-jobs.md`
(the "stories doc") and its parent `docs/research/2026-12-08-world-pack-ideas.md` (the "parent doc"), on branch `world-pack-ideas`, PR #377.
Players: aged 9 and 11. Yardstick (owner): a game, not a toy box: things to do, problems, rewards, reasons to return.

**Tags.** **[E]** = evidence: I read it in code, a spec or a PR this session (file named). **[J]** = my judgment: a design opinion no test can settle.
Builder-day figures are estimates, as in the stories doc.

## 0. Verdict in six lines

1. The stories are the pack's strength: small, kind, and built on the right rules (one stage a day, no toast, world-led). Keep the spirit.
2. The **jobs are the weak half**: of 20, about 14 are re-skins of jobs that already exist, and most of the rest are "carry X to Y" with a new prop. **[E+J]** (section 2)
3. The doc's two-player story is **not buildable as written**: needs-two is off by default, covers only three kinds, and Board has no touch co-op. About half the jobs lean on it. **[E]** (section 4)
4. "Burdock's Long Sleep" breaks the project's own rule ("nothing is lost and nothing dies") and leaves the Hollow without its lead. Change it. **[E for the rule, J for the call]**
5. The build is **more expensive and riskier than 61 days** and the Fen as a separate area is the cheapest thing to cut: fold it into the Lake as its night. **[J, with E on the pieces]**
6. For a parent paying real money, the pack has **no collection to finish, nothing to show off, and a cross-pack reward that is cosmetic**. Section 7 adds three small things that fix that.

## 1. What the design stands on, checked

| Claim in the stories doc | Check | Result |
|---|---|---|
| Needs-two moments exist (push, gate, calm) and are "reuse" | `src/jobs/needstwo.js` has exactly three kinds, in a table **keyed by job id with fixed marks**; `needstwoflag.js`: `?needstwo=1` only, off by default, and in a room only when every member advertises it | **[E]** Partly true. L2 "two seats", L5 "all seated" and F1's lily-pad plate are *new kinds*, not reuse. Nothing is on for a family yet. |
| Co-walk is the Lake's "best fit"; Board team play | `docs/board/2026-12-05-board-native-plan.md` item 9: touch co-op for two children is **L (large) and not built**; `src/coop/` is controller-only. Stories run alone (`hook.js alone()`) | **[E]** On Board today, a team gets none of the pack's two-cat moments. |
| Stories and jobs interleave ("or on days a stage is waiting for tomorrow") | `jobsApply` (`src/jobs/jobflag.js`) returns false until `storyDone`; `STORY_DONE_STEP` lists only six places | **[E]** As built, a place with a story offers **no job until the story is told**. I found no code that relaxes this on waiting days. With one stage a day, each new place has errands only for its first 5 days. Needs a decision, not an assumption. |
| The Lake "builds after the Driftwood Raft" | `src/raftflag.js`; commit `ff767460`: "slice 1: the frame and the planks (behind ?raft=1)" | **[E]** The raft's *ride* is not built. The only ridden water craft that exists is the Docks punt (`src/placestory/docks/punt.js`, a "seal ride pattern"). |
| Jobs are on for everyone | `JOBS_DEFAULT_ON = true` (2026-12-04) | **[E]** Yes, so the pack's jobs will sit next to the 28+ existing ones (section 2). |
| Three save changes | Parent doc says Fen and Lake need **no** save change; stories doc says each of four story records is one | **[E]** The two docs disagree. A new story record is a sanitizer id and a `docs/save-format.md` entry; count it as one change for four ids, plus the Fossil Gallery. |

## 2. Repetition: jobs that already exist

Existing job ids come from `src/jobs/places/*.js` (the game's 40+ Big Jobs) and the story files named below.

| New job | Already in the game | Verdict |
|---|---|---|
| H2 Squirrel took the seeds (follow, sneak, carry) | `pines-frog` ("catch up with it and see where it goes"), `park-feathers` (fetch three things), `neighborhood-seed` | Duplicate **[E]** |
| H4 Scarecrow's hat (climb, carry a hat) | `park-butterfly` (an old woman's lost straw hat), `roofs-kite`, `treehouse-kite` | Duplicate, the hat is even the same prop **[E]** |
| H5 Lantern at dusk (light five lamps) | `reef-lanterns` (dark corals, shine them), Snowville Lantern Night (`world/snowshow.js`, `snowvillefestival.js`), the Roofs story's lanterns | Duplicate **[E]** |
| F1 Wake the lanterns | Same three as H5 | Duplicate **[E]** |
| F2 Where is the frog? (listen, call back notes) | `gorge-glitter` ("copy its chimes"), `fair-tune`, `pines-frog` | Duplicate **[E]** |
| F3 Photo of the owl (sneak past a watcher) | `pines-owl` ("tiptoe in"), `reef-camera` (photo job) | Duplicate **[E]** |
| F4 Follow the moth | `river-dragonfly`, `park-butterfly`, `moor-skylark` (all "follow the small flier") | Duplicate **[E]** |
| L4 Duck family (lead the young, calm) | `river-duckling`, `farm-kitten`, `docks-kitten`, `woods-kitten`, `reef-hatchling`, `roofs-pigeon` (six "lead the little one home") | Duplicate; the most-used job shape in the game **[E]** |
| L1 Firewood run, V3 Egg run | any "carry X to Y with a hazard": `seaside-lunch`, `docks-sardine`, `pines-egg` | Duplicate **[E]** |
| V2 Whose footprints? | the shared "sniff out" errand, plus `woods-border` | Mostly duplicate; the *compare to a picture* part is new **[J]** |
| V4 Walk with the herd (sneak, watcher) | the stalk errand, `pines-owl`, the Park Blackbirds' Tree story (restraint and timing) | Duplicate **[E]** |
| **Genuinely new:** H1 shake-a-tree, H3 leaf-pile leap, V1 dig-and-fit-a-bone, L2 canoe to an island, L3 lantern on water, L5 story night, F5 jar of fireflies, V5 cliff lookout (new place, familiar verbs) | -- | 8 of 20 |

**Verb mix [E, counted from the stories doc's tables].** 10 of 20 jobs have "carry" in their verbs; 5 more are follow or lead. A child who has
played the Farm, Docks and Pines will meet "carry the small thing, follow the small animal" as the *whole* pack.

**"A different X by day" is not variety [J].** Eleven of 20 jobs claim replay value from a hash-picked variant (a different tree, owl position, tune).
That changes the scenery, not the *question the child answers*. A 9-year-old who has done the owl photo once has done it. No job gets harder,
needs a better plan, or can be done better; there is no mastery curve and no choice (section 3).

## 3. Fun, job by job and stage by stage (1st visit and 5th visit)

Scale: 1st visit / 5th visit, from a 9-year-old's and an 11-year-old's point of view. All **[J]** unless a fact is cited.

### Harvest Hollow
| Item | 1st | 5th | Why |
|---|---|---|---|
| Story 1 Apples | Fun (hop to shake apples) | n/a | Real physical verb. Keep. |
| Story 2 Pantry | Flat | n/a | Carry acorns one at a time into a store room: the doc's own beat is "busy pride". It is a chore dressed as a story. |
| Story 3 Leaf Bed | **Best beat of the area** | n/a | The leap is the fun. |
| Story 4 First Frost | Cosy | n/a | Carrying a lamp: third carry in four stages. |
| Story 5 Long Sleep | Risky (section 5) | n/a | |
| H1 shake apples + cart | Fun | Dull | After 3 visits it is "the same hop, the same cart". |
| H3 leaf maze | Fun | **Still fun, if it has a score-free chain** | The one job whose verb can be *performed better*. Needs a mastery shape (section 6). |
| H2, H4, H5 | Familiar | Dull | Duplicates (section 2). |

### Firefly Fen
| Item | 1st | 5th | Why |
|---|---|---|---|
| Story 1 Dark Lantern | Lovely | n/a | Quiet wonder. |
| Story 2 Lily Steps | Fun if the bounce feels good | n/a | New verb with no existing feel; a prototype must prove it. |
| Story 3 Frog Choir | OK; the 11-year-old likes it | n/a | It is `gorge-glitter` again, in a bog. |
| Story 4 Sleeping Heron | Tense in a good way | n/a | The only stage with a real "don't wake it" problem. Also a **failure state** ("if it stirs, a gentle hop back"), mild. Keep as the single sneak. |
| Story 5 Lantern Walk | Highest payoff of the pack | n/a | Keep. |
| F1-F4 | Familiar | Dull | Duplicates. |
| F5 jar of fireflies | Charming | Charming | Classic, collectable if the jar keeps a count of kinds. |

### Lantern Lake Campground
| Item | 1st | 5th | Why |
|---|---|---|---|
| Story 1 Pitch Camp | Cosy; carry kindling again | n/a | OK as an opener; it lights the fire, the pack's first warm glow. |
| Story 2 Missing Paddle | Fun | n/a | The canoe is the pack's best new toy. |
| Story 3 A Story with a Hole | **Weak, and breaks the guidance standard** | n/a | The goal ("bring me something from the trail") is in *another place*, given in words. PR #66's rule is want before path, path before help, help before words. The world shows nothing. See section 8. |
| Story 4 Gentle Rain | Fun | n/a | Rescue a lantern in the canoe. |
| Story 5 Tell It Back | Sweet, then a menu | n/a | "Choosing three patches (a picture choice)" is a new selection UI. Recent arcs use **no new buttons** (`2026-12-07-next-arcs-design.md`, "Rules kept"). |
| L2 island supplies | Fun | Fine; islands vary | Best job of the pack if the canoe feels good. |
| L3 lost lantern | Lovely at dusk | Lovely | Night follow on water. Keep. |
| L5 story night | Dependent | **The risk of the pack** | Six stories, each a "picture panel, no reading needed". If it is a slideshow, a 9-year-old sits through it once. If it is a short diorama made from the cat's own deeds, it is a reason to return. See section 6. |
| L1, L4 | Familiar | Dull | Duplicates. |

### Bonebrook Valley
| Item | 1st | 5th | Why |
|---|---|---|---|
| Story 1 Bone Map | Good: digging, a bone clicks into a frame | n/a | The dig is what 9-year-olds want. |
| Story 2 Big Footprints | **Best beat of the pack for awe** | n/a | But "sit still until she comes out" is a **pure waiting step**. Needs the world to show she is coming (a head rising slowly, footfall louder) so waiting reads as suspense, not "stuck". |
| Story 3 Wrong Nest | OK | n/a | Carry an egg across stones: again carry. |
| Story 4 Dusty Pass | Slow | n/a | "Walk ahead and wait" with a dust haze: low contrast on a phone, long, and `lead` again. Cut or merge. |
| Story 5 The Herd | Highest payoff of the Valley | n/a | Keep. |
| V1 dig day | Fun | **The best replay in the pack**, if a skeleton takes several days | A *collection with a visible finish*: 8 skeletons. This is the only job with a game loop. |
| V5 cliff lookout | Fun (climb, view) | Fine | New place, familiar verbs; photo of the herd gives the album something. |
| V2, V3, V4 | Familiar | Dull | Duplicates. |

**The pattern [J].** Every area has two or three *great moments* (leap in leaves, light the whole fen, Dottie's head rising, the herd) and
then a layer of jobs that are the same carry-follow-sneak the game already has. A 9-year-old will love day 1 and get a pack that is about
**20 minutes of story per area, then errands**. The fun review (PR #65) scored goals and direction 2/5 for exactly this: the "same chores everywhere".

## 4. Co-walk, needs-two and Board

- **[E]** Stories run alone, so the stories (the best part) have no two-player moment at all. The doc admits this.
- **[E]** Needs-two covers push, gate and calm only, is **off by default**, and agrees across a room only when each device advertises it (`needstwoflag.js`).
  About 10 of the 20 jobs rely on a needs-two variant. If the flag stays off at launch, the pack reads as a solo pack.
- **[E]** Board: the console's own touch co-op is not built (`board-native-plan.md` item 9, size L). "Team play" there today means whatever the controller couch co-op gives. Designing L2 ("one paddles, one steers") and L5 ("each extra cat adds a part") for it now is building for a mode that does not exist.
- **[J]** The right level: **two cats should make the *same* job better, never be required.** Put one such moment in each area, as a *picture the pair enjoys* (two cats in one canoe; two on the fossil roll), reusing the **push** kind only (the only one that is a plain physical action both children understand). Cut the new kinds (two seats, all seated, lily-pad plate) from the first release.

## 5. Anti-goals and tone

- **Burdock's Long Sleep [E for the rule, J for the call].** The next-arcs design states "Nothing is lost and nothing dies" and "a story the child can ignore and still have a nice walk". A hibernation told as "gentle goodbye", "the hollow goes quiet", "Burdock stays asleep ... visible; 'see you in spring' is only a possible future update" reads to many 9- and 11-year-olds as a death scene. It also (a) removes the area's lead for good, so the Hollow's later visits have no one to talk to, and (b) the stages doc's own question 2 ("is a sad-sweet goodbye wanted") is open. **Change:** end on a harvest supper where the friends gather and Burdock is *awake*, tucked into her window, humming and visible; hibernation is a one-line epilogue in the well-lit window ("she'll nap, then come out for the first snow"), and a snow-day return can be a later free update.
- **Tension stages are fine in moderation.** The heron (hop back, no loss) and the herd walk (a startle resets a step) are the only two failure states. Both are safe by the doc's own rules. **[J]** Keep one, not both.
- **Fen night readability on phones [E for the risk existing, J for the fix].** The project already has this problem: the Lighthouse is always golden hour for exactly that reason; Crystal and Reef are dark places that rely on emissive materials and one light; the iPad 7 is **graphics-bound** (cpu ~7.5 ms of ~40 ms, the rest waiting on graphics; memory note, 2026-11-30), and shadows are ~73% of draws on the newest iPhone. A night area with an instanced firefly swarm, water and a heron is the *worst combination* for it. **Fix:** make the Fen **dusk** (deep blue-violet, never black) rather than night; keep the swarm to ~60 additive points; no shadows from fireflies.
- **No-failure and no-sibling-contest [E].** Nothing in the pack scores or races. Good. The collection (section 7) must not turn into a contest between siblings: the gallery is per cat, no totals on screen.
- **Reading load [J].** The stages doc ends bubbles in icons and 90-character lines; the only reading risk is L5 and the stage-3 "bring me something" request. Both should be wordless.

## 6. Improving the weak items (replacement for each)

| Weak item | Replacement | Why it is better |
|---|---|---|
| H2, H4, H5, F1, F2, F3, F4, L1, L4, V3, V4 | **Cut** (11 jobs). Their story-stage versions stay where the *beat* is needed (heron = the one sneak; egg = the one carry). | Removes the repetition; saves about 14 builder-days of jobs. |
| H1 shake apples | Keep, and add a **"harvest orders"** shape: Burdock's cart shows 3 icons from {apple, acorn, leaf}; the cat chooses the order and which tree. Each day's cart has a different mix. | A tiny planning choice replaces "different tree by day". |
| H3 leaf maze | Rebuild as the **Leaf Leap Line**: a ring of piles; each leap in time with the last (a rising note) extends a chain; the chain ends in a shower of leaves. No score, no fail; a missed beat only restarts the note. | The one verb that can be done better; fun to photograph; a 9-year-old will do it unprompted. |
| Story 5 Long Sleep | **Harvest Supper** (friends gather; Burdock awake in her window). | Removes the death reading and keeps a lead character. |
| Story 3 Lake "bring me something" | A **Story Blanket on the clothesline with visible gaps** (a stitched acorn, a firefly, a bone, each a dim outline). Seeing a *gap with a shape* is the want; the gateway sign trail points to the right place; the keepsake patch is *placed in the gap*, no menu. | World-led, per PR #66; no new selection UI. |
| Story 5 Tell It Back (picture choice) | The friends **gather at the fire by themselves**; the cat sits on a log and the blanket's pictures *light in turn* (the Snowville light-in-turn show, `world/snowshow.js`, reused). | Reuses a built show; no menu. |
| L5 Story night | **The cat's own tale:** Marn's tale is made from the last three things the cat did in the pack (a patch, a find, a photo); it plays as a 40-second diorama (the Lake's lamps and silhouettes). Parents can sit at the log. | A new tale per visit that only *her* walk can make; a reason to return, and parent-visible. |
| V1 dig day | Add a **hot-and-cold sniff** (a rising-pitch hum as the cat nears a bone; shallow digs before deep), and make a skeleton take **3 to 5 bones over several days**; the museum builds visibly. When a skeleton is complete, it **walks into the herd**. | Mastery (sniff better), a goal with a visible end, a reward that changes the world. The pack's best loop. |
| V2 Whose footprints | Keep as the **detective job**: the picture panel lists 3 silhouettes; she follows the set that matches (a real choice). | A small decision the 11-year-old enjoys. |
| V5 cliff lookout | Keep; the photo fills the album and counts one *species* toward a gallery shelf. | A small second collection (see 7). |
| L2 canoe | Reuse the Docks **punt** pattern (`placestory/docks/punt.js`): seat, push-off, drift, steer by facing; **no two-seat steering model**. | Removes "the one piece of real new tech"; the doc rates paddle as the pack's new-tech risk. |
| F5 jar | Make it a **collection of firefly kinds** (4), each seen in a different spot; the glow-jar on the den shelf shows the ones caught. | Replay with a visible end. |
| Guidance for the sit-and-wait stages | Show the arrival: a head slowly rising over ferns, louder footfalls, a leaf shaking; waiting only until the world moves. | The audit's worst steps are the ones with no signal (PR #66 headline: "about 1 in 5 stages is text-led"). |

## 7. Coherence and paid-pack value

**Does the camping frame pull the player across four areas? [J] Weakly.** The frame has three *connective* pieces: Marn at the lake, a patch
per day trip, and the final stage reading the patches. The only reason to leave the Lake is a "patch that fills a hole in a story", which is
cosmetic and optional by design (a pebble fills the hole, nothing is locked). A child who prefers dinosaurs plays Bonebrook for five days
and never needs the Lake. **That is fine for freedom, but it means the frame is a nice ribbon, not a reason.** To make it a reason without
walls: the **Lake's tale changes with what the child did** (L5 above). The patch becomes a *material of a story the child will want to
see*, not a pass to a checkbox.

**Is the cross-pack reward worth it? [J] No, as it stands.** A cap, a scarf, a photo frame and a song are four cosmetics for finishing all four. The
fun review says paws are already plentiful and "the real reward is a change in the world and a keepsake that shows". The reward should be a
**world change that shows in all four places**: finishing the trip lights Marn's lanterns along every trail between the places (a visible
string of warm lights), so the pack feels like one place afterward.

**Would a parent pay? [J]** The honest list of what a parent sees on the store page: four new places, about 20 stages, about 2 hours of
story, a hat. What they will remember: Dottie, the leaf leap, the fireflies. What is missing for a "must-have":
1. **A thing to finish and show.** The Fossil Gallery (8 skeletons, visible in the den) is the right shape; give each other area a *small* one too (4 firefly kinds, 6 leaf-pile colours or lantern kinds). Per cat, no totals.
2. **A keepsake the parent keeps.** A "Camp Journal" page that fills with the child's own photos (photo mode) taken in the four places, printable or savable as one picture. No data leaves the device.
3. **Something for the two of them together** that works on a couch: one **push** moment each (fossil roll, firewood log) and "two cats in the canoe", all optional. Not a second mode.
4. **A free taster**: the Lake's Pitch Camp stage (the stories doc's own question 5) so a parent sees the quality before paying. This is the best conversion lever and it is nearly free.
5. **A seasonal return.** The Hollow in autumn then snow (an owner decision; parent doc flags a calendar read) is a *free update* promise that makes a purchase feel like a place that grows.

## 8. Guidance (PR #66 standard) per area

| Area | Verdict | Fix |
|---|---|---|
| Hollow | Good: glimpse, red tree, positional hum, ears then trot | Stage 2's acorn trail is a *trail of the goal itself*: keep, it is the model. |
| Fen | Good: spark flickers, chime louder toward it | Brightness floor plus "dusk, never black" (section 5). The heron's cool cone must be readable on a small screen. |
| Lake | **Weakest.** Stage 3 gives the goal in words and the goal is elsewhere; stage 5 is a menu | Blanket with shaped gaps and a gateway trail (section 6). |
| Valley | Good for stage 1, **no cue for stage 2's wait and stage 4's lead** | Show the head rising; make "lead" a *follow-the-cat* leash of footfalls that stops when she is out of range, so the child sees the waiting is *for* something. |
| All | "Asking draws a trail of paw prints in warm white" for every stage | A paw trail on every stage is the *crutch the standard wants to be the last rung*. Keep it at the 90-second rung only. |

One more evidence point: PR #66's audit says **the 28 existing place jobs have no text-led steps**; the pack's jobs would be the *fourth* generation and should be
blind-tested the same way (`docs/jobs-blindtest.md`), which the stories doc lists but does not cost.

## 9. Cost and risk

**Are 61 builder-days credible? [J, with evidence on size].** Existing place stories are 600 to 1,500 lines each (Fair 1,500, Market 1,011, Roofs 943,
House 889, Docks 842, Lighthouse 622, `src/placestory/*`), and the 28+ place jobs are about 13,000 lines (`src/jobs/places/*.js`). Five-stage stories with
their own props, layout, words, tests, glimpse, help-ladder rungs, blind test and real-device check at **5 to 7 builder-days each is on the
low side** (it is Sonnet builders with review, and previous stories needed a second pass). Add: the parent doc's 47 world-build days are
**about two-thirds of the stories doc's 61**, which is backwards: the stories-and-jobs layer is as costly as the places. Call it **61 to 80 days** with slack and **about 90 to 130 builder-days overall**, not 108.

**Riskiest items, ranked:**
1. **Large-animal rig** (Bonebrook). Triangle budgets are tight where animals are involved: Farm 62,000, Fair 80,000 (raised for rides, 2026-11-28), Greenhouse 64,730 (`test/fixtures/area-budgets.json`); the iPad 7 is graphics-bound, so a rig that is cheap in CPU can still cost frames. A **herd** of 6 to 10 long-necks is *the* case for instancing and distant silhouettes. [E for the budgets, J for the risk]
2. **The canoe / paddle** (Lake). Unbuilt ride on water, depends on a raft whose ride is not built either. [E] Use the punt pattern, no steering.
3. **Night readability** (Fen). Section 5.
4. **Two new save-adjacent things:** four story records and a collection. Group as one owner request, as the doc proposes. [E, CLAUDE.md]
5. **Per-area chunk ceilings** (110 kB gzipped each, `scripts/buildjson.mjs`): four areas plus four story chunks need lazy stages; the Fair is already at 95.8/100 and Reef notes show the pressure. Not a blocker, but a story that is 1,000+ lines plus rig code must be split from day one. [E]
6. **Heavy dependency on unbuilt flags:** needs-two off, raft behind `?raft=1`, jobs-in-room agreement keys (`JOBS_KEY`). [E]

**What to cut for about 80% of the value [J]:** (a) the Fen as a separate place; (b) 11 of 20 jobs; (c) the two new needs-two kinds; (d) Story 4 of the Valley; (e) the picture-choice UI.

## 10. The revised, tighter pack

**Shape: three places and a night.** Harvest Hollow, Bonebrook Valley, and **Lantern Lake with the Fen as its far shore at dusk**. Marketing line: "a camping trip: autumn orchard, dinosaur bones, a lake with fireflies".
(Option B if the owner wants four named places: keep the Fen as a *small* place with Glim's 4-stage story and two jobs, about 12 days.)

### Ranked list

| Rank | Item | Action | Why |
|---|---|---|---|
| 1 | Bonebrook story, 5 stages to **4** (cut The Dusty Pass; fold "lead her" into stage 5) | Change | Highest awe; cut the slow stage |
| 2 | V1 Dig day with a **hot-and-cold sniff and multi-day skeletons** (Fossil Gallery in the den) | Change | The pack's best game loop; the collection is the paid-value hook |
| 3 | Harvest Hollow story, 5 stages to **4**, ending changed to the **Harvest Supper** | Change | Removes the sad ending; Burdock stays |
| 4 | H3 **Leaf Leap Line** | Change | The fun new verb; mastery without fail |
| 5 | Lantern Lake story: Pitch Camp, Missing Paddle (punt, no steering), **Glim's Lantern Walk** as the night chapter (merging Fen stages 1, 2, 5), Gentle Rain, **Tell It Back** as a light-in-turn | Change / merge | Keeps the frame, the canoe, the fireflies; drops separate area |
| 6 | **Story Blanket with gaps** replacing "bring me something" | Change | Meets the guidance standard |
| 7 | L5 **The cat's own tale** (diorama from her last three deeds) | Change | The only real reason to return to the Lake |
| 8 | L2 Island supplies on the punt | Keep | Best new job |
| 9 | L3 Lost lantern (dusk) | Keep | Lovely and new |
| 10 | F5 Firefly jar with 4 kinds | Keep (as a Lake night job) | Collection |
| 11 | V2 Whose footprints (silhouette match) | Keep | Small choice |
| 12 | V5 Cliff lookout (photo, one species per shot) | Keep | Fills the album |
| 13 | H1 Shake apples with **harvest orders** | Keep / change | Planning choice |
| 14 | F4 Follow the moth | Cut (the lily-pad bounce can stay as a verb in story stage 2 only) | Duplicate of `river-dragonfly`, `park-butterfly` |
| 15 | **Add:** Camp Journal page filled with the child's own photos | Add | A keepsake parents keep |
| 16 | **Add:** the trail lights (Marn's lanterns light the paths between places once the trip is done) | Add | A world change as the cross-pack reward |
| 17 | **Add:** free taster of Pitch Camp | Add | Conversion without nagging |
| 18 | **Add:** one **push** moment (fossil roll, firewood log) and "two in the canoe" | Add (optional, behind needs-two) | Two-player without requiring it |
| -- | H2, H4, H5, F1, F2, F3, L1, L4, V3, V4 | **Cut** | Duplicates (section 2) |
| -- | Two-seat steering, all-seated, lily-pad plate, picture-choice UI | **Cut** | New kinds with no existing home |
| -- | Burdock's Long Sleep as written | **Cut** | Section 5 |

Result: **13 stages** (4 + 4 + 5) and **9 jobs** (Hollow 2: H1 orders, H3; Valley 3: V1, V2, V5; Lake 4: L2, L3, L5, F5) versus 20 stages and 20 jobs. Every kept job is either genuinely new or has a replay shape (a chain, a collection, a choice, a tale).

### Effort (builder-days, estimates)

| Block | Original | Revised | Note |
|---|---|---|---|
| Harvest Hollow: story + jobs | 5 + 8 = 13 | 4 + 6 = **10** | H1 with orders 2.5, Leaf Leap Line 3.5 |
| Bonebrook: story + jobs | 7 + 9 = 16 | 5.5 + 8 = **13.5** | V1 with sniff and multi-day 4, V2 2, V5 2 |
| Lake + Fen night: story + jobs | 7 + 9 + 6 + 8 = 30 | 8 + 10 = **18** | punt canoe 3, L5 own tale 3, F5 1.5, L2 2, L3 1.5 |
| Camp thread (journal, trail lights, badge) | 2 | **3** | adds the photo journal and trail lights |
| Pack plumbing, map patch, gate (parent doc) | 5 | 5 | unchanged |
| **Stories + jobs + thread** | **61** | **44.5** | -27% |
| World builds (parent doc) | 47 | **~40** | no separate Fen place (about 12 days) but +5 for the Lake's dusk mode |
| Review slack (blind tests, real-device, guidance rungs) | not counted | +30% on the stories/jobs layer = **+13** | the doc lists these checks without a cost |
| **Total** | **108 (113 with plumbing; ~130 with slack)** | **~102 with slack, ~90 without** | about 85% of the value **[J]** |

The original's 108 omits the parent doc's 5 days of plumbing and any slack; with both it is about 130. The honest comparison is therefore **about 130 versus about 102 builder-days**, and "about 85% of the value" is my judgment, not a measurement. **[J]**

## 11. Decisions for the owner (added by this review)

1. Fold the Fen into the Lake (three places) or keep four named places (Option B)?
2. Burdock: Harvest Supper ending (recommended), or the sleep with a spring return promised?
3. Needs-two at launch: confirm the flag will be on for the pack's jobs, and that **push only** is in the first release.
4. A free taster stage in the free game (store and price are owner decisions in the parent doc, section 5).
5. A per-cat collection (Fossil Gallery, firefly kinds) with no totals on screen: confirm it does not read as a sibling contest.

# Part B: the "Around the World" pack and Venice "Canal Cat"

Tags as before: **[E]** evidence read in code or docs this session, **[J]** judgment.

## 12. What the landmarks doc claims, checked against the game

| Claim in the landmarks doc | Check | Result |
|---|---|---|
| Venice is the first game with **moving boats as ground**; the gondola/water-bus ride reuses "the Raft and canoe ride code" | The Raft's ride is not built (`ff767460`, slice 1 = frame and planks behind `?raft=1`); the canoe is a *proposal* (Great Outdoors). What exists is the **Docks punt**: a seated ride (`src/placestory/docks/punt.js`: `session.perched`, `perchY`, "she is never dropped in the water") and the Reef seal ride | **[E]** The reuse source is the Docks punt, not raft or canoe. A *seated* ride is proven; **walking and leaping on a moving or bobbing deck is not**. |
| The Bell Before Carnival is a fresh story | Roofs already tells **"The Magpie's Stash": a magpie stole the pigeons' bell, you get it home, the weathercock goes back on the tower** (`src/placestory/list.js`, roofs row) and the Docks story already ends with a punt that is yours ("Where Does the Supper Go?") | **[E]** Stage 1 (the bell is gone, the city waits) and stage 2 (pigeons carried the cord over a rooftop, follow them over tiles and chimneys) are the Roofs story's own shape. A 9- or 11-year-old who played Roofs will say "this is the bell one again". |
| Five jobs, "existing kinds" | See section 13 | Four of the five repeat existing jobs. |
| "A miss is a soft splash and a swim back" is safe | The place-jobs and v21 anti-goals: no being stuck, risk recoverable and never retroactive, nothing a child must repeat | **[E for the rule, J for the fit]** Safe in a Docks wander; on a *chain* of bobbing boats for a parcel job, a missed hop on a phone becomes "swim, climb out, start again" three times in a row. That is failure-heavy for the age. |
| ~34 builder-days; 12-day first slice | Docks story 842 lines, Roofs 943, Market 1,011, Fair 1,500 (`src/placestory/*`); Docks area row is 90,000 triangles, Market 62,000 (`test/fixtures/area-budgets.json`) | **[J]** V2 (3 days) is credible because the punt exists. V1 (10 days for a *built city*: quay, bridges, a square, houses, boats) is the optimistic number. Stories and jobs at 6 + 9 are on the same low side as in Part A. Call 34 days **40 to 45**. |

## 13. Fun and repetition: Venice and the other three places

**Venice, stage by stage (1st / 5th visit).** [J unless cited]

| Item | 1st | 5th | Why / what it repeats |
|---|---|---|---|
| Stage 1 Quiet Landing (hop three boats, fetch a cord) | **Fun: boat-hopping is the new verb** | n/a | Fetch quest with a good verb. |
| Stage 2 Pigeon Roof | Familiar | n/a | **Repeats Roofs' Magpie's Stash [E]** and `roofs-pigeon`, `park-butterfly`. |
| Stage 3 Glass Bell (watch, fetch cooled glass, carry by boat) | Charming | n/a | A craft the game does not have, but the child's action is "wait, then carry". |
| Stage 4 High Water | Good: the square becomes a mirror | n/a | The one *world event*. Best beat of the area. |
| Stage 5 Carnival Boats | Highest payoff | n/a | Lead-boat ride with lamps lighting down the canal. |
| C1 Parcel by boat | Fun | Fun **if routes differ** | Genuinely new surface. The doc's replay is "a different parcel and route each day" (hash variant [E], section 2 of Part A). |
| C2 Lost lamp (follow ducks, carry a lamp) | Familiar | Dull | `river-duckling`, `reef-lanterns` [E]. |
| C3 Pigeon follow | Familiar | Dull | `roofs-pigeon`, `park-feathers` [E]. |
| C4 Glass bead run | Charming | **Waiting** | "Wait at the rail until the bead is cool": a timed wait is the least-fun verb for a 9-year-old, and it repeats every visit. |
| C5 Light the lamps | Fun | Dull | Fifth "light the lights": Snowville Lantern Night, `reef-lanterns`, Great Outdoors H5/F1, Beacon relay in the Wall. |

**The other three places.** The landmarks doc gives each place **four jobs from one template**: carry X, follow Y, light or find Z, and "(4) needs-two".
- **Great Wall:** beacon relay = Lantern Night/`reef-lanterns` again; "follow a magpie" = `pines-frog`; carry a scroll = `park-feathers`. **[E]** The *long linear ridge walk* is the new thing and it is a place, not a job.
- **Andean terraces:** "lead the llamas" = `river-duckling` and the six "lead the little one" jobs; carry maize = carry; sun-stone shadow is the one new puzzle.
- **Petra-inspired canyon:** "echo game: call back a tune" **is** `gorge-glitter` ("copy its chimes", `src/jobs/places/gorge.js`) and `fair-tune`; follow the water channel = `docks-key` follow.
- **Verb mix [E, counted from the doc]:** across the four places, 12 of 16 jobs are carry, follow or light; 4 are needs-two variants that need `?needstwo=1` and the same three kinds (push, gate, calm).
- **Per-place story (4 stages a day) [J]:** "arrive, meet the lead, do the signature job, a small problem, send-off" is a *visit*, not an arc. Each landmark is about 4 stages that are all "help a local do a chore". It is more dictionary than story. The postcard fact is the real payoff, and it is good.

## 14. Coherence, learning value, and the balloon frame

- **Postcard Voyage frame [J]:** a balloon on the map, a stamp per place, a fact per place. This is a *stronger* frame than the camp patches: a passport is a thing parents understand, the stamps are collectable, and the album is derived from story records (no extra save field, **[E]** same pattern as `journalpage.js`).
- **Learning value [J]:** the one-fact-with-source postcard (10 lines, written for age 9) is the best parent-facing idea in either pack. It also makes a pack *honest* about being educational.
- **The cross-pack reward [J]:** a stamped album is a reward. Add the same *world change* proposed for the camp: finishing the album makes Juniper's balloon appear over every place.
- **Risk: the frame promises four places, the first release delivers one.** If Venice ships alone, the balloon and album need a one-stamp version (page 1 of 4) that does not look empty. A half-empty passport is a *nag*, which the project's anti-goals ("nothing the child must tick off") forbid. **Show only earned stamps; the empty slots appear only on the parent page.**

## 15. Cost, risk, respect and IP

**Cost [J, evidence on the pieces].**
- Around the World as written: **51 + 40 + 6 = 97 builder-days** for four places and four story records, **before** the cultural review, the lawyer, native-speaker checks and a cultural adviser, which the doc itself calls the long-lead item. Add Part A's slack (30% on stories/jobs, about 12 days): **about 110 days plus calendar time for reviews you cannot parallelise with money.**
- Venice alone as written: 34 days (my estimate **40 to 45**); first slice 12 days.

**Technical risks, ranked:**
1. **Moving ground** (Venice). Walking on a deck that moves needs a collider that follows the boat, the cat riding its motion, a controller that survives a pause, and the same under co-walk sync (`src/net`). The game has *seated* rides (punt, seal, Fair rides) but no walkable moving surface. **[E for the absence, J for the size.]** The doc's own staging is right (bob in place first); I go further in section 16 (**visual bob only, static colliders**).
2. **Water-level change** (high water). Changing the water plane and adding boards alters collision, swimming and the render of the whole place at once. Small, but it is "one new system on a graphics-bound iPad 7".
3. **Landmark geometry vs triangles.** The doc's "never build the monument whole; flat silhouettes in fog" is the right rule and is the project's own habit (Reef, Moon). The risk is not a monument but a *built city*: Docks is 90,000 triangles and the Market 62,000; a canal city with houses, bridges, boats and a glass workshop is Docks-sized and **must be measured on a one-street slice first** (the doc agrees).
4. **Cultural and legal calendar.** Native-speaker names (Baffo), Italian heritage-image rules, and a Venetian reader are all external; the doc recommends starting now. **[J]** That is correct and cheap, so start it on the *one* place chosen, not all four.

**Respect and IP [J, not legal advice].** The doc is unusually careful: animals-only cast, no monument climbing, the plague-doctor mask left out, the winged lion as a statue, the Taj Mahal, Chichen Itza and the moai left out. Two additions: (a) **call it "The Lantern Canals" and never "Venice" in the game**, and keep the real name for the postcard line only, which is the doc's own rule for the others; (b) the **flood moment** should be framed as a *gentle weather event the city is used to*, not as sinking: a child who has heard that Venice is drowning will read "high water" through that, and the doc's own "verify the barriers" caveat applies. For the **Great Wall, Andes and Petra**: the animals-only cast avoids most cultural risk; the respect rules (section 5 of the landmarks doc) are good and should be copied as test cases (a test that no sacred-site mesh has a climbable collider).

## 16. Improving Venice ("Canal Cat v2")

| Weak item | Replacement | Why |
|---|---|---|
| Moving boats as walkable ground | **Boats bob visually (a 2 to 4 cm, 2-second wave) but their colliders are static**; the gondola and water bus are the *only* moving things, and they use the **Docks punt's seat model** | 90% of the feel at a fraction of the risk; no new collision system; co-walk sync is the same as the punt |
| "A miss is a swim back" on a parcel chain | A missed hop **puts the cat on the nearest quay step, wet-pawed, with the parcel still in her mouth** (no swim, no restart); the splash is the joke | Keeps the comedy, removes the loop; the project's rule is "never stuck, never retroactive" |
| Story stage 2 (pigeon roof, repeats Roofs) | **Cut.** Replace with *"The Cord Across the Canal"*: a rope line between boats; the cat balances across a low plank to retrieve it (the one balance moment, with a parapet) | A new thing, not Roofs again |
| Story concept ("a bell is lost") | **Rename the problem: the Carnival lamp-boat has no lamp**; make a **glass lamp** at the workshop (the glass stage stays); Baffo keeps the *landing lamp*, not a bell | Removes the Magpie's Stash echo (a lost bell) without changing the best beats |
| Glass stage: wait, then carry | The child **chooses two glass beads (colours) from the shelf and carries them**; the lamp that is hung carries *her* colours; no timed wait | A choice with a keepsake that shows (the glass lamp is hers); kills the wait |
| C2, C3 | **Cut** | Duplicates (section 13) |
| C4 Glass bead run | Rebuild as **"Glassmaker's order"**: each day a different small piece (a bead, a bowl, a bird); child picks the colours; **eight colour pairs make a den shelf of glass** (per cat, no totals) | A collection with a visible finish; replay without waiting |
| C5 Light the lamps | Rebuild as the **Lamp Boat Parade** (story 5 as a repeatable job): you *steer* the lead boat by choosing the canal at each junction; the lamps light down the route you picked; a longer loop lights more | The lead-boat ride becomes a job with a choice and a visible result; the only "light the lights" in the pack that changes the world by the child's route |
| C1 Parcel by boat | Keep; make it **two routes** (the bridges, or the bobbing boats); each is shorter or more fun; each day's parcel names the quay, not the route | A real choice; mastery is the boat route |
| Carnival masks | Keep as found outfits (hand-placed); **only paper-craft masks**, plague-doctor excluded (the doc's own rule) | Collection hook for the 11-year-old |
| Flood moment | One *day-of-the-week-free* event: **high water on the square occurs in story stage 4 and once per walk for 90 seconds in the evening**, boards appear; no calendar read | Avoids the owner decision on real-date reads and gets the event into every walk |

Revised Venice: **4 stages, 4 jobs** (C1 parcel, Glassmaker's order, Lamp Boat Parade, plus the Carnival mask finds as a hunt), **about 26 to 30 builder-days** (V1 world 10 to 12, V2 punt-style water bus and gondola 3, V3 high water 3, story 5, jobs 6, finds and keepsakes 2). First slice stays **V1 + V2 in about 12 to 14 days**; stop and look at the iPad 7 before spending the rest.

## 17. Revised Around the World pack (if the owner wants it later)

| Rank | Item | Action | Note |
|---|---|---|---|
| 1 | Venice (as "The Lantern Canals", v2 above) | Change | The cat-shaped one |
| 2 | Great Wall ridge: **long ridge walk, beacon relay as the *story*, not a job**; jobs: a courier run with a choice of high or low path, and a "weather-watch" photo | Change | Cheapest triangles; prototype it only as a **triangle test** |
| 3 | Andean terraces: the **sun-stone shadow puzzle and the llama herd as a mastery chain** | Change | One new puzzle, one new rig (reuse Farm) |
| 4 | Rock-carved city: **echo as a *path*** (call, hear the answer from the right wall, follow it) rather than a copy-the-tune job | Change | Distinguishes it from `gorge-glitter` |
| 5 | Postcard Album: **earned stamps only**, fact and "look for this" per place, parent page shows empty slots | Keep | The best idea in this document |
| 6 | Kyoto, Giza, Himalaya, Serengeti, Paris, Fjord | **Cut** for this pack | Overlap or sensitivity |
| 7 | Balloon on the map | Keep, small | One map marker, one stamp page |

Revised effort for the four-place pack: about **85 to 100 builder-days plus review time**, no cheaper than the Great Outdoors; so the sensible first step is *one* landmark.

# Part C: head-to-head and recommendation

## 18. Great Outdoors vs Around the World vs Venice alone

Scores are **[J]**, 1 (poor) to 5 (strong), for **players aged 9 and 11** unless stated; effort in builder-days; "revised" is after this review.

| | Great Outdoors (revised, 3 places) | Around the World (4 places) | **Venice alone, first** (revised) |
|---|---|---|---|
| Wow on first visit | 4 (Bonebrook herd, fireflies) | 4 (varies by place) | **5** (a city of water, boats to hop) |
| Genuinely new verbs | leaf leap, dig-and-fit, canoe | long ridge walk, echo path | **boat-hop, steer a lamp-boat, high water** |
| Fun on the 5th visit | 3 (collection, tale) | 3 (stamps, but template jobs) | **3 to 4** (route choice, glass shelf, parade) |
| Repetition vs existing | medium (11 of 20 jobs cut) | **high** (template jobs repeat; Petra = `gorge-glitter`) | medium (Roofs bell story echo, fixed) |
| Parent value | 4 (collection, journal, taster) | **5** (a passport with true facts) | 3 alone (one place) |
| Cost (revised, with slack) | **~102** | **~100 + review time** | **~26 to 30 (+12 to 14 first slice inside it)** |
| Risk | rig, canoe, dusk readability | cultural review, IP, four of them | **moving ground** (cut to bob-only), triangles |
| Time to a playable proof | 8 to 10 days (Hollow) | 11 days (Wall triangle test) | **12 to 14 days** (V1 + V2) |
| Save changes | 3 records + gallery | 4 records | **1 record** |
| Co-walk / Board team | weak (flag off, no Board touch co-op) | same | same; Venice has the best *one-moment* (two cats in the boat) |
| Respect / legal lead time | none | **long** | medium (one place, Italian reader) |
| Fit with the owner's interest | none shown | high (he reacted to Venice) | **highest** |

**Recommendation [J]: Venice alone, first, as a flagship, with the Great Outdoors' cheapest world built in parallel as the plumbing proof; hold Around the World; build the Great Outdoors second.**

1. **Lane A (now): Venice V1 + V2 in 12 to 14 days** with static colliders and the punt-style ride; stop and measure triangles and frames on the iPad 7; watch the players. Start the Italian reader and the heritage-image check **for this one place only**.
2. **Lane B (now, parallel): Harvest Hollow** with the Harvest Supper ending: the cheapest build, it proves the pack's map patch, unlock path and story-record plumbing, and costs no new tech. Its two good jobs (apple orders, Leaf Leap Line) are the pack's most distinctive fun.
3. **Gate (after both lanes):** if Venice's boat-hop is fun and the iPad holds, continue with Venice's story and jobs (v2). If the players do not warm to it, nothing but 12 days is spent.
4. **Then Bonebrook** (the collection loop is the best paid-value hook of either pack) and the **Lake** (which then reuses Venice's water ride, not the other way round).
5. **Around the World:** do not start the pack. Keep the **Postcard Album** (earned stamps, a true fact per place) as a feature of *every* new place, free or paid; add the Great Wall only if the owner asks for a second landmark.
6. **Selling it:** one place is too thin to be a paid pack. Treat Venice as the **free flagship** that makes people want a pack, and sell **Venice + Hollow + Bonebrook** (a "Wider World" bundle) once two of the three are proven, or sell Venice alone as a small one-time place if the owner prefers; this is the owner's decision.

**Why not Around the World first? [J]** Its best idea (a passport with real facts) is cheap and travels; its worst is four template-job places, each needing outside review, selling a *promise* of four places. **Why not Great Outdoors first? [J]** It is the more *proven* design, but its fun is concentrated in about four moments, and it spends 100 days before the owner sees whether the family likes it; Venice answers that for 12.

## 19. Added owner decisions (Part B and C)

1. Venice first as a flagship, in parallel with Harvest Hollow, with a hard stop after the 12-to-14-day first slice?
2. Static colliders with visual bob (recommended) versus true moving ground?
3. The real name "Venice" on a postcard line only; in-game name "The Lantern Canals"?
4. Earned-stamps-only Postcard Album as a game-wide feature?
5. Venice free or sold, alone or as a bundle?

## 20. Two bundles: "Great Outdoors" and "World Tour" as a season (owner direction)

The owner leans to two separate products, and to run World Tour like a *touring season* (only the idea of a season that moves from place to
place; nothing of any show's content). Assessment, with owner decisions flagged, not decided.

### (a) Two separate products: which first, and why [J, with evidence]

| | Great Outdoors | World Tour |
|---|---|---|
| Nature of the product | A **place-set**: all pieces matter together (camp, orchard, bones) | A **series**: each stop stands alone, the album joins them |
| Fits a one-time purchase | Yes | Yes, or per stop (see d) |
| Fits a staged release | Poorly: the camp frame needs the other places | **Well**: one stop is a complete visit (arrive, signature job, send-off, stamp) |
| Earliest proof | Harvest Hollow, 8 to 10 days | **Venice V1 + V2, 12 to 14 days** |
| Long-lead outside work | none | Italian reader and heritage-image check per stop |

**Which first: World Tour's first stop (Venice), with Great Outdoors' Harvest Hollow running in parallel, then Great Outdoors as the first *shipped* product.** Reasons:
1. Venice is the owner's own excitement and the only proof of the one risky new technique; learning that in 12 days is cheap. **[J]**
2. Great Outdoors is the safer *first release* (no cultural review, Hollow and Bonebrook have no new risk beyond the rig) while World Tour's stops need external reading for each place. **[J]**
3. Do not ship either as "the pack" until the first-slice gate passes (section 18). If Venice's boat-hop fails, World Tour is a calendar of nothing; Great Outdoors still stands. **[J]**
So: **build order Venice-proof and Hollow in parallel; release order Great Outdoors bundle first (or Venice first if the proof is good and the Hollow plumbing is not yet through review); World Tour opens with Venice as stop 1.** The release order is the owner's call.

### (b) World Tour as a season [J unless cited]

**Why a season suits this game, and the evidence.**
- **[E]** Each stop needs about 26 to 30 builder-days (Venice v2) to 11 days (a ridge or terrace world with 4 short stages): too long to give a stop every few weeks from one builder lane, but **three lanes in a staggered pipeline give one stop about every 3 to 4 weeks** once the first is proved. A season lets the *build schedule* be the *release schedule* instead of one big drop after ~100 days.
- **[E]** The game already has a calendar rhythm: monthly events (PR #317, `src/monthly.js`) are **keyed to the local date, identical on every device**, one find-errand per month in a fixed place plus one earned piece, behind `?monthly=1`. A tour stop is the same shape at a larger size: **"the balloon lands in a new place" on a date**, shown by the same arrival card path the monthly card rides.
- **[E]** Stories already pace themselves one stage a day (Blackbirds' Tree, Driftwood Raft), so a stop's 4 stages fill 4 days of a month; a month can hold *one stop's story and the monthly find* without crowding each other.

**Season shape (proposal):**
| Part | What | Notes |
|---|---|---|
| Opening | Juniper's balloon appears over the map; the Postcard Album's first page | free to see, even unowned |
| Stops | One every 3 to 4 weeks: Venice, then Wall, Terraces, Rock-carved city | Each opens by **local date** (like the monthly calendar) |
| Per-stop loop | 4 daily stages, the stop's 3 or 4 jobs, a stamp, a true fact | A stop is **never withdrawn** once open |
| Season finale | **The Balloon Festival**: all earned stops appear in the sky above one place, a single evening show built from the stamps (the Snowville Lantern Night show, reused), a finale keepsake | Shows only the stops she has stamped; no gaps shown |
| After | The album stays; a second season could tour new stops | The "season 2" promise is the pack's long tail |

**Return habit, and the anti-goal check.**
- The kids' return habit is the *point* of a season (the fun review: no reason to come back; "day 7 thinning"). A new stop every few weeks gives a calendar reason without a daily chore. **[J]**
- **[E]** The project's anti-goals forbid streaks, decay, timers that scold and "a checklist with a stopwatch" (v21 spec section 5; parent doc 5.3 item 7: no countdown, no "limited time"). So: **a stop that has opened never closes; a missed stop costs nothing; no count-down on screen; the "next stop" is shown only as the balloon's silhouette on the map** (a world cue, not a timer).
- **Risk: the 9 and 11 do not play at the same pace.** One may finish a stop in 4 days, the other in 10. Stories are per-cat (`slot[0]` in the story record); the stamp and album are per-cat; **no joint finale gate**, so neither waits for the other. [J]

**Season versus all at once.**
| | Season (one stop every 3 to 4 weeks) | All four at once |
|---|---|---|
| Return habit | **Strong** | Weak after the first week (the fun review's finding) |
| Builder load | Smooth, three lanes staggered | One spike |
| Risk | A bad first stop is found early; later stops improve | A bad pattern is found in all four |
| Store process | **Each stop is a release** on iOS, Android and Board unless it ships dormant | One release |
| Buyer feel | A promise: "four stops over three months" (a parent must trust it) | What you see is what you get |
| Public repo | Dormant content would sit in a **public** repository before its date | Not an issue |

**The release-mechanics catch [E for the facts, J for the call].** Web deploys itself on `main` (`CLAUDE.md`), but iOS, Android and Board each pass a store review per release (the owner's own Board and Apple steps; `docs/RELEASING.md`). Two ways: (1) **date-gated dormant content** (ship stops 1 to 4 in the binary, unlock by local date, like monthly events), which keeps cadence but puts unreleased work in a public repo and in the app, and needs the stop's *paid* flag to work before it opens; or (2) **a real release per stop**, which fits web but ties each stop's date to a store review. **Recommended:** (1) for the *world* and its dates, (2) only for large art; but this is an owner decision, and the "public repository bypass" the parent doc already flags (section 5.3 item 5) applies in full.

### (c) Sharing tech and builders without blocking [E for dependencies, J for the plan]

| Shared piece | Source | Consumer | Plan |
|---|---|---|---|
| The ridden boat | **Docks punt** (exists: `src/placestory/docks/punt.js`) | Lake canoe, Venice gondola and water bus | **Both use the punt now.** Neither waits for the other or for the Raft (ride not built). Extract the common boat-seat helper once, in whichever lands first. |
| Light-in-turn show | Snowville (`world/snowshow.js`) | Fen/Lake night, Venice parade, Wall beacons, the Balloon Festival | Built; reuse as is. |
| Collection record | Fossil Gallery (new) | Venice glass shelf, firefly kinds, album | **One small collection helper** built once, with the first of them (Venice if it goes first). Save change: one request. |
| Story-record plumbing, map patch, locked-place gate, parental gate | Pack plumbing (5 days, parent doc) | Both bundles | Build once, by the Hollow lane (the cheapest place), so both bundles use it. |
| Postcard Album | `journalpage.js`, place album | Both | Derived from records; no save field. |
| Large-animal rig | Bonebrook | Terraces (llamas) | Reuse the Farm rig for llamas; do not wait for the long-neck. |

Builder lanes (no blocking): **Lane A** Venice (world, ride, story, jobs); **Lane B** plumbing + Harvest Hollow, then Bonebrook; **Lane C** (later) the Lake, then Wall. The only real dependency is *plumbing before the first release*; everything else is independent if the punt is the shared base.

### (d) Pricing and storefront shape (owner decisions flagged, none decided)

Not legal or store-policy advice; the parent doc's section 5.3 checks (Kids Category parental gate, COPPA, receipts as identifiers, Family Sharing, restore) apply to every option below.
1. **Two one-time unlocks**: *Great Outdoors* (the three places) and *World Tour* (the season). Simple; a parent buys what they see. World Tour sold up front while only Venice exists is a **pre-sale of a promise**: flag for the owner and check the store's rules on selling content not yet released.
2. **World Tour as per-stop one-time unlocks** with a **season bundle** at a lower price: a parent can try Venice alone and add stops as they come; this fits the "series" nature and softens the pre-sale risk. Costs more IAP products and receipts (more to verify, restore and explain).
3. **World Tour with the first stop free** (Venice as the free flagship, per section 18) and the later stops paid: strongest conversion and trust; costs the revenue of the best stop, and the "free" stop must not make the free game feel to have *removed* things.
4. **Never**: a subscription, a limited-time stop, a countdown, a child-facing price, paws as the paid currency (parent doc 5.3). A season is a *delivery schedule*, never a pressure schedule.
**Storefront:** one shelf per bundle on the parent page behind the parental gate; in the world, a locked map patch per place (a gate with a sign), the balloon silhouette for the next stop. **Owner decisions:** bundle vs per-stop; free first stop; whether web and Board are code-unlock only; where ownership is stored; how a family with one owner and two children shares it.

### Updated recommendation (replaces the last line of section 18 where it differs)

**Treat the two as separate products on one shared platform.** Start now: **Venice proof (Lane A) and plumbing + Harvest Hollow (Lane B)**, parallel. After the 12-to-14-day Venice gate, release **Great Outdoors first** (it needs no review lead time, and Hollow has proved the plumbing), then open **World Tour** with Venice as stop 1 and a stop every 3 to 4 weeks after it, each a *complete* small visit with a stamp, never withdrawn, with a finale festival. The season idea is strong **because** it turns the build pipeline into a return habit; its price is store-release mechanics and a promise that a parent must trust, which is why the first stop being free (or a small one-time buy) is the safest shape. **[J]**
