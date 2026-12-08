# Next arcs: Mochi slice 2 and the ending, and the Blackbirds' Tree (design)

Status: design proposal, 2026-12-07. Docs only: no game code changed. Nothing here is built or has been watched in play.

Read alongside: the Mochi design `docs/superpowers/specs/2026-12-06-new-arcs-design.md` ("M4.3" is its section 4.3),
`docs/mochi.md`, `docs/game-strategy-review-2026-12.md` (channels written "(4)"), and `docs/guidance.md` on branch
`guidance-audit-2026-12`. Based on `origin/main` at `d5dbd4c5`; slice 1 is behind `?mochi=1`, and #254 (open) turns it on.

**Rules kept.** Existing places only. No new buttons: walk, sneak, hop, sit, meow, press beside a thing, carry. No toast from
either arc (`host.say` zero times, pinned by a test). A game, not a toy box: each beat has a problem, a way to fail safely,
a reward that stays in the world, and a reason to come back. The everyday word set works unchanged: neither arc uses a clan
word. Only the kitten tumbles, never the player's cat (owner, 2026-12-06). Nothing is lost and nothing dies.

## Summary

**(a) Mochi.** The 6 December plan (six lessons, six set pieces or "Firsts", then an ending) is Long Dry-sized, its ending
months away. I propose a **first season that ends** at three beads (Up, Hush, Brave), with "This way!" and the Big Day, after
which she is the child's own cat; Sniff, Zoom and Hello become season two, only if they return. **Slice 2**, *The Hayloft, and
home*: Mochi at the Farm, her first set piece (the hay bales and the butting goat), her den corner, her face on the map, and the
Hush lesson, so the Hayloft's last picture (a barn kitten creeping) can be acted on at once. No save change.

**(b) The Blackbirds' Tree.** *"A blackbird pair is nesting in the Park, and I'm the cat who keeps them safe until the babies
fly."* A cat, the thing birds fear most, becomes their guard. It is a story about restraint and timing, told one stage per
day across five days: help build the nest without scaring them, see off a magpie, look in on the chicks, herd a fledgling to
cover, and watch them fly. Afterwards the family stays in the Park and leads the cat to things worth finding (channel 6, for
good). It uses the Park's own story record, which no story uses yet: **no save change**.

## Part A. Mochi: how the arc continues and ends

### A.1 The gate before slice 2

Slice 2 may be **built** behind `?mochi=2` while slice 1 is watched, but is **switched on** only when slice 1 met M6.3's "keep
going" for both children. If it hits "change", fix that first; if "stop", Part A ends and Mochi stays a follower who finds things.

### A.2 The shape: a first season of three beads, with an ending

| Slice | What the child can do after it | Effort |
|---|---|---|
| 1 (built) | Take Mochi along in the Neighbourhood and Park; teach her Up. | done |
| **2** | Lead her up the hay bales to the hayloft at the Farm; see her keepsake on her shelf at home; teach her Hush. | **M** |
| 3 | Teach her Brave; her two other Firsts: the Hen House (Farm, Hush) and the Rock Pools (Seaside, Brave). | M to L |
| 4 | **The ending.** She leads the cat along a way that uses all three lessons ("This way!", M beat 11), then the child plays as Mochi for three stations (the Big Day, M beat 12), and she becomes the child's own cat. | M |
| 5 | Together: Mochi on walks together and the couch (M4.4). Moves up to third if watching shows they mostly play together. | S to M |
| later | Season two: Sniff, Zoom, Hello and their Firsts; big-cat lessons that need the child's keys. Only if the diary shows return. | L |

**Why three, not six.** An ending in about three weeks of normal play beats a perfect one in three months, and three lessons
cover the ground that matters most to a follower (up, past prey, through water and past the dog). She grows 0.5, about 0.6,
0.72, 0.85, then 0.9 on the Big Day (tune by eye). The ending needs the lessons, not the Firsts, so no set piece can wall it
off; a First gives a keepsake, and a gold rim if clean.

