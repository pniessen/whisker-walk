# Bonus episodes: three short arcs after Mochi (design)

Status: design proposal for the owner, 2026-12-09. Docs only: no game code or test changed. Nothing here is built or has been
watched in play. Based on `origin/main` at `1a51f5eb`.

This is bundle idea 6 of the world-pack research: "A short extra arc (3 to 5 days, like the Blackbirds' Tree) with a new friend,
ending in a keepsake" (`docs/research/2026-12-08-world-pack-ideas.md:306`). The research ranks it seventh, "Highest ceiling but the
most work; after the arc system is proven" (`:324`). So this page designs the episodes, says how they are handed out, and says
**when** to build them. It does not repeat the arcs already designed (the table in section 2 says how each differs).

Read alongside: Mochi (`docs/mochi.md`, `docs/superpowers/specs/2026-12-07-next-arcs-design.md:28`, Part A), the Blackbirds' Tree
(`:110`, Part B, "uses the Park's own story record"), the three third-arc options (`docs/superpowers/specs/2026-12-07-third-arc-options.md:40`),
the cue language (`docs/superpowers/specs/2026-12-08-cue-language-design.md`), the save format (`docs/save-format.md`).

## 1. Summary and recommendation

Three episodes, each one stage a calendar day, in a place that has no story of its own yet:

| | Episode | Where | Friend | Days | Keepsake | Save |
|---|---|---|---|---|---|---|
| **A** | *Gaffer's Round-up* | The Farm | Gaffer, the old sheepdog | 4 | Shepherd's Bell (collar) | none: the `farm` record |
| **B** | *The Moonflower* | The Greenhouse | Teasel, a hedgehog | 4 | Moonflower Pin (to wear) | none: the `greenhouse` record |
| **C** | *Pocket and the Snow* | Snowville | Pocket, a shy hare | 5 | Hare's Scarf (neck) | **a new record id, `snowville`: stops at the owner's yes** |

**I recommend building A, then B, then C, and only after the Blackbirds' Tree has met its "keep going" test** (section 7). All three
are free stories in the game; a pack is not proposed here (section 6). Of the three, the owner is likeliest to change: which one goes
first, whether C is worth a save change at all, and whether they should be free.

Rules they keep (the same as the arcs before them, `third-arc-options.md:26-38`): existing places only; no new buttons (walk,
sneak, hop, sit, meow, press beside a thing, carry); nothing said by a toast from the arc (`host.say` never called); both word sets
unchanged (the names below are not clan words; section 7 lists the check); nothing is lost and nothing can be failed for good; a
half-done stage restarts; a missed day costs nothing; one stage a calendar day, with a test switch for builders; no sibling contest.
**Stories run on a walk alone only** (`src/placestory/hook.js:25`, `alone()`); the same holds here.

## 2. How they differ from the arcs already designed

| Arc | What it feeds | Core verb | Place | Friend | Record |
|---|---|---|---|---|---|
| Mochi (`docs/mochi.md:9-22`) | caring for someone small | escort, teach a hop | Neighbourhood, Park, Farm | a kitten, who follows her | `mochi` |
| Blackbirds' Tree (`next-arcs-design.md:110-136`) | restraint, timing | walk softly, sit still, herd one fledgling | Park | birds that fear her | `park` |
| Driftwood Raft (`third-arc-options.md:57-77`) | making something, a ride that lasts | fetch five parts, fit one a day, sail | Seaside + four places | none (a gull) | `seaside` |
| Whisker Games (`:40-48`) | getting better | seven events, medals | seven places | a crowd | new `games` |
| Post Cat's Round (`:40-48`) | friends, choosing where to go | carry a letter a day | up to twelve | the post cat | new `post` |
| **A. Gaffer's Round-up** | being the legs for someone who can't | a friend's **voice leads** her by ear; herd a flock *together*; hop to a high place | Farm only | a dog who directs and cannot run | `farm` |
| **B. The Moonflower** | patience and calm | **follow a friend's lead**, water, hop and knock, sit | Greenhouse only | a hedgehog who is the guide | `greenhouse` |
| **C. Pocket and the Snow** | earning a shy friend's trust; fun | **hide and seek**, ending with her hiding | Snowville only | a hare who hides | new `snowville` |

