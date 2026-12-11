# The holiday calendar: one year on one page (planning)

Status: PLANNING ONLY, 2026-12-10 (written 2026-12-09). No code, no test, no fixture, no save change. Each holiday has its own spec, and each
says "append my id to `HOLIDAY_IDS`" and "my window does not overlap". This document checks them **together**, over 2027 to 2030. It does not
redesign any holiday. Where a spec's own words would go wrong once the others land, it says so and recommends the smallest fix. Players: two children.

**Corrected 2026-12-11** (the designs-set review of 2026-12-10). What the code says today, year by year, is in
[`docs/holiday-windows.md`](../../holiday-windows.md), which a test keeps true. Since this page was written:
- C0 (D1) is in the code: `holidayOwnDay` (`src/holidays.js`) and `pickHoliday` (`src/ui/holidayflair.js`).
- Diwali, Cat Day and Kwanzaa have specs on `main`, and more holidays have been designed since (some specs still on branches). This page does not cover
  the later ones.
- [`2026-12-10-holiday-day-rules-design.md`](2026-12-10-holiday-day-rules-design.md) proposes one rule for overlapping days. It wins over this page
  once the owner agrees; its section 5 lists the lines here that it replaces.

Line numbers and "today" below are as of 2026-12-09, except where a line says otherwise.

Picture: `tools/verify/holiday-calendar/year.png` (1280x640) and `phone.png` (390x844), drawn by the throwaway page
`tools/verify/verify-holiday-calendar.html` (gitignored like the other `verify-*.html` scratch pages, `.gitignore:23`; pictures gitignored by `.gitignore:76`).
It shows 2027 with one row per holiday plus the monthly events; shelves are lighter, queued and undesigned holidays are dashed, and red marks show days with three or more things at once.

