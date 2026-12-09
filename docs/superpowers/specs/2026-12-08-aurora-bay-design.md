# Aurora Ice Bay: design and honest verdict (design only, 2026-12-08)

Lane E7 (future world planning), job `world-plan-aurora-bay`. Docs only: nothing in `src/` or `features/` changes. Source idea: `docs/research/2026-12-08-world-pack-ideas.md` section 10 (rank 10 of 10, "Distinct 2"). Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a spec this session (file named), **[J]** my judgment. Pictures: `tools/verify/aurora-mockups/*.png` (not in git; page `tools/verify/verify-aurora-mockups.html`). They are flat 2D paintings that show composition and sizes, not the game's renderer or final art.

## 1. Comparison with Snowville, and the verdict

The research says Aurora Bay is "distinct only in the penguin colony and the aurora". Checking the code, it is **less** distinct than that, because Snowville already ships most of the pitch:

| The pitch says | What exists today | Evidence |
|---|---|---|
| Northern lights | **Snowville already has an aurora**: a 60 s show of waving green, teal and violet ribbons (`auroraAt`, `auroraTint`), fired on a clear night every ~200 s | **[E]** `src/world/snowvillewonder.js:36-57`, `snowvillelight.js:221`. The Lighthouse has a rare one too (`lighthousedetail21.js`). |
| A frozen bay, ice, a pond | A frozen pond with ice disc, skate marks, ice sparkle at night, pairs of skates on the bank | **[E]** `snowvilleplan.js:16`, `snowvillebeauty.js:176`, `snowvilleweather.js:4` |
| A steerable ride you lean | The **sled run** (open path, 2.4-5.6 m/s, 1.5 m of lean either side) and the **ski slope** (S-turns, 6 gates, Finish flag). Both are **built**, not "planned": the budget row records rounds three (skis, stage b) and four (snowmobile, stage c) | **[E]** `snowvillesledlive.js`, `snowvilleskislive.js`, `snowvillemobilelive.js`, note in `test/fixtures/area-budgets.json` |
| Seals who play, a seal ride | Reef has two swimming seals and a "Ride the seal" ride | **[E]** `src/world/reefsealride.js` |
| Cosy, snowy, white, a small walk | Snowville: 80 x 72 m, snow, firs, cottages, "always bright" | **[E]** `SNOWVILLE_BOUNDS`, world-pack doc line 31 |

What is **actually new**: (1) penguins (no penguin anywhere in `src/`), (2) a belly-lying cat pose, (3) floes and a glowing ice cave, (4) a night-sky *mood* held on purpose rather than by the clock. Of those, only (1) and (2) are things a child would call "a new thing". Everything else is Snowville with a blue tint.

There is a second problem the research did not see: **Snowville is a day place**. The aurora fires only when `weather.night > 0.8`, about 20:00 to 05:00 on the walk's clock (**[E]** `snowvillelight.js:221`). A child who plays at 4 pm never sees the sky show that is the world's name. A stand-alone Aurora Bay would need its own always-dusk sky (the `moonsky.js` idea, section 5) to keep its promise.

### Three options

| | A. Build as its own world | **B. Fold the slide and the colony into Snowville as a small wing (recommended)** | C. Drop |
|---|---|---|---|
| What the child gets | A 12-day world (research estimate): a new place on the map, a gate, a price | A "Frozen Bay": the pond grows into a bay on Snowville's west shore, with a slide track, a penguin colony, a seal pup, a lookout and an ice cave | Nothing new |
| New tables | worlds.json row, 12 hand tables (`docs/new-world.md`), thumbnails, a story record (save change) | One lazy stage, one editions line, no manifest row | None |
| Triangle cost | A whole row, 25-40k [J] | about +1,100 in Snowville's row, 0 meshes, 0 casters, 0 draws | 0 |
| Distinctness | "2": shares a world with its nearest neighbour | Honest: it is a Snowville wing, sold as one | n/a |
| Risk | Competes with Snowville for the same child's winter slot; a ninth gate world in the "other" region | Snowville's row has about 2.6k triangles of headroom (1.2k with the holiday decor) | Loses the penguins, a genuinely loved animal for a 9-year-old |

