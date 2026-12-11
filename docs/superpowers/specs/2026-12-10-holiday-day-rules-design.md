# Holiday day rules: what a day shows when several holidays are open

Status: DESIGN ONLY, 2026-12-10. No code, no test, no save change, no pictures. This is the **one** rule for the home line, the decor and the finds
when holiday windows overlap. Where another holiday spec says something different about an overlap, **this document wins** once the owner agrees
(section 5 lists those lines; the old specs are not rewritten here). It answers findings 1 to 3 and 5 of the designs-set review
(`origin/review-holiday-designs-set-1210:docs/reviews/2026-12-10-holiday-designs.md`).

It builds on the calendar step **#851** (open; not on `main` when this was written): an own day per id, `others` as a list, any Settings pick honoured,
`shareFindCap`. #851 ranks by nearest own day only. This rule adds one thing above that: **a family's real day comes first.**

**Dates.** Only the Hanukkah table is checked against a published source (Hebcal, in `src/holidays.js`). Every Eid, Holi, Nowruz, Diwali and Mid-Autumn date
below, and most Lunar New Year dates, are **estimates (est.), not verified**. Each build must verify its table; the rule does not depend on the dates,
but the worked examples do. The **kept days** in 1.2 are this document's proposal and have not been read by anyone who keeps those days.

## 1. The ordering rule

### 1.1 One rule

For a given local date, take every holiday whose window is open and sort by **rank**. Lower rank comes first.

| Rank | What it is |
|---|---|
| **1** | an **observance** on its **own day** (the day a family would name) |
| **2** | an observance on one of its other **kept days** |
| **3** | a **named day** on its own day |
| **4** | any other open holiday: an observance or named day on an ordinary window day, or a **season theme** on any day |
| **5** | Winter Lights (the umbrella: shown only when nothing else is open) |

Ties inside a rank:

- **Rank 1:** the observance with fewer kept days goes first (its one day is rarer). Still equal: take turns (below).
- **Ranks 2 and 3:** take turns.
- **Rank 4:** nearest own day; then observance or named day before season theme; then the shorter window; then the earlier start; then the id, A to Z.

**Taking turns:** sort the tied ids A to Z, then rotate the list left by `dayNumber mod count`, where `dayNumber` is the number of whole days from
1 January 1970 to the local calendar date. It is the same on every device, needs no save, and gives each family every other day.

The result is **one ranked list**, used by all three surfaces:

