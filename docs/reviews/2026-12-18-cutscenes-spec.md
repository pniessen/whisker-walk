# Review: cut scenes (`?scenes=1`), what the design asked for and what is built, 2026-12-18

Read against `main` at `85b26a4d5`; line numbers are at that commit. Report only: no code or test was changed. The spec is
`docs/superpowers/specs/2026-12-12-cutscenes-design.md` (its line numbers are quoted as "spec Ln").

**In short.** The skeleton and the data are built: a validator, a camera-and-caption player, a per-walk runner, the seen bit in
the save (format 15), and "Watch again" in the journal, with scene data for 13 places (25 scenes). The **actor layer is not built**:
the player runs camera moves and captions only. No cat copy, no walking, facing, poses, prop moves, sounds, fades, cast handles or
`restore()`. Only the Market's two scenes even *declare* actions, and the player ignores them (`src/scenes/player.js:4` says so).
The spec's "end state" rule and its tests are therefore built as data checks, not as behaviour. The editions line is right about
which places have data. It is silent about what is missing.

## Rows

Verdicts: **built**, **partly**, **not built**. Proof is `file:line` on this commit.

### Frame of the design (spec L3-L12)

| Spec | Claim | Proof | Verdict |
|---|---|---|---|
| L6 | Scenes only at story openings and endings | `when: 'open' \| 'end'` is the only choice, `src/scenes/validate.js:54`; the runner starts an opening once and an ending on `ended()`, `src/scenes/run.js:67-77` | built |
| L7-8 | Scene = camera + captions + sound + **scripted actions** | Camera and captions play, `player.js:49,134`. Actions validate (`validate.js:87-99`) but never run: `grep` finds no `walkTo`, `faceTo`, `act` or sound call in `src/scenes/` | **partly** |
| L9 | One-tap skip | any key, pointer, touch or mouse press after 0.25 s, `player.js:57-64`; a fresh pad button, `player.js:120` | built |
| L10 | Shown first time only, replayable from the journal | `run.js:29,59-77`, `journalpage.js:50` | built (see section 3 rows) |
| L12 | Reuses the letterbox "story preview frame" | `src/placestory/storyframe.js:1-40` (`createStoryFrame`, `caption`, `hint`, `dispose`) | built (own frame; see the 2.2 row) |

### Section 0 and 1: the recipe, limits, action kinds

| Spec | Claim | Proof | Verdict |
|---|---|---|---|
| L43 | A scene is data in `src/placestory/<place>/scenes.js`, validated by a pure function | 13 files `src/placestory/*/scenes.js`; `validateScene` pure, `validate.js:45`; also refuses a bad scene at start, `run.js:32-33` | built |
| L47-57 | Typedefs: `Stop`, `Action`, `Shot`, `Scene` | `src/types/placestory.d.ts` (`Scene`, `SceneShot`, used at `run.js:15`) | built |
| L60-61 | `id` is `<place>-<open\|end>`, never changes | `validate.js:55` | built |
| L62 | `bit` 0 to 29 | `validate.js:56`; `src/placestory/save.js:13` (30 bits) | built |
| L63 | Shots in order; per-stop `dur`; a shot with no `cam` holds the previous stop | per-stop dur: `createGlimpse(..., { perStop: true })`, `player.js:49`. The validator **requires** a `cam` on every shot (`validate.js:83`), so "no cam holds" is not allowed | partly (deliberate narrowing) |
| L64 | `cast` and `end` (end state of every cast member and prop) | validated: `validate.js:63-70`; used by **no code**. Nothing reads `scene.end` or `scene.cast` outside the validator and tests | **partly** (data and checks only) |
| L65 | `skipTo` only `'end'` | `validate.js:57` | built |
| L66 | One caption per shot, phrase ids, 90 characters, at most 3 | `validate.js:12-13,100-107`; captions are `phrase('scene.<place>.<when>.<letter>')` and join the table when the chunk loads (`seaside/scenes.js:8-13`), a deliberate change from spec 4.3's start-up table that keeps start-up small | built |
| L68-79 | Hard limits: length 8-15 / 6-10 s, shots 2-5 / 2-4, 3 actions, 4 cast | `validate.js:14-17,59-60,86,109`; refusals tested at `test/market.contract.test.js:658-690` | built |
| L77 | "No new meshes for a scene" | nothing builds meshes in `src/scenes/`; no check exists, none needed yet | built (by absence) |
| L85 | Camera move: per-stop durations, up to 5 stops | `glimpse.js` `perStop`; `SHOTS` 2-5, `validate.js:14` | built |
| L86 | `walk` (an actor to a spot), `arrived()` in `actors.js` | allowed by the validator (`validate.js:10`), **not run**; no `arrived()` in `src/jobs/actors.js` | not built |
| L87 | `face` | validated only | not built |
| L88 | `look` | validated only (the "no `look` on a critter" refusal is also absent) | not built |
| L89 | `pose` with a short allowlist; story exports `scenePoses` | allowlist `POSES`, `validate.js:11`; no `scenePoses` anywhere in `src/` | partly (list only) |
| L90 | `move` a prop, story handles, ring path | path shape validated, `validate.js:94`; no handles, no mover | not built |
| L91 | `sound` from existing ids | `kind: 'sound'` validated and used in `market/scenes.js:37,67,98`; id is not checked against a list and never played | not built |
| L92 | Caption moves inside the frame, takes a phrase id | `player.js:134-135`, `storyframe.js` | built |
| L93 | Shared 6-line fade helper | none; the frame fades itself in CSS (`storyframe.js:5`), no fade out at the end of a skip | not built |
| L94-95 | No crowd, no speech | nothing of either exists | built (by absence) |

