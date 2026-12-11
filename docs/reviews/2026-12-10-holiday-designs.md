# Review: the holiday designs as a set (dates, kindness, shared pieces, the save step)

Read-only review, 2026-12-10, of `origin/main` at `8ae33136f`. Nothing under `src/`, `test/`, `supabase/`, `features/` or the privacy and legal docs was
changed. Sources: `docs/superpowers/specs/` (the 2026-11-27 merch design, the 2026-12-10 calendar design, and 17 holiday designs: harvest, masquerade,
spring, summer, valentine, lunar, kwanzaa, cat-day, diwali, mid-autumn, st-patricks, earth-day, eid, holi on `main`; day-of-the-dead, solstice, nowruz on
their open branches `holiday-day-of-the-dead-design`, `holiday-solstice-design`, `holiday-nowruz-design`), `src/holidays.js`, `src/foundwear/holidaywear.js`,
`src/ui/holidayflair.js`, `src/game/walk.js:335`, `src/settings.js:62`, `docs/save-format.md`. The window overlaps below come from a throwaway script over
the dates each spec states (not committed); the spec's own estimated dates are used where a spec has no verified row.

What is live: three ids (`src/holidays.js:15`), 256-key save cap (format 12). Everything else is design. The shared calendar step ("C0") is **not on main**:
`ownDay` still sends every id that is not Christmas to Hanukkah's first night (`src/ui/holidayflair.js:16-20`), and the Settings list and the walk's loader
still name only `auto|christmas|hanukkah` (`src/settings.js:62`, `src/game/walk.js:335`).

## 1. The set in one table

"Pieces" is shop + earned. "Ids" is new save ids: holiday keys (one `holidays.<id><year>` and one `holidayFinds.<id><year>` each) + new catalogue ids.
Rows above the line are live or already named in format 9 (no new save ids).

| Holiday (id) | Window | Moves each year? | Pieces | New ids | Overlaps (2027-2030) | Kindness note |
|---|---|---|---|---|---|---|
| Winter Lights (`winter`) | 1 Dec - 6 Jan | no | 4 earned | live | umbrella over Dec | - |
| Christmas (`christmas`) | 1 - 26 Dec | no | 5 + 1 | live | Hanukkah, Kwanzaa 26 Dec | - |
| Hanukkah (`hanukkah`) | first night + 8 days | **table**, checked vs Hebcal, fallback 5-18 Dec | 5 + 1 | live | Christmas; Kwanzaa 2027, 2030; Solstice 2028, 2030 | its later nights lose the home line to anything that starts later (own day = first night only) |
| Friendship Day (`valentine`) | 11 - 17 Feb | no | 0 + 1 | format 9 | Lunar 2027/29/30; Eid 2029 | cards "found by a ghost" (existing gifts feature) |
| Spring Bloom (`spring`) | 15 - 25 Mar | no | 3 + 1 | format 9 | Lucky Week, Nowruz, Holi (2027, 2030) | spec says "overlaps no holiday" (stale) |
| Summer Splash (`summer`) | 14 - 28 Jun | no | 3 + 1 | format 9 | Solstice June | spec says "overlaps no holiday" (stale) |
| Harvest Moon (`harvest`) | 22 Sep - 15 Nov | no | 5 + 1 | format 9 | Masquerade, Diwali, Muertos, Mid-Autumn (2028/29) | southern families need the `?holiday=` pin |
| Moonlit Masquerade (`masquerade`) | 28 Oct - 3 Nov | no | 5 + 1 | format 9 | Harvest, Diwali, Muertos | smiley pumpkin collar; masks |
| Lantern Season (`lunar`) | eve to Lantern Festival, 16 days | **table**, 5 of 10 rows "verify" | 0 + 1 | 1 key + 1 | Valentine; Eid 2029-31; Holi 2029 | paper lion with a drum tap (D7) is a cultural performance |
| Nowruz (`nowruz`) | day -2 to +4 | **table**, all 10 "(est.)" | 0 + 1 | 1 + 1 | Spring, Lucky Week, Holi, Eid 2026 | no shelf: good care, but unequal (finding 6) |
| Lucky Week (`stpatricks`) | 14 - 20 Mar | no | 3 + 1 | 1 + 4 | Spring, Holi, Nowruz | "lucky", gold coins, "pot of gold"; saint not named |
| Eid (`eid`, al-Fitr only) | first day -1 to +3 | **table**, all "(est.)", 2033 has two windows | 5 + 1 | 1 + 6 | Valentine/Lunar 2029; Dec 2033-35 | crescent on a worn collar; sharing as a find; Al-Adha left out |
| Holi (`holi`) | colour day +-3 | **table**, all "(est.)" | 5 + 1 | 1 + 6 | Spring, Lucky Week, Nowruz, Lunar 2029 | puffs colour a second cat with no opt-out |
| Earth Day (`earthday`) | 18 - 26 Apr | no | 3 + 1 | 1 + 4 (+1 new shape) | none | greeting wrong in a southern autumn |
| Solstice (`eveninglight`, `longnight`) | 3 days each, June and Dec | **table** (or fixed 20-22), all "(est.)" | 6 + 2 | 2 + 8 | Summer; Winter, Christmas, Hanukkah 2028/30 | floating lanterns drift away; own layer, never takes the home |
| Cat Day (`catday`) | 5 - 11 Aug | no | 4 (one a den piece) + 1 | 1 + 5 (den list too) | none | Menu line "open until 11 August" |
| Mid-Autumn (`midautumn`) | night -2 to +2 | **table**, all "verify", 2033 uncertain | 0 + 3 | 1 + 3 | Harvest 2028/29/31/34 | "The moon is full." on all five days |
| Diwali (`diwali`) | main day +-3 | **table**, all "verify" | 4 + 1 | 1 + 5 | Harvest, Masquerade, Muertos | lighting lamps is the errand |
| Marigold week (`muertos`) | 1 - 7 Nov | no | 3 + 1 | 1 + 4 | Masquerade 1-3 Nov, Harvest, Diwali 2027/29 | "A petal for someone you miss." |
| Kwanzaa (`kwanzaa`) | 26 Dec - 1 Jan | no | 3 + 1 (owner may want 0) | 1 + 4 | Christmas, Hanukkah 2027/30, Winter | owner read before any build; "Harvest Basket" name |

