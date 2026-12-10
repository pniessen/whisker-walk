# The Hill Path: a calm gate-lined climb, and whether to build it at all (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-hill-path-gates`. Docs only: nothing in `src/`, `test/` or `features/` changes. Source idea: `docs/research/2026-12-08-world-landmarks-pack.md:59-68` (section 2.4, "Hill-path shrine village (Kyoto-inspired, Japan)"), which rates it **"Risk: highest cultural risk of the ten (a working Shinto shrine path)"** (`:66`), ranks it 4 (Medium, "Beautiful but the most sensitive", `:141`) and names it the first **alternate** "only after cultural review" (`:153-154`). Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file and line named), **[J]** my judgment. Pictures: `tools/verify/hillpath-mockups/{plan,path,palette}.png` (not in git; page `tools/verify/verify-hillpath-mockups.html`, drawn with `scripts/record-page.mjs`). They are flat 2D paintings that show composition and sizes, not the game's renderer or final art.

**Owner flags, in one place.** (1) `test/fixtures/ops/lanes.md:6` lists "never start these (owner): new worlds or places": this doc starts nothing. (2) Section 1: **whether to build this at all is the owner's call**; my recommendation is "later, after a native reader checks". (3) Section 8: a real world needs a `walks.hillpath` save key and the owner's go-ahead. (4) Every real-world fact is on a postcard marked "check against a reliable source" (section 6); I could not check any here. (5) Local names in this doc are **placeholders** for a native speaker.

## 1. Cultural care first: the verdict on building it

The research's own words set the bar: "The Kyoto-inspired path and the Himalayan prayer flags are living religious practice: depict them quietly and accurately, or skip them" (`world-landmarks-pack.md:191`, section 5.3); "No ... jumping on altars; no game mechanic that treats the sacred place as a toy ... no music or prayer used as a game sound" (`:189`); animals-only casts are suggested to avoid depicting people (`:194`, 5.8); real names "chosen with a native speaker" (`:187`, 5.1); "Inspired by, not replica ... no official logos ... avoid logo-like depictions of any national or shrine symbol" (`:190`, 5.4 and `:193`, 5.7); and the owner decisions are listed as open: "whether to include the Kyoto-inspired and Giza places at all; who reviews (a cultural adviser budget); whether sacred-site depictions are acceptable" (`:195`, 5.9). The research also holds back sacred sites elsewhere, "places to admire, never to climb" (`:130`, section 2.11). None of that is decided yet.

### What "respectful" means here: nine rules, each testable or checkable

| # | Rule | How it is kept or checked |
|---|---|---|
| R1 | **No worship, no ritual act by the cat.** No bowing, clapping, praying, offering, purifying, drawing a fortune, tying a charm, or any action whose meaning is a rite. The cat only walks, carries, follows, finds, and pulls a village bell with a friend. | Words lint over both word sets (a banned-word list, section 9); the action list in section 4 has only walk, carry, follow, search, pull. |
| R2 | **No real shrine named, no real shrine copied.** The place is made up and has a plain invented name (placeholder *The Long Hill*), no Kyoto, no real site's name in the game; the real place appears only on the postcard (section 6). | A test that the place name and every word is not on a short list of real shrine names. |
| R3 | **The gates are "a path of red posts given by villagers".** In the game they are **posts-and-beams that neighbours put up along a path to say thank you**. Nothing is said to be holy. Plain matte red, **no writing of any kind on any post** (no names, no characters, no plaques), no rope, no paper, no hanging charm. | One shared geometry with no text texture; a test that the gate module has no canvas or text texture; the words lint. |
| R4 | **No shrine buildings or sacred objects.** No hall, no altar, no offering box, no prayer plaque, no purification basin, no sacred rope, **no stone fox statues** (those are shrine objects). Foxes are ordinary animals. | The place's object list (section 3) is fixed and a test lists the allowed prop ids. |
| R5 | **No priests, monks or worshippers; no people in costume.** Animals only (the Fen and Lake pattern, `world-landmarks-pack.md:194`). A tea-house cat and a fox are the cast. | Cast list is a constant; no `src/people/` kit is loaded. |
| R6 | **No sacred music or prayer sound.** Wind in bamboo, footsteps, birds, one plain wooden bell at the tea house. No chanting, no gong, no "temple bell" tone. | Sound list in section 7. |
| R7 | **Nothing to climb or jump on that is sacred.** The posts are not perches: they have a collider only on their two feet, no ledge a cat could stand on (flagged for `climbing.js`, section 9, test 7). | Test: no `canReach` perch on any gate. |
| R8 | **One checked fact on a postcard, said by a person who can check it.** Not in a story line. (Section 6.) | The postcard is marked "check against a reliable source"; nothing ships until a native reader signs it off. |
| R9 | **A native reader looks at the finished pictures, the names and the words before the first public build.** I recommend this as a gate on release, not on design. | The owner arranges it (see D1). |

