# Bookshop Lane: design (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-bookshop-lane`. Docs and a picture page only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc for this page, **[J]** my judgment or estimate (nothing is measured).

> ## OWNER READ REQUIRED BEFORE ANY BUILD
>
> Nothing here is approved. Please read the verdict (section 11) and answer D1 to D4 (section 12). Until then: no code, no `?switch`, no id, no save key. The ids and switch in section 8 are proposals and appear nowhere in the game.

Pictures: `tools/verify/bookshop-lane/{map,lane,window,trail,shelf}.png` (gitignored). The page `tools/verify/bookshop-lane/index.html` is in git and re-makes them:
`node scripts/record-page.mjs --url file://$PWD/tools/verify/bookshop-lane/index.html --out tools/verify/bookshop-lane --shots map,lane,window,trail,shelf --size 1280x720`. They are flat paintings of composition and sizes, not the game's renderer or final art.

## 1. The world in one paragraph

A short, warm, cobbled lane where it is always a quiet late afternoon. Two bookshops, a map shop and a tea room face each other, and at the far end a walled reading garden has a bench, a pear tree and string lamps. Each of three shop windows holds a small paper-theatre scene of a place the cat has walked in: the Docks, the Reef, the Moor. A bookseller sweeps their step, a few people read, and Inkpot, the shop cat, sleeps wherever the book is that someone wants. The cat hops up on a sill, sits, and the window's card says where she has got to in that place. The lane is a small, calm way to remember older worlds and want to go back.

## 2. How it differs from what exists or is planned

| | What it is | Why the lane is not it |
|---|---|---|
| Market Square | stalls, a treat game and errands **[E]** `src/world/market.js`, `features/editions.json` (`place-market`) | The Market is busy and about swapping and catching. The lane has no stalls, nothing to carry between traders, and its subject is the **other places**. |
| Old House | a home with secrets and a library room **[E]** `docs/superpowers/specs/2026-11-20-old-house-design.md:48` | A home, indoors, about its own rooms. The lane is outdoors and public. |
| Night Museum | an indoor world after closing time (as the job brief describes it) | I found **no Night Museum design** in `docs/superpowers/specs`, `docs/research` or the briefs folder, so this row rests on that one line. The lane is outdoors, by day, with no after-hours premise. Do not give both a "windows with scenes of other places" idea. |
| Postcard album | a card per place inside the Journal **[E]** `docs/superpowers/specs/2026-12-10-postcard-album-design.md` | A keepsake, not a place. It is design only: `src/postcardwords.js` does not exist yet. The lane's window card must not become a second album (section 11). |
| Treehouse | has a deck called **The Little Bookshop** **[E]** `src/treehousepages.js:6`, `docs/superpowers/specs/2026-11-28-story-cards-design.md:106` | One letter stop up a tree. Not a street, but the **word overlaps**: if the lane is built, its shop signs should not say "The Little Bookshop". |
| World map teaser | a title and one line per place with a story **[E]** `src/placestory/cards.js` `placeTeaser`, `src/ui/placeteaser.js` | Already a "way back" to older places, without walking anywhere. This is the lane's biggest weakness (section 11). |

The brief's overlap grep: no spec or brief proposes a bookshop or bookstore world. "Library" is only the Old House's room and unrelated technical uses.

## 3. Layout (picture: `map.png`)

Footprint **56 x 20 m** [J], against the Reef's 96 x 84 m **[E]** `src/world/reefplan.js:12` and the Market's 42 x 44 m **[E]** `src/world/marketplan.js:65`. It is about a seventh of the Reef's area: a lane should be walked end to end in half a minute.