## 2. Findings

Severity: **high** = blocks or misleads a build, or a real family's day shown wrongly; **medium** = a decision or a rule is missing; **low** = tidy-up.

| # | Designs | Where | What goes wrong | Severity |
|---|---|---|---|---|
| 1 | all 13 new ids | `src/ui/holidayflair.js:16-20`; `src/game/walk.js:335`; `src/settings.js:62`; `src/world/holidayfinds.js:24` | C0 is not on main. Until it lands, any new id ties with every other on Hanukkah's date, the Settings pick and the decor loader ignore it, and find kinds are a closed list of four. Every spec says "blocked on C0", but C0's own-day table only covers the nine ids the calendar design named, not the other nine since written. | high |
| 2 | Nowruz / Spring; Eid / Valentine; Kwanzaa / Hanukkah | calendar design D1 "no pair ties" vs `nowruz-design` D4 (asks "shorter window wins") | The "no ties" claim is false once the new ids land. Nowruz's day is 20 Mar in 2028 and 2029, which is Spring Bloom's own day: Spring (starts first) is shown on a family's actual new year. Eid al-Fitr 2029 is 14 Feb (est.), Friendship Day's own day: Friendship Day shows. From 26 Dec 2027 Kwanzaa outranks Hanukkah's nights 3-8. Nowruz asks for the opposite tie rule to the calendar's. | high |
| 3 | Spring, Lucky Week, Holi, Nowruz (+ clover month); Harvest, Masquerade, Diwali, Muertos; Dec with Eid | computed overlaps below | Four named holidays open on one day: **19-20 Mar 2027 and 2030** (Spring, Lucky Week, Holi, Nowruz, plus the March clover hunt), **1 Nov 2027** (Harvest, Masquerade, Diwali, Muertos), **2-3 Nov 2029** (same four). The calendar design set three as the limit and found four only in late Oct 2027. Collision rules differ per spec: "later short week replaces earlier in a place" (Masquerade D4, Muertos D4); "at most two decor sets a place, umbrella first" (Eid D4); "adds no mesh where Spring is" (Holi D4); "a layer, never the home" (Solstice D3); "nearer own day" (calendar D1). No single rule covers a 4-way day. | high |
| 4 | Lunar, Diwali, Holi, Eid, Nowruz, Mid-Autumn, Solstice | each spec's date table | About 70 new moving-feast rows, about 65 of them unverified (computed offline or from memory; every spec says no web access). Hanukkah's rows were checked against Hebcal. A wrong row puts a family's real holiday on the wrong days, which is the opposite of equal care. Fallbacks also differ: Hanukkah, Diwali, Holi, Mid-Autumn, Lunar and Nowruz show a fixed week when the year is outside the table (a wrong week for a real festival), Eid shows nothing. | high |
| 5 | Valentine, Spring, Summer, Harvest, St Patrick's D4, Holi:67, Cat Day, Kwanzaa:27 | each spec's "overlaps" line | Stale overlap and format claims in merged docs. Valentine, Spring, Summer, Harvest each say "no overlap" with holidays added later. Lucky Week D4 says Holi touches it "2030 only" and that Holi has "no spec"; with Holi's +-3 window it overlaps 2027, 2028, 2030 and 2033. Holi says Eid meets it "only in 2037 or 2038" (Eid is in November then). Current `SAVE_FORMAT` is cited as 8, 9, 10, 11 and 12 across the set. A builder reading one doc gets the wrong picture. | medium |
| 6 | Christmas, Hanukkah, Eid, Holi vs Lunar, Nowruz, Mid-Autumn, Valentine; Kwanzaa | shelf and place counts (section 3) | Unequal shape between traditions. Christmas, Hanukkah, Eid and Holi each get a 5-piece shelf and 4-6 decorated places. Lunar, Nowruz and Mid-Autumn get no shelf, one to three places; each is justified on its own ("nothing sold in a real family tradition", Nowruz; Mid-Autumn D5), but Eid's "new clothes shelf" and Holi's "Festival Whites" sell exactly that. Kwanzaa offers three pieces and says the owner may prefer none. Mid-Autumn gets 3 earned pieces where every other tradition gets 1. Nowruz is one room. | medium |
| 7 | Eid, Diwali, Holi, Harvest, St Patrick's (+ live Winter, Hanukkah, Christmas) | `back` pieces | Eight earned `back` pieces after all are built (`startopper`, `littlegoldstar`, `menorahglow` live; `littleharvestmoon`, `littlelampglow`, `lanternglow`, `colourcloud`, `littlerainbow`) plus a dozen shop `back` pieces; one worn at a time. Six are "a small glowing thing floating over the shoulders": Eid's `lanternglow` and Diwali's `littlelampglow` are the same idea in two tints. 🏮 is the emoji of both `lanterntassel` (Lunar) and `lanternglow` (Eid); 🎀 of `masqbow` and `honourribbon` (Cat Day). Six designs have a "lantern" piece (Winter, Harvest, Masquerade, Lunar, Diwali, Eid). | medium |
| 8 | all (section 4) | `docs/save-format.md` log; each spec's save section | 13 new holiday keys and 51 new catalogue ids, one new sanitizer shape (Earth Day's `seedling<year>`, `stage*10000 + choice*1000 + day`, beside Spring's `stage*1000 + day`), one den-piece id (Cat Day's `cakecushion`, den sanitizer list), possibly a setting (`costumeWeek`). Every spec says "batch it with the others"; none owns the step. Format 11 is reserved for the den packs and 13 for the world ids, so the number is not "10 or 11". Ids never leave the save, so a step taken for designs the owner then declines (Kwanzaa) is permanent. | medium |
| 9 | Day of the Dead (Marigold week) | `day-of-the-dead-design` D4, D6; `moonlit-masquerade-design` D7 | The Masquerade's Knock-Knock Round (five doors in the Neighborhood) may run on 1-3 Nov while Muertos replaces the Neighborhood decor mid-week, and the quiet remembrance corner sits in the same street as a Halloween-style round, a pumpkin collar and masks. The blur the design tries to avoid. The corner's line "A petal for someone you miss." reaches a family that has lost a person or a pet. The spec gates it on the owner's read and offers a fallback. | medium |
| 10 | Holi | `holi-design` D5 (:83), D8 (:106), D9, D13 (:124) | A puff "lands on a partner cat within 4 m"; elsewhere "the nearest other cat within 6 m", including a stray the game places; a pot found "colours both". The same spec bans anything aimed at someone and says some families keep Holi without colour on anyone. The 4 m and 6 m figures disagree. No opt-out for the other player. | medium |
| 11 | Diwali, Kwanzaa (Hanukkah live) | `diwali-design` D8 (:89); `kwanzaa-design` D5 | A religious light-lighting act becomes a counted errand ("A little lamp, lit: 2 of 3"); Kwanzaa shows candles lit night by night; the design hedges ("never a paw-to-flame touch"). Hanukkah's candles are decor only, no count. Treated differently, one tradition at a time. | medium |
| 12 | Lucky Week vs Eid, Diwali, Lunar, Mid-Autumn, Holi | each spec's banned-word list | "Lucky", gold coins, "pot of gold" and a "Lucky Coin Collar" (`stpatricks`) against four specs that ban `lucky, luck, fortune, coin, gold, money` in anything a child sees, and a live Hanukkah that has gelt. No shared list: five scans that cannot all hold in one build. The rule "no real money" is being read three ways. | medium |
| 13 | Eid | `eid-design` D4 (2033), D9 (:115) vs :76, :128 | A second window in one year (3 Jan and 23 Dec 2033) needs `holidayWindow` to return a list and both windows write one `eid2033` key; the spec says so, but `holidayWindow` returns one `{from,to}` today. The sharing find shows "an existing figure or a wandering cat" while the spec bans any person and "no figures" elsewhere. | low |
| 14 | Cat Day | `cat-day-design` D12 (:116) | Menu line "Cat Day: the shelf is open until 11 August." is an end date, against the "no countdown, no last chance" rule that the spec itself repeats. | low |
| 15 | Kwanzaa, Harvest | `kwanzaa-design` D7 | A piece called "Harvest Basket" (`cornbasket`) in December beside Harvest Moon's "Harvest Straw Hat", "Harvest Knit Vest" in the wardrobe. A family could read Kwanzaa as a harvest festival of the autumn set. | low |
| 16 | Earth Day, Mid-Autumn, Spring, Summer, Harvest | `earth-day-design` D9; `mid-autumn-design` D8 | Greetings wrong somewhere: "The garden is waking up" in a southern autumn; "The moon is full." on all five days of a one-night full moon; "tidy" in Earth Day's clan line beside its no-guilt rule; Earth Day's no-"price shown to a child" line against paws on its shelf. | low |
| 17 | Lunar | `lunar-new-year-design` D7 | A paper lion with a drum tap and a bow: a trained performance made into scenery. The spec offers dropping it. | low |