1. **Home line** (greeting, strip, badge, header tint): the first entry. The Menu line names it and up to three others, in order (#851).
2. **Decor:** the first two entries that dress that place (section 2).
3. **Finds:** the first two entries that have finds in that place (section 2).

Solstice (`eveninglight`, `longnight`) is **not ranked**: it is a layer and never takes the home line (solstice D3).
Nothing may depend on the order of `HOLIDAY_IDS`.

### 1.2 Which holiday is which

| Kind | id | Own day | Kept days |
|---|---|---|---|
| Observance | `christmas` | 25 Dec | 24 and 25 Dec |
| Observance | `hanukkah` | first night | the whole window (first night to first night + 8) |
| Observance | `kwanzaa` | 26 Dec | the whole window (26 Dec to 1 Jan) |
| Observance | `lunar` | New Year's Day (est.) | the eve, New Year's Day, the Lantern Festival (day + 14) |
| Observance | `nowruz` | table day (est.) | 20 and 21 March |
| Observance | `eid` | first day (est.) | the day before to the first day + 2 |
| Observance | `holi` | colour day (est.) | the day before to the day after |
| Observance | `diwali` | main day (est.) | the day before to the day after |
| Observance | `midautumn` | the night (est.) | the day before to the day after |
| Observance | `muertos` | 1 Nov | 1 and 2 Nov |
| Named day | `valentine` 14 Feb, `stpatricks` 17 Mar, `earthday` 22 Apr, `catday` 8 Aug, `masquerade` 31 Oct | as listed | none |
| Season theme | `spring` (20 Mar), `summer` (21 Jun), `harvest` (22 Sep) | for rank 4 distance only | none |
| Umbrella | `winter` | none | none |

A year outside a date table, shown by a fixed fallback week, has **no own day and no kept days** (rank 4 only): a guessed week must never outrank a real day.

### 1.3 Worked examples: every overlap in the sweep

`>` reads "comes before". The first name is on the home line. Winter Lights is left out where something else is open.

| Day | Open, in order | Why |
|---|---|---|
| 19 Mar 2027 | Spring, Lucky Week, Nowruz, Holi | nobody's kept day; nearest own day (Spring 1 day, Lucky Week 2) |
| 20 Mar 2027 | **Nowruz**, Spring, Holi, Lucky Week | Nowruz kept day (est.) |
| 21 / 22 Mar 2027 | **Nowruz** / **Holi** | each on its own day (est.) |
| 19 Mar 2030 | **Holi**, Spring, Lucky Week, Nowruz | Holi kept day (est.) |
| 20 Mar 2030 | **Holi**, Nowruz, Spring, Lucky Week | Holi own day beats Nowruz kept day (est.) |
| 1 Nov 2027 | **Marigold week**, Masquerade, Diwali, Harvest | Muertos own day |
| 2 Nov 2027 | **Marigold week**, Masquerade, Harvest | Muertos kept day |
| 3 Nov 2027 | Marigold week, Masquerade, Harvest | rank 4: own day 2 days off against 3 |
| 2 Nov 2029 | **Marigold week**, Masquerade, Diwali, Harvest | Muertos kept day |
| 3 Nov 2029 | Marigold week, Diwali, Masquerade, Harvest | rank 4: own days 2, 2, 3 days off; Marigold and Diwali are both observances, and both windows are 7 days, so the earlier start wins |
| 13 Feb 2029 | **Lantern Season**, Eid, Friendship Day | Lunar New Year's Day beats Eid's eve (est.) |
| 14 Feb 2029 | **Eid**, Friendship Day, Lantern Season | Eid's own day (est.) beats Friendship Day's |
| 15 and 16 Feb 2029 | **Eid**, Friendship Day, Lantern Season | Eid kept days |
| 3 Feb 2030 | **Lantern Season**, Eid | New Year's Day beats Eid's eve (est.) |
| 4 Feb 2030 | **Eid**, Lantern Season | Eid own day |
| 24 Dec 2027 | **Hanukkah**, Christmas | first night |
| 25 Dec 2027 | **Christmas**, Hanukkah | Christmas Day |
| 26 Dec 2027 | **Kwanzaa**, Hanukkah, Christmas | Kwanzaa's first day |
| 27 Dec 2027 to 1 Jan 2028 | **Kwanzaa** and **Hanukkah take turns** | both kept every one of these days (Hanukkah on 28 and 30 Dec and 1 Jan) |
| 26 Dec 2030 | **Kwanzaa**, Hanukkah, Christmas | as 2027 |
| 27 and 28 Dec 2030 | Kwanzaa on the 27th, Hanukkah on the 28th | turns |
| 24 Dec 2033 | Eid, Hanukkah, Christmas (all kept) | three families' days at once; turns (section 2 keeps all three dressed) |

**The new years that lose their own day under nearest-own-day alone.** Nowruz falls on 20 March (est.) in 2028, 2029, 2032 and 2033, which is also Spring
Bloom's own day; #851's tie goes to the earlier window, so Spring would show on a family's new year. Here Nowruz is rank 1 and Spring rank 4.
Lantern Season, Diwali and Eid show on their own days in every year 2027 to 2035 with these tables.

**Every case 2027 to 2035 where a holiday does not take the home line on its own day** (found by running the rule over every day with a throwaway script, not committed):

| Day | Who loses | To | Judgement |
|---|---|---|---|
| 14 Feb 2029 | Friendship Day | Eid (est.) | right: an observance over a named day. Friendship Day shows on the home only on 11 Feb that year |
| 14 Feb 2033 | Friendship Day | Lantern Festival (est.) | same |
| 17 Mar 2033 | Lucky Week | Holi's day after (est.) | same |
| 31 Oct 2035 | Masquerade | Diwali's day after (est.) | same; Masquerade never takes the home line in 2035 |
| 25 Dec 2035 | Hanukkah's first night | Christmas Day | one of two must; Hanukkah has eight more days |

Spring Bloom, a season theme, takes the home line on no day in 2030 or 2032. It is still named in the Menu, with its shelf, bed and keepsake as usual.

**What changes for the two live holidays.** Today Christmas and Hanukkah go by nearest own day. Under this rule Hanukkah's later nights keep the home line
unless it is 24 or 25 December. In the whole table that changes 11 days from Christmas to Hanukkah: 26 Dec 2027; 19 and 20 Dec 2028; 23 and 26 Dec 2030;
17 Dec 2031; 21 to 24 Dec 2033; 26 Dec 2035. No day changes the other way, and none before 26 Dec 2027. (24 Dec 2033 is a day of turns.)

## 2. Caps: decor in a place, find hunts in a walk

**Decor: two holiday sets in a place.** Take the first two in the ranked list that dress that place.

- A third is dressed only when leaving it out would drop a holiday on its **own or kept day**. In the tables that is 24 Dec 2033 only, and only where
  Christmas, Hanukkah and Eid all dress the same place. The place's draw budget is measured with three; a budget is never raised for it (if it does
  not fit, take turns there like the home line).