| Part | Where (x east, z south, metres) | Size |
|---|---|---|
| Arch and spawn | west end, x -28 to -24 | 4 x 6 |
| The lane (cobbles) | x -24 to 14, z -3 to 3 | 38 x 6 |
| **The bookshop** (the bookseller's, with the outdoor table; Docks window) | north, x -22 to -12 | 10 x 7 |
| **The map shop** (Reef window) | north, x -6 to 4 | 10 x 7 |
| **The tea room** (Moor window, three outdoor tables) | south, x -16 to -4 | 12 x 7 |
| **The second-hand bookshop** (Inkpot's usual chair at the door) | south, x 0 to 10 | 10 x 7 |
| Reading garden (pear tree, two benches, a low wall, string lamps) | east, x 14 to 28, z -9 to 9 | 14 x 18 |

Shops are fronts with a painted or shallow interior; **no door opens** (no interiors, no new camera rules). Each window bay is 2.4 m wide and 1.8 m high with a flower-box ledge at 0.45 m under it, a perch the cat already knows how to hop to [J]. A window card must work from the ledge and from the cobbles in front, so a child who misses the hop is not stuck.

## 4. The signature verb: the bookmark trail (pictures: `trail.png`, `window.png`)

**Sit at a window.** The trail gives that verb a reason.

1. A breeze lifts the bookmark out of the book on the bookseller's table. It leaves little **page-corner scraps** on the cobbles, cream with one folded edge, that catch the light.
2. The cat follows them to a window. At the window she **hops up and sits** (about 1 second, the same stillness the game already asks for at a rock pool: "Sit very still at a rock pool" **[E]** `src/clanphrases.js:773`).
3. The scene behind the glass **comes alive** for a few seconds (the Reef's fish turn, the Docks' lantern sways, the Moor's grass bends), and a **card** opens.
4. A scrap peels off the glass and tumbles on to the next window. Three windows, in an order drawn from the walk's seed.
5. The last scrap is poking out from under **Inkpot**, asleep. Sit beside Inkpot; after a moment Inkpot yawns, stretches and rolls off the bookmark.
6. Carry the bookmark back to the book (the carry the game already has). The bookseller opens it in the reading garden.

About three or four minutes. Nothing can fail: no timer, a scrap never blows out of reach, and if the cat wanders, the nearest scrap flutters now and then (the page-hint pattern: a name and a hint per find, **[E]** `src/lighthousepages.js:17-24`, `src/clanphrases.js:770-785`).

**The window card.** Picture, name, one or two lines.
- Picture: the place's shipped map thumbnail, `public/places/thumb/<id>.webp` **[E]** (no new picture files).
- Words: one line written for the window, then the place's own "story so far" line when it passes the word scan. Story card words exist for only **12 places** (`STORY_PLACES`, `src/ui/storycard.js:18` **[E]**): the Reef is one; the **Docks and the Moor are not**. They have a place-story card instead (`src/placestory/cards.js`; the Moor's is the Long Dry's, which can be empty before it starts). So the window asks `cardText` for the Reef and `placeTeaser` for the Docks and Moor, and falls back to its own line when there is nothing.
- **Only places she has walked in** (`state.walks[id] >= 1` **[E]** the passport's rule, `src/passport.js`) and that her edition shows. A window for a place she has not seen shows a closed picture book on a stand and one line, with no padlock and no count: "This book is waiting for a new walk."
- No "Go there" button in the first build: travel is the map's job, and a second way in would have to repeat every gate rule.

## 5. Life

| Who | What they do | Notes |
|---|---|---|
| The bookseller | sweeps the step, waters the flower box, reads aloud at the end | one person figure (`src/people/`, lazy as in the five places with people **[E]** `src/world/areas.js:29-32`) |
| Inkpot, the shop cat | sleeps; moves to a new spot each walk (chair, sill, map drawer, bench) | never chases or hisses; the name is only a proposal |
| Two strays | one naps on the map shop step, one watches the tea room from the wall | they greet like any stray; nothing to feed |
| Three readers | one on a garden bench, one at a tea table, a child cross-legged by the second-hand shop | they read, turn a page, look up and smile when the cat sits close |
| Small things | pigeons that hop aside, a drifting page, steam from the teapot, a bicycle with books in its basket | all still under reduced motion; fewer on the low tiers |

## 6. Story, three steps (walk-scoped; nothing saved)

1. **The slipped bookmark.** "My bookmark has blown away, and I was just at the good part." Follow the first scraps.
2. **Three windows.** Visit the three scenes; each card is a memory of a place.
3. **Under Inkpot.** Find the last scrap, bring the bookmark home, and settle in the garden while the bookseller reads one short, made-up page about a cat who visited all three places. The lamps come on, warm and early.

Walking in again starts it afresh with a new window order. The card scenes follow her real progress in the other places, so the lane changes as she plays them; that is its only reason to come back [J].

## 7. Safety and wording

- **No real book titles, authors or characters**, on spines, signs, cards or in the read-aloud. Spines are plain colour bands with no letters. Shop names are plain ("Books", "Maps", "Tea").
- **Banned words** in every new player string: scary, dark, lost, trapped, hurt, dead, grave, haunted, fight (the scan in `docs/superpowers/specs/2026-12-09-summer-splash-design.md`, D4 and D5 **[E]**).
- **Reused lines need the same scan.** Some existing card lines contain those words ("A baby glow-worm named Lumi has lost her glow", `src/ui/storycardwords.js:43`; the lighthouse's "dark" lamp at `:105`) **[E]**. A window never shows a failing line: it falls back to its own. A test checks every line a window can show. The three first windows (Docks, Reef, Moor) have no hit in the lines I scanned.
- Draft lines (not final): "A bookmark slipped out of my book." / "Here is the water by the old docks." / "Down here, the reef is waking up." / "The wind is moving over the moor." / "There you are, Inkpot. You were sitting on it!"
- Both word sets (`src/clanwords.js`, `src/offclanwords.js`); no series word in the everyday set.
- No player text, no network, no chat, no new storage, nothing sent to a partner. A card reads only her own save. Any string put into HTML goes through `textContent` or `escapeHtml`.
- Reduced motion: scraps lie still with a soft glow, scenes do not animate, the trail works the same.

## 8. Save id and switch: a PROPOSAL, never applied

| Item | Proposal | Cost |
|---|---|---|
| Area id | `bookshop` ("Bookshop Lane") | none while behind the switch |
| Switch | `?bookshop=1`, one line in `src/devworlds.js` (solo walk only), made by `node scripts/newworld.mjs` **[E]** `docs/new-world.md` | the start-up line only |
| Editions line | `world-bookshop`, shaped like `world-hollow` in `features/editions.json`; default off | docs row |
| `walks.bookshop` | **only if it ever goes on the map** | **save-format change: the owner's approval** |
| Story record `bookshop` in `STORY_PLACE_IDS` | only if progress should last between walks; not recommended | save-format change |

Slices 1 to 3 add **no save key**: the trail lives for one walk. `test/fixtures/flat-trace.*.json` stay byte-identical. Region and map circle are not chosen (the map chunk had 1.7 kB left when the build ladder was written, `docs/superpowers/specs/2026-12-09-world-build-ladder-design.md` section 2).

## 9. Cost (all estimates [J])

Triangles, against the ordinary area ceiling of 70,000 (meshes 450, casters 380 **[E]** `docs/beauty-backlog.md` section 4) and the Market's 62,000 (`test/fixtures/area-budgets.json`).

| Part | Triangles | Meshes |
|---|---|---|
| Cobbles and garden ground | 4,000 | 3 |
| Four shop fronts (merged per material) | 12,000 | 16 |
| Three window paper theatres (three flat layers each) | 1,500 | 9 |
| Books, crates, signs, flower boxes (merged or instanced) | 5,000 | 6 |
| Tea tables, benches, lamps, wall | 4,000 | 6 |
| Pear tree, hedges | 5,000 | 3 |
| Bookseller and three readers | 6,000 | 12 |
| Scraps, bookmark, pigeons | 500 | 3 |
| **Total** | **about 38,000** (hold under 45,000) | **about 58** (hold under 90) |

Cats (strays, Inkpot) are made by the walk and are outside the build count, as at the Lighthouse (about 19,000 triangles for two cats **[E]** the note in `test/fixtures/area-budgets.json`); keep at most two within 48 m of full detail. A new budget row is added; none is raised.

| Download | kB gzipped | When |
|---|---|---|
| Start-up | about +0.1 (the switch and loader lines); under the 0.5 kB rule (recorded 625.93 **[E]** `test/fixtures/startup-kb.json`) | always |
| Lane chunk | 25 to 35, ceiling 110 (`scripts/buildjson.mjs:54`) | only on a lane walk; **all lazy** |
| Card words and view | inside the lane chunk or the existing lazy card chunk | at a window |
| Window thumbnails | already shipped, 2.9 to 15.6 each (postcard design, section 5) | when a card opens |

## 10. Slice order (one pull request each, behind `?bookshop=1`)

1. **Layout (about 4 days) and the first slice to judge.** The generator run, plan file, cobbles, four fronts, garden, arch, **three windows with their scenes and sit-to-open card**, a never-stuck sweep and a budget row. No people, no trail. This already answers "is sitting at a window nice?".
2. **Life (about 3 days).** Bookseller, readers, Inkpot, two strays, pigeons, steam, the area's sound.
3. **Story (about 4 days).** The bookmark trail, Inkpot's last scrap, the read-aloud, words in both sets, pictures at phone size.

Only after the children have walked it: the map, the `walks` key, a catalogue row (a fourth, separate decision; about 3 more days).

A smaller first step still: **one window** on a street that exists, with no new world. It tests the verb in about a day, but it changes an existing area's budget and layout, so I do not recommend it over slice 1.

## 11. Verdict: **build with changes**

Build slice 1 only, behind the switch, **after** the postcard album's first job, and decide on slices 2 and 3 once the children have tried it.

**For.** No earlier design is a calm street whose subject is the other places. It reuses cards, thumbnails, carry, hints and the dev-switch seam, so it is small. Sitting still at a window is a very cat-like thing to do.

**Against, plainly.**
- The windows tell her what the map teaser and the story cards already tell her. The lane adds a walk to information.
- It has little to *do* after the first trail, which is a three-minute thread. Without play of its own it is a menu you walk through.
- A full world (map circle, save key, art for the map) costs more than its content earns today.
- Three windows can only ever show three places at a time; "all of them" would need rotation, which needs more scenes to draw.

**The changes** to the brief's idea: no tea room or shop interiors; no travel button; no save, map or catalogue row at first; windows show only visited places; a three-window cap.

**Alternatives weighed.**

| Option | Verdict |
|---|---|
| **A tab of the story cards** (a "bookshelf" in the Journal: one spine per visited place, tap to open its card; picture `shelf.png`) | Cheapest (about 2 days, no world, no save). **Not recommended**: it is almost the postcard album again (one entry per walked place in the Journal). If a shelf look is wanted, make it a style of that album, not a third list. It also loses the whole point, walking up and sitting. |
| Full world straight away | Do not build. |
| Windows dressed into the Market Square | The Market is Clan Edition's and busy; scenes would compete with its errands, and it has a 62,000 triangle row to share. |
| Nothing | A fair choice. If the postcard album ships and the children use it, the lane has even less to add. |

**What would change my mind to "do not build":** in slice 1, a child reads one card and does not walk to the second window.

## 12. Decisions for the owner

- **D1.** Slice 1 behind `?bookshop=1` (about 4 days): yes or no? Default: yes, but after the postcard album.
- **D2.** The shop cat's name (Inkpot) and the lane's name.
- **D3.** Should an unvisited place show a waiting book (recommended) or the scene itself as a teaser?
- **D4.** Later only: a place on the map, which needs a `walks` key (a save change).

## 13. If it is built: tests and risks

- Pure plan file: every walkable metre reaches the spawn; each sill and Inkpot's four spots are reachable; the card opens from the ground too.
- A scripted walk completes the trail for every window order and every Inkpot spot.
- Word test over every line a window can show, both word sets (section 7).
- Windows respect `walks` and the edition; a bare save shows three waiting books and the trail still finishes.
- Risk: place-story cards are written for the place's own walk (`placeStoryCard` takes an `on` flag, `src/placestory/cards.js` **[E]**); from outside, use `placeTeaser`, and check the Long Dry's empty case.
- **Not verified:** the real triangle and kB cost, whether the sit-detection of the Lighthouse's rock pool can be reused as it is, and how a 2.4 m window reads on a phone.