### Honest limit

Even the plainest red post-and-beam shape **reads as a torii to anyone who knows one**, and no amount of care changes that [J]. R3 removes the writing, the roof-ends, the rope and the setting, but it cannot remove the resemblance. That is why this is a decision for a person, not for me: either a native reader says "fine, it is a quiet walk under red gates, many Japanese hill paths look like this", or says "do not use that shape at all", in which case the world should not be built, or the posts become a different shape (a plain wooden post-and-lintel in unpainted cedar, section 3), which is the fallback.

### The recommendation (D1)

**Do not start this yet. Build it later, after a native reader has looked at this page and the three pictures** [J]. Reasons: (a) the research rates it highest-risk (`:66`) and puts it behind the wall, the terraces and the rock city (rows 1 to 3, `:138-140`; the pack, `:153-154`); (b) the cultural review takes calendar time and the research already advised starting it in parallel (`:181-182`); (c) nothing in this design is lost by waiting, and the code it would share (the long-walk, the instanced module, the bell) is better proven by the Great Wall first (research: "a one-place Great Wall prototype could be the first Around the World slice", `:183`). If the owner wants it sooner, the minimum is a short written read by one native speaker of: the name, the posts' look, the postcard wording and the two words *"given by villagers"*.

## 2. What the pitch needs that the game has, and what it does not

