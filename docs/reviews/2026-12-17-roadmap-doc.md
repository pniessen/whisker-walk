# Review: do the wave Status lines in `docs/ROADMAP.md` still match the code?

Follow-up to `docs/reviews/2026-12-11-roadmap-doc.md`. Checked 2026-12-17 against `main` (`065181677`). Read-only except the one
Status line fixed (v13). Nothing was run in a browser; "open" means "a search of `src/` found nothing".

## Merge ids

All five ids cited exist (`git cat-file -e`): `168a5806e` (v12), `184cb3a0d` (v13), `b5fd2138e` (v14), `bff99885e` (v15),
`0239450ef` (v16). `0a92a5add` (v17, line 172) exists too.

## One row per Status claim

| Doc line | Says | Proof | Verdict |
|---|---|---|---|
| 10 | All seven waves SHIPPED 2026-08-14 | merges above all present | holds |
| 39 (v12) | built; nothing open | merge `168a5806e`; master bus, formant voices still in `src/audioambient.js`, `src/audiovoices.js` | holds |
| 75 (v13) | open: a distant dog | no dog layer in `src/audioambient.js`; the only dog code is the yard and kennel dogs (`src/dogs.js`, `src/yarddog.js`), not ambience | **still open** |
| 75 | open: soft thunder | none in `src/audioambient.js` or `src/weather.js` (its `rainLayer` has no thunder). But thunder now exists elsewhere: `src/world/marketsound.js:202`, `greenhousesound.js` (rain/thunder streams), and a far rumble on rainy days in houses (`src/world/houseseasons.js:49`) | **partly stale**: open only for the Neighborhood-style rain layer; reworded |
| 75 | the dusk owl lives only in the Greenhouse | hoots now also in `src/world/marketsound.js:246` and `src/world/snowvillesound.js:158` (Greenhouse: `greenhousesound.js:150`); still no shared dusk owl in `src/audioambient.js` | **wrong** (three places, not one); reworded |
| 75 | ambient one-shots still use `setInterval` | `src/audioambient.js:110,122,185,273` (frog, birdsong, cry, cricket layers); the rule at ROADMAP line 209 is still unmet | holds (count: four) |
| 101 (v14) | built, extended by Rooftops and cat motion | merge `b5fd2138e`; not re-read item by item (see 2026-12-11 review) | holds |
| 131 (v15) | built; photo stickers not found | merge `bff99885e`; a search for "sticker" in `src/` finds only world props (`render/materials.js`, `world/docks.js`, `world/dadshow.js`), no album sticker feature | holds |
| 149 (v16) | shared best-time board open | the only best-time code is the local record (`src/boot/walkframe.js:174`, `src/errands/race.js`, `src/progrecords.js`); no table or RPC for a shared board | holds |
| 149 | sampled voices supported, no clips shipped | `src/samples.js` loads `sounds/manifest.json`; `public/sounds/manifest.json` is `{"files": []}`, and `public/sounds/` holds only it | holds |
| 149 | recording the real pets is open (owner's) | no recording in the repo | holds |
| 172 (v17) | built (`0a92a5add`), den grown, `music2` | id exists; `src/music2.js`, `music2live.js` present | holds |
| 189 (Infrastructure) | not in scope of this check | the 2026-12-11 review stands | not rechecked |

## Change made

`docs/ROADMAP.md:75` (v13): the open list now says the dog and thunder are open for the Neighborhood layers, that the owl is per-place
(Greenhouse, Market, Snowville) rather than a dusk layer, and that four layers use `setInterval`. No other Status line changed.

## Not checked

Fireflies in the Neighborhood at dusk (the 2026-12-11 review's open question) were not settled; only cave and other place
fireflies turned up in `src/world/`. A look at the walk is needed.
