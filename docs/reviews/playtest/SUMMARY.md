# Play-test of every area: can a newcomer finish each story, job and errand?

2026-12-11. An AI player (`claude -p`, Sonnet) played each of the 269 items in [inventory.md](inventory.md) with only the screen, its words, sound captions and, new in this round, three pictures a moment apart. It was told nothing about the item. Each item was run once; each stuck one twice more. One report per item is in `items/`, with a picture of each stuck step in `pictures/`.

The game played was `main` as of the evening of 2026-12-10 **plus [#1139](https://github.com/pniessen/whisker-walk/pull/1139)** (E does the hop, the next-step line). #1139 has since merged. `main` also gained other clarity changes while the runs were going (Mochi's Hush among them), which these results do not include: re-run an item before fixing it. No game code was fixed here.

**How to read it.** A pass is weak evidence: this player reads every word and never tires, and a passed item was run only once. "Stuck repeatedly" means the same step stopped it in at least two runs. It is worth a look; it is not proof that a child would stop there.

## Totals

| Kind | Items | Passed | Stuck once | Stuck repeatedly | Not run |
|---|---|---|---|---|---|
| story | 36 | 5 | 0 | 31 | 0 |
| job | 63 | 17 | 7 | 39 | 0 |
| errand of the day | 38 | 4 | 1 | 33 | 0 |
| finds | 12 | 3 | 2 | 7 | 0 |
| neighbour quest | 4 | 1 | 0 | 3 | 0 |
| daily tallies | 1 | 0 | 1 | 0 | 0 |
| errand | 115 | 6 | 9 | 100 | 0 |
| **all** | 269 | 36 | 20 | 213 | 0 |

Nothing is "not run". What could not be judged at all is listed at the end.

## Before believing a barrier: limits of this harness

1. **Errands, finds and follow-ons were played by someone told to help whoever needs help.** The player's instructions say the errand list is "only extras". A child who likes the flags and hoops might do better. The world errands' 100 of 115 should be read as "nothing about it asked for me", not "it is broken".
2. **Jobs and errands were watched one at a time**: the other jobs and errands were not laid out. The real walk has more competing for attention, not less.
3. **Short patience**: 25 actions per step (40 to start and finish an errand or a find). Hidden finds are meant to take a while.
4. **A chapter story moved past a stuck step restarts the walk** from the beginning of the place, with the step marked done. Its later steps are therefore measured from the spawn. A place story is not moved on: only its first stuck step is seen.
5. **Photo mode is partly the harness's fault.** After pressing C the card says "click to snap"; the player can only click buttons, not the picture. It was in photo mode at a barrier in: `story-jungle`, `story-crystal-forge`, `story-house`, `house-cheese`, `lighthouse-lamp`, `roofs-kite`, `roofs-long-leap`, `reef-day-shell`, `moon-errand-lend`, `farm-errand-sniff`, `house-errand-sniff`, `moor-errand-sniff`, `gorge-errand-hop`. Discount those barriers.
6. **Stories told over several days** (bonus stories, the Blackbirds) were only watched as far as one day goes.

## The real barriers, by common cause

Items counted once each, by their first repeated barrier. The grouping is a reading of the player's own words and the pictures, not something the judge measures.

### A. Nothing leads the player to where it starts (158 items)
The largest cause by far. The walk opens, nothing says "come here", and the player does today's tallies, picks up treasures and greets cats instead.
- **World errands** (race, hop course, sniff, brave it, lend a paw, stalk): the start mark is not read as an offer. Of 66 race runs 5 passed and 18 more got it going without finishing; sniff 1 of 63, hop 2 of 66, brave 1 of 48.
- **Errands of the day** (Moon, Reef, Crystal Cave, Jungle, Snowville, Treehouse): 33 of 38. The neighbour who has the errand is rarely found; "Lumi has an errand" is small and gives no direction.
- **Story follow-ons**: the Sealab, the wreck hunt, the Relay Station, the forge, the songs and the Echo Deep. After the main story the next one does not announce itself.
- **First step of several stories**: the Neighbourhood, Docks, Market, Old House, Rooftops, the Long Dry (prologue, Moor, Gorge, Gathering), Mochi's trail, the raft, Pocket.
- **Neighbour quests and finds** mostly the same.

Full list: `story-reef-lab`, `story-reef-wreck`, `story-moon-relay`, `story-crystal-forge`, `story-crystal-songs`, `story-crystal-deep`, `story-neighborhood`, `story-docks`, `story-market`, `story-house`, `story-roofs`, `story-longdry-prologue`, `story-longdry-moor`, `story-longdry-gorge`, `story-longdry-gathering`, `story-kitten`, `story-raft`, `story-pocket`, `river-kingfisher`, `moor-skylark`, `gorge-toy`, `seaside-ball`, `farm-chicks`, `market-bell`, `market-stray`, `moon-moonling`, `crystal-bat`, `moon-day-pebbles`, `moon-day-guest`, `moon-day-bound`, `moon-day-rocket`, `reef-day-glass`, `reef-day-shell`, `reef-day-rings`, `reef-day-snail`, `reef-day-glove`, `crystal-day-glints`, `crystal-day-relight`, `crystal-day-change`, `crystal-day-bug`, `crystal-day-glove`, `crystal-day-tune`, `crystal-day-prisms`, `crystal-day-moss`, `crystal-day-hide`, `jungle-day-umbrella`, `jungle-day-frog`, `jungle-day-boat`, `jungle-day-vines`, `jungle-day-rain`, `snowville-day-cones`, `snowville-day-otter`, `snowville-day-button`, `snowville-day-lights`, `treehouse-day-stamp`, `treehouse-day-lanterns`, `treehouse-day-postcard`, `treehouse-day-acorns`, `farm-finds`, `roofs-finds`, `reef-finds`, `moon-finds`, `crystal-finds`, `jungle-finds`, `neighborhood-quest`, `seaside-quest`, `docks-quest`, `reef-errand-race`, `reef-errand-hop`, `reef-errand-sniff`, `reef-errand-brave`, `reef-errand-lend`, `moon-errand-race`, `moon-errand-hop`, `moon-errand-sniff`, `moon-errand-brave`, `moon-errand-lend`, `neighborhood-errand-race`, `neighborhood-errand-hop`, `neighborhood-errand-stalk`, `neighborhood-errand-brave`, `neighborhood-errand-lend`, `park-errand-sniff`, `farm-errand-race`, `farm-errand-hop`, `farm-errand-stalk`, `farm-errand-sniff`, `farm-errand-brave`, `fair-errand-race`, `fair-errand-hop`, `fair-errand-stalk`, `fair-errand-sniff`, `fair-errand-brave`, `fair-errand-lend`, `roofs-errand-hop`, `roofs-errand-stalk`, `roofs-errand-sniff`, `roofs-errand-lend`, `market-errand-race`, `market-errand-hop`, `market-errand-stalk`, `market-errand-lend`, `house-errand-race`, `house-errand-hop`, `house-errand-stalk`, `house-errand-sniff`, `house-errand-brave`, `house-errand-lend`, `seaside-errand-stalk`, `seaside-errand-brave`, `seaside-errand-lend`, `lighthouse-errand-race`, `lighthouse-errand-hop`, `lighthouse-errand-sniff`, `lighthouse-errand-brave`, `treehouse-errand-sniff`, `greenhouse-errand-race`, `greenhouse-errand-hop`, `greenhouse-errand-sniff`, `crystal-errand-hop`, `crystal-errand-sniff`, `crystal-errand-brave`, `snowville-errand-race`, `snowville-errand-hop`, `snowville-errand-sniff`, `snowville-errand-brave`, `snowville-errand-lend`, `jungle-errand-hop`, `jungle-errand-sniff`, `jungle-errand-brave`, `jungle-errand-lend`, `docks-errand-hop`, `docks-errand-stalk`, `docks-errand-sniff`, `docks-errand-brave`, `woods-errand-race`, `woods-errand-hop`, `woods-errand-sniff`, `woods-errand-brave`, `woods-errand-lend`, `river-errand-race`, `river-errand-hop`, `river-errand-stalk`, `river-errand-sniff`, `river-errand-lend`, `moor-errand-race`, `moor-errand-hop`, `moor-errand-sniff`, `pines-errand-hop`, `pines-errand-stalk`, `pines-errand-sniff`, `pines-errand-brave`, `pines-errand-lend`, `gorge-errand-race`, `gorge-errand-hop`, `gorge-errand-stalk`, `gorge-errand-sniff`, `gorge-errand-brave`.

### B. Getting up, round or in (11 items)
The player knows where to go and cannot get there: stairs entered from one side only, rails that stop a cat, narrow planks, a dome whose door is somewhere along a curved wall, ledges. The **Rooftops** jobs (Long Leap, chimneys, kite, pigeon) and the **Treehouse** story and kite are the worst; also the Moon story (the dome's door), the Gorge climbs and the loft edge.
`story-treehouse`, `story-moon`, `story-mochi-hayloft`, `gorge-echo`, `gorge-glitter`, `roofs-pigeon`, `house-cheese`, `treehouse-kite`, `roofs-kite`, `roofs-chimneys`, `roofs-long-leap`.

### C. Another job silently holds the one-job gate (10 items)
Walking past one job starts it, and the one the player is trying then does nothing, with no word why: the farm chicks (a step near them takes the gate), the greenhouse seeds and water jobs, the market glove and pigeons, the lighthouse kitten (the pilot's finding, still there).
`story-lighthouse`, `story-roundup`, `farm-goat`, `farm-mice`, `market-mouse`, `market-glove`, `lighthouse-lamp`, `greenhouse-hat`, `greenhouse-water`, `greenhouse-finds`.

### D. "Touch them in the order they did it" (3 items)
Reef lanterns, the fair's tune, the river dragonflies (and the third step of the roof chimneys, listed under B). The player does not understand that the order matters, or misses it, even with the burst of pictures.
`river-dragonfly`, `reef-lanterns`, `fair-tune`.

### E. Creeping past a watcher (3 items)
`woods-border`, `house-toymouse`, `reef-camera`.

### F. Where to take or hand over the thing (5 items)
Carrying it, the player stands at the wrong spot, or puts it down and nothing says that was not the place.
`woods-elders`, `neighborhood-seed`, `moor-apprentice`, `fair-juggler`, `fair-fortune`.

### G. Started, then no idea where to go next (23 items)
The pin, paw prints, gold stars and sparkling treasures point different ways, or there is no pointer at all, and a pick-up prompt on something unrelated pulls the player aside. Includes the world errands that were started and not finished.
`story-reef`, `story-jungle`, `story-crystal`, `story-snowville`, `story-park`, `story-fair`, `story-mochi-up`, `story-mochi-hush`, `greenhouse-seeds`, `reef-hatchling`, `jungle-chick`, `snowville-ginger`, `reef-day-school`, `treehouse-day-parcel`, `park-errand-hop`, `park-errand-stalk`, `roofs-errand-race`, `market-errand-sniff`, `seaside-errand-hop`, `treehouse-errand-race`, `crystal-errand-race`, `docks-errand-race`, `pines-errand-race`.

## The 2026-12-10 barriers: Lighthouse, Docks, Seaside

| Barrier | Now | Evidence (3 runs of the job) |
|---|---|---|
| Lighthouse: the crab step needs a jump and E showed nothing | **Gone** | "Get up to it" done in 3 actions in all three runs (with #1139) |
| Lighthouse: glasses dropped by the cottage vanished | **Not exercised** | no run dropped them there |
| Lighthouse (pilot): finding the glasses trouble | **Mostly gone**, still happens | found in 2 of 3 runs |
| Lighthouse (pilot): carrying the glasses up to the cottage | **Not gone, better** | blocked in 1 of 3 (on the stairs' landing, "put the glasses down" showing), 21 and 24 actions in the others |
| Docks: picking up the sardine never completes | **Gone** | picked up in 1 action in all three |
| Docks: signals on bystanders, beam and pin disagreeing | **Partly** | creeping is fine; "go to the one calling" still slow (19 to 25 actions, blocked once, under a ring in the sky); delivering up the crane blocked once |
| Seaside: pouncing on the gull | **Gone** | 1 or 2 actions in all three |
| Seaside (pilot): the flag put down at the pin does nothing | **Not certainly gone** | blocked in 1 of 3, slow in the other two |
| Seaside: a star where E did nothing; a ball that could not be picked up | **Not reproduced** | the ball job has no pick-up step; its later steps passed every time, but the player did not find its start in any run (cause A) |

## Every item

"Stuck at step" counts from 1; step 1 of a job is finding it. For an errand, 1 is "never started" and 2 is "started, not finished".

| Item | Result | Stuck at step (runs stuck / runs) | Why |
|---|---|---|---|
| [story-reef](items/story-reef.md) | stuck repeatedly | 3 (3/3), 4 (1/3) | did not know where to go next |
| [story-treehouse](items/story-treehouse.md) | stuck repeatedly | 2 (2/3), 3 (3/3), 4 (3/3), 5 (3/3), 6 (3/3), 7 (1/3) | could not get up or round the 3D route |
| [story-jungle](items/story-jungle.md) | stuck repeatedly | 2 (3/3), 3 (2/3), 4 (3/3) | did not know where to go next; was in photo mode (see harness limits) |
| [story-moon](items/story-moon.md) | stuck repeatedly | 2 (3/3), 3 (3/3), 5 (3/3), 6 (3/3) | could not get up or round the 3D route |
| [story-crystal](items/story-crystal.md) | stuck repeatedly | 3 (3/3), 4 (3/3) | did not know where to go next |
| [story-snowville](items/story-snowville.md) | stuck repeatedly | 2 (3/3), 3 (3/3), 4 (2/3) | did not know where to go next |
| [story-reef-lab](items/story-reef-lab.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-reef-wreck](items/story-reef-wreck.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-moon-relay](items/story-moon-relay.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-crystal-forge](items/story-crystal-forge.md) | stuck repeatedly | 1 (3/3) | did not find where it starts; was in photo mode (see harness limits) |
| [story-crystal-songs](items/story-crystal-songs.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-crystal-deep](items/story-crystal-deep.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-neighborhood](items/story-neighborhood.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-park](items/story-park.md) | stuck repeatedly | 2 (3/3) | did not know where to go next |
| [story-docks](items/story-docks.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-market](items/story-market.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [story-house](items/story-house.md) | stuck repeatedly | 1 (3/3) | did not find where it starts; was in photo mode (see harness limits) |
| [story-fair](items/story-fair.md) | stuck repeatedly | 2 (3/3) | did not know where to go next |
| [story-lighthouse](items/story-lighthouse.md) | stuck repeatedly | 1 (3/3) | another job in hand held it shut (the lighthouse kitten) |
| [story-roofs](items/story-roofs.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-longdry-prologue](items/story-longdry-prologue.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [story-longdry-river](items/story-longdry-river.md) | passed |  |  |
| [story-longdry-moor](items/story-longdry-moor.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-longdry-pines](items/story-longdry-pines.md) | passed |  |  |
| [story-longdry-gorge](items/story-longdry-gorge.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [story-longdry-gathering](items/story-longdry-gathering.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-longdry-dam](items/story-longdry-dam.md) | passed |  |  |
| [story-longdry-ceremony](items/story-longdry-ceremony.md) | passed |  |  |
| [story-kitten](items/story-kitten.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-mochi-up](items/story-mochi-up.md) | stuck repeatedly | 2 (3/3) | did not know where to go next |
| [story-mochi-hush](items/story-mochi-hush.md) | stuck repeatedly | 2 (3/3) | did not know where to go next |
| [story-mochi-hayloft](items/story-mochi-hayloft.md) | stuck repeatedly | 2 (3/3) | could not get up or round the 3D route |
| [story-raft](items/story-raft.md) (flag) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [story-moonflower](items/story-moonflower.md) (flag) | passed |  |  |
| [story-roundup](items/story-roundup.md) (flag) | stuck repeatedly | 1 (3/3) | another job in hand held it shut (the farm chicks) |
| [story-pocket](items/story-pocket.md) (flag) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [neighborhood-glasses](items/neighborhood-glasses.md) | passed |  |  |
| [neighborhood-gate](items/neighborhood-gate.md) | passed |  |  |
| [park-feathers](items/park-feathers.md) | stuck once | 1 (1/3), 3 (1/3) | a different step each time, or only once |
| [park-butterfly](items/park-butterfly.md) | passed |  |  |
| [docks-sardine](items/docks-sardine.md) | stuck once | 1 (1/3), 2 (1/3), 5 (1/3) | a different step each time, or only once |
| [docks-key](items/docks-key.md) | passed |  |  |
| [docks-kitten](items/docks-kitten.md) | passed |  |  |
| [woods-kitten](items/woods-kitten.md) | passed |  |  |
| [woods-border](items/woods-border.md) | stuck repeatedly | 1 (1/3), 4 (2/3) | creeping past a watcher |
| [woods-elders](items/woods-elders.md) | stuck repeatedly | 1 (2/3), 5 (2/3) | where to take or hand over the thing |
| [park-picnic](items/park-picnic.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [neighborhood-seed](items/neighborhood-seed.md) | stuck repeatedly | 5 (2/3) | where to take or hand over the thing |
| [seaside-flag](items/seaside-flag.md) | stuck once | 1 (1/3), 3 (1/3), 5 (1/3) | a different step each time, or only once |
| [river-duckling](items/river-duckling.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [river-kingfisher](items/river-kingfisher.md) | stuck repeatedly | 1 (3/3), 4 (1/3) | did not find where it starts |
| [river-dragonfly](items/river-dragonfly.md) | stuck repeatedly | 1 (2/3), 2 (3/3), 3 (3/3) | touch-in-order not understood |
| [moor-apprentice](items/moor-apprentice.md) | stuck repeatedly | 5 (2/3), 6 (3/3) | where to take or hand over the thing |
| [moor-skylark](items/moor-skylark.md) | stuck repeatedly | 1 (3/3), 4 (1/3) | did not find where it starts |
| [moor-warren](items/moor-warren.md) | passed |  |  |
| [pines-egg](items/pines-egg.md) | passed |  |  |
| [pines-owl](items/pines-owl.md) | stuck once | 3 (1/3) | a different step each time, or only once |
| [pines-frog](items/pines-frog.md) | passed |  |  |
| [gorge-echo](items/gorge-echo.md) | stuck repeatedly | 3 (1/3), 4 (3/3) | could not get up or round the 3D route |
| [gorge-glitter](items/gorge-glitter.md) | stuck repeatedly | 2 (3/3), 3 (1/3) | could not get up or round the 3D route |
| [gorge-toy](items/gorge-toy.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [fair-juggler](items/fair-juggler.md) | stuck repeatedly | 3 (2/3) | where to take or hand over the thing |
| [roofs-pigeon](items/roofs-pigeon.md) | stuck repeatedly | 2 (2/3), 3 (3/3), 5 (3/3) | could not get up or round the 3D route |
| [house-toymouse](items/house-toymouse.md) | stuck repeatedly | 5 (2/3) | creeping past a watcher |
| [seaside-lunch](items/seaside-lunch.md) | passed |  |  |
| [seaside-ball](items/seaside-ball.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [house-robin](items/house-robin.md) | passed |  |  |
| [house-cheese](items/house-cheese.md) | stuck repeatedly | 1 (2/3), 5 (3/3) | could not get up or round the 3D route; was in photo mode (see harness limits) |
| [farm-kitten](items/farm-kitten.md) | passed |  |  |
| [farm-chicks](items/farm-chicks.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [farm-cow](items/farm-cow.md) | passed |  |  |
| [farm-goat](items/farm-goat.md) | stuck repeatedly | 1 (3/3) | another job in hand held it shut (the farm chicks) |
| [farm-mice](items/farm-mice.md) | stuck repeatedly | 1 (3/3) | another job in hand held it shut (the farm goat or chicks) |
| [market-cheese](items/market-cheese.md) | passed |  |  |
| [market-mouse](items/market-mouse.md) | stuck repeatedly | 1 (2/3) | another job in hand held it shut (the market glove) |
| [market-glove](items/market-glove.md) | stuck repeatedly | 1 (3/3) | another job in hand held it shut (the market pigeons) |
| [market-pigeons](items/market-pigeons.md) | passed |  |  |
| [market-bell](items/market-bell.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [market-stray](items/market-stray.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [market-fiddle](items/market-fiddle.md) | passed |  |  |
| [lighthouse-glasses](items/lighthouse-glasses.md) | stuck once | 1 (1/3), 5 (1/3) | a different step each time, or only once |
| [lighthouse-kitten](items/lighthouse-kitten.md) | passed |  |  |
| [lighthouse-lamp](items/lighthouse-lamp.md) | stuck repeatedly | 1 (3/3) | another job in hand held it shut (the lighthouse kitten); was in photo mode (see harness limits) |
| [greenhouse-hat](items/greenhouse-hat.md) | stuck repeatedly | 1 (3/3), 4 (1/3), 5 (1/3) | another job in hand held it shut (the seeds or water job) |
| [greenhouse-seeds](items/greenhouse-seeds.md) | stuck repeatedly | 2 (3/3) | did not know where to go next |
| [greenhouse-water](items/greenhouse-water.md) | stuck repeatedly | 1 (3/3) | another job in hand held it shut (the seeds job) |
| [moon-moonling](items/moon-moonling.md) | stuck repeatedly | 1 (3/3), 3 (1/3), 4 (1/3) | did not find where it starts |
| [reef-hatchling](items/reef-hatchling.md) | stuck repeatedly | 1 (3/3), 3 (2/3), 5 (1/3) | did not know where to go next |
| [reef-camera](items/reef-camera.md) | stuck repeatedly | 1 (3/3), 3 (2/3), 4 (2/3), 6 (3/3) | creeping past a watcher |
| [reef-lanterns](items/reef-lanterns.md) | stuck repeatedly | 1 (3/3), 4 (1/3), 5 (3/3) | touch-in-order not understood |
| [crystal-bat](items/crystal-bat.md) | stuck repeatedly | 1 (2/3), 3 (1/3) | did not find where it starts |
| [treehouse-kite](items/treehouse-kite.md) | stuck repeatedly | 3 (3/3), 4 (2/3), 6 (2/3) | could not get up or round the 3D route |
| [jungle-chick](items/jungle-chick.md) | stuck repeatedly | 3 (2/3) | did not know where to go next |
| [snowville-ginger](items/snowville-ginger.md) | stuck repeatedly | 2 (3/3), 3 (1/3) | did not know where to go next |
| [fair-fortune](items/fair-fortune.md) | stuck repeatedly | 1 (2/3), 4 (3/3) | where to take or hand over the thing |
| [fair-tune](items/fair-tune.md) | stuck repeatedly | 1 (1/3), 3 (2/3) | touch-in-order not understood |
| [roofs-kite](items/roofs-kite.md) | stuck repeatedly | 1 (3/3), 2 (3/3), 5 (2/3) | could not get up or round the 3D route; was in photo mode (see harness limits) |
| [roofs-chimneys](items/roofs-chimneys.md) | stuck repeatedly | 1 (3/3), 2 (3/3), 3 (3/3) | could not get up or round the 3D route |
| [roofs-long-leap](items/roofs-long-leap.md) | stuck repeatedly | 1 (3/3), 2 (3/3), 3 (3/3), 4 (3/3) | could not get up or round the 3D route; was in photo mode (see harness limits) |
| [moon-day-pebbles](items/moon-day-pebbles.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [moon-day-rounds](items/moon-day-rounds.md) | passed |  |  |
| [moon-day-guest](items/moon-day-guest.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [moon-day-bound](items/moon-day-bound.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [moon-day-rocket](items/moon-day-rocket.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [moon-day-glove](items/moon-day-glove.md) | passed |  |  |
| [reef-day-glass](items/reef-day-glass.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [reef-day-school](items/reef-day-school.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [reef-day-shell](items/reef-day-shell.md) | stuck repeatedly | 1 (3/3) | did not find where it starts; was in photo mode (see harness limits) |
| [reef-day-rings](items/reef-day-rings.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [reef-day-snail](items/reef-day-snail.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [reef-day-glove](items/reef-day-glove.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-day-glints](items/crystal-day-glints.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-day-relight](items/crystal-day-relight.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-day-follow](items/crystal-day-follow.md) | passed |  |  |
| [crystal-day-change](items/crystal-day-change.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-day-bug](items/crystal-day-bug.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-day-glove](items/crystal-day-glove.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [crystal-day-tune](items/crystal-day-tune.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-day-prisms](items/crystal-day-prisms.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-day-moss](items/crystal-day-moss.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-day-hide](items/crystal-day-hide.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-day-umbrella](items/jungle-day-umbrella.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-day-frog](items/jungle-day-frog.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-day-boat](items/jungle-day-boat.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-day-vines](items/jungle-day-vines.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-day-rain](items/jungle-day-rain.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-day-slipper](items/jungle-day-slipper.md) | passed |  |  |
| [snowville-day-cones](items/snowville-day-cones.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [snowville-day-otter](items/snowville-day-otter.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [snowville-day-button](items/snowville-day-button.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [snowville-day-cup](items/snowville-day-cup.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [snowville-day-lights](items/snowville-day-lights.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [treehouse-day-parcel](items/treehouse-day-parcel.md) | stuck repeatedly | 2 (3/3) | did not know where to go next |
| [treehouse-day-stamp](items/treehouse-day-stamp.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [treehouse-day-lanterns](items/treehouse-day-lanterns.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [treehouse-day-postcard](items/treehouse-day-postcard.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [treehouse-day-acorns](items/treehouse-day-acorns.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [farm-finds](items/farm-finds.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [roofs-finds](items/roofs-finds.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [market-finds](items/market-finds.md) | passed |  |  |
| [house-finds](items/house-finds.md) | passed |  |  |
| [lighthouse-finds](items/lighthouse-finds.md) | passed |  |  |
| [treehouse-finds](items/treehouse-finds.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [greenhouse-finds](items/greenhouse-finds.md) | stuck repeatedly | 1 (3/3) | another job in hand held it shut (the seeds or water job) |
| [reef-finds](items/reef-finds.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [moon-finds](items/moon-finds.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-finds](items/crystal-finds.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [snowville-finds](items/snowville-finds.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [jungle-finds](items/jungle-finds.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [neighborhood-quest](items/neighborhood-quest.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [park-quest](items/park-quest.md) | passed |  |  |
| [seaside-quest](items/seaside-quest.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [docks-quest](items/docks-quest.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [neighborhood-tallies](items/neighborhood-tallies.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [reef-errand-race](items/reef-errand-race.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [reef-errand-hop](items/reef-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [reef-errand-sniff](items/reef-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [reef-errand-brave](items/reef-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [reef-errand-lend](items/reef-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [moon-errand-race](items/moon-errand-race.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [moon-errand-hop](items/moon-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [moon-errand-sniff](items/moon-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [moon-errand-brave](items/moon-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [moon-errand-lend](items/moon-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts; was in photo mode (see harness limits) |
| [neighborhood-errand-race](items/neighborhood-errand-race.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [neighborhood-errand-hop](items/neighborhood-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [neighborhood-errand-stalk](items/neighborhood-errand-stalk.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [neighborhood-errand-brave](items/neighborhood-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [neighborhood-errand-lend](items/neighborhood-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [park-errand-race](items/park-errand-race.md) | stuck once | 1 (1/3), 2 (1/3) | a different step each time, or only once |
| [park-errand-hop](items/park-errand-hop.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [park-errand-stalk](items/park-errand-stalk.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [park-errand-sniff](items/park-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [park-errand-lend](items/park-errand-lend.md) | passed |  |  |
| [farm-errand-race](items/farm-errand-race.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [farm-errand-hop](items/farm-errand-hop.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [farm-errand-stalk](items/farm-errand-stalk.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [farm-errand-sniff](items/farm-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts; was in photo mode (see harness limits) |
| [farm-errand-brave](items/farm-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [farm-errand-lend](items/farm-errand-lend.md) | stuck once | 1 (1/3), 2 (1/3) | a different step each time, or only once |
| [fair-errand-race](items/fair-errand-race.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [fair-errand-hop](items/fair-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [fair-errand-stalk](items/fair-errand-stalk.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [fair-errand-sniff](items/fair-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [fair-errand-brave](items/fair-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [fair-errand-lend](items/fair-errand-lend.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [roofs-errand-race](items/roofs-errand-race.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [roofs-errand-hop](items/roofs-errand-hop.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [roofs-errand-stalk](items/roofs-errand-stalk.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [roofs-errand-sniff](items/roofs-errand-sniff.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [roofs-errand-lend](items/roofs-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [market-errand-race](items/market-errand-race.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [market-errand-hop](items/market-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [market-errand-stalk](items/market-errand-stalk.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [market-errand-sniff](items/market-errand-sniff.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [market-errand-lend](items/market-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [house-errand-race](items/house-errand-race.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [house-errand-hop](items/house-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [house-errand-stalk](items/house-errand-stalk.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [house-errand-sniff](items/house-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts; was in photo mode (see harness limits) |
| [house-errand-brave](items/house-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [house-errand-lend](items/house-errand-lend.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [seaside-errand-race](items/seaside-errand-race.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [seaside-errand-hop](items/seaside-errand-hop.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [seaside-errand-stalk](items/seaside-errand-stalk.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [seaside-errand-sniff](items/seaside-errand-sniff.md) | stuck once | 1 (1/3), 2 (1/3) | a different step each time, or only once |
| [seaside-errand-brave](items/seaside-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [seaside-errand-lend](items/seaside-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [lighthouse-errand-race](items/lighthouse-errand-race.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [lighthouse-errand-hop](items/lighthouse-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [lighthouse-errand-sniff](items/lighthouse-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [lighthouse-errand-brave](items/lighthouse-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [treehouse-errand-race](items/treehouse-errand-race.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [treehouse-errand-hop](items/treehouse-errand-hop.md) | stuck once | 1 (1/3), 2 (1/3) | a different step each time, or only once |
| [treehouse-errand-sniff](items/treehouse-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [treehouse-errand-lend](items/treehouse-errand-lend.md) | passed |  |  |
| [greenhouse-errand-race](items/greenhouse-errand-race.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [greenhouse-errand-hop](items/greenhouse-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [greenhouse-errand-sniff](items/greenhouse-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-errand-race](items/crystal-errand-race.md) | stuck repeatedly | 2 (3/3) | did not know where to go next |
| [crystal-errand-hop](items/crystal-errand-hop.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [crystal-errand-sniff](items/crystal-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-errand-brave](items/crystal-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [crystal-errand-lend](items/crystal-errand-lend.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [snowville-errand-race](items/snowville-errand-race.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [snowville-errand-hop](items/snowville-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [snowville-errand-sniff](items/snowville-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [snowville-errand-brave](items/snowville-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [snowville-errand-lend](items/snowville-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-errand-race](items/jungle-errand-race.md) | stuck once | 1 (1/3) | a different step each time, or only once |
| [jungle-errand-hop](items/jungle-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-errand-sniff](items/jungle-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-errand-brave](items/jungle-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [jungle-errand-lend](items/jungle-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [docks-errand-race](items/docks-errand-race.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [docks-errand-hop](items/docks-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [docks-errand-stalk](items/docks-errand-stalk.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [docks-errand-sniff](items/docks-errand-sniff.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [docks-errand-brave](items/docks-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [docks-errand-lend](items/docks-errand-lend.md) | passed |  |  |
| [woods-errand-race](items/woods-errand-race.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [woods-errand-hop](items/woods-errand-hop.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [woods-errand-stalk](items/woods-errand-stalk.md) | stuck once | 1 (1/3), 2 (1/3) | a different step each time, or only once |
| [woods-errand-sniff](items/woods-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [woods-errand-brave](items/woods-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [woods-errand-lend](items/woods-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [river-errand-race](items/river-errand-race.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [river-errand-hop](items/river-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [river-errand-stalk](items/river-errand-stalk.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [river-errand-sniff](items/river-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [river-errand-brave](items/river-errand-brave.md) | stuck once | 1 (1/3), 2 (1/3) | a different step each time, or only once |
| [river-errand-lend](items/river-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [moor-errand-race](items/moor-errand-race.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [moor-errand-hop](items/moor-errand-hop.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [moor-errand-stalk](items/moor-errand-stalk.md) | passed |  |  |
| [moor-errand-sniff](items/moor-errand-sniff.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts; was in photo mode (see harness limits) |
| [moor-errand-lend](items/moor-errand-lend.md) | passed |  |  |
| [pines-errand-race](items/pines-errand-race.md) | stuck repeatedly | 1 (1/3), 2 (2/3) | did not know where to go next |
| [pines-errand-hop](items/pines-errand-hop.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [pines-errand-stalk](items/pines-errand-stalk.md) | stuck repeatedly | 1 (2/3) | did not find where it starts |
| [pines-errand-sniff](items/pines-errand-sniff.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [pines-errand-brave](items/pines-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [pines-errand-lend](items/pines-errand-lend.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [gorge-errand-race](items/gorge-errand-race.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [gorge-errand-hop](items/gorge-errand-hop.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts; was in photo mode (see harness limits) |
| [gorge-errand-stalk](items/gorge-errand-stalk.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [gorge-errand-sniff](items/gorge-errand-sniff.md) | stuck repeatedly | 1 (2/3), 2 (1/3) | did not find where it starts |
| [gorge-errand-brave](items/gorge-errand-brave.md) | stuck repeatedly | 1 (3/3) | did not find where it starts |
| [gorge-errand-lend](items/gorge-errand-lend.md) | passed |  |  |

## Not judged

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
