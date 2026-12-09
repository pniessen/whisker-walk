# Skyreach: a one-island wind-glide prototype (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-skyreach`. Docs only: nothing in `src/`, `test/` or `features/` changes. Source idea: `docs/research/2026-12-08-world-pack-ideas.md:142` (section 8, Skyreach) and its ranking row at `:186` (rank 6 of 10, "New movement, but the riskiest; do a one-island prototype first"). Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a spec this session (file and line named), **[J]** my judgment. Pictures: `tools/verify/skyreach-mockups/{plan,section,phone}.png` (not in git; page `tools/verify/verify-skyreach-mockups.html`). They are flat 2D paintings that show composition and sizes, not the game's renderer or final art.

This page designs **the prototype only**: one island, one updraft, one glide to a second ledge. It is the cheapest honest test of the one idea the research could not price, "does a wind glide feel good and can it never go wrong". It is not the five-island world; section 11 says what would have to be decided before that.

## 1. What the prototype is, and the verdict

The research row (`world-pack-ideas.md:142-153`) promises "a glide state (gentle arc) and wind pillars, plus a camera that never looks straight down", names the risk ("a drop that looks like a fall conflicts with the anti-goals; gliding needs a new movement state, a camera fix, a never-stuck test and gamepad/phone control passes", `:150`) and guesses "a save-free build but a physics row change touches shared files" (`:150`). I checked each of those against the code:

| The research says | What the code says | Evidence |
|---|---|---|
| "Reuse the Moon's low-gravity physics rows" (`:148`) | **Do not.** The row table is a "frozen table of the places that move differently", read at **one** site, and a row changes the *walk's* hop and pace, not a flight. A glide is not a bigger hop. | **[E]** `src/placephysics.js:1-6, 9-13` (Moon row `hopHeightMul: 4, hopTimeMul: 3.6`) |
| "A glide needs a new movement state" | **Already has a precedent**: the Moon's **bound** (a pounce at a run becomes a carried ballistic arc; the player is halted, the cat is moved by the module, the height is a drawn lift). It is exactly "a movement state that cannot stick". | **[E]** `src/world/moonbound.js:1-17`, `src/world/moonboundlive.js:1-17` |
| "A physics row change touches shared files" | A new row is **not needed**. A glide hook is the Moon's way: hung on the walk through `session.traversal`, in the area's own file; the shared files gain at most two one-line options (section 4). | **[E]** `moonboundlive.js:3-6` ("hangs a copy of the walk's `session.traversal`") |
| "A camera that never looks straight down" | The camera's pitch is clamped at **-0.25 to `PITCH_MAX` 0.85 rad** (about 49 degrees down) for every place; that is *not* straight down, but over an island that is a long look at a void. Skyreach needs its own, lower cap. | **[E]** `src/player.js:20-22, 746, 831` |
| "Likely save-free" | **True for the prototype** if it is built like the Secret Garden: no catalogue row, no `walks` key, no map circle. **False for a real world** (section 8). | **[E]** `src/progrecords.js:40-41`, `test/worldmanifest.test.js:61-73` |

