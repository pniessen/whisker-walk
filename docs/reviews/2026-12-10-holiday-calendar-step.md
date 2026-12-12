# Review: the shared holiday calendar step and the holiday save cap (#851, #776, #788), 2026-12-10

Read together against `docs/superpowers/specs/2026-12-10-holiday-calendar-design.md` (C0 in its section 6), `main` at `03004559c`.
PR heads: #851 `3f01272ce` (holiday-c0-calendar-step), #776 `fe8bb8c7c` (holiday-cap-256), #788 `552bcd8e6` (fix-holiday-year-range).
All three were open, mergeable with `main` and green in CI. Report only: no code was changed.

**Short answer:** nothing here changes what a child sees today, and nothing here loses an earned piece or a Settings pick.
Two things want fixing before they bite: #851 misses one hardcoded list of holiday names (finding 1), and two open PRs both
want save format 11 while #776 takes 12 (finding 2).

## Findings

Severity: **medium** a player would see something clearly wrong, or a save guard would not work; **low** rare, cosmetic,
or a gap the next holiday build would fall into. "Latent" means it shows only once a new holiday id is listed.

| # | PR | Where file:line | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #851 | `src/game/walk.js:335` (not touched by the PR) | #851 lets Settings hold any listed id, but the walk loads the holiday chunk only when the pick matches `/^(auto\|christmas\|hanukkah)$/`. | Latent. A child who once picked, say, Harvest Moon gets no holiday decorations, finds or snow-stars on walks, also in December (the flair and `decorSet` would have fallen back to Automatic). The pick is saved, so it stays like that. | medium (latent) | Reported |
| 2 | #776 (with #853, #584, #774) | `src/saveformat.js:10`; `docs/save-format.md:61-62` | Of the three reviewed PRs only #776 bumps `SAVE_FORMAT` (10 to 12). Open PR #853 also claims 11, as do #584 and #774; #776 reserves 11 for #584 only and asks only #584 to renumber. A trial merge with #853 conflicts in `saveformat.js`, `save-keys.json` and `save-format.md`, so it cannot pass silently, but "keep 12" is the wrong answer for whichever lands second. | If #853 or #584 lands after #776 and keeps 12 (or 11), a tab still running the #776-only build does not hold back, and can drop the new ids when it writes the cloud save. | medium | Reported |
| 3 | #851 | `src/ui/homesettingsview.js:65` | The Settings choice is the id with a capital letter. | Latent. "Valentine" (the game calls it Friendship Day), "Lunar" (Lantern Season), "Catday", "Harvest", "Masquerade". | low (latent) | Reported |
| 4 | #851 | `src/ui/holidayflair.js:143` (head of the PR) | The Menu line is the shown greeting **plus** `others.slice(0, 3)`: up to four. The PR text and the design (D1) say three. | Latent. Four greetings in a row when four holidays are open. | low (latent) | Reported |
| 5 | #851 | `src/world/holidayfinds.js:41` | `shareFindCap` is called by no production code; `planHolidayFinds` still knows only Christmas, Hanukkah and snow-stars. It also takes the first two in shown-first order, which follows the device's Settings pick, while Lunar's D4 (which D6c generalises) says the room seed chooses, so both devices agree. With three open, the third never gets a find. | Nothing today. A build that wires it as is could put different finds on two devices in one room, or starve one holiday for a whole week. | low (latent) | Reported |
| 6 | #851 | `src/holidays.js:75` (head of the PR) | Lunar and Diwali have no own day (the design's D1 asks C0 to give every id one; the PR says it left them to their builds), and no test requires a listed id to have one. | Latent. If a build lists `lunar` or `diwali` and forgets the row, that holiday loses every shared day to any other: the bug C0 exists to fix. | low (latent) | Reported |
| 7 | #851 and #788 | `test/holidays.test.js` (end of file) | Both append a `describe` block at the same spot; the second to merge conflicts. `src/holidays.js` merges cleanly. | Nothing. Resolution: keep both blocks. | low (process) | Reported |

## Save-format trap check: **holds** for #776

