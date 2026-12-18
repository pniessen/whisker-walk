# Review: the overworld-map research, which ideas the map took (audit)

2026-12-18. Read from files only (no code, test, baseline or save file changed, no pictures). Sources: section 4 of
`docs/research/2026-12-07-overworld-maps.md` (14 ideas), the earlier note `docs/research/walkable-world-map-2026-12.md` (its
patterns, sections 3 and 5 and the three options), the code in `src/worldwalk/`, `src/ui/mappan.js`, `src/ui/territorymap.js`, the
three map designs (`docs/superpowers/specs/2026-11-19-world-map-design.md`, `2026-11-28-map-rework-design.md`,
`2026-12-10-world-map-expansion-design.md`) and `git log`. The research rule holds here too: patterns only, no other game's
characters, art, names or levels, so none are named below.

## Short answer

Of the 14 ideas: **4 built** (3, 4, 5, 13), **6 partly** (1, 6, 7, 9, 10, 11), **3 not built** (2, 8, 14), **1 not built and
not planned** (12). None was dropped by a decision. The biggest gap is the pair the research ranked first and second:
`src/worldwalk/life/memory.js` and `src/worldwalk/life/invite.js` are still empty seams ("it does nothing yet", :2-3 and :2-3
of each file), and PR #409 ("the map remembers, and invites") is still open. The earlier note's Option B (a walkable map with
a path graph, baked pictures and a list) is built in full; Options A and C are not the shape the map took.

## The 14 ideas (section 4 of the 12-07 page)