### Overlap sweep (2027-2030)

Windows used: the dates each spec states (Eid, Holi, Nowruz, Mid-Autumn, Diwali, Lunar from their own (est.) tables). Pairs that overlap, beyond Christmas / Hanukkah / Winter:

- 2027: Valentine+Lunar 11-17 Feb; Spring+Lucky 15-20 Mar; Spring+Holi 19-25; Spring+Nowruz 19-25; Lucky+Holi 19-20; Lucky+Nowruz 19-20; Holi+Nowruz 19-25; Summer+Solstice 20-22 Jun; Harvest+Masquerade 28 Oct-3 Nov; Harvest+Diwali 26 Oct-1 Nov; Masquerade+Diwali 28 Oct-1 Nov; Harvest+Muertos 1-7 Nov; Masquerade+Muertos 1-3 Nov; Diwali+Muertos 1 Nov. Hanukkah+Kwanzaa 26 Dec-1 Jan.
- 2028: Spring+Lucky; Spring+Nowruz 18-24; Lucky+Nowruz 18-20; Lucky+Holi 14 Mar; Mid-Autumn+Harvest 1-5 Oct; Harvest+Diwali 14-20 Oct; Masquerade+Muertos 1-3 Nov; Hanukkah+Solstice 20 Dec.
- 2029: Valentine+Lunar 12-17 Feb; Valentine+Eid 13-17; Lunar+Eid 13-17; Lunar+Holi 26-27 Feb; Spring+Lucky; Spring+Nowruz 18-24; Mid-Autumn+Harvest 22-24 Sep; Masquerade+Diwali 2-3 Nov; Diwali+Muertos 2-7 Nov.
- 2030: Valentine+Lunar; Lunar+Eid 3-7 Feb; Spring+Holi 17-23 Mar; Spring+Nowruz 19-25; Holi+Nowruz 19-23; Lucky+Holi 17-20; Lucky+Nowruz 19-20; Harvest+Diwali 23-29 Oct; Masquerade+Diwali 28-29 Oct; Hanukkah+Kwanzaa 26-28 Dec.
- Four at once (no umbrella): 19-20 Mar 2027 and 2030 (Spring, Lucky, Holi, Nowruz); 1 Nov 2027; 2-3 Nov 2029 (Harvest, Masquerade, Diwali, Muertos). December 2033 and 2034 hold Winter, Christmas, Hanukkah and Eid.