### Section 2: how it runs

| Spec | Claim | Proof | Verdict |
|---|---|---|---|
| L99-101 | One lazy player, `src/scenes/player.js`, on `createGlimpse` | `player.js:6,49`; loaded with `import('./player.js')`, `run.js:35` (only with the flag on: `hook.js:51`) | built |
| L104 | Camera written after `player.update`, from `afterCamera` | `player.js:143-147`; host forwards it, `host.js:217` | built |
| L105 | `session.glimpseHold` set at start, cleared in one `release()` | `player.js:91-99,155` | built |
| L106 | First input never skips: 0.25 s grace, autorepeat ignored, pad baseline | `player.js:16,62,70,84` | built |
| L107 | Caption under the HUD, toasts cleared | `clearToasts`, `player.js:96`. No `placeBelow`: the frame is its own layer | partly |
| L109-118 | Frame: bars, caption on the lower bar, Skip hint on the upper; `createStoryFrame(hudRoot, {tv, reduced})` with `caption`, `hint`, `dispose` | `storyframe.js:19-40`. The bars are the other way round from the spec: the **caption sits in the top bar and the hint in the bottom bar** (`storyframe.js:44,49`). The interface matches | built (layout reversed vs spec) |
| L120 | TV scale `--tv-s`, CSS only, safe area | `--tv-s` in the CSS string, `storyframe.js:5`. No safe-area inset is used | partly |
| L124 | Buttons (meow, jump, interact) ignored during a scene; a pin test; `prompt` null while `scenePlaying()` | `glimpseHold` stops movement only. Presses are swallowed by a capture listener (`player.js:59-63`), which covers keys and pointers but not the pad. No `scenePlaying()` exists, no pin test | partly |
| L125 | Never stuck: exception caught and `end()`; time-out at 1.5 x | `player.js:136-139,132` (1.5 x + 1 s); the host wraps `run.update` too, `host.js:192`. Tested only through a **mock** of the player (`test/venice.contract.test.js:837`) | built (untested for real) |
| L125 | Ends at once on: walk end, page hidden, second cat, room, lost tab, fight, photo mode, bad data | walk end and second cat: `host.js:163,189`; bad data: `run.js:33`. Stories do not run in rooms or fights (`hook.js` rule). **No photo-mode or lost-tab check** in `src/scenes/` | partly |
| L126 | Reentry refused | `starting` and `player` guards, `run.js:57-58` | built |
| L130 | Skip: any key, pointer, touch, pad (after grace), an on-screen **Skip button**, 44 px, focusable, Esc and pad B | any key/pointer/pad: built. **No Skip button**: the hint is text only (`storyframe.js:49`). Esc is just "a key" | partly |
| L131-136 | `finishNow()`: put every cast member and prop at `end`, quiet skip, 0.25 s fade, then end | skip jumps the camera to the last stop and ends (`player.js:110-114`). There is nothing else to put at an end state, no fade | **partly** (camera only) |
| L138 | Test: skip at 20 times, compare final positions to `end` byte for byte | The "skip at any of 20 times" tests (`test/market.contract.test.js:649`, `test/venice.contract.test.js:808`) only check that every cast name has an `end` row and that the timeline's shot index never goes back. Nothing runs a scene and skips it. Market's version asserts `starts.length > 0` twenty times | **not built** (the name overstates it) |
| L140-146 | A scene never writes the save; at the end the story's `restore()`; a story exports `scene: { cast, poses, restore }` | the scene writes nothing (`run.js:45`); the save write is the runner's `onSeen`. No `restore()` and no `scene:` adapter in any story, because no actor moves | not built (not needed until actors move) |
| L149 | Reduced motion: stills with captions, camera cuts, each held `max(2.0 s, 0.06 s x characters)`, total limit not applied | `sceneTimeline({reduced:true})`, `validate.js:114-130`; cut path `player.js:126-131`; no drift when reduced, `player.js:49`. Tests: `market.contract.test.js:641`, `venice.contract.test.js:801`. The soft tick at each cut is not played | built (no tick) |
| L149 | "Reduced motion" is the in-game switch **or** the device setting | the walk passes `settings.get('reducedMotion')`, the **switch only** (`src/game/walk.js:436`; `host.js:183`). The device setting is not read, as `docs/reviews/2026-12-10-reduced-motion.md` found for the walk generally | partly |
| L153-156 | TV/Board, pad, keyboard, phone: any input skips; hint names the press per device | skip hint is one phrase, `frame.skipHint` (`player.js:54`); no `{Act}` per-device wording found | partly |
| L160 | Scenes on a solo walk only; a second cat ends it at once, nothing marked seen | `host.js:189` (`!on()` disposes); `dispose()` does not call `onDone`, so nothing is marked seen, `run.js:85-90` | built |

