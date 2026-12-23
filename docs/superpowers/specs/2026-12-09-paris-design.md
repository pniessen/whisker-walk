# The Zinc Quays (a Paris-inspired river stop): design and honest verdict (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-paris`. Docs only: nothing in `src/`, `test/` or `features/` changes. The owner asked (2026-12-09) to consider Paris. Source idea: `docs/research/2026-12-08-world-landmarks-pack.md` section 2.9 (Distinct 2, Effort M, Value 3: "the Rooftops, Market and Fairground already cover most of this; low"), and it was **cut** from the first pack (`great-outdoors-adversarial-review.md:344`). Players: two children; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate to be measured. Pictures: `tools/verify/paris-mockups/*.png` (not in git; page `tools/verify/verify-paris-mockups.html`, drawn with `scripts/record-page.mjs`). They are flat 2D paintings that show composition and sizes, not the game's renderer or final art. Same format as `2026-12-09-great-wall-design.md` and `2026-12-09-dune-oasis-design.md`.

**Names and facts that are not mine to settle.** "The Zinc Quays", "Zinc" (the lead) and the id `paris` are working names. Real-world facts (zinc roofs, the booksellers' green boxes, the tower's 1889 world's fair) are **my recollection and the research's**, never checked this session: **verify each against a reliable source before it goes on a card.** French words (the lead's name) are read by a French speaker first. Legal remarks are not advice.

## 0. Verdict: **build with changes**, small, and not before Venice's first slices have proved the tour

**The honest scoring.** On its own, Paris is the weakest of the tour candidates: the research gave it Distinct 2 (`landmarks-pack.md:117`) and the adversarial review cut it. I checked that claim against the code and it is **half right**: the *rooftops* part is fully covered, the *river* part is not.

| What a "Paris" pitch promises | What exists today | Evidence |
|---|---|---|
| Rooftops, chimneys, leaps, pigeons | **Yes, a whole world**: 92 x 96 m, tiled levels, take-off glow, a pigeon, chimney nook | **[E]** `src/world/roofsplan.js` (`ROOFS_BOUNDS` minX -46..46, minZ -50..46), `roofsnook.js`, `roofsbirds.js` |
| A square with a baker, stalls, a fountain | **Yes**: Market Square 42 x 44 m, six missions, a baker | **[E]** `src/world/marketplan.js` ("THE SIZE": 42 x 44), `src/jobs/places/market.js` |
| A carousel | **Yes**: `merryGoRound` in the Fairground's ride kit, with boarding and a partner seat | **[E]** `src/world/fairrides.js:330` |
| A river with boats, a boat ride | The Docks (harbour, boats) and Venice (stop 1, water as streets) | **[E]** `src/world/docks.js`; `landmarks-pack.md` section 8 |
| **A river you walk beside, at two heights: a high quay with booksellers' boxes along the parapet, steps down to a towpath, a footbridge with lamps** | **Nothing.** The Docks are working piers; Venice is water *as* streets, boats as ground | **[E]** `grep -li bridge src/world` finds the Treehouse and Jungle rope and plank bridges; none is a stone river bridge, and there is no quay level and no parapet row |
| The Eiffel Tower seen across roofs, by day and plain at night | **Nothing** | **[E]** `grep -ri eiffel src` finds nothing |
| A bookstall "look inside" | **Nothing**; the nearest is the Market's find-at-a-point | **[E]** `src/world/marketfinds.js` |

So the **new** part is a *riverside walk at two heights, a row of boxes to hop along and look into, a footbridge, and a far tower*. The rest (roof chain, carousel, baker, pigeons, lamps) is reuse, and that is a strength for cost (about 9 weight, 10 days) and a weakness for "does it earn its place".

**The verdict: build with changes.**
1. **Make it small and calm**: 84 x 72 m (est.), four spots, three short jobs, a four-stage story. It is a **postcard stop**, not a flagship.
2. **Keep the roofs to one spot** (a 20 m zinc terrace), and **do not rebuild the Rooftops**: the zinc roof reuses its leap rules and nothing else.
3. **The ride is the borrowed carousel** and **there is no boat** (Venice owns boats). The cat does **not swim** here: the water is a plane behind a parapet and a rail. That removes the whole water-fall branch from the never-stuck test.
4. **Order**: after Venice V1 + V2 (the research's proof, `landmarks-pack.md:287`) and the Wall's prototype, **never first**. If the owner wants fewer worlds, see the cheaper cut below.
5. **The cheaper cut, if the owner says "not a whole world":** add a tower cut-out card and a row of green boxes to the Rooftops' skyline and the Market's quay-side edge as a **beauty pass** (about 1 day, no save, no new world). That keeps the one thing only Paris gives (the far tower over zinc roofs) for almost nothing. I rate this a fair alternative, and the choice is the owner's (decision D1).

**Do not build** if the owner would rather spend the weight on a world with a new *verb* (the Wall's beacon relay, the Terraces' climb): Paris adds **one small new verb** (look inside a box) and a new *shape of ground* (two-level quay), not a new way to move.

## 1. How it differs from the nearest places (and Venice)

| Nearest place | What it shares | Why the Quays are not a copy |
|---|---|---|
| **Rooftops** (92 x 96 m, tiled levels, "the street below is walled, never entered") | chimneys, pigeons, a leap chain, the lamp glow | Rooftops is **vertical and enclosed**: you live on the roofs and the ground is forbidden. The Quays are **horizontal and open**: the ground, the river and the sky are the place, and the zinc roof is one 3 m (est.) terrace you visit for the view. The roofs here are **zinc, grey-blue, mansard** (a steep lower slope and a shallow upper one), the Rooftops' are tile and brick. **[J]** |
| **Market Square** (42 x 44 m, stalls, missions, a baker) | a baker, awnings, cobbles, lanterns | The Market is **a crowded room**: the cat weaves between stalls and carts. The Quays are **a long open edge**: one line of boxes, a river view, trees. No cart, no missions, no "stall" economy. The bakery is a door and a loaf, not a stall. **[J]** |
| **Fairground** (rides, a carousel) | the carousel and its boarding | The Fair is **loud, bright, many rides**; here there is **one** carousel in a quiet garden, soft pink with round white lamps, and the ride is the *end* of the day, not the point. **[J]** |
| (also) **Docks** | the river edge, lamps | working piers, crates and a crane; here a stone quay, plane trees and books. |
| **Venice** (tour stop 1: water as streets, moving boats, tide, glass, Carnival) | a city, a bell/lamp finale, pigeons, a baker | Venice's ground *moves* and is *water*; the Quays' ground never moves and the water is scenery. Venice's story is a **silent bell** at a canal landing; ours is **scattered postcards** on a quay. Venice's mood is busy and warm; ours is **quiet golden hour**. Venice's ride is a boat; ours is a carousel. The two share *no* verb. **[J]** |

**What the child feels that is different:** the *long calm view across a river* (nothing else in the game is a wide, still place seen at the end of the day), *hopping along a row of green boxes and looking inside*, and *seeing the tower far away over zinc roofs and chimney pots*.

## 2. Layout: size, spots, paths, edges and horizon

**Size: 84 x 72 m (est.)**, bounds x -42..42, z -36..36 (x east, z south, north is -z). For scale **[E]**: the Rooftops are 92 x 96, the Market 42 x 44, the Moor 100 x 100. Picture: `plan.png` (the place from above, 960 x 540).

**Bands, north to south** (all heights are my starting figures (est.), to be tuned from pictures):

| z (m) | Band | Notes |
|---|---|---|
| -36 .. -14 | **North bank: the carousel garden** | gravel, 8 chestnut/plane trees, a fountain pond, the **carousel** (r about 3.2 m (est.)), the **cafe terrace** (6 round tables, 12 bistro chairs, an awning) |
| -14 .. -10 | north quay wall and parapet | a stone wall, never walked on |
| -10 .. +2 | **the River**, 12 m | a water plane (one shader quad); **not swum**: a parapet on the north bank, a rail along the towpath's edge; the footbridge crosses it |
| +2 .. +5 | **lower towpath**, 1.5 m below the quay (est.) | mooring rings, a moored barge as a prop (not ridden), two stair runs up (x -22 and x +11) |
| +5 .. +12 | **upper quay** | plane trees, **eight booksellers' boxes** on the parapet, lamps, benches |
| +12 .. +36 | **the town edge** | a little paved square (spawn, the balloon landing), the **bakery** (west), the **mansard block** (south, the edge): a zinc terrace at +3.0 m and a ridge at +5.4 m |

**The four spots worth walking to** (each 25 to 50 m from the next):
1. **The book quay**: eight green boxes along the parapet, stairs down to the towpath, plane trees. Where Zinc lives. *(picture `quay.png`)*
2. **The footbridge** at x +10: 26 m long, a shallow hump of 1.6 m (est.), four lamps, and a **mid-span look west** to the tower (the camera beat).
3. **The carousel garden and cafe terrace**: the ride, the end of the story. *(picture `carousel.png`)*
4. **The zinc roof**: a chain up from the bakery's bin, awning and balcony to the terrace, then dormer and ridge; chimney pots, iron rail, **the tower by day**. *(picture `roof.png`)*

**Paths.** A guide path for the first walk runs spawn -> the quay -> Zinc (white dots on the plan). Every rise in the roof chain is 0.8 to 1.5 m (bin 0.9, awning +1.0, terrace +1.1, dormer +1.2, ridge +1.2), under the 1.6 m a cat with no skills makes (the Rooftops' own rule, `roofsplan.js` header "every climb rises 0.8-1.5 m") **[E]**, so a cat with no skills can reach the ridge. The stairs, bridge and quay need no jump at all.

**Edges.** West: a lime-tree wall with the tower beyond; north: a hedge wall; east: a stone wall with a gate-shaped alcove (no door; a later "town gate" slot, not now); south: the mansard block's back. Every edge is a wall, a hedge or a parapet: **no one can walk out or fall in.**

**Horizon** (the draw budget's rule, `docs/VISUAL-PASS.md` section 0: meshes are the scarce thing, triangles nearly free): a **flat cut-out skyline** card ring in fog (about 8 buildings with zinc roofs, 6 triangles each), and **the tower as one cut-out card** (alpha-tested, not blended; about 40 triangles) in the west at an apparent 220 m (est.), in haze. By day it is a plain iron-brown outline. **Since 2026-12-22 (the owner) the card is only the far form until the real, explorable tower (section 4) loads as its own lazy stage; never both at once.**

## 3. What the cat does there

**Signature move: "look inside"** (a new, tiny verb). The booksellers' boxes have lids. The cat **hops onto a shut lid** (0.9 m, an ordinary hop) and walks the parapet along the row; standing by a box and pressing the action button **lifts the lid** (a one-shot hinge animation) and shows what is inside: books (colour spines), a postcard, sometimes a pigeon's feather. It is a **find at a point**, the pattern of `marketfinds.js` **[E]**, not a new interaction system, and it is how the story's postcards and job 2 work. No fail: a lid always opens.

**A move she already has: the roof chain.** The zinc terrace uses the Rooftops' take-off glow and leap rules, kept low and with an iron rail along the whole terrace (the Wall's height rule, `great-wall-design.md` section 5). **[E for the rules, J for the reuse]**

**The ride: the carousel** (borrowed, **no boat**): `merryGoRound` in `src/world/fairrides.js:330` already has boarding, two seats and a partner seat; the Quays repaint it (soft pink canopy, cream horses, **round white lamps, never gold stars**, per the cue rule) and place it. The cat stands by it, presses the action button and hops on; hop off at any time. **No new ride code.**

**Reuse table** (what each piece takes, and what is new):

| Piece | Reused from | New |
|---|---|---|
| Boarding the ride | `fairrides.js` `merryGoRound`, `src/game/rideleap.js` (the leap for a place's own rides) | paint only |
| Roof chain and leaps | `roofsplan.js` rules, `roofsglow.js` take-off glow | the zinc look, a terrace plan |
| Lamp lighting at dusk | Snowville's `showAt` "lights in turn" (and Light the Lights) | four bridge lamps (the Wall's relay uses the same show) |
| Pigeons | `roofsbirds.js` (they are friends; **no `hunt` job**) | none |
| Walk and stairs | the player and the Rooftops' stairs | the two-height quay |
| **Look inside a box** | `marketfinds.js` find-at-a-point | a lid hinge animation, 8 boxes |
| Water | the Docks' and Seaside's water plane | none (no swim) |

Also **not used**: the path rides (`pathride.js` `SPECS.boat`, which has stops, is Venice's water bus; the Viking boat's `session.fair` hook is the Fairground's). Both stay Venice's.

## 4. The tower: a rule and a picture (IP)

**The rule (research `landmarks-pack.md:117` and section 5 item 7):** the tower itself is old and free to draw; **its night lighting is claimed as a protected work in the EU (as the research recalls; a lawyer must confirm)**. So:
- **Day**: a plain lattice outline, iron colour, in haze (picture `roof.png`).
- **Night**: a **dark silhouette against the sky with no lights on it at all**, no sparkle, no flashing, no twinkle texture, no "show" (picture `night.png`). Steady, round lamps belong to **our** lamps and windows.
- **A test** (slice 1) reads the tower's material and the night code for any emissive map, any animated colour or any point light attached to it; the day/night code must give it **the same unlit dark material**.
- **It can be explored (the owner, 2026-12-22, changing this line; a playtester asked to explore it):** at the end of a long lawn west of the garden stands a real 3D iron tower (about 26 m across, 60 m tall). She walks between its legs, climbs a railed stair in one leg to the first platform (14 m), takes a cat-only way of beams to the second (28 m) and sits and looks at the town from the top. It is still never named in code, text or pictures ("the tower", "the iron tower"), and the night rule above still binds every part of it: no sparkle, glow, beam, emissive map or attached light. Plan: `src/world/paristowerplan.js`.
- **Other landmark claims:** no copy of a named modern building; the Quays are "inspired by", made-up place, the real name only on the postcard (research section 5 item 4); no logos, no flag.
- **Not sacred or burial sites** (research rule list at `landmarks-pack.md:189`): the Quays have none. A church would be a distant card only, never a playground; I plan none.

## 5. How a cat arrives (the tour's travel moment), and leaves

The tour frame (research section 4) is **Juniper's balloon**, a travelling post cat's patched balloon, the way in: a balloon marker on the world map, not a gate in the town. For this stop:
- **Arrival:** the balloon drifts in at golden hour over the zinc roofs and **touches down in the little square by the bakery**. The first-visit glimpse (the jobs' 3-second glimpse, `src/jobs/glimpse.js` **[E]**) runs **the tower in haze -> the river -> Zinc asleep in an open box lid**, ending on the first box. Venice's arrival is the water bus onto a landing; ours is **the balloon onto cobbles**, which is also what makes this stop feel like a *different* postcard.
- **Leaving:** the stamp is given at the carousel and the basket lifts from the garden. The **Postcard Album page** (derived from the story record: no extra field) shows the place picture, the stamp and one true fact (section 6, stage 4).
- **Not this doc's job:** the balloon, the map marker and the album belong to the tour's plumbing (research: about 6 days, once for all stops). If the tour is not built when this is, the stop is reachable by `?paris=1` only, as the Wall is.

## 6. The arc: "Zinc's Postcards", four stages (one a day), told alone

Shape per the research's stop template (arrive and meet the lead; the signature job; a small problem; a send-off and the stamp). **Stories run alone** (never in a room); **jobs** may be done together. Each step is child-sized (under about 90 s), the marks follow `2026-12-08-cue-language-design.md` (Twinkle = take, Pillar = go here at 20 s without progress for a story, Call rings = someone calls, one Map pin while a step is open, Celebration = round confetti never gold stars), and **meow is asking**.

| Stage | Name | The steps, in child words | Cues (the marks) | Beat |
|---|---|---|---|---|
| 1 | **The Quiet Boxes** | The balloon lands. Zinc is asleep in an open lid. *Walk over and say hello.* Zinc shows the first box: *look inside*. It is **empty**: the wind took the day's postcards. | Call rings from Zinc; Map pin on Zinc; a camera beat on the box on the first step; head turn at 10 s; Pillar at 20 s | Calm arrival, curious |
| 2 | **Postcards on the Wind** | Three postcards blew away: *one on the towpath* (down the steps), *one under a cafe table*, *one on the bridge's hump*. Take each, carry it back to the open box. | Twinkle on each postcard (one at a time); a Pillar to the box; Map pin on the current one | Small errands, a bit of running |
| 3 | **Bread to the Roof** | Zinc's friend on the zinc roof is hungry and cannot come down. *Take the long loaf from the bakery to the roof garden.* A short hop chain (bin, awning, terrace). At the top, **sit and look**: the tower, far and plain. The pigeons share the crumbs. | Twinkle on the loaf; Pillar to the chimney pot on the ridge; a camera beat to the tower when she sits | Climbing, then a quiet view |
| 4 | **Lamps and the Last Ride** | Dusk. *Cross the bridge and the four lamps light in turn as you pass* (the Snowville show, round lights, no stars). The tower stands **plain and dark**. *Zinc waits at the carousel*: a ride together, then the stamp. | Pillar along the bridge; Map pin at the carousel; Celebration (round confetti) | Joy, shared ending, the stamp |

**Postcard fact (verify first):** the tower was built for a world's fair in 1889 and was only meant to stand for a few decades (research `landmarks-pack.md:118`, recollection). One fact, one "look for this" ("find the tower from the zinc roof"), no quiz.

**What the younger child gets:** hopping the boxes, the roof chain, the lid opening, the carousel. **What the older child gets:** a quiet, beautiful end-of-day place to explore, a small story about a bookseller's cat, a postcard album page and a view.

## 7. The place jobs (3, after the story; in the game's own step kinds)

Kinds from `src/jobs/kinds.js` (`listen reach wade sneak carry follow lead hunt search repeat`) **[E]**. A job changes by day (the jobs' daily variation) and has a first-time bonus like the others.

| # | Job (kid words) | Steps (kinds) | Verbs | Needs two | Stat |
|---|---|---|---|---|---|
| P1 | **"Bread to the roof"** | `carry` the loaf from the bakery to the roof garden (the three-hop chain); `reach` the ridge; `listen` (sit and hear the pigeons) | carry, leap, sit | none | Agility |
| P2 | **"The right box"** | `search` the eight boxes for the one with the same coloured spine as the postcard in hand; `carry` it back | look inside, search | none | Senses |
| P3 | **"The long loaf"** | two cats lean on the bakery cart and **push** it along the quay to the cafe (needs-two *push*; `src/jobs/needstwo.js` has it as "both cats lean on a hay bale", the farm kitten's moment, which is the model); a single cat finds the cart already rolling on the second try (the `TWO_GIVE_UP` rule so no one is stuck) | push, carry | **push** (research 2.9 job 4) | Heart |

**Not used:** a pigeon-chase (Venice C3 is that), "light the lamps" as a job (it is the story's finale; Venice C5 is that), a `hunt` (pigeons are friends). **[J]** Three jobs, each one pass of about 2 minutes; the jobs file is `src/jobs/places/paris.js`, listed in `JOB_PLACES` and `PLACE_LOADERS` in slice 2.

## 8. The local lead: **Zinc**, the booksellers' cat

Our own invention. A grey-blue cat ("the colour of the roofs") with a white bib, a dusty ear and a small brass key on a red ribbon, who sleeps in the last box's open lid and **keeps the boxes' key** (picture `lead.png`). Gentle, a little dry; speaks in short lines; **never** hunts the pigeons. "Zinc" is also, as I recall, French slang for a bar counter: a small joke for a French speaker, and a **reason to have the name read by one** before use (the research's own rule, `landmarks-pack.md:26` and section 5 item 1). Helpers: **pigeons** (friends), a baker's cat on the bakery step (same rig, one colour), a pair of sparrows. **Animals only**; the cast avoids the question of costume and national stereotype (research section 5 item 8). If people are ever added (a bookseller, a baker): ordinary work clothes, no beret-and-stripes cliche, no accordion; owner's yes.

## 9. Triangle and mesh budget (against `test/budget.test.js` and `test/fixtures/area-budgets.json`)

**Rows for scale [E]** (meshes / casters / triangles): Seaside 85 / 45 / 34,900; Garden 330 / 220 / 16,000; Market 280 / 210 / 62,000; Farm 280 / 210 / 62,000; Roofs 450 / 380 / 70,000; Fair 250 / 180 / 80,000; Docks 600 / 500 / 90,000; Snowville 6 / 3 / 47,400. **Merged ("as the renderer sees it") rows**: Roofs 64 meshes / 34 casters; Market 156 / 36; Seaside 61 / 40 (`MERGED_AREAS` in `budget.test.js`).

**My plan (est.)** by part, triangles built:

| Part | Triangles (est.) |
|---|---|
| Ground, quays, stairs, parapets, towpath | 3,500 |
| Footbridge (arch deck, parapets, 4 lamps) | 2,800 |
| Mansard block (6 fronts, zinc roofs, 6 dormers, 24 chimney pots at about 60) | 9,000 |
| Cafe terrace (6 tables, 12 chairs at about 100, awning, planters) | 3,500 |
| Bakery and two shop fronts | 3,000 |
| Carousel (reused geometry, repainted) | 6,000 |
| Garden (18 trees at about 220, hedges, pond, 10 park chairs) | 6,600 |
| Eight booksellers' boxes (lids separate) | 1,500 |
| Street lamps (14 at about 150) | 2,100 |
| Far cards (skyline ring, tower cut-out), moored barge, pigeons (5) | 1,500 |
| **Built total** | **about 39,500; about 44,000 with the +12% ruling the budget file uses** |

**Proposed new rows for slice 1 to measure, then record** (the Moon's row format, `scripts/recordbudgets.mjs`): area ceiling **meshes 240, casters 180, triangles 52,000**, and a merged ceiling of about **90 meshes / 45 casters** (expected measured 80 / 40: between Roofs' 61 / 31 and Market's 139 / 32, **to be measured**). That sits between Seaside's and the Market's rows: a *smaller* triangle row than either the Rooftops (70,000) or the Fairground (80,000). The iPad 7 is **graphics-bound** (`whisker-walk-perf-cpu` memory): so **one PointLight at most** (a bridge lamp), a **cap on casters**, the tower and skyline as **cut-out** cards (alpha-tested, never blended), the river a **single quad with one shader**, no reflection pass, no haze layer beyond the card fog. **Chairs, boxes and lamps are merged by material**, the draw-call rule of `VISUAL-PASS.md` section 0 (the scene is draw-call bound, not triangle bound: 7.3k triangles was half a percent of what a phone GPU chews).

## 10. Start-up cost (lazy: it is a world)

- **Start-up growth: 0 kB.** The recorded start-up is **625.93 kB** with 0.5 slack (`test/fixtures/startup-kb.json` **[E]**); the 720 kB ceiling is untouched. Everything is a **lazy chunk** reached by an `AREA_LOADERS` line (`src/world/areas.js`), so nothing joins the first download. The flag module (`src/parisflag.js`, a copy of the Moon's) and one boot-prefetch line are well under 0.1 kB gzip.
- **The chunk (est.):** plan and parts 5 kB, quay and roofs 3, bridge and lamps 2, life 3, jobs 3, words 1.5 and the story 2: **about 19 kB gzip**, far under `AREA_GZIP_CEILING_KB` 110 (`scripts/buildjson.mjs:54` **[E]**). **Not a staged world** (`budget: "area"`).

## 11. The manifest row and the editions line (drafts, **not added by this PR**)

`features/worlds.json` (rows sorted by `id`; the full steps are `docs/new-world.md`; slice 1 adds it and the test names each missing table line):

```json
{
  "budget": "area",
  "flag": "paris",
  "gate": null,
  "id": "paris",
  "jobs": null,
  "map": null,
  "modules": ["src/world/paris.js"],
  "nameKey": null,
  "region": "other",
  "storyPlace": false,
  "storyRecord": null,
  "walksKey": "paris"
}
```

At slice 1 the world has **no map circle, no gate and no catalogue row** (flag only, like the Wall), so `map`, `nameKey` and `gate` are null and each missing table line is a `KNOWN_GAPS` entry **with a written reason** in `test/worldmanifest.test.js` (a test-file edit that is slice 1's, never a weakened test). At slice 2 `jobs` becomes `"src/jobs/places/paris.js"`; at slice 3 `storyPlace` becomes true and `storyRecord` `"paris"`. `region`: `"other"` until the owner decides whether the tour gets its own region (D4).

`features/editions.json` (the line `test/editions.test.js` demands), modelled on `den-upstairs`:

```json
{"id":"place-paris","kind":"place","desc":"The Zinc Quays: a Paris-inspired river quay, booksellers' boxes, a footbridge, a zinc roof and a carousel","area":"paris","switches":["?paris"],"default":"off; ?paris=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started; flagged slice, no catalogue row"}
```

Generated by `scripts/newworld.mjs` once Hollow's PR merges; **until then slice 1 follows `docs/new-world.md` by hand** (the script is not in this checkout, `ls scripts/newworld.mjs` fails, 2026-12-09).

## 12. Save: what is needed, and what would be the owner's yes

The owner approved **in principle** (2026-12-09) new-world area ids, story records and the save keys for them. So:

| Change | Slice | Status |
|---|---|---|
| `defaultState().walks.paris` (`src/progsanitize.js`; without it the walk count becomes `NaN`, `docs/new-world.md`) | 3 (a flagged world that counts no walks, `countArea: false`, needs none in slices 1 and 2) | **approved in principle** |
| `STORY_PLACE_IDS` entry `paris` (`src/placestory/save.js:22`) and its story record | 3 | **approved in principle** |
| The Postcard Album page | 3 | **derived from the story record: no field** |
| A job id for the three jobs in the jobs part of the save (`src/jobs/jobsave.js`: "which job each place did last, how often each was done") | 2 | **[Not verified] whether the runner can run walk-scoped; if the sanitizer must change: save change: the owner's yes** |
| A found item or keepsake (a postcard collectable, Zinc's key ribbon as a collar, a den "book box") | not planned | **save change: the owner's yes** |
| The tour's balloon, stamps and album plumbing | the tour's, not this stop's | the tour doc's flags |

The format number moves by the one approved change (`docs/save-format.md`); **the flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical** in slices 1 and 2 (the place is reachable only by its flag), and slice 3 follows the owner's rule for approved save steps (the new keys entry is the previous one byte-for-byte plus the new keys; full suite green; the owner has the pictures; HQ re-records the flat-trace after a field-by-field check, never the builder).

## 13. Slice plan for lane L8 d) (each slice is one job, one pull request, behind `?paris=1`, ending with a picture sheet from the real renderer)

Weights: 1 = about a day, 2 = two days, 3 = three to four, 4 = a week (the scale of `great-wall-design.md` section 12). Total **9**, about the research's 10 days (M).

| Slice | What | Weight | Done when |
|---|---|---|---|
| **1. Layout** | From the world generator (`scripts/newworld.mjs`, else `docs/new-world.md` by hand): `paris.js` and `parisplan.js` (the pure plan), the ground heights and the two-level quay, stairs, the bridge hump, the mansard block and zinc terrace with its chain, the carousel placed (repainted, boardable), the boxes (shut lids), trees, lamps (not lit), the far cards and the **plain tower**; the flag, loader, entry-module, manifest row, `KNOWN_GAPS`, the editions line and the budget rows; the **never-stuck flood** (`test/helpers/flood.js`), the roof-chain rise test, the tower-is-unlit test, the budget measure. **No save.** | **4** | walkable end to end by address; a picture sheet (all six views of this doc, real renderer, desktop and 390 x 844); flood green |
| **2. Life** | The boxes' lids and "look inside"; pigeons, a baker's cat, the plane trees' sway; the four lamps' show (`showAt`) and dusk look; sound (river, a distant bell, no music cue of its own); the three jobs with the needs-two *push*; reduced motion; lite rung; the jobs-save check of section 12. **No new save** unless that check says so (then stop for the owner's yes) | **3** | the three jobs finish on keyboard, pad and phone; a film |
| **3. Story** | Zinc (name confirmed by a French speaker), the four stages and their cues and words in both word sets, the tour's arrival glimpse, the postcard (once the fact is sourced), the story record and `walks.paris` (approved in principle: merge after HQ's review, trap check, full run and pictures), the walk simulation of section 14 | **2** | a child can finish the story over four days; one iPhone run |

## 14. Test plan (pure Node, no browser; the model is the Wall's and Dune's)

1. **Never-stuck flood** from the spawn over the quay, the stairs, the bridge, the garden, the roof chain and the carousel's boarding spot: every free point reachable; every box, postcard spot, lamp, the loaf's drop, the cart and the carousel stop free and reachable; **the river is not reachable** (every cell north of the towpath rail is blocked).
2. **A seeded random-walk bot** (200 seeds, 300 s): always on a free spot, always able to reach the next step; the story and the jobs can be done in any order.
3. **The tower is unlit:** its material has no emissive map and no animated colour; no light is parented to it; the night code leaves it the same material as the day's. Since 2026-12-22 this covers the explorable 3D tower too: every mesh of its lazy stage (iron, stair, rails, platforms). (A test that would fail the owner's one rule.)
4. **Roof chain:** each rise is 0.8 to 1.5 m, and a no-skill cat reaches the ridge.
5. **Lamp show:** `showAt(k)` is finite for NaN, negative, huge and fractional `k`, monotone, reduced motion gives the end state (the Snowville tests are the model).
6. **Needs-two push:** with one cat the cart helps itself after `TWO_GIVE_UP`; with two the rule opens on both leaning.
7. **Gates:** `KNOWN_GAPS` reasons, the editions line, the budget rows, both word sets, `htmlsink` (no player text near HTML), typecheck, filesize, fnlength.
8. **Not covered by any test:** how calm it *looks*, whether the quay's two heights are understood on a phone, and whether the boxes read as a row to hop.

## 15. Attacks on this design, and answers

1. **"It is the Rooftops plus the Market plus the carousel."** Partly true, and the reason the research scored it 2 and the review cut it. *Answer:* what is new is the **river-walk at two heights** and **look inside a box** and the **far tower**; I keep the reused parts small on purpose (one 20 m terrace, one carousel, one baker's door) and the verdict is "build with changes", with the 1-day beauty-pass alternative offered in section 0. If the owner thinks the new part is not enough, he should not build the world.
2. **"A new world needs about a dozen hand tables."** True (`docs/new-world.md` lists them), and it is real cost. *Answer:* the generator (once merged) writes most; slice 1's weight 4 includes it; the world manifest test names any miss.
3. **"The ride is borrowed, so it is not exciting."** *Answer:* yes; the Quays are a *calm* stop and the ride is the **end** of the day, not the draw. A child who wants speed has the Fairground. The carousel stays.
4. **"The tower is a backdrop, so it is a promise the game does not keep."** *Answer (rewritten 2026-12-22, the owner's change):* the promise is now kept. The tower is still a view from the zinc roof and the bridge's middle, and it is also a place: a lawn walk to its foot, a railed stair, two platforms and a sit-and-look at the top (section 4). The night rule is unchanged.
5. **"Eiffel lights: you will get it wrong in a night mode."** *Answer:* the test of section 14.3 and the rule of section 4: the night tower is the same unlit material as by day, and **no code in this world has a tower-lights path at all**, so there is nothing to switch on by mistake.
6. **"Fun on the fifth visit?"** Honest: **low replay**, like every walk-scoped story. *Answer:* the jobs vary by day (which box, which postcard, which route); the pigeons and the dusk look change; the carousel is always a nice ride. This is the weak half of the stop, as in the Aurora and Dune docs. If the owner wants replay, the way is the tour's Postcard Album and the season (research section 20), not more content here.
7. **"The two-height quay is a stairs-and-camera problem on a phone."** *Answer:* stairs are plain walk, the quay is 7 m wide, the camera stays above; picture `phone.png` shows the view; slice 1's picture sheet includes the 390 x 844 shot, and the **iPhone run** at slice 3 is the real check.
8. **"Zinc/French: you will get the language wrong."** *Answer:* the only French is the lead's name; a French speaker reads it first (slice 3 waits). The in-game words are English; no accents or "French accent" speech (research section 5 item 1).
9. **"Why not people: a bookseller is the real Paris?"** *Answer:* the animals-only cast avoids a stereotype question; the Fen and Lake do the same. If the owner wants a person, an ordinary bookseller in work clothes.
10. **"A stop per month is a lot of builder time for the weakest one."** *Answer:* agreed; that is why it is **third or later** in the tour, weight 9, and why the cheaper cut exists.
11. **"Privacy and security."** No player text, no network, no HTML interpolation of anything typed, nothing stored but the approved keys. Nothing touches Supabase.
12. **"Did you verify?"** I read the research, the Wall and Dune docs, the cue language, `new-world.md`, `pathride.js`, `rideleap.js`, `kinds.js`, `roofsplan.js`, `marketplan.js`, the budget rows, `startup-kb.json` and `buildjson.mjs:54`. **Not verified:** every real-world fact (zinc roofs, the boxes, 1889), the lawyer's read on the tower lighting, whether `merryGoRound` can be re-placed and repainted without edits to the Fair's own code (slice 1 checks), whether the jobs runner can run walk-scoped (slice 2), `needstwo.js` *push* details (cited from the research), and `scripts/newworld.mjs` (not in this checkout). The mock-ups are flat paintings, not the renderer.

## 16. Decisions for the owner

- **D1.** Build the stop (recommended: **build with changes**, third or later in the tour), or take the **1-day cheaper cut** (tower card and boxes as a Rooftops/Market beauty pass), or drop.
- **D2.** The **animals-only** cast (recommended) or people.
- **D3.** The name: "The Zinc Quays" and "Zinc" are working names; a French speaker reads them.
- **D4.** Region for tour stops: `"other"` for now, or a new tour region (a `regions.js` addition).
- **D5.** A lawyer's read on the tower's night lighting before slice 3 ships (the design already never draws it).
- **D6.** Whether any keepsake or collectable is wanted (each is *save change: the owner's yes*).

## 17. The pictures (`tools/verify/paris-mockups/`, not in git)

1. `plan.png` the place from above, 84 x 72 m, the four spots, edges and the horizon.
2. `quay.png` the signature spot: the boxes along the parapet, one open lid, a cat on a lid.
3. `lead.png` Zinc.
4. `carousel.png` the ride moment: two cats aboard, round white lamps.
5. `roof.png` the zinc roof with the tower by day, plain.
6. `night.png` the tower at night: a dark silhouette, **no lights on it**.
7. `phone.png` the 390 x 844 phone view: job box 14 px and two lines, Map pin, Zinc with Call rings, thumbs clear.
