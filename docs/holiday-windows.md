# Holiday windows and own days, 2027 to 2036

GENERATED from `src/holidays.js` by `test/holidays.test.js`; do not edit by hand. After a calendar change, run
`npx vitest run test/holidays.test.js -u` and commit the result.

- **Window:** first to last day, both included, on the device's own calendar. A date in another year says which.
  Only ids in `HOLIDAY_IDS` (`winter`, `christmas`, `hanukkah`, `kwanzaa`) have a window. The others say "not in the game yet".
- **Shelf opens:** 7 days before the window, for a holiday that sells something. It closes with the window.
- **Own day:** `holidayOwnDay`, the day the home screen ranks by when windows overlap.
- **(fallback):** the year is past the Hanukkah date table, so the date is a stand-in and not the real one.
- **Three or more open:** counts only windows that are in the game. Designed holidays that are not built are not counted, and
  nor are shelves or the monthly events. The designs under `docs/superpowers/specs/` discuss those overlaps.

## 2027

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2028 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 24 Dec to 1 Jan 2028 | 17 Dec | 24 Dec |
| `kwanzaa` | 26 Dec to 1 Jan 2028 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 24 Dec to 25 Dec (`winter`, `christmas`, `hanukkah`)
- **4 open:** 26 Dec (`winter`, `christmas`, `hanukkah`, `kwanzaa`)
- **3 open:** 27 Dec to 31 Dec (`winter`, `hanukkah`, `kwanzaa`)

## 2028

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2029 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 12 Dec to 20 Dec | 5 Dec | 12 Dec |
| `kwanzaa` | 26 Dec to 1 Jan 2029 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 1 Jan (`winter`, `hanukkah`, `kwanzaa`)
- **3 open:** 12 Dec to 20 Dec (`winter`, `christmas`, `hanukkah`)
- **3 open:** 26 Dec (`winter`, `christmas`, `kwanzaa`)

## 2029

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2030 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 1 Dec to 9 Dec | 24 Nov | 1 Dec |
| `kwanzaa` | 26 Dec to 1 Jan 2030 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 1 Dec to 9 Dec (`winter`, `christmas`, `hanukkah`)
- **3 open:** 26 Dec (`winter`, `christmas`, `kwanzaa`)

## 2030

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2031 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 20 Dec to 28 Dec | 13 Dec | 20 Dec |
| `kwanzaa` | 26 Dec to 1 Jan 2031 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 20 Dec to 25 Dec (`winter`, `christmas`, `hanukkah`)
- **4 open:** 26 Dec (`winter`, `christmas`, `hanukkah`, `kwanzaa`)
- **3 open:** 27 Dec to 28 Dec (`winter`, `hanukkah`, `kwanzaa`)

## 2031

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2032 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 9 Dec to 17 Dec | 2 Dec | 9 Dec |
| `kwanzaa` | 26 Dec to 1 Jan 2032 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 9 Dec to 17 Dec (`winter`, `christmas`, `hanukkah`)
- **3 open:** 26 Dec (`winter`, `christmas`, `kwanzaa`)

## 2032

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2033 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 27 Nov to 5 Dec | 20 Nov | 27 Nov |
| `kwanzaa` | 26 Dec to 1 Jan 2033 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 1 Dec to 5 Dec (`winter`, `christmas`, `hanukkah`)
- **3 open:** 26 Dec (`winter`, `christmas`, `kwanzaa`)

## 2033

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2034 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 16 Dec to 24 Dec | 9 Dec | 16 Dec |
| `kwanzaa` | 26 Dec to 1 Jan 2034 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 16 Dec to 24 Dec (`winter`, `christmas`, `hanukkah`)
- **3 open:** 26 Dec (`winter`, `christmas`, `kwanzaa`)

## 2034

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2035 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 6 Dec to 14 Dec | 29 Nov | 6 Dec |
| `kwanzaa` | 26 Dec to 1 Jan 2035 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 6 Dec to 14 Dec (`winter`, `christmas`, `hanukkah`)
- **3 open:** 26 Dec (`winter`, `christmas`, `kwanzaa`)

## 2035

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2036 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 25 Dec to 2 Jan 2036 | 18 Dec | 25 Dec |
| `kwanzaa` | 26 Dec to 1 Jan 2036 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 25 Dec (`winter`, `christmas`, `hanukkah`)
- **4 open:** 26 Dec (`winter`, `christmas`, `hanukkah`, `kwanzaa`)
- **3 open:** 27 Dec to 31 Dec (`winter`, `hanukkah`, `kwanzaa`)

## 2036

| id | Window | Shelf opens | Own day |
|---|---|---|---|
| `winter` | 1 Dec to 6 Jan 2037 | - | - |
| `christmas` | 1 Dec to 26 Dec | 24 Nov | 25 Dec |
| `hanukkah` | 5 Dec to 18 Dec (fallback) | 28 Nov | 5 Dec (fallback) |
| `kwanzaa` | 26 Dec to 1 Jan 2037 | - | 26 Dec |
| `valentine` | not in the game yet | - | 14 Feb |
| `spring` | not in the game yet | - | 20 Mar |
| `summer` | not in the game yet | - | 21 Jun |
| `catday` | not in the game yet | - | 8 Aug |
| `harvest` | not in the game yet | - | 22 Sep |
| `masquerade` | not in the game yet | - | 31 Oct |

- **3 open:** 1 Jan (`winter`, `hanukkah`, `kwanzaa`)
- **3 open:** 5 Dec to 18 Dec (`winter`, `christmas`, `hanukkah`)
- **3 open:** 26 Dec (`winter`, `christmas`, `kwanzaa`)