### Section 3: seen, replay, finished stories

| Spec | Claim | Proof | Verdict |
|---|---|---|---|
| L166-173 | Option A: a `seen` field inside each story record | `src/placestory/save.js:13`, `SAVE_FORMAT` is now 17 (`src/saveformat.js:10`); format 15 introduced it (`docs/save-format.md:80`) | built |
| L175 | Needs the owner's yes, batched with the world ladder's save step | `docs/save-format.md:80`: "owner approved this step, 2026-12-14"; no new top-level key | built (approved) |
| L177 | A record holding only `seen` must not read as "story started" | `storyBegun`, `save.js`; test `venice.contract.test.js:914`, `:902` | built |
| L179 | Session-only seen until the field exists; `?scenes=1&scene=<id>` forces one | session set `src/scenes/seen.js:5-17` (kept as a backstop). The `&scene=<id>` switch **does not exist** (`grep` finds no `scene=` read) | partly |
| L183 | Journal rows `journal.scenes: [...]` in `list.js` | not built that way: a table `WATCHABLE` in `journalpage.js:45` lists the scenes per place, and the id/bit rule is "bit 0 open, bit 1 end". A test checks the table against each scene file (`venice.contract.test.js:942`) | partly (different shape) |
| L183 | "Watch again" button per seen scene | `journalpage.js:50` (`data-scene-watch`), only with `?scenes=1` and only where reachable; wired at `src/ui/homebaseclick.js:136-139`, key E at `homebase.js:97-98`; tests `venice.contract.test.js:921-956`. The words are "Watch again: the beginning (walks there)", not "Watch the beginning" | built |
| L185 | Replay is a one-shot walk intent, marks nothing, writes nothing | `scenesflag.js:21-31`, `hook.js:66`, `run.js:45,59-65`; test `venice.contract.test.js:870,894` | built |
| L185 | A replay shows the opening's staging even when the story is done | no staging exists (camera only), so it plays the same camera moves | partly (nothing to stage) |
| L189-195 | Derived seen: bit, or open with `step > 0` or done, or end with done | `run.js:29`, `journalpage.js:47-48`. In the runner the ending is checked by the bit and session only (`run.js:69`); a story finished long ago has its ending bit unset, so the ending is *not* played by the runner only because `ended()` fires once at finish, not on load. Same result | built |

### Section 4: authoring and cost

