# Songkran, a mid-April water-blessing new year (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no fixture, nothing under `src/` or `test/` changes. Players: two children (a young reader among them). Rules carried over from the winter spec (`2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold for cash.

**OWNER READ REQUIRED BEFORE ANY BUILD (D9).** Songkran is a real new year, kept by Thai families and, under other names, in Laos, Cambodia, Myanmar and elsewhere. A child who keeps it will notice a wrong detail. Every word and picture that touches it needs the owner's read, and ideally the read of a Thai speaker who keeps it. D9 lists who and what.

## Pictures (flat 2-D sketches, not 3-D renders)

Drawn by the throwaway page `tools/verify/songkran.html` (committed; the `.png` outputs under `tools/verify/songkran/` are gitignored, `.gitignore:76`). Committed copies are in `docs/superpowers/specs/img/songkran/`.

| Picture | Shows | Judge |
|---|---|---|
| `img/songkran/blessing.png` | The one verb: a small dipper pours a thin stream on her raised paw beside the silver bowl of floating jasmine and marigold. She wears the earned piece. | Is it gentle and plainly a blessing, not a splash fight? Does the garland read as flowers, not as dress? |
| `img/songkran/street.png` | The Neighborhood dressing: a bowl at each door, three sand mounds with paper flags, one puddle with rings, bunting. Rows are labelled as D5's data rows. | Is it calm, and does it look different from Spring Bloom's seed bed and Summer's lollies? |
| `img/songkran/park.png` | The Park pond with a drifting ring of flowers and cool splash rings; an inset shows reduced motion. | Do the flowers read as flowers on water? Is the still version still pleasant? |

## What exists today

- `src/holidays.js:15` `HOLIDAY_IDS`; `:55` `holidayWindow(id, y)` (`{from, to}` local midnight, `to` exclusive, `null` for an unknown id); `:80` `parseOverride` (accepts any listed id, so `?holiday=songkran` works once the id is listed); `:16` `SHELF_LEAD_DAYS`.
- `src/ui/holidayflair.js:16-25` `ownDay` and `pickHoliday`. The calendar plan's job C0 (`2026-12-10-holiday-calendar-design.md` D1) gives every id an own day and makes the Settings pick honour any id. Songkran needs only its row in that rule.
- `src/foundwear/holidaywear.js`: `earned(...)`, `HOLIDAY_WEAR_HELD`, `SAVE_HOLIDAYS`, `KEY_RE`. `src/foundwear/holidayapi.js` `earnHolidayPiece` is generic over the id. Existing neck piece `ticketgarland` (the Fair), so the new id must not say "garland" (D6).
- `src/world/park.js:54` `POND` (a 7 m circle at (-14, 2)); the water is `createWater` with `PARK_POND_LOOK`.
- `src/world/holidaydecor.js` is at the 800-line cap: new decor goes in a **new lazy module** (`docs/file-splitting.md`).
- Monthly events (`src/monthly.js:19`, behind `?monthly=1`): April's egg hunt in the **Farm** for the whole month.
- Start-up: `test/fixtures/startup-kb.json` (about 626 kB against the 720 kB ceiling).

## Decisions

### D1. What it is, and what it is not
Recommend **Songkran**, id `songkran`: a **blessing and spring-cleaning new year first, a water fight second**. In the real festival people clean the house, pour scented water gently over the hands of elders to ask their blessing, float flowers in bowls, and build mounds of sand at the temple. The splashing in the streets comes after, among neighbours. The game shows the first three and only a **cool, quiet** version of the fourth (rings and puddles; no thrown water, no hose, no water at faces, no one gets wet but the pond).

It is **not** Summer Splash (`2026-12-09-summer-splash-design.md`: a June week of ice lollies, sunglasses and play) and **not** Spring Bloom (`2026-12-09-spring-bloom-design.md`: 15 to 25 March, a seed that grows over three days, a crown, a shop). Differences are in D3.

### D2. The window: 11 to 17 April, fixed, no table
Songkran is fixed by the Thai solar calendar: **13 April** (Maha Songkran), **14** and **15**. Recommend a short week around it: **11 to 17 April inclusive** (`from` 11 Apr local midnight, `to` 18 Apr exclusive). **No shelf** (nothing is sold, D6, so no lead days matter), **no table** (nothing moves). Own day for the nearer-holiday rule: **13 April**. Code in one line: `if (id === 'songkran') return { from: at(y, 4, 11), to: at(y, 4, 18) };`. It recurs every year with no change; `holidayOn` already scans three years.