- Winter Lights' strings and snow-stars are the ground layer and do not count. A Solstice layer dresses a place only if fewer than two sets are there.
- **Never side by side**, whatever the count: Harvest with Masquerade; Harvest with Marigold week; Masquerade with Marigold week. Only the first in the
  list is dressed. (Harvest's ban list, and the quiet week.) Mid-Autumn keeps its own rule of one moon per place (mid-autumn D10).
- An errand's own object (Spring's seed bed, Mid-Autumn's three spots) is not a decor set and is always there in its window.

**Finds: two a walk, whatever is open** (`FINDS_A_WALK = 2`, as `shareFindCap`). One each to the first two in the ranked list that have finds in this
place; with only one such holiday, both are its own. Winter Lights' snow-star stays on top, as today. A Solstice find takes a slot only if one is free.
The room seed chooses the spots and, where a holiday has two kinds (dreidel or gelt), the kind; the ranked list chooses the holiday.

**Not counted as find hunts:** tended spots and deeds (seed bed, seedling, Mid-Autumn). **At most one walk-long round** (the Knock-Knock Round is the
only one); it is not offered while Marigold week is open (1 to 7 Nov), so it ends on 31 October. The monthly hunt (`?monthly=1`) is separate.

**One thing for the owner** (4, choice 6): today only **one** find counts per walk across Christmas and Hanukkah (one shared walk-log key,
`src/world/holidayfinds.js` `WALK_KEY`). On a shared day the first thing picked up uses up the other family's count for that walk.

## 3. What the Settings pick and `?holiday=` override

Strongest first:

1. **Settings "Off"**: no flair, no decor, no finds, whatever the address says. The shop shelf and owned pieces are unaffected.
2. **`?holiday=<id>`** (testing, and a family that wants another date): only that holiday is open, the others are closed. `?holiday=off` closes all.
   Ranking is moot. `&night=` stays Hanukkah's.
3. **A Settings pick of a holiday that is open** (this device): it alone has the home line, the decor and the finds. The ranking, the turns and the "never
   side by side" pairs do not apply, because only one is shown. The Menu still names the others; shelves, errand objects, keepsakes and the snow-star are
   unaffected. A pick outside its window behaves as Automatic.
4. **Automatic**: section 1.

Notes for builders: a layer (Solstice) is not a Settings choice (solstice D8), so a list derived from `HOLIDAY_IDS` (#851) must leave it out, and a pick
of something else hides it. `decorSet` today knows only Christmas and Hanukkah picks; it takes the ranked list instead. #1013 (open) fixes the walk's
loader for other picks.

## 4. Fairness, and what only the owner can decide

The rules above rest on: a real day beats a theme or an ordinary window day; no observance is ranked by its id, its age in the game or its shop shelf;
two real days at once are shared by turns; a guessed date outranks nothing; and the Settings pick is always the family's last word.

Known limits: one home line cannot name two families at once, so on a day of turns one is on the home and one in the Menu. A one-day error in an estimated
table moves a rank-1 day (verify the tables). Two devices set to different picks in a shared walk can plan different finds; that exists today and is not
changed here.

| # | Choice | Recommendation |
|---|---|---|
| 1 | Adopt "a real day first" (rank 1 and 2) instead of nearest own day alone | **Yes.** Without it Nowruz loses its own day in four years of nine |
| 2 | The kept days and kinds in 1.2 | **Adopt as the starting table**, and have each row read by someone who keeps the day before its build |
| 3 | Two real days at once: take turns, or put both on one line, or the earlier start keeps it | **Take turns.** One line cuts off on a phone (Cat Day D12), and "earlier start" would hide all of Kwanzaa in 2027 |
| 4 | Change the live Christmas and Hanukkah days (11 days, 2027 to 2035) | **Yes**, one rule for all; the first is 26 Dec 2027 |
| 5 | Decor: two sets, a third only on a shared real day | **Yes**; strictly two would leave out one family's decor on 24 Dec 2033 |
| 6 | Count one find per walk **for each holiday** instead of one for all | **Yes**; it is the walk log, not the save |
| 7 | Marigold week closes Masquerade's decor and round on 1 Nov | **Yes**, so the quiet week starts clean (review finding 9). The corner's wording is a separate read (day-of-the-dead D12) |
| 8 | Friendship Day gives its own day to Eid (2029, est.) and the Lantern Festival (2033, est.) | **Yes.** The alternative, named days above kept days, would put them over a new year |
| 9 | A "quiet holidays" Settings choice (the review's idea) | **No.** "Off" and the single pick already do this |

Not covered here, and still open in the review: date sources (finding 4), equal shelves and places (6), the save step (8). Anything that changes the save is
unaffected by this document.

## 5. Lines in the existing designs that this replaces or that are stale

Do not rewrite them now; a holiday's build reads this document first. Line numbers are as of 2026-12-10. All are under `docs/superpowers/specs/`.
"Format" means the spec cites an old `SAVE_FORMAT`; it is 12 today, 11 is held for the den packs, the world ids take 13, and the holiday step takes the next free number.

| Design | Line | Stale or replaced |
|---|---|---|
| holiday-merch | 113 | "nearer holiday, ties to the one that began first" is now section 1 |
| holiday-calendar | 70-73 | D1: nearest own day is only the rank-4 order; "the short named week always wins" and "no pair ties" do not hold |
| holiday-calendar | 82, 85-86 | Masquerade does not show on 1 and 2 Nov; Kwanzaa does not take every Hanukkah night from 26 Dec |
| holiday-calendar | 124-126 | D6: decor and finds caps are section 2 |
| holiday-calendar | 128-148 | "format 10" |
| holiday-calendar | 160-161 | "no pair ties on both own day and start" is false |
| valentine | 19, 124 | format |
| valentine | 34 | "No overlap with any other holiday" (Lantern Season, Eid) |
| lunar-new-year | 18 | format |
| lunar-new-year | 50 | nearer-holiday tie to the earlier window; replaced |
| spring-bloom | 32 | "overlaps no holiday" (Lucky Week, Holi, Nowruz) |
| spring-bloom | 75 | format |
| summer-splash | 35 | "overlaps no holiday" (Solstice) |
| summer-splash | 76 | format |
| harvest-moon | 30 | "the home never shows two holidays at once" |
| harvest-moon | 72 | "windows never overlap Winter Lights, Christmas or Hanukkah" is true but reads as no overlap at all (Masquerade, Diwali, Muertos, Mid-Autumn) |
| moonlit-masquerade | 20 | format |
| moonlit-masquerade | 48 | `ownDay('harvest') = 1 Nov` misfires; section 1 |
| moonlit-masquerade | 49 | replacing Harvest stands; also Marigold week replaces Masquerade from 1 Nov |
| diwali | 20 | format |
| diwali | 55-56, 59 | "short week outranks long season", "middle day nearer", and the find-cap wording; sections 1 and 2 |
| kwanzaa | 27 | format |
| kwanzaa | 43 | "existing nearer-holiday rule"; it takes turns with Hanukkah |
| cat-day | 98, 163 | format |
| mid-autumn | 18, 120 | format; "the short window wins every day" is now by rank (same result in these tables) |
| st-patricks | 38, 149 | home shows Lucky Week 14 to 18 Mar and Spring from 19: Holi's and Nowruz's kept days can take these |
| st-patricks | 39 | "Holi: no spec; 2030 only": there is a spec, and with its window it overlaps 2027, 2028, 2030 and 2033 (est.) |
| st-patricks | 95, 98 | format |
| earth-day | 101 | format |
| eid | 16 | format |
| eid | 68-73 | D4's rules 2 to 5 are sections 1 and 2 |
| holi | 17 | format |
| holi | 67 | "Eid would meet Holi only in 2037 or 2038": unverified, and Eid is expected in November then |
| holi | 71 | worked 2027 days: 21 Mar is Nowruz (own day), 22 and 23 Mar Holi, 24 and 25 Mar Holi by nearest own day |
| nowruz (branch `holiday-nowruz-design`) | 66 | D4's "tie to the shorter window" is not needed |
| day-of-the-dead (branch `holiday-day-of-the-dead-design`) | 48 | "later short week replaces the earlier" is section 2's pair rule |
| solstice (branch `holiday-solstice-design`) | 84, 109 | stands; a layer yields its decor and find slot (section 2) |

## 6. Test cases for the builder

Add these as rows in `test/holidayflair.test.js` (the ranked list), `test/holidaydecor.test.js` (caps and pairs) and `test/holidayfinds.test.js` (finds), over
test-only future ids as #851 does. **#851's expected rows change** where they say Kwanzaa for every day 26 to 31 Dec 2027 and 26 to 28 Dec 2030: that is
this design changing the rule, not a weakened test; replace them with the turn rows. All dates but Hanukkah, Christmas and the fixed days are estimates,
so tests should supply their own tables.

| # | Date | Open | Expect |
|---|---|---|---|
| T1 | 19 Mar 2027 | spring, stpatricks, nowruz (day 21), holi (day 22) | spring, stpatricks, nowruz, holi |
| T2 | 20 Mar 2027 | same | nowruz first |
| T3 | 22 Mar 2027 | spring, nowruz, holi | holi first |
| T4 | 20 Mar 2030 | spring, stpatricks, nowruz (day 21), holi (day 20) | holi, nowruz, spring, stpatricks |
| T5 | 20 Mar 2028 | spring, stpatricks, nowruz (day 20) | nowruz first |
| T6 | 31 Oct 2027 | masquerade, diwali (day 29), harvest | masquerade, diwali, harvest |
| T7 | 1 Nov 2027 | muertos, masquerade, diwali, harvest | muertos, masquerade, diwali, harvest |
| T8 | 3 Nov 2029 | muertos, masquerade, diwali (day 5), harvest | muertos, diwali, masquerade, harvest |
| T9 | 4 Nov 2029 | muertos, diwali, harvest | diwali first (kept day) |
| T10 | 13 Feb 2029 | lunar (day 13), eid (day 14), valentine | lunar, eid, valentine |
| T11 | 14 Feb 2029 | same | eid, valentine, lunar |
| T12 | 24 and 25 Dec 2027 | christmas, hanukkah | hanukkah, then christmas |
| T13 | 26 Dec 2027 | christmas, hanukkah, kwanzaa | kwanzaa first, christmas after hanukkah |
| T14 | 27 to 31 Dec 2027 | hanukkah, kwanzaa | the first entry alternates every day: kwanzaa 27, hanukkah 28, kwanzaa 29, hanukkah 30, kwanzaa 31 |
| T15 | 20 Dec 2028 | christmas, hanukkah | hanukkah first (changed from today) |
| T16 | 25 Dec 2035 | christmas, hanukkah (first night) | christmas first |
| T17 | 24 Dec 2033 | christmas, hanukkah, eid | all three dressed in a place all three use; 2 finds, from the first two |
| T18 | any | a fallback-year window against a real kept day | the kept day first |
| T19 | 1 Nov 2027 | decor in the Neighborhood | muertos only of muertos, masquerade, harvest |
| T20 | 31 Oct 2027 | decor in the Neighborhood | masquerade, not harvest |
| T21 | any day, 4 open with finds in one place | finds | 2, one each to the first two; snow-star on top in winter |
| T22 | T13 with Settings pick `hanukkah` | home, decor, finds | hanukkah only; Menu names the others |
| T23 | T13 with Settings `off` and `?holiday=kwanzaa` | all | nothing shown |
| T24 | T13 with `?holiday=christmas` | all | christmas only |
| T25 | sweep, every day 2027 to 2035 | all ids | a rank-1 holiday is first unless another rank-1 is; at most 2 finds; at most 2 decor sets a place except as in T17 |
| T26 | sweep | `HOLIDAY_IDS` shuffled | the same list every day |

Build order: after #851 merges, one job adds the kinds and kept days as data beside the own days, the rank function, and these tests. No visible change
until a third id is listed, except the Christmas and Hanukkah days from 26 Dec 2027.
