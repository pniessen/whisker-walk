# Review: the walkable world map research against `src/worldwalk/`

2026-12-18. Read from files only (no code, test, baseline or save file changed, no pictures). Subject:
`docs/research/walkable-world-map-2026-12.md` (2026-12-06). Compared with the code in `src/worldwalk/` and the map pull
requests (`gh pr list --state all --search 'World map'`: #248 and #263 "walk the paths", #274 landmarks, #362 and #363
research and camera, #1125 "the walkable map is the default", #1137 zoom buttons, #1461 compact phone card).
The sibling audit of the other research page (`docs/reviews/2026-12-18-overworld-research.md`) is not repeated here.
Line numbers are the research doc's (R) and the code's (C).

## Short answer

The recommended **Option B** (summary point 9, R:106-110) was built in full, in the steps the doc proposed (graph and walk,
landmarks, cards, locks). Of 20 recommendations below: **13 followed**, **5 followed in part**, **2 not followed**
(animated stills, and shortcuts as a default). Options A and C were not taken.
None of the open questions (R:119-122) shows a recorded owner answer in the repo, but the build answers them: the cat
walks, a list is the fast path, locked places are visible behind a gate.

## One row per recommendation

| # | Recommendation (R line) | Where built (C) | Verdict |
|---|---|---|---|
| 1 | Option B: lazy 3D map scene, path graph from `GATEWAYS`, landmark per place (R:106-107) | Lazy chunk, `index.js:1-3`; graph `graph.js:129` (`buildLinks`), `:184` (`buildGraph`); landmarks `landmarks.js`, `landmarks2.js`; made the default by #1125 | **Followed** |
| 2 | Share one path graph between tap and stick (R:17) | Both go through the graph: tap `input.js:93` (`tripToPoint`, `TAP_SNAP` `graph.js:19`), stick `walker.js:83-92` (`stepEdge`) | **Followed** |
| 3 | Tap-to-travel, auto-walk along the graph, any input cancels (R:66, 70) | `input.js:86` ("any input stops her"), `:108`, `:150`; `walker.js:135` (`cancel`); route `graph.js:276` | **Followed** |
| 4 | Stick with snapping: at a junction pick the smallest angle (R:67) | `graph.js:330` (`headingCos`), `:342` (`stepEdge`); stick `walker.js:83-92`; pad stick `input.js:26-27` | **Followed** |
| 5 | Arrive on the node exactly, then the preview opens by itself (R:69) | `index.js:77` (`onArrive` opens the card for the stop); nodes snap at either end `graph.js:236` | **Followed** |
| 6 | Auto-run about 2 to 3x walk speed, any trip 3 s or less (R:18, 69) | `graph.js:357-359`: `BASE_SPEED` 48 against a stick speed of 34 (`walker.js:5`), about 1.4x, and a trip is capped at `MAX_S` 2.6 s; reduced motion is instant | **Partly** (the cap meets the 3 s goal; the speed is not 2 to 3x) |
| 7 | "Back to last place" and a "Go" on any tapped node (R:18, 69, 90) | Cat starts at today's place `model.js:58`; "back to my cat" button `controls.js:18`; list-first trial `views.js` (`wwm.lastplace` row); Go on the card `card.js:152`. No recent-three or favourites | **Partly** |
| 8 | One-tap list as a full alternative (R:90, 93, 122) | `views.js` `listHtml`; bar button `barHtml`; the list stands in when the picture fails `index.js:217`; places are buttons with labels `card.js:116-126` | **Followed** |
| 9 | Pad: stick moves, one button enters, shoulder buttons jump node to node via `gamepadnav.js` focus order (R:68) | Hop to a place by pad focus or Tab walks her there `input.js:124-133`; Go is the pad default `card.js:152` (`data-pad-default`); shoulders drive the camera (`gestures.js:32`, `input.js:114`), not the hop | **Partly** (focus hop yes, shoulder jump no) |
| 10 | Baked thumbnail per place, lazy, not live 3D (R:19, 79, 86) | `thumbs.js:1-4`, `scripts/bake-places.mjs`; 400x225 WebP, 25 files, 232 kB in `public/places/thumb/`; fetched only by the card `card.js:156` | **Followed** |
| 11 | A staleness test for the baked pictures (R:79) | `test/worldwalk.thumbs.test.js:6-23` with `scripts/placehash.mjs` (`staleIds`) | **Followed** |
| 12 | Animated still / 2-frame parallax as the cheap upgrade (R:19, 80) | None found in `src/worldwalk/` | **Not followed** (optional upgrade, not planned) |
| 13 | Single low-poly diorama map, one landmark prop per place, lazy-loaded near (R:86) | One scene `scene.js`, terrain `terrain.js`, scenery `scenery.js`; the card's picture is lazy. Landmarks are always drawn, not loaded when near | **Followed** (the "within two nodes" lazy load was not needed) |
| 14 | Locks are physical things in the world (R:31, 107) | Gate on a blocked stop's road `graph.js:18` (`GATE_D`), gates in `scene.js:109`; opens in front of the child `reveal.js:1-3`; flag icons add a lock sign so colour is not the only cue `views.js` `flagIcon` | **Followed** |
| 15 | Show the next 1 to 2 locked places as silhouettes, hide the rest (R:92, 121) | Trials `?maplocks=next` and `hidden` `card.js:51-96`; the default shows every gate (`'all'`) | **Partly** (built as a trial, not the default) |
| 16 | Completion marks and progress in the world (R:33, 49, 107) | Card marks (story, jobs, finds, walks) `card.js:131-140`; flag "done" tick and "new" spark `card.js:38-47`, `views.js:flagIcon`; per-place memory drawn on the map itself is still a seam (`life/memory.js`, see the sibling audit) | **Partly** |
| 17 | Overview pull-back, "you are here" (R:91, 107) | Whole-map button `views.js:barHtml`, `index.js:251`; zoom `camera.js:5-7`; the cat's own flag marked "here" (`🐾`, `flagIcon`) | **Followed** |
| 18 | Regions as clusters so players learn regions first (R:91-92) | Six regions `life/words.js`, `life/regions.js`; region chips when zoomed out | **Followed** |
| 19 | Shortcuts so the longest trip stays short (ferry, balloon, tunnels) (R:92, 110 Option C skip) | `tunnels.js` (found tunnels and a shortcut road, behind `?tunnels=1`); no ferry or balloon ride (`tourballoon.js` is a sightseeing prop); the 2.6 s cap makes a skip less needed | **Not followed as default** (shortcuts are optional, the trip cap does the job) |
| 20 | Accessibility: reduce-motion, big targets, no colour-only cue, screen-reader names (R:93) | `reduced` passed everywhere (`index.js:58`, `graph.js:359`, `camera setReduced`); canvas `aria-hidden` and buttons carry the map `card.js:117`; live status line `index.js:88,101`; audited in `docs/reviews/2026-12-09-walkmap-a11y.md` | **Followed** |

Also followed, not numbered: reset held input when the page is hidden or blurred (R:40, 71; `input.js:162-163`); dispose the
map scene on leaving (R:95; `index.js:304-311`); every shown name through `escapeHtml` (R:96; `card.js:4`,
`views.js:5`); a context-loss fallback to the list (`index.js:196-217`).

## What was not taken, and what it means

- **Option A** (a token on today's pannable map) and **Option C** (regional hub scenes): not built; B superseded A,
  and C was never started.
- **Walk speed**: the research asked for 2 to 3x; the build uses about 1.4x and a time cap instead. The goal (a trip
  of 3 s or less) is met either way. If trips feel slow on the largest hops, `BASE_SPEED` (`graph.js:357`) is the dial.
- **Shoulder-button hop** (R:68): the pad hops by focus, not by the shoulders, which steer the camera. A cheap follow-up
  if a child with a pad finds the focus hop slow.
- **Animated stills** (R:80): not built; the baked picture stands alone.
- **Locked-place look**: the owner's question 3 (R:121) is still a trial switch (`?maplocks=`), not a decision.

## Not verified

Not run: the map in a browser, the speed of a real trip (the 1.4x figure is read from two constants, not timed), and
whether any open pull request changes these files. The Bloogs map (R:39) was never documented, so nothing there can be
checked.
