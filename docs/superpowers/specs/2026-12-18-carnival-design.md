# Carnival Parade, a dress-up day for the cats in late winter (design)

Status: DESIGN ONLY, 2026-12-18. No code, no test, no baseline and **no save change** in this pull request. Players: two children. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold for cash.

The year has a hole between Valentine's (11 to 17 February, `2026-12-09-valentine-design.md`) and St Patrick's Lucky Week (14 to 20 March, `2026-12-10-st-patricks-design.md`). The days before Lent fall in it every year, and the same few days are kept in many places: Mardi Gras, Fastnacht and the German street carnivals, the Venetian carnival, Brazilian and Caribbean carnival. This design is **one short parade, in daylight, in the Market Square**: cats and villagers in paper hats and streamers, a drum, confetti, and a free paper parade hat for her cat that lasts as long as the days do.

Sister specs it leans on: Moonlit Masquerade (`2026-12-09-moonlit-masquerade-design.md`, the dress-up holiday that exists), Lunar New Year (`2026-12-09-lunar-new-year-design.md`, the other moving-day holiday), the year view (`2026-12-10-holiday-calendar-design.md`) and the one ordering rule (`2026-12-10-holiday-day-rules-design.md`).

Pictures (sketches, **not the game's code**): `tools/verify/carnival-design-pics/out/` (gitignored, `.gitignore:92`; the throwaway pages are beside it and are not committed): `market-before-after-{1280x800,390x844}.png` (the Market square today, left, and the sketched parade, right), `cat-in-paper-hat-{1280x800,390x844}.png`, `settings-pick-{1280x800,390x844}.png`. The first two are real three.js renders of the real Market square with sketch props added by a throwaway page (`verify-market.html`'s own build plus `sketch.js`); the Settings one is a flat page in the game's own stylesheet.

## What exists today (read before writing; every line checked on this branch)

- Calendar: `src/holidays.js:15` `HOLIDAY_IDS` is `winter, christmas, hanukkah` only (Valentine, Masquerade and the rest are designed or held, not wired). `:74` `OWN_DAY_FIXED`, `:79` `OWN_DAY_MOVING` (one row, `hanukkah: (y) => hanukkahFirstNight(y).slice(1)`: a function from the year to `[month, day]`), `:82` `holidayOwnDay`, `:88` `hanukkahFirstNight`. A window is `[from, to)` in local midnight (`holidayWindow`, `holidayOn` scans `y-1, y, y+1`); a year outside 2000 to 2099 is closed (`keepable`).
- **The "latent bug every new id walks into"** (`2026-12-10-holiday-calendar-design.md:72`: an id with no own day fell through to Hanukkah's first night) is closed in this tree: `holidayOwnDay` returns `null` for an id with no row and `pickHoliday` then ranks it last (`src/ui/holidayflair.js:28`, `Infinity`). So a new id **must add its row** to `OWN_DAY_FIXED` or `OWN_DAY_MOVING`, or it never wins a shared day. Slice C1 does, and tests it.
- Home flair: `src/ui/holidayflair.js:16` `LIVE` calendar, `:23` `pickHoliday` (nearest own day, tie to the earlier start). Settings: `src/settings.js:66` `HOLIDAY_DECOR = ['auto', ...HOLIDAY_IDS (no winter), 'off']` follows the id list; `src/ui/homesettingsview.js:93` to `:94` builds the "Holiday decorations" row from it with the label `v[0].toUpperCase() + v.slice(1)`, so **a new id appears in that row as "Carnival" with no settings code** (the picture `settings-pick-*.png`).
- Decor: `src/world/holidaydecor.js:39` `DECOR_PLACES` (`neighborhood, house, market, farm, park, snowville`). Light the Lights rules: `src/holidaylights.js:1` (pure spark counting for Winter Lights only).
- The Market: `src/world/market.js:27` (striped awnings, "bunting across the square"), `:241` the flutter in the flags, `:330` `drawBunting`; `src/world/marketplan.js:67` `FOUNTAIN` (centre of the square, r 3.2), `:80` `MAST_TOP`, `:84` `buntingPoint`. The square's life (`src/marketlive.js:15`, `:175` holds still under `reducedMotion`) already has people (`marketlivepeople.js`), cats (`marketlivecats.js`) and a show module (`marketliveshow.js`). The Market is near its chunk limit (the Lunar spec says about 75 of 100 kB gz, to be re-read at build).
- Wear: Masquerade's catalogue rows are in `src/foundwear/holidaywear.js:78` (held; `masquerade` is in the save's name list at `:122`, not in `HOLIDAY_IDS`). **Their hat and mask meshes are not built** (`grep plumehat src/cat` finds nothing), so "Masquerade's hat builder" is a design (D6 there), not code. A Wizard Hat exists at `src/progcatalogue.js:306`.
- Save: `SAVE_FORMAT = 17` (`src/saveformat.js:10`). Editions: `features/editions.json:108` `weather-time` (names `?holiday` and `holidayDecor`), `:109` `holiday-newyear` (a no-save moment with its own line, the pattern to copy).

