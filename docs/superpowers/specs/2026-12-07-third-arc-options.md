# The third arc: three options for the owner (design)

Status: design proposal, 2026-12-07. Docs only: no game code changed, nothing here is built or has been watched in play.
Based on `origin/main` at `e07874b9`.

Read alongside: the fun review (`docs/fun-review-2026-12.md` on branch `fun-review-2026-12`), the strategy review
(`docs/game-strategy-review-2026-12.md`), Mochi (`docs/superpowers/specs/2026-12-06-new-arcs-design.md`, PR #188), and the
Blackbirds' Tree (`docs/superpowers/specs/2026-12-07-next-arcs-design.md` on branch `next-arcs-design`, PR #275; built in #287).

## Summary and recommendation

Mochi is about caring for someone small, and the Blackbirds' Tree is about holding back in one place, one stage a day. The
third arc should feed a need neither of them does, and it should work on a walk together, which neither story does today
(stories run alone: `src/placestory/hook.js`, `alone()`). There are three options. **A. The Driftwood Raft**: build a raft at
the Seaside from parts found in five places, one part fitted a day, then sail it to the sandbar you have been looking at all
along. It is about making something and getting a ride that lasts. **B. The Whisker Games**: seven events in seven places, one
opening each day, a medal for each, and a closing party. It is about getting better. **C. The Post Cat's Round**: the old post
cat has a sore paw, so you carry one letter a day to someone somewhere in the world, twelve in all, and the friends you
reached throw her a party at the end. It is about friends and choosing where to go. **I recommend A, the Driftwood Raft.** It is
the only one of the three that needs no save change: the Seaside's story record is already listed and unused. Its want is in
view from the pier on every Seaside walk. Each part is a place job, and jobs already run in a room with shared steps. And it
ends by changing the world for good, with a raft the child built that two cats can ride. Its one costly piece, the sail out
past the Seaside's edge, is the last slice, so a weak response stops it cheaply. B is the better pick if the owner wants
something that can come back every season. C is the best fit for a new public player's first fortnight, and the least new.

### Rules all three keep

- **Places in the public game only.** No clan territory (the Woods, River, Moor, Pines and Gorge are left alone). The Park and
  the Farm already carry Mochi and the blackbirds, so they are used lightly.
- **No new buttons.** Walk, sneak, hop, climb, carry, dig, meow and press beside a thing.
- **No toast from the arc** (`host.say` zero times, as both earlier arcs). It speaks through a start card, the home line, the
  walk card's last line, the map and the world itself.
- **Both word sets unchanged.** None of the three uses a clan word (`test/clanwords.test.js` checks the strings). Place names come
  from `src/edition.js` `placeName`, so they change with the word set.
- **Nothing is lost and nothing can be failed for good.** A half-done stage restarts. A missed day costs nothing.
- **One stage a calendar day** where the option has stages, as in the Blackbirds' Tree, with a test switch for builders and
  playtests. The day is stored as the blackbirds store it (`slot[0]`: days since 2026-01-01, `% 255 + 1`).
- **No sibling contest.** Nothing compares two cats. On a walk together the arc either shares progress or lets the one ahead help.

### At a glance

| | A. The Driftwood Raft | B. The Whisker Games | C. The Post Cat's Round |
|---|---|---|---|
| What it feeds | making something; a reward you can use | getting better; a clear score of your own | friends; a reason to pick a place |
| Places | Seaside, plus Docks, Farm, Fairground, Neighbourhood | Park, Neighbourhood, Farm, Docks, Fairground, Seaside, Rooftops | up to twelve, in the map's order |
| Length | 6 fitting days; about 2 weeks of normal play | 7 event days and a party; 1 to 2 weeks | 12 letter days; about 3 weeks |
| Reason for tomorrow | the knots dry overnight; the next part's place is on the map | a new event opens each day | the post comes each morning |
| Ending | sail to the sandbar, dig up the chest, a cap; the raft stays, for two | podium party, a ribbon, a trophy in the den | party at the mailbox, the post cat's cap and satchel |
| Walk together | parts are jobs (room-safe today); "needs two" fittings; two seats | each cat runs her own event side by side, from slice 1 | the letter runs as a job |
| Save | **none** (the `seaside` record) | one new id, `games` | one new id, `post` |
| First slice | the frame, the glint, driftwood planks: 1 to 2 days | three events with medals: 1 to 2 days | the post cat and three letters: about 2 days |
| Biggest risk | the sail out past the Seaside's edge | medals invite comparison; overlaps the trials and race week | closest to errands that exist; the most content |
| Comes back? | no: told once, the ride stays | yes: a new Games each season | partly: a stray letter some days afterwards |

---

## A. The Driftwood Raft (recommended)

**The promise a child could say.** "Something glints on the sandbar past the pier. I'm building a raft to get there, one piece
a day, with bits from all over town."

**Premise.** After a windy night, an old raft frame lies half-buried in the sand below the boardwalk. From the end of the pier,
a glint shows on a sandbar out to sea, and a gull circles it. The frame needs five things: planks, floats, rope, a mast and a
sail. Each one is someone's trouble in another place. Fitting a part takes a night to set ("the knots dry overnight"), so one
goes on each day. When the raft is whole, the tide comes in and she sails out.

### Day by day

| Day | What she sees first | The problem, with existing verbs | Reward, and the next want |
|---|---|---|---|
| 0. The frame | The glint and the gull from the pier, as the camera arrives. The frame's posts stick out of the sand. | Dig the frame free (the dig verb), three spots. | A glimpse from the frame to the sandbar. Card: "An old raft. It needs five things." |
| 1. Planks | Driftwood planks along the tide line, each with the story sparkle. | Carry three to the frame and drop each on its glowing mark (job kind `carry`, three times). | The deck is on. On the map, a float's picture sits on the Fairground. |
| 2. Floats | At the Fairground, two rubber rings hang at the hook-a-duck stall. | Win the stall's game (`src/fairgames.js`) and the keeper hands over the rings; carry them out to the gate. At the Seaside: push each ring under the frame **when a wave lifts it**, on the wave's hiss (the tell). | The raft bobs. Next: rope, at the Farm. |
| 3. Rope | A coil of twine on the barn's tack wall; a goat chewing its end. | Climb to it (`reach`), tug it free before the goat gets more (`search` and `carry`). At the Seaside: lash the frame by walking round its four posts in order with the rope's end, the hop course's glowing-next-hoop rule (`src/errands/hop.js`). | The raft holds together. Next: a mast, at the Docks. |
| 4. Mast | At the Docks, a spare pole leans on the boatyard shed. | Knock it down, then drag it to the gate (`carry`, slow when held: walking softly keeps it from slipping, `GENTLE` in `src/errands/stalk.js`). At the Seaside: stand it in its hole (`carry` to a mark). | The mast is up. Next: a sail, in the Neighbourhood. |
| 5. Sail | A bedsheet blown off a washing line into a tree. | Climb the tree (`reach`) and tug the sheet down; carry it to the gate. Rain makes it slip (`RAIN_GRIP`, `src/carry.js`): funny, never a loss. At the Seaside: climb the mast and let the sail drop. | The wind fills it. Tomorrow's glimpse: the tide is in round the raft. |
| 6. Launch | Water round the raft; the gull on the mast. | Ride out, steering with the stick (the Docks punt's rules, `src/placestory/docks/punt.js` and `rules.js`). The gull flies ahead (channel 6). On the sandbar, dig up an old sea chest. | The **Skipper's Cap** to wear. Maybe Captain Barnacle, the Seaside's legendary cat (`src/legendary.js`), is sunning on the sandbar that day only. Ride home. |

**Pace.** A part can be fetched on any walk and several in one day. Only the fitting is one a day. A keen child finishes in six
calendar days; normal play takes about two weeks. A part whose place is not open yet waits, and the map points at the gate that
opens it.

**Ever after.** The raft stays moored at the beach. On any Seaside walk she can sail to the sandbar and back. On the sandbar
there is a sunny rock to sit on beside the seals, and a found-outfit spot (`src/foundwear/spots`), so it is worth the trip.
On a walk together, both cats ride.

### What it reuses

- **The story host:** `src/placestory/host.js`, a row in `src/placestory/list.js` (`seaside`, with a `wear` row for the cap and a
  `journal` line), the record in `save.js`, writes through `change.js`, merging through `merge.js`.
- **Place jobs** for the four parts away from the Seaside: a recipe each in `src/jobs/places/fair.js`, `farm.js`, `docks.js` and
  `neighborhood.js` (with their `*data.js`, `*acts.js` and `*props.js`), rows in `src/jobs/jobset.js` and names in
  `src/jobs/jobwords.js`. Kinds: `reach`, `search`, `carry`, `listen` (`src/jobs/kinds.js`). The glimpse, help ladder and cue
  sounds come with them.
- **The fittings** as Seaside jobs, so a room can run them (see "Walking together").
- **The punt's ride** (`src/placestory/docks/punt.js`; the seal ride `src/world/reefsealride.js` is the same pattern): she sits
  on a seat record, is carried by her own stick, and is never dropped in the water.
- **The pointer:** one rule in `src/ui/nextthing.js` ("The raft needs rope from the Farm") and one mark in
  `src/ui/territorymap.js` (the part's picture on its place), as Mochi's face. The walk card's last line names the next part.
- **"Needs two"** marks (#314) for the fittings, and **pay for both cats** (#295).

### New pieces

- The frame in four looks (bare, decked, floated, lashed, rigged), the parts, the chest and a sandbar: small meshes in the Seaside
  story chunk, `story-seaside` (aim 20 kB, 30 kB ceiling).
- A small seam so a job finished in another place can write a part into the `seaside` record (a call into `change.js` from
  the job's end in `src/jobs/finish.js`).
- **The ride lane past the Seaside's edge.** The Seaside's bounds stop at x 36 and the sea runs on from x 25
  (`src/world/seaside.js`, `seasideplan.js`). The sandbar sits at about x 52, beyond the pier's end at x 46. The ride carries its
  own lane, as the walkable pier already reaches past the bounds. This is the costliest new piece.

### Save: no change

The `seaside` id is already in `STORY_PLACE_IDS` (`src/placestory/save.js`) and nothing uses it.

| Field | Holds |
|---|---|
| `step` | 1 frame dug out, 2 planks, 3 floats, 4 rope, 5 mast, 6 sail, 7 sailed |
| `done` | 1 after the first sail (the ride is hers from then on) |
| `flags` | bits 0 to 3: floats, rope, mast, sail fetched (each fetched part waits by the frame); bit 4: the chest dug up |
| `keeps` | bit 0: the Skipper's Cap |
| `slot[0]` | the day of the last fitting (a new fitting opens when today differs) |
| `slot[1]` | rides taken, up to 255 (for the journal line) |

Mid-arc it reads: `"placeStories": { "seaside": { "step": 3, "done": 0, "flags": 6, "keeps": 0, "best": [0,0,0,0],
"time": [0,0,0,0], "slot": [86,0,0,0,0,0,0,0] } }` (86 is 7 December 2026: 340 days, `% 255 + 1`). On a merge the larger step wins and the flags are ORed, as for every story.

### Walking together

- **The parts are jobs,** and jobs in a room already share their steps (`job-step`, `src/jobs/live.js`). Each device writes the
  part to its own `seaside` record when the job ends. Nothing new is sent.
- **The fittings are Seaside jobs, not story beats,** so a room can run them. With two cats, the fitting uses a "needs two"
  moment (#314): one cat stands on the paw mark to hold the frame, the other ties or pushes. Alone, a beach stray holds it.
- **When the two saves are at different steps,** the room plays the lower one. The one behind catches up, and the one ahead
  helps and is paid as a helper (#295). That needs one new room-profile field, `raft` (her step), of the same kind as
  `needsTwo` and `together`. Older builds ignore it.
- **The ride** has two seats. The second cat's place comes over the wire as any remote cat's does (`src/remotecats.js`).

### Slices

| Slice | What a child can do after it | Effort |
|---|---|---|
| **1** | **At the Seaside only, behind `?raft=1`:** the glint and gull, dig the frame out, carry three driftwood planks onto it. The `seaside` record, the journal line, the home line. No other place, no ride. | **1 to 2 days** |
| 2 | Floats, rope, mast and sail: four jobs in four places, the map pointer, four fittings, one a day (`?raftday=1` for builders). | M |
| 3 | The launch: the ride, the sandbar, the chest and the cap; the raft moored for good. | M to L |
| 4 | Walking together: the `raft` room field, "needs two" fittings, two seats. | S to M |

### Risks

- **The ride lane** (slice 3): water, collisions and the camera beyond the bounds, and the Seaside's chunk budget. If it fights
  back, sail along the shore to a cove inside the bounds instead. That is cheaper and less magical.
- **Carrying a part out of a place.** Today a thing held at a walk's end goes to the den (`src/carry.js`). A raft part must go to
  the raft instead: one rule in that function, which needs a test.
- **Sharing the Seaside with Mochi.** Her Rock Pools set piece is planned for the Seaside (slice 3 of her season). Keep the frame
  at the south end of the beach, away from the pools, and use the order of speaking the two earlier arcs agreed: the place's
  own story speaks first.
- **The wave-timed push** is the one timing test. The younger player may need the silent help: after three misses, the waves come
  slower.
- **The world-file conflict.** The frame and sandbar touch `src/world/seaside*.js`, where beauty passes land often. Expect a merge.

---

## B. The Whisker Games

**The promise.** "The Whisker Games are on! A new event opens every day. I'm going for a medal in all seven."

**Premise.** Bunting goes up round the Park's lawn, and a flag by the gate shows seven empty medal circles. Each day one new
event opens in one place, marked by a Games flag. Each event is an errand that already exists there, timed and graded by the
Games. Earn a medal in every event and the closing party is held in the Park.

### Day by day

| Day | Place | Event (the errand it uses) | Silver | Gold |
|---|---|---|---|---|
| 0 | Park | Opening: the bunting, a whistle, the medal flag. Card: "The Whisker Games! A new event every day." | | |
| 1 | Park | The Park Dash (race, `src/errands/race.js`) | under par | under the gold time |
| 2 | Neighbourhood | The Garden Hop (hop course, `hop.js`, clocked by the Games) | under par | under par, no hoop missed |
| 3 | Farm | The Barn Creep (stalk, `stalk.js`) | under par | under par, nothing scared |
| 4 | Docks | The Brave Crossing (brave it, `brave.js`) | under par | under par, never turned back |
| 5 | Fairground | The Big Top Hop (hop course) | under par | under par, no hoop missed |
| 6 | Seaside | The Nose Trail (sniff out, `sniff.js`) | under par | under the gold time |
| 7 | Rooftops | The Rooftop Dash (race) | under par | under the gold time |
| 8+ | Park | The closing party, once all seven have a medal: a podium on the lawn, the friends she has met around it, confetti, the cat on the top step. | | |

**Medals.** Bronze for finishing; silver and gold as in the table. A medal only ever goes up, and she can try again any time.
**Par grows with the cat** in the way the trials' clock does (`src/trials/clock.js`, `clockScale`): each star of the event's stat
above a set level adds a little time. So practice anywhere makes gold easier, and the younger player's cat is measured against
itself. **Silent help:** after three tries in one walk without silver, par lengthens by a tenth for that walk.

**The ending.** The Games Ribbon to wear (one ribbon, the same for everyone: gold is never needed for the ending), and a trophy
cup on a den shelf with her seven medal discs in their colours.

**Afterwards.** Medals can still be bettered. The arc can come back: a Spring Games in seven other places (the Lighthouse,
Greenhouse, Moon, Reef, Crystal Cave, Snowville, Treehouse) is a new events table on the same code.

### What it reuses

The six errands and their start spots in every place (`src/errands/`, `spots.js`). The race's clock (`src/race.js`). The trials'
clock scaling and the stat stars (`src/catstats/held.js`). The story host for the record, journal page and ribbon (`list.js`
`journal` and `wear`). The Birthday Gathering's way of seating friends (`src/world/birthdaygathering.js`). Den fixtures
(`src/world/den.js`). The home line (`src/ui/nextthing.js`) and the walk card's last line ("Tomorrow: the Barn Creep at the Farm").

### New pieces

The Games layer: a clock round the errands that have none, the medal rule, a medal card at the finish, and a flag that wears the
event's medal. The bunting and podium (a Park dressing, in the story chunk). The trophy fixture.

### Save: one new id, `games`

The existing story-record shape, added to `STORY_PLACE_IDS`: the same kind of change as Mochi's change A.

| Field | Holds |
|---|---|
| `step` | events opened, 0 to 7 |
| `done` | 1 after the closing party |
| `flags` | three bits per event, event e at bits 3e to 3e+2: bronze, silver, gold. Only ever turned on, so a merge ORs safely |
| `keeps` | bit 0: the Games Ribbon |
| `slot[0]` | the day the last event opened |

### Walking together

Errands already run per cat in a room, and nothing is sent (`src/errands/index.js`). So from slice 1 two cats can run the same
event side by side, and each save keeps its own medal. Neither sees the other's time. When both finish the same event within a
minute, confetti bursts for both. Later, a relay or a shared-hoops event could use #314's `job-two` event.

### Slices

| Slice | What a child can do after it | Effort |
|---|---|---|
| **1** | **Behind `?games=1`:** three events (Park Dash, Garden Hop, Nose Trail) with medals, a medal card, one opening a day (`?gamesday=1`), the record and a journal page. No dressing. | **1 to 2 days** |
| 2 | The other four events; par tuned by watching both players; the medal flag in the Park. | M |
| 3 | The closing party, the ribbon and the den trophy. | M |
| 4 | Together moments; later, a second Games. | S, then M |

### Risks

- **Medals invite comparison** between two players at home, even with no leaderboard. Each sees only her own medals, par grows
  with her own cat, and the ending needs only bronze. That softens it but does not remove it.
- **Overlap with work in flight.** Race week (#311) keeps a weekly best, and the trials (#268, #281, #294) grade with ribbons.
  Rule: one clock per flag. While the Games run, the event's flag *is* that place's errand flag, and the trials stay the way to
  earn skills.
- **Par for stalking and brave-it** is harder to set than for a race. Watch first, then set it.
- **It is the least story-like** of the three: an event more than a tale.

---

## C. The Post Cat's Round

**The promise.** "The old post cat hurt her paw, so I'm the post cat now: one letter a day, to someone somewhere in the world."

**Premise.** By the Neighbourhood mailbox sits the old post cat, one paw wrapped (a sprain, nothing worse; it is better by the end).
Her satchel sits at her feet. Each day it holds one letter. Its envelope shows the place and the face of whoever it is for: no
words to read. Twelve letters, then the last one, which is for her.

### Day by day

| Day | What happens | The problem (each a small job recipe) |
|---|---|---|
| 0 | The mailbox flag is up; she nudges the satchel over; the cat wears it. Card: "The post cat has a sore paw. Can you take the post?" | none |
| 1 to 12 | The home line says "A letter for the Fairground", and an envelope sits on that place on the map. There, a glimpse shows who it is for. She takes the letter from the satchel in her mouth and delivers it. They open it and show a picture of the friend who wrote; they give back a stamp. | One per letter, from a small set: **up high** (a pigeon loft on the Rooftops, `reach`); **keep it dry** (on a rainy walk, hop between awnings: `RAIN_GRIP`); **softly** (eggs for the Farm, `GENTLE`); **find them** (the one it is for has wandered off: `search` with the paw-print trail, `src/questscent.js`); **follow** (the Fairground juggler won't stand still: `follow`); **wade** (someone on a Seaside rock). |
| 13 | The last letter is for the post cat, with all twelve stamps on it. Deliver it at the mailbox: the wrap comes off her paw, the friends who can walk there gather round (the Birthday Gathering's seating), and she gives the cat her cap. | none: the pay-off |

**Who gets the letters.** The people and friends the errands already know (lend a paw's `who`, `src/errands/spots.js`: neighbours,
stallholders, and the six older story friends Marlo, Lumi, Nutmeg, Tilly, Mossy and Pip). Nutmeg, the Treehouse's squirrel
postmistress, gives a special stamp. The order follows the map's opening order (`src/nextplace.js`), and a letter for a place she
cannot open yet waits at the back.

**The ending.** The Post Cat's Cap (head) and the satchel (back) to wear. The passport page gains a postmark on each place she
delivered to (`src/passport.js` reads the record; no new count is kept).

**Afterwards.** On about one day in three, a stray letter turns up for a place she has not walked in lately. That is a light,
endless reason to go round the world.

### What it reuses

Lend a paw's deliver (`src/errands/lendpaw.js`: a parcel taken to `who`), carrying (`src/carryables.js`, `placeInMouth`), the
quest trail (`src/questscent.js`), job kinds and the help ladder (`src/jobs/`), the story host's record, wear and journal rows,
the passport, the home line and the map mark, and the Birthday Gathering's seating.

### New pieces

The post cat (a stray model with a wrapped paw) and her mailbox scene; the satchel and envelope props; twelve small letter
recipes; the stamp card on the journal page; the after-loop's pick.

### Save: one new id, `post`

| Field | Holds |
|---|---|
| `step` | letters delivered, 0 to 12 (13 after the last) |
| `done` | 1 after the party |
| `flags` | bits 0 to 11: which letters are delivered (by the place's order); bits 12 to 23: delivered without a slip (a gold stamp) |
| `keeps` | bit 0: the cap; bit 1: the satchel |
| `slot[0]` | the day of the last delivery |

### Walking together

A letter runs as a job, so in a room its steps are shared (`job-step`): one cat carries, both meet the one it is for, and both
saves record it if both have that letter. If only one does, the other helps and is paid as a helper (#295).

### Slices

| Slice | What a child can do after it | Effort |
|---|---|---|
| **1** | **Behind `?post=1`:** the post cat at the mailbox, the satchel, three letters (Neighbourhood, Park, Docks) on lend a paw's deliver, the home line and the map's envelope, the record. | **about 2 days** |
| 2 | Letters 4 to 12 with their problems; the stamp card and the passport's postmarks. | M to L |
| 3 | The party, the cap and the satchel. | M |
| 4 | Walking together; stray letters afterwards. | S to M |

### Risks

- **It is the closest to what exists:** deliver errands and the villager quests. #275 turned down "lost things to return" for that
  reason. What is new here is the chain across the world, the map pointing at a place, and an ending. If the problems inside
  each letter are thin, it turns into a chore.
- **The most content:** twelve recipes in twelve places.
- **The home line is getting crowded:** Mochi's face, the blackbirds, jobs, and now the post. The strategy review's single
  `whatsNext` order is needed before a third arc points anywhere.
- **The far recipients** (Moon, Reef, Crystal Cave) need those places open. For a new player they wait at the back.

---

## Considered and not carried

- **A pet show at the Fairground:** a contest by nature.
- **A lost puppy finding his way home:** an escort, the same shape as Mochi.
- **A lantern festival:** Light the Lights covers it this season.
- **A garden that grows over days:** the Secret Garden (`src/gardenseeds.js`) does it.
- **A treasure map across the far places:** the Sea-Cat's Map, turned down on 6 December.

## Owner decisions

1. **Which arc?** (a) The Driftwood Raft, (b) the Whisker Games, (c) the Post Cat's Round, (d) none for now.
   *Recommendation: (a).* No save change, a want in view from the first Seaside walk, built from jobs that already work in a
   room, and an ending that leaves something to use, for two.
2. **Raft: the pace.** (a) One fitting a calendar day, with parts fetched any time. (b) One fitting a Seaside walk.
   *Recommendation: (a)*, with `?raftday=1` for builders, as the blackbirds.
3. **Raft: walking together.** (a) The room plays the lower of the two steps; the one behind catches up and the one ahead helps
   (one new room-profile field, `raft`). (b) The raft is solo only, like the other stories. *Recommendation: (a).*
4. **Raft: where it sails.** (a) A sandbar past the pier, beyond the Seaside's edge (a ride lane, the costlier choice). (b) A cove
   along the shore inside the edge. *Recommendation: (a), with (b) as the fallback if slice 3 fights back.*
5. **If B is chosen: does it come back?** (a) A new Games each season in other places, with each season's medals kept on the journal
   page. (b) Once only. *Recommendation: (a), but decide after the first Games has been watched.*