Why a week and not just 13 to 15: three weekdays are easy to miss (the festival days fall on a Tuesday to Thursday in 2027); a week always holds a weekend, and costs nothing.

**Clash check, computed 2026-12-10** by a throwaway node script over every designed fixed window (Valentine 11 to 17 Feb, Spring Bloom 15 to 25 Mar, Earth Day 18 to 26 Apr, Summer Splash 14 to 28 Jun, Cat Day about 5 to 11 Aug, Harvest Moon 22 Sep to 15 Nov, Masquerade 28 Oct to 3 Nov, Winter Lights 1 Dec to 6 Jan, Kwanzaa 26 Dec to 1 Jan). Moving feasts were read off their own specs' tables: Lunar New Year (late Jan to Feb), Holi (Feb to 25 Mar), Eid al-Fitr (Feb to Mar in 2027 to 2030; Eid al-Adha is not built), Diwali (Oct to Nov), Hanukkah (Dec).

| Year | 11 Apr is | Window | Holiday windows open that week |
|---|---|---|---|
| 2027 | Sun | Sun 11 to Sat 17 Apr | none |
| 2028 | Tue | Tue 11 to Mon 17 Apr | none |
| 2029 | Wed | Wed 11 to Tue 17 Apr | none |
| 2030 | Thu | Thu 11 to Wed 17 Apr | none |