**Recommendation: B, in a deliberately small form. Do not build Aurora Bay as its own world, and do not build the free-steering slide the research implies.** Reasons **[J, on the evidence above]**:

1. The sky, the ice, the ride and the seals exist. The only new nouns are the penguin and the belly-slide; those fit in a wing.
2. A world is bought for something a child cannot get elsewhere. A penguin colony and a belly-slide *are* that for a 9-year-old, but they do not need a 12-day, 12-table world.
3. The slide must be a **path ride** like the sled and the skis, not a new free-movement state. The research's own gliding row (idea 8, Skyreach) calls a free glide "the riskiest": a new movement state, a camera fix, a never-stuck test and a gamepad/phone control pass. On a path ride none of those is new (`pathride.js`, hop-off spots, never-stuck sweep all exist).
4. If the owner later wants a seasons-and-sky pack, Aurora can return as the "polar night" mood of a Snowville wing and cost nothing extra.

**Honest fallback:** if the owner dislikes a third Snowville ride (sled, skis, snowmobile, now a slide), option C is right, and the penguin colony alone (static, no ride) could be a one-day beauty pass. I would still build B: the slide's new pose is the part that also helps cat motion (section 2).

The rest of this doc pins option B so it is build-ready. Everything marked "if A" says what would change.

## 2. The slide verb: a new cat pose and its steering

**What it is.** Stand at the slide's start mark: "Slide down the ice". The cat dives onto her belly and glides along a packed groove (about 60 m, three wide bends, 3.4 m wide with low snow banks) by `src/world/pathride.js` with a new spec `slide`, beside `boat`, `cart`, `sled` (**[E]** `pathride.js:19-23`): open run, no bumpers, `vMin 4`, `vMax 9`, `laneHalf 1.7`, `latSpeed 4`. The stick leans her left and right inside the groove and nudges her speed within the two limits; it can never take her past them. The run always ends at the finish mark by the colony with a cheer ("Wheee!"), and the action button anywhere on the run is "Hop off" onto a precomputed free spot (a test floods each). Six gold gates (praise only, a soft chime), no timer, no score. Co-walk: `session.fair.riding = { id: 'snow-slide' }`, one rider at a time, the partner sees her flat on the ice. Picture: `track.png` (plan), `phone.png` (390 x 844 view).

**The pose (a new cat state, `belly`).** Four key frames (`pose.png`): stand, dive (weight forward, chest down), glide (body flat, fore legs stretched ahead, hind legs trailing, tail streaming behind, chin low), and a lean into a bend (body roll about +-0.3 rad). Today every ridden thing uses the sit pose (`'requestPet'`, **[E]** `snowvillesledlive.js:57`) and the jump uses `'pounce'` and `'land'` (**[E]** `docs/superpowers/specs/2026-12-07-cat-jump-design.md`, "two static poses"). So `belly` is the first lying ride pose.

**Why it is cheap and low-risk.** The cat is carried by a ride (`session.perched` on a seat record, as the sled does), so her body is drawn, not walked: nothing that bumps people or carries things reads her body during the slide **[E for the sled; verify the same holds for a lying pose in slice 1]**. That is exactly what the cat-gait design's round 2 had to unblock for ordinary walking (`2026-12-07-cat-gait-design.md`, items 3 to 5: "roll and yaw move the body's matrix that `playermove.js` bumps people with"); a ride sidesteps it.

**What the cat-motion lane must build first** (the dependency; I checked both specs):