- `test/fixtures/save-keys.json`: entries 1 to 10 are byte-for-byte the same as on `main`; the new entries 11 and 12 are each byte-for-byte `main`'s entry 10 (1014 bytes). No new key.
- `SAVE_FORMAT` is bumped once among the three PRs (#776, 10 to 12). #851 and #788 touch neither `saveformat.js` nor the fixture. The number clash with PRs outside this review is finding 2.
- A record under the cap comes out of the sanitiser with the same keys in the same order. Over the cap the newest are kept (later year, then later in the record).

## Checked, nothing found

- **Windows.** Every live id is open at its first millisecond and its last, 2026 to 2036. Hanukkah 2027 runs 24 Dec to 1 Jan 2028 and `holidayYear` / `nightOf` look back a year for it. 2035 spans New Year the same way. 2036 uses the 5 Dec fallback (5 to 18 Dec).
- **The home flair today.** With all three PRs merged, `pickHoliday` gives the same `id`, `other` and `night` as `main` on every day from 2000 to 2100 for `auto`, `christmas`, `hanukkah` and `off` (a throwaway probe, 0 differences, in this VM's time zone).
- **#851's own days and overlap tests** against the design's section 1 and D2: they agree. The days the design does not state (Masquerade and Diwali 2029 and 2030) follow the nearest-own-day rule.
- **Existing pick and pieces.** Settings still offers `auto`, `christmas`, `hanukkah`, `off`, so a stored pick is kept. No accessory or key is renamed.
- **Cap 256 against the other limits.** The mask (`0xff`), the find counts, the spring range and the winter map are unchanged; the one ceiling covers both records and both merges, and `mergeSaves` stays at 256. No holiday row was found in `supabase/migrations`. A device clock set far ahead could make keys that outrank real ones, but only after 256 keys, which is many years of play.
- **Wrong clock (#788).** 1970, 2100 and an invalid date give no window year, shelf, candles or earning. 1 Jan 2000 is closed and 6 Jan 2100 is open, as the PR says. With a pinned `?holiday=` and a 1970 clock the decorations still show and nothing is saved: testing only.
- **`?holiday=` in production.** It was live before these PRs and none of them changes `parseOverride`. It needs typing into the address bar; no code was found that builds a shared link from the current address, and the manifest's `start_url` is `.`.
- **Per-frame work.** None added. The flair runs on a home or Menu render, not per walk frame; the find update loop is unchanged.
- **Ids against editions and shop.** No id is made live. `catday` and `kwanzaa` have an own-day row but no window, save name or shop piece, so the rows do nothing.
- **Tests changed to fit code.** None: the three PRs only add tests (and one import line).
- **Merged together.** #851 + #776 + #788 (finding 7's conflict resolved by keeping both blocks): the holiday, save-format, save-keys, settings, editions and catmerge tests pass, 27 files, 716 tests (this includes my 3 probe tests).

## Notes for the next holiday build (not defects of these PRs)

- `greeting` (`src/ui/holidayflair.js:41-44`) answers "Happy Winter Lights!" for every id but Christmas and Hanukkah, and the badge is the snow one. Each build needs its own.
- `decorSet` and its copies in the place festivals know only Christmas and Hanukkah.
- When `harvest` (or another already-held name) joins `HOLIDAY_IDS`, `SAVE_HOLIDAYS` lists it twice; #776's test helper `many(n)` would then make fewer than `n` keys and fail. De-duplicate in the same line.
- `KEY_RE` is a written-out list: a listed `lunar`, `diwali`, `catday` or `kwanzaa` would not survive a save until a format step adds it. The design calls that step "format 10", which is now taken; it needs a new number.

## Suggested fix jobs

| name | files | done when |
|---|---|---|
| `holiday-walk-gate-any-pick` (finding 1; best inside #851) | `src/game/walk.js`, a walk or holiday test | The gate is `pick !== 'off'` (or follows `HOLIDAY_DECOR`); a test shows a listed pick outside its window still dresses a December walk; `walk.js` does not grow. |
| `save-format-numbers-1210` (finding 2; HQ, at merge time) | `src/saveformat.js`, `test/fixtures/save-keys.json`, `docs/save-format.md` on #776, #853, #584/#774 | A merge order is chosen and each later PR takes the next free number (13, 14), with its own entry; no entry is edited; each PR text says so. |
| `holiday-settings-names` (finding 3) | `src/ui/homesettingsview.js`, `src/holidays.js`, a test | Each listed id has an on-screen name; a test fails a listed id without one. |
| `holiday-menu-three` (finding 4) | `src/ui/holidayflair.js`, `test/holidayflair.test.js` | The Menu line names at most three holidays; a four-open case is tested. |
| `holiday-find-cap-wire` (finding 5; with the first build that has finds) | `src/world/holidayfinds.js`, `test/holidayfinds.test.js` | `planHolidayFinds` uses the shared cap; two devices with different picks and one room seed plan the same finds; every open holiday with finds can get one. |
| `holiday-own-day-guard` (finding 6) | `test/holidays.test.js` | A test fails any id in `HOLIDAY_IDS` other than `winter` with no `holidayOwnDay`. |
| `holiday-merge-851-788` (finding 7; whoever merges second) | `test/holidays.test.js` | Both `describe` blocks are kept and the holiday tests pass. |
