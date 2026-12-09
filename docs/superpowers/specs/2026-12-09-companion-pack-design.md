# The Companion pack: a small follower beside the cat (design)

Status: DESIGN ONLY, 2026-12-09. No code, no test and no save change in this pull request. Bundle idea 4 of `docs/research/2026-12-08-world-pack-ideas.md:304`, rank 4 (`:321`, "Warm and photo-friendly; one new rig, then cheap variants"). Players: a girl of 11 and a boy of 9, and the younger children the pack is meant for (`:304`, "Younger players; photo mode").

Picture mock-ups (flat, no game code): `tools/verify/companion-mockup.html`, rendered to `tools/verify/companion-pictures/pals.png` (the four), `walk.png` (the follow rule and the hop) and `shelf.png` (the shelf and the dressing-room picker). The pictures are gitignored; the page is in git (its name does not start with `verify-`, which `.gitignore:23` ignores). Re-render with `node scripts/record-page.mjs --url file://$PWD/tools/verify/companion-mockup.html --out tools/verify/companion-pictures --shots pals,walk,shelf`.

## Ground rules this design keeps

From the owner's bundle rules (`docs/research/2026-12-08-world-pack-ideas.md:289-293`): cosmetic only; nothing that raises a stat or gives an edge (no pay-to-win); no loot boxes and no random rewards, every item shown before it is chosen and you get exactly what the picture shows; nothing needed to finish the free game; kept forever. A companion is **not a helper**: it carries nothing, finds nothing, fights nothing, wants nothing. Mochi is the free story kitten (`src/kitten.js:1-9`) and stays the only follower with a story. Money: none in this design. Prices are paws, the game's own points (as `docs/superpowers/specs/2026-11-27-holiday-merch-design.md:51`).

## 1. Which four, and why

| Companion | Moves | Why it is on the list | Triangles (budget) |
|---|---|---|---|
| **Duckling** | trots, a small waddle-bob | Everyone knows it; the farm already has ducklings that follow in a line (`src/farmducklings.js:1-2`), so the look is established. Rounded body, no points. | 140 |
| **Hedgehog** | trots | Warm and shy-looking. Quills are 12 soft low cones merged into the back, rounded tips, never spiky in colour (brown, not grey-black). | 180 |
| **Firefly** | floats at shoulder height, glows gently | The only one that is not a walker, so it covers the "floats" half of the brief and is the best photo-mode picture. Glow is one additive disc, not a light (no extra dynamic light). It dims to a steady soft glow in daylight. | 90 |
| **Little crab** | scuttles sideways | A funny walk is the cheapest delight: only the legs' phase differs. Round mitten claws, no pincers, no clicking. | 150 |

