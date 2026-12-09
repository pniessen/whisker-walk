# The Ride pack (design only, 2026-12-09)

Status: design. No code, test, fixture or save key changed. Bundle idea 7 in `docs/research/2026-12-08-world-pack-ideas.md:307` ("Ride pack: two or three extra rides or toys (a skis-and-snowmobile run, a Viking boat sail, a hot-air balloon lap), with matching outfits", for the younger player, "Experience (no stats)", effort M 7 to 10). Its rank is 8 of 10, "Builds on designed rides; wait for them to ship free first" (`:325`). Players: a girl of 11 and a boy of 9 (`docs/superpowers/specs/2026-11-27-snowville-skis-snowmobile-design.md:3`).

Nothing here is a purchase flow and no price or real-money wording is proposed. Selling anything at all, and where, is the owner's open question (`docs/research/2026-12-08-world-pack-ideas.md:337`, HELD); this design says only what is *in* the pack and how it plays.

Ground rules this design keeps (`docs/research/2026-12-08-world-pack-ideas.md:289-292`): cosmetic or experience only; nothing that raises a stat, speeds a rank or gives an edge; nothing needed to finish the free game's stories; no random reward; seen before it is had.

## 1. The finding that changes the question: all three designed rides already ship, free

The research was written before checking `main`. Checked now, on `origin/main` at `510243c0`:

| Ride | Built and free today | Where |
|---|---|---|
| Skis | yes: plan, parts, live, words | `src/world/snowvilleskisplan.js:1-8`, `snowvilleskislive.js`; the Ski Goggles find is `skigoggles` (`src/foundwear/face.js:27`), also on the bench after 3 runs (`snowvilleskisplan.js:26`); 3 paws once (`snowvilleskislive.js:135`) |
| Snowmobile | yes: closed loop, **two laps** (`snowvillemobileplan.js:33`, the design said one loop, `2026-11-27-snowville-skis-snowmobile-design.md:35`), a second cat takes the back seat (`snowvillemobileplan.js:6`, `seatRecord` `:46`, `SEAT_IDS` `:90`); the Snowmobile Helmet find is `snowhelmet` (`src/foundwear/head.js:42`, bench after 3 rides `snowvillemobileplan.js:58`) | `src/world/snowvillemobile*.js` |
| Viking boat | yes: `vikingBoat` in `src/world/fairrides.js:1209`, rules `RIDE.BOAT_*` (`src/fairsimconst.js:103`), 6 paws, twice a walk (`docs/superpowers/specs/2026-11-28-viking-boat-design.md:16`) | Fairground, at `BOAT_AT` (`src/world/fair.js:94`) |

The Snowville place line already says "sled, skis" (`features/editions.json:18`). So the research's condition ("wait for the designed rides to ship free first", `:325`) is **already met**, and it turns the question round: these three are children's free things now, and the research promises "the free game is whole" (`:333`) and "free arcs stay free" (`:306`). Moving a ride that children already have behind a pack would take something away. **Recommendation 1: skis, snowmobile and Viking boat stay free, untouched, and are not in the pack.**

What a pack can honestly hold, then:

- **In the pack (new):** the balloon lap (section 4) and, only if the owner wants a pack of two rides, one more new ride (section 3.2). Plus the matching outfits (section 5).
- **Free, stays free:** skis, snowmobile, Viking boat, and their three finds (goggles, helmet; the boat has no find today, only paws).

Honest warning: with only one or two new rides the pack is thin next to the research's value score of 4. If the owner thinks one ride is too little to sell, the better path is to ship the balloon lap **free** too and let the pack be the outfit sets plus later rides. That is a different recommendation the owner may well prefer (it is the cheapest, and the research ranked this bundle low, 8 of 10, `:325`).

## 2. What is already built and can be reused

