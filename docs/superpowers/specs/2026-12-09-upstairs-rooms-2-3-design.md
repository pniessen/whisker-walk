# Upstairs rooms 2 and 3: the Sun Porch and the Loft (design only, 2026-12-09)

Status: **DESIGN ONLY. No game code.** Follows `docs/superpowers/specs/2026-12-07-bigger-den-design.md` (sections 2 and 3).
Room 1, the Playroom, is built behind `?upstairs=1` (off by default, `src/upstairsflag.js`). Rooms 2 and 3 are today a
name and a price on a shut door (`src/denrooms.js`, `src/upstairswords.js`), because the owner's decision 4 is
"ask the children first". This page is what to show them.

Already decided: rooms cost 800 / 1,600 / 2,400. Pieces cost 100 to 200 in room 2 (900 for all six) and 120 to 250 in
room 3 (1,080 for all six). Everything else here is a proposal.

## The pictures

Mock-ups made with `tools/verify/upstairs-rooms-mock.html`. The Playroom picture is the game's own room. The other two
use the game's room shell, shapes and cats, but **they are not in the game**. The numbers match the list at the foot of
each picture. (The page also renders at phone size, 390 x 844, into `tools/verify/upstairs-rooms/390/`.)

**Room 1 today, for comparison**

![the Playroom as built](img/upstairs-rooms/playroom.png)

**Idea for room 2: the Sun Porch** (family words: the Nursery)

![the Sun Porch idea](img/upstairs-rooms/sunporch.png)