**Verdict.** Build the prototype, behind `?skyreach=1`, as a **no-catalogue, save-free place** (the Garden and the Upstairs are the precedent), with a **button-press glide along an authored arc to a fixed landing spot**, never free flight. That shape cannot fall (there is no fall state), cannot miss the ledge (the landing is chosen at take-off and is always a free spot), and reuses a pattern the game already ships and tests (the Moon's bound, the path rides). If the owner dislikes how the glide feels after the picture-and-film review, the whole prototype is one lazy chunk and a flag: it can be deleted at no cost to the game. That is the point of doing one island first.

## 2. The one island: layout and sizes

Pictures: `plan.png` (top down) and `section.png` (side). All numbers are **[J]** starting values for slice 1 to tune.

- **Island A (the home island).** An irregular oval about 32 x 26 m of grass, a short packed-earth path, three sky-flowers, Wisp's resting cloud (section 6), the updraft pad on the east lip. The walkable **bounds** are the oval inside the rim; a rim of **cloud puffs** (soft, visible, about 1.2 m wide) sits on it. Pressing into the rim eases her back (the collider-push the game already does), no edge, no fall, nothing to read as a drop.
- **The updraft pad.** A pale disc, radius 2.2 m, on A's east lip, with a visible rising column (white streaks, a slow spiral of leaves). Walking onto it shows one button, **Glide** (section 5). Nothing happens by accident: a cat who just walks over it is not carried; the child must press (the same rule as the path rides' "board" press, **[E]** `src/world/pathride.js:1-17`, `snowvillesledlive.js` pattern).
- **Landing ledge B.** A smaller oval, about 18 x 14 m, **18 m east of the pad, at the same height as the pad** (`section.png`: she rises 4 m and settles gently). It holds the bell (hop to ring, section 6), a second pad on its west lip that glides her **back** to A (so the prototype is a loop she can play for ever), and a bench-sit spot.
- **The sea of clouds.** Below both islands is one big soft cloud plane (a flat painted layer, the camera never sees "ground" below it). It is scenery only: nothing walks on it and nothing can reach it.
- **The gap and the lift.** Pad to ledge is **18 m** across, **6 s** in the air in total: **2.5 s** rising 4 m in the updraft (a slow lift, a drawn height only), then **3.5 s** gliding on a shallow arc that descends 4 m over 18 m (a glide angle of about **13 degrees**, never steeper than 25, `section.png`). For comparison the Moon's bound is 1.08 s and about 5-9 m (**[E]** `moonbound.js:3-5`); the glide is deliberately slower and longer because its job is a view, not a jump.
- **Space and size.** About 70 x 40 m in all, inside the smallest of the existing places (the Garden is far smaller, the Moon's plain is 130 m, **[E]** `area-budgets.json`, moon note: "the 130 m ground plane").

The island is a **flat plain** (no height field), like the Garden: it keeps the ground code trivially the same (`createGround(...)` flat) and the never-stuck test (section 10) a pure 2D flood.

## 3. The glide as a movement state (what it touches)

**Design in one line:** a glide is a **carried arc** with a take-off at the pad, a **fixed landing spot chosen at take-off**, a **drawn lift** (render only), and a **small steering corridor** (plus or minus 2.5 m sideways). It is the Moon's bound with a longer, slower arc and a fixed destination. It is *not* a physics state: the player never has a vertical velocity, never falls, and never reads gravity.

**State machine** (pure rules in `src/world/skyglide.js`, no THREE, no clock, no random number, as `moonbound.js` is **[E]** `moonbound.js:1`):

| State | Enters when | Leaves when | What moves her |
|---|---|---|---|
| `idle` | the walk starts, or she lands | she stands on a pad and presses Glide | the player (ordinary walking) |
| `lift` | Glide pressed on a pad | 2.5 s pass | the module (drawn height rises 4 m; x/z barely move, a gentle drift toward the landing) |
| `glide` | the lift ends | the arc reaches the landing spot (about 3.5 s) | the module (x/z along the arc toward the landing; the stick bends the line within +-2.5 m, **never the end**) |
| `land` | arc end | 0.4 s ease-down | the module (height eases to 0; the walk's own landing thump, dust and haptic play, as on the Moon, `moonboundlive.js:12`) |

**Never-stuck and never-falls rules (the anti-goals, `world-pack-ideas.md:52-57`):**

1. **There is no fall state.** She is never un-supported: before `lift` she stands on a pad, during it she is carried, after it she stands on a free spot.
2. **The landing is chosen at take-off** from a precomputed list (the pad's own partner and the hop-off spots, as `hopOffSpot` picks "the nearest of the precomputed free spots", **[E]** `src/world/pathride.js:15, 160`), so a glide cannot end in a collider or the rim. The steering corridor only changes where she is *along the way*; the last 1.5 m of the arc is straightened onto the landing spot.
3. **A glide always ends**: a hard cap (`GLIDE.maxSec` 9 s) and an end-of-arc rule, both pure and tested (section 10). If anything is off (a frame hitch, a tab hidden, a reduced-motion skip), the cat is **placed** on the landing spot, never left mid-air. The game already has this stance: "`halt()` ... is what guarantees no stuck-in-air state" (**[E]** `src/player.js:774-784`).
4. **No height ever reaches the finds or the perch chain**: the lift is drawn through `session.hopLift`, which `avatarBaseY` adds and nothing else reads (**[E]** `src/game/avatar.js:36-42`), and the glide's own height is read by nothing but the glide, as the bound's `boundY` is (**[E]** `moonbound.js:13-15`, and `test/moonbound.test.js` greps the sources for it).
5. **A button, not a tilt.** The glide begins on a press she chose; it cannot start from sliding, bumping or a missed jump.

**The touch list (grep-checked, this is the honest cost):**

| File | Touch | Size |
|---|---|---|
| **New** `src/world/skyglide.js` | pure rules above | about 150 lines, 1.2 kB gz |
| **New** `src/world/skyglidelive.js` | the hook: hangs on `session.traversal`, halts the player, carries the cat, sets `session.hopLift`, the camera ease, words | about 170 lines (the bound's is 193, **[E]** `wc`) |
| `src/player.js` | the pitch cap. Today `PITCH_MAX = 0.85` is one module constant used by two clamps (`:22, 746, 831`). **One-line change:** the clamps read `api.pitchMax ?? PITCH_MAX`, the glide sets it to 0.45 in Skyreach. `player.js` is in `scripts/filesize-baseline.json`: the edit must be line-neutral (**[E]** CLAUDE.md "filesize"). | 0 net lines |
| `src/playercamera.js` | none expected: the rig already follows a drawn lift (`update(av, gr, dt, yaw, pitch, floatCfg, floatLift, climbOff, ...)`, `:259`) and the Moon's bound already eases the camera to 60 percent of the lift (`moonboundlive.js:8`). Reuse that number. | 0 |
| `src/placephysics.js` | **no row** (the glide is not the walk's hop; a row would also need the one reading site `placephysics.js:5` to learn about it). The walk's pace stays 1.0. | 0 |
| `src/game/walk.js`, `interactactions.js`, `tips.js` | none: the glide takes the walk's press through the hook, as the bound does (`moonboundlive.js:8-9`: "a press while she is in the air is swallowed"). | 0 |
| `src/world/areas.js` | one loader line and one entry-module line (`areas.js:45, 98` show the Garden's two lines). | +2 |
| `src/bootprefetch.js`, `features/editions.json` | the dev-start prefetch line and the editions line (section 7). | +2 |

**Compare, and why not those.**

- **The Moon (low gravity).** Its row (`placephysics.js:10`) lets any pounce at a run become a bound. That makes a *general* mover (anywhere on the plain). Skyreach wants a *place-bound* ride: a glide only from a pad. The Moon's code is the template for the hook, not for the rule.
- **The Gorge (leaping).** The Gorge's leaps are ordinary pounces up a cliff path with real height changes, `gorgeshape.js` (the legs, hairpins and ledges). Skyreach has no steps and no height field; the thing the Gorge teaches is that the **never-stuck sweep must include every ledge** (section 10).
- **The path rides** (`pathride.js:20-24`, boat, cart, sled) are the closest to "carried, cannot be stuck, always can hop off": a glide is *a ride on an arc through the air*. If slice 2's hook feels heavy, the fallback is `SPECS.glide` (a non-loop spec with a drawn lift) and a posAt along the arc; it uses code that is already tested (`test/pathride.test.js`).

## 4. The camera (never straight down)

- **Pitch cap 0.45 rad (about 26 degrees down)** in Skyreach, instead of 0.85 (`player.js:22`). The camera sits behind and a little above her; over the cloud sea she sees the next ledge and sky, not the void (`phone.png`: the horizon is mid-screen and the next ledge is on it).
- **During the glide** the camera follows 60 percent of the lift, as the bound's does (`moonboundlive.js:8`), and the pitch is eased **toward** level (never down) so she is never seen from above over nothing. The pull-in that stops the camera going through colliders (`playercamera.js:271`, `cameraPullScale`) is kept; there are no colliders in the sky except the rim.
- **Reduced motion:** the glide is simulated and **not drawn** (no lift, no camera ease), exactly as the bound does (`moonboundlive.js:15`): she is placed on the landing after the same 6 s with a soft chime. Nothing is hidden from her: the arc is still the route.
- **No dizzy**: no roll, no bank, no parallax spin, no screen shake. The updraft's streaks are slow (at most 0.5 turn per second).

## 5. Control: keyboard, gamepad, phone

The glide adds **one action and no new stick behaviour.** [J]

| Input | Before the glide | During it |
|---|---|---|
| Keyboard | walk as usual; on the pad the walk's one action key (the same key as "board") reads **Glide** | arrows / WASD bend the line within +-2.5 m; a second press does nothing (swallowed, as `moonboundlive.js:8-9`) |
| Gamepad | the walk's action button (A) reads **Glide**; the stick walks | the left stick bends the line; the right stick orbits the camera within the new cap; **nothing else** is needed |
| Phone | the walk's one action button becomes a big **Glide** on the pad (`phone.png`, bottom right, 80 px); the stick walks | the stick bends the line; no second button, no hold |

- Why one press and not a held "glide": a held button is the one thing a 9-year-old on a phone drops mid-air and the game then has to decide what that means. A press that commits an arc has nothing to drop.
- The prompt says **Glide** (an action noun the HUD already shows for rides, as "Board" does), one line in each word set (section 6), and no tutorial toast: the pad's column, the cloud puffs and Wisp's nudge teach it (the guidance ladder in `docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md`: want, path, help, no toast).
- **Co-walk**: one glider at a time per pad (`session.fair.riding`-style, the same record the sled uses, `aurora-bay-design.md` section 2); a partner on the ground sees her in the air. Needs-two is off by default today, so it is not relied on.
- **Board** and Android: the same one action; **verify on the Board build in slice 2**. [J]

## 6. The arc hook: Wisp, the baby cloud

The research gives the story (`world-pack-ideas.md:145`): "*Wisp*, a baby cloud who has lost her puff; the cat walks the islands collecting breezes in a ribbon until the cloud floats up and rains a rainbow." For the prototype, two islands and three sky-flowers are enough for a **walk-scoped** version of the same story, told in the "no save key" way the Aurora design already uses (`aurora-bay-design.md` section 4).

- **Name check.** I grepped `src`, `docs` and `features` for `wisp`: the only hits are a candyfloss "wisp" as a variable in the Fairground's code (`src/fairgamefinds.js:3, 21`), no character, no story. "Wisp" is free. It is not a cat or person name and has no series word.
- **The story in one line.** Wisp is a small cloud who cannot float yet; she rests on A. The cat gathers **three sky-flowers** (each is a puff of breeze), and each time one is collected a breeze ribbon grows on Wisp. When all three are in, the cat glides to B and rings the bell with a hop; Wisp rises, rains a small rainbow across the gap (a drawn arc, a chime, once), and drifts back down. No score, no timer.
- **Told in a walk, not saved.** Each walk Wisp starts timid; it resets next walk. **No save key** [E for the pattern: Aurora Bay section 4]. The "found" state lives in the area's own life closure.
- **Words.** One short line per beat, both word sets (the series switch, `src/clanwords.js`, `src/offclanwords.js`); no clan or series words (a lint test, as other places have). Prompts "Glide", "Ring the bell"; one line each for the three beats. Strings are fixed constants: **no player text reaches HTML** (CLAUDE.md "Rules").
- **Things to do** (the research lists four, `:146`; the prototype keeps what two islands can carry): (a) glide between the two ledges (the verb); (b) gather three sky-flowers; (c) ring the bell with a hop (the walk's own hop, onto a low perch the bell stands on, `climbing.js:358`, `canReach`); (d) cut: "rescue a kite" needs a peak, which is island 3 or more.

## 7. The `?skyreach=1` switch, and the editions line

**The switch.** `src/skyreachflag.js`, a copy of the Moon's shape (**[E]** `src/moonflag.js:1-30`): `skyreachOn()` reads `?skyreach` from the address at call time, never at import. **The difference from the Moon:** the Moon is "ON in a browser (`?moon=0` turns it off)"; Skyreach is **OFF unless `?skyreach=1`** (a prototype nobody sees until the owner says so). `setSkyreach(value)` for tests, `skyreachShortcut()` for the walk's dev start, which is the only way in (below). The wiring is the Moon's and the Upstairs': the dev start in the walk's own start code (`src/game/walk.js:265`) and a boot prefetch line (`src/bootprefetch.js:14, 30` for the Moon); `areaShown` (`src/edition.js:43-48`) is for catalogue rows and the prototype has none, so it is not touched.

**How a child gets there.** Nothing. No signpost, no map circle, no gate, no catalogue row: the prototype is started by `?skyreach=1` in the address (the developer shortcut that `moonShortcut()` shows, `moonflag.js:22-30`), the way the Upstairs is behind `?upstairs=1`. A child on a normal address never sees it. This is the whole reason the build is save-free (section 8).

**Editions line** (`features/editions.json`; a new feature needs its line or `test/editions.test.js` fails, CLAUDE.md "Rules"). Drafted to match the neighbouring `den-upstairs` shape (`editions.json:48`); not added by this PR:

```json
{"id":"place-skyreach","kind":"place","desc":"Skyreach prototype: one cloud island, an updraft and a wind glide to a second ledge","area":"skyreach","switches":["?skyreach"],"default":"off; ?skyreach=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started; prototype only, no catalogue row"}
```

**Manifest.** `features/worlds.json` has one row per world (`docs/new-world.md`); the Garden, the Upstairs and the Playroom are listed in `KNOWN_GAPS` for the tables they rightly have no line in (`test/worldmanifest.test.js:61-73`), each with a written reason. A Skyreach prototype area gets the same: a `skyreach: { catalog, walks, region, map, layout, land, icon, jobplaces, jobloader, picture, thumb }` entry with the reason "a flagged prototype, reached only by `?skyreach=1`". This is a test-file edit and a manifest row, both done in slice 1 of the build, not here.

## 8. Save: none expected (and the flag for the owner)

**Prototype: none.** Every state is in the walk's memory: the flowers collected, the breeze ribbon, whether the bell has rung. No `walks` key (`completeWalk` takes `countArea: false` for places that count no walks, `src/progrecords.js:40-41`; the Garden is the precedent, `test/worldmanifest.test.js:72`), no `STORY_PLACE_IDS` record (`src/placestory/save.js`), no sanitizer change, no journal page, no find, no outfit. `docs/save-format.md` is unchanged and the flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical (the prototype is not reachable from any trace: its flag is off).

**OWNER FLAG. A real Skyreach world needs save keys.** If the prototype is liked and becomes a world (a map circle, a price, a gate, a catalogue row), `defaultState().walks` gains a `skyreach` key, because without it "the walk count becomes `NaN` for good" (**[E]** `docs/new-world.md`, "The hand tables the test checks", `defaultState().walks`, and `test/worldmanifest.test.js:123-131`), and a saved Wisp story would add a key in `STORY_PLACE_IDS`. **That is a save-format change and waits for the owner's explicit yes** (CLAUDE.md, "Ask the owner first", item 1). Also in the same category if wanted: a collectable sky-flower find (an id in an existing allowlist) or "Wisp remembers you". None is in this prototype.

## 9. Size and start-up

- **Start-up growth: 0 kB** target (the job allows under 0.5 kB; the build's recorded start-up is **625.93 kB** with 0.5 slack, `test/fixtures/startup-kb.json`, and the 720 kB ceiling is not touched). Everything is a lazy chunk (one `AREA_LOADERS` import, `areas.js:45` shape). The flag module and the one prefetch line are well under 0.1 kB gz.
- **The area's chunk** [J]: plan and parts 4 kB, glide rules 1.2, glide live 2.5, Wisp and words 1.5, sky and cloud sea 1.5; about **11 kB gz**, far under the ordinary area ceiling (`AREA_GZIP_CEILING_KB`, `scripts/buildjson.mjs`). It is not a staged world (`STAGED_AREAS`, `buildjson.mjs:118`).
- **Triangles / meshes** [J]: two flat islands (about 600 triangles each in a merged ground/paint bucket), the cloud-puff rim (about 300), the cloud sea (one flat plane of puffs, about 400), pads and columns (about 150), the bell (50), flowers (150), Wisp (a few puffs, 200): **about 2,500 triangles, 6 meshes, 3 draws**, a row of its own in `test/fixtures/area-budgets.json` (a new area needs one; the Moon's note shows the format, `:124-128`). The iPad 7 has room (`world-pack-ideas.md:139` rates Dune Oasis heat-haze fill-rate as the costly one; this world has no haze).
- **The sky.** Use `skyBackground(top, horizon, warm)` with the sunrise-gold `warm` band (`src/render/sky.js:211-266`, the Seaside's and Lighthouse's low-sun band) and a few camera-hung cloud quads (the Moon's sky pattern: `moonsky.js:1-8`, "all of it hangs on the camera ... no random number (a seeded stream)", `mulberry32` in `src/rng.js:1`). Lite rung halves the clouds; reduced motion holds them still.

## 10. Test plan: "a walk simulation that cannot get stuck"

New test file for the prototype (a new test file is right here: a new area, not a beauty pass, CLAUDE.md "Rules"): `test/skyreach.test.js` plus `test/skyglide.test.js` for the pure rules. All pure Node, no browser.

1. **The never-stuck sweep** (the strongest test, modelled on `snowvilleskis.test.js` and the Garden's flood-fill): from the spawn, flood the walkable region of A and B on a 0.25 m grid with the area's own colliders and bounds; assert that (a) every free point is reachable from spawn, (b) every pad's centre, every hop-off spot and the landing spots are free and inside the bounds, (c) both islands are mutually reachable **only through the glide** (the gap is the point), and (d) no free point is a dead end smaller than the cat's footprint.
2. **The glide simulation**: drive `skyglide.js` for every steering input pattern (full left, full right, alternating, none, a frame of NaN, a 5 s hitch, reduced motion, hidden tab) from each pad; assert the cat **always** ends standing on the precomputed landing spot (within 0.05 m) within `GLIDE.maxSec`, that the lateral offset never exceeds 2.5 m, the descent angle never exceeds 25 degrees, the height never goes below 0 or above 4.5 m, and **no frame places her outside the bounds or inside a collider**.
3. **A seeded "random walk" of the whole place**: 200 seeds of a bot pressing random keys and Glide for 300 simulated seconds; assert after every step she is supported (on a free spot, or in a glide with a live landing target) and that glides end. This is the "walk simulation that cannot get stuck", and it is the test the research asked for ("a never-stuck test", `:150`).
4. **No height leaks**: grep the sources (`readSource` from `test/helpers/readsrc.js`) that nothing but `skyglide.js` / `skyglidelive.js` reads the glide height (as `test/moonbound.test.js` does), and that `perchY` is never written by the glide (the finds and the perch chain must not see it, `player.js:150-168` explains why a hop is a render offset and not `perchY`).
5. **Camera**: with `pitchMax` 0.45, a stream of pitch-down input never takes the pitch below the cap (and not above it in the glide); with Skyreach off, `PITCH_MAX` is 0.85 exactly (the Moon, the Gorge and every other place unchanged: a one-line test).
6. **Gates**: manifest (`KNOWN_GAPS` entry with a reason), editions (the line above), budgets (the new row), words lint in both sets, the htmlsink scan (no new interpolation), `typecheck`, `filesize` (the `player.js` edit line-neutral).
7. **Pictures** for the owner's review (the real renderer this time): a still of each pad and a short film of one glide at 960 x 540 and at 390 x 844 from `tools/verify` (`scripts/record-page.mjs`), before slice 2 merges. **Not covered by any test**: how the glide *feels* (a child's judgment), and the camera on a real phone.

## 11. Slices (weights 1-4)

`test/fixtures/ops/lanes.md` does not define a weight scale (I grepped it); I use **1 = about a day, 2 = two days, 3 = three to four days, 4 = a week** as the Aurora design's slice sizes do (`aurora-bay-design.md` section 9). Each slice is one pull request, behind `?skyreach=1`, and ends with a picture sheet. Total about **9 builder days**, against the research's 18 for the whole world: this is half, and it is the half that holds the risk.

| Slice | What | Weight | Done when |
|---|---|---|---|
| **1. Layout** | Pure plan file (the two islands, rim, pads, hop-off spots, flowers, bell, spawn, bounds); the flat ground; the cloud sea; the sky; the flag, the loader and entry-module lines, the manifest `KNOWN_GAPS` row, the editions line, the budget row; the **never-stuck sweep** (test 1). Walkable, nothing glides yet. | **2** | the owner can walk both islands by address (`?skyreach=1`); a picture sheet; sweep green |
| **2. Glide** | `skyglide.js` and `skyglidelive.js` (section 3), the pitch-cap option in `player.js` (line-neutral), the camera ease, reduced motion, the glide simulation and the random-walk tests (tests 2-5), gamepad and phone passes, a film. The riskiest slice. | **4** | the glide works from both pads on keyboard, pad and a phone; the walk simulation is green; the owner has watched the film |
| **3. Life** | Wisp (cloud puffs, a small idle), three sky-flowers, the bell, the rainbow, sound, the wind in the grass (flat painted streaks), the lite rung and reduced motion; the two-word-set strings. | **2** | the place feels alive without a score; picture sheet |
| **4. Story** | Wisp's walk-scoped beat (section 6), the guidance nudges (want, path, help), the words lint, one iPhone run. **Stop at the owner's yes** for anything saved (section 8). | **1** | a child can finish the little story in one walk; nothing is saved |

**What it unlocks.** If the glide is good, the research's five-island world is "more islands plus slice 2's code unchanged", about 9 more days, and the save change of section 8 becomes the owner's decision. If it is not, the prototype is deleted and the game is unchanged.

## 12. Attacks (anti-goals, cost, co-walk, fun) and answers

1. **"A glide looks like a fall."** [J] The arc rises first (4 m up), then settles; it is never steeper than 25 degrees, the camera never pitches below 26 degrees down, the cat is drawn in the existing extended-body shape, and the destination ledge is on screen the whole time (`section.png`). Judge from the film before slice 2 merges.
2. **"Can she be stuck on an island?"** No: the glide pad is always on the walkable area, both islands have a pad back, and the sweep and the random-walk test prove it (section 10).
3. **"Can she fall off the edge?"** No fall state exists; the rim is bounds plus a collider-push, and the puffs are drawn.
4. **"A sky world has been tried and the 'sea of cloud' is a void."** [J] The cloud sea is one big painted plane with a visible horizon, never a drop; the camera cap keeps it at the edge of the picture.
5. **"This is a Moon bound with a hat."** [E] Partly, and that is the strength: the bound is proven, tested and already on every platform (`moonboundlive.js`); the new part is the pad (a place-bound ride) and the camera cap.
6. **"The pitch cap touches `player.js`, a held file."** [E] One line, line-neutral, in the two existing clamps; not a physics row. If the owner would rather not touch it, the glide hook can instead clamp the pitch from its own `update` each frame (a later frame correction, slightly less clean).
7. **"Fun on the fifth visit?"** [J] **The weakest half**, as with the slide in Aurora: two islands and a loop. The prototype's job is the *feel* of the glide, not replay. A five-island world fixes it with variety (any order, a different lift and wind per island).
8. **"Co-walk: two cats, one pad."** One glider at a time per pad; the other waits or goes the other way. Not blocking.
9. **"Phones: a small cat in a big sky."** The camera pulls out a little for the glide (the bound's 60 percent follow) and the button is 80 px (`phone.png`); judge from a real phone before slice 2 merges.
10. **"Privacy and security."** No player text, no network, no HTML interpolation, no new storage, nothing in Supabase. The flag is read from the address at call time like the others.
11. **"Did you verify the claims?"** The files and lines cited were read this session. **Not verified**: the exact gzip size of the chunk (slice 1 measures it), whether `session.traversal` can be hung before a walk's first frame in an area with no `traversal` data (the Moon does it, `moonboundlive.js:3-6`; slice 2 checks), and the Board build's action button (slice 2).

## 13. Decisions for the owner

- **D1.** Build the one-island prototype, behind `?skyreach=1`, as a **no-catalogue, save-free place** (default), or skip it. **Likeliest to change:** whether it should instead be a normal world with a map circle (that needs the save keys of section 8 and the owner's yes).
- **D2.** The glide is a **press on a pad that commits an authored arc to a fixed landing** (default; cannot fall or miss), not free flight with a stick. **Likeliest to change:** a free-steering glide is more fun but is the research's highest risk and not what this prototype tests.
- **D3.** The camera's pitch cap is **0.45 rad in Skyreach only** via a one-line, line-neutral option in `player.js` (default), or a per-frame correction from the glide hook (no shared-file edit, a little less clean). **Likeliest to change:** the owner may prefer the no-touch version.
- **D4.** Wisp's story stays walk-scoped and unsaved in the prototype (default). A saved Wisp (a story record or a find) is a save change and waits for the owner's yes.
- **D5.** The prototype's size ceiling (about 2,500 triangles and 11 kB gz) is a target, not a promise; slice 1 measures and records.
- **D6.** Order against the cat-motion lane: slice 2 may use the existing pounce/land poses and the sit pose as a stand-in; the extended-body shape from the jump round (`2026-12-07-cat-jump-design.md`) can swap in later and is not a gate.