## Decisions (each one line; answer yes or change it)

### D1. What it is
**Carnival Parade**, a calendar holiday id `carnival`, six days: a **parade in the Market Square** (three paper-hatted cats and four villagers walk a slow loop round the fountain behind a drum), **confetti** on the cobbles, **paper bunting and streamers** in the Market and the Neighborhood, and **one free paper parade hat** her cat wears for the days it is open. Nothing is earned, bought or kept; nothing is a chore.

### D2. The window moves with Easter: a moving-day row, computed from an Easter function
Carnival is **Fat Thursday to Shrove Tuesday, six days**, the days before Ash Wednesday (Lent). Western Easter Sunday is computed by the standard Gregorian algorithm (Meeus/Jones/Butcher, integer arithmetic only), and:

- Shrove Tuesday = Easter Sunday **minus 47 days** (the own day, the peak of Carnival).
- Window `from` = Easter **minus 52 days** (Fat Thursday), local midnight; `to` (exclusive) = Easter **minus 46 days** (Ash Wednesday, never inside the window). Rolled by `at(y, m, d - n)` exactly as `holidayWindow` already rolls Hanukkah's `+9`.

The function (about 8 lines, pure, no `Date`, no `Intl`):

```
a = y % 19;  b = floor(y / 100);  c = y % 100;
d = floor(b / 4);  e = b % 4;  f = floor((b + 8) / 25);  g = floor((b - f + 1) / 3);
h = (19a + b - d - g + 15) % 30;  i = floor(c / 4);  k = c % 4;
l = (32 + 2e + 2i - h - k) % 7;  m = floor((a + 11h + 22l) / 451);
month = floor((h + l - 7m + 114) / 31);  day = ((h + l - 7m + 114) % 31) + 1;   // Easter Sunday
```

