# One paw sink worth wanting (design, owner decision needed)

Status: DECIDED by the owner on 2026-12-06 (see section 5); approach C is built in the pull request "Den cats' wishes and feasts", which supersedes PR #291 (design only). Original status: DESIGN ONLY, 2026-12-07. No code. Answers change 4 of the fun review ("One paw sink worth wanting"), still
"Not done" in the strategy review (`docs/game-strategy-review-2026-12.md:91`). Players: a girl of 11 who loves Warrior
Cats, and a boy of 9.

Anti-goals, for every option below: no real money, no ads, no loot boxes or random paid draws, nothing that punishes a
missed day, nothing that sets the siblings against each other. The old shop keeps its prices.

## 1. What is wrong today, with numbers

### What paws buy (measured from the live catalog, not estimated)

I loaded `CATALOG` from `src/progression.js`, `DEN_ITEMS` from `src/den.js` and `FIGHT_MOVES` from `src/fightmoves.js` in
Node and added up every price above zero.

| What | How many | Paws in all | Each |
|---|---|---|---|
| Things to wear (`BASE_ACCESSORIES`, `src/progression.js:346-373`) | 28 | 830 | 20 to 45 |
| Cats (`src/progression.js:433-443`) | 10 | 430 | 30 to 60 |
| Places with a price (13 of the 22 are free) | 9 | 1,050 | 50 to 200 |
| Den furniture (`src/den.js:24-39`) | 12 | 415 | 15 to 60 |
| Fight moves (`src/fightmoves.js:13-14`; also earned free by winning 3 and 6 fights) | 2 | 900 | 300, 600 |
| Cat slots 4 and 5 (`src/customcats.js:29`) | 1 | 30 | 30 |
| **Everything permanent** | | **3,655** | |
| Holiday shelves, December only (`src/foundwear/holidaywear.js:33-48`) | 10 | 300 | 25 to 35 |

The fun review's "about 2,650" left out the fight moves and the slots. 77 of the 115 things to wear have no price at all:
they are found, won or given.

### What paws come from (`src/discoveries.js:6-103`)

- **Three goals a walk**: 15 each, plus a 40 jackpot when all three are done. That is 85 a walk.
- **A place job** (now on for everyone: `JOBS_DEFAULT_ON = true`, `src/jobs/jobflag.js:4`): 60 each time, 80 the first time.
- **A story place's errand of the day**: 25. A place's six finds: 12 each, once ever.
- **The drip**: critters 5, pets 4, scenic spots 8, treasures 12, and many more.
- **Measured**: the fun review's bot earned 121 and 139 paws in two 150-second random walks at the Market, with no goals or jobs.

So a ten-minute walk with its goals and a job is about **300 to 500 paws**. A child who walks most days earns about
**2,000 to 3,500 paws a week**.

### What that adds up to

- The whole permanent shop is **8 to 12 good walks**: about one to two weeks.
- After that, paws do one thing: move the rank bar. The top rank needs 12,000 lifetime paws and gives nothing
  (`src/progression.js:306-316`).
- The home screen's "what next?" (`src/ui/nextthing.js:129-140`) offers the **cheapest** thing to wear she does not own.
  A 20-paw hat is the game's best idea for a child holding 2,350 paws.
- Since the review, jobs have **added** paws (60 a job) and nothing has been added to spend them on. Fun review change 2
  (co-walks pay both cats) would add more again.

The problem is not that prices are low. It is that **nothing costs more than one walk, and nothing grows**. A child
never saves up for anything, and a full purse means nothing.

### What already works and should stay

Finds, not purchases, are the rewards that carry weight: 39 found outfits, 78 golden mice, visit prizes, story prizes,
colony milestones (`src/colony.js:365-370`). Nothing below competes with them: every new thing is bought, never found,
and nothing found becomes buyable.

## 2. Three approaches

Each is sized against the income above. The aim is not to drain every paw. It is that a child with a full purse has
**something worth saving two or three walks for**, and that this stays true in week six.

### A. The Travelling Cart (a small shelf that changes each week)

**What a child sees.** On the home screen, a little cart with a striped awning parks beside the Dress up button on
Monday morning: "The Travelling Cart is here! 4 new things this week." Inside: four pieces, two to wear and two small den
pieces, each with a picture, a name and a price. She buys what she likes. Next Monday the cart has four different ones.

