# Play-test inventory: every story, job and errand

Written by `node scripts/playtest/inventory.mjs` from `scripts/playtest/items.mjs`, which reads the game's own tables where it has them. 280 items: 273 released, 7 behind a flag. Released ones run first.

By kind: story 68, errand of the day 38, finds 12, neighbour quest 4, daily tallies 1, errand 125, job 32.

## reef

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-reef` | story | Marlo's story | yes | the saved story record |
| `story-reef-lab` | story | The Sealab (three fuses and the dome show) | yes | the saved story record |
| `story-reef-wreck` | story | The wreck treasure hunt | yes | the saved story record |
| `reef-day-glass` | errand of the day | errand of the day: glass | yes | the award paid when it is done |
| `reef-day-school` | errand of the day | errand of the day: school | yes | the award paid when it is done |
| `reef-day-shell` | errand of the day | errand of the day: shell | yes | the award paid when it is done |
| `reef-day-rings` | errand of the day | errand of the day: rings | yes | the award paid when it is done |
| `reef-day-snail` | errand of the day | errand of the day: snail | yes | the award paid when it is done |
| `reef-day-glove` | errand of the day | errand of the day: glove | yes | the award paid when it is done |
| `reef-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `reef-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `reef-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `reef-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `reef-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `reef-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## moon

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-moon` | story | The Moon story (to the reply) | yes | the saved story record |
| `story-moon-relay` | story | The Relay Station | yes | the saved story record |
| `moon-day-pebbles` | errand of the day | errand of the day: pebbles | yes | the award paid when it is done |
| `moon-day-rounds` | errand of the day | errand of the day: rounds | yes | the award paid when it is done |
| `moon-day-guest` | errand of the day | errand of the day: guest | yes | the award paid when it is done |
| `moon-day-bound` | errand of the day | errand of the day: bound | yes | the award paid when it is done |
| `moon-day-rocket` | errand of the day | errand of the day: rocket | yes | the award paid when it is done |
| `moon-day-glove` | errand of the day | errand of the day: glove | yes | the award paid when it is done |
| `moon-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `moon-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `moon-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `moon-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `moon-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `moon-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## neighborhood

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-neighborhood` | story | The Odd Sock Mystery | yes | the saved story record |
| `story-kitten` | story | The lost kitten Mochi (trail, then bring her home) | yes | the saved story record |
| `story-mochi-up` | story | Mochi Grows Up: Mochi learns Up | yes | the saved story record |
| `neighborhood-quest` | neighbour quest | a neighbour's quest (kitten, letter or glasses, as dealt) | yes | the quest's state |
| `neighborhood-tallies` | daily tallies | today's tallies (one finished counts) (the same three-tally list in every place: run once) | yes | a tally marked done |
| `neighborhood-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `neighborhood-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `neighborhood-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `neighborhood-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `neighborhood-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## park

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-park` | story | The Blackbirds' Tree (day 1 and what follows it the same day) (a story told over several days: one walk can only reach as far as one day allows) | yes | the saved story record |
| `story-mochi-hush` | story | Mochi Grows Up: Mochi learns Hush | yes | the saved story record |
| `park-quest` | neighbour quest | a neighbour's quest (kitten, letter or glasses, as dealt) | yes | the quest's state |
| `park-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `park-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `park-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `park-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `park-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## farm

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-mochi-hayloft` | story | Mochi Grows Up: The Hayloft | yes | the saved story record |
| `story-roundup` | story | Bonus: Gaffer's Round-up (first day) (one day per walk: only the first day is watched) | no (`?roundup`, `?roundupday`) | the saved story record |
| `farm-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `farm-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `farm-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `farm-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `farm-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `farm-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `farm-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## fair

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-fair` | story | The Ginger Show-off | yes | the saved story record |
| `fair-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `fair-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `fair-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `fair-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `fair-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `fair-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## roofs

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-roofs` | story | The Magpie's Stash (seeded as already due (it waits for the Long Leap otherwise)) | yes | the saved story record |
| `roofs-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `roofs-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `roofs-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `roofs-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `roofs-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `roofs-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## market

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-market` | story | A Button for a Key | yes | the saved story record |
| `market-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `market-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `market-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `market-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `market-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `market-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## house

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-house` | story | Drawings from Strange Corners | yes | the saved story record |
| `house-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `house-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `house-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `house-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `house-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `house-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `house-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## seaside

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-raft` | story | The Driftwood Raft | no (`?raft`) | the saved story record |
| `seaside-quest` | neighbour quest | a neighbour's quest (kitten, letter or glasses, as dealt) | yes | the quest's state |
| `seaside-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `seaside-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `seaside-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `seaside-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `seaside-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `seaside-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## lighthouse

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-lighthouse` | story | Gull Rock | yes | the saved story record |
| `lighthouse-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `lighthouse-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `lighthouse-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `lighthouse-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `lighthouse-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |

## treehouse

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-treehouse` | story | Nutmeg's letter story | yes | the saved story record |
| `treehouse-day-parcel` | errand of the day | errand of the day: parcel | yes | the award paid when it is done |
| `treehouse-day-stamp` | errand of the day | errand of the day: stamp | yes | the award paid when it is done |
| `treehouse-day-lanterns` | errand of the day | errand of the day: lanterns | yes | the award paid when it is done |
| `treehouse-day-postcard` | errand of the day | errand of the day: postcard | yes | the award paid when it is done |
| `treehouse-day-acorns` | errand of the day | errand of the day: acorns | yes | the award paid when it is done |
| `treehouse-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `treehouse-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `treehouse-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `treehouse-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `treehouse-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## greenhouse

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-moonflower` | story | Bonus: The Moonflower (first day) (one day per walk: only the first day is watched) | no (`?teasel`, `?moonday`) | the saved story record |
| `greenhouse-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `greenhouse-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `greenhouse-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `greenhouse-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |

## crystal

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-crystal` | story | Lumi's story | yes | the saved story record |
| `story-crystal-forge` | story | The forge circlet | yes | the saved story record |
| `story-crystal-songs` | story | The three cave songs | yes | the saved story record |
| `story-crystal-deep` | story | Second story: the Echo Deep (Tink) | yes | the saved story record |
| `crystal-day-glints` | errand of the day | errand of the day: glints | yes | the award paid when it is done |
| `crystal-day-relight` | errand of the day | errand of the day: relight | yes | the award paid when it is done |
| `crystal-day-follow` | errand of the day | errand of the day: follow | yes | the award paid when it is done |
| `crystal-day-change` | errand of the day | errand of the day: change | yes | the award paid when it is done |
| `crystal-day-bug` | errand of the day | errand of the day: bug | yes | the award paid when it is done |
| `crystal-day-glove` | errand of the day | errand of the day: glove | yes | the award paid when it is done |
| `crystal-day-tune` | errand of the day | errand of the day: tune | yes | the award paid when it is done |
| `crystal-day-prisms` | errand of the day | errand of the day: prisms | yes | the award paid when it is done |
| `crystal-day-moss` | errand of the day | errand of the day: moss | yes | the award paid when it is done |
| `crystal-day-hide` | errand of the day | errand of the day: hide | yes | the award paid when it is done |
| `crystal-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `crystal-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `crystal-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `crystal-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `crystal-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `crystal-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## snowville

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-snowville` | story | Tilly's Lantern Night | yes | the saved story record |
| `story-pocket` | story | Bonus: Pocket and the Snow (first day) (one day per walk: only the first day is watched) | no (`?pocket`, `?pocketday`) | the saved story record |
| `snowville-day-cones` | errand of the day | errand of the day: cones | yes | the award paid when it is done |
| `snowville-day-otter` | errand of the day | errand of the day: otter | yes | the award paid when it is done |
| `snowville-day-button` | errand of the day | errand of the day: button | yes | the award paid when it is done |
| `snowville-day-cup` | errand of the day | errand of the day: cup | yes | the award paid when it is done |
| `snowville-day-lights` | errand of the day | errand of the day: lights | yes | the award paid when it is done |
| `snowville-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `snowville-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `snowville-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `snowville-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `snowville-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `snowville-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## jungle

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-jungle` | story | Mossy's Rain Supper | yes | the saved story record |
| `jungle-day-umbrella` | errand of the day | errand of the day: umbrella | yes | the award paid when it is done |
| `jungle-day-frog` | errand of the day | errand of the day: frog | yes | the award paid when it is done |
| `jungle-day-boat` | errand of the day | errand of the day: boat | yes | the award paid when it is done |
| `jungle-day-vines` | errand of the day | errand of the day: vines | yes | the award paid when it is done |
| `jungle-day-rain` | errand of the day | errand of the day: rain | yes | the award paid when it is done |
| `jungle-day-slipper` | errand of the day | errand of the day: slipper | yes | the award paid when it is done |
| `jungle-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `jungle-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `jungle-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `jungle-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `jungle-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `jungle-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## venice

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `venice-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `venice-lamp` | job | job: lamp | yes | every step of the job (the game's own step counter) |
| `venice-parcel` | job | job: parcel | yes | every step of the job (the game's own step counter) |
| `venice-pigeons` | job | job: pigeons | yes | every step of the job (the game's own step counter) |
| `venice-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `venice-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `venice-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `venice-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## savanna

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `savanna-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `savanna-count` | job | job: count | yes | every step of the job (the game's own step counter) |
| `savanna-calf` | job | job: calf | yes | every step of the job (the game's own step counter) |
| `savanna-butterfly` | job | job: butterfly | yes | every step of the job (the game's own step counter) |
| `savanna-race` | job | job: race | yes | every step of the job (the game's own step counter) |
| `savanna-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `savanna-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `savanna-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |

## hollow

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `hollow-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## lakefen

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `lakefen-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## terraces

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `terraces-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `terraces-lead` | job | job: lead | yes | every step of the job (the game's own step counter) |
| `terraces-maize` | job | job: maize | yes | every step of the job (the game's own step counter) |
| `terraces-sun` | job | job: sun | yes | every step of the job (the game's own step counter) |
| `terraces-door` | job | job: door | yes | every step of the job (the game's own step counter) |

## docks

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-docks` | story | Where Does the Supper Go? | yes | the saved story record |
| `docks-quest` | neighbour quest | a neighbour's quest (kitten, letter or glasses, as dealt) | yes | the quest's state |
| `docks-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `docks-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `docks-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `docks-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `docks-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `docks-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## woods

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-longdry-prologue` | story | The Long Dry: prologue (Woods) | yes | the saved story record |
| `story-longdry-ceremony` | story | The Long Dry: the ceremony | yes | the saved story record |
| `woods-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `woods-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `woods-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `woods-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `woods-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `woods-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## river

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-longdry-river` | story | The Long Dry: the River clan | yes | the saved story record |
| `river-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `river-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `river-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `river-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `river-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `river-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## moor

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-longdry-moor` | story | The Long Dry: the Moor clan | yes | the saved story record |
| `story-longdry-dam` | story | The Long Dry: the dam | yes | the saved story record |
| `moor-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `moor-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `moor-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `moor-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `moor-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## pines

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-longdry-pines` | story | The Long Dry: the Pines clan | yes | the saved story record |
| `story-longdry-gathering` | story | The Long Dry: the Gathering | yes | the saved story record |
| `pines-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `pines-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `pines-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `pines-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `pines-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `pines-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## gorge

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-longdry-gorge` | story | The Long Dry: the Gorge clan | yes | the saved story record |
| `gorge-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `gorge-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `gorge-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `gorge-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `gorge-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `gorge-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

## kettlequay

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `kettlequay-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## castlehill

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `castlehill-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `castlehill-flag` | job | job: flag | yes | every step of the job (the game's own step counter) |
| `castlehill-apples` | job | job: apples | yes | every step of the job (the game's own step counter) |
| `castlehill-pads` | job | job: pads | yes | every step of the job (the game's own step counter) |

## granite

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `granite-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `granite-snack` | job | job: snack | yes | every step of the job (the game's own step counter) |
| `granite-fish` | job | job: fish | yes | every step of the job (the game's own step counter) |
| `granite-hay` | job | job: hay | yes | every step of the job (the game's own step counter) |
| `granite-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `granite-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `granite-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |

## silverleaf

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `silverleaf-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## sunreed

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `sunreed-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## greatwall

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `greatwall-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## bamboo

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `bamboo-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## bonebrook

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `bonebrook-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## canallock

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `canallock-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## cenote

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `cenote-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## kettle

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `kettle-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## windisle

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `windisle-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## alpine

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `alpine-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## arches

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `arches-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## lavender

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `lavender-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## souk

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `souk-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## nightmarket

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `nightmarket-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `nightmarket-parcel` | job | job: parcel | yes | every step of the job (the game's own step counter) |
| `nightmarket-beads` | job | job: beads | yes | every step of the job (the game's own step counter) |
| `nightmarket-pads` | job | job: pads | yes | every step of the job (the game's own step counter) |

## canyon

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `canyon-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## piratecove

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `piratecove-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `piratecove-kite` | job | job: kite | yes | every step of the job (the game's own step counter) |
| `piratecove-shells` | job | job: shells | yes | every step of the job (the game's own step counter) |
| `piratecove-pads` | job | job: pads | yes | every step of the job (the game's own step counter) |

## tumbleford

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `tumbleford-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `tumbleford-roundup` | job | job: roundup | yes | every step of the job (the game's own step counter) |
| `tumbleford-calf` | job | job: calf | yes | every step of the job (the game's own step counter) |
| `tumbleford-milk` | job | job: milk | yes | every step of the job (the game's own step counter) |

## steppe

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `steppe-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## redrockdesert

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `redrockdesert-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |
| `redrockdesert-run` | job | job: run | yes | every step of the job (the game's own step counter) |
| `redrockdesert-wash` | job | job: wash | yes | every step of the job (the game's own step counter) |
| `redrockdesert-window` | job | job: window | yes | every step of the job (the game's own step counter) |
| `redrockdesert-pools` | job | job: pools | yes | every step of the job (the game's own step counter) |

## scentmeadow

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `scentmeadow-trails` | story | the three trails and the picnic | yes | the three finds and the family at the rug |

## fjord

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `fjord-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## redwoodfog

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `redwoodfog-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## himalayantrail

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `himalayantrail-story` | story | the story, from arrival | yes | each step the story names (its own cue) and its end |

## scottishhighlands

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `scottishhighlands-story` | story | the story, from arrival | no (`?scottishhighlands`) | each step the story names (its own cue) and its end |
| `scottishhighlands-peat` | job | job: peat | no (`?scottishhighlands`) | every step of the job (the game's own step counter) |
| `scottishhighlands-heron` | job | job: heron | no (`?scottishhighlands`) | every step of the job (the game's own step counter) |

## Not judged

Listed so that nothing is silently left out.

| What | Why |
|---|---|
| Role quests (?rolequests=1) | off by default; they need a made cat with a clan role earned over several walks |
| "Needs two" moments (?needstwo=1) | off by default; need a second player |
| Co-walk, couch and patrol events | need a partner or the live backend |
| Colony strays, clan fights, intruders, border patrol | built over many walks and days; no job card or errand |
| Den wishes, the Secret Garden, furniture shop | the den has no walk job; wishes and plants span days |
| Skill trials | movement courses that unlock skills, not a story, job or errand |
| Monthly find errand (?monthly=1) | off by default and tied to the calendar month |
| Fair games and rides, Market treats, rainbow and golden mice | activities with no goal to finish (their finds are covered where a place has a find set) |
| The other new worlds (not yet in scripts/playtest/worlds.mjs) | add the world's id to WORLDS there: its story, jobs and errands are read from its own files |
| The private family place | only in the private build |

## How an item is set up

- A fresh save with every place open and the first walk done. Other places' stories are marked told, so jobs are dealt.
- A job or an errand is watched alone: the other jobs and errands of its kind are not laid out that walk. A player therefore never has to choose between troubles; the place's own animals, people and activities are all still there.
- A story is seeded where its earlier parts would leave it (the Long Dry, Mochi, an errand of the day: the walk count that deals it).
- A new world (`scripts/playtest/worlds.mjs`) is her first walk there. Its story is played from arrival with everything laid out as on a real walk (its jobs and errands too); its jobs and errands are then played one at a time, with its story told where the story saves.
- A newcomer is told nothing about the item: `scripts/playtest/player.md` (careful) and `player-impatient.md` (impatient). The control player (`player-control.md`) is told each step; its runs are kept apart.
