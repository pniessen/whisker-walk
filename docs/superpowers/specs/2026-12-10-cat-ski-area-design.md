# A small cat ski area: a chairlift, trails and a lodge (design only, 2026-12-10)

Docs and picture scripts only. Nothing in `src/`, `features/` or `test/` changes; no switch, save id or editions line is applied.
Players: two children. Gentle: no fail screen, no crash, no timer that scolds, no way to be stuck.

Tags: **[E]** read in code or a doc this session, **[J]** judgment, **(est.)** an estimate to be measured.

**Pictures** (not in git): `tools/verify/cat-ski-area/pics/sheet.png`, with `plan.png`, `hill.png`, `lift.png`, `trail.png` and `phone.png`.
Make them again with `npx vite` and, for each page, `node scripts/record-page.mjs --url http://localhost:5173/tools/verify/cat-ski-area/<page> --out tools/verify/cat-ski-area/pics --shots <names> --size <WxH>`:
`ski-mockups.html` with `plan,hill,lift,trail` at 960x720 and `phone` at 844x390, then `ski-sheet.html` with `sheet` at 1440x1440.
The 3D pictures are the **real Snowville build** with placeholder shapes for the hill, lift, lodge and machines. They show layout and scale, not final art, light or the real HUD.

## 1. Where it starts from [E]

- Snowville is 80 x 72 m (`SNOWVILLE_BOUNDS`, `src/world/snowvilleplan.js`). It has a sled run, a ski slope with 6 gates (2.0 to 5.0 m/s, 2 m either side, the Ski Goggles; `snowvilleskisplan.js`) and a snowmobile loop.
- Its budget row is 6 meshes / 3 casters / 47,400 triangles. The row's own note measured 44,826 built after the snowmobile, and the holiday decor adds about 1,400, so **the row is nearly full**.
- Path motion is shared (`src/world/pathride.js`). The ride kit (`2026-12-09-ride-kit-design.md`) is **still a design**: `src/world/ridekit.js` is not on `main`.
- The "bigger areas" switch is **on by default** in a browser since 2026-11-27 (`src/grow.js`; `?grow=0` turns it off). So the ski hill must not hang on `growOn()`: it needs its own switch.
- A "bigger world map expansion" design was mentioned in the brief. **I found no such branch or file**, so nothing here depends on it.

## 2. Three options

| | A. Grow Snowville northward | B. A new world, "Whisker Peaks" | C. A winter side for the Alpine Village |
|---|---|---|---|
| What | A new 80 x 60 m hill strip north of the village; today's slope is the first green trail | Its own walk, joined on the world map near Snowville | A season switch on a world that is not built; its cable car becomes the lift |
| Reuses | Skis, gates, goggles, snow look, people, sound | Little but code | The cabin ride, once it exists |
| Save change | **none** | **yes** (below) | yes: `walks.alpine`, and perhaps a season |
| Download | one more Snowville stage, about 20 kB (est.) | a whole new place, 60 to 90 kB (est.) | a second look for a world |
| Main risk | The Snowville download total gets close to its 150 kB ceiling; the north tree line must move | Another snow place beside Snowville, splitting the same toys | Waits on about 11 weight of unbuilt work; that design promises "never snow, never a drop" |
| Rough weight | **13** | 18 plus the world setup | 11 (the village) + 8 |

**Recommendation: A.** The ski slope is already there, the children already know how it steers, nothing is saved, and the hill is a landmark you can see from the village. B is the one to revisit if the owner wants skiing as its own place on the map. C fights its own design.

**What B's save step would be, exactly** (the brief notes the batch that reserved world ids has already run): a `walks.peaks` key in `defaultState().walks` (`src/progsanitize.js`); `peaks` as an area id in `CATALOG.areas` (so `unlocked.areas` accepts it); `SAVE_FORMAT` from 12 to 13 in `src/saveformat.js`; a `"13"` entry in `test/fixtures/save-keys.json`; a line in the bump log of `docs/save-format.md`; then every table in `docs/new-world.md`. The owner approves it before merge. If another bump lands first, the number moves up.

## 3. Layout (plan.png, hill.png)

North is -z. The new strip is x -40..40, z -36..-96. The old village does not move.

| Thing | Where (x, z) and size |
|---|---|
| Flat base | z -36 to -44 |
| Slope | z -44 to -92, rising 11 m smoothly; steepest grade 0.34 (the walk allows 0.5, `src/ground.js` [E]) |
| Summit flat | z -92 to -96, a small summit hut |
| Lodge (porch, bench, cocoa) | (-13, -40), 6 x 4 m |
| Trail map board | (-5, -38.5) |
| Chairlift | x 4, from z -43 to z -91, about 49 m, three middle towers |
| Snow cats (grooming machines) | two: one parked at the base, one on the hill outside the trails |