**Prices.** 60 to 150 paws, above the old shop's 20 to 45, because these are the fancier pieces: a patterned cloak, a
lantern on a pole, a hammock for the den. The old shop is not repriced.

**How often it refreshes.** Every Monday by the device's clock, the same way the holiday shelves read the calendar
(`src/holidays.js`, `shelfOpen`). A fixed, published cycle of 32 pieces in 8 weeks, in a set order. **Not random**: the
same week shows the same four pieces on every device, and the cart says what comes next week ("Next week: a
sailor hat"). After week 8 the cycle starts again, so **nothing is ever gone for good**. No countdown, no "last chance".

**Why the 9-year-old wants it.** Something new on the home screen every week, and things to wear that look bigger and
sillier than the shop's.

**Why the 11-year-old wants it.** Choosing which of four to save for, and a den piece or a look she can plan around.
Two or three pieces each week can be clan-looking (a feather wrap, a moss bed) in the family words.

**Sibling fairness.** The same four pieces for both, in the same week, with unlimited stock. Neither can "take the last
one". Each child pays from her own purse.

**Save change.** **No new key.** Wear goes into `unlocked.accessories` and den pieces into `den.owned`, the arrays that
exist. The new ids raise `SAVE_FORMAT` by one, as any new outfit does (`docs/save-format.md`), so an older build on the
other device keeps its hands off the cloud save until it updates.

**Size: M.** The engine is small (the season check, keyed by week instead of holiday). The cost is 32 new pieces
of art: the holiday shelf's 10 pieces were one build. About 6 kB of start-up for the catalog rows and their words (690.7
of 720 kB today), the meshes in a lazy chunk. The den pieces must pass the den's camera-wedge and walkability tests
(`test/den.test.js`), and the den has 12 spots for, then, 28 pieces: the extra ones are swapped in, not added.

**Honest weakness.** It drains about 400 paws a week against an income of 2,000 or more. Paws still pile up; it only
gives the pile a weekly use. And "changes each week" leans on the calendar, the softest form of "come back or miss
out", even with the cycle.

### B. Bigger den (rooms to save up for)

**What a child sees.** In the den, a door that was always shut has a sign: "The Loft. 600 🐾". When she has the paws
she opens it, walks up a ramp, and finds an empty room with six new spots. In the family words the three rooms are the
clan's own dens: the **Elders' Den**, the **Nursery** and the **Apprentices' Den**. In the everyday words: the
**Loft**, the **Sun Porch** and the **Playroom**. Each room has its own six bigger pieces (a hammock, a climbing wall, a
cat-sized boat bed), and tamed colony cats spread into the new rooms.

**Prices.** Rooms 600, 900 and 1,200, bought in order. Each room's pieces 80 to 200. About 4,700 paws in all: one to two
weeks of saving for a child who plays daily, three weeks or more for one who plays less.

**How often it refreshes.** It does not. It is a ladder: three big goals, one after another.

**Why the 9-year-old wants it.** A secret door that opens, a ramp to run up, a room that is his to fill. Saving 600 for
a door is a goal he can count down to.

**Why the 11-year-old wants it.** It is the camp from the books, room by room, filled with her clan's cats. This is the
strongest pull of the three for her.

**Sibling fairness.** Each child has her own den and her own rooms. Nothing is shared, so nothing is fought over. The
risk is only that the older child opens rooms first; the younger one sees that, not loses anything by it.

**Save change.** **Yes, small.** Rooms can be den items with no spot, so `den.owned` and `den.placed` keep their shape,
but `DEN_OWNED_MAX` (32, `src/progression.js:218`) is too small for 12 + 3 + 18 = 33 pieces and must rise. That is a
sanitizer change, so the owner says yes before it merges.

**Size: L.** Three rooms of geometry, doors, a ramp, the camera rules for each room, the flood-fill and wedge tests,
and 18 pieces of furniture. It is place-building, which the partial freeze in the strategy review asks to hold back,
and the new-arcs spec notes "The den is 16 by 16 metres and already full"
(`docs/superpowers/specs/2026-12-06-new-arcs-design.md:202-203`).