What none of the earlier arcs has, and the new ones do: a friend who *leads* her or *hides* from her (Mochi follows, the birds flee,
the raft has no friend); one place each, so no travelling between places (the Raft and the Post need up to twelve); and no sail,
medal or letter. Shared on purpose: A reuses the Blackbirds' herd rule and B its stillness rule, because they are built and tuned
(`src/placestory/park/herd.js:1-5`, `src/placestory/park/rules.js:16-17`), not because the episodes repeat the arc: the problem, the
friend and the ending differ.

## 3. The three episodes

Every stage is two or three minutes, waits for ever, and is offered on any walk alone in its place. At most **one stage a calendar
day**; the change between days is shown **in view** on the first walk of a new day (a glimpse), never off screen. A stage left half
done restarts, except things already delivered. Nothing hatches, grows or leaves while she is away. The day is stored as the
Blackbirds store it: `slot[0]`, days since 2026-01-01, `% 255 + 1` (`src/placestory/park/rules.js:20-23`, stage test `:35-36`).

### A. Gaffer's Round-up (the Farm, 4 days)

**The promise a child could say.** "Gaffer used to bring the hens home and now his hips are stiff, so I'm his legs."

**The friend.** Gaffer, the farm's old sheepdog. His kennel already stands on the Farm (`src/world/farmparts.js:417`). He cannot run
but he can lie down, bark, and be obeyed by hens. He *directs by voice*, so the child learns to follow a sound, not an arrow.

**The problem.** The hens are out of the run and spread across the Farm. The run is low wire netting with a gap in it (`farmparts.js:476`,
"the hen run's low netting"). They must be in before the farmer is back.