**Trails.** Four, each with a colour **and a name and a shape on its sign** (so colour is never the only clue):

| Trail | Kind | Line | Speed (m/s) | Time at middle speed (est.) |
|---|---|---|---|---|
| Bunny Run | green, circle | today's slope, unchanged, at the foot of the sled hill | 2.0 to 5.0 (as today) | as today |
| Meadow Way | green, circle | summit to base, wide west zigzags, about 98 m | 1.5 to 3.5 | 39 s |
| Fir Twist | blue, square | east of the lift, tight turns through gates, about 79 m | 2.0 to 4.5 | 24 s |
| Hop Hill | red, diamond | far east, three bumps and one tiny jump, about 79 m | 2.0 to 5.0 | 23 s |

Nothing goes faster than today's slope.

**What has to change in the old village, only with the switch on.** The first renders showed that the firs and far ridge along the north edge **hide the whole hill and lift**. Those firs move back to open a wide gap, the ridge is built further north, and the haze's far distance goes from 120 to about 170 so the summit reads from the square. These are changes to the core's look, so slice 1 owes the owner before and after pictures. With the switch off, every one of them is as today. Keep a frozen `SNOWVILLE_CORE` bounds for today's sled, ski and snowmobile maths.

## 4. The lift (lift.png)

A **chairlift** with one-cat chairs. A rope tow beside the Bunny Run is a later, optional second lift.

- **Board.** Stand on the red mat at the bottom station. The next empty chair comes round and **waits for her**; there is nothing to time. The prompt is "Ride the lift": the action button on touch, A on a pad, the same key as the skis on a keyboard. No new button.
- **Ride.** A `pathride` open run: steady 1.8 m/s, about 27 s, no steering. The seat height comes from the cable line, not the ground. The camera is the ride framing, pulled back so the village shows behind. She sits.
- **Top.** The chair slows and she hops off onto the summit flat by herself.
- **Never stuck.** The ride is bounded and cannot stop in the air. The action button aloft is "Back to the lodge": a short fade to the base spot (never a jump down from height). A walk that ends mid-ride puts her down at the base. The whole hill is also walkable, so the lift is a treat, not the only way up or down.
- **Two players.** The second cat boards the **next chair** and rides about one chair behind. Each device runs its own ride and draws a chair under the partner from the seat record (`fair.riding = { id: 'snow-chair' }`), the way a partner's skis are drawn today [E]. The same-screen second cat needs a seat row in `src/coop/seats.js`; test that case in slice 2.
- **Reduced motion.** No chair sway; the camera does not swing.
- **Code.** If the ride kit's first slice has merged, this is one `createPathRider` row. If not, write the live from the sled's pattern and move it later; do not wait. **[J]**

## 5. Skiing (trail.png, phone.png)

- **Choose at the top.** Three signs stand a few metres apart. Walk to one: "Ski the Fir Twist". **No menu.** The same on touch, pad and keyboard.
- **Steering** is today's: the stick swings left and right inside the lane and only nudges the speed. The trail table (path, speeds, gates, hop-off spots) generalises today's ski live; the Bunny Run keeps its own numbers and rack.
- **Gates.** Six per trail, praise only. A missed gate does nothing.
- **A soft tumble, not a fail.** Only on Hop Hill: if she takes a bump or the jump well off the middle, she rolls once in a puff of snow, drops to the slowest speed and carries on. It costs nothing and never ends the run. Reduced motion: no roll, only the slow-down and a line ("Oof! Soft snow!").
- **The tiny jump** is a 0.4 m hop of her drawn height on the same path. It cannot throw her off the line.
- **Leaving.** The action button anywhere is "Take the skis off", onto the nearest free spot (a flood test covers every spot, as today).

## 6. What to do there

- **Trail badges.** One sticker per trail on the map board and the small row on screen. All four earns a line, the usual paws (once a day) and cocoa. Badges are **for this walk only**; nothing is saved.
- **Race yourself.** After a finish, "That was your quickest run today!" when it was. A slower run says only "Nice skiing!". No clock on screen. The best time is kept in memory for the walk.
- **Ski school.** An instructor at the base asks, one thing at a time: ride the lift; follow them down the Meadow Way; pass four gates on the Fir Twist. Walk-scoped, like the other errands that reset; no step can be failed.
- **Cocoa at the lodge.** Sit on the porch bench by the stove: a mug steams, the cat curls up, one warm line. The village cocoa stall stays as it is.
- **Life.** Two snow cats (one slowly grooming a flat band away from every trail, still under reduced motion), a few skier cats on fixed loops, two people at the base. Skier cats keep off her line while she skis. **[J]**
- **Co-walk.** Each cat may pick a different trail, or the same one a few seconds apart; they pass through each other, no collision. Badges are per cat.

## 7. Rewards

