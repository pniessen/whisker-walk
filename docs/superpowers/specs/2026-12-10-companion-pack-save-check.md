# Companion Pack: can the pals ship without a save change? (check)

**For the owner, in one line: yes, if the pals are free, earned by walks you have already finished, and which pal is out is remembered on that device only. Pals bought with paws need a save step (format 11).**

Status: CHECK ONLY, 2026-12-10, against `origin/main` at `ed79f96cc`. No code, test or save change. It checks section 5 of `docs/superpowers/specs/2026-12-09-companion-pack-design.md` ("the design"). The design says "SAVE_FORMAT 8 to 9" (`:76`, `:112`); that is out of date. The format is 10 (`src/saveformat.js:10`), so the next one is **11**. The design's fifth pal, the kite, would no longer be "format 10" either (`:113`).

## What counts as a save change

- The save "grows" with a new top-level key, a new field inside one, or a new catalogue id an older build would not know (`src/saveformat.js:4-6`, `docs/save-format.md:10`).
- A new id with no new key is still a bump, and today's tests cannot see it (`docs/save-format.md:18`).
- The tidying is done by the **sanitizer**, `src/progsanitize.js`. `src/catmerge.js` is the two-device merge; its result goes through the same sanitizer (`src/catmerge.js:34`, `:14`).
- The sanitizer drops accessory ids it does not know (`src/progsanitize.js:483`, `:487`) and rebuilds `unlocked` and `equipped` from fixed fields, so an unknown field inside either is dropped (`src/progsanitize.js:567-568`).
- Only unknown **top-level** keys are carried through (`src/progsanitize.js:627`, `docs/save-format.md:28-31`).

## The three options

### (a) A pal as a catalogue accessory in an existing slot

The slots are `collar`, `head`, `face`, `neck`, `body`, `back`, `feet` (`src/outfits.js:19`, `src/ui/dressingroom.js:87`). The dressing room's own state is never saved and takes any slot name (`src/ui/dressingroomstate.js:1`, `:48-60`).

- **No new key: true.** `unlocked.accessories` holds ownership and `equipped.<slot>` holds the worn pal. The merge already unions the first (`src/catmerge.js:246`), picks the second by "the side that changed it" (`:249`) and refunds a double purchase (`:81`).
- **No new id: false.** `pal-*` would be four new accessory ids. The sanitizer keeps a worn id only if it is in the catalogue, owned and in that slot (`src/progsanitize.js:528-540`). The colony keeps only known ids too (`src/catmerge.js:326-327`).
- **An older build** drops the ids from owned and worn (`src/progsanitize.js:487`, `:537-539`) and from saved outfits (`src/outfits.js:32`). Paws spent on a dropped id are not refunded (`test/pricedids.test.js:1-4`).
- **Tests:** `save-keys.json` and `test/saveformat.test.js:36-42` would **not** fail (they compare top-level keys). The id fingerprint test in open PR #778 (`test/saveids.test.js` on branch `l6-save-fingerprint`, not on `main`) **would** fail, because it records the `accessories` set (`test/helpers/saveids.js` there).
- **It also fits badly.** No slot means "pal", so the pal takes the place of a backpack or a hat. A worn accessory is built onto the cat, not beside it, so the follower would need its own branch everywhere wear is drawn (for example `src/game/findcard.js:62-68`, `src/thumbnails.js:61-64`). Hagrid wears only head, face, neck and collar (`src/foundwear/rules.js:37`, `:126-129`). A priced pal could be traded away in a colony trade (`src/progcatalogue.js:513-516`). Saved outfits would include it (`src/outfits.js:30-33`), which the design does not want (`:64`).

### (b) A pal as a pure look: nothing new in the save

The follower is drawn on this device for this cat only, as the design already has it (`:41`). Two things have to come from somewhere:

- **Which pals she has:** worked out from `walks`, which every save already holds for these places (`src/progsanitize.js:141`), which a finished walk adds to (`src/progrecords.js:41`) and which the merge never loses (`src/catmerge.js:243`, `:52-55`). A suggested table, for the owner to change:

| Pal | She has it when | |
|---|---|---|
| Duckling | `walks.farm >= 1` | the farm's ducklings (`src/farmducklings.js:1-2`) |
| Hedgehog | `walks.neighborhood >= 1` | the first pal anyone gets |
| Firefly | `walks.park >= 1` | |
| Little crab | `walks.seaside >= 1` | the furthest of the four (`src/progcatalogue.js:435`) |

- **Which pal is out:** one device-only storage key, `whisker-walk-pal`, holding one of the four ids or nothing. It is not part of the save. It must be listed in `RESET_KEYS` (`src/savekeys.js:12-23`), which makes it per player on a shared device (`src/players.js:30`, `:104-122`) and cleared by a fresh cat; a test fails an unlisted key (`test/freshcat.keys.test.js:42-45`). The game already keeps small choices this way (`src/ui/dressingroomview.js:59`, `src/ui/denshopview.js:67`).

What this means:

- **No new key in the save and no new id in the save.** The four ids exist only in the code and in the device key.
- **An older build** neither reads nor changes the device key, and keeps `walks`. Nothing is lost.
- **Tests:** `save-keys.json`, `test/saveformat.test.js` and the PR #778 fingerprint would all stay as they are.
- **What it gives up:** (1) no paws price. A pal cannot be sold this way: paws leave the save (`src/progshop.js:165`) but the purchase would be recorded nowhere. (2) The **pick** does not follow the cat to another device (the pals themselves do, with `walks`). A child taps the pal again there. (3) Existing players get pals at once for walks already done.
- A pick that is never stored at all (chosen anew each visit) is also save-free, but a child would lose the pick on every reload. Not recommended.