**Honest weakness.** Finite again: once the third room is full, the purse fills up as before. It lives in a room off a
menu.

### C. The den cats' wishes, and a feast (paws for the colony)

**What a child sees.** She goes into the den. Above Biscuit, one of the strays she tamed, floats a small thought
bubble with a sardine in it. She walks up: "Biscuit would love a sardine supper. 100 🐾" [Give it] [Not now]. She gives
it. Biscuit eats from a new blue bowl, purrs, and rolls over. The bowl stays at Biscuit's spot for good, with her name
on it, and some days the den news says "In the den: Biscuit is licking her bowl clean".

Each tamed cat has **three wishes**, one after another: something to eat, then something to play with, then
something to sleep on (a bowl, a toy mouse, a cushion). Its next wish appears **after the child's next walk**, so
wishes are paced by play, never by the clock. A wish never goes away, and a cat with no wish granted is never sad,
hungry or thin: it simply has a thought bubble.

**The feast.** When she has tamed 3, 6, 12 and (with her sibling) 24 cats, a feast is offered: "Hold a feast for your
clan? 600 🐾". Buy it, and that evening every den cat has a plate at its own spot (the cats do not walk:
`src/dencats.js` keeps each cat at its place, and so does this), a long string of lights goes up, and the feast's cloth
stays in the den. In the family words it is "a feast for the Clan"; in the everyday words "a party for the den cats".
Each feast is once.

**Prices.** Wishes 100, 200 and 300: one wish is about one walk's paws, the third about one good walk.
Feasts 300 (3 cats), 600 (6), 1,000 (12), 1,500 (24, a pair). A child alone with a full colony of 12 cats has
12 x 600 + 1,900 = **9,100 paws** to spend; a pair, about 16,000 between them. That is three to four weeks of daily play
on top of the shop.

**How often it refreshes.** It grows with the colony. Taming a cat takes six feeds, at most one a walk for each cat
(`TAME_FEEDS`, `src/colony.js:50`), so new wishes arrive at the speed of walking. That is the point: **paws earned on
walks pay for the cats tamed on walks**, and a new cat always brings three new things to save for.

**Why the 9-year-old wants it.** He sees the cat eat, purr and keep its present. It is concrete, it happens right away,
and the cheapest wish is in reach after any walk.

**Why the 11-year-old wants it.** It is caring for her clan: in the books the clan's cats are fed and looked after,
and a feast is a clan event. The colony is already the part of the game she has the most of herself in.

**Sibling fairness.** In a paired colony both children have the same tamed cats, and **each child grants wishes in her
own den** from her own purse. The same cat can be given its sardine supper by both, once each. No shared pot, no "I
paid more", no tally of who gave what. The colony's existing rules (one bar per cat, add-only, shy cats needing both
children) are untouched. A slower earner is never shut out: the first wish of every cat costs 100.

**Save change.** **Yes, small and additive.** One new key in the player's own save, for example
`denWishes: { Biscuit: 2 }` (wishes granted per cat, 0 to 3) and `feasts: 1` (the bitmask of feasts held). It rides the
existing JSON save: no SQL, no new server table, nothing on the colony server. The cat-login merge
(`src/catmerge.js`) keeps the larger number per cat. It follows `docs/save-format.md`: `SAVE_FORMAT` goes up by one, the
key gets a merge rule and a sentinel, and an older build on the other device writes nothing to the cloud until it
updates, so nothing is lost. Because it is a new save field, the owner says yes before it merges (CLAUDE.md, ask-first
item 1).

**Size: M.** The wish rules are pure and small (like `denMoment`, `src/colony.js:348`). The den overlay
(`src/ui/denshopview.js`) gets a wish card. Three kinds of keepsake (bowl, toy, cushion) in a few colours, drawn next to
each cat's spot, plus the feast's cloth, plates and lights: all in the den's lazy chunk, about 1 kB of start-up for the
words and the save rule. The home screen's "what next?" gains one rule above the cheapest hat: "Biscuit has a wish.
You have enough paws." The walk summary can say the same, which fixes the review's "no line about what to do next
time".

**Honest weakness.** A new player has no tamed cats for about six walks, so there are no wishes in week one. That is
fine: in week one the old shop is still full. The real gap is a child who never feeds strays: for her the wishes never
appear. The home line already points at feeding (rule 9).