- **Slices 1 to 7: the Ski Goggles stay the one wearable find.** Gates on the Bunny Run keep earning them; gates on a new trail count the same way.
- **No new wearable, no save change.** A bobble hat is tempting, but **a Pompom Hat (`pompomhat`) already exists**, held for the ride pack's "Snow Run" set and already in the save's id list (format 9) [E]. A brand new hat would be a new id and a `SAVE_FORMAT` bump.
- **Owner question:** let all four trail badges in one walk give the existing Pompom Hat? That takes it out of the ride pack's shop, so it is the owner's call.

## 8. Cost (all to be measured in slice 1)

| | Estimate (est.) |
|---|---|
| Triangles added | about 18,000 to 24,000: snow ground 4,000, about 40 firs 4,000 to 6,000, lift 2,000, lodge and huts 1,200, signs, poles and flags 2,000, two snow cats 1,400, skier cats and two people the rest. The mock-up's placeholder hill is 12,146 without cats or people |
| Draws added | about 6 to 9: ground, paint bucket, trees, chairs (instanced), snow cats (instanced), figures. No shadow casters |
| Textures | one small canvas for the map and sign names; vertex colour elsewhere |
| Budget rows | **today's `snowville` row is untouched** (measured with the switch off, as now). A second row, `snowville` with the hill, is added and tested the way strips are |
| Download | a new lazy stage `snowvillehill`, about 20 kB gzipped. `npm run headroom` today: all Snowville stages 124.8 of 150 kB [E], so about 145: **tight**. The story stage has only 4.3 kB left of its 65, so the hill's life (skiers, snow cats, ski school) goes in the new stage, not there. Measure in slice 1. The ceilings are not for raising |
| Start-up | under 0.5 kB: a flag file and its table lines |

**Phone and oldest iPad.** The village from the square will now look into the hill, so the worst view is the real test, not the total. Plan: low rungs draw half the firs, no skier cats and one still snow cat; far firs use the cheap stand-ins the strips use (`render/standins.js`). Gate before default-on: the owner's frame rate on a phone and the older iPad, from the square facing north and from the summit facing south. If it is not smooth, the red trail's side of the hill is the first thing to thin.

## 9. Save, switch and safety

- **Save:** nothing new. No area id, no walks key, no new catalogue id.
- **Switch:** `?skihill=1`, off by default until the owner has seen it on a device; later on by default with `?skihill=0`. It needs its `features/editions.json` line in slice 1.
- **Two devices, one with the switch off:** the partner without it sees a cat clamped to today's north edge. Say so in slice 1 and test it.
- **Saved position:** a walk that ends on the hill must resume inside whatever bounds that load has (clamp).
- **Words:** every new line goes in both word sets; trail names are plain words. No "fall", "crash" or "lost".
- **Frozen fixtures:** Snowville is not in `flat-trace.gameplay.json` [E]; if any flat-trace file would change, stop.

## 10. Slices (one job each; the lift comes first)

| # | Slice | Weight | Done when |
|---|---|---|---|
| 1 | The hill: switch, strip, ground, bounds, tree gap, haze, base, second budget row, pictures | 3 | walkable, flood tested, switch-off build unchanged, download measured |
| 2 | The chairlift: stations, chairs, ride, hop off, partner chair | 3 | bounded, every end tested, pad, touch and keyboard |
| 3 | Meadow Way and the trail table; signs; choose at the top | 2 | the green way down works; today's Bunny Run trace unchanged |
| 4 | Fir Twist and Hop Hill: gates, bumps, jump, soft tumble | 2 | speed caps and end times tested |
| 5 | Lodge cocoa, map board, badges, quickest run | 1 | nothing saved |
| 6 | Life: snow cats, skier cats, people | 1 | still under reduced motion; low rung measured |
| 7 | Ski school errand | 1 | both word sets |
| 8 | Optional: rope tow on the Bunny Run | 1 | only if there is download room |

Stop after slice 3 for the owner and the children to try it. New tests go as rows in a Snowville contract test.

## 11. What is not known

- The real triangle, draw and download figures; the numbers above are estimates.
- Whether the walk's camera behaves on an 11 m slope (Snowville's hill today is 3 m). Check in slice 1.
- Whether anything besides the ski, sled and snowmobile plans assumes the north edge is z -36 (critters, flakes, finds). Slice 1 greps `SNOWVILLE_BOUNDS` first.
- Whether the standing cat reads well on a chair, or needs the sit pose (the mock-up uses sit, and it still looks like standing).

## 12. Questions for the owner

1. **Option A** (grow Snowville), or a place of its own on the map (B, which changes the save)?
2. Is it fine for the north firs and far ridge of today's Snowville to move so the hill can be seen?
3. The Pompom Hat for all four badges, or goggles only (recommended)?
4. On the chair, "Back to the lodge" with a fade (recommended), or no button until the top?