| Spec | Claim | Proof | Verdict |
|---|---|---|---|
| L203-208 | Builder steps: adapter, `scenes.js`, phrase ids, rows in the area's `*.contract.test.js`, `journal.scenes`, pictures | `scenes.js` x13 and a `cut scenes: <place>` block in each place's existing test: Docks, Farm, Park, Market, Fair (`placestoryfair.contract.test.js:432`), House, Lighthouse, Roofs, Greenhouse, Seaside, Snowville, Venice, and the Neighbourhood (in `sockstory.test.js:681`, its story's test file). Adapter: none (not needed while only the camera moves). `journal.scenes`: a `WATCHABLE` table instead (see the L183 row). Pictures: not checkable from the repo | partly |
| L210 | Editions line per flag, in slice 1 | `features/editions.json:58`, id `feature-scenes` (the spec calls it `scenes`) | built |
| L212-281 | The Market sample (opening, ending, captions) | ids and bits match `market/scenes.js:21-83`; captions are `a`, `b`, `c` not `1`, `2`, `3` (a CI rename, commit `891e2f6f8`). Camera and sound shots are there; the `walk`, `face`, `pose`, `move` actions are in the data only | partly |
| L285 | Scenes must not go into the story's own chunk | own lazy file per place, `list.js:19-110` (`scenes: () => import(...)`) | built |
| L289 | The player in a lazy chunk | `run.js:35` | built |
| L295 | Start-up growth stays under 0.5 kB a slice | not re-measured here; `npm run headroom` is part of this PR's gates | not checked |

### Section 5: build order

| Slice | Spec | State | Proof |
|---|---|---|---|
| 1 | Player + Market's two scenes, flag, editions line, session-only seen | **partly**: player, scenes, flag, line built; the actor half (copy cat, handles, `arrived()`, fade) not | `player.js`, `market/scenes.js`, `scenesflag.js:7` |
| 2 | Seen flag and journal replay (needs the save step) | **built** (the step was approved) | `save.js:13`, `journalpage.js:40-50`, `homebaseclick.js:136` |
| 3 | Long Dry ceremony wrapped in the player; Docks, Farm, Park | Docks, Farm, Park **built**; Long Dry **not built** | `docks/farm/park/scenes.js`; `src/placestory/longdry/promotion.js` still runs on its own, `list.js:12,120-127` has no `scenes` for the five territories |
| 4 | Neighbourhood, Fair, House, Roofs, Seaside, Snowville, Greenhouse, Lighthouse, **Mochi** | all but **Mochi** have a `scenes.js` (below); **Seaside has an opening only** | see the 4b table |
| 5 | Default on, after the owner has seen slices 1-4 on a device | **not done**: `scenesOn()` is `?scenes=1` only (`scenesflag.js:11`) | |

### The editions line's 4b list, place by place

The line (`features/editions.json:58`) says: slice 4b = Rooftops, Seaside, Snowville, Greenhouse, Lighthouse, Venice.

| Place | `scenes.js` | Scenes | Registered in `list.js` | Journal button (`WATCHABLE`) |
|---|---|---|---|---|
| Rooftops (`roofs`) | `src/placestory/roofs/scenes.js` | open (12 s), end (9 s) | `:58` | yes |
| Seaside | `seaside/scenes.js` | **open only** (10 s); the file says why: the story has no finish yet (`seaside/scenes.js:3`) | `:80` | open only |
| Snowville | `snowville/scenes.js` | open (10.5 s), end (8 s) | `:95` | yes |
| Greenhouse | `greenhouse/scenes.js` | open (10.5 s), end (8 s) | `:72` | yes |
| Lighthouse | `lighthouse/scenes.js` | open (11 s), end (8 s) | `:45` | yes |
| Venice | `venice/scenes.js` | open (11 s), end (9 s) | `:110` | yes |

So the 4b list is **true**: every named place has scene data, and all are in `list.js`. The 4a list (Neighbourhood, Fair, Old House =
`house`) and the slice 3 list (Docks, Farm, Park) are also true, as is slice 1 (Market). **Does the editions line match the spec's later
slices?** Mostly. It names every place that has data. It differs from the spec in three ways: (1) it omits the spec's slice 3 Long Dry
wrap and the slice 4 **Mochi** (neither is built, and the line is silent, which reads as "done"); (2) it does not say Seaside has no
ending; (3) it says nothing of the actor half, so "Cut scenes: story openings and endings" promises more than the camera-only
scenes show. Every platform status is `flag` and swift is `missing` ("not built"), which is right.

## Left to build

1. **The actor half** (spec L86-91, L131-146): the `arrived()` signal, a cat copy, `walk`/`face`/`look`/`pose`/`move`/`sound` run by the
   player, story `scene:` adapters (handles, `scenePoses`, `restore()`), the end-state skip and the fade helper. Today the Market's
   `walk`, `face`, `pose`, `move` rows are data nobody reads.
2. **A real skip test**: run a scene, skip at 20 times, compare to `end`. The tests with that name check data only.
3. **The Skip button** (44 px, focusable) and the safe-area inset on the frame; decide whether the caption belongs in the top or bottom
   bar and update the spec (it was built reversed).
4. **Press blocking during a scene** for the pad and `interact()` (`scenePlaying()`, a pin test), and the photo-mode and lost-tab ends.
5. **Reduced motion**: the walk passes the in-game switch only; the device setting should count (`stillMotion`). The soft tick at a cut.
6. **Long Dry ceremony** wrapped in the player; **Mochi** scenes; a Seaside ending once its story can finish.
7. Optional: the `?scene=<id>` force switch; `journal.scenes` as data in `list.js` (the `WATCHABLE` table does the job).
8. **Default on** (slice 5) and the owner's picture check, after the above.

Uncertain: the scene-length and seen-bit claims for the places other than Market and Venice were read from their `scenes.js` files and the validator, not from a running game. No pictures were taken (docs only).