Chosen for: kind to every age (no teeth, no sharp points, no sad face, nothing that can be hurt, nothing in the water that can be lost), cheap triangles (all four under 200; a place's triangle rows are around 70,000, `docs/beauty-backlog.md:53-55`, so four pals at their worst are noise), and four different silhouettes and gaits from **one** rig (section 2). Left out: the **paper kite** (it needs a wind and a string, and the monthly `kitetail` accessory already uses the idea, `docs/save-format.md:53`; it is the fifth, a later slice) and anything furry-small that reads as a mouse, which the game's cats hunt.

## 2. How it moves

**Reuse the kitten's rule.** Mochi, once comforted, closes on the cat at `FOLLOW_SPEED = 2.4` (`src/kitten.js:15`) and stops at `FOLLOW_STOP_DIST = 1.1` (`src/kitten.js:16`): she steps `min(dist - stop, speed * dt)` toward the cat, faces her movement with `atan2(nx, nz) + PI`, slides along the ground's collision (`ground.slide`) and leans into slopes (`leanOnGround`) (`src/kitten.js:118-120`, `:143-156`). The companion uses the same maths, lifted into one small shared function `followStep(group, target, dt, ground, { speed, stop })`; the kitten is **not** rewritten in the first slice (her tests pin her, `docs/pin-tests.md`), the function is copied once and the two merged later only if wanted.

**How it differs from Mochi:**

| | Mochi | Companion |
|---|---|---|
| Blocks the cat | she is a body on the ground | **never**: it has no collider, the cat's `canStep` never sees it, and it eases out of any lane the cat is about to enter (it aims at a point 1.1 behind and 0.5 to her left, not at her) |
| Needs feeding, comfort or care | story, nuzzling | **never**; no needs, no hunger, no sulking, no message when it is not out |
| Speed | 2.4, fixed | the cat's own speed plus a little, capped at 4.0 (so it keeps up when she runs and never lags a screen behind); the stop distance stays 1.1 |
| Hops up with her | no | **yes**: when the cat hops or leaps (`player.hopY`, `src/boot/walkframe.js:258`) it hops after her a beat later (0.15 s), landing at its own height on the same ground `y`; on a climb it takes the nearest on-ground point under her and waits there |
| Waits | n/a | **at doors** (a gateway or room door: the place gateways, `src/game/session.js:143`; the den and house room doors, `src/game/rooms.js`) it stops at the door line and appears at her side one second after she is through, no pathing through a closed door; **in swimming** (`player.inWater`, `src/game/avatar.js:116`, `:201`) it stays on the shore at the point she left (the duckling alone paddles, on the surface, never under); **on the Board** it is not drawn at all (section 3) |
| Teleports if far | no | **yes**: more than 12 m from her (a fast ride, a gateway, a fall) it fades out and in beside her; a fade, never a pop |
| Idle | sits | the cat stops: it turns toward her, sits (walkers) or hovers (firefly), a small blink every 6 to 9 s |
| Sound | mews (`onMew`) | none, or one very quiet, short cue when it first appears each walk (the walk's own audio bus, no new sample if the existing `audio.trill` tone can be pitched up) |

**Where its update runs.** The kitten's update is one line in the walk frame, `session.kittenEnc.update(dt, session.cat.position)` (`src/boot/walkframe.js:496`); the companion adds one beside it, `session.companion.update(dt, session.cat.position, hop)`, and is built where the kitten is (`src/game/walkencounters.js:66-71`, a null stub when there is none), disposed where hers is (`src/game/walkend.js:134`).

**Solo and co-walk.** The kitten is solo-only because a co-walk kitten would desync the shared canon (`src/kitten.js:5-6`). The companion is not in the canon: it is drawn by each device for its **own** cat and is not sent. In v1 a friend does **not** see it (a pure picture on one device cannot desync anything). Co-walkers seeing each other's companion is a possible later slice, needing a small field in the co-walk message; see the owner questions.

## 3. Where it is hidden

The companion is built only when `equipped.companion` is set (section 5), and it is `visible = false`, and skips its update, in these cases. One helper, `companionHidden(session)`, reads the existing session flags:

| Case | Flag it reads | Why |
|---|---|---|
| Jobs | `session.job` (`src/game/session.js:33`), including the opening glimpse `session.glimpseHold` (`:70`) | a job's objects, cues and counts were laid out without it; a follower in the way of a "bring me" is a bug |
| Stories | `session.story` (`src/game/session.js:32`) | a story scene is staged around the cat and the friend of that story |
| Photo mode | `session.cameraMode` (`src/game/session.js:104`) | **recommended: hidden by default, with one switch in the photo screen, "Bring my pal"** that is on after the first photo (a child's first look at the pack is the picture, so the switch is remembered, not reset) |
| The Board | `__BOARD__` (`src/boot/controls.js:47`, the build flag), per `features/editions.json` (section 7) | the Board's pieces and spotter are tuned for one cat per player; a second moving thing near a piece is a stuck-piece risk (`src/board/stuck.js`). Off in that build; no code ships there |
| The dress-up room | the dressing-room view (`src/ui/dressingroomview.js`) | it shows a still cat; the picker has its own small preview with the pal (the mock-up `shelf.png`) |
| Rides | `session.fair?.riding`, `session.perched` | the cat is on something else; it waits where she mounted |
| The den | den walks (`areaId` den) | the den has its own pets (`features/editions.json`, "place-den ... pets") |
| Fights | `session.fight` | no one hurts a pal, and it must never be near one |

It reappears with the same one-second fade at the first calm moment after. A reduced-motion player gets no fade and no hover bob (the firefly's float becomes a still hover).

## 4. The one shop shelf and the dressing-room picker

**The shelf.** One shelf, "Pals", with four tiles, in the same shop and style as the other shelves (how a shelf is staged: `docs/superpowers/specs/2026-11-27-holiday-merch-design.md:23`, "shop items for paws"; prices in paws only, `:51`). Each tile shows the pal's picture and name; a tap opens a small window where the pal walks beside a preview cat, with **"Keep it"** and "Not now". Nothing is hidden before buying, nothing is random, nothing is "last chance". Owned tiles say "Yours". A first price, for the owner to change: 60 paws each (the Bell Collar is 20, `src/progcatalogue.js:285`; this is a larger keepsake). It is **permanent**: no season, so no shelf closes.

**The picker.** The dressing room (`src/ui/dressingroom*.js`) gets one more row after Feet, "Pal", with "None" first, then the owned pals, in the same grid and with the same try-on rule as the other slots (`src/ui/dressingroomstate.js`, `openSlot`, `tryOn`). One pal at a time. **Saved outfits do not include the pal** (`src/outfits.js:19` lists the seven wear slots; the outfits' sanitizer would drop an unknown slot, so it is simply not added): the pal is picked on its own, which also keeps the outfit save shape unchanged.

## 5. The save

A companion id is a save change. **The shape that needs no new top-level key:**

- Companion ids are **catalogue ids** in a new, small `CATALOG.companions` table (not the accessory table, so no accessory slot loop meets a "pal" slot). Four ids: **`pal-duckling`, `pal-hedgehog`, `pal-firefly`, `pal-crab`**. The range is exactly those four strings; the fifth (`pal-kite`) is a later slice and a later bump.
- **Owned:** a new array **`unlocked.companions`** (a field inside the known key `unlocked`): 0 to 4 of those ids, each once, anything else dropped by the sanitizer (the same rule as `unlocked.accessories`, `docs/save-format.md:30`).
- **Worn:** a new field **`equipped.companion`** (a field inside the known key `equipped`, defaults at `src/progsanitize.js:144`): `null` or one owned id. A value survives only if it is a string, in the catalogue and in `unlocked.companions` (the pattern at `src/progsanitize.js:526-534`).
- **Merge:** `unlocked.companions` is a set union (`union`, `src/catmerge.js:44`; the owned lists merge as sets, `:8`); `equipped.companion` follows the "side that changed it" rule, and `equipped` is already in `changedAt`'s list (`docs/save-format.md:37`), so no `changedAt` change. A pal bought on two devices is refunded once on the merge, as the den rooms are (`docs/save-format.md:52`).
- **Size:** at most about 70 bytes (`"companions":["pal-duckling",...]` plus the worn id). No new top-level key, so the carry-through limits for unknown keys (`docs/save-format.md:28`) do not apply.

**Format number.** This is a **format bump, SAVE_FORMAT 8 to 9** (`src/saveformat.js:10`): the key list of format 9 equals format 8's (no new top-level key, as format 7 and 8 did, `docs/save-format.md:52-53`), so `test/fixtures/save-keys.json` gets an entry "9" that is entry "8" byte for byte, and `test/saveformat.test.js` stays green. Per `docs/save-format.md:11-18` the bump belongs in the **same pull request** that adds the ids, so the **rig slice ships with no ids and no bump**, and only the shop slice (slice 3) carries the bump. It falls under the owner's decision of 2026-12-08 that **accessory-id bumps are approved in principle, one format number per pull request** (as the 2027 monthly ids did, `docs/save-format.md:53`). **Caveat to say plainly:** that decision is not written in `CLAUDE.md` or `docs/save-format.md` (CLAUDE.md:84 records only the 2026-12-07 rule for save changes approved in principle); I take it from the brief. The shape here adds a **new field inside two known keys**, which is the same kind of growth as format 2's `moreScars` and format 7's den ids but is not strictly "an accessory id". If the owner wants it to be strictly an accessory id, the fallback is: ids in `CATALOG.accessories` with `slot: 'pal'` (so `unlocked.accessories` holds ownership) and only `equipped.pal` new; it costs a "pal" branch in the outfit and dressing-room slot loops. Merging a companion save PR waits for the owner unless he confirms this shape is inside the approved decision.

An older build: drops `unlocked.companions` and `equipped.companion` when it re-saves a LOCAL save (known, accepted as for format 8); the format gate stops it writing over a format-9 cloud save (`docs/save-format.md:23-27`).

## 6. Edition and `features/editions.json`

One feature line, as the Mochi arc has (`features/editions.json:51`, the pattern with `switches`, `default` and a status per edition). Proposed:

`{"id":"companion-pack","kind":"feature","desc":"Companion pack: a small follower beside the cat (duckling, hedgehog, firefly, little crab), one shop shelf and a dressing-room row","switches":["?companion"],"default":"off until the shop slice lands; then on, ?companion=0 turns it off","status":{"web":"on","ios":"on","android":"on","board":"na","family":"on","swift":"off"},"note":"board: no follower is drawn or loaded; swift: not done"}`

(`test/editions.test.js` fails a feature without its line, `CLAUDE.md`'s rules list.) The `?companion` switch is read once at walk start; `?companion=0` leaves a saved companion in the save and simply draws nothing.

## 7. Size: start-up and lazy load

- **Start-up (the 720 kB ceiling, `docs/headroom.md:7`: 679.4 of 720.0 gz in the table; the recorded number is `test/fixtures/startup-kb.json`, 625.93 plus 0.5 slack): growth must stay under 0.5 kB.** What lands at start-up is only the four catalogue entries and the two sanitizer lines (a few hundred bytes raw, under 0.3 kB gz), because `progcatalogue.js` and `progsanitize.js` are start-up. Names and the shelf's words go in a lazy file. If the build shows more than 0.5 kB, the catalogue moves behind a one-line lazy lookup and the sanitizer reads only the id list, which is under 100 bytes.
- **Lazy:** the rig, the four looks, the follow step and the hide helper are one module, `src/companion.js` (about 6 to 8 kB gz estimate: rig 3, each look about 0.7, shelf view 1), loaded in the walk's lazy extras chunk beside the kitten (`src/game/walkextras.js:1-8`, "one lazy chunk, fetched beside a place's own chunk"), and **only when `equipped.companion` is set**: a player with none fetches nothing. The shop shelf and the picker's row load with the den shop's lazy view (`src/ui/denshoplazy.js`). Pictures for the shelf are drawn from the same geometry, not image files.
- Budget checks to run in the build slice: `npm run build` then `npm run headroom` (per-area ceilings, `scripts/buildjson.mjs`), `npm run filesize`; `src/companion.js` stays under 800 lines, split per `docs/file-splitting.md` if not.

## 8. Performance budget, per companion

All four, measured as the extra cost on the worst place with a pal out:

| Budget | Each companion |
|---|---|
| Triangles | at most 200 (design: duckling 140, hedgehog 180, firefly 90, crab 150) |
| Draw calls | 1: one merged mesh, vertex colours, no texture; **+0 shadow casters** (noCast, `docs/beauty-backlog.md:24`, "per-vertex colour beats new meshes; new meshes cost draws, triangles are cheap") |
| Lights | 0 (the firefly's glow is an additive, unlit disc; no point light, which would cost every lit material in the scene) |
| Per frame | one `followStep` and one pose write: about 40 arithmetic operations, **0 allocations** (reused vectors), no raycast |
| Memory | one geometry, one material, disposed on walk end like the kitten's (`src/kitten.js:33` `disposeGroup`, `src/game/walkend.js:134`) |
| Low-quality and reduced motion | on the LOW and LITE tiers the glow disc and the hop's arc are dropped; the pal still follows |
| Place budget rows | the place triangle rows stay unchanged: a place's own rows (about 70,000, `docs/beauty-backlog.md:53-55`) are counted without the pal, and the pal adds at most 0.3 per cent on top; a test adds one pal's triangles and draw call to the worst place's count and checks it still passes |

## 9. Slices: one builder job each

1. **Rig (about 3 builder-days).** `src/companion.js` with the shared rig (merged mesh, `followStep`, idle, hop-after, wait-at-door, shore-wait, fade teleport, `companionHidden`), one placeholder look (the duckling), wired in the walk beside the kitten (`walkencounters.js`, `walkframe.js`, `walkend.js`), behind `?companion=1` and a dev override that sets a pal for the walk without the save. **No save change, no shop, no ids.** Tests: the follow rule reaches a stop 1.1 from the cat; never inside her stop radius; hides in each case of section 3; 0 draw-call and triangle budget; frozen flat-trace fixtures untouched (the pal is not in the trace). The `editions.json` line lands here. Gate: `src/` start-up growth 0.
2. **Variants (about 2 builder-days).** Hedgehog, firefly (float and glow), crab (sideways gait) as looks on the same rig; each with its triangle and draw-call test and its entry in the mock-up page replaced by a real render in `tools/verify/`. Still no save change.
3. **Shop and save (about 3 builder-days).** `CATALOG.companions`, `unlocked.companions`, `equipped.companion`, sanitizer and merge rules, **SAVE_FORMAT 9** (this slice only), `save-keys.json` entry "9", the shelf and the dressing-room row, names in the word sets, `docs/save-format.md` log line 9. Tests: sanitizer drops strangers, merge union, a format-9 round trip, shelf buys once, a saved pal reappears. This slice needs the owner's yes on the save shape (section 5) before merge.
4. **Later, one slice each:** the paper kite (`pal-kite`, format 10); co-walk visibility; a pal's own small photo pose.

## Decisions for the owner (each one line; answer yes or change it)

The three the owner is likeliest to change:

1. **The roster.** Duckling, hedgehog, firefly, little crab, with the paper kite as a later fifth. (Swap if a different animal is wanted: the rig is the same.)
2. **How a companion is got.** Recommended: a paws shop shelf, 60 paws each, permanent. Alternatives: the first one (the duckling) free after the farm duckling job, or each earned from a place story.
3. **The save shape.** Recommended: `unlocked.companions` and `equipped.companion` (two new fields inside known keys, format 9) rather than the accessory table with a "pal" slot; and that the 2026-12-08 accessory-id decision covers it.

Smaller, to confirm: friends in a co-walk do not see my pal in v1; the pal is hidden in photo mode unless "Bring my pal" is on; saved outfits do not include the pal.
