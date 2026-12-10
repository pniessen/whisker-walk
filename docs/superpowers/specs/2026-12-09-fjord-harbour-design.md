# Fjord Harbour: a ferry-and-fish-racks world, and whether to build it (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-fjord-harbour`. Docs only: nothing in `src/`, `test/`, `features/` or `scripts/` changes. Source idea: `docs/research/2026-12-08-world-landmarks-pack.md:119` (### 2.10 Fjord and northern lights: a ferry along a fjord, a fishing village, the aurora; a village cat and a reindeer as leads; jobs: carry fish crates to the drying racks, the ferry ride, light the harbour lamps, needs-two row a boat together; Distinct 2, Effort M about 11 days, Value 3), ranked **10 of 10, "Low: overlaps Snowville"** (`landmarks-pack.md:147`). It is the last landmark candidate with no design. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a spec this session (file:line named), **[J]** my judgment, **(est.)** an estimate to be measured. Same format as `docs/superpowers/specs/2026-12-08-aurora-bay-design.md`, whose section 1 is the model for the verdict below.

Pictures (flat 2D paintings of composition and sizes, not the game's renderer or final art): `docs/superpowers/specs/img/fjord-harbour/verdict.png`, `layout.png`, `view.png`. The page that paints them is `tools/verify/fjord-mockups/fjord-mockups.html`, rendered with `scripts/record-page.mjs` and the headless shell.

**Building waits.** `test/fixtures/ops/lanes.md:6` lists "new worlds or places" under "never start these (owner)". This doc recommends **no** new world, so that line is not in the way of the recommended option, but nothing here is built until the owner says so. `lanes.md` has no weight numbers (six lines, no shares), so "weights" below are builder-days and the research's S/M/L bands, as the Andean doc did (`2026-12-09-andean-terraces-design.md:5`).

## 1. Comparison with Snowville, Aurora Ice Bay, the Docks (and Lighthouse Point), and the verdict

The research says the fjord overlaps Snowville. Checking the code, it overlaps **four** places, and the one it overlaps most is not Snowville but **Lighthouse Point**, which the research did not name. Every noun in the pitch is already somewhere a child can walk today:

| The pitch says | What exists today | Evidence |
|---|---|---|
| The aurora | **Snowville has one**: a 60 s show of green, teal and violet ribbons, fired on a clear night every ~200 s; **Lighthouse Point has a rare one too** (1 walk in 6, low over the north sea). Aurora Ice Bay (spec, not built) proposes a third, held at a lookout | **[E]** `src/world/snowvillewonder.js:38-39` (`WONDER`, `DUR.aurora 60`), `:49` (`auroraAt`); `src/world/snowvillelight.js:221` (`weather.night > 0.8`); `src/world/lighthousedetail21.js:5`; `aurora-bay-design.md:59` |
| A reindeer | **Snowville has one**: a rare visitor that walks the east treeline once a walk on some days, breathing little clouds | **[E]** `src/world/snowvillesmall.js:7`, `:29`, `:40` |
| A ferry | **Lighthouse Point has a far ferry**: it crosses the east sea on a slow loop, lit at dusk, with one soft horn; and **a postal boat** that comes into the strand on a rare walk | **[E]** `src/world/lighthousetide.js:8`, `:50` (`TD.ferryEvery 330`), `:68` (`ferryAt`); `lighthousedetail21.js:4` |
| A boat ride | **The Docks' own story has one**: the punt, which "glides straight across" the canal between two sets of steps; after the story "the punt is hers". The Crystal Cave has a boat ride on a closed path (`pathride.js` spec `boat`) | **[E]** `src/placestory/docks/index.js:2-4`, `:8`; `src/placestory/docks/layout.js:27-37` (`STEPS_X 28.3`, `PUNT.speed 1.4`); `src/placestory/docks/punt.js:1-4`; `src/world/pathride.js:21`; `src/world/crystalriverplan.js:2-3` |
| A village cat | **The Docks' story has an old cat by an upturned rowboat** at the east end of the quay, plus Old Salty on the crane | **[E]** `src/placestory/docks/layout.js:21-23` (`OLD`, `ROWBOAT`); `src/jobs/places/docksdata.js:7-10` |
| A fishing harbour: fish crates, a fish market, gulls | **The Docks**: the fish-market shed, the fishmonger, dripping fish crates, gulls on the bollards, moored coloured boats, two barges | **[E]** `src/jobs/places/docksdata.js:14-18` (`SHED`, `MONGER`, `SARDINE_CRATE`); `src/world/docksharbour.js:5-7`; `src/world/docks.js:379-383`, `:453-454` |
| Carry fish crates | **Docks job D1** is "carry a sardine from the fishmonger's crate up the crane to Old Salty" | **[E]** `src/jobs/places/docks.js:3`, `:37` |
| Drying racks | **Lighthouse Point has the keeper's drying rack** (silver fish, one smoked red one, two socks) and a second one hung with a net and two fish; the Jungle lodge has one too | **[E]** `src/world/lighthousestory.js:7`, `:79-87`; `src/world/lighthousebeauty.js:585`; `src/world/junglestageb.js:34` |
| Light the harbour lamps | **Lighthouse Point's story is the lamp**; Snowville's Lantern Night lights three lanterns in turn; the approved "Light the Lights" season lights each place's strings; the Lantern Canals plan has "Light the lamps" as job C5 | **[E]** `features/editions.json:12` ("Lighthouse Point (lamp, ...)"); `src/world/snowshow.js:2`; `docs/superpowers/specs/2026-12-03-light-the-lights-design.md:3`; `landmarks-pack.md:256` |
| Needs two: row a boat together | **Not built anywhere.** The needs-two moments are three kinds (`push`, `gate`, `calm`); none moves both cats. The Docks already has one (`docks-kitten`, a `gate`) | **[E]** `src/jobs/needstwo.js:12-17`, `:19-23` |
| A fjord: steep walls, deep water, a long thin view | Nothing of this shape. But at cat scale (80 m across, `snowvilleplan.js:12`) a fjord is a canal with cliffs, and cliffs a cat cannot climb are walls; the Gorge already owns "high rock" | **[J]** |

What is **actually new** after that check: (1) **rowing together** (a needs-two that carries both cats), (2) **fish racks as a thing to fill** rather than dressing, and (3) a **Norway-inspired look** (painted wooden houses, a steep wall of rock over still water). Of those, only (1) is something a child would call "a new thing to do"; (2) is a carry job with a new destination; (3) is a reskin of the Docks or Lighthouse with a different palette.

And there is a second problem, the same one the Aurora Bay doc found (`aurora-bay-design.md:19`): **an aurora world is a night world**, and both auroras in the game fire only at night by the clock (`snowvillelight.js:221`). A fjord world sold on "the northern lights" would either break its promise to a child who plays at 4 pm or need an always-dusk sky, which is the Docks' own trick (its sky is near-black on purpose, `src/world/docks.js:24`).

### Four options

| | A. Build Fjord Harbour as its own world | **B. Fold the racks into the Docks; hand "row together" to the Lantern Canals (recommended)** | C. Fold everything into the Lantern Canals | D. Do not build anything |
|---|---|---|---|---|
| What the child gets | An 11-day world (research estimate): a new map circle, a gate, a price | At the Docks, a fourth job: **"Mind the racks"**, fill the fishmonger's drying racks and keep the gulls off them (with a needs-two moment that already exists in kind). For the Canals, a written design of the `row` moment, built only with the Canals | The racks, a ferry, lamps and rowing, all in a world that is not built and whose build the owner holds (`lanes.md:6`) | Nothing new |
| New tables | worlds.json row, the hand tables of `docs/new-world.md`, a thumbnail, a story record (save change) | One job recipe, one `MOMENTS` row, one editions line, a `JOBS_KEY` bump. No manifest row | None now | None |
| Triangle cost | A whole row, 25-40k (est., the Aurora doc's figure for a world) | about 900 in the Docks' merged dressing, +0 meshes, +0 casters, +0 draws (est.) | n/a until the Canals | 0 |
| Distinct | "2": every noun exists (table above) | Honest: a Docks job, sold as one | The Canals already plan a water bus and lamps (`landmarks-pack.md:222`, `:256`): only the racks and rowing are added | n/a |
| Risk | Competes with Snowville, Lighthouse and the Docks for the same "cosy harbour at night" slot; a reindeer brings a Sámi-respect question for little gain (section 2) | A job whose step kinds are D1's, with the same fishmonger (attack 1) | Waits on an unstarted world, possibly for months | Loses rowing together, the one new idea |
| Builder days | about 11 + review | **about 4** (racks and job) **+ 0 now** for rowing (design only) | 0 now | 0 |

**Recommendation: B. Do not build the Fjord Harbour as a world. Fold its two ideas that are not already shipped into the places where they fit:**

1. **The drying racks go to the Old Docks**, as dressing on the quay *and* as a small fourth Docks job, "Mind the racks", whose verb is **guarding** (sneak up on the gulls that land on the racks; they flap off, unhurt), not only carrying. The Docks is the right home: it has the fishmonger, the crates, the gulls, the night and the canal **[E, table above]**; Lighthouse Point already has its rack, and Snowville has no sea.
2. **"Row a boat together" goes to the Lantern Canals' boat work**, as a written design for a fourth needs-two kind (`row`, section 4.4), built only when the Canals are. It is not built at the Docks, because the Docks' only rideable boat (the punt) belongs to the story, which runs alone (`landmarks-pack.md:246`: "stories never run in a room") and is "hers" only after the story (`src/placestory/docks/rules.js:9`, `FLAG.PUNT`), while the Docks' jobs do **not** wait for the story (`src/jobs/jobflag.js:48`: `docks` is not in `STORY_DONE_STEP`). Two cats in a room would see different punts. A Docks rowboat of its own would be a second boat ride across the same 7 m canal, a few metres from the punt's steps (`layout.js:27-29`: x 28.3 is "the one stretch free of the moored boats on BOTH banks").
3. **Drop the rest**, plainly: the ferry (Lighthouse's far ferry and the Docks' punt exist; the Canals plan a water bus), the harbour lamps (four lamp features exist or are approved), the aurora (two exist, a third is specified), the reindeer (Snowville has one), and the fjord itself (a palette, not a place to do things).

Reasons **[J, on the evidence above]**: a world is bought for something a child cannot get elsewhere; here that is one needs-two moment, and a needs-two moment is a job-sized thing, not a world-sized one. The racks are a pleasant picture and a fair job, but they are worth about four builder-days, not eleven.

**Honest fallback: D.** If the owner thinks the Docks already has enough jobs (three, `src/jobs/places/docks.js:2-5`) or that "Mind the racks" is still a carry job (attack 1), choose D for the job and keep only the racks as a one-day beauty pass on the Docks' beauty backlog (a row in its contract test, no switch, no job). I would still build B, narrowly: its step kinds are D1's (attack 1), but it turns D1 inside out (in D1 she sneaks *past* the fishmonger to take a sardine; here she guards *his* fish), which gives the Docks a small two-job story for free (4.3), and the `calm` needs-two kind it reuses is otherwise used once, in the Park (`needstwo.js:22`). It is a close call; D is a respectable answer.

The rest of this doc pins **option B** so it is build-ready. "If A" notes say what a world would change.

## 2. Respect: the Sámi note, and why the reindeer is dropped

The research's 2.10 says "see the Sámi note in section 5" (`landmarks-pack.md:121`). **Section 5 has no Sámi-specific note** (`landmarks-pack.md:185-195`: its rules are general: no caricature, no costume-party clothes, sacred things are not props, animals-only casts where possible). I apply those rules here and state them for the Sámi case, so the next reader does not have to:

- **No Sámi dress, symbols or sacred things as props.** No gákti (the traditional clothing) on any figure or in the shop, no drum or drum figures, no joik (the traditional song) as a game sound, no sacred stones or sites, no Sámi flag or its colours as decoration. (Words and their meanings: my recollection; **check with a Sámi reader before any of this goes into a doc a player sees**.)
- **Reindeer herding is a Sámi livelihood**, so a reindeer "with a herder" would bring the culture in by the back door. Option B has **no reindeer at all**: the Docks are a made-up canal town, and Snowville's rare reindeer (`snowvillesmall.js:7`) is a wild-looking animal with no herder, harness or bell-collar of a culture; it stays as it is.
- **If A were ever chosen**, the fjord village would be a made-up place with ordinary painted houses and an animals-only cast (rule 8, `landmarks-pack.md:194`); any Sámi content at all would wait for a Sámi reviewer, as the research asks for the Kyoto and Giza places.

Option B has no real-world culture in it: it is the Docks' fishmonger, gulls and racks. The one real-world fact is on the postcard (section 10), flagged.

## 3. Layout: where the racks go on the Docks

Facts **[E]**: the Docks are 76 x 80 m (`src/world/docks.js:420`, bounds x -38..38, z -40..40). The canal runs east-west at |z| <= 3.5 (`docks.js:59-60`, `:71`); the warehouse row is on the +z quay ("north" in `docks.js`), the night market, fish shed and crane yard on the -z quay. Two dry crossings (`docks.js:45-46`: the main bridge at x 0, the plank bridge at x -24). The fishmonger works at (9.6, -29.2) by the shed at (6.5, -23.5) (`docksdata.js:14-17`). Gulls stand at (8, 6.8), (-20, 7.2), (24, -6.8), (30, 12) (`docks.js:453-454`). The story's path starts at the supper plate on the -z quay (22.3, -10.9), crosses the main bridge, runs along the +z quay at z about 6 from x 6 to 31 and ends at the old cat's rowboat at (34.1, 7.9) (`src/placestory/docks/layout.js:7-12`, `:21-23`).

**The racks** (picture: `layout.png`, `view.png`):

- **Three A-frame racks in a row**, each about 2.4 m long and 1.3 m high (a cat stands under the rail; the fish hang at cat-head height), with a low collider per post (circles, as the Docks' crane legs have, `src/world/docks.js:353-354`), never a wall: a cat walks between and under them.
- **Where: the -z quay, east of the last market stall**, about x 25 to 34, z -12 to -18 (est.), by the barrel at (30.5, -14.5) (`src/world/docks.js:384-386`). Why there and not the warehouse side: the fishmonger, the crates and the shed are all on the -z quay, so the job never needs the bridge (no crossing, no canal); and the +z quay east of x 6 is the story's path and hiding cover (`layout.js:9-19`), which the racks must not crowd. The exact spot is **pinned by slice 1's plan test**, which keeps every post clear of: the colliders and perches (`docks.js` records), the canal footprint and its five-metre rule for perches (`docks.js:187-192`), the story's path and covers (`layout.js:9-19`), the three existing jobs' notice zones (`test/jobsnoticezones.test.js`), the rope coils (`docksharbour.js:25-29`) and the eight market stalls, each with a 1.2 m collider (`src/world/docks.js:118`, `:324-328`; the nearest is at (20.4, -9.6)), and the story's supper plate at (22.3, -10.9) (`layout.js:7`). If no spot fits there, the fallback is the +z quay west of the main bridge.
- **What is on them**: a few fish always (so they read as racks from far), and three empty hooks that the job fills. Fish are silver; one smoked red one is the Lighthouse's joke (`lighthousestory.js:7`) and is **not** repeated.
- **No collider on the canal side, nothing in the water** (`docks.js:240-242`, the canal rule). No perch on the racks (a perch would need a reach report and changes the Docks' climbing chains).

## 4. The four jobs from the pitch, and what B does with each

| Pitch job | B does | Why |
|---|---|---|
| 1. Carry fish crates to the drying racks | **Built, as "Mind the racks"** (4.1): carry is one step of three; the goal is guarding | The racks' reason to exist |
| 2. The ferry ride | **Not built.** The punt is the Docks' boat ride (story); a ferry is the Canals' water bus (`landmarks-pack.md:222`) | Exists |
| 3. Light the harbour lamps | **Not built.** The job's ending lights one lantern over the racks (a beat, not a job: 4.1 step 4) | Four lamp features exist |
| 4. Needs two: row a boat together | **Designed for the Canals** (4.4), not built here; the Docks job uses `calm` (4.2) | Section 1, item 2 |

### 4.1 "Mind the racks" (job id `docks-racks`, place job D4)

In the game's own step kinds (`src/jobs/recipe.js:8`: `listen, reach, sneak, follow, lead, carry, search, repeat, hunt, wade`). Every step is found by sight (`src/jobs/places/docks.js:6-7`, the Docks' rule):

1. **listen**: a squabble of gulls (sound is an extra; the sight is three gulls landing on the racks and tugging at a fish).
2. **sneak**: she creeps up on the racks; when she is close and low, the gulls flap off to the bollards, unhurt, with one indignant cry. A retry spot if she is seen (sneak is a retry kind, `recipe.js:10`); being seen only means the gulls hop to the next rack, never a fail.
3. **carry**, three times: the fishmonger (D1's figure, who never speaks: a nod) has a crate by the shed; she carries one fish at a time from it to an empty hook. The rack fills where she can see it.
4. **The ending**: the fishmonger lights the small lantern over the racks; the gulls settle on the bollards and watch; she gets a sprat (the Docks' own ending style, `src/jobs/places/docks.js:37`, `ending: 'docks-eats'`). One soft chime.

Stat tag: Senses (sneak) / Heart (the fishmonger). Variation by day (save-free): which rack the gulls raid, and which crate side the fish come from, from the walk's seeded choice as the other jobs do.

Repetition check against the three Docks jobs (`src/jobs/places/docks.js:2-5`): D1 carries a sardine **up the crane**, D2 follows a rat and carries a key **to the barge**, D3 carries a kitten **across the bridge**. D4 carries fish **to a rack on the same quay**. **But its step kinds are exactly D1's**: D1 is "listen, sneak, carry (pick up), carry (up the crane)" (`src/jobs/places/docks.js:3`), and its sneak is past this same fishmonger, whose chin-lift is the tell (`src/jobs/places/docksacts.js:272-275`). What differs is who she sneaks up on (gulls, not him) and why (to help him, not to take from him). Honest rating: **repetition medium-high** (attack 1).

### 4.2 Its needs-two moment (co-walk, `?needstwo=1`)

A `calm` moment (the kind that exists, `needstwo.js:15`, `:22`: "a stone each side of the fountain: with both taken, the spray over the feather drops"): **two marks, one at each end of the rack row**; with two cats on them for one second, the gulls give up and settle on the bollards, and step 2 ends for both. `MOMENTS` gains one row, `'docks-racks': { kind: 'calm', step: 2, hold: 1, marks: [...], at: {...} }`. Solo walks never see it; a friend who leaves, or 90 s, lets the job go on (`needstwo.js:4-5`, `:10`). No new kind, no new code path.

### 4.3 The arc hook

"**Making it up to the fishmonger.**" In D1 she sneaks a sardine from under his nose. In D4 the gulls are doing the same to his drying racks, and he cannot be at the shed and the racks at once, so the cat becomes the racks' guard and he lights the lantern for her. A child who has done both gets a tiny two-job story (thief, then friend) with no new character. The gulls have learned that the racks are a free supper; that is the premise. One line, told by the job's premise and finish (both word sets), **walk-scoped**: each walk the racks start with their three empty hooks. If the story has been told, the old cat watches from the +z quay (read-only of `state.placeStories.docks.step`, `src/placestory/docks/index.js:6-7`; nothing is written). That is the whole arc: no new character, no story record.

### 4.4 For the Lantern Canals: the `row` moment (design only, not built by B)

The one new idea from the fjord, written down so the Canals can pick it up (`landmarks-pack.md:252-256` already plans `gate`, `push` and `calm` moments for the Canals; this would be its fourth). Picture: none (the old `row.png` sketch was dropped with the Docks ferry; see section 15).

- **What:** a moored rowing boat with **two seat marks**; two different cats sitting on them for one second make the boat row itself along a fixed path (a `pathride.js` `boat` spec, `pathride.js:21`, with stops) to the next landing. Both cats ride; either cat, either seat (`needstwo.js:3-4`).
- **What is new:** (1) a fourth kind in the `Moment` type (`needstwo.js:17`), (2) **two riders on one ride**: every ride today has one seat and sets `session.fair.riding` for one cat (`src/world/snowvillesledlive.js:10`, `:126`), (3) seat marks closer than `TWO_RADIUS` allows: two seats about 1.6 m apart would overlap with 0.9 m marks (`needstwo.js:8`), so `row` needs its own radius (about 0.6 m) or a longer boat.
- **Never stuck:** solo walks never see it; a friend who leaves, or 90 s, and the boat rows with one cat (or the landing's bridge is the way). "Hop off" anywhere, as every path ride. A ride that ends for any reason sets both cats on the landing's dry spot, as the punt does (`punt.js:4`).
- **Cost (est.):** 2-3 builder-days on top of the Canals' own boat ride (V2 in `landmarks-pack.md:276`), most of it the two-rider co-walk test.

## 5. The lead: no new character

The pitch's "village cat" is the Docks' **fishmonger** for the job (a figure the Docks already draws for D1, `docksdata.js:16-17`), and, after the story, the old cat as a watcher. **No reindeer** (section 2). No new name is needed, so no name check; if the owner wants a named cat for the racks, it must not be any existing name (Old Salty, the old cat, Tilly, Marlo, Mochi, Pia, Lumi, Mossy, Fizz, Baffo, Pebble) and must be checked with a grep of `src`, `docs` and `features` first.

## 6. The switch, the editions line, the manifest (drafts; not added by this PR)

**Switch: `?racks=1`, not `?fjord=1`.** The brief asked for a `?fjord=1` switch; under option B nothing fjord-shaped ships, and a `fjord` flag that turns on a Docks job would mislead the next reader. `src/docksracksflag.js`, the same shape as `src/jungleflag.js:1-5` (`racksOn()`, `setRacks()`): default **off** for the first PRs (`?racks=1` turns it on), and the release pass flips it to "on, `?racks=0` turns it off". The flag gates the job's recipe (the jobs list) and the racks' dressing together, so a flag-off Docks is today's Docks byte for byte.

**Editions line** (`features/editions.json`; a new feature needs its line or `test/editions.test.js` fails). Shaped like its neighbours at `features/editions.json:29` (a feature with a switch) and `:57` (needs-two, a flag on every edition):

```json
{"id":"docks-racks","kind":"feature","desc":"Old Docks: the fish drying racks and the job \"Mind the racks\"","switches":["?racks"],"default":"off until the owner has seen the pictures; then on; ?racks=0 turns it off","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started (needs the job recipe and the racks dressing)"}
```

(And, when it ships, the `place-docks` desc at `features/editions.json:20` becomes "Old Docks (jobs, finds, gulls, fish racks)".)

**Manifest: no row.** No world is added, so `features/worlds.json` is unchanged (`docs/new-world.md`: "one row per world"); the Docks keep their modules (`src/world/areas.js:49`, `:101`). No `STAGED_AREAS` line: the Docks are an ordinary area, not staged.

**Jobs tables** (not the manifest's): a fourth recipe in `src/jobs/places/docks.js` with its data in `docksdata.js` and props in `docksprops.js`, and a **`JOBS_KEY` bump** (`src/jobs/jobflag.js:28-31`, "bump it whenever the recipe list changes; `test/jobskey.test.js` enforces that"). Note: `docks.js` (196 lines) and `docksdata.js` (85) are far from the 800-line rule; `docksdressing.js` is 1,185 lines and **held** in `scripts/filesize-baseline.json:22`, so the racks' drawing goes in a **new** file (`src/world/docksracks.js`), joined to the dressing by a line-neutral edit as `docksharbour.js` is (`docksdressing.js:5`, `:224`, `:1160`).

If A: a world needs the whole of `docs/new-world.md` (a manifest row, the twelve hand tables, a map circle, a gateway, a thumbnail), a `?fjord=1` flag, `place-fjord` in editions, and a story record (a save change).

## 7. Size, triangles and the iPad 7

The iPad 7 is the weakest target and is graphics-bound (`docs/VISUAL-PASS.md:896`; how it is measured, `:1073`). The Docks are already the **densest street area**: 527 of 600 meshes and 76.9k of 90k triangles when last recorded, about 12.7k triangles per 1,000 m2 (`docs/beauty-backlog.md:170-171`; re-measure in slice 1, the backlog figure predates DCK-3 and DCK-4). The row's ceiling is 600 / 500 / 90,000 (`test/fixtures/area-budgets.json:19-23`), and a tighter, test-enforced cap holds the built Docks under **64,334 + 19,250 = 83,584 triangles** (`test/warehouselook.test.js:49`, `:184-191`). So the racks must be **cheap and merged**:

| Thing | Cost (est.) | How |
|---|---|---|
| Three A-frame racks (posts, rail, braces) | about 400 triangles | the Docks' merged dressing, the way `docksharbour.js` adds its parts: "No mesh of its own: dressDocks folds these parts into the docksDressing mesh" (`docksharbour.js:8-9`) |
| The always-there fish (about 12) | about 300 | same merged dressing, flat double-sided strips |
| The job's three hung fish, the crate, the lantern | about 200 | the job's own props (the lazy jobs chunk), shown only during the job |
| Gulls | 0 | the Docks' gulls are already drawn (`docks.js:453-454`); the job moves them, as D1's props do |
| **Total** | **about 900 triangles, +0 meshes, +0 casters, +0 draws** | `noCast` on everything (`docksharbour.js` style); the fish drip and flutter, if any, in the dressing's vertex shader, still in reduced motion |

Frame cost on the iPad 7: no new draw and no new light, so the only cost is the ~900 vertices, which is under 2% of the Docks' row **[J]**. Check on the iPad 7 harness after slice 1 anyway (`VISUAL-PASS.md:1073`), because the Docks have the least headroom of any street area.

**Download.** The Docks' chunk was 35.6 kB gz of its 110 kB area ceiling (`beauty-backlog.md:170`; `scripts/buildjson.mjs:54`, `AREA_GZIP_CEILING_KB = 110`); the racks add about 1 kB (est.) to it, the job about 2 kB to the lazy jobs chunk. **Start-up: +0** for the racks and the job; the flag file is imported where the other flags are, about 0.2 kB (est.), under the 0.5 kB slack in `test/fixtures/startup-kb.json` (625.93 kB recorded, ceiling 720, `buildjson.mjs:38`). Measure with `npm run build && npm run headroom` in each slice.

If A: a new row, 25-40k triangles (est.) and its own 110 kB chunk.

## 8. Save: none expected

- The job writes only what every place job already writes: its id in `jobs.done` and `jobs.last.docks`. The sanitizer accepts **any** id that matches `JOB_ID_RE` (`src/jobs/jobsave.js:16-26`, `src/jobs/jobid.js:2`: `/^[a-z]+-[a-z0-9-]{1,20}$/`; `docks-racks` matches), so the save's **shape does not change** and `docs/save-format.md`'s number stays. `MAX_DONE` is 64 ids (`jobsave.js:9`); count the shipped ids in slice 2 to be sure there is room.
- **The one thing to check:** the Docks has a job album (`jobsave.js:8`, `ALBUM_PLACES = ['docks', 'woods']`, a 12-bit field, `ALBUM_MAX = 4095`). If the fourth job's album page takes a bit that is already inside the 12, it is not a save change; if it would need a 13th, that **is** one and waits for the owner. Slice 2 checks this first.
- The racks' fill, the gulls, the lantern and the arc are walk-scoped; nothing new is stored.
- The flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical: the flag is off by default and nothing in the save changes.

**Stop-at-the-owner's-yes list** (none is in this plan): a durable "the racks stay full" or "the winter store grows" state; a find or a thing to wear from the racks; a named character with a story record; the `row` moment in a world that saves a story.

## 9. Test plan

All pure Node unless marked; the models are the Docks' and the jobs' existing tests.

1. **Plan:** a pure `docksracksplan.js` (posts, rail, hooks, the job's spots); a test that every post and spot is inside the bounds, clear of colliders, perches, the canal footprint (`docks.js:187-192`), the story's path and covers (`src/placestory/docks/layout.js:9-19`) and the coils (`docksharbour.js:25-29`).
2. **Never stuck:** a flood from spawn reaches every job spot on foot with no skills (the model: `test/water.test.js`'s dry-land flood, named at `docks.js:47-49`), and the racks do not split the quay (the flood's component count is unchanged with the flag on).
3. **The recipe:** the jobs' recipe validator accepts `docks-racks` (kinds from `recipe.js:8`; the sneak has a retry spot, `recipe.js:10`); `test/jobsnoticezones.test.js` with the new zone; `test/jobskey.test.js` (the key is bumped).
4. **Needs two:** the `calm` row: a unit test like the Park's (two different cats for 1 s opens step 2; one cat on both never does; the 90 s give-up).
5. **Budget:** `test/budget.test.js` and `test/warehouselook.test.js` (f) with the flag on; the row stays under its ceiling, meshes unchanged.
6. **Flag off is today's Docks:** with `?racks` off, the Docks' built scene has the same triangle and mesh count as before (a pin in the Docks' contract test; **new rows go in the existing Docks contract test, not a new file**, `CLAUDE.md`).
7. **Words:** premise and finish in both word sets; the words lint (no series words in the everyday set).
8. **Editions:** `test/editions.test.js` with the new line.
9. **Reduced motion:** gulls stand still, the fish hang still, the lantern does not flicker; the job still completes.
10. **Co-walk:** with two cats in a room (both on `JOBS_KEY`), both see the same job and the same rack; the `calm` moment opens for both.
11. **Pictures (browser):** a `tools/verify` page that builds the real Docks with the flag on, from the fishmonger, the racks at cat height and the racks at night from the bridge; the owner reviews these before the flag turns on.

## 10. The postcard (flagged)

The Docks' job album has a page per job; this one's "look for this" line and fact, **to check against a reliable source before use**:

> Fish can be kept for a very long time by drying it in cold, windy air on wooden racks. In the far north of Norway, cod has been dried this way, outdoors in winter, for hundreds of years, and the dried fish was traded far away. Look for this: the racks by the fish shed.

(My recollection of stockfish; not checked this session. The research's own fjord fact, "the aurora is made when particles from the sun meet the air high above the poles" (`landmarks-pack.md:126`), belongs to the places that have an aurora, not to this job.)

## 11. Slices, with weights

Each slice is one pull request, behind `?racks=1` (default off), and ends with a picture sheet for the owner. Weights are builder-days in the research's bands (S up to 8 days total, `docs/research/2026-12-08-world-pack-ideas.md:61`); the whole of B is **S, about 4 days**. All three are Sonnet-sized.

| Slice | What | Weight |
|---|---|---|
| **1. The racks** | `docksracksplan.js` (pure) and its plan and flood tests (tests 1, 2); `docksracks.js` (the drawing, merged into the dressing by a line-neutral hook); the flag file and the editions line; the budget re-measured (tests 5, 6); the picture page. No job yet. | **1.5 days** |
| **2. The job** | The `docks-racks` recipe, data and props; premise and finish in both word sets; the gull flap-off; the lantern ending; `JOBS_KEY` bump; the album-bit check (section 8) **before anything else**; tests 3, 7, 8, 9. | **2 days** |
| **3. Needs two and polish** | The `calm` `MOMENTS` row (test 4), the co-walk check (test 10), the iPad 7 harness run, the pictures for the owner (test 11). | **0.5 days** |

**Not in any slice:** the `row` moment (section 4.4) waits for the Lantern Canals' boat ride, and is that world's slice, not this one's.

## 12. Attacks and answers

1. **"Mind the racks is D1 again."** [E] D1, D2 and D3 all end in a carry (`src/jobs/places/docks.js:3-5`), and D4's kinds (listen, sneak, carry) are D1's in the same order, with the same fishmonger. Answer: only the intent is new (guarding his fish instead of taking one), and that inversion is the arc (4.3). If the owner sees D1 again, choose D and keep the racks as a beauty-pass picture (section 1, fallback). Rating: **medium-high**, the strongest attack and the main reason D is close.
2. **"Shooing gulls is harming animals."** [J] The gulls flap off unhurt to the bollards and settle to watch; she never touches one and there is no `hunt` step (the `hunt` kind exists, `recipe.js:8`, and is not used). The research's own Canal rule ("pigeons here are friends: cats do not hunt them", `landmarks-pack.md:224`) is kept.
3. **"The fjord was the point; this throws it away."** [J] The fjord's *nouns* are all built already (section 1 table); what is thrown away is a palette. If the owner wants a cold-harbour look, the honest home is a Lighthouse Point season (it has the sea, the rack, the ferry and an aurora), not a new world; that would be its own design.
4. **"The racks crowd the densest area in the game."** [E] The Docks have the least headroom per area (`beauty-backlog.md:170-171`), and the warehouse test pins the triangles (`warehouselook.test.js:191`). Answer: +900 triangles, +0 meshes, +0 draws; slice 1 measures before anything else is built; if the measure is over, the always-there fish go first (cosmetic).
5. **"A rack on the -z quay may crowd the market or a job's notice zone."** [E] Possible: D1's spots are around (7.5..11, -28..-31) (`docksdata.js:16-18`), the nearest stall is at (20.4, -9.6) (`src/world/docks.js:326-327`) and the story's plate at (22.3, -10.9); the racks' guess is about (25..34, -12..-18). The plan test (test 1) and `test/jobsnoticezones.test.js` decide; the fallback spot is the +z quay west of the bridge.
6. **"Fun on the fifth visit?"** [J] Low, like every job: the racks are a small daily chore with a different raided rack and a sprat. The honest value is the first two visits and the co-walk moment.
7. **"Why not build the row-together now, at the Docks?"** [E] Section 1, item 2: the only Docks boat is the story's punt, the story runs alone and the punt is per-save, while jobs run in rooms; two cats would see different boats. A second Docks boat would cross the same canal a few metres from the punt's steps (`layout.js:27-29`). The Canals, where boats are the streets, are where two cats rowing together belong.
8. **"Is the aurora really night-only?"** [E] Snowville: `weather.night > 0.8` (`snowvillelight.js:221`). Lighthouse: "on a rare clear night (1 in 6)" (`lighthousedetail21.js:5`). Yes; that is the Aurora Bay doc's finding too (`aurora-bay-design.md:19`).
9. **"Privacy and security."** No player text, no network, no HTML interpolation, no new storage, nothing touches Supabase.
10. **"Did you verify the claims?"** The files named above were read this session. **Not verified:** the Docks' current triangle and mesh counts (the backlog figure is older than DCK-3/DCK-4), the Docks' chunk size today, whether a free rack spot exists on the -z quay, and how many job ids are in `jobs.done` today. Slices 1 and 2 measure each before building on it.

## 13. Decisions for the owner (the three likeliest to change are first)

- **D1. B over A, C or D.** Default: B (the racks and one Docks job, about 4 days; no world). The likeliest change is **D** (do nothing, or the racks as a picture only) if the Docks' jobs feel full.
- **D2. The switch name: `?racks=1`, not the brief's `?fjord=1`.** A one-word change if the owner prefers the brief's name.
- **D3. Where the racks stand:** the -z quay east of the market (default) or the +z quay west of the main bridge.
- **D4.** Whether the `row` moment is written into the Lantern Canals' plan now (default: yes, as section 4.4, built only with the Canals).
- **D5.** Whether the racks should stay full between walks (a save change: default no).

## 14. What B does not do

No new world, place, map circle, gate, catalog row, story record, character name, save key, Supabase change, privacy or legal wording, or start-up growth over 0.5 kB. No fjord, cliffs, aurora, reindeer, ferry or harbour-lamp job.

## 15. The pictures

Rendered 2026-12-09 from `tools/verify/fjord-mockups/fjord-mockups.html` with `node scripts/record-page.mjs --url file://.../fjord-mockups.html --out docs/superpowers/specs/img/fjord-harbour --shots verdict,layout,view` (the headless shell, `scripts/chromepath.mjs`):

- `docs/superpowers/specs/img/fjord-harbour/verdict.png`: the pitch's nouns against where each already lives (section 1), and the four options.
- `docs/superpowers/specs/img/fjord-harbour/layout.png`: the Docks from above, with the existing fishmonger, shed, punt steps, rowboat, gulls and the racks' proposed spot.
- `docs/superpowers/specs/img/fjord-harbour/view.png`: the racks at night at cat height, gulls on the rail, the lantern lit (the job's ending).

A first draft of this page painted a Docks ferry loop and a two-seat rowing boat; reading the Docks' story (`src/placestory/docks/`) showed the punt already crosses there, so those pictures were dropped with that option.