Neighbours: Spring Bloom ends 25 March (17 days before), Earth Day opens **18 April, the day after Songkran closes** (a clean hand-over, no shared day; Earth Day's *shelf* is open from 11 April, which is a shop shelf only and has no home flair, so no clash). The April egg hunt in the Farm is a different place and errand (and only behind `?monthly=1`).

### D3. How it differs, in one table

| | Summer Splash | Spring Bloom | **Songkran** |
|---|---|---|---|
| Own day | 21 Jun | 20 Mar | **13 Apr** |
| What she does | find 3 ice lollies | plant a seed, visit on 3 days | **one pour, once** |
| Earned | Lolly Shades (face) | Blossom Crown (head) | **Jasmine Strand (neck)** |
| Shop / paws | 3 items | 3 items | **none, no paws** |
| Counter in the save | `holidayFinds` count | `holidayFinds` stage | **none** |
| Missed | nothing lost | nothing lost | nothing lost; comes round next April |

### D4. What she does: one verb, *pour*
In the Neighborhood a silver bowl of water with floating jasmine and marigold stands by a door (a hand-placed spot). She walks up and uses the existing near-and-press action once: a small dipper tips and a thin stream falls over **her own raised paw**, with a soft line ("A little water for luck. Happy Songkran!"). That is the whole errand. It is done **once per window year**, immediately earns the piece (D6), and afterwards the bowl simply stays, looks nice and can be visited again for the same line (no second reward). No counter, no timer, no stages, no "three days" (Spring Bloom), no hunt (Summer).

In the festival the water is poured on the hands of an elder; the cat pours on **her own paw** so that no figure, elder or monk has to be drawn (D7). Reachable on pad and TV with no skill.

### D5. The dressing, as data rows
Same weight rules as winter D17/D19: one merged geometry or `InstancedMesh` per kind per place, hand-placed, a seeded stream of its own, **no colliders**, no text, nothing to bump, a closed window builds nothing. In a **new lazy module** (not `holidaydecor.js`).

| Place | Kind | Count | What it is | Triangles | Draws |
|---|---|---|---|---|---|
| Neighborhood | `bowl` (the blessing bowl, D4) | 1 | silver bowl on a short stand, flowers floating | 120 | 1 |
| Neighborhood | `doorbowl` | 3 to 4, at doors | the same bowl, smaller, flowers only (no pour) | 4 x 70 | 1 (instanced) |
| Neighborhood | `mound` | 3 | sand hills with 2 or 3 small paper flags, off the path | 3 x 60 | 1 (instanced) |
| Neighborhood | `bunting` | 2 strings | blue, white, marigold and green flags between roofs | 160 | 1 |
| Neighborhood | `puddle` | 1 | a flat disc of water with 2 slow rings | 40 | 1 |
| Park | `ringflowers` | about 24 | jasmine and marigold flat discs drifting on the pond (inside `POND`'s radius, below the water's top) | 24 x 8 | 1 (instanced) |
| Park | `splashrings` | 3 | rings that open and fade on the pond, a few seconds apart | 3 x 24 | 1 |
| Park | `bankbowl` | 1 | a bowl on the bank by the pond, flowers only | 70 | 1 |

Palette: jasmine white, marigold, water blue, silver, soft green. Nothing is sold, nothing is a costume, and **no figure of any kind is drawn**. Other places: **none** (the Farm and Fair are tight, and "a short week" does not need more).

### D6. The earned piece: the Jasmine Strand
One piece, `prize: true`, price 0, never sold or traded: `earned('jasminestrand', 'neck', '🌼', 'songkran', 0, ...)`, **bit 0** of `holidays.songkran<year>`, kept for good, wearable all year. A short hanging loop of white jasmine buds on a green thread with one marigold. **Under 120 triangles, no text.**
- **Not "garland"** in the id or name: `ticketgarland` already exists (`src/foundwear/neck.js:29`), and the real garland (*phuang malai*) is offered in respectful settings; the cat wears **flowers**, not a ceremonial object.
- Slot `neck`, so it does not repeat Spring's `daisycollar` (collar), the May Petal Collar (collar) or Friendship Day's charm (collar). Silhouette: a hanging strand, not a ring.
- **Not** worn dress: no Thai traditional costume, no headdress, no sash, no robe, no temple or royal imagery, no Buddha image (D7).

### D7. What is NOT done, and why

| Not done | Why |
|---|---|
| any person, monk, elder or Buddha figure, or the bathing of a Buddha image | sacred; a child's game cannot show it correctly, and the cat's own paw does the job |
| any costume copying traditional or sacred dress (chut thai, sabai, robes, headdress) | dress-up in sacred or national dress is not a thing for a cat |
| a water fight: hoses, water guns, buckets thrown, water at faces, a wet-cat meter | the festival's heart is the blessing; thrown water is the part that can be unkind (and cats dislike it) |
| the white powder paste (*din sor pong*) | not needed; a mark on a face reads wrong on a cat |
| elephants as decoration | a cliché that is not part of the festival |
| a shop, paws, a discount, a "last chance" line | no money language near a blessing (winter D11) |
| a counter, streak, daily stage or timer | one act, nothing lost; also keeps the save unchanged (D10) |
| a temple building, an altar, any spirit house | sacred places are not scenery; the sand mounds are plain hills with paper flags and **no temple is named** |
| other countries' new years named or merged in | Songkran is the Thai name; a reader of Lao, Khmer or Burmese heritage may want their own page, and this design does not claim them (D9) |
| a southern-hemisphere variant | the date is a date, not a season (as Earth Day D2); the look is season-neutral |

### D8. Reduced motion, quality rungs, co-walk, accessibility
- **Reduced motion (the OS setting and the game's own):** flowers sit still on the pond, splash rings are drawn **once, steady** (no opening, no fading), the bunting does not sway, the pour is a still frame of the stream with the soft line shown, no ripple on the bowl. The inset in `park.png` shows it.
- **Quality rungs:** high rung as D5; low rung drops the `splashrings` and `puddle` motion to a flat disc and halves the pond flowers; the bowls, mounds and bunting stay (they are static).
- **Nothing flashes**, nothing is loud: the existing find chime only; no new sound.
- **Co-walk:** the host's clock decides the room's holiday (winter D7); the bowl is each player's own (a guest pours on their own paw and earns their own bit).
- **Accessibility:** every piece reads by shape as well as colour; VoiceOver names via `wear.jasminestrand.name`; the badge and strip are `aria-hidden`, the greeting is real text.

### D9. Who should check the wording
Before slice S2 is built, the owner reads every word and picture below and, **ideally, a Thai speaker who keeps Songkran** reads them too (the owner finds that person; nothing in this design assumes one exists). This is CLAUDE.md's privacy-or-legal-style wording rule in spirit: the owner is saying something to families about their festival.
1. The **name** "Songkran" (the Thai word, with the date 13 April) and the Settings row.
2. The **greeting** "Happy Songkran! A little water for luck." and the pour line "A little water for luck."; is "Happy Songkran" what a Thai family says? (a Thai speaker may prefer *Sawasdee Pi Mai*; this design uses **plain English only** and no Thai script, to avoid a wrong tone mark.)
3. **A cat pouring on her own paw** instead of on an elder's hands (D4), and whether that is respectful or silly.
4. **Sand mounds with paper flags** and whether it is right to show them without a temple (D5, D7).
5. **Jasmine, marigold and silver** as a Songkran look, and the Jasmine Strand as a piece.
6. The **window** (11 to 17 April) and calling a whole week "Songkran".
If the reader says no to any one of them, that item is dropped, not reworded around.

### D10. Save impact: none new
- **No new top-level key. No `holidayFinds` entry** (no counter). No new setting beyond the existing enum widening. The one earned bit rides in `holidays.songkran<year>` (bit 0, range 1, a valid mask under the existing `HOLIDAY_MASK`).
- It does need the **same shared line every holiday needs**: `songkran` named in `SAVE_HOLIDAYS` and `KEY_RE`, and the one catalogue id `jasminestrand` in `HOLIDAY_WEAR_HELD`. That is the calendar plan's **one format-10 step** (`2026-12-10-holiday-calendar-design.md` section 3), taken in a batch with the other holidays; with the owner's earlier approval in principle of holiday save steps, it merges after HQ's review. This design adds **a row to that step, not a step of its own**, and no sanitizer branch.
- The build slices S1 to S3 below are **looks only** until that step has landed; S4 (the earned bit) waits for it.

### D11. Tests (for the build jobs)
Window edges (10 Apr closed, 11 Apr open, 17 Apr open, 18 Apr closed, a leap year, 2027 to 2030, the year after); no shelf; the own day is 13 April; with Earth Day's shelf open `pickHoliday` still shows Songkran; `?holiday=songkran` pins it, `?holiday=off` clears it; one pour earns bit 0 once, a second pour changes nothing; the bit survives sanitize and merge (union); the Jasmine Strand fits the dressing room and is under the triangle cap; every decor spot in bounds, off colliders, clear of spawn and of the April egg spots; reduced motion builds the still variant; Settings `off` builds nothing; word-set parity (every line in both sets) and the banned-word scan (the winter list plus `fight, soak, drench, hose, bucket, gun, wet, monk, temple, buddha, spirit`); `features/editions.json` has its row; the frozen flat-trace fixtures stay byte-identical.

### D12. Cost
| Part | Start-up (gz) | Lazy (gz) | Triangles | Draws |
|---|---|---|---|---|
| id, window branch, `KEY_RE`, settings enum, one catalogue row and phrase (both word sets) | about +0.25 kB | 0 | 0 | 0 |
| flair colours, badge, greeting | +0.05 kB | about 0.4 kB | 0 | 0 |
| the Jasmine Strand mesh | 0 | about 0.5 kB | under 120 | 0 |
| Neighborhood dressing (D5) | 0 | about 1.8 kB | about 800 | 5 |
| Park dressing (D5) | 0 | about 1.2 kB | about 340 | 3 |
| pour glue | 0 | about 0.4 kB | 0 | 0 |
| **Total** | **about +0.3 kB** (under the job cap of 0.5 kB; the 720 kB ceiling is untouched) | **about 4.3 kB** | **about 1,260** | **at most 5 in a place** |

Re-measure at build (`npm run build && npm run headroom`); no baseline is raised. If start-up growth ever passes 0.5 kB, names move to the lazy chunk with an ids-only catalogue row.

### D13. `features/editions.json`
One new row, `holiday-songkran`, `kind: "feature"`, desc "Songkran week (11 to 17 Apr): water-blessing bowl, sand mounds, flowers on the pond, one Jasmine Strand", `switches: ["?holiday"]`, default "real calendar", status as the other holiday rows. `test/editions.test.js` fails without it.

## Build order (four finishable jobs, all behind the window and `?holiday=songkran`)

1. **S1: calendar and flair.** `songkran` in `HOLIDAY_IDS` (appended), the window branch, own day 13 April in the C0 rule, settings enum, greeting, strip, badge, header; window and override tests, `editions.json`. A look only; **needs the D9 read first for the words**.
2. **S2: the Neighborhood bowl, doors, mounds and bunting** (new lazy module), reduced-motion variant, a picture page for the owner.
3. **S3: the Park pond** (flowers, rings, bank bowl), quality rungs, budgets re-measured, flat-trace unchanged.
4. **S4: the pour and the Jasmine Strand.** The mesh, the one pour and its bit, both word sets; **waits for the shared format-10 step** (D10) to have landed. Owner picture review, then release.

## What the owner must decide
D2 the window (11 to 17 April, own day 13 April, no shelf); D4 a cat pouring on her own paw; D6 the Jasmine Strand as the one piece (neck, no paws); D7 the list of things not done; D9 **who reads the wording**, and whether to build at all before they have; D10 riding the shared save step. Everything else is a default.

## What the mock-up does not show
It is three flat 2-D sketches with the stand-in cat, not the game or the real cat model. It does not show the real Neighborhood or Park layout, real hand-placed spots, triangle counts, the quality rungs, the home screen strip, badge and Menu header, how the pour is animated or timed, the Jasmine Strand on the real cat or in the dressing room, the real water shader, or the words on screen. Looks to be judged only for tone, palette and what is included.