## 3. Equal shape (the numbers behind finding 6)

| | shop pieces | earned | places dressed | note |
|---|---|---|---|---|
| Christmas / Hanukkah | 5 / 5 | 1 / 1 | 6 / 6 | live |
| Eid | 5 | 1 | 6 | matched on purpose (D8) |
| Holi | 5 | 1 | 4 | asks the owner whether to match |
| Diwali | 4 | 1 | 2 | |
| Kwanzaa | 3 (or 0) | 1 | 2 | |
| Muertos | 3 | 1 | 1 | |
| Lunar | 0 | 1 | 3 | 16-day window |
| Nowruz | 0 | 1 | 1 | one room |
| Mid-Autumn | 0 | 3 | 3 | |
| Lucky Week / Earth Day / Cat Day / Solstice | 3 / 3 / 4 / 6 | 1 / 1 / 1 / 2 | 3 / 3 / 3 / 4 | |

New yearly shelf prices add about 1,015 paws to the calendar design's 880: about 1,900 paws a year against 2,000 to 3,500 earned in a week of walking. Not a problem; checked.

## 4. The save, if every design were built (against `docs/save-format.md`)

- Holiday keys (one in `holidays`, one in `holidayFinds`): lunar, nowruz, stpatricks, eid, holi, earthday, eveninglight, longnight, catday, midautumn, diwali, muertos, kwanzaa = **13 new** (live 3 + format 9's 5 = 8 today; **21 in all**).
- Catalogue ids: lunar 1, nowruz 1, stpatricks 4, eid 6, holi 6, earthday 4, solstice 8, catday 5, midautumn 3, diwali 5, muertos 4, kwanzaa 4 = **51 new** (there are 27 held ids from format 9 already, so 78 held in all; none of the 51 is in use in `src/` today, checked by search; `mosscap` appears only as test data in `test/foundwear.test.js`). Of the 51, 15 are earned pieces (one bit each; Mid-Autumn uses bits 0-2; the key mask is 8 bits, so no key runs out).
- New shapes: `holidayFinds.seedling<year>` (Earth Day), a den-piece id (Cat Day), maybe a setting (`costumeWeek`, Masquerade D12; its Option B door mask is not recommended).
- Cap: 21 keys a year in each record against 256 keeps about 12 years of a child who earns everything before the oldest year is trimmed; earned pieces also sit in `unlocked.accessories`, which has no cap here, so a trim loses the "which window" record, not a piece. Fine.
- Format numbers cited by the specs (9, 10, 11, 12) are all stale. 12 is current; 11 is held for the den packs (#584); the world ids take 13 (owner, 2026-12-10). The holiday step is then the next free number after those, taken once.

## 5. Build order: the next three holidays by calendar date

First, **C0** (not a holiday): by 31 Jan 2027, with the own-day table in finding 1 and one tie rule (finding 2). Everything below needs it for the home line.

Nothing opens before 26 Dec 2026, and Kwanzaa that day cannot be built (owner read, a save step). Skip 2026.

1. **Friendship Day**, 11 Feb 2027 (merge by 10 Feb). Looks only, no shop, its ids already in format 9, so nothing waits on the save step or on anyone's read. Lantern Season (5 Feb) falls earlier on the calendar but needs the owner's read and a save step; leave it to 2028 unless that clears in January.
2. **Spring Bloom**, shelf 8 Mar 2027 (merge by 7 Mar). Format 9 already names it. It is the anchor of the March cluster: Lucky Week, Holi, Nowruz and Eid are all written to sit beside it, so it must land first and fix the March decor budget.
3. **Summer Splash**, shelf 7 Jun 2027 (merge by 6 Jun). The next fully unblocked one (format 9). Earth Day (18 Apr), Lucky Week (7 Mar shelf), Eid (1 Mar), Holi (12 Mar), Nowruz (19 Mar) fall between 1 and 3 by date but each needs the one holiday save step plus its owner read and verified dates; if both clear by February they slot in by date, after Spring Bloom.

## 6. Fix jobs

- fix job: holiday-c0-own-days | C0 gives every id an own day (table for every id: Valentine 14 Feb, Eid its first day, Lunar New Year's Day, Lucky Week 17 Mar, Spring 20 Mar, Nowruz its day, Holi its colour day, Earth Day 22 Apr, Summer 21 Jun, Cat Day 8 Aug, Mid-Autumn its night, Harvest 22 Sep, Masquerade 31 Oct, Diwali main day, Muertos 1 Nov, Kwanzaa 26 Dec; Solstice excluded), and the Settings list, `walk.js:335` and the find kinds read `HOLIDAY_IDS` instead of naming three.
- fix job: holiday-tie-rule | pick one tie-break (recommend: shorter window wins, then earlier start), apply it in C0, and add a test that sweeps every day 2027-2035 and fails if a holiday on its own day shows another.
- fix job: holiday-crowd-rule | write one decor and finds rule for any day with three or more open (recommend: two decor sets a place, the long season dropped first, find cap 2 shared, and one Settings "quiet holidays" choice), and replace the five per-spec rules with it.
- fix job: holiday-date-sources | read every new moving-feast row off two named sources, put the source in a comment per row, leave unconfirmed rows out, make the fallback "closed" for every new festival (as Eid), and add a test that fails a row with no source.
- fix job: holiday-overlap-table | generate one table of every window and shelf, 2027-2036, from the code's own tables into `docs/`, and correct the stale lines (Lucky Week D4, Holi:67, Valentine, Spring, Summer, Harvest, the format numbers).
- fix job: holiday-equal-shape | the owner decides the rule (recommend: every tradition gets an earned piece, at least two decorated places and the same greeting care, and a shelf is either offered to all of them or to none), then the specs are trimmed to it.
- fix job: holiday-back-slot | spread the earned floats across slots, give each a distinct silhouette (Eid's lantern glow and Diwali's lamp glow are one idea), and give each piece its own emoji.
- fix job: holiday-save-step-2 | one save step for only the designs the owner has read (held rows, no live content), Earth Day's seedling shape and Cat Day's den piece reviewed separately, number taken after 11 and 13.
- fix job: muertos-masquerade-week | decide the 1-3 Nov rule (recommend: Masquerade's round and decor end 31 Oct in the Neighborhood, so the quiet week starts clean), and get the corner line read by someone who keeps the day.
- fix job: holi-consent-puff | puffs land only on the walker's own cat, never on a partner or a stray; one distance figure; no pot colours both.
- fix job: holiday-light-errands | decide once whether a religious light-lighting act is ever counted (recommend: no; Diwali's errand becomes lamps seen, not lit, and Kwanzaa and Hanukkah stay decor).
- fix job: holiday-banned-words | one shared banned list in code (luck, fortune, money, coin, gold, ghost where a spec says so), per-holiday extras on top, and settle Lucky Week's coins against it.
- fix job: holiday-small-wording | Cat Day menu line without the end date; Kwanzaa's `cornbasket` renamed; Eid's sharing beat without a figure; Mid-Autumn's greeting; Earth Day's greeting; drop the lion or keep it silent.

## 7. Checked, nothing found

- The live code's three ids, the Hanukkah table (rows checked against Hebcal in the code comment) and the fallback window at `src/holidays.js:15-41`; the clock-range rule at `:56-62`.
- `src/fairfest.js:33-47`: the Fair is dressed only for Christmas and Hanukkah. No new design dresses the Fair, and a Settings pick of an unknown id leaves it as it is. Nothing breaks.
- Paw prices: every shelf is 20-45 paws, paws only, no bundles, no real money; the year's shelves cost less than a week of walking.
- No new top-level save key anywhere; every holiday uses the two existing records. `HOLIDAY_MASK` (8 bits) holds the most pieces any key needs (3). The 256 cap is not reached for about 12 years (and a trim loses no piece).
- The 51 new ids do not clash with any id in `src/` and none repeat inside the set.
- Scary content: no design shows a skull, ghost, fire the cat can touch, or fireworks; Masquerade's round-eyed smile, Diwali's and Mid-Autumn's steady lamps, Holi's no-bonfire rule all hold. The only "ghost" is Friendship Day's existing cards feature.
- Countdown and money wording: every spec bans "last chance" and shows "Back again next ..." (one slip: Cat Day, finding 14). No design takes real money.
- A fixed date never moves (Cat Day, Earth Day, Lucky Week, Muertos, Kwanzaa, Spring, Summer, Harvest, Masquerade, Valentine): no table needed.
- Every spec keeps its finds off colliders, clear of spawn and 6-8 m from other holidays' spots, and none builds in the Fairground (stated in each spec; not re-measured here).

## 8. Not checked

The cloud row's size limit with 78 held ids; the pictures in the open design PRs; Eid al-Adha (left out by design; no equal-care question settled); the Swift and Android editions.
