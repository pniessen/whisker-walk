# Review (second pass): docs/story-host.md against the place-story host, 2026-12-17

First pass: `docs/reviews/2026-12-10-story-host-doc.md` (its fixes are kept and were not redone: the row keys, `busy()`/`rank`, the four switched rows,
`?longdry=0`, the Mochi and role-quest line, `cue()`). This pass covers what landed since: cut scenes, Venice, the `seen` field. Docs only.

| Doc said | Verdict | Settled by |
|---|---|---|
| "twelve places and the Long Dry's five territories" | **stale** | `list.js` has 13 place rows (Venice added) + 5 Long Dry rows = 18. Reworded |
| Place ids: 14 named + "reserved `hollow bonebrook lakefen`" | **stale** | `STORY_PLACE_IDS` (`save.js:24`) = 14 ids + `RESERVED_PLACE_IDS` (22 now: formats 13, 14, 17) = 36. The 14 names matched (order differed: reordered to the code's). Venice has a row but is still a reserved id. Reworded |
| Four switched rows (raft, teasel, roundup, pocket) | matches | `hook.js:26` `storyRow`; each flag is `?x=1` (`raftflag.js:7`, `teaselflag.js:8`, `roundupflag.js:8`, `pocketflag.js:8`); `cards.js:202` `cardsNow()`. Added "each is off unless `=1`" |
| "Cue marks are on by default (`?cues=0` turns off)" | matches | `src/cues.js` `cuesOn`; `hook.js` fetches `cuestory.js` when on |
| Cut scenes | **missing** | `list.js` `scenes:` on 13 rows, `hook.js` (fetch only with `?scenes=1`, off by default, `scenesflag.js`), `host.js:183` `createSceneRun`, `journalpage.js` "Watch again". New section and row key added |
| Saved record: no `seen` | **stale** | `save.js:12,28` `seen` (format 15, `docs/save-format.md:80`). Added to the shape and table |
| Mochi / role quests line | **stale** | Mochi is on by default (`?mochi=0` off); role quests need `?rolequests=1` (`rolequestflag.js`). Said so |
| "30 kB gzipped at most with the host" | matches | `scripts/buildjson.mjs:360` `STORY_GZIP_CEILING_KB = 30`, entry = row `module` + `host.js`. Constant named in the doc. Whether a row's `scenes.js` counts was not checked |
| Table of rows vs `list.js` | matches (+ `scenes`) | keys `module load quiet wear journal record scenes` |
| Every-press answers, quiet hints, Venice S3-S5, role quests | not in the host | `grep` of `src/placestory/host.js`, `hook.js`: no host API; they live in the stories and `src/rolequest/`. Nothing added |

Not re-checked: the saved-record merge rules, "The rules you inherit", the Long Dry paragraph (as in the first pass).