| The pitch says | What exists today | Evidence |
|---|---|---|
| "The long climb with small stops (an existing walk; a calm rhythm)" (`:60`) | **Yes.** The walk, rests (a bench sit) and an ordinary hill are all ordinary walk code. The Gorge already has a path cut in a slope that climbs in legs. | **[E]** `src/world/gorge.js:34` (the path "climbs in three legs"); new places register as one `AREA_LOADERS` row (`src/world/areas.js:56`, `gorge`) and one entry-module row (`areas.js:106`) |
| "A gate module (instanced). Cheap triangles." (`:65`) | **Instancing has precedent but no gate.** The rain rings are one `InstancedMesh`; the sky's distant things are one `InstancedMesh`. | **[E]** `src/weather.js:327,348`; `src/skylife.js:6` |
| "Jungle mist, Fen lanterns, Woods trees" (`:65`) | Mist is a fog tint (`weather.js:135-149`, a place's own `scene.userData.dayLook`); Woods trees exist (`areas.js:50`); **the Fen does not exist yet** (a proposal, `world-pack-ideas.md:87-94`), so there are no lanterns to reuse and the Hill Path must not wait for them. | **[E]** `weather.js:135-149`, `areas.js:50` |
| Jobs: carry, follow, search, needs-two (`:62`) | **Carry, follow and search are job kinds today.** Needs-two has only three moment kinds, `push`, `gate`, `calm`; a bell pull is a **fourth** (small shared-file edit) or reuses `calm`. | **[E]** `src/jobs/kinds.js:55` (`carry`), `:63` (`follow`), `:74` (`search`); `src/jobs/needstwo.js:19-23` (`MOMENTS`) |
| "A fox" | **A fox character already exists** in Snowville's gingerbread job (the fox sleeps by the brazier). Whether its rig is reusable is unchecked. | **[E]** `src/jobs/places/snowville.js:3-4` ("the fox sleeps in the brazier's glow"); reuse **[not verified]** |
| A tea house, bamboo | **Nothing.** | **[E]** `grep -ril "bamboo" src` finds no such place or prop (2026-12-09, hits are unrelated words) |

So: the climb, the carry, the follow and the search are cheap; the gate module, the bamboo and the tea house are the new art, and the bell pull is the one small code addition. No new verb, no new movement state.

## 3. The place (picture: `plan.png`)

**Size and shape.** A long thin place, about **60 x 130 m**, north (the top of the hill) up. The Reef is 96 x 84 m, Snowville 80 x 72 m (`src/world/reef.js:2`; `snowvilleplan.js:12` as quoted in `2026-12-09-dune-oasis-design.md:` section 2). One **S-shaped path of about 200 m** climbs **24 m** in total at **never more than 12 degrees** (the Dune doc's 30-degree sand ledge is a limit for a dune; a path a child walks for minutes should be gentler). Three flat stops: the **tea house** at the foot (start), a **rest bench** at about two thirds' height and a **lookout** at the top. One side track leads to the hidden bamboo grove. All numbers are **[J]** starting values to tune from pictures.

**The ground** is one vertex-coloured heightfield like the Reef's seabed and Snowville's `snowY` ground (the Dune doc, section 2); 0 extra meshes.

**The gates (instanced module).** One shared geometry: **two six-sided posts, two straight beams, two foot stones**, about **80 triangles**; **about 70 instances** on the path, one every 3 m on the steep bends and wider on the flat, each a little different in height, width and fade (matte red `#b6402b` in the picture, a few weathered paler) so it reads as villagers' gifts over time, not a factory row. One draw. The **fallback shape** (if a native reader dislikes the red) is the same module in unpainted cedar with a flat lintel. Nothing is on any post: no texture, no text, no plaque; a person's *gift* is told by a small plain **token at the foot** (a tied cloth, a coin stone, a clay cup: **placeholders**, chosen with the reader, **never writing**).

**Bamboo.** One instanced stalk (five-sided tapering tube, about 10 triangles) in two groves: a visible one beside the path and the hidden one (the search job), plus crossed leaf cards; about **300 stalks, 1 draw**.

**Tea house.** One small timber building with a deep veranda (about 1,500 triangles, merged), a bench, a low table, a tea tray stand, and the **village work bell** under its own small roof on a post at the tea-house yard, **not at a gate and not in a shrine** (R1, R6).

**Woods and hill.** Cedar-like trees from the Woods builder style (`src/world/woods.js` via `areas.js:50`), mossy rocks, a few steps cut in the steepest bend (0.2 m risers, a path not a puzzle).

**Allowed prop ids (R4):** `gate`, `bamboo`, `tree`, `rock`, `step`, `bench`, `teahouse`, `workbell`, `tray`, `token`. Nothing else is added without the reader.

## 4. Light and colour, kept apart from Firefly Fen (picture: `palette.png`)

Firefly Fen is **a proposal**, not code: "a soft, glowing marsh at night ... a path of paper lanterns" (`world-pack-ideas.md:89`), arc hook "waking the lanterns one by one" (`:91`), its look "emissive-sprite firefly swarm" and a night sky (`:94`); ranked 3 and recommended in the pack (`:183`, `:194`). The research asks for exactly this separation: "Firefly Fen has lanterns, so keep colour and light different" (`world-landmarks-pack.md:64`).

| | Firefly Fen (proposed) | Hill Path (this design) |
|---|---|---|
| Time of day | night, stars | **day**: soft morning to late afternoon haze, then a cooler "blue hour" at the top, **never dark** |
| Light source | emissive lanterns, fireflies (the glow is the point) | **daylight only**: dappled sun and fog tint, **no emissive lamp or lantern anywhere** |
| Palette | deep teal, amber, pale yellow | **pale green-grey sky, bamboo green, cedar green, packed earth, one matte red** |
| Sound | night insects, soft chimes | wind in bamboo, birds, footsteps |

**How:** the place sets its own `scene.userData.dayLook` (a green-grey fog colour and a fog distance a little nearer, `src/weather.js:135-149`), exactly as the Dune doc does for its tint (section 6, point 1). The "blue hour" (the fox's shy moment, section 6) is a **cooler fog tint eased by the walk's own second** (no real clock), the Dune doc's three-looks method. **Cost: 0 draws, 0 triangles.** No `Points` or glow material is needed, which is what keeps it visually and cheaply apart from the Fen.

## 5. The four jobs and the arc hook

Jobs reuse existing kinds (`src/jobs/kinds.js`). Where the research's job list is quoted, it is `world-landmarks-pack.md:62`. A new `src/jobs/places/hillpath.js` row follows the Gorge's shape (`src/jobs/places/gorge.js:41-171`, a data file of steps; its acts in a `...acts.js`).

1. **Carry a tea tray to the top, never rushing.** Steps: listen (the tea-house cat asks, a wave), `carry` with `grab: true` (take the tray from the stand), `carry` to the lookout where an old cat waits (`kinds.js:55`; the grab-then-deliver shape is Gorge's toy mouse, `gorge.js:171`). **"Never rushing" is design, not code:** there is **no timer, no spill, no tea going cold, no fail** (the carry kind has no such rule, `kinds.js:55-62`, so nothing to switch off); the tray steams more gently the slower she walks (a drawn cue only), and the rest bench halfway offers a sit with no effect on the job. A new **item mesh** (the tray) is one shared-file edit in `src/jobs/itemmeshes.js` (the Gorge's `toymouse` is the template, `itemmeshes.js:23,166`).
2. **Follow a fox along the path.** `follow` (`kinds.js:63`): the fox pads from gate to gate and **waits when she falls behind**, as Snowville's robin does (`snowville.js:3`); the fox is an ordinary fox (R4: no statue, no mask). It leads her to the foot of the side track (job 3).
3. **Find the hidden bamboo grove.** `search` (`kinds.js:74`): the grove is a side track found by following a trail of fallen leaves; no timer. A find is a reveal, not a dig.
4. **Needs-two: a village work bell with a rope that takes two to pull.** Two marks, two different cats at once, **never solo** (it falls to the 90-second give-up, `needstwo.js:11`: "nobody is ever stuck"); needs-two is behind `?needstwo=1` (`needstwo.js:2`). A **fourth moment kind** `bell` in `MOMENTS` (`needstwo.js:19`) or, with no edit, the `calm` kind's two marks with the bell as the drawn payoff. **It is a village bell at the tea house** (R1, R6): pulling it calls the tea-house cat's family to supper; no gate, no hall, no clap, no bow.

**Arc hook: the young fox who is shy of the dusk path.** *Kit*-style name **placeholder** (a native speaker chooses; "not an existing cat or person", the Dune doc section 4 rule; not checked against the codebase, since this is a placeholder). In a walk: at the foot the fox kit will not go past the third post because the evening is coming; the cat walks the path beside her (a `lead`-shaped step, `kinds.js:67`), and the fox goes up, and at the top she sits and the village's windows are lit. **Told in a walk, not saved** (the Aurora and Dune pattern: "each walk begins with the story fresh", Dune doc section 4). **No scary dark**: the dusk is the cool fog tint of section 4, never black, and the fox is shy, not frightened; she is never lost.

## 6. The postcard (facts flagged)

The game already gives a place's story "a postcard for the place's album" (`world-landmarks-pack.md:159`, section 4) and the album page holds "one true fact" (`:199`).

> **Postcard (draft, check against a reliable source before use):** "On some hills in Japan, long paths run under hundreds of red gates. People and businesses gave them, one at a time, over many years to say thank you. *Look for the little tokens at the foot of each one: every gate was someone's gift.*"

This is the research's fact (`:68`, "thousands of gates were given by people and businesses over the centuries, each with the donor's name") **simplified and with the donor's name deliberately left out**, because writing is excluded (R3). The "thank you" wording and the numbers are **my recollection, not verified**; a native reader should supply or correct them. **No real site is named on the card** (R2); whether to name the region at all is D2. Local words (a word for the path, the tea, the bell): **none planned**; if the owner wants any, they are placeholders and "spelt correctly, said right" (`:192`, 5.6).

## 7. Control, sound and reduced motion

No new verb: stick walks, the walk's one action button (A on a pad) is **Pick up / Put down** for the tray and **Pull** for the bell (existing prompt shapes). Phone at 390 x 844: the cat is about a fifth of the screen width and the near gate fills the top third, which is fine because the posts have a clear 2 m opening (`path.png`). Sound: wind, leaves, footsteps, birds, the bell's one plain knock; **no chant, no gong** (R6). Reduced motion: the steam, leaf sway and dapple hold still, as other places' effects do. No new gamepad mapping.

## 8. Switch, manifest, editions, save, size and budget

**`?hillpath=1`.** A flag module `src/hillpathflag.js` copying the Snowville and Moon shape (`src/snowvilleflag.js:1-30`, `src/moonflag.js:1-30`): **off by default** until the owner and the reader have seen the pictures (D1), turned on with `?hillpath=1`; plus a line in `areaShown` (`src/edition.js:43-48`, the `entry.flag === 'jungle'` pattern at `:46`) so the card, circle and purchase hide when it is off.

**Manifest.** One row in `features/worlds.json` (the Gorge's is at `:124`) and the hand tables `docs/new-world.md` lists. The tables are checked by `test/worldmanifest.test.js`, and a table a world rightly has no line in goes in `KNOWN_GAPS` (`test/worldmanifest.test.js:61`).

**Editions line** (drafted; not added by this PR). Match the neighbouring `place-gorge` line (`features/editions.json:25`):

```json
{"id":"place-hillpath","kind":"place","desc":"The Hill Path (a calm hill walk under red posts, tea house, bamboo, the shy fox)","area":"hillpath","switches":["?hillpath"],"default":"off until the owner and a native reader have seen it","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started; culturally sensitive, see the design doc's rules R1 to R9"}
```

`test/editions.test.js` fails without it.

**Save: none expected, for the walk itself.** The arc, the tray, the fox and the bell are walk-scoped. **A real world is different, and I state it plainly:** a new world needs `walks.hillpath` in `defaultState().walks` or the walk count becomes `NaN` for good (`docs/new-world.md`, "The hand tables the test checks"; the Dune doc, section 7, `src/progsanitize.js`), which is **a save-shape change** (`docs/save-format.md`; CLAUDE.md "Ask the owner first" item 1), so slice 1 as a real world **waits for the owner's yes**. As a **flag-only prototype** (no catalogue row, no map circle, the Garden and Skyreach pattern, the Skyreach doc section 8) it saves nothing. The flat-trace fixtures (`test/fixtures/flat-trace.*.json`) are untouched: no change to flat-ground physics.

**Size and start-up.** Everything lazy: one `AREA_LOADERS` row (`areas.js:56` shape) and one entry-module row (`areas.js:106`); nothing joins start-up. The recorded start-up is **625.93 kB** with 0.5 slack (`test/fixtures/startup-kb.json`), the ceiling 720 (`scripts/buildjson.mjs:28-37`, `MAIN_GZIP_CEILING_KB`); area ceiling `AREA_GZIP_CEILING_KB = 110` (`buildjson.mjs:54`). Estimate **12 to 18 kB gz** for the area chunk (plan, gate, bamboo, tea house, jobs, words) [J, measured in slice 1]; not a staged world (`STAGED_AREAS`, `buildjson.mjs:118`). **Start-up growth: 0 kB**; the shared edits (`edition.js` one line, `itemmeshes.js` one tray, `needstwo.js` maybe one kind) are tiny and `npm run headroom` decides.

**Triangles** (targets until slice 1 measures them; Snowville is the order of size, 47,400 / 6 meshes / 3 casters, `test/fixtures/area-budgets.json:159`, quoted in the Dune doc section 6):

| Thing | Triangles | How |
|---|---|---|
| Ground heightfield, path | 0 extra | vertex colours |
| 70 gates (80 triangles each) | about 5,600 | **1 instanced draw** |
| 300 bamboo stalks and leaves | about 4,000 | **1 instanced draw** |
| 50 cedars, 20 rocks | about 8,000 | merged tree and rock buckets |
| Tea house, bench, bell, tray stand, steps | about 2,500 | one merged bucket |
| Fox kit, tea-house cat, old cat, small birds | about 1,800 | creatures (cat-sized) |
| **Total** | **about 22,000** | [J] |

**Target: under 30,000 triangles, 6 meshes, 2 casters, 0 extra post-process draws.**

## 9. Test plan: a walk that cannot get stuck

All pure Node, in the area's own `test/hillpath.test.js` (a new test file is right here: a new area, not a beauty pass, CLAUDE.md "Rules") plus the manifest rows:

1. **Never-stuck flood** (the Gorge and Dune method, `2026-12-09-dune-oasis-design.md` section 8, test 4): flood the walkable grid on 0.25 m cells from the start spot; every free cell reaches the tea house and the lookout; **no pocket, no point more than 12 m from a flat spot**; the path is at least **2 m wide** everywhere (gates 2 m clear) and its slope never exceeds 12 degrees.
2. **The whole walk, simulated:** a fake stick walks from the start through the carry, the follow, the search and the arc (a `bot` on a bounded fake clock); it finishes in a bounded time and from **any** start spot the tea house is reachable. A seeded random walk of 200 seeds, 300 simulated seconds each, asserts she is always on a free spot.
3. **Posts never block:** every gate instance leaves the 2 m opening free, has colliders only on its two feet, and **no gate is a perch** (R7; a `canReach` sweep, `src/climbing.js` rules, **not read this session: slice 1 checks them**).
4. **Jobs:** the tray cannot spill or time out (no `failed` result from the carry step for any walk speed, `kinds.js:55-62`); the fox waits when she falls behind and `follow` has `failOnLose` off; the search has no timer; the bell moment gives up after 90 s alone (`needstwo.js:11`).
5. **Respect rules as tests (R1 to R6):** a words lint over **both word sets** (no series words, and a short banned list: worship, pray, shrine, temple, sacred, offering, bow, clap, charm, fortune, and any real shrine name), the allowed prop-id list (R4), the gate geometry has **no text or canvas texture** (R3), no `src/people/` kit is loaded (R5), no emissive material in the area (section 4), and a sound-name list (R6).
6. **Never player text into HTML** (`escapeHtml`, CLAUDE.md "Rules"); all strings are constants.
7. **Light and fog:** the place sets its own `dayLook` and the "blue hour" tint stays under a fixed darkness value (never black).
8. **Budget rows:** an `area-budgets.json` row and chunk size under the ceiling; `npm run headroom` unchanged.
9. **A picture sheet for the owner, and for the native reader,** at each slice end, from `tools/verify`, including the phone view.

## 10. Slices (weights as in `lanes.md`)

`test/fixtures/ops/lanes.md` lists the lane (E7, `:5`) but defines no weight scale; I use the Skyreach and Rock Canyon docs': **1 = about a day, 2 = two days, 3 = three to four days, 4 = a week** (`2026-12-09-skyreach-design.md` section 11). Each slice is one pull request behind `?hillpath=1` (default off) with a picture sheet. Total about **9 to 11 days** (the research's M, 11 days, `:66`). **Nothing starts before D1.**

| Slice | What | Weight | Needs the owner |
|---|---|---|---|
| **0. Review** (not code) | A native reader reads this page and the three pictures; the name, the posts' look, the postcard and the tokens are decided. | n/a | **Yes: D1, D2, D3** |
| **1. Layout** | `hillpath.js` plan and builder: heightfield, S-path, bounds, the instanced **gate module**, bamboo, trees, rocks, tea house (static), the `dayLook`, `?hillpath` flag, loader and entry lines, manifest row and `KNOWN_GAPS` or tables, editions line, budget row; the **flood-fill and respect tests**. A walk, nothing alive. | **3** | the `walks.hillpath` key if it is a real world (merge waits); the reader's yes before public |
| **2. Life** | The fox kit, the tea-house cat and the old cat; leaf and dapple effects, wind and bird sound; the rest bench and the cues; reduced motion and the phone pass. | **2** | the owner's look check |
| **3. Story** | The four jobs and the arc; the tray item; the bell (`needstwo` kind or `calm`); words in both sets; the bot-walk test; the postcard line. | **3** | the postcard wording (check facts); any saved record (not planned) |

A slice merges only on green required checks (CLAUDE.md); slice 1 carries a save-shape change if it is a real world and then **waits for the owner**.

## 11. Attacks and answers

1. **"Even plain red gates are a torii."** [J] Yes (section 1, "Honest limit"). That is why D1 puts a reader ahead of any code, and why a cedar-lintel fallback is drawn into the module.
2. **"Why include a bell, a fox and a tea tray: those are things you see in shrine places."** [J] Each is an ordinary village object here: a work bell at a tea house yard, a wild fox, a tea tray. The research itself uses the fox as a lead (`:60-61`). R1, R4 and R6 keep any rite out; the reader decides if the combination still tips over.
3. **"A hill walk is just a long walk: fun on the fifth visit?"** [J] Honest: low replay, as every story-in-a-walk. Its value is mood and the postcard, which the research rates **Value 4** (`:67`).
4. **"This is Firefly Fen in daylight."** [E, section 4] No glow, no night, no water, a different palette and no emissive material; a lint test enforces it.
5. **"It is more shared-file edits."** [E] Three tiny ones (`edition.js`, `itemmeshes.js`, maybe `needstwo.js`), each one line.
6. **"Privacy and security."** No player text, no network, no HTML interpolation, no storage beyond the walk count. Nothing touches Supabase.
7. **"Did you verify?"** The Gorge, needs-two, kinds, areas, weather, edition and budget files and the research sections were read this session. **Not verified:** whether Snowville's fox rig is reusable, the climbing rules for the posts, every real-world fact (all on the postcard), the exact chunk size and the sound names.

## 12. Decisions for the owner

- **D1. Build or not: recommend "not yet; later, after a native reader checks this page and the pictures".** A fair answer is also "never", and the doc loses nothing by waiting. If sooner, slice 0 (the reader) comes first. **Likeliest to change.**
- **D2. The posts' look: plain matte red post-and-beam (recommended) or the cedar-lintel fallback, and whether the postcard names a region** (recommend: "some hills in Japan", no site name). **Likeliest to change.**
- **D3. Animals only, no people** (R5; recommended), and the **tokens** at the foot of each gate (cloth, cup, coin stone) as the "given by villagers" cue, decided with the reader. **Likeliest to change.**
- **D4.** A village **work bell at the tea house** for the needs-two job (recommended), reusing `calm` first and a `bell` kind only if wanted.
- **D5.** Colour and light kept apart from Firefly Fen (day, one red, no emissive): recommended; if the Fen is built first, re-check the pair side by side.
- **D6.** `?hillpath=1`, default off; **no catalogue row and no save** for the prototype slices; a real world needs `walks.hillpath` and the owner's yes.
- **D7.** The name: a **placeholder** (*The Long Hill*) and the fox kit's name, both chosen with a native speaker.
- **D8.** Order: after the Great Wall, the terraces and the rock city, as the research ranks it (`world-landmarks-pack.md:138-141`).