| Piece | What it gives | Cite |
|---|---|---|
| `pathride.js` | A path-following ride with a spec (speed range, lane width, loop, accel); a cat can always hop off. The `boat` spec (0.6 to 2.0 m/s, `loop: true`, no lane) is the gentlest one, and was made for slow rides | `src/world/pathride.js:20-24`, hop-off rule `:17` |
| Snowmobile plan shape | Pure plan file (no THREE, no clock), a closed ring from `chaikinClosed`, two seats as plain records a partner device reproduces, a flood test of hop-off spots | `src/world/snowvillemobileplan.js:1-8, 19-37, 46-49` |
| Co-walk riding view | `session.fair.riding = { id, seat }`; the seat ids are letters, dashes and one number (`remotecats.js` reads them) | `src/world/snowvillemobilelive.js:9-10`; `snowvillemobileplan.js:90` |
| Fairground rides | Pendulum, wheel, cups, slide, coaster; seats are child groups; a clock shared by both devices (no messages) | `src/world/fairrides.js:6-17`; Viking boat design `:12, :24-30` |
| Fair rule pattern | Boarding only while the ride stands, leave at any moment, one friendly line a walk, paws capped per walk and logged so a resumed walk does not repay | `2026-11-28-viking-boat-design.md:11-16` |
| Fair staging plan | Stage `rides` for new ride meshes, so a new ride costs the Fairground's landing nothing (F3, F4 = boat, F5/F6 = "the next rides") | `2026-11-28-fair-staging-design.md:24-29, 55-61` |
| Found-outfit records | An outfit is one frozen record (id of 3 to 20 lowercase letters, slot, find place) plus a cat-side mesh | `src/foundwear/head.js:1-25`, `src/foundwear/index.js:61` |
| Map marks | A place's label carries small round marks in its icon row (camp, Mochi, a story book), which take no tap | `src/ui/territorymap.js:86-90, 141-160` |

Not yet done in this tree: the Fair stages today are `live` and `show` only (`src/world/fairstages.js:1-12`, `scripts/buildjson.mjs:136-139`), so the F2/F3 rides-stage split in the staging spec has not landed. The Fair download was 101.3 of 110 kB after the boat and the Fair triangle row is 80,000 against 76,325 measured with the show (`2026-11-28-viking-boat-design.md:34-45`; the 110 ceiling is `scripts/buildjson.mjs:54`). A balloon basket and rules fit in what is left only after F3; that is a build-plan prerequisite (section 7), not a surprise.

## 3. Which rides, and which belong in a pack

### 3.1 The balloon lap (the pack's anchor ride)

New, small, and different from the big wheel: the wheel goes up and round in place (`fairrides.js:473`); the balloon *travels* over the field. Sketch in section 4.

### 3.2 An optional second ride (the owner picks, or skips)

The brief says "two or three". With the three designed rides free, the second new ride is a choice, not a given. Options, in my order:

1. **Swan boats on the duck pool.** The pool is shallow, wade-only water the cat can cross (`src/world/fair.js:49-50`), so a floating ride would be a ring path just above it using the same `boat` spec as the balloon (`pathride.js:21`). Nothing in the water changes: no swimming. Reads as the younger-player toy the research asked for.
2. **A skating glide on Snowville's pond ice** (skate marks already drawn, `snowville` row note in `test/fixtures/area-budgets.json`). Risk: it competes with the skis and sled for the same place's 3,700-triangle headroom (`2026-11-27-snowville-skis-snowmobile-design.md:5`).
3. None: a pack of one new ride plus the outfits.

**Recommendation 2: the pack is the balloon lap first, swan boats second (if wanted), the outfits throughout; the three existing rides are never moved into it.**

## 4. The balloon lap, a short sketch

