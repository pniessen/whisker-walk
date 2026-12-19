# Walkable map: follow-ups (design only, 2026-12-09)

> **Status (checked 2026-12-18):** every slice is built: 1 `?maplocks` (4d03aa5fc), 2 `?maplist=first` (bfcdab997), 3 the Map style
> Settings row (af52c5fbe), 4 the a11y pass (`docs/a11y-audit.md:29-30`), 5 stale-thumbnail hashes (d630c8ece), 6 the map is on by
> default (35707b023, owner 2026-12-10). Q2 is answered by the build; Q3 and Q4 are trials with no recorded owner verdict; Q1 is
> still open. "What is built" below is out of date (the map is on by default, Settings has a Map style row, the editions lines
> are at 51, 62, 63 and 65). Every switch has its editions line. Per-row evidence:
> `docs/reviews/2026-12-18-walkable-map-followups-spec.md`.


Design only: no code, test or save change comes with this page. It turns the research
(`docs/research/walkable-world-map-2026-12.md`, open questions at line 115) and what is already built into a short,
ordered list of small slices, each sized for one builder job. Weights follow `lanes.md` (1 = about half a day, 2 = a
day, 3 = two to three days, 4 = a week).

## What is built

The research recommended Option B (a small 3D map you walk). It is in the game, off by default:

