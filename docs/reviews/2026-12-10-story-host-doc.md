# Review: docs/story-host.md against the place-story host, 2026-12-10

The doc was last changed 2026-12-07. Checked against `main` at `fd416d8c8`. Docs only: no `src` or test change.
Verdicts: **matches**, **stale** (fixed in the same PR), **missing** (a line was added).

## Paths, keys, numbers and rules

| Doc says | Verdict | Settled by |
|---|---|---|
| Code in `src/placestory/` | matches | `ls src/placestory`: `host.js`, `hook.js`, `list.js`, `cards.js`, `save.js`, `cuestory.js`, `areacues.js`, `journalpage.js`, `change.js`, `merge.js` and one folder per place |
| "Old House, Market, Fairground first; up to nine" | **stale** | `src/placestory/list.js:16-103`: 12 place rows plus 5 Long Dry rows (17 rows). Reworded |
| Working example `test/helpers/teststory.js`, run by `test/placestory.test.js` | matches | both files exist |
| "`src/stories/` is the Long Leap stories' folder" | **stale** | no `src/stories/` exists (Long Leap code is `src/fairleap.js`, `src/trials/longleap-roofs.js`). Replaced by a note on the Mochi and role-quest chunks that ride beside a story (`src/placestory/hook.js:77-95`) |
| Story = `src/placestory/<place>/index.js`, lazy chunk, 30 kB gzipped at most with the host | matches | `scripts/buildjson.mjs:331-336` (`STORY_GZIP_CEILING_KB = 30`; each entry is the row's `module` plus `host.js`) |
| Row: `module`, `load`, `quiet`, `wear`, `journal` | matches, incomplete | all five are used in `list.js`; `src/types/placestory.d.ts:53-63` also has `record` and `journal.book`. Added |
| `list.js` is start-up code, data only | matches | `list.js:1-3` |
| `cards.js`: `title`, `preview`, `soFar(rec)`, `done` | matches | `cards.js` `STORY_CARDS`; `lines` is the optional fourth form (Park, Moonflower, Long Dry), already covered by the doc's Long Dry sentence |
| `src/cat/foundneck.js` etc. for the wear look; the row alone makes catalogue entry and ownership | matches | file exists; `src/placestory/save.js:54-61` |
| Place ids (11 listed) | **stale** | `src/placestory/save.js:23` `STORY_PLACE_IDS` also has `snowville`, `longdry`, `mochi` and the reserved ids (`src/reservedplaces.js:4`: `hollow bonebrook lakefen`) |
| "A new id needs a change to `save.js`" | **stale** | the file is `src/placestory/save.js`, and the change is a save-format step (`reservedplaces.js:1-3`). Reworded |
| Seaside row only with `?raft=1` (`src/raftflag.js`); card in `cardsNow()` | matches | `hook.js:26`, `cards.js:182` |
| (not said) the other switched rows | **missing** | `hook.js:26`: Greenhouse `?teasel=1`, Farm `?roundup=1`, Snowville `?pocket=1`; their cards in `cardsNow()` (`cards.js:182`). Added |
| Rows share one record via `record`; Long Dry's five rows share `longdry` | matches | `list.js:14,95-103`; `cards.js` `placeStoryCard` reads `PLACE_STORIES[place]?.record` |
| Long Dry "runs only with `?longdry=1`" | **stale** | `src/longdryflag.js:2-4`: on by default, `?longdry=0` turns it off; `list.js:13` says the same. Fixed |
| Hooks of `start(host)` | matches, incomplete | `host.js:180-222`. `busy()` (`host.js:212`) was named only in the Long Dry bullet. Added to the list |
| Host calls `step advance finish part setFlags hasFlags keep best time slot setSlot record` | matches | `host.js:76-103` |
| (not said) `rank` | **missing** | `host.js:95-96`. Added |
| World, mouth and "else" calls | matches | `host.js:104-129` |
| `session.trialStory` note | matches (file exists, not read further) | `src/trials/hookup.js` |
| Saved record shape and merge rules | not re-derived | owned by `src/placestory/save.js`, `merge.js`, `docs/save-format.md` |
| `quiet: ['market-cheese']` hides that job until done | matches | `list.js:73`, `hook.js:90-100` |
| Older stories' `STORY_DONE_STEP` rule | matches | `src/jobs/jobflag.js:48` |
| `storyHolds` for the Long Dry | matches | `hook.js:84` |
| `longdry/sofar.js` | matches | imported at `cards.js:12` |
| `journal.line(rec)` returns one line or null | matches | `list.js`; the Long Dry's row also takes a `group` argument (`list.js:97`) |
| Tests that pin the list | no sentence in the doc | `grep -rln placestory test`: many; `test/storycards.test.js` covers the cards |

## Host features the code has that the doc did not mention

- `record` row key (shared saved record): added to the row sentence.
- `journal.book` (`{ where, days, keep, keepEmoji, colour }`, Farm and Snowville rows `list.js:68,76`; drawn at `journalpage.js:44`): added.
- `cue()` on the live object, the cue marks (`cuestory.js`, loaded in `hook.js:44`, built at `host.js:172`) and `areacues.js` for a story kept in a world area: one table row added.
- The three other switched rows (`?teasel=1`, `?roundup=1`, `?pocket=1`): added.
- `busy()` and `rank(n)`: added.
- Mochi Grows Up (`placestory/mochi/`) and the role quests (`src/rolequest/`) joined beside a place story (`hook.js:77-95`, `buildjson.mjs:331-333`): one line added.

## Left alone

The saved-record table, the repair rules and "The rules you inherit" were not found stale. The Long Dry paragraph was only
spot-checked. `docs/new-world.md` overlaps only on adding a place id; the doc now points to it.