- **Where it starts.** The Fairground's open field, north-west of the merry-go-round, between the helter-skelter at (-33, -33) and the teacups at (-26, 2) (`src/world/fair.js:25, 93, 95`). A striped basket with a tethered red-and-cream balloon stands on a patch of planks, like the boat's (`2026-11-28-viking-boat-design.md:7`). The party-balloon cart at (-10, -12) (`fair.js:103`) is a stall, not this; the name should be "the Big Balloon" to avoid confusion. The exact spot is a clearance question for slice B1 (clear of every ride, stall and path, as the boat's was, `viking-boat-design.md:22`); I did not measure it.
- **How the cat gets on.** Stand by the basket: the paw hint says "Climb in", and the action button boards, exactly like every Fair ride (`2026-11-28-viking-boat-design.md:11`). It can only be boarded while the basket is on the ground. She sits at a seat record like the snowmobile's (`snowvillemobileplan.js:46`). A second cat takes the second seat through the same seat-id scheme (`id: 'fair-balloon'`, `'fair-balloon-1'`), and the clock is shared so no message is sent (`viking-boat-design.md:12`).
- **How long.** About 45 s, always bounded: 8 s rising, 29 s drifting round a closed ring of about 60 m at 0.6 to 2.0 m/s (`pathride.js:21`; 60 m at the middle speed is about 46 s), 8 s settling. The sled and ski runs finish in under 12 and 40 s at the slowest speed (`snowvillemobileplan.js:5`, `snowvilleskisplan.js:7`); a balloon is slower on purpose.
- **What the cat sees.** The whole fair from about 5 m up (not the wheel's lookout height, so it is not a second wheel): the lit rides, the coaster hill, the Viking boat, the crowd as small figures, clouds, and over the far fence a slice of the Park's trees. The camera looks across, never straight down (the anti-goal "no dizzy camera, no looking straight down a drop", `docs/research/2026-12-08-world-pack-ideas.md:54-57`). Slow, no sway.
- **The walk controls.** Touch: the existing stick and action button, no new button (same as the sled, `2026-11-27-snowville-skis-snowmobile-design.md:11`). Stick up and down nudges the speed inside the `boat` range; left and right turns the view a little. Action in the air is "Land now": the basket settles in 6 s and she steps out, so there is never a way to be stuck, and no way to fall.
- **Getting off.** At the end of the lap, or at "Land now", onto the nearest of precomputed free spots beside the planks (the flood test the snowmobile uses, `snowvillemobileplan.js:82`). Never from the air. If a partner leaves midway the basket carries on and ends normally, as the snowmobile does (`snowvillemobilelive.js:11`).
- **Reward.** None beyond what the Fair's rides give: one friendly line a walk and the same capped paws as the boat (`viking-boat-design.md:16`; amount an owner call, default 6, twice a walk). No find tied to it: the matching set (section 5) is a pack item, not a prize.
- **Reduced motion.** Rise and settle are shortened and the drift is a straight glide; timing and pay unchanged, as for the boat (`viking-boat-design.md:18`).
- **Cost, estimated, not measured.** One non-merging group (like `vikingBoat`, `fairrides.js:1211`): the boat cost about 2,000 triangles and 1.8 kB of Fair download (`viking-boat-design.md:34-45`); a balloon is similar. Lands in the `rides` stage after F3.

## 5. The matching outfits (no stats, no edge)

One hat and one neck piece per ride set, ordinary accessories that mix with everything:

| Set | Head | Neck | Goes with | Note |
|---|---|---|---|---|
| Snow Run | `pompomhat` | `skisash` | skis and snowmobile (free) | the old Goggles and Helmet stay free finds |
| Longship | `longshiphat` | `furcollar` | Viking boat (free) | a round cap with gold wings: no horns, no weapon (`viking-boat-design.md:7` rule: no frowns, no weapons) |
| Balloon | `aviatorcap` | `cloudscarf` | balloon lap (pack) | |

Rules: wearing a set earns nothing (no gate bonus, no speed, no paws); nothing in a ride checks what she wears. Every id passes `WEAR_ID` (3 to 20 lowercase letters, `src/foundwear/index.js:61`); I grepped `src`, `features` and `test`: none of the six exists today. Mock-up: `tools/verify/ride-pack-mockup-outfits.html`.

**Save keys (flag for the owner's batch; none added here).** Ordinary accessory ids go into the existing `unlocked.accessories` list (as the goggles do, `snowvilleskislive.js:81-83`), so six ids and nothing else for the *outfits*. What is *not* ordinary, and is **not designed here**: a "pack owned" flag, and any rule that hides pack items until owned. That is a new save key and a sanitizer change and needs the owner's approval (`CLAUDE.md`, "Ask the owner first"; `docs/research/2026-12-08-world-pack-ideas.md:338`). Until then, slices build behind a developer flag with the items simply earnable, as the research's own first slice (`:345`).

Also: found-outfit records cap at 4 per place (`WEAR_PER_AREA`, `foundwear/index.js:63`) and Snowville and the Fairground both already hold several; the pack items are not found items, so they should not be records there. How they are carried (a new shop kind) is part of the owner's batch.

## 6. How the rides appear on the world map

No new place and no new map node (new places are out of scope, and a ride is something you do *in* a place). Today a map label is the place's icon, name and one line, with small round marks in the icon row for a camp, Mochi or a story (`src/ui/territorymap.js:86-90, 141-160`; the layout of Snowville at (870, 110) and the Fairground at (1130, 310) is `src/worldmap.js:46-47`).

- A **ride mark** in the same row: a small round badge with the ride's emoji (🎿 🛷 ⛵ 🎈), like the story book's, taking no tap (`territorymap.js:151-152`). Free rides show a solid ring, a pack ride a dashed ring, and only once it is in the game.
- The place's one line (`mapLine`, `territorymap.js:92`) may say "a ride on the snow" and "rides and a balloon".
- **No lock, price or "ask a grown-up" mark on the map** (the shop and the gate are HELD). The research's soft mark in the world map (`:333`) waits for the owner's decision on selling.
- A map mark needs the place-words table and a line in `features/editions.json` for the ride (`CLAUDE.md`: a new feature, place, setting or switch needs its line).

Mock-up: `tools/verify/ride-pack-mockup-map.html`.

## 7. Build plan, one ride per pull request

Each slice is its own PR and passes the full gate list in `CLAUDE.md`. Effort is in the research's builder-days, my estimate.

| Slice | PR | Content | Prerequisite |
|---|---|---|---|
| P0 | prep | The Fair rides-stage split (F2 ride-data seam, F3 rides stage) from `2026-11-28-fair-staging-design.md:55-61`; no look change. Owner's triangle call for the Fair if a balloon does not fit (`:42`) | none; probably already queued |
| P1 | balloon lap | Plan (ring, hop-off spots, seat records, flood and never-stuck tests), then parts, live, words, co-walk seats, reduced motion, `features/editions.json` line | P0 |
| P2 | second ride (swan boats), optional | Same shape, `boat` spec on the pool ring | P1; owner picks (3.2) |
| P3 | outfits | The three sets, their cat-side meshes, dressing-room rows, off-words snapshot; behind a developer flag, no ownership flag | owner's save-key batch (`unlocked.accessories` only) |
| P4 | map marks | Ride marks in the label row; mapLine words | P1 |

About 7 to 10 days in total, as the research says (`:307`), most of it the balloon. The skis, snowmobile and boat need no work.

## 8. Decisions and what is uncertain

1. Keep the three built rides free and out of the pack. (Likeliest to change: the owner may want the pack to have more in it.)
2. The pack's rides are new: balloon first, swan boats optional. (Likeliest to change: which second ride, or none.)
3. The balloon is a lap in the Fairground's open field, not a travelling balloon between worlds. (The landmarks research proposes a "Postcard Voyage" balloon that flies the cat between places, `docs/research/2026-12-08-world-landmarks-pack.md:157-160`; the two ideas share art but not behaviour, and should be reconciled before either is built.)
4. Uncertain: the exact lawn for the balloon (not measured), the 45 s length (tuned from pictures later, as the repo's plans do), the Fair's remaining download and triangle room, the six accessory names (placeholders), and whether one new ride justifies a pack.

Pictures: `tools/verify/ride-pack-mockup-map.html`, `ride-pack-mockup-balloon.html`, `ride-pack-mockup-outfits.html` (flat mock-ups, not game art; their pictures are gitignored under `tools/verify/ride-pack-pics/`).