**The Hush First moves** from the Park's duck pond (M beat 5) to the Farm's hen yard, because Part B puts the blackbirds in
the Park and two nests guarded by statues in one park would blur together. *The Hen House:* a broody hen in the yard turns
her head on a rhythm (chin up first, the watcher's cool cone); creep between the straw bales while she looks away; Mochi
freezes a beat after the cat. Pay-off: the chicks come out and follow Mochi in a line (`farmanimals.js` already has
`chick-follow`). The Farm becomes Mochi's place: two of her three Firsts, so the follower needs no new ground for them.

### A.3 Slice 2 in detail: "The Hayloft, and home"

1. **She follows at the Farm.** `mochiHere` in `placestory/hook.js` gains `farm`. The Farm's barn-kitten job is hushed while
   the Hayloft waits (the host's `quiet` list), because it borrows the same cats.
2. **The pointer.** Once Up is learned, Mochi's face sits on the Farm on the map, and the home line says "Mochi wants to go
   to the Farm". One rule in `src/ui/nextthing.js` and one mark in `src/ui/territorymap.js`, both start-up: aim 0.3 kB, record
   it once with the reason. It moves to the next First's place when one is done, and goes when none waits.
3. **The camera ease** slice 1 left out: during a beat, with no drag for two seconds, the view eases to hold both cats (the
   couch camera's maths, `src/coop/framing.js`); any drag takes it back at once. Used by the Up lesson too.
4. **The Hayloft** (M beat 3, unchanged in substance). Start card, two lines: "Something is mewing up in the barn. Mochi has
   heard it too." A skippable three-second glimpse to the hay door; an orange kitten's face looks out and mews (4). Mochi
   trots to the foot of the bales and looks back (9). The test: the goat by the stack backs up two steps, lowers its head and
   bleats (the tell), then butts and the stack shudders (`farmanimals.js` already emits `goat-butt`). The cat is never shaken;
   a kitten mid-hop on a shudder drops into the soft hay and pops up with straw on her head. So the child must hop just
   after a butt, so the one a beat behind has landed before the next. Four landings, the highest 1.2 m. Silent help: after
   three tumbles at one landing the goat waits longer; after six it wanders off to eat. A fixed three-quarter view of the
   stack while the cat is on it (as `longdry/climbview.js` does). Help clock: the review's 30 s and 75 s.
5. **The pay-off.** The two kittens tumble over each other at the hay door, the barn cat touches noses with the cat, and the
   view opens over the Farm. Mochi carries the orange kitten's corn-husk mouse in her mouth (`carryables.js`, any holder) for
   the rest of the walk. Zero tumbles: a gold rim on the Up bead. Then the **next want**: the orange kitten creeps up on a barn
   mouse, slowly and well; Mochi barges in to copy it and sends the mouse running. That is her first Hush "can't".
6. **The Hush lesson** (M beat 4): the same grammar as Up (`lesson.js` already takes `show(clean)`). A show counts when the cat
   creeps to pouncing range of prey within 8 m of her. Clean: nothing bolted (the stalk errand's rule, `errands/stalk.js`,
   which already knows a scare). Sloppy: it bolted once and she got there on a second go (half a step). Her tries: rushes
   after two steps; creeps nearly all the way but her tail lashes; a perfect creep and a pounce that lands beside the bird.
   Afterwards she goes flat and creeps whenever the cat does, and never spoils a stalk. Works in all three of her places.
7. **Her corner, and home.** A basket and a shelf with three places in the den (`src/world/den.js` fixtures are data; a world
   file, so expect a conflict with the beauty-pass session). After a First, "Head home" passes through the den for a few
   seconds (`beginDenWalk`): Mochi trots to her basket and puts the keepsake on her shelf. Then the usual walk card. Line-
   neutral in `walk.js` (at its size baseline), or in the walk-end module.

**Pay.** As a story part (`host.part`), which grows Heart through the existing `quest` tag: caring for a kitten grows heart.
Growing the *taught* stat would need a new award tag and a lifetime tally in the save; I propose not to.

**Stored** (the `mochi` record, existing shape, the bits as M5.2 laid them out): flags bit 1 Hush learned; bit 6 Hayloft
seen, bit 12 Hayloft done, bit 18 Hayloft clean; `keeps` bit 0 the corn-husk mouse; `slot[0]` and `slot[1]` the open lesson
and its half-steps, as now. Inside the climb nothing is saved: it restarts at the foot. **No save change.**

**Budget.** The Hayloft is its own lazy story chunk (aim 15 kB, 30 kB ceiling); Hush goes in `story-mochi`. Glimpse, ladder and
watcher come from the shared guidance kit if it gets a budget, else small copies. Start-up: about 0.3 kB, recorded with reason.

**Keep, change or stop** (watch both children, as M6.1). *Keep:* both finish the Hayloft within two Farm walks with silent
help no higher than the goat waiting longer; at least one goes to the Farm because of Mochi and says so; someone looks at
the shelf. *Change:* both stall at the same landing (the tell is wrong, not the child: lengthen it). *Stop:* tumbles bring
frustration and nobody mentions it the next day. Then keep the floating lessons and drop the Firsts.

### A.4 The ending (slice 4)

After the **third** bead, "This way!" (M beat 11): she leads, using each lesson once, to the rooftop over the whole street and
sits beside the cat for ten quiet seconds. The next walk offers "Play as Mochi today?" (M beat 12), three stations not six. The
beads flash, she is drawn at 0.9 and joins the cats: "She takes after you." Save change B (decision 3). With the Long Dry on she
starts as a kit like any cat got later, sized by #253's rule.

## Part B. The Blackbirds' Tree

### B.1 The arc

- **The promise a child could say.** "Two blackbirds are building a nest in the Park, and I'm the cat who keeps them safe
  until the babies can fly."
- **The fantasy.** The bodyguard. The one every bird runs from is the one standing guard. Children love the joke, and the
  Warrior Cats reader knows the code about protecting the small.
- **Needs** (M1.3). Care at a distance (the opposite of Mochi: they fear you, and the skill is restraint), mastery (timing,
  stillness, reading a tell, herding), wonder (eggs, then four gaping beaks), and above all **a reason for tomorrow**: the nest
  is different every day. It ends with something lasting: a family of birds who lead the cat round the Park for good.
- **How it differs from Mochi.** No escort: the birds stay in one tree and are helped by *not* doing things (rushing, chasing
  them) and by one thing at the right moment (chasing the magpie). Its rhythm is the calendar, not the walk.
- **Where.** The Park: the oak just past the fountain, about 18 m in front of the gate (`park.js`: the one tree with a branch
  perch, at y 2.1, near (4.5, 27.3)), so the arc stands in the first frame of every Park walk (1). The bushes at (10, 18) and
  (-10, 26) are the fledglings' cover. The Park has no story of its own today, and its record id `park` is already in
  `STORY_PLACE_IDS`.

### B.2 The beats: one stage a day

Each stage is two or three minutes, waits for ever, on any Park walk alone. At most **one stage a calendar day**; the change
between days happens **in view** on the first Park walk of a new day (a glimpse), never off screen. A stage left half done
restarts, except nest things, which count as delivered. On a day whose stage is done, the birds are there to be watched.

| Day | What she sees first | The problem, with existing verbs | How it fails safely | Reward, and the next want |
|---|---|---|---|---|
| 0. The pair | The cock sings from the oak; the hen tugs at a wobbly half-nest and a bit falls (1, 4). Near, they chink and scold. | None: notice them. Sitting still within 6 m for five seconds (the stalk's "still" rule) and the hen ignores her. | Rushing in: they fly to a higher branch and scold, and come back. | A twig drops at her feet. The day's card: "Two blackbirds are building in the oak. The wind keeps undoing it." |
| 1. The nest | The half-nest, and three soft things lying about the Park, each with the story sparkle (3): a tuft of wool on a bench, moss on the fountain rim, a feather in the long grass. | Carry each to the foot of the oak and set it down while **walking softly** (the sneak pace or under 1.4 m/s, `errands/stalk.js` GENTLE). The hen hops down, takes it and flies up; the nest visibly grows. | Trot in with it: the hen scolds and flies up; the thing lies where it was dropped. Back off and creep. | The nest is whole; the hen settles in it. Tomorrow's want: something blue glints in it as she shifts. |
| 2. The magpie | Three blue eggs, seen in the glimpse. On the lamp post, a magpie (the Rooftops' `magpie.js` model). | Guard: the magpie chatters on the lamp post (the tell, two seconds), then hops branch to branch toward the nest. Charge it (the existing chase) and it flies off. It comes three times; between visits, sit still below the oak so the hen comes back to the eggs. | Too slow: the hen herself puffs up and drives it off, scolding, and the magpie comes once more. No egg is ever touched. After three misses it comes less often; after six it gives up. | The cock lands beside the cat on the bench and sings, close. Tomorrow's want: a thin peeping from the nest (4). |
| 3. The chicks | Peeping; the parents fly back and forth with worms. | Statues on a branch: climb onto the oak's branch perch to see in, moving only while both parents are away (each round trip about eight seconds, a chink as one comes back is the tell). | Seen: the parent hovers and scolds, the chicks duck out of sight and stay down until she is back on the ground (her cat is never moved). Then the next round trip. | A three-second close view of four gaping beaks (2). Tomorrow's want: in the glimpse, one chick sits on the nest's rim. |
| 4. Fledgling day | One fledgling is on the lawn, hopping toward the open path. The hen chinks from the bush (the goal calls: 4). | Herd: a fledgling hops away from a cat that comes near (prey's existing notice rule, `crittermove.js`, turned from "to cover" to "away from her"). Come at it from the open side, walking softly, so it hops toward the bush. Two fledglings, one after the other. | Rushing: it flutters a short way in a random direction; nothing worse. After three minutes without progress, its parent lands between it and the open side (silent help). | Both under the bush, the parents feeding them. Tomorrow's want: the cock sings from the very top of the oak. |
| 5. First flight | The whole family on the lawn. | None: it is the pay-off. Sit near them. | | They fly up to the oak, then the whole family circles over the cat and lands on the bench beside her (2). The cock's song. A black feather with a gold edge to wear (`keeps` bit 0, a `wear` row in `list.js`). |

**Ever after (what it leaves).** On every Park walk from then on, the blackbirds are the Park's guide (channel 6): when
something worth having is within about 20 m (a golden mouse, a found outfit, the start of a job), one of them lifts from
near the cat and settles near it, waits, and sings. No arrow, no words. This is the lasting change and the arc's
achievement: the Park is different because of her. **A second brood** (build only if the diary shows they return): ten days
after the first flight, the pair builds again in another place (the Secret Garden's fruit trees if #255 lands, else a
Neighbourhood hedge), with a different threat (rain to shelter them from, or the yard cat).

### B.3 Rules that hold in every stage

- **Order of speaking.** As M4.4: this is the Park's own story, so it goes first; Mochi, if along, sits at the lawn's edge and
  watches during a stage. Once she has Hush she may come, creeping when the cat creeps. While a stage plays, ambient toasts
  wait (`hud.setToastHold`).
- **Asking.** A meow near the oak: the hen chinks once from where the next thing is (a sound from a direction, layer 2). A
  second meow within a minute: a picture thought over the hen (a twig, an egg, a magpie). A third: one line on the story
  card. Help clock as the review: 30 s, her cat's ears turn to the next thing; 75 s idle, she trots 3 to 4 m that way.
- **Away for days.** Nothing hatches, flies or is lost while she is away; the stage waits, as the Secret Garden's beds wait.
  Coming back after two days or more, the cock sings from near the gate and flies ahead to the oak (9 and 6).
- **Two players.** First slice alone only, as every story. Later: one guards while the other carries; herding with two cats
  is a natural pincer; each save keeps its own nest (drawn on each device only, nothing sent), as M4.4 proposes for Mochi.
- **Phone, TV, words.** The view is never needed (the oak is in the first frame; the glimpse frames each change; the magpie's
  chatter has a pose and a haptic tick). No toast: a start card a day, a "so far" line a stage, two home lines ("The blackbirds
  are building in the Park"), the feather's name. About twenty short lines, the same in both word sets.

### B.4 What is stored (no save change)

The `park` record, the existing story shape (`placestory/save.js`): the id is listed, and the sanitizer, writer and merge are
the existing ones. No text is saved.

| Field | Holds |
|---|---|
| `step` | 1 met, 2 nest built, 3 eggs guarded, 4 chicks seen, 5 fledglings safe, 6 flown |
| `done` | 1 after the first flight (the guides switch on from this) |
| `flags` | bits 0 to 2 the three nest things delivered; bits 3 to 7 the stage done cleanly (no scare, no miss); bit 8 second brood begun |
| `keeps` | bit 0 the blackbird feather (to wear) |
| `slot[0]` | the day the last stage was done: days since 2026-01-01, `% 255 + 1` (0 = none). A new stage opens when today's value differs |
| `slot[1]` | the brood (1 first, 2 second) |

A save mid-arc reads: `"placeStories": { "park": { "step": 3, "done": 0, "flags": 15, "keeps": 0, "best": [0,0,0,0],
"time": [0,0,0,0], "slot": [107,1,0,0,0,0,0,0] } }`. On a merge the larger step wins and the slots come from the side further
along, so two devices never open the same day twice. A device clock moved by hand opens the next stage early; there is
nothing to cheat, so it is not guarded against. A test switch `?nestday=1` treats every walk as a new day, for builders and playtests.

### B.5 Building it

| Slice | What a child can do after it | Effort | Main risks |
|---|---|---|---|
| B1 | Days 0 to 2: meet the pair, build the nest, see off the magpie. Story chunk `story-park` (aim 15 kB, 30 kB ceiling); the blackbirds are the `bird` critter recoloured; the magpie a copy of the Rooftops' model; the nest and eggs a few small meshes. | M | Whether "walking softly" reads without words; the magpie's tell on a phone; the day gate feeling like a wall to the older child on a long Saturday. |
| B2 | Days 3 to 5 and the guides. The herding rule; the branch statues; the family's flight; the feather. | M | Herding is the one new movement rule and the fiddliest thing to tune: the fledgling must never hop into the pond or out of the hedge's gap. |

**How to know it works** (M6.1's protocol: "Take your cat to the Park", then silence). Watch: do they notice the pair, slow
down near the hen unasked, look up at the chatter? Next day, away from the game: "What do you think happened at the nest?"
*Keep going* if each child goes back to the Park on a second day **unprompted** and can say what they are waiting for.
*Change* if the younger player needs the top help on the herd (widen the fledgling's turn toward the bush). *Stop* if neither
child returns to the Park for the next stage within a week: then finish B1 as a small story with the first flight moved to
day 3, and build no second brood.

**Considered and not carried.** *Lost things to return* repeats the villager quests (`src/quests.js`) and the Odd Sock Mystery.
*A street-cat friendship* repeats the colony's taming and Mochi's shy grey kitten. The blackbirds add what is missing: a world
that changes overnight.

## Owner decisions

**DECIDED 2026-12-06 (owner).**
1. Mochi's first season ENDS AT THREE beads (Up, Hush, Brave), then she leads, the Big Day, she becomes the child's cat. Sniff, Zoom and Hello become a season two only if the kids keep coming back.
2. Slice 2 is BUILT AND SWITCHED ON for everyone when it merges: no `?mochi=2` gate; the same on-state as slice 1 (`?mochi=0` turns Mochi off for one page load).
3. Mochi as an owned cat (save change B) is OK IN PRINCIPLE but NOT in slice 2; it is shown to the owner again before that slice (4) merges.
4. The Blackbirds' Tree is built in the Park, one stage per calendar day (another builder builds it). Mochi's Hush set piece therefore moves to the Farm hen yard.
5. As 4: one stage a calendar day.

The numbered questions below are kept as asked.

1. **Mochi's ending: three beads or six?**
   (a) Three beads (Up, Hush, Brave), then "This way!" and the Big Day; Sniff, Zoom and Hello become a season two built only
   if they return. (b) All six, as designed on 6 December, ending months away. (c) No ending yet: keep adding lessons and decide
   later. *Recommendation: (a).* An arc that ends while they still care beats a complete one they never finish.
2. **Slice 2: when.** (a) Build now behind `?mochi=2`, switch on only after slice 1's watched plays say "keep going". (b) Wait
   to start building until slice 1 has been watched. *Recommendation: (a)*, with the Hayloft built first and the Hush lesson
   second, so either can ship alone.
3. **Save change B, for slice 4: Mochi becomes a cat she owns.** Exact shape: `"unlocked": { "cats": [..., "mochi"] }`, one
   catalogue row `mochi` (a prize cat, never sold, as `ribbonkit`), and then an ordinary `"catStats": { "mochi": { ... } }`.
   Her starting profile is worked out from the `mochi` record, not stored. An older build drops the id it does not know
   (`docs/save-format.md`), so on a device not yet updated she leaves the roster until it updates; the game re-adds her on
   load whenever `placeStories.mochi.done` is 1, so she cannot be lost for good. (a) Yes, now in principle, shown again before
   the slice merges. (b) Decide when slice 4 is built. *Recommendation: (a).*
4. **The Blackbirds' Tree: build it, and where?** (a) Yes, in the Park, in the `park` record (no save change); Mochi's Hush
   First moves from the duck pond to the Farm's hen yard. (b) Yes, in the Neighbourhood's gardens, which needs a new record id
   `blackbirds` in `STORY_PLACE_IDS` (a save change of the same kind as Mochi's change A); Mochi's plan stays as it was.
   (c) Not now. *Recommendation: (a).*
5. **Its pace: one stage a calendar day, or one a walk?** (a) One a day: the nest changes overnight and the change is
   seen on the first Park walk; a reason to come back tomorrow, never a penalty for not coming. (b) One a Park walk: no waiting,
   but nothing to look forward to. (c) One a day, plus one bonus stage on a weekend day. *Recommendation: (a)*, with
   `?nestday=1` for builders, and watch whether the older child minds the wait on a long Saturday.