Sources used throughout: `src/holidays.js` (`:15` `HOLIDAY_IDS`, `:16` `SHELF_LEAD_DAYS = 7`, `:26-37` `HANUKKAH_FIRST_NIGHT`, `:39` fallback,
`:56-62` `holidayWindow`, `:80-89` `parseOverride`, `:120` `activeHolidays`); `src/ui/holidayflair.js` (`:16-20` `ownDay`, `:25-40` `pickHoliday`);
`src/monthly.js:16-27` (`MONTHLY_EVENTS`, 2027 rows only); `src/foundwear/holidaywear.js` (`:29-49` live pieces, `:58-93` `HOLIDAY_WEAR_HELD`,
`:121` `SAVE_HOLIDAYS`, `:122` `KEY_RE`); `src/saveformat.js:10` (`SAVE_FORMAT = 9`); `docs/save-format.md:54` (format 9's log line); PR #570's body;
the specs `docs/superpowers/specs/2026-12-09-{valentine,lunar-new-year,spring-bloom,summer-splash,harvest-moon,moonlit-masquerade}-design.md`;
the Diwali spec on the open PR #684 (`origin/holiday-diwali-design:docs/superpowers/specs/2026-12-10-diwali-design.md`, **not yet merged**);
the queued briefs `holiday-cat-day-design` and `holiday-kwanzaa-design` (HQ's queue; no spec yet). The date arithmetic was done by a throwaway
node script over these windows (not committed); every overlap below is its output. A figure marked **(est.)** has no spec behind it yet.

## 1. Every holiday, live or designed

Windows are local midnight, `to` exclusive (as `holidayWindow`). Below, "to" is written as the **last day inclusive** to read easily; the code's `to` is the day after.
Shelf = the window plus the 7 days before (`SHELF_LEAD_DAYS`, `src/holidays.js:16`), and only where something is sold.

| id | On screen | Status | Window (first to last day) | Shelf opens | Date | Places it decorates | Finds / errand | Earned piece; shop | Source |
|---|---|---|---|---|---|---|---|---|---|
| `winter` | Winter Lights | **live** | 1 Dec to 6 Jan | none (nothing sold) | fixed | the six `DECOR_PLACES` (`holidaydecor.js:39`) | snow-stars, Light the Lights strings | `lanterncharm`, `snowcap`, `lightscarf`, `startopper` (bits 0-3); no shop | `holidays.js:56`, `holidaywear.js:29-32` |
| `christmas` | Christmas | **live** | 1 Dec to 26 Dec | 24 Nov | fixed | six `DECOR_PLACES` | ornaments | `littlegoldstar`; 5 shop, **155 paws** | `holidays.js:57`, `holidaywear.js:35-40` |
| `hanukkah` | Hanukkah | **live** | first night to first night + 8 | 7 days before | **moving**: `HANUKKAH_FIRST_NIGHT`, 2026-2035; fallback 5 to 18 Dec | six `DECOR_PLACES` | dreidels, gelt | `menorahglow`; 5 shop, **145 paws** | `holidays.js:26-39, :58-62`, `holidaywear.js:44-49` |
| `valentine` | Friendship Day | designed (#505) | 11 Feb to 17 Feb | **none** (no shop, D10) | fixed | Neighborhood, Park | 3 paper hearts; cards (gifts) | `friendcharm` (collar); no shop | valentine D2, D9-D11 |
| `lunar` | Lantern Season | designed (#633) | eve to Lantern Festival (16 days) | **none** (no shop, D17) | **moving**: `LUNAR_NEW_YEAR`, 2026-2035, five rows still "verify"; fallback 1 to 15 Feb | Market, Snowville, Neighborhood | 3 paper lanterns | `lanterntassel` (neck); no shop | lunar D2, D5, D6, D8 |
| `spring` | Spring Bloom | designed (#501) | 15 Mar to 25 Mar | 8 Mar | fixed | Neighborhood (bed), Park | a seed bed, 3 day-stages (not a find) | `blossomcrown` (head); 3 shop, **85 paws** | spring D2, D5-D7, D10 |
| `summer` | Summer Splash | designed (#503) | 14 Jun to 28 Jun | 7 Jun | fixed | Neighborhood, Park | 3 ice lollies | `lollyshades` (face); 3 shop, **80 paws** | summer D2, D5-D7, D10 |
| `catday` | Cat Day | designed (`2026-12-10-cat-day-design.md`; this row's estimates predate it) | about 5 to 11 Aug **(est.)** | about 29 Jul **(est.)** | fixed | 2 or 3 places, not the Fair **(est.)** | a small errand **(est.)** | a rosette or ribbon; 3-5 shop at 20-45 paws **(est.)** | brief `holiday-cat-day-design` |
| `harvest` | Harvest Moon | designed (#476) | 22 Sep to 15 Nov | 15 Sep | fixed | Neighborhood, Farm, Park | 3 moon lanterns | `littleharvestmoon` (back float); 5 shop, **150 paws** | harvest D2, D5-D7, D9 |
| `masquerade` | Moonlit Masquerade | designed (#522) | 28 Oct to 3 Nov | 21 Oct | fixed | Neighborhood, Park | Knock-Knock Round, 5 doors in one walk | `masquerademask` (face); 5 shop, **145 paws** | masquerade D2, D6, D7, D9 |
| `diwali` | Diwali | designed (`2026-12-10-diwali-design.md`) | main day - 3 to main day + 3 | 7 days before | **moving**: `DIWALI_DAY`, 2027-2036, **every row "verify"**; fallback 25 to 31 Oct | Market, Old House | 3 little lamps (find-and-light) | `littlelampglow` (back float); 4 shop, **120 paws** | diwali D2, D3, D5-D8 |
| `kwanzaa` | Kwanzaa | designed (`2026-12-10-kwanzaa-design.md`; this row's estimates predate it) | 26 Dec to 1 Jan (the brief) | about 19 Dec **(est.)** | fixed | 2 or 3 places (Market or Old House named) **(est.)** | TBD | one earned; 3-5 shop at 20-45 paws **(est.)** | brief `holiday-kwanzaa-design` |
| `newyear` | New Year | **no spec, no branch, no PR** (named by valentine:5 and masquerade D3; format 9 left it out, PR #570) | 31 Dec to 1 Jan **(est.)** | none **(est.)** | fixed | inside Winter Lights | none **(est.)** | none **(est.)** | see D3 below |

The brief's in-flight branches `holiday-autumn-design` and `holiday-halloween-design` **are** Harvest Moon (#476) and Moonlit Masquerade (#522). Both are
merged and are not separate holidays (`git merge-base --is-ancestor` with `origin/main`, checked 2026-12-09). `holiday-new-year-design` does not exist
on the remote. The Ride pack's six pieces (`holidaywear.js:87-92`, season `ridepack`) are held in the same table but are not a holiday and have no window.

**Moving feasts, 2027 to 2030** (first to last day; from the tables named above):

| | 2027 | 2028 | 2029 | 2030 |
|---|---|---|---|---|
| Hanukkah (`holidays.js:28-31`) | 24 Dec to 1 Jan 2028 | 12 to 20 Dec | 1 to 9 Dec | 20 to 28 Dec |
| Lunar New Year (lunar D2: New Year's Day 6 Feb, 26 Jan, 13 Feb, 3 Feb) | 5 to 20 Feb | 25 Jan to 9 Feb | 12 to 27 Feb | 2 to 17 Feb |
| Diwali (diwali D2: main day 29 Oct, 17 Oct, 5 Nov, 26 Oct) | 26 Oct to 1 Nov | 14 to 20 Oct | 2 to 8 Nov | 23 to 29 Oct |

Lunar's 2028 to 2030 rows and every Diwali row are marked "verify" in their own specs. Their L1 and W1 build jobs read them off named sources.

## 2. Clashes (date arithmetic, 2027 to 2030)

### What the game did on 2026-12-09 when two were open (the `ownDay` bug below is fixed, by C0)
`activeHolidays` (`holidays.js:120`) lists them in `HOLIDAY_IDS` order. `decorSet` builds from that list (`holidaydecor.js:43-45`). The home flair shows **one**,
chosen by `pickHoliday` (`holidayflair.js:25-40`): the Settings pick if it is `christmas` or `hanukkah`, else the holiday whose **own day** is nearest today,
a tie going to the one whose window began first. The Menu header names it and **one** `other` holiday.

**The latent bug every new id walks into:** `ownDay` (`holidayflair.js:16-20`) knows Christmas, and every other id falls through to **Hanukkah's first night**
of that year. So once the ids are appended as their specs say, any two new holidays open together **tie**, and the earlier window wins every day:
- Feb 2027: Lunar (from 5 Feb) beats Friendship Day on all seven of its days. **Friendship Day would never show on the home in 2027, 2029 or 2030.**
- Late Oct: Harvest (from 22 Sep) beats Masquerade and Diwali on every day. That is the opposite of what both specs ask for (masquerade D4, diwali D4).

Masquerade D4's own fix (`ownDay('harvest') = 1 Nov`, "any date works") **also misfires**. On 1, 2 and 3 Nov, Harvest's own day is nearer than 31 Oct, so Harvest wins three of Masquerade's seven days.

### D1. The home-flair rule, once, for every id
**Built since** (Lunar and Diwali still need their own-day rows, from their builds). Two claims below do not hold for holidays designed later:
the short named week does not always win, and pairs can tie (the day rules, section 1).

Recommend one shared job, **C0** (section 6), that gives every id an own day: Valentine 14 Feb; Lunar its New Year's Day; Spring 20 Mar; Summer 21 Jun;
Cat Day 8 Aug; **Harvest 22 Sep (its first day)**; Masquerade 31 Oct; Diwali its main day; Kwanzaa 26 Dec. Christmas and Hanukkah keep theirs. Reason: Harvest's
first day is at least 22 days before any day it shares (the earliest is Diwali's 14 Oct 2028), and a short week's own day is never more than 3 days away, so the short named week always wins without a new rule. The live Christmas and Hanukkah behaviour
does not change. A "shorter window wins" rule was considered and rejected: it would make Hanukkah always beat Christmas, which changes a live rule (winter D24).
The same job makes `pickHoliday` honour the Settings pick for **any** listed id (valentine D12, lunar D11, diwali D4 all ask for it), and makes `other` a list
so the Menu can name three.

### D2. Window against window
| Pair | Overlap 2027-2030 | Today's code (ids appended, no C0) | With C0 (D1) | Recommendation |
|---|---|---|---|---|
| winter / christmas / hanukkah | every December | live behaviour (nearer own day) | unchanged | keep |
| **valentine / lunar** | 11-17 Feb 2027; 12-17 Feb 2029; 11-17 Feb 2030 (none in 2028) | Lunar shown all week, Friendship Day never | 2027: Friendship Day 11-17 Feb, Lunar either side. 2029: Friendship 11 Feb, Lunar 12-13, Friendship 14-17, Lunar 18-27 | both run (lunar D4). Different places except the Neighborhood, where the walk's 2-find cap is **shared**, kind chosen by the room seed (lunar D4; Valentine V5 must use the same rule) |
| **harvest / masquerade** | 28 Oct-3 Nov, every year | Harvest shown | Masquerade shown all 7 days | masquerade D4: its Neighborhood and Park decor **replaces** Harvest's for the week, Farm keeps Harvest. Fix masquerade D4's `ownDay('harvest')` to 22 Sep |
| **harvest / diwali** | 26 Oct-1 Nov 2027; 14-20 Oct 2028; 2-8 Nov 2029; 23-29 Oct 2030 | Harvest shown | Diwali shown | diwali D4: no shared place (Market and Old House vs Neighborhood, Farm, Park); keep |
| **masquerade / diwali** | 28 Oct-1 Nov 2027; 2-3 Nov 2029; 28-29 Oct 2030 (none in 2028) | Harvest shown over both | 2027: Diwali 26-30 Oct, Masquerade 31 Oct-3 Nov | both run, no shared place (diwali D4); keep |
| christmas / kwanzaa **(est.)** | 26 Dec every year | ties on Hanukkah's date: Christmas wins on distance | Kwanzaa on 26 Dec | the Kwanzaa spec decides; owner read first |
| hanukkah / kwanzaa **(est.)** | 26 Dec-1 Jan 2027; 26-28 Dec 2030 | Hanukkah (began first) | Kwanzaa from 26 Dec: **Hanukkah loses its nights 3 to 8 on the home in 2027** | the Kwanzaa spec must answer this. A Hanukkah night still shows in the Menu (D1's list). Owner read |
| newyear **(est.)** / winter, kwanzaa, hanukkah 2027 | 31 Dec-1 Jan every year | n/a | n/a | D3: not an id |
| spring, summer, catday **(est.)** | none | n/a | n/a | keep |

### D3. New Year is not a fifth window inside Winter Lights
Recommend **no `newyear` id**. Winter Lights already "spans New Year" (`holidays.js:8`), and New Year's Eve is a day on which Winter Lights, Kwanzaa and,
in 2027, Hanukkah are all open. If the owner wants a New Year moment, it should be a Winter Lights greeting line for 31 Dec and 1 Jan: no id, no save,
no shelf. Reason: a fifth open holiday on 31 Dec 2027 would be too much (section 5), and format 9 already left `newyear` out (PR #570). If its spec is
written anyway, it goes into format 10 (section 3).

### D4. Shelves against windows, and shelves against shelves
| Shelf week | Lands inside | Years | Recommendation |
|---|---|---|---|
| Masquerade (21-27 Oct) | Harvest's window, and Diwali's (26-27 Oct 2027; 23-27 Oct 2030) | every year | fine: shelves are per holiday (masquerade D2) |
| Diwali (7 days before) | Harvest's window every year; Masquerade's window 28 Oct-1 Nov 2029 | every year | fine |
| Hanukkah | Christmas's window (17-23 Dec 2027, 5-11 Dec 2028, 13-19 Dec 2030) | live today | fine (live) |
| Kwanzaa **(est.)** 19-25 Dec | Christmas's and Hanukkah's windows | every year | fine, if Kwanzaa has a shelf at all |

**Shelves open together** (the shop shows more than one): Christmas and Hanukkah (live, every December); Harvest and Masquerade, 21 Oct-3 Nov every year;
Harvest and Diwali (19 Oct-1 Nov 2027, for example); **all three, 21 Oct-1 Nov 2027**: 14 pieces, 415 paws. Recommend the shop groups the open shelves by
holiday, with the home's holiday (D1) first. That is a look rule for the Masquerade and Diwali shelf slices (M2, W4), not a new system.

### D5. Holidays against the monthly events (`src/monthly.js:16-27`, behind `?monthly=1`, default off; rows exist for 2027 only)
| Holiday | Monthly event in the same weeks | Same place? | Look-alike prize? | Recommendation |
|---|---|---|---|---|
| Friendship Day (11-17 Feb 2027) | Feb `note`, Market, Kindness Cap | no (Neighborhood, Park) | **theme**: "kind notes" and a "Kindness Cap" in the same month | keep (valentine D3: never says "note hunt"; hearts are not notes) |
| Lantern Season (5-20 Feb 2027) | Feb `note`, **Market** | **yes, the Market** | no (tassel on the neck, cap on the head) | keep spots 8 m apart (lunar D4); tested |
| Lantern Season 2028 (25 Jan-9 Feb) | Jan `mitten`, **Neighborhood**, *if* the monthly rows are repeated for 2028 | would be yes | no | the 2028 monthly rows' author keeps the spots 8 m apart |
| Spring Bloom (15-25 Mar) | Mar `clover`, **Park** | **yes, the Park** (pond decor; the bed is in the Neighborhood) | **two head pieces in one month** (Blossom Crown, Lucky Clover Cap) | keep: different silhouettes (spring D3) |
| Summer Splash (14-28 Jun) | Jun `shell`, Seaside | no | no | keep |
| Cat Day **(est.)** | Aug `kite`, Fair | must not use the Fair | not a kite or tail piece | the Cat Day spec (its brief says so) |
| Harvest Moon (22 Sep-15 Nov) | Sep `acorn` Treehouse; Oct `pumpkin` **Farm**; Nov `leaf` **Park** | **yes: Farm in Oct, Park in Nov** | the shop has a scarf and a hat in the months of the Leaf Scarf and Pumpkin Hat | keep (harvest D3: different shapes, spots 8 m apart) |
| Masquerade (28 Oct-3 Nov) | Oct `pumpkin` Farm (28-31 Oct); Nov `leaf` **Park** (1-3 Nov) | Park, 3 days | **yes: the Smiley Lantern Collar is a pumpkin lantern, sold in the Pumpkin Hat's own week** | owner's call. Recommend keep: a collar lantern and a hat read differently. The alternative is a star lantern on the collar, but Diwali's `starlantern` is a back piece and would need care |
| Diwali (Oct or Nov) | Oct `pumpkin` Farm or Nov `leaf` Park | no (Market, Old House) | no head piece; Petal Pattern Sweater is only a name echo of May's Petal Collar | keep |

### D6. Harvest Moon with two short weeks inside it
Harvest (22 Sep-15 Nov, 55 days) holds all of Masquerade's window every year and all of Diwali's in 2027 to 2030. The one exception in Diwali's table is
2031 (11-17 Nov, diwali D2), which runs two days past Harvest's end; there Diwali is simply alone for 16-17 Nov. Recommend:
(a) C0's own days (D1), so the short week is shown on the home; (b) Masquerade's decor replaces Harvest's in the Neighborhood and Park for its week, as
masquerade D4 says, and Diwali's sits in places Harvest does not touch; (c) Harvest's lantern finds keep running, but the **walk's find cap of 2 is shared**
by every holiday open that day (lunar D4's rule, made general in C0), so a late-October walk never offers more than two holiday finds.

(2026-12-11: `shareFindCap` in `src/world/holidayfinds.js` holds the shared cap, but the walk's find plan does not call it yet. The decor and finds rule now
proposed is section 2 of the day rules.)

## 3. The save step: what a single "format 10" must take

**The number is out of date.** On 2026-12-11 `SAVE_FORMAT` is 14, 10 to 14 are taken by other work (`docs/save-format.md`), and the holiday step takes
the next free number when it is built. Read "format 10" in this page as "the next holiday save step". Later designs add keys and ids not in this table.

Format 9 (PR #570, `docs/save-format.md:54`, `src/saveformat.js:10`) already accepts `harvest`, `spring`, `summer`, `valentine` and `masquerade`
keys in `holidays` and `holidayFinds` (`holidaywear.js:121-122`), Spring's stage range, and 27 held piece ids (`holidaywear.js:58-93`). So **Valentine, Spring,
Summer, Harvest and Masquerade need no further save step**: their builds are looks only. Still outside the save:

| Holiday | Key name for `KEY_RE` / `SAVE_HOLIDAYS` | Catalogue ids | Other shape | Ready for format 10? |
|---|---|---|---|---|
| Lunar New Year | `lunar` | `lanterntassel` (1) | none (count 0-3) | yes (spec merged; lunar D13) |
| Diwali | `diwali` | `marigoldcollar`, `festivalscarf`, `starlantern`, `petalsweater`, `littlelampglow` (5) | none (count 0-3) | yes (spec merged; diwali D12 asks to batch with Lunar) |
| Cat Day | `catday` **(est.)** | 3-5 shop + 1 earned, ids TBD | TBD | spec written since; take the ids from it |
| Kwanzaa | `kwanzaa` **(est.)** | 3-5 shop + 1 earned, ids TBD | `&night=1..7` is a `parseOverride` change, not a save one | spec written since; take the ids from it |
| New Year | `newyear` | none expected | none | recommend **not** (D3) |
| autumn / halloween | already `harvest` / `masquerade` | already held | none | done in format 9 |
| Masquerade Option B (kept door mask) | already `masquerade` | none | a 5-bit mask branch in `sanitizeHolidayFinds` | only if the owner wants it (masquerade D8; PR #570 left it out) |
| Masquerade's `costumeWeek` setting | n/a | n/a | one settings boolean (masquerade D12) | **check first**: if the settings object rides in the save (harvest D12 says the cloud save carries it), it is "a new field inside a known key" (`docs/save-format.md:10`) and belongs in the same step. The M3 builder confirms |

Recommend **one format-10 PR, in the format-9 way**: add the names to `SAVE_HOLIDAYS` and `KEY_RE` and the rows to `HOLIDAY_WEAR_HELD`, with a save-keys
entry equal to format 9's byte for byte. Take it **after** the Cat Day and Kwanzaa specs merge, so that families' saves change once. The owner approved holiday save steps
in principle on 2026-12-09, so it merges after HQ's review. **Latest date:** before the first build that earns a format-10 piece. That is Lunar L5 by 4 Feb 2027
if the owner has read Lunar by then (unlikely), otherwise the Cat Day build (about 28 Jul 2027, est.). Aim for **end of January 2027**. Not done here.

One thing for whoever builds first: `SAVE_HOLIDAYS` is `[...HOLIDAY_IDS, 'harvest', ...]` (`holidaywear.js:121`). Once `harvest` joins `HOLIDAY_IDS` it is
listed twice. That is harmless to a regex but worth de-duplicating in the same line.

## 4. The id order, and `?holiday=<id>`

### D7. Final `HOLIDAY_IDS`
Recommend, appended in **build order** (section 6), the three live ids never moved:

`winter, christmas, hanukkah, valentine, spring, summer, harvest, masquerade, lunar, diwali, catday, kwanzaa`

The order is used only by `activeHolidays` (`holidays.js:120`, and so `decorSet`'s list) and by a stable sort's last tie. With C0's own days (D1), no pair
of the holidays above ties on both own day and start, so **nothing on screen depends on the order**. (Not so for holidays designed since: Nowruz and Spring
can share an own day. The day rules break every tie.) A build that lands out of turn simply appends, and no test may pin
the order of new ids. (Spring's spec lists `newyear` in its id list, `spring-bloom-design.md:5`. Per D3 it is not added.)

### D8. Every id through `parseOverride` (`holidays.js:80-89`)
`parseOverride` keeps `h` when `h === 'off' || HOLIDAY_IDS.includes(h)` (`:85`), so every id works the moment it is listed. Checked for each:

| id | `?holiday=` | Safe? | Note |
|---|---|---|---|
| `valentine`, `spring`, `summer`, `harvest`, `masquerade`, `lunar`, `diwali`, `catday`, `kwanzaa` | `?holiday=<id>` | yes: lowercase letters only (no escaping in `URLSearchParams`), none is `off`, none is a prefix problem for `KEY_RE` (anchored `^(...)(20\d\d)$`, `holidaywear.js:122`) | each also becomes a `holidayDecor` value (`settings.js:58`), and `clampEnum` sends unknowns to `auto` |
| `hanukkah` (live) | `?holiday=hanukkah&night=1..8` | yes | `night` is kept only with `hanukkah` (`:87`) |
| `kwanzaa` **(est.)** | `&night=1..7` | needs a change to `:87` (and to `nightOf`, `:140`) | the Kwanzaa spec decides (its brief asks) |
| `newyear` | n/a | n/a | not an id (D3); `?holiday=newyear` stays "no override" |

## 5. Gaps and crowding

### Gaps (no holiday window open; 2027)
7 Jan to 4 Feb; 21 Feb to 14 Mar; **26 Mar to 13 Jun (11 weeks: all of April and May)**; **29 Jun to 4 Aug** (and on to 21 Sep without Cat Day: 12 weeks);
12 Aug to 21 Sep; 16 to 30 Nov. Recommend this is **fine**. The monthly events fill every month from January to November when they are on. A quiet month
is a rest, not a hole: the players come back for the walk, not the calendar. April keeps the egg hunt and Spring Bloom stays not-Easter (spring D13).
**Cat Day is the right holiday to fill July and August.** Nothing new is recommended for April to May.

### Crowding (three or more things open on the same day; holidays plus the 2027 monthly events)
| When | What is open | How many |
|---|---|---|
| 11-17 Feb 2027 | Friendship Day, Lantern Season, the Feb note hunt (Market) | 3 |
| 26-27 Oct 2027 | Harvest, Diwali, the Oct pumpkin hunt | 3 |
| **28 Oct-1 Nov 2027** | **Harvest, Masquerade, Diwali, the pumpkin (then leaf) hunt** | **4** |
| 2-3 Nov 2027 | Harvest, Masquerade, the leaf hunt | 3 |
| 2-3 Nov 2029; 28-29 Oct 2030 | Harvest, Masquerade, Diwali | 3 |
| 24-26 Dec 2027 | Winter Lights, Christmas, Hanukkah (and Kwanzaa from 26 Dec, est.) | 3-4 |
| **31 Dec 2027-1 Jan 2028** | Winter Lights, Hanukkah, Kwanzaa (est.), New Year (est.) | 3-4 |
| 12-20 Dec 2028; 1-9 Dec 2029; 20-26 Dec 2030 | Winter Lights, Christmas, Hanukkah | 3 (live today) |

Three at once is what December already is: Winter Lights is an umbrella, and the home shows one greeting. Four is too much for a young reader **if all four
ask for something**. Recommend: (a) the home shows one holiday (D1); (b) the walk offers at most 2 holiday finds in all (D6c); (c) nothing ever says
"last chance", and every errand keeps its count across walks except the Knock-Knock Round, which is one walk by design (masquerade D7); (d) **New Year
is not an id** (D3), which keeps New Year's Eve at three. The **owner decides** if late October 2027 still feels busy. The lever is Masquerade's
`costumeWeek` switch (masquerade D12), not moving a real festival's dates.

### The shop over a year
Every shelf of a year: Christmas 155 + Hanukkah 145 (`holidaywear.js:35-49`; the paw-sink spec's "300", `2026-12-07-paw-sink-design.md:26`) + Spring 85 +
Summer 80 + Harvest 150 + Masquerade 145 (`holidaywear.js:60-83`) + Diwali 120 (diwali D6) = **880 paws** designed. With Cat Day and Kwanzaa at 3-5 pieces
each at 20-45 paws, it comes to about **1,100 to 1,200 paws (est.)**. Income: a ten-minute walk with goals and a job is **300 to 500 paws**, and a child who walks
most days earns **2,000 to 3,500 a week** (`2026-12-07-paw-sink-design.md:39-40`). So **a whole year of holiday shelves costs less than one week of
walking**. The busiest stretch (21 Oct-1 Nov 2027, three shelves, 415 paws) is about one walk's pay. Recommend: fine. No family is priced out, and no
child needs to grind. The shelves are not a paw sink (that job is the den's, paw-sink spec), and their prices should **not** rise to make them one.

## 6. Build order for lane L8 ("holiday builds ... one at a time, looks only")

From today (2026-12-10), nearest window first. "Merge by" is the day before the shelf opens (or the window, if nothing is sold), so the website (deploys about
12 minutes after a merge) and the iOS app's nightly refresh both have it. The slice names are each spec's own.

| # | Build | Opens | Merge by | Jobs | Blocked on |
|---|---|---|---|---|---|
| 0 | **C0, the shared calendar step** (no window, no visible change): `ownDay` for every id (D1), `pickHoliday` honours any pick, `other` a list, the shared 2-find cap (D6c), `HOLIDAY_DECOR` follows the ids | n/a | **31 Jan 2027** (before Valentine's flair, V3) | 1 | **done** (the finds do not call the shared cap yet, D6) |
| - | Kwanzaa 2026 | 26 Dec 2026 | n/a | - | **skipped for 2026**: no spec, owner read, format 10. First year 2027 |
| 1 | **Friendship Day** (V1 to V5; V1 is now id + window + editions line only, the save part is in format 9) | 11 Feb 2027 (no shelf) | **10 Feb 2027** | 5 | nothing (format 9). V4 stops and reports if a card needs a save change (valentine D6) |
| 2 | Lantern Season (L1, L3; L5 the keepsake) | 5 Feb 2027 (no shelf) | 4 Feb 2027 | 3-5 | **owner read (L2, L3, lion), format 10 (L5)**. Recommend **2028** (opens 25 Jan 2028, merge by 24 Jan 2028) unless the owner reads in December |
| 3 | **Spring Bloom** (S1 to S4) | shelf 8 Mar 2027 | S1-S2 by **7 Mar 2027**; S3-S4 by 14 Mar | 4 | nothing (format 9) |
| 4 | **Summer Splash** (SU1 to SU5) | shelf 7 Jun 2027 | SU1-SU2 by **6 Jun 2027**; the rest by 13 Jun | 5 | nothing (format 9) |
| 5 | Cat Day | shelf about 29 Jul 2027 (est.) | about **28 Jul 2027 (est.)** | up to 5 | **its spec; format 10** |
| 6 | **Harvest Moon** (H9a to H9e) | shelf 15 Sep 2027 | H9a-H9b by **14 Sep 2027**; the rest by 21 Sep | 5 | nothing (format 9) |
| 7 | Diwali (W1, W4 shelf, W3, W5) | shelf 19 Oct 2027 | W1, W4 by **18 Oct 2027**; W3, W5 by 25 Oct | 5 | **owner read (W2, W3); every date row verified; format 10 (W5)** |
| 8 | **Moonlit Masquerade** (M1 to M4) | shelf 21 Oct 2027 | M1-M2 by **20 Oct 2027**; M3-M4 by 27 Oct | 4 | nothing (format 9); **after Harvest** (D2's overlap rule needs Harvest in) |
| 9 | Kwanzaa | shelf about 19 Dec 2027 (est.) | about **18 Dec 2027 (est.)** | up to 5 | **its spec; owner read; format 10; `&night`** |

Recommend L8 takes them in that order, **one at a time**: C0, then Friendship Day, Spring, Summer, Harvest and Masquerade (all unblocked, 24 jobs counting C0
over ten months). Lantern Season, Cat Day, Diwali and Kwanzaa join the line when their blocks clear. Diwali sits before Masquerade by date, but if its
blocks are not clear by September, Masquerade goes first. The **format-10 PR** (section 3) is not an L8 build; it is HQ's one save step, aimed at end of January 2027.

## What the owner must decide
(1) **C0 and the own-day table (D1)**, including Harvest's own day as 22 Sep instead of Masquerade D4's 1 Nov. (2) **No `newyear` id (D3)**: a
Winter Lights line on 31 Dec instead. (3) **Late October 2027** (four things at once, D6 and section 5): keep, with the shared find cap and the costume-week switch.
(4) The **Smiley Lantern Collar** sold in the Pumpkin Hat's week (D5). (5) **One format-10 step** for Lunar, Diwali, Cat Day and Kwanzaa, once their specs land
(section 3), and whether `costumeWeek` and Masquerade's Option B ride in it. (6) Lantern Season's first year: **2027 only if you read it this month**, else 2028.
Everything else (the id order, the shop grouping, the merge-by dates) is a default.
