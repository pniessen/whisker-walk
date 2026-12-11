# Review: which items of `docs/ROADMAP.md` are built, open or dropped?

`docs/ROADMAP.md` (221 lines, last changed 2026-12-09) says in its header that all seven waves (v11 to v17) shipped on
2026-08-14. This review checks that claim item by item against `main` (`d8a7ef8b3`). Line numbers are the roadmap's, before
this PR adds its status lines.

## How it was checked

- **Commits:** `git log --oneline --since=2026-08-13` (the waves' feature branches and their merge commits are named
  `feature/v12-juice` to `feature/v17-den`; commit ids are given below).
- **Code:** text searches of `src/`, `public/`, `supabase/migrations/` and `index.html` for each item's key words, then a read of the
  hits' neighbourhood. `features/editions.json` and `docs/SESSION-HANDOFF.md` were read for what exists today.
- **Not done:** nothing was run in a browser or on a device, so "built" means "the code is there and was merged", not "looks
  right". The pictures and sounds were not judged. The full test suite and build were not run: no code or test changed.
- This file does not rewrite the roadmap's history. The only change to `docs/ROADMAP.md` is one added status line under each
  wave heading (the proposed lines below).

Legend: **built** (with where), **open** (not built, still wanted or undecided), **dropped/replaced** (a later decision
changed it).

## v12 "Juice and Polish" (line 37). Merge `168a5806e`

