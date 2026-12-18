# Review: does docs/holiday-windows.md still match src/holidays.js and the holiday shelves?

Checked at `8c22b0b4e` (main, 2026-12-17). Read only apart from this note. Compared `docs/holiday-windows.md` with
`src/holidays.js`, `test/holidays.test.js` (the generator, lines 172-226), `src/foundwear/holidaywear.js` (`HOLIDAY_CATALOG`),
`features/editions.json` and the holiday designs under `docs/superpowers/specs/`. **No correction to the doc was needed.**

| Claim (docs/holiday-windows.md) | Verdict | Evidence |
|---|---|---|
| Table is what the generator writes today | true | `npx vitest run test/holidays.test.js -u` (51 tests pass) left `git status` clean: the file is byte-identical. |
| Years 2027 to 2036, 182 lines | true | `FIRST = 2027, LAST = 2036` in the test; the table (`HANUKKAH_FIRST_NIGHT`) runs to 2035, so only 2036 is a fallback row. |
| Only `winter`, `christmas`, `hanukkah` have a window | true | `HOLIDAY_IDS`, `src/holidays.js:15`; the other seven ids are listed from `OWN_DAY_FIXED` and say "not in the game yet". |
| Window is first to last day, both included | true | `holidayWindow` returns `[from, to)`; the generator prints `to` minus one day. Winter 1 Dec to 6 Jan, Christmas 1 to 26 Dec, Hanukkah first night plus 8 days (`HANUKKAH_SPAN_DAYS = 9`). |
| Shelf opens 7 days before, only for a holiday that sells something | true | `SHELF_LEAD_DAYS = 7` (`:16`); `winter` has no catalog season so it shows "-", Christmas and Hanukkah show a shelf date. |
| Own day column | true | `holidayOwnDay` (`:82`): Christmas 25 Dec, Hanukkah its first night, Winter Lights none, the rest from `OWN_DAY_FIXED`. |
| "(fallback)" beyond the Hanukkah table | true | `HANUKKAH_FALLBACK` (`:39`, 5 Dec for 14 days); only 2036 is outside the table and shows `5 Dec to 18 Dec (fallback)`. |
| "Three or more open" counts windows only, not shelves, not unbuilt holidays | true | The generator calls `activeHolidays(t, { override: NONE })` with no lead, and only `HOLIDAY_IDS` can be active. |
| `TABLE_YEARS_AHEAD` (`:41`) | not in the doc | Table reaches 2035, which is past 2026 + 8 = 2034, so the test that holds the owner to it is satisfied. |
| `features/editions.json` | no `?holiday` problem | The `weather-time` line (103) lists `?holiday` and `?night`; no line claims another holiday is in the game. |

## Designs that say a holiday is in the game

None. `HOLIDAY_IDS` is still only `winter`, `christmas`, `hanukkah`. Of the 38 specs under `docs/superpowers/specs/` that mention
"holiday", every spec for another holiday (Valentine, Lunar New Year, Spring Bloom, Summer Splash, Cat Day, Harvest Moon,
Masquerade, Diwali, Kwanzaa, Eid, Holi, Nowruz, Mid-Autumn, Songkran, St Patrick's, Solstice, Earth Day, Day of the Dead, New
Year moment) has a "Status: DESIGN ONLY" line, with no code. The Christmas, Hanukkah and Winter Lights specs
(`2026-11-27-holiday-merch-design.md`, `2026-12-03-light-the-lights-design.md`) cover holidays that are in the game; the
second still says "Not built", which is a status question for that design, not for this table. The rest only mention holidays in passing.
`2026-12-10-holiday-calendar-design.md` and `holiday-day-rules-design.md` are planning documents, not claims.

## Follow-up (not done here)

Whether `2026-12-03-light-the-lights-design.md` ("APPROVED ... Not built") is still unbuilt was not checked; it is outside this table.
