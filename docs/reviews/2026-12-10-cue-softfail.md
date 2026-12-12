# Review: cue marks that fail soft and honour reduce-motion, 2026-12-10

Question: do the cue marks really never stop a story or a child? Read against `main` at `4d7c12ca4` (line numbers are at that
commit): #759 `cue-chunk-fails-soft` and #756 `cues-honour-os-reduced-motion` (both merged), and #799 `cues-safe`.
Report only: no code or test was changed.

**#799 is not merged.** It was open when this was read (checks green, no conflicts), so its guard is not on `main`.

**In short:** a story still runs when a cue chunk fails to load. But the place does not keep its old look: since #573 turned
cues on for everyone, the old glints, columns and rings stay hidden while the new marks never come. And the "a mark never
stops anything" guard covers only part of the cue layer.

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong; **low**
rare, cosmetic, or needs a bug in a mark first.

## Findings

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #799 (open) | `src/placestory/host.js:172` | `createStoryCues(host)` is outside any guard. A throw there leaves `createPlaceStory` before `story.start`, and nothing in `hook.js` (`go`, line 73) catches it: `session.story` stays null and the joins after it (Mochi, role quest) do not run. | The place has no story for that walk. | medium (needs a throw while a mark is built) | Fix open in #799, not merged |
| 2 | #759 | `src/jobs/places/registry.js:73`, `src/jobs/fx.js:83` | With the job cue chunk missing, `jobCueKit()` is null but `cuesOn()` is still true. `buildShaft` still turns off every layer of its columns, so the beacon seen from far, the `spot` and `beckon` columns and the `job-beam` actor are not drawn, and no Pillar stands in. Other old marks hidden by `cuesOn()` stay hidden too (`woodsacts.js:254`, `reefacts.js:537`). Also, a place registered without the chunk returns early at `registry.js:77`, so going back to it does not retry; only a place not yet loaded does. | The job runs with its card and old sparkle, but the far-off column that says "over there" is gone. | medium | New |
| 3 | #759 | `src/placestory/hook.js:47` | The story registers with `cue: null`, but each story hides its own glints by `cuesOn()`, not by whether marks came: seaside `index.js:64`, neighborhood `:313`, park `:45`, farm `:35`, snowville `:35`, greenhouse, docks `:246`, roofs `:343`, dam, pines, moor. Snowville's Lantern Night does the same (`world/snowville.js:102`, `snowvillelife.js:170`), and logs its failure only to the console. It lasts until the page is reloaded. | The story's lines and prompts work, but nothing marks where to go or what to take: neither the old glint nor the new mark. | medium | New |
| 4 | #759 (same pattern) | `src/cuegoal.js:17` | `goalPillar` returns an object even if `cuegoallive.js` does not load (the failure is swallowed, not noted). Callers take that as "the Pillar stands for the ring" and hide their own ring or column (`moonbaselive.js:514`, `greenhouseguidelive.js:170`, `treehouselife.js:189`, `junglelife.js:229`, `reefmarlo.js:252`, `reefhouse.js:245`, `longdry/deep.js:31`). | The Moon's ring and column, the lantern beam, or most of a goal ring are missing, with nothing in their place. | low | New |
| 5 | #799's promise, not its scope | `src/jobs/live.js:219`, `:354`, `:360`; `src/errands/index.js:124`, `:140` | Jobs and errands call their marks with no guard of their own. A throw in a job's mark reaches `crash()`, which tears the whole job down. A throw in the errands' mark escapes `walkFrame` (`boot/walkframe.js:457`) every frame, and after 5 failed frames the frame guard ends the walk. | The job vanishes for the walk, or the walk stops with "Something went wrong on that trip". | low (needs a bug in a mark) | New |
| 6 | #799's promise, not its scope | `src/placestory/areacues.js:29-30` | The engine is made, and `cue(dt, session)` is evaluated as an argument, outside `cuestory.js`'s try. A throw in `createSnowvilleCues`'s `cue()` reaches Snowville's life update on every frame (`walkframe.js:456`). | In Snowville the rest of each frame is skipped and the walk is ended after 5 frames. | low (needs a bug) | New (#799's text notes it, and it is not fixed there) |
| 7 | #799's promise, not its scope | `src/cueladder.js:54-60`, `src/game/interactactions.js:32` | `session.cueAsk()` runs the Pillar, trail and line hooks outside any try, early in `doMeow`. A throw in a story's `line()` or in building a trail skips the rest of the meow: strays, critters, `session.story?.meow` (line 47) and the event sent to the other player. | The cat meows, but nothing answers and the story does not hear it. | low (needs a bug) | New |
| 8 | #799 / cue engine | `src/placestory/cuestory.js:157` | The mid-story breaker removes the step, the Twinkles and the beat, but not `rings` (made at line 43). Once broken, `rings.update` is never called, so rings that were showing stay frozen on the ground until the story is disposed. The old glints also stay hidden (finding 3). | Still, pale rings left at a spot where nobody is calling. | low (needs a bug) | New |
| 9 | #756 | `src/jobs/fx.js:197`, `:214` | `stairglow` and `lightpool` pass only `k.reduced`, the in-game switch, to `buildStairs` and `buildPool`. With cues on they are cue marks in the cue colours, but they do not use `stillMotion`. | With reduce motion set on the device and the in-game switch off, the stairs still light in turn and the pool still pulses, while every other cue mark holds still. | low | New |

