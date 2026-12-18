# The save's format number, and the time of its last choice

Decided by the owner on 2026-12-05 (review items A and G, `docs/engineering-review-2026-12-05.md`).

## Two numbers, and when each changes

| Number | Where | Changes when |
|---|---|---|
| `SAVE_VERSION` (4) | `src/progression.js` | old saves can no longer be read at all (almost never; a higher one in the cloud is refused) |
| `SAVE_FORMAT` (17) | `src/saveformat.js` | the save **grows**: a new top-level key, a new field inside one, or catalogue content (a cat, outfit, area or item id) an older build would not know |

**Bump `SAVE_FORMAT` by one in the same pull request that grows the save.** Steps:
1. Raise `SAVE_FORMAT` in `src/saveformat.js`.
2. Add the next entry to `test/fixtures/save-keys.json`, under its `formats` object (beside `_about`). Never edit an older entry. Each list is sorted, so a new key goes in its alphabetical place, not at the end:
   ```json
   {
     "_about": "...",
     "formats": {
       "1": ["area", "bestWalk", "...every key of format 1..."],
       "2": ["area", "bestWalk", "...every key of format 1, plus any new one..."]
     }
   }
   ```
   Then add the format's line to the log below, naming each new top-level key in backticks, or saying "No new top-level key" (`test/saveformat.test.js` compares the two).