| # | Idea | State | Proof |
|---|---|---|---|
| 1 | The map remembers what you did | **Partly** | Marks exist only as a list on the place *card*: `src/worldwalk/card.js:131-140` (`marksHtml`: story, jobs, finds, walks) over `progressMarks` `src/worldwalk/model.js:25-34`; the pure per-place status `life/status.js:52` is ready. Nothing is drawn *on the map*: `life/memory.js:1-7` is a seam that does nothing; PR #409 open |
| 2 | Living invitations instead of arrows | **Not built** | `life/invite.js:1-7` is an empty seam. The map does have life (landmark parts move, `life/parts.js`; clouds and gulls, `life/sky.js:1-4`; foam, `life/waves.js`), but none of it says "something new here". Arrows stay held (`src/worldwalk/arrows.js` is only the held arrow *keys*) |
| 3 | The gate opens in front of you | **Built** | `src/worldwalk/reveal.js:1-3` (glide to the gate, it swings open, any input skips, reduced motion fades); the one-time "seen" record `life/opened.js:1-5` (`MAP_OPEN_KEY`, written before the show, `REVEAL_MAX = 2`); wired `life/index.js:19`. A place opened while the map is up swings its gate open too (`scene.js:109`, `GATE_OPEN_S`) |
| 4 | Zoom that changes what you see | **Built** | `life/regions.js:1-3,26` (`zoomName`: near, mid, far; far out, region chips with "open of all" tally, `:110`; a tap glides in); CSS `life/life.css:3-14` (far: dots, names hidden, chips shown). Pinch and wheel zoom `gestures.js:5-8,24-25`; `camera.js:90` (`zoomT`). The tally is a number, not a paw per place |
| 5 | A table map for the Board | **Built** | `table/index.js:1-5` (flat table, names turned to the child who pressed, other children's cats as tokens, Go held); `table/seat.js:1-3,SEAT_DEG`; `table/tokens.js:1-4` (this device only, text only); `table/hold.js:1-2` (`GO_HOLD_MS = 200`); words `table/words.js:3-6`. Pieces stay optional. Not done: a token in each child's own *colour* (tokens are numbered, `tokens.js` `Other.n`) |
| 6 | Both cats on the map | **Partly** | Only on the Board table: the device's other players show as tokens over the place they last chose (`table/tokens.js:1-4`). No co-walk pair on a phone or tablet, no "walk onto the other's plaza", no sibling shadow. Branch `origin/family-on-map` has no commit beyond `main` (checked 2026-12-18), so nothing waits there. Cloud-shared anything needs the owner |
| 7 | Small secrets on the map itself | **Partly** | Found tunnels only: burrow marks and a dotted line, and a shortcut road (`tunnels.js:1-8`, `scene.js:85-87`, `model.js:56-57`), behind `?tunnels=1`. No lost toy, blanket or hidden turn-the-camera find, and no sticker reward |
| 8 | Postcards from each place | **Not built** | The only picture is the fixed baked card thumbnail (`thumbs.js:1-4`, `scripts/bake-places.mjs`, 25 files in `public/places/thumb/`). No first-visit stamp, no chosen-photo front |
| 9 | Regions with their own feel | **Partly** | Six named regions (`life/words.js:4-12`, `life/regions.js:28`); each place tints the land round it (`terrain.js:164-170`); one tall landmark per place (`landmarks.js`). No per-region sound or music cue: `themeCue` is only called for the map as a whole (`index.js:330` "quiet", `:350` "menu") |
| 10 | Spaces that do something, and dice | **Partly** | The board style has round spaces on the roads and a hopping cat (`board.js:3-4,198-218`, `boardhop.js:1-3`) and two dice to tap (`boarddice.js:1-2`, "nothing in the game depends on it"). No happenings on spaces, and the dice do not move the cat: no "roll to a surprise place" |
| 11 | A quiet tally, one tap away | **Partly** | Per place on the card (`card.js:131-140`, "all done" tick at :133); per region a count (`life/regions.js:110`). Not built: a ring or star on the place itself, the "something still hidden" hint, the same marks in the LIST rows (`views.js:50-58` show name and line only) |
| 12 | Step into the miniature | **Not built, not planned** | No dive in `src/worldwalk/` (the only "dive" is the tunnel burrow, `tunnels.js:13`). The research itself said a plain fade may stay on weak iPads |
| 13 | Day, night and weather on the map | **Built (day and night); weather not** | `life/daylight.js:1-5` (sky, lights, sea, lit windows, gates; stars on the water; `?hour=` to test), glowing parts `:16`, dawn and dusk by month `:30-36`; off under a map style. No snow or rain |
| 14 | Found shortcut posts | **Not built** | No per-place "first walk puts up a post" record anywhere in `src/worldwalk/`. The nearest things are different: the LIST jumps straight in and offers "last place" (`views.js:56-58`), and found tunnels |

## The earlier note's patterns (`walkable-world-map-2026-12.md`)

| Idea | State | Proof |
|---|---|---|
| Option B: a walkable path graph, baked thumbnails, an overview and a list fallback | **Built** | `graph.js` (roads as a graph, `TAP_SNAP` :19), `walker.js`, `model.js:69,89` (`tripTo`, `tripToPoint`), `thumbs.js`, `views.js` (LIST) |
| Option A: a token on today's pannable map | **Dropped** | Superseded by B; `src/ui/mappan.js` and `src/ui/territorymap.js` remain as the older map and the clan-territory map, not the world map |
| Option C: regional hub scenes | **Not built** | Regions are only chips on one map (`life/regions.js`) |
| Tap-to-travel, cancel on any touch | **Built** | `index.js:160-171` (`go`, `tripTo`), `graph.js:19`; trips capped at 2.6 s, `graph.js:358` (`MAX_S`) |
| Stick or keys that follow the roads | **Built** | `walker.js:5,83` (`DRIVE_SPEED`), `arrows.js:1-6` (held keys, diagonals), `input.js` |
| Pad and keyboard reach every place | **Built** | `input.js`, `controls.js`, `gestures.js` (pad listed in each) |
| "Back to last place" and a quick list | **Built** | `views.js:56-58` (`wwm.lastplace`), the LIST button `views.js:38`, `?maplist=first` (`index.js:62`) |
| Static baked previews (no live 3D) | **Built** | `thumbs.js:1-4`, `scripts/bake-places.mjs`. Not built: the animated-still upgrade |
| Locks as things in the world; show only the next one or two | **Built** | A gate across each locked road (`scene.js:96`), `?maplocks=` modes (`index.js:70`, `card.js:87`) |
| "You are here" and an overview zoom | **Built** | `views.js:52` (`wwm.today`), `life/regions.js` far zoom |
| Reduced motion, big targets, a list as the full alternative | **Built** | `reduced` threaded through `index.js:53-58`, `reveal.js:2`, `life/motion.js:117`; far-zoom dots keep a 44 px hit (`life/life.css:3`); polite line `reveal.js:46` (PR #1649 adds the card and arrival line, open) |
| A stale-picture check for baked thumbnails | **Not found** | No test reading the thumbnails' age turned up; worth one small check |
| The Board's lost contacts reset a held stick | **Built** | Go is held by a finger with a 24 px slop (`table/hold.js`, `HOLD_SLOP_PX`); the Board boot replays touches (`hold.js:2-5`) |

## Next map ideas (ordered, each one job)

1. **Draw the marks on the map (idea 1, first slice).** Fill `life/memory.js` using `life/status.js`: one ring or star per place
   when everything is done, in the merged geometry; no new save keys. Watch the triangle ceiling (map-tri-ceiling-50k, #1563).
   Check what PR #409 already holds first, and land or close it.
2. **Waiting cat or sparkle at a place with something new (idea 2).** Fill `life/invite.js`; a still marker under reduced motion.
3. **Marks in the LIST rows (idea 11).** `views.js:50-58` add the same done and "all done" mark the card shows. Text only.
4. **Per-region sound cue (idea 9).** A short cue when the camera crosses into a region, using `themeCue`; off when quiet.
5. **First-visit shortcut posts (idea 14).** One local record per place (cat-scoped key like `life/opened.js`), a post drawn at
   the place, tap goes straight in.
6. **A Board token in each child's colour (idea 5's gap).** `table/tokens.js` only; the colour from the player record.
7. **Snow on the Snowville miniature in winter (idea 13).** Date-driven emissive or colour change in `life/daylight.js`.
8. **A stale-thumbnail check.** A test that fails when an area changed since its picture was baked.
9. **A first hidden find on the map (idea 7).** One lost-toy spot, never needed for progress, a sticker reward (a save-shape
   question: ask the owner first if it needs a new key).

Left for later, or the owner: postcards (idea 8, a local photo store), both cats on every device (idea 6, any cloud-shared part
needs the owner), the dive into a place (idea 12), the dice that move the cat (idea 10).