## Do the tests inject a failure?

| Test | What it injects | What it does not check |
|---|---|---|
| `test/cuestory.test.js` | On `main`: no failure at all (happy path, the reduce-motion row, a second cat). #799 adds a real one: `createStoryCues` throws. | The mid-story breaker (finding 8) has no test, on `main` or in #799. |
| `test/placestory.test.js` (#759) | Real: `vi.doMock` makes `cuestory.js` throw; the story still registers. The story's own chunk failing is checked too. | It never looks at what the story draws without marks (finding 3). |
| `test/jobsplaces.test.js` (#759) | Real: `cuejob.js` throws; the place loads, noted once. | No job is started, so the hidden columns pass (finding 2). |
| `test/cues.test.js` (#756) | No failure to inject; it fakes `matchMedia` and compares OS on, both off and in-game on. | `stairglow` and `lightpool` are not among the marks (finding 9). |

## How findings were checked

A throwaway test file (run, then deleted) confirmed: 1 (the throw escapes, `story.start` is never called), 2 (all three
objects of a `buildShaft` have layer mask 0), 4 (`goalPillar` is truthy and never shown), 6 and 7 (the throw reaches the
caller), 8 (`cue:rings` is still visible after the breaker) and 9 (opacity still changes with the device setting on). 3 and 5
come from reading the code.

## Checked, nothing found

- **A catch that also skips the story's next step:** `cuestory.js`'s two catches only turn marks off, and the story's own update
  runs in a separate `safe()` call before them.
- **Half the marks drawn because a chunk failed mid-story:** `cuestory.js` is fetched before the story starts, with
  `cuemarks.js`, `cueladder.js` and `cuebeat.js` as static imports. `cuejob.js` is read once as a job starts. Mochi's late
  fetch has a handler, and `gone` stops it attaching after dispose.
- **Chunk loaded twice or marks attached twice:** ES modules are evaluated once. A second `loadPlaceStory` while the first is
  pending only sets the same map entry again. `loadPlace` shares the pending promise.
- **Marks left after leaving a place:** the story host, `joinMochi`, area cues, Snowville, the errands, jobs and `goalPillar`
  all dispose their marks, and late imports check a `gone` or `disposed` flag. (`createDeepHelp`'s Pillar, a finding in
  today's daily review, is now disposed.)
- **Marks with no still version:** `twinkle`, `callRings` and `burst` apply `stillMotion` themselves. The Pillar and the paw
  trail have no timed motion. The map pin, the camera beat, `wisp`, `big`, `thought`, `repeatshow` and the job rings under
  cues all honour both settings.
- **Cue chunks and offline:** the service worker precaches every JavaScript file the build emits
  (`docs/reviews/2026-12-10-service-worker-offline.md`), the cue chunks included. They are missing offline only when a
  precache is incomplete (findings 1, 3 and 4 there); then findings 2 to 4 here apply. The Lighthouse's uncaught cue
  `import()` is already finding 6 there.

## Not checked (needs a device)

- How any of this looks. No browser or device was used.
- Whether Safari remembers a failed `import()` for the life of the page. If it does, the retry at the next place does
  nothing until a reload.
- Whether a real iPad can make a mark throw (for example a canvas refused under memory pressure, which `twinkle` and
  `pawDecal` would meet).

## Suggested fix jobs

| # | Job (`name \| files \| done when`) |
|---|---|
| 1 | `merge-cues-safe` \| #799 \| it is merged on green, and `host.js` guards `createStoryCues`. |
| 2 | `cue-fallback-job-columns` \| `src/jobs/fx.js`, `src/jobs/places/registry.js`, `woodsacts.js`, `reefacts.js`, `test/jobsplaces.test.js` \| with `cuejob.js` failing to load, a job's shaft is drawn as with `?cues=0`, and a later visit to the same place tries the chunk again. |
| 3 | `cue-fallback-story-glints` \| the story `index.js` files named in finding 3, `src/placestory/hook.js`, `host.js`, `src/world/snowville.js`, `snowvillelife.js`, `test/placestory.test.js` \| stories hide old glints only when their marks really exist, shown by a test with the chunk failing. |
| 4 | `cue-fallback-goal-ring` \| `src/cuegoal.js` and its callers, a test \| with `cuegoallive.js` failing, the old ring or column stays visible and the failure is noted. |
| 5 | `cue-guard-jobs-errands` \| `src/jobs/live.js`, `src/errands/cueerrands.js`, tests \| a mark that throws is noted and dropped, and the job and errand carry on. |
| 6 | `cue-guard-area-story` \| `src/placestory/areacues.js`, a test \| a throwing `cue()` or engine build turns Snowville's marks off and nothing reaches the area update. |
| 7 | `cue-guard-ask` \| `src/cueladder.js`, a test \| a throwing hook in `ask()` does not reach the meow handler. |
| 8 | `cue-breaker-rings` \| `src/placestory/cuestory.js`, `test/cuestory.test.js` \| after a mid-story throw no `cue:` object is left visible. |
| 9 | `cue-still-stairs-pool` \| `src/jobs/fx.js`, `test/cues.test.js` \| stairs and pool hold still with the device setting on and the in-game switch off. |

Jobs 2 to 4 share one idea: hide an old mark because the new one is there, not because the switch is on.
