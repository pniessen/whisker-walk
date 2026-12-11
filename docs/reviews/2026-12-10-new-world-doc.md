# Does `docs/new-world.md` still describe how a world is added? (2026-12-10)

The document read against `scripts/newworld.mjs` (gen), `scripts/newworld-promote.mjs` (promote), the tables, the tests and Harvest Hollow's commits.
Stale sentences are fixed in the same pull request. No code or test changed. The generator's code was reviewed separately (`2026-12-10-newworld-generator.md`).

**How it was checked:** reading, plus a `--dry` run of each command (a made-up id for the first, `hollow` for `--promote`; nothing was written). No real generation or promotion was run.
Line numbers for `docs/new-world.md` are not given, as this pull request moves them.

**Since this was written** (merging `main`): save format 14 reserved the rest of the build ladder's ids, so what is said below about "three" reserved ids and format 13 is
history; `docs/new-world.md`, "Reserved ids", has the list. Finding 2 below is fixed on `main`: the generator no longer writes "no walks key" for a reserved id.
The line numbers into the generator are from before that merge.

## The generator

| What the document says | Verdict | What settles it |
|---|---|---|
| `--id`, `--name`, `--desc`, `--dry` | matches | gen:245-253 |
| `--root DIR` | missing, added | gen:225 |
| `--write-golden` | matches (named, with the test's header) | gen:250; `test/newworld.test.js:3` |
| No catalog row, map place, gate or save change | matches | gen:60 |
| No walks key | **stale** for a reserved id, fixed | gen:51, :60, :81 |
| Edits: `areas.js`, `devworlds.js`, `STAGED_AREAS`, manifest, editions, `KNOWN_GAPS` | matches | gen:54-67, :85 |
| Edits: `coop/table.js`, `holidayspots.js`, three hand lists in tests | missing, added | gen:68-79 |
| `walk.js` reads `devworlds.js` and is not edited again | matches | `src/game/walk.js:267` |
| The five created files | matches | gen:42-48 |
| Refuses a taken world or `?switch`, or a quoted name; writes nothing on a lost anchor | matches (it also refuses a bad id, a file already there, and quotes in `--desc`) | gen:34-49 |
| Two `pois`, a `goalTypes` list | matches | `<id>plan.js` and `<id>.js` templates in gen |
| "The first world made this way is Harvest Hollow" | **stale**, fixed: the Hollow was wired by hand first (`bce8eb4f`), the generator extracted from it two minutes later (`02500f4f`) | gen:7 |

## `--promote`

| What the document says | Verdict | What settles it |
|---|---|---|
| `--region`, `--map` (1840 x 920, 168 apart), `--gate`, `--icon`, `--land`, `--dry` | matches (`--map` is also kept 84 inside the edge) | promote:11, :17-20, :43-54 |
| `--root DIR` works here too | missing from this usage line, left | gen:225 |
| What it writes | matches | promote:68-93 |
| "It changes nothing in the save" | **stale** wording, reworded: it writes no save code and needs no bump, but see finding 1 | promote:41; `src/progsanitize.js:485`, `src/progfields.js:118` |
| The reserved ids; a fourth is a save step | matches | `src/reservedplaces.js:4`; `src/saveformat.js:10` (13) |
| "Still by hand" | matches what it prints | promote:98-103 |
| Tests that pin the map ("some tests") | incomplete, left: `test/worldmap.gates.test.js` and `test/yarnspots.test.js` also needed work in the earlier trial | earlier review, "trial promotion" |
| `--promote testmeadow --write-golden` | matches | gen:232-235 |

## Steps, the row, the tables

| What the document says | Verdict | What settles it |
|---|---|---|
| Step 1, the row, sorted, key order, blank lines | matches | `test/worldmanifest.test.js` ("the file"); `manifestText` in `scripts/manifest-from-today.mjs` |
| Step 2, run the manifest test | matches | same test |
| Steps 3 and 4 | matches | |
| A new walks key or story record is a save change | **stale** for the three reserved ids, fixed | `docs/save-format.md`, format 13 |
| Every field required; `budget`, `flag`, `gate`, `id`, `jobs`, `map`, `modules`, `region`, `storyPlace`, `storyRecord`, `walksKey` | matches | `src/types/worlds.d.ts`; the test's "each row says what its tables say" |
| `nameKey` | missing the Secret Garden's `DEN_HOP.name` and null, added | test, "nameKey points at a name" |
| The hand tables | matches for what the manifest test checks | `TABLES`, `test/worldmanifest.test.js:38` |
| "What this test does not check": files and symbols named | all exist | `src/world/areas.js`, `GATEWAYS`, `TELE_ENDS`, `areaShown`, `STORY_DONE_STEP`, `JOBS_KEY` |
| ...the list itself | missing: a `COOP_READY` row for a catalog place; a `WINTER_STRINGS` entry for every loader (a hand adder needs both) | `test/areacoverage.test.js:24`; `test/holidaylightsdecor.test.js:155` |
| `manifest-from-today.mjs` | matches | the script's header |
| CLAUDE.md's editions line for a new place or `?switch` | matches: both commands write it | gen:67; promote:81 |

The save step reserves **three** ids (`hollow`, `bonebrook`, `lakefen`), not every world a ladder might name. A world with another id still needs its own save-format step.

## Findings in the generator (not changed here)

1. A promotion widens what the sanitizer keeps for the new id (today's place, a race, gifts, holiday finds), because those go by `CATALOG.areas` and not by the reserved list. An older build drops them. `docs/save-format.md` format 13 says this for today's place. This was finding 2 of the earlier review.
2. For a reserved id the generator still writes "no walks key" into the comments it adds to `areas.js` and `<id>.js` (gen:54 and the world template), and the file's header says the same (gen:2). Part of finding 8 of the earlier review.