| Day | What she sees first | The problem, with existing verbs | How it fails safely | Reward, and the next want |
|---|---|---|---|---|
| 1. The gap | Gaffer lies by his kennel and whines toward the run; no hens in it. | Walk toward his bark (rings spread from him, section 4); find the gap in the netting; carry three tufts of straw from the bales (`BALE`, `farmparts.js:285`) and set each down on the gap's glowing mark. | A tuft dropped on the way stays where it fell; a hen may wander through the gap, none is lost. | The gap is plugged. A glimpse: four hens in the far field, one more is missing. |
| 2. The hens | Four hens spread over the field; Gaffer now lies at the run's open gate. | Herd them to the gate: walk softly from the open side and a hen hops toward the gate (the Park's fledgling rule turned to the hens, `park/herd.js:1-5`). | Rush and a hen flaps a short way in a random direction, nothing worse. After three minutes without progress Gaffer barks once and the nearest hen turns toward him (the herd's own silent help, `herd.js:4-5`). | Four hens in the run. The fifth is still out. |
| 3. The missing hen | The run has four hens; one cluck, from somewhere. | Listen: a cluck from a direction (a call, section 4). She is on top of the hay-bale stack; hop up to her; she hops down toward the run, and the cat walks softly behind. | Mistimed hop: she just falls back, hops again. The hen never leaves the Farm. | Five hens home. Gaffer thumps his tail. Tomorrow's glimpse: Gaffer stands by the gate, ears up. |
| 4. The round-up | All five hens loose again (a gust at the gate): this is the pay-off, but the child does it alone. | Herd all five to the run with Gaffer sitting at the gate, *without* his bark as help unless she meows. | Same as day 2. If it takes over five minutes, the hens simply drift in by themselves; the pay-off comes whatever she does. | Gaffer lays his head on her paws and she is given the **Shepherd's Bell**. |

**Ever after.** Gaffer lies on the porch in the sun with his bell. If she sits beside him, he rests his head on her. The hens stay
in. Nothing else changes: it is a story that ends, as the Blackbirds' does, and it comes back only if she walks past.

**Mochi is on the Farm too.** The Hayloft keeps its own record, `mochi` (`save.js:22`), and the Farm's barn cats are borrowed by it
(`hook.js:91`). The place story speaks first and Mochi joins beside it (`hook.js:68-69`), so Mochi sits and watches a stage.

### B. The Moonflower (the Greenhouse, 4 days)

**The promise a child could say.** "A hedgehog is waiting for a flower that has never opened. I'm helping."

**The friend.** Teasel, a hedgehog. The Greenhouse already has one as a visitor, snuffling along the court bed (`src/world/greenhousenight.js:9`),
and a sleepy cat, a hummingbird and a snail (`greenhousecreatures.js:3-5`). Teasel *leads*: she snuffles ahead, stops, waits, and goes on.

**The problem.** A moonflower bud on the court bed has stayed shut all year, and Teasel waits beside it every day. The existing
night-blooming flower at dusk (`greenhousestory.js:9`) is a decoration that is not changed; the story's bud is its own prop, so no
hour of the day is needed.

| Day | What she sees first | The problem, with existing verbs | How it fails safely | Reward, and the next want |
|---|---|---|---|---|
| 1. Follow Teasel | Teasel curled by a dry bud; she rolls up and snuffles off. | Follow her down the court path; she stops each time the cat is more than about four metres behind, and waits. She leads to the bud. | Never lost: she waits as long as it takes. | The bud's leaves lift a little. Teasel sniffs the can on its hook (`greenhousecreatures.js:3-4`). |
| 2. Water | The small can, with a Twinkle. | Carry it to the bud. Walk softly and it all arrives; run and it sloshes, half is left (as rain makes a sheet slip, `third-arc-options.md:76`). Refill and again. | Half a can is half a can: the bud lifts either way, and a second trip finishes it. | The bud swells. Teasel looks up at the hanging baskets. |
| 3. Seed-fluffs | Three fluffs caught in the hanging baskets, each with a Twinkle. | Hop at the baskets to knock them down; Teasel rolls in each one. | A fluff that lands on a bench waits there. | The bud is plump and trembling. Tomorrow's glimpse: the lamp's glow near it. |
| 4. The bloom | Teasel sitting by the bud, quite still. | Sit beside Teasel and keep still for ten seconds (the Park's stillness rule, `park/rules.js:16-17`). | Moving only makes the bud close a little; sit again. | The flower opens with a soft chime; Teasel unrolls and gives her the **Moonflower Pin**. |

**Ever after.** The flower stays open with a faint glow, and Teasel naps by it. Sitting there gives the chime once. The Greenhouse
budgets its pooled points tightly (`greenhousecreatures.js:1-3`, "the pass is net zero"), so the story's props must be a few small
meshes in the story's own chunk, not in the area.

### C. Pocket and the Snow (Snowville, 5 days)

**The promise a child could say.** "A shy hare is hiding from everyone. Each day she hides somewhere new. Then it's my turn."

**The friend.** Pocket, a shy hare. Snowville already has a burrow in the fir wood where, if she stands still, the hare peeks out
(`src/world/snowvillefindsplan.js:14`; the peek is `src/world/snowvillecritters.js:30`, `:53`), a fox kit asleep by the brazier (`:32`), a
pond (`snowvilleplan.js:16`), a snowman (`:112`) and the Great Fir's foot (`:130`).

**The problem.** Pocket has never come out for anyone; she wants a friend and does not know how. The only way she knows is a game
(hide, and be found). The episode is that game, one new hiding place a day, and in the end the child hides.

| Day | What she sees first | The problem, with existing verbs | How it fails safely | Reward, and the next want |
|---|---|---|---|---|
| 1. The burrow | The fir wood's burrow. | Stand still beside it (the find's own rule, `snowvillefindsplan.js:14`); Pocket peeks, then bolts, leaving paw prints. | Moving: she stays down, then peeks again. | Prints lead off. A glimpse: ears above a drift by the pond. |
| 2. The pond | Prints in the snow. | Follow the prints to the pond's edge (`snowvilleplan.js:16`); find the ears over a drift; sit near; she stays a moment. | She hops off if she runs at her; no harm, she is found again at the same spot. | A scrap of her scarf-wool to take (a Twinkle). Next: ears by the snowman. |
| 3. The snowman | A pair of ears behind the snowman (`:112`). | The snowman's side is the hill's bank: hop up to the drift; she hops down and sits beside her. | A missed hop: try again. | Pocket lets her sit closer. A glimpse: the fox kit has woken and is watching. |
| 4. The fox kit | The kit sits by the brazier; Pocket hides well away. | Walk softly to Pocket; the kit follows at a distance, then sits; Pocket peeks at the kit. They stay a moment together. | Rush and the kit yaps once and sits; Pocket waits. Nothing chases anyone (the critters are decoration "none comes at her", `snowvillecritters.js:4`). | Pocket and the kit sit side by side. Tomorrow: Pocket hops off, but comes back and nudges the cat. |
| 5. Her turn | Pocket and the kit sit; nobody is hiding. | **The cat hides**: sit still at the Great Fir's foot (`snowvilleplan.js:130`) for ten seconds while Pocket and the kit look for her. | Moving: they find her sooner; same ending. | They find her; both pile on, and she is given the **Hare's Scarf**. |

**Ever after.** Pocket peeks out at the burrow on every walk, even with the cat not standing still. The kit sleeps by her.

**Save.** Snowville has **no story record id yet** (section 4). C is the one episode that needs the owner's yes.

## 4. How a stage is cued

The cue language (`2026-12-08-cue-language-design.md`) fixes one look per meaning. The engine is built (`src/placestory/cuestory.js:1-12`) and
a story hands it one object: `cue()` returns the step's `key`, `goal`, `caller`, `take` points and a `line`. Every stage above is described in
its marks, at the story level of help (`cue-language-design.md:34-43`):

| Mark | A. Gaffer | B. Teasel | C. Pocket |
|---|---|---|---|
| Twinkle on a thing to take (`:65`) | straw tufts; later nothing | the can; the fluffs | the scrap of scarf-wool |
| Call rings from the one who wants her (`:67`) | Gaffer's bark; the hen's cluck | none: Teasel is in view | Pocket's thump on the snow, when asked |
| Pillar over the goal (`:66`) | the gap; the run's gate | the bud | the hiding place, after 20 s (`:45`) |
| Paw trail (`:68`) | none | none | Pocket's own prints *are* the trail |
| Map pin while the step is open (`:69`) | the Farm | the Greenhouse | Snowville |
| One line from a character (`:43`) | Gaffer, on a second ask | Teasel | Pocket |
| Celebration (`:70`) | round, many-coloured | round | round (never gold stars) |

Asking is a meow (`:54`). Each stage's `cue()` supplies a `goal` (where the next thing is) and, for A and C, a `caller`. No toast.
Each stage is hand-checked by the cue's own test of the Blackbirds' Tree (`src/placestory/park/cue.js:1-8` is the shape to copy). Until `?cues=1`
is on for everyone (`cue-language-design.md:110`), the stages must still be playable with only the world: Gaffer's bark and Teasel's walk are
in-world signals and need no mark.

## 5. What is stored

The story record is one shape for every place (`src/placestory/save.js:1-12`): `{ step, done, flags, keeps, best, time, slot }`, no text.
A, B and C use it the way the Blackbirds do (`park/rules.js:1-9`). **No new key and no format change for A and B**: the ids `farm` and
`greenhouse` are already listed in `STORY_PLACE_IDS` (`save.js:22`) and no story is registered for them (`src/placestory/list.js:15-83`
has no row for either).

| Field | A. Gaffer (`farm`) | B. Teasel (`greenhouse`) | C. Pocket (`snowville`) |
|---|---|---|---|
| `step` | 1 gap plugged, 2 hens in, 3 the fifth home, 4 told | 1 led, 2 watered, 3 fluffs, 4 bloom | 1 burrow ... 5 told |
| `done` | 1 after day 4 | 1 after day 4 | 1 after day 5 |
| `flags` | bits 0 to 2: the three straw tufts; bits 3 to 6: a stage done cleanly | bits 0 to 2: the fluffs; bit 3 and up: stage done cleanly | bits 0 to 4: stage done cleanly; bit 5 the kit met |
| `keeps` | bit 0 the Shepherd's Bell | bit 0 the Moonflower Pin | bit 0 the Hare's Scarf |
| `slot[0]` | the day of the last stage | same | same |

A keepsake is a `wear` row in `list.js` (`list.js:9`, `:47`: `{ id, name, slot, bit }`), owned once its `keeps` bit is on (`save.js:57-59`,
"prizes, never sold"). **A wearable id is catalogue content**, and the rule says a new catalogue id is a format bump that "the test cannot
see, so it is on the author" (`docs/save-format.md:12`, `:18`; the log is `:45-53`). What the history shows: the Blackbirds' commit that added
the `blackbirdfeather` id (`ede7c023`) did not touch `src/saveformat.js` or `docs/save-format.md`, and `SAVE_FORMAT` is still 8
(`src/saveformat.js:10`). Whether that was an oversight or a decision I cannot tell from the repository. **That is a question for the owner,
before A is built**: if a wearable id needs a bump, then A and B also stop at the owner's yes (an accessory id), and the plan in section 7
builds them with the keepsake worn last, as a one-line follow-up, so the story itself is not held.

**C needs a new record id.** `cleanPlaceStories` keeps only the ids in `STORY_PLACE_IDS` (`save.js:45-48`), so `snowville` must be added to
that list. The Long Dry and Mochi each added a record id the same way (commits `a1bcaa36`, `4da473b0`) with no format bump, so there is a precedent;
but an older build would drop the record when it re-saves a local save, which is exactly what the bump rule is for (`save-format.md:12-18`).
**This is a save change: stop at the owner's yes.** If the owner says no, drop C or swap its place for another without a record id, such as
the Treehouse or the Jungle (`src/worldmap.js:66`, `:80`); the `lighthouse` record is Gull Rock's (`list.js:39-43`).

## 6. Delivery: free stories, and a pack that is held

**Recommendation: all three are free stories.** Reasons: the research's own rule is "nothing needed to finish the free game's stories"
and "no pay-to-win, no loot boxes" (`world-pack-ideas.md:289-292`); each episode's keepsake is a prize that is never sold (`save.js:58`);
and a story that is told once and ends has little to sell and a lot to lose from a lock on a place a child already visits. They
reach the child as the Blackbirds' Tree does: a start card on the first walk there, a journal line, a mark on the world map.

**A pack is an option, and it is HELD.** The research lists a bonus-episode pack as one of three price tiers (`:332`) and whether to sell
anything at all as the owner's open question (`:337`, flag 1, HELD; the same stance as `ride-pack-design.md:5`). This page proposes no
price, no real-money wording, no lock, no "ask a grown-up" mark. If the owner ever decides to sell, the only rules this page offers are
the research's: cosmetic or experience only, nothing that raises a stat or gives an edge (`:289`), no random reward, every item
shown before it is had. Both tiers deliver the same way, so nothing in the slices below has to change if the owner chooses a pack later.

**As a set.** One shelf in the journal: three books with their day pips and keepsake spots, shown in the first picture
(`tools/verify/bonus-episodes-shelf.html`). Rules for the set: no order (the child may start any), no timer, no pip that counts
down, no "missed a day". The journal already has a page per story (`list.js:55-66`); the shelf is the same row shape.

## 7. Order to build, and slices

**Gate: not before the Blackbirds' Tree passes its own test** (`next-arcs-design.md:192-197`: "keep going" if each child goes back
unprompted). This is the research's "after the arc system is proven" (`world-pack-ideas.md:324`). The Raft is still behind `?raft=1`
(`src/raftflag.js:1-3`, `features/editions.json:49`); the episodes do not wait for it.