1. **From the jump specs: the extended mid-air pose.** The jump design's rise/apex frames are "spine at full extension, forelegs reaching, hind legs trailing, tail streaming" (`2026-12-07-cat-jump-design.md`, table, rows "rise" and "apex"). `belly`'s glide frame is that pose laid flat with the chest low. Build it once in `src/cat/jumppose.js` (it already exists, 390 lines) as a named shape and the slide reuses it by rotating and lowering the torso. **Gate for slice 1: the jump round that lands the extended-body shape.**
2. **The lazy pose hook.** `animator.js:896` already loads `jumpPose` lazily (`let jumpPose = null`, set once loaded, so start-up gains nothing). `belly` needs the same hook for a second lazy pose module (`src/cat/bellypose.js`, ~2 kB gz), loaded with the Snowville Bay stage and never in the start-up bundle. `animator.js` must not gain lines (its line count is held), so the hook is one line there and the pose code lives in the new file.
3. **The anticipation crouch.** The jump design's take-off crouch ("hindquarters lowered, weight forward") is the dive-in frame. If the jump round has not built it, slice 1 uses a short fixed 0.25 s transition instead (render only).
4. **Not needed:** the gait's round-2 "bump reads the rest pose" unblock (a ride does not use it), the movement trials' runner (`2026-12-07-movement-skill-trials-design.md`; the slide is **not** a skill trial: no star gates it, no new skill, no `requires` on a crossing). Note the trials doc's rule that skills stay passive upgrades with no new buttons: the slide adds no button either (stick + the walk's one action button).

**If the owner wants the slide to be a skill later** (a "Glider" skill that lengthens the glide) that is a separate decision and would touch `src/skills.js` and the save; it is out of scope here.

## 3. The aurora sky

**Reuse, do not rebuild.** Snowville's aurora already exists (section 1). The Bay needs two small changes, both inside Snowville's lazy stage code:

1. **Hold it at the lookout.** A bench-sit at the lookout (the sit pose she already has) calls `wonder.trigger('aurora')` and holds it for 90 s instead of 60 s, when the weather allows. [J] Triggering on a quiet moment at a named spot is the guidance ladder of the movement-trials doc: want, then path, then help, no toast.
2. **Pink as well as green.** `auroraTint(h)` already runs green, teal, violet; add a rose end for the Bay's ribbons only (a three-number change in the Bay's own tint function).

**The sky-by-the-clock problem (an owner decision, D2).** `weather.night > 0.8` means a day-time child sees no aurora. Two answers:

- **D2a, recommended first:** the lookout *forces* a short polar-dusk: sitting there eases the sky to the night look for the 90 s show, then back. No change to the clock logic elsewhere. This is a local override in the wing's code (about 30 lines).
- **D2b, only if a permanent sky is wanted:** a camera-hung aurora sky in the style of `src/world/moonsky.js`: one `Points` of 700 stars (350 on the lite rung), a camera-hung quad, a seeded stream (`mulberry32`), no real light, `fog: false`, `depthWrite: false`, additive, and the whole thing in the place's own lazy chunk (`moonsky.js` header; `createMoonSky({ scene, tier, reducedMotion })`). What to take from it: **everything hangs on the camera so the sky stands still as she walks; the lite rung halves the points; reduced motion holds the sky still**. What not to take: Earth, the cloud disc, the binoculars painting (about 400 lines of Moon-specific art). Cost about +3 kB gz and one more draw, which Snowville's row has not got (draws 6 built, 8 with decor): **D2b needs the owner's yes to spend a draw**, so I do not recommend it.

Reduced motion: the aurora hangs still (the same as the Lighthouse one: **[E]** `lighthousedetail21.js:7`). Lite rung: the existing aurora is already pooled (`POOL.per`).

## 4. The arc (a penguin chick; the name is not Pebble)