### (c) The design's own `unlocked.companions` and `equipped.companion`

- **No new top-level key: true** (design `:68-74`). **Save-free: no.** It is two new fields and four new ids.
- **Today the sanitizer drops both fields** (`src/progsanitize.js:567-568`), and the merge builds `unlocked` from three lists only (`src/catmerge.js:244-248`). The build needs: the sanitizer lines, a merge line, and a `PAID` row for the refund (`src/catmerge.js:80-86`).
- **An older build** drops both fields.
- **Tests:** nothing fails by itself. `test/saveformat.test.js:36-42` and `test/savekeys.test.js:113-127` look at top-level keys (their sub-key loop covers numbers only, `test/savekeys.test.js:135-147`), and PR #778's helper does not read a new table unless someone adds it. The bump is entirely on the author (`docs/save-format.md:18`). The build must bring its own tests, and add `companions` to the PR #778 helper if that has merged.

## Verdict

| Option | Save-free? | Save step | What a child loses on an old build or another device |
|---|---|---|---|
| (a) accessory in an existing slot | **No** (new ids) | format **11** | old build: owned and worn pals, and paws paid, if it re-saves |
| (b) look + earned from `walks` + device-only pick | **Yes** | none | old build: nothing (it just shows no pal). Another device: only the pick |
| (c) `unlocked.companions` + `equipped.companion` | **No** (new fields and ids) | format **11** | old build: owned and worn pals, and paws paid, if it re-saves |

"If it re-saves" is narrower than the design says (`:78`). Since the save guard of 2026-12-09, a build that finds a higher format plays it in memory and never writes it back (`src/progbackups.js:147-149`, `docs/save-format.md:32-35`), and does not write over a newer cloud save (`:23-27`). Only builds from before the guard strip a local save (`:36`).

### If the owner wants a paws shop: trap-check wording for HQ

I found no written definition of "trap check" in the repository (the term appears at `docs/superpowers/specs/2026-12-09-paris-design.md:222`). Suggested wording, for option (c):

> **Trap check, format 11 (companions).** Format 11 is still free on `main` and in the other open PRs. `SAVE_FORMAT` is raised in the same PR that adds the ids. Entry "11" in `save-keys.json` is entry "10" byte for byte, and no older entry is edited. A format-10 build does not write over a format-11 save, in the cloud or on the device; a build from before 2026-12-09 drops `unlocked.companions` and `equipped.companion` if it re-saves a local save (known, to be accepted). The sanitizer keeps only the four ids, each once, and a worn pal only if owned. The merge unions ownership and refunds a pal bought on both devices. The cleaner, merge and refund each have a test, because no existing test sees these fields.

**Can it ride the next accessory batch?**

- Option (a): **yes**. They are accessory ids, which the owner has approved in principle, batched, one format number per PR (2026-12-08, as given in this job's brief; I did not find it written in `CLAUDE.md`, which records the general approved-in-principle rule at `:84`).
- Option (c): **not without the owner's yes.** New fields are not "accessory ids" (the design says the same, `:76`). With a yes, it can share number 11 only if its ids land in the **same PR** as the batch (`docs/save-format.md:12`); otherwise it takes the next number.
- I found no accessory batch queued for 11. I read open PR titles, not every diff.

## Recommendation: (b)

It ships all four pals with no save step, nothing to lose on an old device and no wait on the owner for the save. A pal is a small free reward for walks, which matches the design's rule that nothing random or time-limited is involved (`:9`). The design already lists "earned" instead of "bought" as an alternative (`:120`).

**The owner decides one thing:** free and earned (b), or 60 paws each in a shop (design `:62`, which needs the save step, and then (c) rather than (a)). Moving from (b) to (c) later is possible; the build that does it must keep pals already earned from `walks`, so that none is taken back.

**Ids (the design's four, `:70`):** `pal-duckling`, `pal-hedgehog`, `pal-firefly`, `pal-crab`. `pal-kite` stays a later slice.

## The first build slice, ready to queue (weight 2)

This is the design's slice 1 (`:110`). It is the same under every option, so it can be queued **before** the owner answers. (Weight 2 is my estimate; the design puts it at about 3 builder-days.)

> **Job: companion rig, behind `?companion=1`, duckling only. No save change, no shop, no picker.**
> Make `src/companion.js`: one merged mesh, `followStep` (stop 1.1, as `src/kitten.js:15-16`), no collider, idle, hop after the cat, wait at doors and shore, fade teleport past 12 m, `companionHidden(session)` for every case in design section 3. A dev override picks the pal for the walk; nothing is written to storage. Load it in the lazy walk chunk (`src/game/walkextras.js:1-8`) and wire it beside the kitten (`src/game/walkencounters.js:68-70`, `src/boot/walkframe.js:497`, `src/game/walkend.js:135`). Add the `features/editions.json` line, default off (design `:84`).
> **Done when:** tests cover the follow rule, never inside the stop distance, each hidden case, at most 200 triangles and 1 draw call; flat-trace fixtures byte-identical; `SAVE_FORMAT`, the sanitizer, the merge and `save-keys.json` untouched; start-up growth under 0.5 kB; all gates green; pictures of the duckling for the owner.

Then, under (b): slice 2, the other three looks (design `:111`, weight 2). Slice 3, the dressing-room "Pal" row (design `:64`), the `walks` table above and `whisker-walk-pal` in `RESET_KEYS`, then switch on (weight 2). No shop shelf and no format bump.
