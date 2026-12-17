# Review: the walkable map's hidden locks (#888) and the new place thumbnails (#900), 2026-12-10

Both PRs were open when read, with green checks, and each merges cleanly with `main` at `3336af872`. This review changes
no code. Line numbers for #888 are from its branch `map-hidden-lock-fixes`. The focus cases were reproduced with a temporary
test that ran the real `createWalkMap` over #888's merged code with a fake page (then deleted).

**In short:** #888 does what it says for a flag that stays on screen, and the new lock check allocates nothing. A focused
flag that is **hidden** by `?maplocks=hidden` still drops the focus. `?maplocks=hidden` is an opt-in trial, off by default,
so none of this reaches a child who has not set it, and none of it blocks either merge. #900 is fine.

## Findings

| # | PR | Where file:line | The exact sequence that goes wrong | Severity | Already pinned by a test? |
|---|---|---|---|---|---|
| 1 | #888 | `src/worldwalk/card.js:77-85` (`keepFocus`) | `?maplocks=hidden`; today's place Park, owned Neighbourhood, Park and Docks, 500 paws. Pad or Tab onto the **Seaside** flag (38 units away, shown). She walks there, but the road detours (up to 61 units). A few frames in, at 41, the flag is redrawn away and focus goes to the page. At 38 it is drawn again, and she arrives 8 units from it, but focus is never put back, because the id is only read from the element focused at the time of a redraw. Lighthouse from `seaside#gate` does the same. By reading only (not run): for a pad, `gamepadnav.js`'s `recover` would find the new button again once it is drawn; for a keyboard, it stays lost. | Low (trial switch) | No. The #888 test only covers a focused flag that stays shown. |
| 2 | #888 | `src/worldwalk/card.js:77-85` | Same switch and save. Focus **Gorge**, let her arrive, then walk away with the arrow keys (Left, Down, Down). At 45 units Gorge is redrawn away while focused, and focus goes to the page. By reading only: the next pad step then lands on the control nearest where the flag was, and if that is another flag, `input.js`'s `focusin` handler walks the cat to it. | Low | No |
| 3 | on `main`, not covered by #888 | `src/worldwalk/index.js:102` (`fetchCards`) to `card.js:89`, `:71` | `?maplocks=hidden` or `next`: focus a flag before the card chunk has landed. The chunk's `dressStops()` replaces every button without `keepFocus`, and focus goes to the page. With `all` it stays. The window is one chunk load. | Low | No |
| 4 | on `main`, not from #888 | `features.js:47` (`[...live]` and two closures in every `tick`), `index.js:206` (`barStale` builds a string), `input.js:13` (`[...getGamepads()]`) | The question was whether the per-frame path now allocates nothing. The **lock check** does allocate nothing. The map's frame as a whole still allocates a little on every frame, in every mode. | Info | No |
| 5 | on `main`, not from #900 | `public/places/thumb/sources.json` | On `main` 19 of the 23 recorded hashes do not match today's world source. #900 re-bakes four; 15 stay stale: crystal, den, greenhouse, house, jungle, lighthouse, market, moon, neighborhood, reef, river, roofs, snowville, treehouse, woods. Those pictures cannot be reproduced as committed. | Info | Warns only (`test/worldwalk.thumbs.test.js`) |

## The four thumbnails (#900)

Bytes are file sizes. "Source hash current?" compares `sources.json` with `placeHash(id, viewOf(id))` over today's `main`
world files and #900's camera rows.

| file | old bytes | new bytes | source hash current? | looks right at 160 px? |
|---|---|---|---|---|
| `park.webp` | 4308 | 3348 | yes (`71835b3435d9c2da`) | Yes. The pond reads at once; the old pillar and bench in the lens are gone. |
| `farm.webp` | 4164 | 4970 | yes (`fa47145ad33c5a11`) | Yes. The whole red barn and hay, where the old one was only a door. |
| `pines.webp` | 6976 | 5754 | yes (`7c18c5b766f84510`) | Yes. Trees, path and clearing. A dark stump is cut by the right edge, and two pale light shafts could read as glitches when small. |
| `moor.webp` | 4140 | 4868 | yes (`a3d547b1e909254d`) | Yes, but the weakest: open ground, sky and hills; the heather is small specks. |

"160 px" was judged by eye from the 400x225 files. This VM has no Chrome, so no 160 px render or contact sheet was made.
The four are 18.9 kB together (19.6 kB before). With #900 all 23 come to 163 kB, under the test's 400 kB cap and inside the
150 to 300 kB the research allowed.

## Checked, nothing found

- **Focus on a flag that stays shown** (#888): it survives the redraw, the re-focus is hushed, and the cat is not sent again.
- **Focus elsewhere:** a redraw replaces only the flags, so focus on the bar, card or list is not touched. A shown flag
  never turns hidden because a lock "appears": open places are never hidden.
- **Per-frame lock check:** `locksMoved` compares booleans place by place and builds no Set or string. `shownLocks` runs once
  per redraw (in `lockFlags`), not in the frame. `drawn` is set from the same rule the check uses, so a still cat does not redraw every frame.
- **Without `?maplocks=hidden`:** the frame never asks.
- **HTML building:** #888 adds none. The interpolations in `card.js` are escaped, numbers, or constants; the selector uses `CSS.escape`.
- **Start-up and precache:** thumbnails are not in start-up and not precached (`scripts/precache.mjs` lists `assets/` only).
  `public/sw.js` fetches them network-first, so a re-baked picture with the same name does reach devices.
- **Alt text:** the card's picture is `alt=""` (decorative) and the card is labelled by its heading, which names the place.
  The flags and list rows have no pictures.
- **People and names:** none in any of the 23 pictures. The Farm's small scarecrow and the Jungle's totem are not people.
- **#888's tests:** `test/worldwalk*` pass (159) with its code merged onto today's `main`.

## Suggested fix jobs

- fix job: keep-focused-flag-shown | with `?maplocks=hidden`, never hide the flag (and gate) that has focus, so findings 1 and 2 cannot happen; pin both sequences in `test/worldwalk.views.test.js`.
- fix job: keep-focus-on-cards-arrival | run the card chunk's first `dressStops()` through `keepFocus`, and pin it with a delayed `cards` promise.
- fix job: map-frame-no-alloc | stop `features.tick`, `barStale` and the pad read from allocating on every map frame.
- fix job: rebake-stale-thumbs | on a Mac, run `node scripts/bake-places.mjs --stale` for the 15 stale places and have the owner look at the pictures.