"Pebble" is taken: it is the Lighthouse Point story's kitten (**[E]** `docs/story-host.md:53`, `docs/superpowers/specs/2026-11-22-lighthouse-design.md:322`). I grepped `src`, `docs` and `features` for **Fizz** and found no use, so the chick is **Fizz** (it is the sound she makes sliding on ice; short, gender-neutral in both word sets, no series word). A different name is fine: the only rule is "not Pebble, not any existing cat or person name (Tilly, Marlo, Mochi, Pia, Lumi, Mossy)".

**The story in one line.** Fizz is a chick who cannot slide yet; her whole colony slides in a line down the groove while she watches at the top. The cat slides first, slowly, and Fizz copies a little more each time, until at the end of a walk she slides last in the line. Picture: `colony.png`.

**Told in a walk, not saved.** Each walk Fizz begins timid. The cat's runs this walk (in memory only) decide what happens: run 1 the colony slides and Fizz stays put; run 2 Fizz shuffles to the lip; run 3 she slides a short way and tumbles softly; run 4 the whole colony slides in a line with Fizz last (a calm, kind moment with one chime and a puff of snow). Then it resets next walk. **No save key**: this is the cheapest honest version and it works because the aim is a reason to slide again, not a story that must be finished.

**Names and words.** Both word sets (the series switch): Fizz is the colony's chick in each; no "clan" or series words (a lint test, as the Snowville words use). One short line per beat, in the existing quiet-moment style, not a toast stream.

## 5. Four things to do

1. **Slide the ice track** (section 2). The core verb; 60 m; 6 gold gates give a soft chime each; "Hop off" anywhere.
2. **Teach Fizz to slide** (section 4): the in-walk four-run beat above, and the colony in a line. The kind, repeatable payoff (**[J]** "a reason to return").
3. **Bring a fish to the seal pup.** A fish sits on a floe by the finish; a one-hop carry along the floe edge (the shore-side line of floes, never a gap she can fall through; hop between floes is a one-step hop she already has) to the seal pup near the lookout, who flaps happily and gives her a puff of spray. Carry uses the mouth-carry she already has. **This is the one that repeats Snowville/Reef "carry X to Y"**: see attack 4; I keep it only because it is the pup's kindness, and it can be cut.
4. **Watch the aurora from the lookout** (section 3): sit at the lookout; the sky puts on its 90 s show. **No find hidden here**: sitting is the whole thing, a quiet spot, a rest. (The research also lists "find the glowing ice cave behind the colony"; it is kept as dressing and a once-per-walk glow to peek into, with **no saved find**, so the wing stays save-free. If the owner wants a collectable there, that is a save change: stop at "the owner's yes", section 9.)

## 6. Budgets (all lazy; Snowville's row stays inside its ceiling)

Facts **[E]** from the budget note in `test/fixtures/area-budgets.json`: Snowville's row is 6 meshes / 3 casters / **47,400 triangles**; built after rounds three and four is **44,826**, so the headroom is **2,574 triangles**, or about **1,174 with the 1,400 of holiday decor**. Draws are 6 built, 8 with decor (7 and 9 with the snowmobile's mesh). The snowmobile is the only ride that needed a mesh; the slide does not.

| Thing | Cost | How |
|---|---|---|
| Slide groove ribbon | 0 triangles | vertex colour on the ground, like the packed sled run |
| Track banks (low snow), gate stakes | about 350 triangles | merged paint bucket |
| 10 floes | about 300 triangles | flat discs in the merged bucket (24-30 triangles each) |
| Lookout (mound, rail, bench) | about 250 triangles | merged bucket |
| Ice cave arch | about 200 triangles | merged bucket |
| **Static total** | **about 1,100 triangles** (target under 1,100; fits inside the 1,174 even with holiday decor) | |
| Penguins (12 colony, 4 sliding), Fizz, the seal pup | **0 triangles, 0 meshes** | cells in the pooled `snowville:night` `Points` atlas that `snowvillefolk.js` already uses (cells `PERSON`, `BUST`, `DOT`, `RING`...): each penguin is one atlas cell, as the kids on the sled hill are (**[E]** `snowvillefolk.js:1-11`: "NET ZERO triangles, meshes and casters"). The belly-sliding penguin is one more cell. Two to three new cells (standing, lying, chick, pup) drawn into the same canvas atlas. |
| Meshes / casters / draws | **+0 / +0 / +0** | static joins the merged buckets; the cat's own body is not the place's count |

