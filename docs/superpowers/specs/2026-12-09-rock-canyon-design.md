# Rock Canyon: design of the first playable slice (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-petra-canyon`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. Source idea: `docs/research/2026-12-08-world-landmarks-pack.md:70-79` (section 2.5, "Rock-carved city (Petra-inspired, Jordan)": Distinct 4, Effort M, Value 4) and its "held back" list at `:128-133`. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file:line named), **[J]** my judgment. Pictures: `tools/verify/canyon-mockups/{plan,section,phone}.png` (pictures are gitignored by `.gitignore:76`; the page `tools/verify/canyon-mockups/index.html` is in git and re-makes them with `node scripts/record-page.mjs --url file://<path>/index.html --out tools/verify/canyon-mockups --shots plan,section` and `--shots phone --size 390x844`). They are flat 2D paintings of composition and sizes, not the game's renderer or final art. `.superpowers/PLATFORM.md` is not in this checkout, so no generator plan was read; `docs/new-world.md` was used for the tables.

**Owner flags, in one place.** (1) `test/fixtures/ops/lanes.md:6` lists "never start these (owner): new worlds or places (Great Outdoors)": this doc starts nothing, it only designs. (2) Section 7: a real world needs a `walks.canyon` save key; the first slices avoid it. (3) Section 5: a living Bedouin community and a working archaeological park; every depiction choice below is a proposal for the owner. (4) Section 3: a clay jar is a new carry item (a shared-file edit). (5) Real-world facts appear only on a postcard marked "check against a reliable source".

## 1. What it is, and where the research is thin

The research row: a narrow canyon walk, carved facades, water channels, camels; the verb is **echo-call** ("the existing `repeat` job kind"), four jobs, an arc hook (the canyon lamp has gone out, the cat follows the water people once guided), reuse "Gorge cliffs, Crystal glow and echo code, Moon sparse dust, repeat kind", new "facade modules (flat, carved by normal map or vertex colour, cheap)" (`landmarks-pack.md:70-79`). I checked the two reuse claims:

