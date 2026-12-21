# Review: does docs/music-demo.md match src/music2live.js and the theme switch? (2026-12-18)

Docs only. Nothing was rendered (the WAVs are gitignored); lengths come from the constants in the code.
Line numbers are the doc's before this review.

| Doc line | Claim | Proof | Verdict |
|---|---|---|---|
| 3-4 | music2 loads only behind `?music2=1` | `src/boot/sound.js:19` also tests `[?&]theme=1` | Wrong, fixed. `?theme=1` alone calls the full `install` (`src/music2live.js:171`), so it also swaps the area music and the six sounds, not only the theme. Stated in the doc. |
| 3-4 | `music2live.js` imports `music2.js`, loaded lazily | `src/music2live.js:5`; dynamic import at `sound.js:19` | True |
| 4 | all synthesised, writes into any destination node | `src/music2.js:2-3`, `createLive(getCtx, getMaster, st)` at `music2live.js:17` | True |
| 9-11 | script serves repo, drives `tools/verify/music-demo.html`, OfflineAudioContext, writes WAVs and `marks.json` to `tools/verify/music-demo/` | `scripts/music-demo-render.mjs:2-4,14,30,49`; page exists and is tracked | True. Optional outDir argument (`:14`) added to the doc. |
| 9-11 | 44.1 kHz stereo | page creates `OfflineAudioContext(2, ..., SR)`; SR not re-checked | Not re-verified |
| 11 | "About 30 seconds" | not run | Dropped (unmeasured, and ten jobs now) |
| 9-11 | which files | `music-demo-render.mjs:41` lists ten jobs, including park, docks, farm, reef | Was incomplete, fixed |
| 12 | live at `/tools/verify/music-demo.html?music2=1` | `music-demo.html:117` (`has('music2')`) | True |
| 13-14 | shared bus via `createAudio` | `music-demo.html:70-111` uses `createAudio` for "today" | True |
| 19 | theme 41 s | `music-demo.html:70` `THEME_SECONDS + 5`; `music2.js:119` = 14*8*60/92/2 = 36.5 s | 41.5 s, fixed |
| 19-22 | G major, 92 bpm, 14 bars | `music2.js:105-109,119` | True (the arrangement prose was not re-listened) |
| 23-25 | 84.5 s, four 20 s segments, 1.5 s gaps, starts 0/21.5/43/64.5 | `music-demo.html:66,74,87-93` (4*20+3*1.5) | True |
| 23 | file `area-old-house.wav` | `music-demo-render.mjs:41` | True |
| 34-39 | dusk/night treatment numbers | `TIMES` in `music2.js`, not re-derived | Not re-verified |
| 40 | effects 52 s | `music-demo.html:72`: `FX_NAMES.length*(4*2+0.5)+1`, seven names (`music2.js:268`) = 60.5 s | Wrong (six effects' length), fixed |
| 40-42 | the seven effects, blocks of 8 s, +2/+4/+6 s | `music-demo.html:96-105` | True |
| 50-55 | tap "before" is `bell()` | `music-demo.html:101-102` | True |
| 59-60 | MOODS: day to day, sunset and rain to dusk, dusk to night; LOOKAHEAD | `music2live.js:7,11` | True |
| 59-60 | follows volume, mute, duck | `music2live.js:177-180` | True |
| 60 | switch off by default, `music-two` in editions | `features/editions.json` line `music-two` | True, but its note still says "loaded by ?music2=1" (left, see below) |
| 61 | `AREAS` has eight areas | `music2.js:6,153,217` | True |
| 61-62 | demo covers the first four | render covers eight | Wrong, fixed |
| 64 | about 28 kB source | `music2.js` is 27,985 bytes | True |

## Left alone, for the owner or a code session

- `src/music2live.js:1-2,167-168` and `src/music.js:79-80` comments still say "only behind ?music2=1" and "four composed areas"; `AREA_IDS` has eight and `?theme=1` also loads it. Code comments, so not touched here.
- `features/editions.json` `music-two` note says "loaded by ?music2=1"; a note-only fix, left for whoever edits that file next.
- Worth a decision: `?theme=1` today turns on every new sound and the eight areas, not just the theme. If that is not intended, the fix is in `sound.js`/`install`, not in this doc.