Chunks (all lazy, none at start-up): one new Snowville stage `snowvillebay` (a line in `STAGED_AREAS` in `scripts/buildjson.mjs`, stage ceiling 65 kB, the row's total ceiling 150), about **14 kB gz** in total: slide plan 3, slide parts 3, slide live (boarding, ride, hop-off, co-walk) 4, colony and Fizz's beats 2, words 1, `bellypose.js` 1.5 (the cat-motion lane's file, section 2). Snowville's stage b is 24.1 kB today. **Start-up growth: 0** (the hook in `animator.js` is one line already counted; target under the 0.5 kB the job allows; the 720 kB ceiling is not touched). Measure the stage total in slice 3 and record; if the stage total is over 150 kB, move the story beats to the existing `snowvillestory` stage.

Frame cost: 16 extra Points cells is negligible next to the existing pool; the ride adds the same per-frame work as the sled.

If A (own world): the Bay would be a `staged` row with its own 47,000-triangle-class ceiling, a gate world in `GATE_PLACES`, region `other` (now 5 members), a thumbnail and the tables in `docs/new-world.md`.

## 7. The manifest and editions lines (drafted; not added by this PR)

**Manifest: no row.** A wing adds no world: `features/worlds.json` is unchanged (`docs/new-world.md`: "one row per world", `test/worldmanifest.test.js` compares it to the world tables). The `snowville` row keeps `"modules": ["src/world/snowville.js"]`. The wing is a stage, so `STAGED_AREAS` (a hand table, `scripts/buildjson.mjs`) gets one line:

```js
['snowvillebay', 'bay', ['src/world/snowvillestagebay.js']], // the Frozen Bay: slide, colony, lookout (docs/superpowers/specs/2026-12-08-aurora-bay-design.md)
```

**Editions** (`features/editions.json`; a new feature needs its line or `test/editions.test.js` fails). Match the neighbouring line's shape:

```json
{"id":"snowville-bay","kind":"feature","desc":"Snowville: the Frozen Bay (belly-slide, penguin colony, lookout)","area":"snowville","switches":["?bay"],"default":"off until the owner has seen the pictures; then on","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started (a Swift edition would need the belly pose and the penguin cells)"}
```

(Also reword the `place-snowville` desc to mention the Bay once it ships.) A `?bay` switch needs `src/snowvillebayflag.js` and a line in `src/edition.js` per `docs/new-world.md` "What this test does not check". Board: the slide is stick + one button, and on Board the same as the sled run today **[verify in slice 3 on the Board build]**.

## 8. Save keys

**None.** The arc is walk-scoped (section 4), the gates and the carry are not saved, the finds are not new (no find, no found-outfit). `docs/save-format.md` is unchanged and the flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical. The "Bay seen" paws that other places grant once a day would reuse the existing once-a-day path (as the skis note proposes), which is not a new key; confirm in slice 2.

**Stop-at-owner's-yes list.** If the owner wants any of these, it is a save change and waits for him: a collectable find in the ice cave or for Fizz; a "Fizz remembers you" or "colony grows" persistent state; a Bay story record in `STORY_PLACE_IDS` (`src/placestory/save.js`); a skill ("Glider"). None is in this build plan.

## 9. Three-slice build plan (for L8 d)

Each slice is one pull request, behind `?bay` (default off), and each ends with a picture sheet for the owner. All three are small enough for a Sonnet builder (the repo's model-routing rule).

**Slice 1: the slide, with a stand-in pose (about 4 days).**
- Pure plan file `snowvillebayplan.js`: the groove's 60 m polyline, six gates, the start and finish marks, hop-off spots, the floes and the lookout. A never-stuck sweep over every point (as `snowvilleskis.test.js` does), clear of colliders and inside the bounds.
- `pathride.js` gains `SPECS.slide`; **its pure tests** (the ride always ends, the slowest speed under 14 s, speed stays in `[vMin, vMax]`, lean stays in `laneHalf`).
- Live file `snowvillebaylive.js`: boarding, ride, hop-off, cheer, words (both sets), co-walk record, reduced motion.
- Draws the ride with the sled's sit pose (a stand-in) so the verb can be played and judged before the new pose. Picture sheet from `tools/verify` (a new `verify-snowville-bay.html`).
- Gate: needs the jump round's extended-body shape *only if* it is already merged; otherwise slice 1 ships on the stand-in and slice 2 swaps.

**Slice 2: the belly pose and the stage (about 4 days).**
- `src/cat/bellypose.js` (4 frames, section 2), the one-line hook in `animator.js`, the dive transition, tests like `test/catgait.test.js` (leg/body numbers, no spinning, determinism, nothing a bump reads moves). Reduced motion: the pose holds the glide frame.
- The static drawing (banks, floes, lookout, cave arch) into the merged buckets, the row measured and `area-budgets.json` updated (lowered or equal; never raised without the owner), `STAGED_AREAS` line, the stage ceiling check.
- The editions line and `src/snowvillebayflag.js`.

**Slice 3: the colony, Fizz, the pup and the aurora hold (about 3 days).**
- New atlas cells (penguin standing, lying, chick, pup) in the pooled Points; the colony's idle life and the sliding line; Fizz's four-run beat; the pup's fish.
- The lookout: sit to hold the aurora 90 s (rose tint), D2a's polar-dusk override.
- Words lint, never-stuck, co-walk (one cat on the slide, the partner sees her), gamepad pass (stick + A), phone check at 390 x 844, the budget row re-measured. Then the owner's picture review (and one iPhone run, as the skis).

Total about **11 days** of builder time, a little under the research's 12 for a whole world. The saving is not in time but in not creating a world.

## 10. Attacks (the Great Outdoors review's method: repetition, fun by visit, anti-goals, cost, co-walk) and answers

1. **"It is a fourth Snowville ride: sled, skis, snowmobile, now a slide."** [J] Fair, and the strongest attack. Answer: the slide is the ride with the most *felt* difference of the four (a lying cat, a long flat glide, a colony), and it shares `pathride.js`, so it is cheap. If the owner feels Snowville is "ride-full", choose C and keep only the penguins. I rate the repetition risk **medium**.
2. **"The aurora already exists; this is a reskin."** [E] True, and that is why the doc does not rebuild it (section 3). What is new is the *placement*: a place where the sky show is the point and a lookout where she can sit for it.
3. **"A child who plays by day never sees the aurora."** [E] `weather.night > 0.8`. Answer: D2a, the lookout's polar-dusk override. Without it, the pitch is false by day, so D2a is not optional for B.
4. **"The fish carry to the seal pup is a carry job again."** [E for the duplicates: `docks-sardine`, `seaside-lunch`, `pines-egg`, the Great Outdoors review section 2]. True. Keep it small and cuttable; the other three activities (slide, teach Fizz, sit at the lookout) are not carry/fetch. Fizz's four-run beat is the *question* the child answers ("how do I help someone learn?"), a different shape from "carry the small thing".
5. **"Fun on the fifth visit?"** [J] 1st visit: the slide is new, Fizz is a story. 5th visit: the slide is a toy (a loop with gates, no score, no timer). Honest answer: the slide's replay value is low because there is no mastery curve (the same finding the review made about "a different X by day"). Mitigations that stay save-free: the gold gates on a variable line each walk (a seeded hash picks which of two bends the groove takes, like the sled's variants) and the colony's line growing per walk. **This is the weakest half of the design**, and the reason I rate the wing "worth about a week, not a world".
6. **"A drop that looks like a fall conflicts with the anti-goals."** [E] The research's risk note for gliding applies to a downhill free glide. This is a flat-ice ride on a packed groove with banks: she cannot leave it, cannot fall, cannot be hurt, and "Hop off" is always there. A picture check (`bay.png`, `track.png`) must show banks and a visible rim, not a cliff.
7. **"A lying cat in a ride pose might look like she is hurt."** [J] A belly-down cat with a cheer ("Wheee!"), tail streaming and eyes open reads as play, not injury; the dive transition and the lean sell it. The pose is judged from `pose.png`-style sheets by the owner, who approves cat changes from before/after sheets, **before** slice 2 merges.
8. **"The `animator.js` line count is held and the pose is a cat change."** [E] The cat-gait design already solved this with `src/cat/gait.js` and a lazy `jumpPose` hook; `bellypose.js` is the same shape. The cat-motion lane owns it; this lane only asks for the order in section 2.
9. **"Snowville has about 1,200 triangles left with decor and the skis' goggles/other rounds may need them."** [E] Real: this wing would use almost all of it. Answer: the budget in section 6 is the bound, not the target; if a later Snowville pass needs the headroom the Bay loses banks first (cosmetic). Raising the row is the owner's call (D1), never silently.
10. **"Co-walk: two cats, one groove."** [E for the pattern] One rider at a time (`fair.riding`); the other cat waits at the start or sits at the lookout together (needs-two is off by default today, so it is not relied on). Board has no touch co-op yet (`docs/board/2026-12-05-board-native-plan.md`), so the slide must read well with one rider and a watcher. Not blocking.
11. **"Phones: a lying cat is small."** [J] Check `phone.png`: at 390 x 844 she is about a fifth of the width; the camera pulls out and up for the ride as the sled's does, and the groove is the same width as the sled's. One button, one stick; the same HUD as the sled. Judge from the picture.
12. **"Penguins as flat atlas cells look like paper next to the 3D people."** [J] Possible. The kids on the sled hill and the postman are already atlas cells in this world, so the look is consistent with Snowville; if the owner wants 3D penguins the cost is about 150 triangles each (a 12-bird colony is 1,800), which does not fit. That is the price of the wing; a real colony is a reason to choose A (a whole row) and the cost the research never counted.
13. **"Names and words in both sets."** [E] The series switch: Fizz and the colony use no series words; run the words lint as the other places do.
14. **"Privacy and security."** No player text, no network, no HTML interpolation, no new storage. Nothing here touches Supabase.
15. **"Did you verify the Snowville claims?"** The budget row, the aurora file and the ride files were read. **Not verified**: the exact stage-b/c/story chunk sizes of Snowville and whether their sum leaves room under the 150 kB total (slice 2 measures this), and whether `session.perched` also stops people-bumping for a lying pose (slice 1 checks it).

## 11. Decisions for the owner

- **D1.** Option B (a small wing, about 1,100 triangles, ~11 builder days) over A (a world) or C (drop). Default: B. If he wants A, the budget is not Snowville's and this doc must be redone as a world plan.
- **D2.** The lookout's polar-dusk override (D2a, recommended) or a permanent camera-hung aurora sky (D2b, +1 draw: needs the owner's yes).
- **D3.** Keep the "bring a fish to the seal pup" activity, or cut it as a carry-job repeat (attack 4). Default: keep, cuttable.
- **D4.** Whether a durable "colony remembers" or an ice-cave find is wanted. Default: no, which keeps the wing save-free. Yes means a save change, which waits for his yes.
- **D5.** The chick's name (Fizz proposed; not Pebble).
- **D6.** The order against the cat-motion lane: slice 1 may start on a stand-in pose; slice 2 should wait for the jump round's extended-body shape.