3. `test/saveformat.test.js` fails a new top-level key whose format was not bumped (the fresh save's keys must equal the entry for `SAVE_FORMAT`).
4. The new key still needs a merge rule (`src/catmerge.js`) and a sentinel (`test/savekeys.test.js`), as before.
5. Add `test/fixtures/saves/corpus/format-NN.json`: a made-up save of the new format, written by this build and holding the new things (never a real child's save). `test/savecorpus.test.js` fails without it, and holds every older file to loading whole. Never edit an older file.

A new id with no new key (a new accessory in `CATALOG`, a new story place, a new journal type) is also a bump, and
`test/saveids.test.js` catches it. `test/fixtures/save-keys.json` holds, under `idSets`, every set of ids the save sanitiser
accepts for each format (from 10 on) and a fingerprint of it. A set that changes without a new format fails, naming the set and
the ids. After raising `SAVE_FORMAT` and adding the key list, record the new entry with `node scripts/saveids.mjs --write`
(it only adds a missing entry, never rewrites one). A sanitiser that gains a **new** id set needs its line in
`test/helpers/saveids.js`. Not covered: number ranges (story steps, bit masks, caps), which are still on the author.

## What the number does

- `format` is saved inside the save (device and cloud). A build writes `max(own SAVE_FORMAT, what the save said)`.
- A claimed `format` counts only if it is a whole number from 0 to 1000 (`cleanFormat`, `src/saveformat.js`); anything else counts as 0, so `SAVE_FORMAT` must stay within that.
- `src/saveformat.js` also holds `SAVE_VERSION_LIMIT`, its own copy of `SAVE_VERSION`: a save with a higher `version` counts as newer too. Change the two together (`test/saveformat.test.js` holds them equal).
- A build that meets a cloud save with a higher `format` (or a higher `version`) **writes nothing to the cloud for the rest of that page load**:
  the catch-up at open, the push after a walk and Sync now all stop, one calm toast says
  "`<name>` is safe on this device. Update the game, then `<name>` can catch up.", the Cloud save sheet shows the same line
  (status `newer`) and "Load from cloud" refuses that save in the same words. The look happens only on answers that carry the cloud's
  save (a stale push is refused by the server before anything is stored), so nothing is overwritten while it looks.
- Unknown top-level keys are carried through the sanitiser and the merge untouched, never read: names that start with a letter, then letters and digits, 32 characters at most (no `__proto__`; the retired `clanJoining` is never carried),
  at most 16 keys, 4 kB each, 16 kB in all. On a clash the later side's value stands.
- Unknown **ids** inside known lists (`unlocked.accessories`, ...) are still dropped by the sanitiser: every part of the game indexes
  the catalogue with those ids, so keeping strangers would loosen a safety rule. The format gate is what protects them.
- A **local** save with a higher `format` (same `version`) is the same case on the device (save guard, 2026-12-09): `loadState` plays it
  in memory but sets `keepMain`, so this build never writes it back stripped, and the catch-up and every push stop with the same
  "update the game" line. Likewise a page that plays fresh (its save failed to load, a newer version's save, or another tab took over)
  sends nothing to the cloud (`progression.syncHeld`), and a failed load forgets the sync base, so the next page load merges the cloud in.
  Builds from before the guard still drop the unknown ids when they re-save a local save (the log below).
- Builds before this change know neither key: they drop `format` and `changedAt` and push without them (a cloud save with no `format` counts as 0).
  They cannot be stopped; the gate protects every later bump.

## `changedAt`: when a choice last changed

`changedAt` (ms since 1970, 0 = never recorded) moves to now, never backwards, when one of these changes on a device and the save is written:
`equipped`, `area`, `petName`, `den.placed`, `mapMode`, `edition`, `wordSet`, `clanPick`, `clan`, `visitPrizePending`, `moon.stamp`, each cat's worn role and open quest (`catRoles[id].on`, `.quest`)
(the fields the merge's "the side that changed it, else the side saved later" rule decides). Opening the game, a load and an applied merge are not changes.
Sanitizer: a whole number from 1 Jan 2024 to five minutes ahead of now, else 0.

Merge: when **both** sides have a `changedAt`, a choice both sides changed goes to the later `changedAt` (a tie to this device). If either side has none
(an older save) the old rule stays: the cloud's `savedAt` against now. The merged save's `changedAt` is the larger of the two.
One exception: with **no sync base**, a device whose save never recorded a choice (`changedAt` 0) does not beat a cloud save that did
(the fresh save written after a lost one holds only defaults).

## Log of bumps

- 2 (2026-12-06): `customCats[].look.moreScars` (up to two more builder scars after `look.scar`). A new field inside a known key. An older build keeps showing `scar` and drops `moreScars` when it re-saves (accepted by the owner).
- 3 (2026-12-06): `garden` ({ seeds, beds }, the Secret Garden's seeds and four beds, `src/gardenseeds.js`). A new top-level key. An older build carries it through untouched (unknown keys ride along) and never reads it.
- 4 (2026-12-06): `catRoles` (role quests): per-cat role records; also `sleepingCats[].roles`; the old `catRole.pick` is folded into `catRoles` on load and merge. An older build stops pushing to a cloud save with format 4 and asks for an update. Owner-approved shape (role quests, `docs/superpowers/specs/2026-12-06-role-quests-design.md` section 6). Known and accepted: an older build (a tab left open across the deploy) reading a format-4 LOCAL save drops `sleepingCats[].roles` and shows a folded leader as her walk rank; the cloud path is gated. A `catRoles` record is about 100 bytes with a quest and deeds, so an older build's 4 kB carry-through limit for an unknown key is passed at roughly 40 cats with records.
- 5 (2026-12-07): `denWishes` (den cats' wishes and feasts: {granted, at, feasts}, `src/denwishes.js`): a new top-level key. An older build carries the unknown key through untouched, and the format gate stops it writing to the cloud over a newer save.
- 6 (2026-12-07): `monthly` ({ month, found }, `src/monthlysave.js`): the monthly errand's hunt (?monthly=1) so far: the month id and the ids of the hidden things already picked up, so a hunt for five things carries over between walks (it started afresh each walk before). A new top-level key; the merge is the union of finds for the same month, else the later month; the key clears when the piece is earned. It also covers the four secret-tunnel journal pages (`src/tunnelpairs.js`, behind ?tunnels=1) added at format 5: an older format-5 build drops those page ids when it re-saves and pushes them to the cloud; a build that knows format 6 is what stops that, because from here an older build sees a cloud save with format 6 and stops writing to it. An older build that reads a format-6 LOCAL save carries `monthly` through untouched (it never reads it) and drops the tunnel pages (known, accepted).
- 7 (2026-12-08): the den record grows (bigger den, room 1, the Playroom, `src/denrecord.js`, behind ?upstairs=1): `den.owned` may hold `room1` and six Playroom piece ids, `den.placed` may use the spots `p1-a` to `p1-f`, and `owned`'s cap rises from 32 to 64. No new top-level key (the key list of format 7 equals format 6's); the bump is for the new catalogue ids and the looser cap. The merge refunds a room or room piece both devices bought since the base. An older build drops the new ids and spots and caps `owned` at 32 when it re-saves a LOCAL save (known; owner approved the shape in principle, decision 1a, 2026-12-07); the format gate stops it writing over a format-7 cloud save.
- 8 (2026-12-08): the 2027 monthly accessory ids (`eggbonnet`, `petalcollar`, `shellcharm`, `fireflylantern`, `kitetail`, `acornsatchel`, `pumpkinhat`, `leafscarf`; `src/monthly.js`, behind ?monthly=1): catalogue ids an older build would not know. No new key (the key list of format 8 equals format 7's); the bump is for the new ids. An older build drops the ids when it re-saves a LOCAL save (known; owner approved in principle); the format gate stops it writing over a format-8 cloud save.
- 9 (2026-12-09): the holidays, taken once (owner approved in principle, 2026-12-09; designs `docs/superpowers/specs/2026-12-09-{harvest-moon,spring-bloom,summer-splash,valentine,moonlit-masquerade,ride-pack}-design.md`). The `holidays` record (bitmask) and the `holidayFinds` record (counter) accept `harvest<year>`, `spring<year>`, `summer<year>`, `valentine<year>` and `masquerade<year>` beside the winter, christmas and hanukkah keys (`SAVE_HOLIDAYS` in `src/foundwear/holidaywear.js`); `holidayFinds.spring<year>` holds the seed bed's `stage * 1000 + dayOfYear` (1000 to 3365; merge keeps the larger). The held catalogue ids (`HOLIDAY_WEAR_HELD`: five holidays' shop and earned pieces, plus the Ride pack's six: `pompomhat`, `skisash`, `longshiphat`, `furcollar`, `aviatorcap`, `cloudscarf`) are catalogue content an older build would not know. No new top-level key (the key list of format 9 equals format 8's). Nothing shows: no new holiday id is in `HOLIDAY_IDS`, so there is no window, shelf, decor, find or earning; a holiday's own build adds its id there. An older build drops the new keys and ids when it re-saves a LOCAL save (known; owner approved in principle); the format gate stops it writing over a format-9 cloud save. No "pack owned" flag: not approved. Format 9 also covers two story keepsakes that went in without a bump of their own, while the number was still 8: `shepherdsbell` (Shepherd’s Bell, the Farm's bonus episode) and `bloompin` (Moonflower Pin, the greenhouse's). A format-8 build from before an episode was deployed, if it re-saved before format 9 landed, dropped the id and took it off a cat wearing it; the cat's ownership is not lost for good, because a build that knows the id rebuilds it from the story record (`keeps` in `placeStories`), but it has to be put on again.
- 10 (2026-12-09): a new story record id, `snowville` (Pocket and the Snow, `src/placestory/snowville/`, behind ?pocket=1), in `STORY_PLACE_IDS` (`src/placestory/save.js`), and one new catalogue id, the keepsake `haresscarf` (a neck piece). No new top-level key (the key list of format 10 equals format 8's and 9's). Number 10 because the holidays took 9. An older build drops the `snowville` record and the scarf id when it re-saves a LOCAL save (known; owner approved this save change in principle, 2026-12-09); the format gate stops it writing over a format-10 cloud save.
- 11: never written by any build on `main`. It was held for the den style packs (#584), which later took 16 (see below). Its entry in `save-keys.json` is format 10's byte for byte, and the corpus has a `format-11.json` for it.
- 12 (2026-12-10): the `holidays` and `holidayFinds` records keep up to 256 keys (96 before; `HOLIDAYS_MAX` in `src/foundwear/holidaywear.js`, owner approved 2026-12-10), and over the cap the newest are kept (later year first, then the key later in the record; before, the first 96 were kept), also after a merge. No new top-level key (the key list of format 12 equals format 10's and 11's); the bump is for the looser cap. An older build trims to 96 when it re-saves a LOCAL save (known); the format gate stops it writing over a format-12 cloud save. Number 12 because 11 was held for the den packs (#584); they later took 16.
- 13 (2026-12-10): three place ids reserved before their worlds are on the map: `hollow`, `bonebrook`, `lakefen` (`src/reservedplaces.js`). New fields: `walks.<id>`; the ids are also accepted in `placeStories` (`STORY_PLACE_IDS`), `unlocked.areas` and `jobs.last`. No new top-level key (the key list of format 13 equals format 12's) and no per-world key: a world's story lives in `placeStories`. Shipped dark: no catalog row, map place or story. So `scripts/newworld.mjs --promote` needs no further bump; story keepsakes, journal pages and other catalogue ids still need their own. `area` (today's place) is kept only for a place in the catalog. An older build drops the new fields and ids when it re-saves a LOCAL save; the format gate stops it writing over a format-13 cloud save. (HQ's call under the owner's in-principle approval of new-world saves, 2026-12-09.) Number 13 because 11 was held for the den packs and 12 was taken.
- 14 (2026-12-10): the rest of the world build ladder's place ids, registered at once so a world's own build never bumps the number (owner, 2026-12-10: "Yes, all at once"): `lake`, `fen`, `venice`, `canal`, `skyreach`, `savanna`, `dunes`, `greatwall`, `terraces`, `paris`, `clockbend`, `canyon`, `hillpath`, `polder`, `fjord`, `sunreed`, `windisle` (`src/reservedplaces.js`, beside 13's three; Aurora Ice Bay is a wing of `snowville` and needs none). New fields: `walks.<id>` (0 in a fresh save). Every reserved id, 13's three too, is also accepted in `unlocked.areas`, `placeStories`, `jobs.last`, `race.area`, `gifts[].area` and a Winter Lights record. `area` (today's place) is still kept only for a place in the catalog. No new top-level key (the key list of format 14 equals format 13's). Shipped dark: no catalog row, map place, menu entry or switch. Story keepsakes, journal pages, finds, things to wear and the Fossil Gallery still need their own step. An older build drops the new fields and ids when it re-saves a LOCAL save (known); the format gate stops it writing over a format-14 cloud save. The den packs took 16.
- 15 (2026-12-14): a `seen` bit field inside every story record (`placeStories[place].seen`, 30 bits, bits only turn on, OR-ed across devices, written only when non-zero; the cut scenes' seen flags, `docs/superpowers/specs/2026-12-12-cutscenes-design.md` section 3.1), and the Venice S5 ids registered at once so a slice never bumps the number: `placeStories.venice` `keeps` bits 1 to 6 with six things to wear (`tideboots`, `goldmask`, `moonmask`, `foxmask`, `glassbell`, `bellribbon`; `PLACE_STORIES.venice.wear`), `flags` bits 4 to 7 and `time[0]`. No new top-level key (the key list of format 15 equals format 14's). An older build drops `seen` and the six ids when it re-saves a LOCAL save (known; owner approved this step, 2026-12-14); the format gate stops it writing over a format-15 cloud save. Nothing shows from the S5 ids until the Venice S5 slices (`?carnival=1`). A record holding only `seen` is kept but is not a story she has begun (`storyBegun` in `src/placestory/save.js`).
- 16 (2026-12-15, renumbered from 15 when merged with the Venice step): the den style packs (`src/denpacks.js`, behind ?denpacks=1): `den.owned` may hold 40 pack piece ids and 8 style paper and floor ids (cabin, sea, star, tea: `cab`, `sea`, `star`, `tea` plus the thing), `den.placed` may use the two reserved keys `style-wall` and `style-floor` (the paper and floor on, a style's `wall` and `floor` rows only), and `owned`'s cap rises from 64 to 128. No new top-level key: the key list of format 16 equals format 15's byte for byte; the bump is for the new ids, the two spots and the looser cap. The merge refunds a pack row both devices bought since the base. An older build drops the new ids and spots and caps `owned` at 64 when it re-saves a LOCAL save (known; owner approved the shape in principle, 2026-12-09); the format gate stops it writing over a format-16 cloud save.
- 17 (2026-12-16): two place ids reserved before their worlds are on the map: `redrock` (Long Shadow Flats, the red-rock desert, `docs/superpowers/specs/2026-12-10-red-rock-desert-design.md`) and `granite` (Granite Valley, the Yosemite-inspired world, `docs/superpowers/specs/2026-12-10-yosemite-design.md`). New fields: `walks.<id>` (0 in a fresh save). The ids are also accepted in `placeStories`, `unlocked.areas`, `jobs.last`, `race.area`, `gifts[].area` and a Winter Lights record, beside format 13's three and format 14's seventeen (all twenty-two in `RESERVED_PLACE_IDS`, `src/reservedplaces.js`). No new top-level key (the key list of format 17 equals format 16's byte for byte); the bump is for the new ids and the new `walks.<id>` entries they hold. Shipped dark: no catalog row, map place or story. An older build drops the new fields and ids when it re-saves a LOCAL save; the format gate stops it writing over a format-17 cloud save.

The Venice bit map (design `docs/superpowers/specs/2026-12-14-venice-s5-and-save-step-design.md`, A.1), all bits only turn on:

| Field | Bit | Name | Meaning |
|---|---|---|---|
| `keeps` | 0 | (exists) | the story told |
| `keeps` | 1 to 6 | `tideboots`, `goldmask`, `moonmask`, `foxmask`, `glassbell`, `bellribbon` | High-water Boots (feet), Gold, Moon and Fox Carnival Masks (face), Glass Bell (collar), Baffo's Bell-ribbon (neck) |
| `flags` | 0 to 3 | (exist) | `BAFFO_SEEN`, `CORD_DROPPED`, `GLASS_READY`, `BELL_RUNG` |
| `flags` | 4 to 7 | `BOARDS_HUNG`, `CARNIVAL_TOLD`, `KITTEN_MET`, `GLASS_MADE` | S5a to S5d |
| `time` | 0 | best run | the masked kitten's run, ms, smaller is better |
| `seen` | 0, 1 | `venice-open`, `venice-end` | the two cut scenes in `venice/scenes.js` |
