# Paw sink B: a bigger den (design, owner decisions)

Status: DESIGN ONLY, 2026-12-07. No game code. The third of the three paw sinks the owner ordered on 2026-12-06:
C, den cats' wishes (PR #303, built), then A, the Travelling Cart (built, not yet pushed), then B, this one. The
numbers on income and the shop come from the paw-sink design (PR #291, `docs/superpowers/specs/2026-12-07-paw-sink-design.md`).
Players: a girl of 11 who loves Warrior Cats, and a boy of 9.

Same anti-goals as #291: no real money, no random paid draws, no timers, nothing lost for a missed day, nothing that
sets the siblings against each other. The old shop keeps its prices.

## 1. Where things stand

- **Income.** A ten-minute walk with its goals and a job is about 300 to 500 paws; a child who walks most days earns
  about 2,000 to 3,500 a week. Most weeks the children will play less than daily, so plan on **1,000 to 2,000 a week**.
- **What C and A take.** Wishes cost 100 / 200 / 300 per tamed cat and feasts 300 to 1,500: they grow slowly, a cat at
  a time. The cart takes about 400 a week. Neither has a goal bigger than 1,500. Nothing yet is worth **weeks**.
- **The den today** (`src/den.js`, `src/world/den.js`): one room, 16 by 16 metres, full. 12 furniture spots
  (`DEN_SPOTS`), 12 more cat-only homes (`DEN_HOMES`, 24 in all), 12 pieces of furniture (15 to 60 paws), the camera
  wedge kept clear along the open south side, and a hidden cat flap to the Secret Garden in the west wall
  (`src/world/denflap.js`). The north wall has a **painted door** (`DEN_DOOR`, `src/world/dencosy.js:43`) that has
  never opened. Measured cost: 151 meshes and 86 shadow casters after merging (ceiling 185 / 110,
  `test/budget.test.js:479`), about 13,600 triangles.
- **The save** keeps the den as `den: { owned: [ids], placed: { spot: id } }`. `owned` is capped at 32
  (`DEN_OWNED_MAX`, `src/progression.js:218`); the merge takes the union of `owned` (`src/catmerge.js:291`).

So "bigger" cannot mean more in the same room. It means **new rooms behind that door**, built the way the Secret
Garden was: a small place of its own, loaded when she walks through, with its own budget.

## 2. What the den grows into: Upstairs

**What a child sees.** In the den, the painted door in the north wall now has a little brass sign: "Upstairs". She
walks into it (the same walk-on as the garden flap, `walkOn` with a `hopPlan`) and arrives on a **landing**: a short
hall with a window at the end, a runner on the floor, and **three doors**, each with a sign and a paw-jar painted on
it showing how full her purse is against the price ("620 / 1,000 🐾"). She can always go up and look; the doors open
only when she has bought them.

**The three rooms**, each about 10 by 10 metres, each with its own look, six furniture spots and two nap spots:

| Room | Family words (clan) | Everyday words | Its feel | Six pieces to buy |
|---|---|---|---|---|
| 1 | the Apprentices' Den | the Playroom | bright, toys, a low climbing frame | rope bridge, ball pit, climbing wall, tunnel maze, kicker fish, hanging mobile |
| 2 | the Nursery | the Sun Porch | warm, glass roof, plants, soft light | hammock, basking shelf, moss bed, wind chimes, lemon tree, sun cushion |
| 3 | the Elders' Den | the Loft | beams, a round window, stars | star telescope, story chair, quilt nest, old trunk, lantern string, rooftop perch |

The order is the owner's to pick (decision 3); the playroom first gives the 9-year-old the quickest climb, the elders'
den last makes the 11-year-old's favourite the big finish.

**Things to place.** Each room's six pieces go only on that room's six spots, through the den shop that already
exists (`src/ui/denshopview.js`), which gains the room's spots when she stands in it. **The cart's den pieces can go
in any room spot** too: that solves the cart's own problem ("the den has 12 spots for 28 pieces") instead of adding to it.

**The cats come too.** Each room has two nap spots. Tamed den cats take turns napping upstairs, chosen by a fixed
rule from the walk count (no save, no random draw), so the rooms feel lived-in and a child finds Biscuit asleep in her
new hammock. A cat's wishes and keepsakes stay at its home downstairs (PR #303 is untouched).

**Filled room.** When all six spots in a room hold a piece, the room is "finished": the den news says so once, and a
small framed picture of her cat appears on the landing beside that door. Nothing to buy, a thing to notice.

## 3. Prices: a ladder worth weeks, not a grind

| Step | Price | At 1,000 to 2,000 a week, with some spent on wishes and the cart |
|---|---|---|
| Room 1 | 800 | about one week; the first goal must arrive quickly |
| Room 1's six pieces | 80 to 160 (720 in all) | a piece every walk or two |
| Room 2 | 1,600 | about two weeks |
| Room 2's six pieces | 100 to 200 (900) | |
| Room 3 | 2,400 | about two to three weeks |
| Room 3's six pieces | 120 to 250 (1,080) | |
| **All of it** | **7,500** | six to ten weeks beside C and A |

Why this shape:
- **The first room is near.** 800 is two good walks for a daily player and about a week for a slower one; the
  9-year-old sees the door open before he loses interest.
- **Each room doubles the wait, not the walk.** Each step is one more week of the same play. No step needs anything new
  to be done: no grind, no extra goal.
- **The jar on the door.** The progress is shown where the goal is, not in a menu, and it only ever fills: buying a
  wish or a hat makes the jar drop, and that is the whole cost. No timer, no "come back tomorrow".
- **The pieces stay cheap enough to buy on the way.** Within a room, a piece is about one walk, so there is always
  something to buy that day while saving for the next door.
- **Rooms in order.** One door at a time keeps one obvious next goal. The other two doors are visible, with their
  prices, from the first day.

## 4. Three paw sinks, one rule each, no three shops

The risk is three places that all say "spend here". Each sink has one job and one home:

| | Where it lives | What it is for | How often something new |
|---|---|---|---|
| **Den wishes (C)** | in the den, on the cats | caring for your cats | a new wish after each walk, per cat |
| **The Travelling Cart (A)** | home screen, once a week | something new to wear or put down | Mondays |
| **Upstairs (B)** | the door in the den | the big goal you save for | three times, ever |

- **No new shop screen.** Rooms are bought at their own doors (a confirm card like the wish card); room pieces sit in
  the **den shop's** existing Furniture tab, under a heading for each room. The cart stays the cart.
- **The home screen's "what next?"** (`src/ui/nextthing.js`) gets one rule, below "a cat has a wish": when she has
  enough for the next door, "The Playroom door upstairs can open now". When she has not, nothing: the jar on the door
  does that job, so the home screen does not nag.
- **Order in the den.** The wish bubbles are on the cats, the door sign on the wall: they never sit on the same card.

## 5. Save change: no new key, but a changed sanitizer

Everything fits in the existing `den` record:

- **Rooms are den items with no spot.** Three ids appended to `DEN_ITEMS` (`room1`, `room2`, `room3`, each
  `{ name, price, room: true }`). Owning a room means its id is in `den.owned`. The den shop never offers a room for a spot.
- **Room pieces** are 18 more ids appended to `DEN_ITEMS` (append-only, as the file's header demands).
- **Room spots** are 18 new spot ids (`p1-a` ... `p3-f`) in a new list `DENROOM_SPOTS` beside `DEN_SPOTS`, and
  `sanitizeDen`'s known spot ids include them, so `den.placed` can name them. A piece placed in a room the save does
  not own is dropped by the sanitizer, the same way an unowned piece is today.
- **The cap.** `DEN_OWNED_MAX` must rise from 32 to **64**: 12 today + 3 rooms + 18 room pieces + the cart's den
  pieces (up to 16) is 49.

So **no new top-level key, and no new saveKeys entry** (`test/fixtures/save-keys.json` stays as it is; the next
format's entry would be the current one byte for byte). But it is still a save-format change:

1. `SAVE_FORMAT` goes up by one (new catalogue ids and a looser cap: `docs/save-format.md`), so an older build on the
   other device stops pushing to the cloud instead of trimming `den.owned` back to 32 and losing pieces.
2. **A refund rule in the merge.** Paws merge as base plus both sides' changes, and `den.owned` is a union. If both
   devices bought Room 2 offline since the base, the child paid 1,600 twice and owns it once. Today that is at most a
   60-paw piece; for a room it matters. The fix copies the wishes' `wishRefund` (`src/catmerge.js` on #303): an id that
   both sides added since the base is given back once, at its catalogue price.
3. A sentinel in `test/savekeys.test.js` for a room id and a room spot, as for any new shape.

If the Travelling Cart lands first and already raised the cap, this only adds its own ids; whichever lands second
re-checks the number. Because it changes the sanitizer, **the owner says yes before it merges** (CLAUDE.md, ask-first 1).

## 6. Cost in triangles and draws

Upstairs is a new lazy area (`src/world/upstairs.js`, registered in `src/world/areas.js` like `garden`), so the den's
own row barely moves and only one place is in memory at a time.

| What | Meshes after merging | Shadow casters | Triangles | Notes |
|---|---|---|---|---|
| Den: the door opens, the sign | +2 (151 to 153 of 185) | +1 (87 of 110) | +about 150 | the door is already drawn; the sign and a hinge glow |
| Landing shell (hall, runner, three doors, jars) | 6 | 2 | about 2,500 | one vertex-coloured mesh per material, as `dencosy.js` does (four draws) |
| Each room's shell | 5 | 2 | about 2,500 | same builder, three colourways |
| Each room's six pieces, all placed | 12 to 20 | 8 to 12 | about 3,000 to 5,000 | built like the den's pieces, merged |
| Nap cats (two a room) | 2 to 6 | 2 to 6 | | the existing den-cat meshes |
| **Upstairs, all three rooms full** | **about 95** | **about 55** | **about 30,000** | proposed budget row: 110 meshes / 65 casters, under the den's 185 / 110 and far under the 70,000 triangle row |

The whole upstairs is one scene (landing plus three rooms side by side behind it), because three rooms at about 30
draws each are still cheaper than the den, and one hop is simpler than four. A locked room is drawn as a closed door
only, so a new player's Upstairs is the landing: about 10 draws. Start-up: about 1 kB (the catalogue rows, the words,
the door's hop plan); everything else is in the lazy chunk. Room layouts must pass the same tests as the den: the
camera wedge at the arrival point, every spot clear of every other by 2 m, and the flood-fill with the widest piece in
every spot (`test/den.test.js`'s checks, run on the new spots).

## 7. First slice: 1 to 2 days, behind a flag

**Flag.** `?upstairs=1` turns it on, `?upstairs=0` off; `UPSTAIRS_DEFAULT_ON = false` in a tiny `src/upstairsflag.js`,
read at call time, the same shape as `src/jobs/jobflag.js`. With it off the painted door stays painted and nothing
upstairs is reachable or sold. **The save change lands with the slice** (rooms and spots must be saved to be bought),
so the slice waits for the owner's yes on decision 2 before it merges, even though the flag is off.

**In the slice:**
1. The door in the den opens (with the flag on) and walks her up; a door back down on the landing.
2. The landing, with three doors, their signs and paw-jars. Room 1 opens; rooms 2 and 3 show their price and stay shut.
3. Room 1's shell and **three** of its six pieces, placed through the den shop on its six spots.
4. The save: three room ids, Room 1's pieces and spots, the cap raised, `SAVE_FORMAT` + 1, the merge refund, sentinels.
5. Tests: the sanitizer keeps room ids and spots and drops a piece placed in an unowned room; the refund; the budget
   row; the wedge and flood-fill on Room 1's spots; the flag off leaves the den exactly as today.
6. A picture page under `tools/verify/` (not committed) for the owner: the landing and Room 1, at phone size.

**Not in the slice:** rooms 2 and 3, the other three pieces, nap cats, the "finished" frame, the home-screen line.

**Done when** the gates in CLAUDE.md are green, the den's row and start-up figure have not moved with the flag off,
and the children have walked up once (the owner's look).

## 8. Honest weaknesses

- **It is place-building**, which the strategy review's freeze holds back. The slice keeps it small: one shell
  builder reused four times, no new outdoor place, no weather, no strays.
- **It is finite.** After about ten weeks the third room is full and the purse fills again. C keeps growing with the
  colony and A keeps turning, so B does not have to be the forever sink; it is the big goal.
- **It lives off a menu-like room**, not on the walk. The jar on the door and the cats napping upstairs are the pull back.
- **The order of the siblings.** The older child will open doors first; the younger sees it but loses nothing. Each
  child's rooms are in that child's own save; nothing upstairs is shared in a paired colony.

## 9. Decisions for the owner

1. **Is a save change acceptable here?** (a) yes, in the existing `den` record: room and piece ids, room spots, the cap
   to 64, the format bump and the merge refund, no new key (**my pick**); (b) a new top-level key `denRooms` instead,
   which keeps `den` untouched but adds a key, a merge rule and a saveKeys entry for no gain; (c) no save change at all,
   which means no rooms (do not build B).
2. **The price ladder.** (a) 800 / 1,600 / 2,400 for the rooms and 80 to 250 a piece, about 7,500 in all (**my pick**);
   (b) #291's first guess, 600 / 900 / 1,200 (about one week in all: too quick next to the income); (c) 1,000 / 2,000 /
   3,000 (better for a daily player, long for a weekend one).
3. **Which room first?** (a) the Playroom / Apprentices' Den, then the Sun Porch / Nursery, then the Loft / Elders' Den
   (**my pick**: the 9-year-old's room is the quickest, the 11-year-old's the big finish); (b) the Elders' Den first,
   for the Warrior Cats pull; (c) let the child choose which door to buy first (fairer, but three goals at once, and
   the prices then cannot climb).
4. **Ask the children first?** Before rooms 2 and 3 are built, ask them "If your den had a secret upstairs room, what
   would be in it?", and let their answers replace my lists of pieces (**my pick: yes**, after the slice ships, so they
   have seen the landing).