| The research says | What the code says | Evidence |
|---|---|---|
| "The existing `repeat` job kind" is an echo-**call** | It is a **light-and-touch memory game**: posts light in an order with a chime each (`REPEAT.PITCH`, one note per target), then she touches them in the same order within 1.8 m; a wrong try dims and **shows again**, so it cannot fail. It makes no sound *she* makes. Five places already use it (Fair, Reef, Roofs, River, Gorge). | **[E]** `src/jobs/kindslive.js:49,347-361`; `src/jobs/places/{fair,reef,roofs,river,gorge}.js` (`gorge.js:103`) |
| "Crystal echo code" | `crystalecho.js` is **not an audio echo**. It is one pooled `Points` layer: paw dust, warm crystals, **"an echo after her"** (a crystal hums once, very softly, a few seconds after she walks away, once per crystal per 25 s) and a **returning wave** (a shimmer runs out from where she landed, turns and comes back). It draws no random number and reads no clock. Its hum goes through `calm.allow('song')` at `level: 0.2`. | **[E]** `src/world/crystalecho.js:1-15,88-92,95`; the one audio delay (0.34 s) is `src/world/crystallife.js:181-183` |
| "Gorge cliffs" | The Gorge is a vertical place: a path cut in three legs up to a clifftop, built as **axis-aligned rectangles** cut round each other, "ordinary flat strips". Its ceiling is 450 meshes / 70,800 triangles. | **[E]** `src/world/gorgeshape.js:1-35`; `test/fixtures/area-budgets.json:75-79` |
| "Facades by normal map or vertex colour" | Places here are vertex-coloured (the Moon's and Crystal's ground and the Reef's seabed are "one vertex-coloured heightfield"). No normal-map facade exists. | **[E]** `area-budgets.json:128,142`; `src/world/reef.js:2` |
| A camel exists | **Nothing.** `grep -ri "camel\|canyon" src features` finds only word lists (`src/catcodes.js:33`, `src/savecode.js:42`) and a weather comment about "canyon floor" shade (`src/weather.js:400`). | **[E]** grep, 2026-12-09 |

So the walk, the facades, the water and the camel are new; the echo is a **recipe made of two parts that exist**: the `repeat` job (the game) and the Crystal "echo after her" pattern (the feeling).

## 2. The place: layout (picture: `plan.png`, `section.png`)

**D1. A long winding canyon floor in a 110 x 70 m box, one entrance, one end. Recommended: yes; the floor is about 170 m of path, 7 to 12 m wide, never narrower than 7 m.** Reason: the research calls it "a narrow canyon walk"; the camera needs room (the walls lean back in a V, `section.png`), and the box is near the Reef's 96 x 84 m and Snowville's 80 x 72 m [J, from the Dune spec section 2].

- **Floor.** A **chain of overlapping walkable rectangles** along the winding line, the Gorge's own pattern (`rect()` in `gorgeshape.js:63`), with a gentle vertex-coloured heightfield under it (at most 0.6 m of rolling relief, so the flat-ground physics and its frozen flat-trace fixtures are untouched [J]). The walls are **drawn** as two tilted ribbon meshes following the chain's edges and are never walked; a wall push-back stops her, as the Gorge's rims do. A flood-fill test is then a pure 2D grid over rectangles (section 9). **[verify in slice 1]** whether a corridor polygon bound is simpler than a rectangle chain; the chain is the proven shape.
- **Facades.** About **12 flat modules** in two rows (A and B): each a quad strip standing on the wall, with columns, a lintel and a door niche **painted in vertex colour**, about 100 triangles each. They are decoration, **never a collider to climb and never walkable**, so the cat's own jumping and climbing (research section 5, point 3: "each place must have its own cat-scale ground ... a canyon floor, and not the monument", `landmarks-pack.md:189`) has nothing sacred to stand on. **No new path-changing buildings**: the only thing that changes the route is the canyon itself.
- **Water.** One **channel** that starts at a spring near the entrance and runs along the wall foot to a round **cistern** at the far end: a flat painted ribbon, 0.4 m wide and 0.15 m deep, which she steps over (a flood test counts it as walkable). **[J]** A slow, drawn shimmer, no splash physics; the Gorge's `createWater` (`gorge.js:6`) is the model only if a picture wants more.
- **Stairs.** One carved flight at the cistern (a ramp, `rampZ`, `gorgeshape.js:68`) with **0.2 m risers** that she walks up: no leap, no gap. **[verify against `src/climbing.js` in slice 1]**.
- **The only green** is a small oleander patch (a real desert-edge plant; check the species on the postcard source). **Sky** a pale strip; **light** warm and low, set the way the Dune spec sets a place's `dayLook` (`dune-oasis-design.md` section 6).

## 3. The echo mechanic (the verb)

**D2. Echo-call = "she calls, the canyon answers softly, and the answer is the puzzle". Recommended: reuse the `repeat` job unchanged for the game, and the Crystal "echo after her" pattern for the feeling; build no new job kind and no new audio engine.** Reason: both exist and are tested; the research asked only for a verb (`landmarks-pack.md:71`).

**The echo, as a layer** (a copy of the shape of `crystalecho.js`, in the canyon's own live file; ~1 kB gz [J]):

1. **The answer.** When she leaves a facade's niche or lands from a jump (the existing `pounce:land` event the Crystal wave listens to, `crystalecho.js:129`), a **soft ring of dots** runs up the wall and fades (the "returning wave", `:95,107`), and **one** quiet note answers about **0.34 s later** (the delay already in the game, `crystallife.js:181-183`). The answer is **never louder than the call**: level at most 0.2 (`:91`), asked through `calm.allow('song')` so it yields to anything louder, at most **one answer per 2.5 s** (`CE.waveGap`, `:31`), never over two louder events (`:7`).
2. **No clock and no random number**: time arrives as `t`, the dots are a fixed pool, as in `crystalecho.js:14`. Reduced motion: no ring, the quiet note stays (`:13`). Lite rung: a smaller pool (`:30`). Bare rung: nothing built (`:60`).
3. **The game is the `repeat` kind.** In the echo hall three **echo stones** (each a small carved niche that glows) light one after another with their own chime (`REPEAT.PITCH`: 0.75, 1, 1.26, 1.5, `kindslive.js:49`); she touches them back in the same order; the order is seeded per job as the Reef does (`reef.js:193`, `orderFor(seed)`). A wrong touch only dims them and shows again (`kindslive.js:361`). The "door" opens on the right order. **The door is a niche into a small plain hall (a water store with jars), never a tomb**; the research marks the real city's carved fronts as monuments and says Petra's "working archaeological park" must be depicted with care (`:77`, `:185-195`). I recall that the best-known fronts there are tombs [J, check against a reliable source]; **no burial, no tomb, no copy of a real facade** appears in the game.

**Why this stays calm.** The canyon is quiet by design (section 6): the call is her own mew or hum, the answer is smaller than it, and nothing about an echo can startle: there is no boom, no sudden swell, no echo that "follows" her.

**Overlap with the Crystal Cave** (named, kept distinct): the Crystal's echo is a glow in the dark with an ear-shaped sprite (`crystalecho.js:44-54`); the canyon's is a **daylight** ring on warm rock and a note, and the **game** (copy the order) is the Gorge's glitter job (`gorge.js:103`), so a child has met `repeat` before: the canyon's stones are **big, outdoors and in an order she can hear**. Keep the stones' colours and notes **different from the Gorge's three crystals** (rose, green, blue, `gorge.js:103`): carved sandy stones with pitches only.

## 4. The four jobs (picture: none; the table is the plan)

Plain recipe data in a new `src/jobs/places/canyon.js`, the Gorge's and River's pattern (`src/jobs/places/gorge.js:1-6`, `river.js:4`); no words on a step (`BANNED_STEP_KEYS`, `recipe.js:15`); ids match `JOB_ID_RE` (`recipe.js:18`): `canyon-channel`, `canyon-echo`, `canyon-jar`, `canyon-lamps`. A new `JOB_PLACES` and `PLACE_LOADERS` row (`docs/new-world.md`).

| Job | Steps (kinds from `STEP_KINDS`, `recipe.js:8`) | The picture | New, if any |
|---|---|---|---|
| **Follow the water** | `listen` (a trickle at the spring), `follow` (the fox kit trots along the channel), `reach` (the cistern's rim stone) | the channel is the guide | `follow` can fail, so it names a retry spot (`recipe.js:10`) |
| **Echo a tune** | `listen`, `repeat` (three echo stones, section 3), `reach` (the door's lamp bowl) | rings up the wall, a door slides | none |
| **Carry a clay jar up the steps** | `carry` (a jar from the potter's shelf to the cistern terrace), the stairs are walked, `reach` | the jar is one item | **`'jar'` is not in `ITEM_KINDS`** (`recipe.js:21-22`): a new item and a mesh of at most 300 triangles (`itemmeshes.js:4`). A shared-file edit; whether she may carry while she climbs **[verify in slice 2]** |
| **Light the lamp wall** | `reach`; a **needs-two** moment: two stones, two cats, 1 s | solo: the lamp lights anyway after the 90 s give-up (`needstwo.js:10`) | `Moment.kind` is a closed set `'push' \| 'gate' \| 'calm'` (`needstwo.js:17`) and the whole thing is **off by default** (`needstwoflag.js:1`): reuse `'calm'` with the canyon's own light fx, or add a kind; slice 3 decides |

**D3. The lamp wall is the arc's finish, not a fifth job.** Recommended: yes. Reason: one canyon lamp is the story (section 8) and it is lit by the needs-two stones **or, alone, by the job's end**, so no child waits on a friend.

## 5. Calm, respect and the cast (flag for the owner)

**D4. Calm-by-design is a rule with tests, not a mood.** Recommended: adopt it (it is what the anti-goals ask: "no scary content, no fail screens"; "'night' is cosy, never scary", `world-pack-ideas.md:50-57`). The rule: (a) every echo is at most as loud as its call and at most 0.2 level; (b) no echo from any cause but her own call or landing; (c) the answer's delay is fixed at about 0.34 s and never shortens; (d) no looping echo; (e) the canyon has no cliff edge she can reach and the camera never looks "down" (the walls go up, `section.png`).

**D5. The cast is animals only; the lead is a fox kit; camels are shown as calm, working-community animals and never ridden.** Recommended: yes. Reason: research section 5 point 8 suggests "using only animals as the cast ... which also avoids the question" (`landmarks-pack.md:194`); a camel calf at rest beside a trough, adult camels at a distance, no costume, no ride, no caravan, no tent, no person. **Owner decision**: whether any person (a guide, a potter) appears at all, how a living Bedouin community is acknowledged (a line on the postcard, not in the world), and who reads it (the research asks for an adviser, `:195`). The local lead's name is a **placeholder** ("the fox kit"): choose the real name **with a native speaker** (`:187`), spelled and said correctly (`:192`); nothing in `src/` is called "fox" except a Snowville tale's walking fox (`snowvilletales.js:27`) and a cat-code word (`catcodes.js:56`), so the name is free.

**Camel respect, concretely** [J]: it lies, stands or ambles; it never blocks a path or a hop-off spot (it keeps 1.5 m from her, the Dune doc's rule, `dune-oasis-design.md` section 5); no whip, no load, no tourist framing; it is the **same rig** the Dune Oasis plans (about 700 triangles, `dune-oasis-design.md` section 6), so build it once.

## 6. Overlap with the Dune Oasis and the Gorge: named and kept distinct

| | Dune Oasis (`2026-12-09-dune-oasis-design.md`) | Gorge | **Rock Canyon** |
|---|---|---|---|
| Land | open sand, a board slide, a dig, three springs, a caravan camp | a deep gorge, shaded floor, a climbing path to a bright clifftop; a **canon clan territory** (`gorge.js:2` header) | a **walk through** a warm canyon, flat-ish floor, nothing to climb, **no clan words** |
| Verb | slide and dig | leaps, fights, patrol, race | **echo-call** and following water |
| Story | a cracked jar mended, a caravan leaves | clan life, a lost young cat in the caves (`gorge.js:4-5`, echo job) | **a lamp relit**, the water followed |
| Shared | one **camel rig** (build once), a **jar** (the Dune's jar is a repair of three pieces; ours is one jar carried up steps), warm palette | `repeat` (`gorge.js:103`), rock walls | |

**D6. Build the camel once, in whichever world lands first, as a shared model module (the farm animals' pattern, `src/farmmodels.js:106,129`).** Recommended: yes. The two worlds' jars stay different: never both a "cracked jar" story. **Name clash to avoid**: the Gorge already has a job named *echo* (`gorge-echo`, `gorge.js:72`), so the canyon's ids carry the `canyon-` prefix and the word "echo" is not the place's name in the word sets.

## 7. The `?canyon=1` switch, manifest, editions and save

**D7. The world is built behind `?canyon=1`, default off in a browser until the owner has seen pictures.** Recommended: yes. Reason: every new place is built this way. `src/canyonflag.js` is a copy of the Snowville/Moon flag shape (`src/moonflag.js:1-30`: `canyonOn()`, `setCanyon()`, `canyonShortcut()`; read at call time, never at import), with the default **off** (as the Dune and Skyreach specs), plus one `areaShown` line in `src/edition.js:43-48` (the `flag === 'jungle'` pattern). Loader: `canyon: () => import('./canyon.js').then((w) => own('canyon', w))` in `src/world/areas.js` next to the Gorge's (`areas.js:56`), and `AREA_ENTRY_MODULES` (`areas.js:106` shows the shape).

**Editions line** (drafted, **not added by this PR**; match `place-snowville`, `features/editions.json:18`):

```json
{"id":"place-canyon","kind":"place","desc":"Rock Canyon (echo stones, water channel, camel calf, the canyon lamp)","area":"canyon","switches":["?canyon"],"default":"off until the owner has seen the pictures; then on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started"}
```

`test/editions.test.js` fails without it. **Manifest**: one row in `features/worlds.json` and the hand tables in `docs/new-world.md` (the test names each missing line); the world can sit in "Wild lands" (`src/regions.js:16-19`), the owner picks.

**Save: none expected, and here is exactly why.** Everything is **walk-scoped**: the echo order, the stones lit, the jar carried, the lamp lit live in the area's own closure; no journal page, no find, no outfit. For the **first slices** the world is a **no-catalogue place, like the Secret Garden**: `completeWalk` adds a walk only `if (state.walks[areaId] >= 0)`, so a place with no `walks` key adds nothing (`src/progrecords.js:38-41`), and the manifest test lists the gaps with a reason (`docs/new-world.md`, "KNOWN_GAPS"). `docs/save-format.md` is unchanged, and the flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical (the flag is off and the floor physics are untouched).

**OWNER FLAGS (save).** If the owner makes it a real world (a map circle, a price, a gate), `defaultState().walks` needs a `canyon` key, "or the walk count becomes `NaN` for good" (`docs/new-world.md`): a save-shape change that waits for his yes (`CLAUDE.md`, "Ask the owner first", item 1). Also saved if wanted, **not planned**: a canyon postcard page (the Snowville `sw5` "postcards" page and the Moon's "Pip's Postcards" are journal pages, `src/snowvillepages.js:15`, `src/moonpages.js:9`; the research's "Postcard Album" at `landmarks-pack.md:197` does not exist yet), a story record in `STORY_PLACE_IDS`, or "the lamp stays lit".

## 8. The arc: the canyon lamp has gone out

**D8. One walk-scoped story: the lamp on the wall at the canyon's end has gone out; the cat follows the water that people once guided here, wakes the echo door, brings a jar, and the lamp is lit.** Recommended: yes. Reason: it is the research's own hook (`landmarks-pack.md:74`) told in one walk with no save (the Skyreach and Aurora pattern: each walk begins with the lamp dark). The order of the four jobs is the story's order: follow the water, echo the door, carry the jar, light the lamp. Any order must still end well: no job needs another to be possible (they only add light). **No toast from the story** (anti-goals). Words: one short line per beat in each word set (`src/clanwords.js`, `src/offclanwords.js`), fixed constants (no player text into HTML, `escapeHtml`, CLAUDE.md).

**The postcard** (real-world facts; **every sentence is "check against a reliable source" before it ships**, `landmarks-pack.md:5-7`): "The Nabataeans carved this city into sandstone and brought water by channels and cisterns" (`:79`, `:200`). One fact, one "look for this" (the channel along the wall), written for age 9. Never say "Petra" on a sign; the place has its own made-up name (research section 5 point 4; **name is a placeholder: "Rock Canyon"**).

## 9. Test plan: a walk simulation that cannot get stuck

All pure Node, in the area's **contract file** (`test/canyon.contract.test.js`; CLAUDE.md: new beauty passes add rows, but a new area gets its own file, as `skyreach.test.js` is), no browser.

1. **Flood fill**: over the rectangle chain plus the stair ramp on a 0.25 m grid, with the area's colliders; every free point reaches both the entrance and the cistern; every job point, the echo stones, the jar shelf and the lamp stones are free, in bounds and reachable; **the 0.4 m channel counts as walkable**; no dead end smaller than the cat's footprint.
2. **A bot walk**: 200 seeds of a bot that pushes random sticks for 300 simulated seconds; after every step she is on a free spot; the whole story finishes in **bounded fake time** from any start spot.
3. **Echo rules** (the calm rule, D4): answer level at most the call's and at most 0.2; at most one answer per 2.5 s; the delay is exactly 0.34 s; two quick calls never stack; reduced motion draws no ring; the lite rung's pool is smaller; **no `Math.random` and no clock read** (`readSource` from `test/helpers/readsrc.js`).
4. **The `repeat` job**: from any state it ends (a wrong touch only replays); the seeded order is the same for the same seed.
5. **Camel and fox**: never within 1.5 m of the floor's centre line or a hop-off spot; a pure rule for the carry's drop-off if she leaves.
6. **Gates**: manifest `KNOWN_GAPS` row with a reason; editions line; area budget row; words lint in both sets; the htmlsink scan (no new interpolation); no flat-trace fixture changes.
7. **Pictures** at each slice end from `tools/verify` with the real renderer: 960 x 540 and **390 x 844** (the phone: `phone.png`, the cat a fifth of the width, one stick, one button "Call").

**Not testable by code**: how the echo feels to a child, and whether the canyon is moving rather than merely pretty. Those need the owner's eyes and a real phone.

## 10. Budget, size and start-up

| Thing | Triangles | How |
|---|---|---|
| Floor and heightfield | about 5,400 | like the Moon's 130 m plane, 5,408 (`area-budgets.json:128`) |
| Two wall ribbons | about 4,000 | tilted vertex-coloured strips |
| 12 facade modules | about 1,200 | flat quads, painted |
| Stairs, cistern, hall, lamp wall | about 900 | merged paint bucket |
| Channel, oleander, rocks | about 1,500 | one ribbon, merged |
| Camel calf and 2 far camels (one rig) | about 2,100 | about 700 each (`dune-oasis-design.md` section 6) |
| Fox kit | about 450 | a cat-sized body |
| **World total** | **about 15,000** [J] | far under the Gorge's 70,800 (`area-budgets.json:75-79`) |

Target: **under 25,000 triangles, 8 meshes, 2 casters**; a new row in `test/fixtures/area-budgets.json` (a new area needs one; the Moon's note shows the format). **Size**: all lazy, one area chunk plus the jobs file; about **30 to 45 kB gz** [J, measure in slice 1] against the ordinary area ceiling `AREA_GZIP_CEILING_KB = 110` (`scripts/buildjson.mjs:54`); not staged at first (`STAGED_AREAS`, `buildjson.mjs:118`, only if the chunk nears 65 kB). **Start-up growth: target 0 kB, hard limit under 0.5 kB**: the flag file and two registry lines are the only start-up code; the recorded figure is 625.93 kB with 0.5 slack (`test/fixtures/startup-kb.json`) and the ceiling is 720 (`CLAUDE.md`); `npm run headroom` decides.

## 11. Slices (weights as in `lanes.md`)

`test/fixtures/ops/lanes.md` does not define a weight scale (it lists lanes, E7 among them, `:5`); I use the Skyreach spec's: **1 = about a day, 2 = two days, 3 = three to four days, 4 = a week** (`2026-12-09-skyreach-design.md` section 11). Each slice is one pull request behind `?canyon=1` (default off) and ends with a picture sheet. Total about **11 days**, the research's M.

| Slice | What | Weight | Needs the owner |
|---|---|---|---|
| **1. Layout** | `canyon.js` plan and builder: rectangle chain, heightfield, wall ribbons, 12 facades, channel, cistern, stairs, bounds, sky and light; `?canyon=1` flag, loader and entry lines, manifest `KNOWN_GAPS` row, editions line, budget row; the **flood-fill test**. Walkable, nothing alive. | **3** | no (no save) |
| **2. Life** | The echo layer (section 3); the camel rig and fox kit; the channel's shimmer; sound; reduced motion and lite rung; the phone pass. | **3** | the owner's look check; the camel's care (D5) |
| **3. Story** | The four jobs and the arc; the `'jar'` item; the lamp wall's needs-two moment; words in both sets; the bot-walk test; the postcard line. | **3** | the postcard wording (check the facts); anything saved (section 7) |

## 12. Attacks and answers

1. **"The echo is only a Crystal Cave repaint."** [E, section 3] The ring and note are borrowed on purpose; the game is the `repeat` kind the Gorge already has. The new part is daylight, stone and a calm rule. Honest: the verb is **thin**; the place's value is its look and its water walk.
2. **"This is the Gorge again."** [E, section 6] Gorge is vertical, a clan territory with fights; the canyon is a flat walk with no clan words and nothing to climb.
3. **"Another desert and another camel after the Dune Oasis."** [E] One shared rig, different jar story, different verb. If the owner builds only one of the two, the Dune has more new things (a ride, a dig); the canyon is the **calmer, cheaper** one (about 11 days against about 11, but no new ride).
4. **"Cultural care."** [J] Section 5: animals only, no tomb, no copy, one checked fact, a native speaker for the name; the owner decides on any person and on the postcard's wording. I cannot check the facts here.
5. **"A canyon is a drop."** [E] The walls go up; the floor is the only walkable ground; the camera never sees below it (`section.png`).
6. **"Fun on the fifth visit?"** [J] Honest: low replay, as every story-in-a-walk. Mitigation: the echo order is seeded per job, so the stones differ each time.
7. **"Privacy and security."** No player text, no network, no HTML interpolation, nothing in Supabase.
8. **"Did you verify?"** The files and lines cited were read this session. **Not verified**: the climbing rule for carrying up the steps, whether a corridor polygon bound is simpler than the rectangle chain, the needs-two lamp's drawn effect, the exact chunk size, and every real-world fact (all on the postcard, to be checked).

## 13. Decisions for the owner

- **D1.** A long winding canyon floor (110 x 70 m box, about 170 m of path, never under 7 m wide), as a rectangle chain with drawn walls. **Likeliest to change:** the length (shorter if a child's walk should be a minute or two).
- **D2.** Echo-call reuses the `repeat` job and the Crystal "echo after her" pattern; no new job kind. **Likeliest to change:** a real "she calls and the canyon answers" button, which is new code the research did not price.
- **D3.** The lamp wall is the arc's finish and a needs-two moment that solo play skips by give-up.
- **D4.** Calm-by-design as a tested rule (echo at most 0.2 level, one per 2.5 s, no startle).
- **D5.** Animals only; fox kit lead (name a placeholder, chosen with a native speaker); camels at rest, never ridden. **Likeliest to change:** whether any person appears, and who reviews the cultural depiction.
- **D6.** One shared camel rig with the Dune Oasis; keep the two jar stories apart.
- **D7.** `?canyon=1`, default off; no catalogue row and **no save** for the first three slices; a real world needs `walks.canyon` and the owner's yes.
- **D8.** One walk-scoped story and a postcard marked "check against a reliable source".
