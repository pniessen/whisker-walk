# Landscape map, slice 5: words and the grouped All places list (plan, 2026-12-22)

Spec: `docs/superpowers/specs/2026-12-21-landscape-map-design.md` (sections 3, 7, 9). Slice 1 data: `src/mapregions.js`, switch `src/landscapeflag.js`.
Everything is behind `?landscape=1`. With the switch off the list is today's flat list, byte for byte (a test proves it).

## What gets built

1. **`src/landscapewords.js`** (lazy, imports only `clanphrases.js`): the names of the eight regions, a catch-all group and the count
   line, as phrase-table lines (`region.name.*`), plus `regionName(id)` with every id spelled out (so the phrase scan sees each used).
   Names are short, warm and plain, and name no clan, place or series word, so one table serves both word sets (the family's set can
   still override a line in its own PHRASES). The World Tour group takes its name and its stops' names from `tourWords()`
   (`src/tour/words.js`), which already has a table for each set.
   - home "Around Home", farm "Farm Country", snow "Snow and Ice", mountains "Mountains and Forests", drylands "The Dry Lands",
     jungle "Jungle and Rivers", coast "Coast and Islands", sky "The Sky", other "More places".
2. **`src/worldwalk/listrow.js`**: one row's markup, moved out of `views.js` unchanged, so both lists share it with no import cycle.
3. **`src/worldwalk/regionlist.js`**: `groupedListHtml(model, { first, tour })`, pure strings. One `<section aria-labelledby>` per
   region that has a place (order of `REGION_IDS`): a heading, "n of m open", then the rows in the model's order. A stop with no row
   in `PLACES` (the family's house, a newer id) goes to "More places", never lost. The World Tour group lists the stops the tour
   offers, as buttons `data-wwm-tour`, only when the balloon's door (`tourSeam.open`) is installed. Secret places appear only where
   the model already has them (found), never as a gap or a count. "Back to the last place" and list-first keep working (that
   region comes first).
4. **`views.js`**: `listHtml` hands over to `groupedListHtml` when `landscapeOn()`; otherwise the same markup as today.
5. **`index.js`**: two lines: a tap on a World Tour row closes the list and calls `tourSeam.open` (the atlas page).

## Tests first (`test/landscapewords.test.js`)

- Every id of `REGION_IDS` has a name in each word set (`inEachWordSet`), non-empty, at most 24 characters, unique, with no borrowed
  word (`clan`, a `PLACE_WORDS` value) and no secret place's name.
- An unknown id gives `''`, not an error.
- Switch off: `listHtml` for a fixture model has no `<section` and no heading, and is identical to the markup before this change.
- Switch on: sections in `REGION_IDS` order; every stop appears exactly once; a stop not in `PLACES` lands in "More places"; a region
  with no stop has no section; a secret place is named only if the model holds it; each section is labelled by its heading.
- Keyboard and screen reader: every row is a `<button type="button">` in `ul > li`; heading ids are unique; in list-first the
  `here` row's region and row come first.
- World Tour group: present only when the door is installed; rows use `data-wwm-tour`; names come from `tourWords()` in both sets.
- The lazy file imports neither `render/grass.js` nor `world/natureplant.js`, and nothing in start-up imports `landscapewords.js`.
- The roster check: 73 world files today = 61 placed + 8 World Tour + 4 rooms, none missing (`test/mapregions.test.js` fails by name
  if one is).

## Gates

typecheck, typecheck:nia, anycheck, filesize (`views.js` and `index.js` are baselined: edits line-neutral or moved out), cycles,
fnlength, lint, test:quick, build + headroom (start-up unchanged), then the full suite once.

## Not in this slice

The map badges' words (slice 2 reads `regionName`). The atlas opening at one stop: it has no entry point for a stop yet, so a tour
row opens the atlas page.