**Worked and checked** (a throwaway node run of exactly this formula, 2026-12-18, not committed; the builder's test must hold the same rows):

| Year | Easter Sunday | Shrove Tuesday (own day) | Window (first to last day) | `to` (exclusive) |
|---|---|---|---|---|
| 2026 | 5 Apr | Tue 17 Feb | Thu 12 Feb to Tue 17 Feb | 18 Feb |
| **2027** | **28 Mar** | **Tue 9 Feb** | **Thu 4 Feb to Tue 9 Feb** | **10 Feb** |
| **2028** | **16 Apr** | **Tue 29 Feb** (a leap year) | **Thu 24 Feb to Tue 29 Feb** | **1 Mar** |
| 2029 | 1 Apr | Tue 13 Feb | Thu 8 Feb to Tue 13 Feb | 14 Feb |
| 2030 | 21 Apr | Tue 5 Mar | Thu 28 Feb to Tue 5 Mar | 6 Mar |

**Range, 2000 to 2099** (the only years the save keeps, `keepable`): Shrove Tuesday runs from **5 Feb (2008)** to **9 Mar (2038)**, so the window can start no earlier than 31 Jan and end no later than 9 Mar. It never touches Lucky Week (14 March): the latest end is five days before it (zero overlapping years in 2000 to 2099). It overlaps Valentine's 11 to 17 Feb in **39 of those 100 years**, and Lantern Season (22 Jan to 5 Mar) in many.

**How this shares one approach with Lunar New Year.** Both are `OWN_DAY_MOVING` rows (a function from the year to `[month, day]`) plus one `holidayWindow` branch; Hanukkah and Lunar read **a table** because the Hebrew and Chinese calendars are not worth shipping code for and `Intl` differs by device (Lunar D2). Easter is the opposite case: **pure integer arithmetic, exact for every Gregorian year, identical on every device and offline**. So Carnival computes and keeps **no table**, and no "table must reach `TABLE_YEARS_AHEAD`" test is needed (the test instead pins the five rows above and the 2000 to 2099 range). New helper: `shroveTuesday(y)` returns `[y, m, d]` (as `hanukkahFirstNight` does); the row is `carnival: (y) => shroveTuesday(y).slice(1)`.

**Fallback:** the arithmetic cannot fail for an integer year, so the fallback is for a bad input only (a non-integer year from a corrupt clock): one fixed window, **18 to 23 February** (six days, near the middle of the possible range, clear of Valentine's last day and of Lent), **with no own day** (day-rules 1.2: a guessed window must never outrank a real day). A test passes `NaN`.

**Eastern Orthodox** keeps Lent by the Julian-based Easter, and its Maslenitsa and "Clean Monday" fall on other dates. This design follows the **Western** date and **says so** in the Settings help line (D15); an Orthodox date would be its own id and its own design.

### D3. A separate id, not a variant of Masquerade
`carnival` is its own id: its own window, Settings choice and opt-out, and **no save key at all** (D12). It shares **nothing** with `masquerade` (28 Oct to 3 Nov) in dates; a family can keep one and turn off the other.

### D4. How it differs from Moonlit Masquerade (so it is not the same day twice)
| | Moonlit Masquerade | Carnival Parade |
|---|---|---|
| When | 28 Oct to 3 Nov, fixed | the six days before Lent, **moves** with Easter |
| Light | **dusk**, lanterns glowing | **full daylight**, bright; never forced to night |
| What you wear | masks, capes, a coat (bought) plus one earned mask, **kept** | **one paper hat, free, not kept**, gone when the days end |
| The thing to do | the Knock-Knock Round, five doors, a counter | **walk with the parade**; no counter, nothing to finish |
| Place | Neighborhood doors, the Park path | **the Market Square** (and bunting on the Neighborhood street) |
| Shop | five pieces on a shelf | **none** |
| Save | a bit in `holidays.masquerade<year>` plus ids and a bump | **none** |
| Mood | a masked ball: plum, silver, lanterns | a street party: bright paper, a drum, confetti |

**What Carnival is NOT:** **no masks at all** (an eye mask is Masquerade's; Carnival's hat is open-faced and nothing covers a face, hers or a villager's), **no night and no dusk glow**, no lanterns, no scary or "grotesque" figure (some carnivals have big-head and monster characters: none here), no floats with figures on them, no fire, no loud bang, no food or drink, no sweets thrown, no cat "queen" or "king" title, no contest. Colours: paper red, yellow, teal, violet, pink, blue on cream; never black.

### D5. The parade (the one thing to do)
In the window, the Market's life (`src/marketlive.js`, the same module that runs the stallholders) adds a **parade**: a drum on a stand at the fountain's east side (a villager drums two soft taps, then rests, the same beat all day), three **ambient parade cats** (not strays, not catchable, never fight or hide; two tabby, one calico) and **four villagers from the existing people kit** (`src/people/index.js`, no new body) walking one loop **round the fountain, clockwise, at a stroll**, each with a paper hat and a streamer in one hand. The loop is fixed data (about 12 points); each figure's place on it comes from the **clock and the day number**, so every device agrees and nothing is stored. She can **join**: any time her cat is within 2 m of the line of walkers, the nearest parade cat **slows to her pace** and a few confetti pieces **pop** at her (one soft tap, existing sound; see D9). She can ignore the parade, walk off, or stand in it: nothing happens either way, nothing blocks her, and no figure ever looms or chases.

### D6. The free parade hat: a window-only prop, not an accessory
**Default: no save.** The hat is a **prop drawn on her cat's head** while the window is open and the Settings choice is not Off: a paper cone, a band and two short streamers (about 110 triangles, the picture `cat-in-paper-hat-*.png`). It is **not** a catalogue accessory, **not** in the wardrobe or dressing room, **not** in `HOLIDAY_WEAR`, and has **no id**, so no sanitizer, no `KEY_RE`, no `SAVE_FORMAT` bump and no migration ever sees it. It appears on the first frame of a walk in the window (nothing to press, nothing to unlock) on **every cat of hers in the walk** and on a **co-walk partner's cat** by the host's clock. The hat's colour pair comes from the cat's **seeded index** (six pairs), so a cat keeps its colours all week and nothing is stored. **If a head piece is already worn**, the paper hat is **not drawn** (it never stacks, and never covers what she chose); the streamers stay on the collar side as two short ribbons, so the cat still joins in. When the window closes, the hat is simply not drawn: nothing was owned, nothing is lost, and "Back again at Carnival" is the one closed-window line.

**If the owner wants the hat kept for good** (a real `paradehat` accessory, wearable all year, earned by walking with the parade once): that is a new accessory id, which is a **save-format bump** and part of **HQ's batch** (`CLAUDE.md`, "Pull requests and merging", item 1), **never in this pull request or in slices C1 to C3**. It is **owner decision O1** below; the no-save version is the default and is complete without it.

### D7. Bunting, streamers and confetti (the decor)
Two places only, behind the window, merged geometry, no colliders, no text, a seeded stream of its own, nothing built outside the window:
- **Market Square:** the existing bunting (`market.js:330`) stays and **a second string of paper flags** in the carnival colours is added over the parade's loop (the sketch's three strings are the upper bound; the build adds **one**, reusing `buntingPoint`, `marketplan.js:84`), plus **confetti lying on the cobbles** (one instanced mesh, about 150 pieces, a flat decal-like quad each) and a few **paper streamers** on two stall poles.
- **Neighborhood:** one string of flags across the street and streamers on two doors (the Valentine and Lunar bunting pieces, in these colours, **one place can show both** if windows overlap).
Not in: the Farm, the Fairground (full), the Park, the House, Snowville, the Treehouse.

### D8. Confetti, kindly
Confetti is **paper**, large (about 9 cm), a **soft pop** when the parade cat meets her and **a slow fall** of about 40 pieces over three seconds that **land and stay** on the cobbles, and a **sweep** at the next dawn (the pieces on the ground are a fixed seeded set, not a growing pile). Nothing is flicked into the camera, nothing flashes, and no piece is smaller than a thumbnail on a phone.

### D9. Sound
**Existing sounds only** (owner, 2026-12-14): the drum beat and the pop reuse the game's existing soft-tap sound; if none sits well, the parade is **silent** (the drummer's arm still moves). No new sound asset, no horn or whistle, no crowd noise. The Settings sound choices apply.

### D10. Reduced motion
`reducedMotion` (`src/settings.js:106`, and the prefers-reduced-motion media rule) turns the parade into a **still scene**: the walkers stand in their loop as a line of figures, the drummer holds the sticks up, the streamers hang, confetti is already on the cobbles, no pop and no fall, and the join step does nothing (the cat's hat still shows). The bunting does not flutter (`market.js:241` already honours this). Low rung: fewer confetti pieces (a quarter) and no streamer tubes (flat ribbons); the `bare` rung builds no decor and no parade, the hat still shows.

### D11. Home flair and greeting
Greeting (the same line in both word sets): **"Carnival! Join the parade in the Market."** Strip in the carnival colours (steady, no flicker), a paper-hat badge (`aria-hidden`), a header tint in warm teal to gold with white text above 4.5:1 (measured at build). The nearer-holiday rule applies as for every id (D13).

### D12. Save: none
Stated up front and in its own section, **"Save (none)"**, below.

### D13. When another holiday is open at the same time
Follow the one rule in `2026-12-10-holiday-day-rules-design.md` (section 1.1). Carnival is added to its table (section 1.2) as a **named day**: **own day = Shrove Tuesday, no kept days** (rank 3 on that day, rank 4 on the five days before it). Consequences, with the real dates: a family's own observance on its own day (Lantern Season, Eid, Nowruz when the table gives them) outranks Carnival; **Valentine's and Carnival** are both named days, so on a shared day the nearer own day wins and a tie takes turns (the rule's own tie-break); **St Patrick's never overlaps**. Decor: the first two entries that dress that place (so the Market can show Carnival with Lantern Season's bunting). Finds: Carnival has **none**, so it never uses the cap of two. **This is a one-row addition to the day-rules table** for the slice C1 builder; the day-rules document is not edited here.

### D14. Co-walk
The host's clock decides the room's holiday; the parade's loop and the hat colours come from the room seed and the day number, so both devices agree; each cat of both players wears the paper hat for the days the host's window is open; a guest outside the window still sees the host's parade and hat and keeps nothing (there is nothing to keep).

### D15. Settings and the opt-out
The existing **Holiday decorations** row gains **Carnival** with no code beyond the id (`settings.js:66`, `homesettingsview.js:94`). **Off** hides every holiday's decor and the hat. For a family who keeps other days but not this one: **one new On/Off row, "Parade hat", default On**, stored as one boolean `paradeHat` in the settings object (its own local key, `src/settings.js:8`, clamped on read as every other setting is; an older build ignores the unknown key). The settings key is **per device and not part of the saved game** (`src/savekeys.js:30`, "all per device", in `KEPT_KEYS`), so the boolean is not a save change; slice C2 re-checks that when it adds it, and if it ever turned out to be mirrored into the cloud save, the row is dropped (Off on "Holiday decorations" is then the only opt-out, which still hides the hat). Off: no hat is drawn on any cat of hers; the parade and the decor still show. A one-line help under the row says the dates follow Western Easter.

### D16. Accessibility
No flashing; the drum beat and pop are the only sounds and each is also **visible** (the drummer's arm, the confetti pop); every figure readable by shape and not only colour (a cone hat is a cone hat in any palette); the parade reachable on **pad and TV** (flat ground, no jumping, nothing to press); VoiceOver for the Settings row and the greeting; no timer, no streak, no missed-day message.

### D17. Word sets (`src/wordset.js`)
About five plain lines (greeting, closed-window line, Settings label and help, the badge label) as a `clanphrases.js` entry **and** an everyday-set entry, brought by the lazy flair chunk. Plain words in both sets (a street party is not a series word). Banned-word scan on every child-visible string: the winter list (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) **plus** `mask, masked, devil, demon, monster, queen, king, drunk, beer, wine, party hard, tribal, exotic, native`.

## What a child sees

1. **On the home screen** during the days: a steady strip of paper colours and the line "Carnival! Join the parade in the Market." The Settings pick is the "Holiday decorations" row, with a "Parade hat" On/Off under it.
2. **On any walk** in the days: her cat wears a small paper hat with two streamers (a colour pair of its own), even before the Market. The Neighborhood has one string of flags and two streamers on doors.
3. **In the Market Square:** a string of paper flags over the square, confetti lying on the cobbles, a red drum on a stand by the fountain, three cats and four people in paper hats strolling a slow circle round the fountain. When she walks close, the nearest cat slows to her pace, confetti pops softly and drifts down, and the drum beats. She can walk beside them, stand and watch, or leave. Nothing is asked of her.
4. **When the days end:** the hat and the flags are gone the next morning and the home line says "Back again at Carnival". Nothing was taken from her, because she did not own it.

(The pictures show items 2 and 3: `market-before-after-*.png` and `cat-in-paper-hat-*.png`. The people in the sketch are plain figures; the build uses the game's own people kit.)

## Reuse and cost

**Reused unchanged:** `holidayWindow` / `holidayOn` / `holidayOwnDay` (`holidays.js`), `pickHoliday` and the lazy flair (`holidayflair.js`, `homebase.js`), the Settings enum (`settings.js:66`), the Market's life modules and the people kit, the Market's bunting geometry (`buntingPoint`), `decorSet` and the `holidaydecor` lazy chunk, the word-set tables, the existing soft-tap sound.
**Not reused:** `src/holidaylights.js` (Light the Lights' spark counting is a winter chore system; Carnival has no counting). Its **shape** (a pure module with no THREE and no DOM) is the pattern for the one new pure module (`src/carnival.js`: the Easter function, the window, the parade path points).
**Masquerade's hat builder:** the Parade Plume Hat and mask meshes are **designed, not built**. This design therefore does **not depend on them**. If the Masquerade mesh job lands first, Carnival's paper hat should call the same small "head piece" attach helper it adds (the cone is built in the same place on the head: `HEAD.POS = [0, 0.70, -0.40]`, `src/cat/torso.js:88`); if Carnival lands first, slice C2 writes that helper and Masquerade reuses it. Whoever lands second says so in the commit.
**New:** the Easter function and window row; the paper-hat mesh and its six colour pairs; the parade (loop data, one drum mesh, ambient cat and people placement); one flag string and one confetti instanced mesh; five word lines.

Cost against the **720 kB start-up ceiling** (`test/fixtures/startup-kb.json`, re-read at build; the ceiling is not for raising). Figures are **estimates (est.)** to be measured by each slice:

| Part | Start-up (gz) | Lazy (gz) | Triangles | Draws |
|---|---|---|---|---|
| id, Easter function, window branch, `OWN_DAY_MOVING` row, `paradeHat` boolean | +0.2 kB (est.) | none | 0 | 0 |
| word lines (both sets) | +0.1 kB (est.) | none | 0 | 0 |
| paper hat (6 colour pairs, one mesh) | 0 | about 0.6 kB | about 110 on the cat | 0 |
| flair (strip, badge, tint, greeting) | 0 | about 0.5 kB | 0 | 0 |
| Market: parade loop, drum, flag string, confetti | 0 | about 2.2 kB | about 900 (the figures are the existing kit) | up to 3 |
| Neighborhood: one flag string, two streamers | 0 | about 0.5 kB | about 250 | 1 |
| **Total** | **about +0.3 kB** (under the 0.5 kB per job allowance) | **about 3.8 kB** | | |

If a slice overshoots 0.5 kB the lever is the winter plan's: keep only the id and the row in start-up and move the name text to the lazy chunk. The Market is the tight place: its triangle and draw rows (`scripts/buildjson.mjs`, the per-area budgets) are re-measured after C3 and **never raised**; if the parade does not fit, the figures are cut to two cats and two villagers before any budget moves. Neither the Fairground nor any full place is touched.

## Cultural care

Carnival is a **Christian-calendar** season (the days before Lent) with many separate living traditions: German and Swiss Fastnacht and Fasching, the carnival of Venice, Mardi Gras in Louisiana and in France, the Rhineland street carnivals, Brazilian carnival, and the Caribbean carnivals of Trinidad and elsewhere, the last two rooted in African diaspora, Indigenous and Caribbean peoples' history. Some of these are sacred, some are proud local identity, some began as resistance. A game for a young reader should **tell it with respect and keep it small**:

- **Say what it is, plainly and briefly:** "the days before Lent, kept in many places with a parade". **No claims** about what a custom "means", where it "comes from", or what people "believe"; no lesson; the game does not pose as an authority.
- **No costume of a people, ever:** no feather headdress, no "native", "tribal", "African", "Caribbean", "geisha", "gypsy", "sombrero" or any national dress, no face paint or colour, no skin-tone costume, no mask. The paper cone hat is a **generic party hat**, the same on every cat and villager, and carries no national marker.
- **No stereotype figures:** no big-feathered dancer, no "samba" figure, no steelpan band, no King Cake baby or Mardi Gras Indian, no "queen of carnival" crown. Real traditions have real performers; a cartoon cat in their clothes is the thing to avoid. The one instrument is a **plain drum**, which every street parade has.
- **Beads and throws:** none (Mardi Gras beads are a specific custom; confetti is the only thing in the air).
- **Drink, flesh and "Fat" words:** no food, no drink; **"Fat Thursday" and "Shrove Tuesday" are not on screen** (only "Carnival" is); no body-shaped or "fat" jokes.
- **No "exotic" or "Brazilian-style" labels**; the game names no country at all.
- **Respect for who keeps Lent:** nothing says the days are "the last party before something bad"; the closed-window line is the same warm line as every other holiday. The window **ends the day before Ash Wednesday** (never inside it) so the game never plays a street party over a day some families keep quietly.
- **Who should read it:** the owner reads every child-visible line and the first pictures before C3 ships; ideally one person who keeps carnival (a friend or family member, or a children's-book editor) reads the five word lines and the pictures, and **their changes win over this document**, as in the Lunar spec (D12 there). The first build (C1, C2) carries no words and shows nothing a family could object to.
- **No sounds** of a real song or rhythm named after a tradition; the beat is one plain two-tap.

## Save (none)

**This design needs no save change.** The hat is a **window-only prop** (D6): no accessory id, no catalogue row, not in `HOLIDAY_WEAR`, not in the wardrobe or an outfit, not in `holidays.*` or `holidayFinds.*`, and so **no `KEY_RE` widening, no sanitizer branch, no `SAVE_FORMAT` bump** (it stays 17, `src/saveformat.js:10`) and no `test/fixtures/save-keys.json` change. There are no finds, no earned bit, no counter, no paws earned or spent. The only new stored value is the `paradeHat` **setting**, which lives in the settings object and not in the saved game. **No live Supabase change.** The frozen flat-trace fixtures are untouched (no walking rule changes: the parade is drawn, never a collider and never part of the walk's simulation).

**If, and only if, the owner decides (O1) that the paper hat should be kept:** a new accessory `paradehat` (head slot, free, earned once by joining the parade) is a catalogue id an older build would not know, so under `docs/save-format.md` it needs a `SAVE_FORMAT` bump **taken in HQ's accessory batch** (with `KEY_RE`, if an earned bit is wanted, one `carnival` alternative). It is **not designed further here, not in this pull request, and not in any slice below**; the no-save version is complete without it.

## Switch and edition line

The pin is **`?holiday=carnival`** (`parseOverride` accepts any id in `HOLIDAY_IDS`); `?holiday=off` still turns every holiday off, and the Settings row picks it by name. No new `?switch`, no `&day=` companion (the window is six days; `?holiday=carnival` pins them all, and Shrove Tuesday has no different look).

**Edition line** (`test/editions.test.js` fails without it), in `features/editions.json` beside `holiday-newyear` (`:109`) and extending the `weather-time` note at `:108` with "Carnival (`?holiday=carnival`)":

```
{"id":"holiday-carnival","kind":"feature","desc":"Carnival Parade (Fat Thursday to Shrove Tuesday, six days, follows Western Easter): a parade in the Market Square, paper bunting and confetti, a free paper hat that is not saved","switches":["?holiday"],"default":"real calendar; off with Holiday decorations Off or Parade hat Off","settings":["holidayDecor","paradeHat"],"status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not built (no holiday ids in the Swift calendar); the builder checks"}
```

(The status cells copy `holiday-newyear`'s; the builder confirms them against the editions file when it adds the line. The file has no such line today, so this pull request adds none.)

## Build order (four slices, one builder job each, all behind the window and `?holiday=carnival`)

Each slice leaves the game releasable (a closed window builds nothing) and **needs no save approval** (nothing here changes the save).

1. **C1: the calendar and the Easter function.** `src/carnival.js` (pure: `easterSunday`, `shroveTuesday`, the window, the six fallback days), `carnival` appended to `HOLIDAY_IDS`, one `holidayWindow` branch, the `OWN_DAY_MOVING` row, the `editions.json` line, the Settings enum picks it up on its own. Tests: the five rows of D2 (2026 to 2030, 2027 and 2028 named), the range over 2000 to 2099 (5 Feb to 9 Mar, never touching 14 Mar), edges (eve closed, Fat Thursday open, Shrove Tuesday open, Ash Wednesday closed), `NaN` falls back, the override pins it, `holidayOwnDay('carnival', y)` is Shrove Tuesday, the nearer-holiday ordering with Valentine's, and the day-rules table row (D13). No visible change.
2. **C2: flair and the hat.** The greeting, strip, badge and tint (lazy flair), the `paradeHat` setting and row, the paper-hat mesh on every cat of hers, six colour pairs by seeded index, the skip when a head piece is worn, the reduced-motion and `bare` rules, the five word lines (to the owner's read first), pictures at 1280x800 and 390x844 for the owner. Start-up under 0.5 kB.
3. **C3: the parade.** The Market parade (loop data, drum, ambient cats and villagers from the existing kit, the join), the flag string and confetti, the Neighborhood string, reduced-motion still scene, co-walk agreement, the Market's budget rows re-measured, the existing soft sound or none, pictures and a short film for the owner.
4. **C4: the release pass.** Both decor places on the lowest rung (iPad smoke), the closed-window line, the banned-word and banned-shape scans, overlap days with Valentine's and Lantern Season checked in pictures, flat-trace unchanged, a person who keeps carnival has read the words, the owner's picture review. Nothing here adds a save key; if O1 is "keep the hat", it goes to HQ's batch, not to this slice.

## Not in scope

A kept hat or any accessory id (O1, HQ's batch), a shop, masks, night, lanterns, floats, fire, food, beads, a king or queen, any named country or tradition's costume, Orthodox dates (its own id), a new place or world, the Fairground, a save change, redeem codes, real money, any new sound asset, privacy or legal wording.

## What the owner must decide

- **O1. Keep the hat or not.** Default: **no, a window-only prop** (D6, no save). Saying yes sends one accessory id to HQ's batch (a format bump, taken with the others); this design does not do it.
- **O2. The window:** six days, Fat Thursday to Shrove Tuesday, following **Western** Easter (D2), ending before Ash Wednesday; and that it overlaps Valentine's in about four years in ten.
- **O3. The rank:** a named day with Shrove Tuesday as its own day (D13), a one-row addition to the day-rules table.
- **O4. A person who keeps carnival** reads the five lines and the pictures before C3 ships (Cultural care); who that is, is the owner's call.
- **O5. The parade is Market-only**, with one flag string in the Neighborhood (D7), and nothing in any full place; and that it may cut to two cats and two villagers if the Market budget is tight.
- Everything else (colours, the greeting wording, the hat's colour pairs, the name "Parade hat") is a default.