| Item (line) | Status |
|---|---|
| Palette calibration (44) | **built**, `34a58e45d`. `renderer.toneMappingExposure = 1.1` in `src/boot/rendersetup.js:18`; `scene.environmentIntensity` is scaled by weather (`src/weather.js:153`). |
| Feedback particles (47) | **built**, `c55ed9187`, `src/fx.js`. |
| Score popups (49) | **built**, same commit. |
| Master bus: gain, compressor, impulse reverb (53) | **built**, `37d884c7c`; `getMaster()` is what the ambient layers connect to (`src/audioambient.js:102`). |
| Formant meow (58) | **built**, `7d89832c5`, `src/audiovoices.js`. |
| Purr as a loop (60) | **built**, `src/audionoise.js:31`; a newer 25 Hz-flutter purr is in `src/music2.js:317` (the live music layer). |
| Trill (62) | **built**, `7d89832c5`. |
| Per-breed voices (63) | **built**, `7d89832c5` and `b6c457c86` (remote meows use the sender's breed). The roadmap's named pets Zeetoo/Rosa/Robbie: see v16, recordings. |
| Collect arpeggio and jackpot fanfare (66) | **built**, `386e73e39`; `collectArp` is mapped to a music fx in `src/music2live.js:8`. |

## v13 "Alive World" (line 71). Merge `184cb3a0d`

| Item (line) | Status |
|---|---|
| World density: sidewalks, fences, beds, bushes, mailboxes, leaves, bike, trees (77) | **built**, `aa391ec00` (the bike was thinned for the triangle budget, `bd221b846`). |
| Drifting clouds, bird flyovers (81) | **built**, `beb798a82`. |
| Dusk fireflies (82) | **uncertain**: the only `firefl` hits in `src/` are `src/cat/headlife.js` and `src/cat/foundneck.js`; no Neighborhood firefly layer was found by search. A look at the Neighborhood at dusk would settle it. |
| Warm window lights at dusk (82) | **built**, `8f9a678c7`. |
| Layered ambience: wind, birds (86) | **built**, `fab7e2ecd`, `src/audioambient.js` (`windLayer`, `birdsongLayer`). |
| Rare distant dog (87) | **open**: no dog layer in `src/audioambient.js`. |
| Seaside waves kept, seagulls added (88) | **built**: `wavesLayer`, `gullLayer`. |
| Dusk crickets (89) | **built**: `cricketLayer`, added at dusk outdoors (`src/audioambient.js:411`). Skipped in the indoor and special places on purpose. |
| Occasional owl at dusk (90) | **replaced**: an owl hoot exists only in the Greenhouse (`src/world/greenhousesound.js:150`), not as a dusk layer anywhere else. |
| Rain layer whose lowpass opens with intensity (91) | **built**: `rainLayer`. |
| Rare soft thunder (91) | **open**: the only hit is a comment in `src/music2live.js:108`; no thunder sound was found in `src/audio*.js` or `src/weather.js`. |
| "Never `setInterval` one-shots" (line 85, and 194) | **not kept**: `src/audioambient.js:110,122,185` and more still use `setInterval` for frogs, drips and similar. The rule was a design aim; the later place layers did not follow it. |

## v14 "Cat Athletics" (line 95). Merge `b5fd2138e`

| Item (line) | Status |
|---|---|
| Sprint/zoomies with drift, FOV kick (100) | **built**, `159bca95b`. |
| Parkour: fences to roofs to branches (102) | **built**, `6ae903eb7`; later grown into the Rooftops place (`features/editions.json`, `place-roofs`) and `src/climbing.js`. |
| Rooftop-only collectibles (104) | **built**, `6ae903eb7`. |
| Hunting: fleeing critters, stalk-and-pounce, slow-mo on a perfect sneak (107) | **built**, `072a6154b`; `2cd5c8bd9` keeps the sky life off slow-mo. |
| Animation juice: tail sway, ear flicks, head bob, squash on pounce, idle chain (111) | **built in part**: squash frame `8483a0917`; later cat-motion and cat-realism work (jump, kneading, ear seam; see `docs/reviews/2026-12-10-cat-motion-set.md`) went well past the list. Each of tail sway, ear flicks and the sit-groom-loaf chain was not checked one by one. |
| Whoosh-thump on pounce; soft surface-aware steps (115) | **built**, `8483a0917` (`pounceWhoosh`, `landThump`, soft footsteps). |
| FOV kick at sprint; shake on landing (119) | **built**: FOV kick `159bca95b`. The landing shake was not confirmed. |

## v15 "Collector's Journal" (line 123). Merge `bff99885e`

| Item (line) | Status |
|---|---|
| Critter journal (128) | **built**, `741698867`, `src/journal.js` (Album tab). |
| Golden mice (129) | **built**, `f0bec6a5c`, `src/goldmice.js` (nine mice). |
| Lost-kitten quest chain (131) | **built**, `6041555a2`, `src/kitten.js`; the kitten does live in the den's cats later (`src/dencats.js`). |
| Photo stickers and frames (134) | **built in part**: framed album photos, `613611e5d`. Stickers were not found separately. |
| Daily streak gift (135) | **built**, `613611e5d`. |

## v16 "Together" (line 139). Merge `0239450ef`

| Item (line) | Status |
|---|---|
| Co-walk verbs: tag, ambush pounce, grooming, duo goals (144) | **built**, `126803829`, `src/coop/verbs.js`. |
| Daily challenge race, best-time board (146) | **built in part**: seeded daily race with a *local* best time, `9ce48ae6f`. A shared best-time board on the home base was not found. |
| Ghost reply wiring (149) | **built**, `1d5318791`. |
| Sampled cat voices, 6 to 10 CC0 clips (151) | **dropped for now**: support and the fallback are built (`eb6ac48ec`), but `public/sounds/manifest.json` lists no files (`"files": []`). The synthesis route won. |
| Record the real pets (154) | **open**: the guide is `docs/RECORDING-PETS.md`; no recording is in the repo. It is the owner's to do. |

## v17 "Cozy Den" (line 160). Merge `0a92a5add`

| Item (line) | Status |
|---|---|
| Home interior decoration with whisker points (164) | **built**, `e8c1765b6` and `3b27fcf95`, `src/den.js`, `denrooms.js`, `denwishes.js`; later grown by den wishes, the den shop and style packs (`docs/superpowers/specs/2026-12-09-den-style-packs-design.md`). |
| Ghosts and the kitten visit the den (166) | **built in part**: den cats exist (`src/dencats.js`, `src/game/walkdencats.js`); ghost visits to the den were not confirmed. |
| Generative lofi music (167) | **built**, `6ff8406f8`, then rebuilt as `src/music2.js` and `music2live.js` with `musicthemes.js`; mute and slider covered by `ceb6be4c4`. |

## Infrastructure thread (line 174)

| Item (line) | Status |
|---|---|
| Server-side moderation and rate-limiting of `record_friend_greet` (177) | **open, partly met**: the function checks both ids and the secret, one greet per pair per walk, and length (`supabase/migrations/0001_...sql:192-216`); wrong-answer limits came in `0003_limits_v10.sql`; old function grants were revoked in `0009`. No server-side name or content moderation was found; the client blocklist (`src/blocklist.js`) is what remains. Needs the owner (live database). |
| Save-carries-identity (180) | **replaced** by the cat login work (M1 to M5, see the section at line 200); M1 was reversed on 2026-12-09 so a shared code hands over the save only. |
| Delete `* 2.js` Finder duplicates (181) | **built**: none exist (`find . -name "* 2.*"` outside `node_modules` finds nothing). |
| `apple-touch-icon` is SVG (182) | **open**: `index.html:14` still points at `./icon.svg`. `public/` has `icon-192.png` and `icon-512.png`, so a PNG is available. |

The Audio notes (line 186) hold: the master bus exists; the sample budget is unused (no samples); the `setInterval` rule is
broken (see v13). The Cat login section (line 200) was written on 2026-12-08 and corrected on 2026-12-09, and it matches the
migrations (`0004` to `0006`) and `UI.hop`; it was not re-verified further.

## Proposed status lines

Added to `docs/ROADMAP.md` under each heading in this PR (the history is left as written):

- **v12:** Status 2026-12-11: built (merge `168a5806e`); nothing open.
- **v13:** Status 2026-12-11: built (merge `184cb3a0d`); open: a distant dog and soft thunder; the dusk owl lives only in the Greenhouse; ambient one-shots still use `setInterval`.
- **v14:** Status 2026-12-11: built (merge `b5fd2138e`) and since extended by the Rooftops place and the cat-motion work.
- **v15:** Status 2026-12-11: built (merge `bff99885e`); photo stickers were not found as a separate feature (frames are built).
- **v16:** Status 2026-12-11: built (merge `0239450ef`) except a shared best-time board; sampled voices are supported but no clips are shipped; recording the real pets is open (the owner's).
- **v17:** Status 2026-12-11: built (merge `0a92a5add`); the den has since grown (wishes, shop, style packs) and the music was rebuilt as `music2`.
- **Infrastructure:** Status 2026-12-11: Finder duplicates gone; identity replaced by cat login; open: server-side moderation of `record_friend_greet` (owner, live database) and a PNG `apple-touch-icon`.

## Checked, nothing found

- Co-walk verbs, ghost voices, the journal, golden mice, the lost-kitten chain, the streak and the den: all present with
  their merges; no item was found that the code contradicts.
- The `* 2.js` duplicates: none left.
- No conflicting wording between `docs/ROADMAP.md` and `docs/SESSION-HANDOFF.md` on which waves shipped.

## Suggested follow-up jobs

| Name | Goal |
|---|---|
| `touch-icon-png` | Point `apple-touch-icon` in `index.html` at a PNG (`icon-192.png` or a 180 px one) and check iOS home-screen use; the service-worker precache list may need the file. |
| `ambient-dog-thunder` | Add the roadmap's rare distant dog (Neighborhood) and soft thunder (rain) to `src/audioambient.js` as scheduled layers, not new `setInterval` one-shots; a sound job, so the owner listens. |
| `ambient-interval-audit` | List the `setInterval` one-shots in `src/audioambient.js` and move them onto one scheduler that is cleared on mute and on leaving the place (leak and mute check). |
| `greet-moderation-design` | Design (no SQL run) server-side limits or name checks for `record_friend_greet`, as a migration for the owner to apply; waits on the owner's yes for the live database. |
| `race-best-times` | Decide whether the daily race wants a shared best-time board (needs the cloud and probably a save or table change, so it waits for the owner) or the roadmap line should be struck. |
| `roadmap-firefly-sticker-check` | Look at the Neighborhood at dusk for fireflies and at the album for stickers; fix the status lines (this review could not confirm either). |