**Order: A, then B, then C.** A first: it reuses a built rule (the herd), a place with no new look, and no save change. B second: calm,
small, but must stay inside the Greenhouse's point budget. C last: it needs the owner's yes and one new record id, and the place is a
seasonal draw.

**One episode per pull request, each behind its own switch** (the Raft's pattern: `src/raftflag.js`, `src/placestory/hook.js:21`,
and a line in `features/editions.json`, which `test/editions.test.js` requires):

| Slice | Contents | Switch | editions.json id | Effort | Main risk |
|---|---|---|---|---|---|
| 0 | Lift the day helpers (`dayStamp`, `daysSince`, the test-day switch) out of `park/rules.js` into one small shared file the three episodes also import | none | none | S | start-up size (a lazy import, not start-up) |
| A | Days 1 to 4, `src/placestory/farm/` (aim 15 kB, the Park's chunk size, `next-arcs-design.md:189`), a `list.js` row, `farm` in `storyRow`'s switch | `?roundup=1` | `bonus-roundup` | M | the hens' herd on a Farm with no colliders on fences (`farmparts.js:473-477`: "None has a collider") |
| B | Days 1 to 4, `src/placestory/greenhouse/` | `?moonflower=1` | `bonus-moonflower` | M | the Greenhouse's frame budget |
| C | Days 1 to 5, `src/placestory/snowville/`, and the owner's yes first | `?pocket=1` | `bonus-pocket` | M | a hare that must never hop into the pond or out of the map |
| Last | One flag, the shelf, the world-map marks, all three on for everyone once the owner has the pictures | | | S | none |

Each switch has its own forcing function like `setRaftForced`, a test switch for the day (as `?nestday=1`, `park/rules.js:27-29`) and,
per episode, a `*.contract.test.js` row, not a new test file (CLAUDE.md, "New beauty passes add rows"). **Start-up growth**: one 12-line
switch module and a row of data per episode, well under the 0.5 kB headroom; the story code is a lazy chunk (`list.js:1-4`).

**Words check.** Names (Gaffer, Teasel, Pocket) were searched for in `src/` and are not in the clan word lists; **Quill, Bramble, Hazel,
Clover, Biscuit, Maple, Juniper, Sorrel, Whin and Rook are** (`src/clanwords.js`) or are used already, so avoid them. The builder must
run `test/clanwords.test.js` against the strings, and use `placeName` for place names (`src/edition.js`).

**How to know each works** (the Blackbirds' protocol, `next-arcs-design.md:192-197`): "Take your cat to the Farm", then silence. Watch
whether the child follows the bark unprompted (A), follows Teasel without being told to (B), or laughs when Pocket is found (C). Next
day, away from the game: "What do you think Gaffer is doing?" *Keep going* if a child returns for the next stage unprompted; *stop* if
neither returns within a week, and finish that episode's first two days as a small story.

## 8. Decisions for the owner

1. **Which first.** I recommend A (no save change, a built rule). B is the better pick for a calmer child; C the one with the most fun.
2. **Free, not a pack.** The pack is HELD (section 6).
3. **C's new record id** is a save change: needs the owner's yes before any build (section 5).
4. **The keepsake ids** (section 5): if the Blackbirds' feather needed a format bump, then A and B do too, and the owner's yes covers them.
5. **Whether to wait for the Blackbirds' playtest**, or build A behind its switch meanwhile (the Mochi slice-2 gate, `next-arcs-design.md:218`,
   shows the same choice: build behind a flag, switch on after the watched plays).

## 9. Not carried

*A second Mochi season* is already in `next-arcs-design.md:16`. *A clan-world episode* is out of scope (clan words and territories are left
alone, `third-arc-options.md:28`). *Moon, Reef or Crystal Cave episodes* would need new ride or movement rules, which belong to a world
pack, not a story. *Episodes that need two cats* wait for the "needs two" work (`features/editions.json:55`).

## 10. The pictures

Two flat mock-ups, plain HTML with no script, under `tools/verify/` (their pictures are gitignored, `.gitignore:76-83`; the files are
named so as not to match `verify-*.html`, `.gitignore:23`):

- `tools/verify/bonus-episodes-shelf.html`: the journal shelf, three books with day pips and keepsake spots.
- `tools/verify/bonus-episodes-day.html`: one day of C (Snowville day 2) in three phone-shaped moments, using the cue marks.

They are flat drawings of what a child would see, not renders of the real places.