- **The walk-around map**, a lazy chunk (`src/worldwalk/index.js`), opened by the door `src/ui/walkmaphook.js:15`
  (`walkMapOn`; Settings "Walk-around map", `?map=new|old`, per device, `src/settings.js:33`). Wave 2 (slices S0 to S6, PRs
  #390, #395, #396, #398, #409, #410, #412) put in what the file header of `src/worldwalk/index.js:1-5` lists: the cat
  stands at the last place; a tap on a place or a road walks her there (`walker.js`, `graph.js`); arrow keys and the
  pad step along roads; standing at a place opens its picture card with Go (`views.js:45`, `cardHtml`); a place she cannot
  enter is visible **behind a gate on its road** (`graph.js:9`, gates drawn at `scene.js:153`, opening animation at `scene.js:106`);
  a **List** button shows every place (`views.js:64`, `listHtml`; opened at `index.js:149`); whole-map and back-to-cat buttons
  (`views.js:23`, `barHtml`); baked thumbnails (`src/worldwalk/thumbs.js`, `scripts/bake-places.mjs`, 23 files in
  `public/places/thumb/`); reduced motion makes the walk instant (`graph.js:352`, `walker.js:12`). I could not map each S-number
  to a PR from the repository (the PR titles were not readable from the build box), so the list above is by feature.
- **The board-game style** (PR #369): `?mapstyle=board|diorama`, remembered as `settings.mapStyle`
  (`walkmaphook.js:29`, `settings.js:36`), its own lazy chunk (`src/worldwalk/boardstyle.js`, `board.js`, `boardhop.js`);
  no Settings row yet (the comment at `walkmaphook.js:26` says so).
- Editions lines already exist: `walk-around-map` and `map-style` in `features/editions.json` (lines 42 and 47). Both are `on`
  everywhere except `swift`, which says "not built".

So three of the research's four questions are half answered by what shipped: the cat **does** walk (Q2), locked places
**are** visible behind a gate (Q3, a "silhouette" answer) and there **is** a list (Q4). What is missing is the owner's
confirmation of each, a way to try the alternatives cheaply, and the road from "off" to "the default".

## The four open questions

Pictures: `img/walkable-map-followups/` (made from `tools/verify/mock-walkmap-*.html`; mock-ups, not the game).

### Q1. What does the owner remember of the Bloogs map?
- **Recommendation:** treat it as unknown and do not design around it. The shipped map already has what the research
  could confirm of the genre (a walker, stops, a preview).
- **Cheapest test:** no code. Show the owner the three mock-up pictures below next to a phone-sized capture of `?map=new`,
  and ask "is it closer to this or that?". A screenshot of the Bloogs map from the owner would end it (research line 36).

### Q2. Must the cat walk on the map, or is a token enough?
- **Recommendation:** keep the walking cat (built, cheap, and the owner's "walk across it" ask). Do not build the token.
- **Cheapest test:** none to build. If the owner doubts it, the existing `?map=new` against `?map=old` (flat map) is the
  comparison; a token is the `walker.js` walk with the cat model swapped for a marker, a one-line experiment only if asked.
  Mock-up (`token.png`): the walking cat against a marker.

![the cat walks, or a token hops](img/walkable-map-followups/token.png)

### Q3. Locked places: silhouettes or hidden?
- **Recommendation:** silhouettes with a gate (today), plus the **name only for the next place** (picture C). It keeps the
  "something to open" pull without a wall of 🔒 over about 22 places, and a child can still see the whole world.
  Hidden-until-near (B) hides the goal and makes the list and the map disagree.
- **Cheapest test:** a `?maplocks=all|next|hidden` switch (slice 1) read where `stopHtml` and the gate loop decide what
  to draw; the owner flips the address on his own phone. No rebuild, no save key.

![locked places: three looks](img/walkable-map-followups/locked.png)

### Q4. Is a plain list an acceptable fast path?
- **Recommendation:** yes, and make it a real first-class path: a `?maplist=first` trial where Change place opens on the
  list with "Back to the last place" on top and the map one tap away. The list exists (`views.js:64`); only its order of
  appearance changes.
- **Cheapest test:** the switch itself (slice 2), tried by a frequent picker for a week.

![the list as the first screen](img/walkable-map-followups/list.png)

## The slices, in order

Each slice: its own `?switch` and `features/editions.json` line (a new switch needs one, `test/editions.test.js`),
**save-format change: none expected** (everything below is per-device settings or drawing; if a builder finds it needs a
save key it stops and reports).

### 1. Locked-place look trial (`?maplocks=`) · weight 1 · no pictures to bake (before/after screenshots for the owner)
- **Files:** `src/worldwalk/views.js:13-20` (`stopHtml`: icon, name, `shut`), `src/worldwalk/worldwalk.css:12-15`
  (`.wwm-stop.shut`), `src/worldwalk/scene.js:153,230` (which gates are drawn), `src/worldwalk/words.js` (a "next" word if
  needed), `src/ui/walkmaphook.js:29` (the pattern to copy for reading a `?switch` into a setting), `src/settings.js:36`
  (a `mapLocks` enum beside `mapStyle`), `features/editions.json` (line like `map-style`).
- **Done:** `all` (today, the default) is byte-for-byte the current output; `next` names only the `s.next` stop
  (`model.js:45`); `hidden` draws neither pin nor gate until the cat is within a set distance. The list and a stop's
  accessible label stay honest in all three (a hidden place is still in the list: colour or distance is never the only cue).
  Tests added to `test/worldwalk.views.test.js`; no new test file.

### 2. List-first fast path (`?maplist=first`) and "Back to the last place" · weight 1 · pictures: one
- **Files:** `src/worldwalk/index.js:149` (`setList`) and `index.js:393` (`createDoor`, where the sheet opens),
  `src/worldwalk/views.js:23` (`barHtml`) and `:64` (`listHtml`), `src/worldwalk/words.js` (a line for the button),
  `src/ui/walkmaphook.js:15` (switch reading), `features/editions.json`.
- **Done:** with the switch on, the sheet opens on the list, the current place is the first row and a big button goes
  straight to it; the map is the bar's other button. Go still travels through the existing `data-dr-place` button, so
  nothing in the pick path changes. Row height stays 48 px (`worldwalk.css:38`). Off by default.

### 3. A Settings row for the map style · weight 1 · pictures: one (the row)
- **Files:** `src/ui/homebase.js:563` (next to the Walk-around row), `src/ui/homesettingsclick.js:60` (the click handler),
  `src/settings.js:36` and `:158` (the setting is already clamped there), `src/ui/walkmaphook.js:26`.
- **Done:** a two-choice row (Diorama / Board) that sets `mapStyle`; `?mapstyle` still works. The `map-style` editions line
  gets its `settings` note updated. The row is only shown when WebGL exists, as the Walk-around row is.

### 4. Map accessibility pass against `docs/a11y-audit.md` · weight 2 · pictures: no
- **Files:** `src/worldwalk/views.js:13-20,23-27` (names, `aria-pressed`), `src/worldwalk/worldwalk.css:7,20,38` (48 px
  targets, focus rings), `src/worldwalk/index.js:285-362` (focus and Escape: the layers at 362), `docs/a11y-audit.md`
  (add a row for the map; the audit predates it). Research item "list as a full alternative, reduce motion, hold-free
  controls" is the checklist (research lines 90-93).
- **Done:** a written audit row, every found gap either fixed or listed, and a real-browser run at 390x844 and 320x568 with
  `prefers-reduced-motion` showing no running animation (the gate fade at `scene.js:106` and the hop in `boardhop.js` are the
  two to check). No behaviour changes beyond the gaps.

### 5. Thumbnails stay true · weight 2 · pictures: yes (re-baked thumbnails, reviewed by the owner)
- **Files:** `scripts/bake-places.mjs`, `tools/verify/bake-places-views.js`, `src/worldwalk/thumbs.js:4`,
  `public/places/thumb/` (23 files), `test/worldwalk.thumbs.test.js` (today it only checks that every place has a picture and the set stays small).
- **Done:** a place changed by a beauty pass (new landmarks land often) shows a stale picture today. A test names which
  places changed since their thumbnail was baked (hash of the place's world source recorded beside the picture), and
  `node scripts/bake-places.mjs` refreshes just those. Image budget stays inside the lazy-picture allowance the research
  set (150-300 kB). No start-up change (the thumbnails are fetched only when a card shows).

### 6. Make the walk-around map the default, after the owner agrees · weight 1 · pictures: no
- **Files:** `src/settings.js:33` (`walkMap: false`), `src/ui/walkmaphook.js:15-22` (the read), `features/editions.json:42`
  (the "default" text: "off" becomes "on"), `docs/SESSION-HANDOFF.md` map section.
- **Done:** only after slices 1, 2 and 4 and an owner yes. A new device gets the walking map, a device with no WebGL keeps the
  flat map (`walkmaphook.js:21`), `?map=old` still works, and a player who turned it off stays off. Settings are per device and
  not part of the save format; the builder confirms with `docs/save-format.md` before starting. `swift` stays "missing" and
  the line says so (the Swift app keeps its own pannable map, `WorldMap.swift`).

## Ordering and not doing

1 and 2 first: they are the two trials that settle Q3 and Q4 and cost about a day each. 4 before 6, so the map is accessible
before it is everyone's default. 3 and 5 are independent and can run beside the others (different files). Not proposed: a
token walker (Q2), regional hubs (research Option C), a Swift version of the map (editions says defer), and any new place.

## The three picture mock-ups

`img/walkable-map-followups/` holds `locked.png`, `list.png` and `token.png`, made from
`tools/verify/mock-walkmap-locked.html`, `-list.html` and `-token.html` (plain HTML, no game code).

![the list as the first screen](img/walkable-map-followups/list.png)