**Idea for room 3: the Loft** (family words: the Elders' Den)

![the Loft idea](img/upstairs-rooms/loft.png)

## Room 2: the Sun Porch / the Nursery (1,600)

**Look.** Warm and light. Cream walls, a mint skirting board and rug, honey floor. Four tall windows across the back wall
and one on the east wall, a strip of glass roof high along the back (nothing over the floor, so the camera sees in),
potted plants in the corners.

| # | Piece | Price | Proposed id | Spot |
|---|---|---|---|---|
| 1 | Lemon Tree | 160 | `lemontree` | `p2-a` |
| 2 | Basking Shelf | 180 | `baskshelf` | `p2-b` |
| 3 | Wind Chimes | 120 | `windchimes` | `p2-c` |
| 4 | Sunny Hammock | 200 | `porchhammock` | `p2-d` |
| 5 | Fern Bed | 140 | `fernbed` | `p2-e` |
| 6 | Sun Cushion | 100 | `suncushion` | `p2-f` |
| | **All six** | **900** | | |

The 2026-12-07 list said "hammock" and "moss bed". The Travelling Cart already sells a **Hammock Bed** and a **Moss Bed**
(`src/world/dencart.js`), and cart pieces may stand upstairs, so these are renamed Sunny Hammock and Fern Bed.

## Room 3: the Loft / the Elders' Den (2,400)

**Look.** Night time and quiet. Dusk-violet walls with dark wooden beams, a round window with a moon, small stars on the
back wall, a dark floor and a plum rug with a gold edge.

| # | Piece | Price | Proposed id | Spot |
|---|---|---|---|---|
| 1 | Rooftop Perch | 200 | `rooftopperch` | `p3-a` |
| 2 | Star Telescope | 250 | `startelescope` | `p3-b` |
| 3 | Story Chair | 190 | `storychair` | `p3-c` |
| 4 | Lantern String | 120 | `lanternstring` | `p3-d` |
| 5 | Old Trunk | 150 | `oldtrunk` | `p3-e` |
| 6 | Quilt Nest | 170 | `quiltnest` | `p3-f` |
| | **All six** | **1,080** | | |

As in room 1, she may put any of a room's pieces on any of its six spots; the table shows the picture's arrangement.
The perch is looked at, not climbed (no room piece is a perch today).

## Spots and nap spots (both rooms)

**Same plan as the Playroom** (`src/world/playroom.js`): a 10 x 10 room, open to the south, with a door out in the west
wall. Reusing it means the layout rules already tested (2 m between spots, nothing tall behind the landing point, the
whole floor walkable with the widest piece everywhere) are known to work. Every mock piece is 0.95 wide or less, the
Playroom's own limit.

| Spot (`p2-` / `p3-`) | x | z | The den shop calls it |
|---|---|---|---|
| a | -3.4 | -3.4 | back left |
| b | 0 | -3.6 | back middle |
| c | 3.4 | -3.4 | back right |
| d | -3.5 | 0 | left wall |
| e | 3.5 | 0 | right wall |
| f | 0 | -0.8 | the middle |

Nap spots, two a room: `nap-a` (-3.6, 3.7) and `nap-b` (3.6, 3.7). On the Porch they are flat floor cushions (orange,
mint); in the Loft, quilt cushions (rose, blue). Which cats nap uses the Playroom's rule with the turn moved on two cats
per room, so a family with enough cats sees different faces in each room. Nothing is saved.

## Ask the children

Show them the three pictures. Let each child answer alone, then talk. About five minutes.

> **Your den has two more secret rooms.**
> One is a sunny porch with plants. One is a loft with a moon window.
>
> 1. **Which room do you want first?**  ☐ the Sun Porch  ☐ the Loft
> 2. **In the Sun Porch, circle your three favourite things:**
>    lemon tree · basking shelf · wind chimes · hammock · fern bed · sun cushion
> 3. **In the Loft, circle your three favourite things:**
>    rooftop perch · star telescope · story chair · lantern string · old trunk · quilt nest
> 4. **Add one thing** you wish was there: ______________________
> 5. **Take one thing out** that you don't want: ______________________
> 6. Anything the cats should be able to do up there? ______________________

How to use the answers:

- A thing added **replaces** the thing taken out, or the least circled one, so each room keeps six and the same total.
- If both want the Loft first: it becomes the second door (1,600, pieces 100 to 200) and the Porch the third (2,400,
  pieces 120 to 250). That is free to change **now**, before any id is in a save, and not afterwards.
- If the two disagree, keep the order as drawn (Porch, then Loft).
- Answers to question 6 are ideas for later, not part of these slices.

## Build slices (one builder job each)

Weights: 1 small, 2 medium, 3 large. Do them in order, after the children's answers. All stay behind `?upstairs=1`.

### Slice 1: the save and the catalogue · weight 2 · no pictures

Both rooms' ids and spots at once, so there is **one** format bump and one approval. Nothing new is on sale yet.

- `src/denrooms.js`: `room2`, `room3`, twelve pieces, `p2-*` and `p3-*` spots, `ROOM_OF_SPOT`.
- `src/den.js`, `src/denrecord.js`: the new items, spots and the refund list. The doors stay shut until a room is built.
- `src/upstairswords.js`, `src/ui/denshop.js`, `src/ui/denplan.js`: the twelve spot labels and plan cells.
- `src/saveformat.js`, `test/fixtures/save-keys.json`, `test/savekeys.test.js`, `test/upstairs.test.js`, `docs/save-format.md`.
- Start-up cost: only the catalogue rows are start-up code. Estimated under 0.5 kB for the twelve; the builder measures
  with `npm run headroom` and, if it is more, says so in the commit (`node scripts/recordstartup.mjs`).

### Slice 2: the Sun Porch · weight 3 · pictures: yes

- Lift the shared room out of `src/world/playroom.js` (the shell, six spots, live placing, naps, the way out) into one
  new module, so rooms 2 and 3 are a colour set, a dressing and a look table each.
- New `src/world/sunporch.js` and `src/world/sunporchlooks.js`; register in `src/world/areas.js`.
- `src/world/upstairs.js`: door 2 can be bought and walked through (today only door 0 is wired and `live`). Offer it only
  once room 1 is hers (rooms in order, design section 3).
- Every place that names `'playroom'`: `src/indoor.js`, `src/camzoom.js`, `src/coop/table.js`, `src/game/walk.js`,
  `src/game/walkstart.js`, `src/ui/denroomshop.js`, `src/world/holidayspots.js`.
- Tests: the Playroom's plan, shop and budget checks run for the new room.
- Watch: the landing is at 55 merged meshes against a ceiling of 66, and an opening door is left unmerged. Keep only the
  moving slab unmerged.

### Slice 3: the Loft · weight 2 · pictures: yes

- New `src/world/loft.js` and `src/world/loftlooks.js` on slice 2's shared module; door 3, `areas.js` and the same list
  of places; its test and budget rows. The telescope in the mock lies level, so no new shape is needed.

Not in these slices (in the 2026-12-07 design, still unbuilt, one small job later): the framed picture for a finished
room and the home screen's "a door can open now" line.

## Budget against room 1 as built

Counted the way `test/upstairs.test.js` counts, after merging, napping cats left out. Room 1's figures from the same page
agree with the test's recorded ones.

| Room | Meshes / casters / triangles, empty | With six pieces |
|---|---|---|
| 1, Playroom (built) | 19 / 16 / 1,108 | 50 / 47 / 4,520 |
| 2, Sun Porch (mock) | 22 / 20 / 2,140 | 42 / 40 / 4,780 |
| 3, Loft (mock) | 19 / 14 / 1,468 | 48 / 43 / 2,858 |
| Playroom's test ceiling | 23 / 20 / 1,350 | 60 / 57 / 5,500 |

- Each room is its own place, so only one is in memory: rooms 2 and 3 cost nothing while she is elsewhere.
- Both full rooms fit under room 1's full ceiling. The **empty** Porch (windows, glass roof, plants) has more triangles
  than the Playroom's empty ceiling, so it needs its own test row (about 22 / 20 / 2,600). The mock's empty rooms have no
  decor beyond what is pictured.

## The save note (needs the owner's approval)

The new ids go inside the existing `den` record. **No new key, but it is a save-format change**: `SAVE_FORMAT` goes up by
one (10 today, so 11 if nothing else lands first).

| What the bump holds | |
|---|---|
| New ids in `den.owned` | `room2`, `room3`, the twelve piece ids above (or the children's) |
| New spot ids in `den.placed` | `p2-a` to `p2-f`, `p3-a` to `p3-f` |
| `owned` cap | stays 64 (12 den + 16 cart + 3 rooms + 18 room pieces = 49) |
| Merge | `denRefund` also gives back a room or piece from rooms 2 and 3 that both devices bought. This matters: room 3 is 2,400 |
| `test/fixtures/save-keys.json` | new entry `"11"`, **the `"10"` list byte for byte** (no new top-level key) |
| Older builds | drop the new ids if they re-save a local save; the format gate stops them writing over a format-11 cloud save |

Ids are append-only and permanent: they are settled after the children answer and before slice 1.

## The owner's open choices

1. **Show the children these pictures?** Pick: yes, after they have walked into the Playroom once (`?upstairs=1`).
2. **Approve the format bump** in the table above, for slice 1. Decision 1a (2026-12-07) approved this shape in
   principle; this asks you to confirm it with the ids named. Pick: yes.
3. **Both rooms' ids in one bump** (pick), or one bump per room.
4. **Rooms in order** (room 3 only after room 2), as the first design said. Pick: yes.
5. **The renames** Sunny Hammock and Fern Bed. Pick: yes.