## 3. Side by side

| | A. Travelling Cart | B. Bigger den | C. Wishes and feasts |
|---|---|---|---|
| Paws it can take | about 3,200 per 8-week cycle | about 4,700, once | about 9,100 alone, 16,000 as a pair, growing with the colony |
| Something worth saving for | 150 at most | yes (rooms 600 to 1,200) | yes (feasts 300 to 1,500) |
| Grows with play | no | no | yes, one cat at a time |
| Leans on the calendar | yes, weekly | no | no |
| The 11-year-old | some | strongest | strong |
| The 9-year-old | strong | strong | strong |
| Save change | no new key (a format bump) | yes (a cap) | yes (one additive key) |
| Size | M (32 pieces of art) | L (three rooms) | M |

## 4. Recommendation

**Build C, the den cats' wishes and feasts.** It is the only option that grows as the children play, so paws keep a
use in week six and week twelve without anyone shipping a new shop. It turns paws into caring for cats the children
tamed themselves, which is the clan fantasy the 11-year-old came for and a present the 9-year-old can watch being
opened. It needs no server change and no new place. It does not undercut finds: everything it gives is a thing for a
cat, never something to wear.

Do not reprice the old shop. Keep A on the shelf as a later, cheaper add-on if the children ask for "more new hats"
(it reuses the holiday code and needs no new save key). B is the best long-term home for the clan's dens, but it is
place-building and belongs with the Cat House arc (`2026-12-06-new-arcs-design.md` section 2.3), not here.

Before building, ask the children one thing: "If you could buy a present for one of your den cats, what would it be?"
Their answers decide the three kinds of wish.

## 5. Questions only the owner can answer

### Q1. Which approach? **DECIDED 2026-12-06: (d), C now, A then B.** C is built now; the Travelling Cart (A) and the bigger den (B) come later, not in the same pull request.

- (a) C, the den cats' wishes and feasts. **My pick.**
- (b) A, the Travelling Cart: no new save key, but it depends on the calendar and drains less.
- (c) B, bigger den: the strongest Warrior Cats pull, but L-sized place-building during the freeze.
- (d) C now and A later, when the children ask for new things to wear.

### Q2. In a paired colony, are wishes each child's own, or shared? **DECIDED 2026-12-06: (a), each child's own.** One new key in that child's save; nothing on the server.

- (a) **Each child's own.** Each of them grants every cat's wishes in her own den, from her own purse. One additive key
  in the player's save; nothing on the server. No chance of "you used up Biscuit's wish". **My pick.**
- (b) Shared. One set of wishes per cat for the pair; either child grants it and both see the bowl. More "together",
  but it needs a new table or column on the live colony server (a migration the owner applies), and one child can use up
  wishes the other was saving for.
- (c) Shared, with turns: each wish says whose turn it is. Fair on paper, but it is a rule a 9-year-old will argue
  about, and it needs the same server change as (b).

Either way, the new save key is a save-format change, so it needs the owner's yes before it merges.

## 6. As built (approach C, 2026-12-06)

- **Save key** `denWishes` = `{ granted: { <cat>: 0..3 }, at: { <cat>: walks }, feasts: [3, 6, 12, 24 subset] }` (`src/denwishes.js`). A cat's next wish is ready when
  it has none given yet, or the child's total walks are above `at` (the walk count when the last was given): paced by play, never by the clock.
- **Merge** (`src/catmerge.js`): per cat the larger count (a granted wish is never lost), `at` from the side that went further (the earlier on a tie),
  feasts a union. The paws merge as base + both changes, so a wish or feast both devices paid for since the base is given back once (`wishRefund`).
- **In the den**: a Wishes tab in the den shop (shown when a tame cat lives in the den), a thought bubble over a cat with a ready wish, the bowl, toy and
  cushion at the cat's own spot for good (`src/world/denwishdraw.js`), and after a feast a plate at every cat, strings of lights (one per feast) and a cloth.
- **Words**: every line is a phrase (`src/denwishwords.js`) said with the word set's own group word (the family's clan, the everyday set's crew).
- Not built: the home screen's "what next?" rule and the walk summary line (a follow-up).

