# Review: the Around the World pack of 12-08 against what is built (2026-12-18)

Lane E7 (future world planning), E1 review. Docs only: no code, no look change, no pictures. Question: the pack in
`docs/research/2026-12-08-world-landmarks-pack.md` named seven stops (Venice, Paris, London, Pyramids, Easter Island, Great Wall,
Andean terraces); what is built, and what changed since? Evidence: `features/editions.json`, `src/world/areas.js`, `src/tour/stops.js`,
`gh pr list --state all --search <stop>`, `docs/superpowers/specs/`. The 12-08 adversarial review already judged the pack's claims
(Part B, sections 12 to 17 of `docs/research/2026-12-08-great-outdoors-adversarial-review.md`); this page does not repeat it.

## One row per stop

| Stop | Design spec | Build state | Flag | Evidence |
|---|---|---|---|---|
| **Venice** (the pack's section 8, "Canal Cat") | `2026-12-11-venice-to-the-map-design.md`, `2026-12-14-venice-s5-and-save-step-design.md` | **Built and live.** S1 reach it (map spot, gate, card), S2 three jobs, S3 the story "The Bell Before Carnival", S4 scenics and collectibles, gondola ride, beauty passes 1 to 3. S5a high water is merged; S5b to S5d (masks, kitten's run, glassmaker) are listed under the Carnival flag. | `?venice`: **on for everyone**, `?venice=0` turns it off. `?carnival`: off, `?carnival=1` on. | editions rows `place-venice`, `world-venice`, `feature-carnival`; `src/world/areas.js:93`; PRs #979, #1170, #1456, #1479, #1485, #1488, #1494, #1513 |
| **Great Wall** | `2026-12-09-great-wall-design.md` | **Slice 1 only**: layout (wall walk, parapets, gate stair, three beacon towers, garden court, ridges in haze). "Nothing lights yet": no beacon relay, story or jobs. | `?greatwall=1`, off, dev switch; no map gate or catalog row | row `world-greatwall`; `src/world/areas.js:101`; PRs #556 (design), #1662 (slice 1) |
| **Andean terraces** | `2026-12-09-andean-terraces-design.md` | **Design only.** No `src/world` file. | none | no editions row; PR #559 (research design); id `terraces` only reserved in `src/reservedplaces.js` |
| **Pyramids** (Giza-inspired) | `2026-12-09-pyramids-design.md` | **Design only.** The pack itself rated Giza "Low (risk)". | none | no editions row; PR #842 |
| **Easter Island** | `2026-12-09-easter-island-design.md` | **Design only.** The pack said "leave out" (moai are ancestors for the Rapa Nui people); a design now exists, so the owner has reopened it. Its respect rules are the open question. | none | no editions row; PR #849 |
| **Paris** | `2026-12-09-paris-design.md` | **Design only.** The pack ranked it 9 of 10 (overlaps Rooftops and Market). | none | no editions row; PR #564 |
| **London** | `2026-12-09-london-design.md` | **Design only.** Not in the 12-08 pack at all: added after it. | none | no editions row; PR #576 |

Not in the user's list but in the pack, for completeness: Petra (no spec found), Kyoto (became `2026-12-10-temple-garden-design.md`,
PR #804), Himalaya (`2026-12-12-himalayan-trail-design.md`, PR #1446), Serengeti and Norway (folded into the savanna and fjord-harbour
designs, `2026-12-09-fjord-harbour-design.md`). None is built. Added to the pack's own text since 12-08: slickrock arches and Western Town
(section 0, 0b) and Outback Australia (2.12), all design only.

## What changed since 12-08

1. **The order flipped.** The pack's ranking led with the Great Wall and recommended the Great Outdoors pack first. The owner chose Venice
   first ("cat Venice would be super cool"), and it is the only stop that shipped whole: map, story, jobs, ride, and a later flag-gated
   Carnival layer. Venice is on for everyone; the four-stop "pack" of section 4 was never built as a pack.
2. **Stops became single worlds, not a pack.** Part C of the adversarial review split two bundles and a World Tour. Nothing was sold or
   switched as a bundle; each stop is its own flag.
3. **The tour frame is only scaffolding.** `src/tour/stops.js` lists one stop, the `practice` stop (Harvest Hollow). Neither Venice nor the
   Great Wall is registered with Juniper's balloon (`?tour=1`), although `docs/new-world.md` ("A World Tour stop") says how. Venice
   instead reaches the map by its own gate. The Postcard Album (pack section 6) has no editions row either, so no stop stamps a page.
4. **Venice outgrew its estimate.** The pack said about 12 days to a first playable world, 34 in all; the PR trail runs from #979 to #1513
   across a dozen slices plus beauty passes and a save-format step (format 15, `seen` bits).
5. **A shared id step landed for all stops.** PR #1000 registered the unbuilt ladder worlds' area ids at once (save format 14), and
   `src/reservedplaces.js` holds `greatwall`, `terraces`, `paris` and others, so adding a stop later needs no new save step for the id.
6. **New designs since:** London, the Temple Garden, Himalayan trail, Arches, Western, Australia (above).

## Gaps and suggestions (for the owner; nothing decided here)

- The Great Wall has the cheapest triangles and is the next logical stop; its slice 2 (the beacon relay) is the missing piece. The
  adversarial review (section 17) suggested the relay as the story, not a job.
- Registering Venice in `STOPS` would make the balloon real; the Venice-to-the-map design should say whether the tour or the map gate is the
  intended door.
- Easter Island and the Pyramids remain on the pack's own "sensitive" list; the cultural review the pack asked to start "now" has no record
  here. I found no file or PR for it.
- Open pull requests number about 60, above the 20 backpressure line, so building more stops is not recommended until some merge.
- Uncertain: whether a spec exists for Petra (none found under `docs/superpowers/specs/`), and whether the Carnival slices S5b to S5d are
  all merged (the editions row says so; I verified only #1513 by title).
