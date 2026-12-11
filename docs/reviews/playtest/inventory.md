# Play-test inventory: every story, job and errand

Written by `node scripts/playtest/inventory.mjs` from `scripts/playtest/items.mjs`, which reads the game's own tables where it has them. 269 items: 265 released, 4 behind a flag. Released ones run first.

By kind: story 36, job 63, errand of the day 38, finds 12, neighbour quest 4, daily tallies 1, errand 115.

## reef

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-reef` | story | Marlo's story | yes | the saved story record |
| `story-reef-lab` | story | The Sealab (three fuses and the dome show) | yes | the saved story record |
| `story-reef-wreck` | story | The wreck treasure hunt | yes | the saved story record |
| `reef-hatchling` | job | hatchling | yes | every step of the job (the game's own step counter) |
| `reef-camera` | job | camera | yes | every step of the job (the game's own step counter) |
| `reef-lanterns` | job | lanterns | yes | every step of the job (the game's own step counter) |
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
| `moon-moonling` | job | moonling | yes | every step of the job (the game's own step counter) |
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
| `neighborhood-glasses` | job | glasses | yes | every step of the job (the game's own step counter) |
| `neighborhood-gate` | job | gate | yes | every step of the job (the game's own step counter) |
| `neighborhood-seed` | job | seed | yes | every step of the job (the game's own step counter) |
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
| `park-feathers` | job | feathers | yes | every step of the job (the game's own step counter) |
| `park-butterfly` | job | butterfly | yes | every step of the job (the game's own step counter) |
| `park-picnic` | job | picnic | yes | every step of the job (the game's own step counter) |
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
| `farm-kitten` | job | kitten | yes | every step of the job (the game's own step counter) |
| `farm-chicks` | job | chicks | yes | the award paid when it is done |
| `farm-cow` | job | cow | yes | the award paid when it is done |
| `farm-goat` | job | goat | yes | the award paid when it is done |
| `farm-mice` | job | mice | yes | the award paid when it is done |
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
| `fair-juggler` | job | juggler | yes | every step of the job (the game's own step counter) |
| `fair-fortune` | job | fortune | yes | every step of the job (the game's own step counter) |
| `fair-tune` | job | tune | yes | every step of the job (the game's own step counter) |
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
| `roofs-pigeon` | job | pigeon | yes | every step of the job (the game's own step counter) |
| `roofs-kite` | job | kite | yes | every step of the job (the game's own step counter) |
| `roofs-chimneys` | job | chimneys | yes | every step of the job (the game's own step counter) |
| `roofs-long-leap` | job | long-leap | yes | every step of the job (the game's own step counter) |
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
| `market-cheese` | job | cheese | yes | every step of the job (the game's own step counter) |
| `market-mouse` | job | mouse | yes | the award paid when it is done |
| `market-glove` | job | glove | yes | the award paid when it is done |
| `market-pigeons` | job | pigeons | yes | the award paid when it is done |
| `market-bell` | job | bell | yes | the award paid when it is done |
| `market-stray` | job | stray | yes | the award paid when it is done |
| `market-fiddle` | job | fiddle | yes | the award paid when it is done |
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
| `house-toymouse` | job | toymouse | yes | every step of the job (the game's own step counter) |
| `house-robin` | job | robin | yes | every step of the job (the game's own step counter) |
| `house-cheese` | job | cheese | yes | every step of the job (the game's own step counter) |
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
| `seaside-flag` | job | flag | yes | every step of the job (the game's own step counter) |
| `seaside-lunch` | job | lunch | yes | every step of the job (the game's own step counter) |
| `seaside-ball` | job | ball | yes | every step of the job (the game's own step counter) |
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
| `lighthouse-glasses` | job | glasses | yes | every step of the job (the game's own step counter) |
| `lighthouse-kitten` | job | kitten | yes | the award paid when it is done |
| `lighthouse-lamp` | job | lamp | yes | the award paid when it is done |
| `lighthouse-finds` | finds | the place's hidden finds (one found counts) | yes | the award paid when it is done |
| `lighthouse-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `lighthouse-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `lighthouse-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `lighthouse-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |

## treehouse

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-treehouse` | story | Nutmeg's letter story | yes | the saved story record |
| `treehouse-kite` | job | kite | yes | every step of the job (the game's own step counter) |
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
| `greenhouse-hat` | job | hat | yes | every step of the job (the game's own step counter) |
| `greenhouse-seeds` | job | seeds | yes | the award paid when it is done |
| `greenhouse-water` | job | water | yes | the award paid when it is done |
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
| `crystal-bat` | job | bat | yes | every step of the job (the game's own step counter) |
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
| `snowville-ginger` | job | ginger | yes | every step of the job (the game's own step counter) |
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
| `jungle-chick` | job | chick | yes | every step of the job (the game's own step counter) |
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

## docks

| Item | Kind | What it is | Released | The judge watches |
|---|---|---|---|---|
| `story-docks` | story | Where Does the Supper Go? | yes | the saved story record |
| `docks-sardine` | job | sardine | yes | every step of the job (the game's own step counter) |
| `docks-key` | job | key | yes | every step of the job (the game's own step counter) |
| `docks-kitten` | job | kitten | yes | every step of the job (the game's own step counter) |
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
| `woods-kitten` | job | kitten | yes | every step of the job (the game's own step counter) |
| `woods-border` | job | border | yes | every step of the job (the game's own step counter) |
| `woods-elders` | job | elders | yes | every step of the job (the game's own step counter) |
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
| `river-duckling` | job | duckling | yes | every step of the job (the game's own step counter) |
| `river-kingfisher` | job | kingfisher | yes | every step of the job (the game's own step counter) |
| `river-dragonfly` | job | dragonfly | yes | every step of the job (the game's own step counter) |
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
| `moor-apprentice` | job | apprentice | yes | every step of the job (the game's own step counter) |
| `moor-skylark` | job | skylark | yes | every step of the job (the game's own step counter) |
| `moor-warren` | job | warren | yes | every step of the job (the game's own step counter) |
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
| `pines-egg` | job | egg | yes | every step of the job (the game's own step counter) |
| `pines-owl` | job | owl | yes | every step of the job (the game's own step counter) |
| `pines-frog` | job | frog | yes | every step of the job (the game's own step counter) |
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
| `gorge-echo` | job | echo | yes | every step of the job (the game's own step counter) |
| `gorge-glitter` | job | glitter | yes | every step of the job (the game's own step counter) |
| `gorge-toy` | job | toy | yes | every step of the job (the game's own step counter) |
| `gorge-errand-race` | errand | errand: race | yes | the errand's own state and its award |
| `gorge-errand-hop` | errand | errand: hop | yes | the errand's own state and its award |
| `gorge-errand-stalk` | errand | errand: stalk | yes | the errand's own state and its award |
| `gorge-errand-sniff` | errand | errand: sniff | yes | the errand's own state and its award |
| `gorge-errand-brave` | errand | errand: brave | yes | the errand's own state and its award |
| `gorge-errand-lend` | errand | errand: lend | yes | the errand's own state and its award |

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
| Harvest Hollow, Aurora Ice Bay, Venice, Skyreach (new worlds behind flags) | slice 1 is the place only: no story, job or errand in them |
| The private family place | only in the private build |

## How an item is set up

- A fresh save with every place open and the first walk done. Other places' stories are marked told, so jobs are dealt.
- A job or an errand is watched alone: the other jobs and errands of its kind are not laid out that walk. A player therefore never has to choose between troubles; the place's own animals, people and activities are all still there.
- A story is seeded where its earlier parts would leave it (the Long Dry, Mochi, an errand of the day: the walk count that deals it).
- The player is told nothing about the item. Its instructions are `scripts/playtest/player.md`, the same for all of them.
