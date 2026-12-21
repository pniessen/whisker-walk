# Cut scenes for story openings and endings (design only, 2026-12-12)

## Status 2026-12-18

Built, but only half of what this design describes. **Built:** the validator, a camera-and-caption player, the per-walk runner, `?scenes=1`,
the seen bit in each story's save record (format 15) with the derived rule, "Watch again" in the journal, and scene data for 13 places
(Market, Docks, Farm, Park, Neighbourhood, Fair, Old House, Rooftops, Seaside, Snowville, Greenhouse, Lighthouse, Venice). **Not built:** the actor
layer (cat copy, walk, face, pose, move, sound, cast handles, `restore()`, the fade), so a skip only ends the camera; a real skip-at-20-times
test; the on-screen Skip button; the Long Dry ceremony wrap and Mochi; Seaside's ending; default on. The editions line `feature-scenes`
names the right places. Row by row, with proof: `docs/reviews/2026-12-18-cutscenes-spec.md`.

Docs only: no game code, no save change. The owner asked for short cut scenes at the **start** and the **end** of a place story,
and answered by multiple choice (2026-12-12). Those answers are the frame for everything below (three decisions: what and when, how it is made, and the child's control):

1. Cut scenes only at story **openings** and **endings** (never in the middle of a story).
2. A scene is **camera moves + captions + sound + scripted actions** ("a cat walks to a spot", "a character turns to look", "a boat sails",
   each with a line of text). It is **not** a set of fully authored animation tracks.
3. The child gets a **one-tap skip**.
4. A scene is shown **the first time only**, and is **replayable from the journal**.

The letterbox "story preview frame" (job `story-preview-frame`, branch of that name) is the shared look: the scenes reuse it.

Sources read: `CLAUDE.md`, `docs/new-world.md`, `docs/save-format.md`, `docs/story-host.md`, `docs/csp.md`, `docs/pin-tests.md`, `docs/headroom.md`,
`src/progsanitize.js`, `src/saveformat.js`, `src/placestory/` (`host.js`, `hook.js`, `cuestory.js`, `list.js`, `journalpage.js`, `cards.js`, `save.js`, the Market story),
`src/placestory/longdry/promotion.js` (the one cut sequence that exists today), `src/jobs/glimpse.js`, `src/jobs/glimpselive.js`, `src/jobs/actors.js`,
`src/game/avatar.js`, `src/cat/headlife.js`, `src/fightcam.js`, `src/reducedmotion.js`, `src/clanphrases.js`, the Venice and world-ladder specs for style.

**What I could not read.** The letterbox frame itself is not code anywhere yet: on the `story-preview-frame` branch the only changes I found
are `createGlimpseLive` taking `total`, `still` and `grace` (so a caller can set a glimpse's length) and the cue-card merge. Section 2 therefore
states the **interface this design needs from the frame** (a `show(root)` / `hide()` pair and a safe-area figure), not its pixels. If the
frame lands with another shape, only the two lines in section 2.2 change.

## 0. What is already in the repo (the parts to reuse)

| Part | Where | What it gives a scene |
|---|---|---|
| Glimpse path | `src/jobs/glimpse.js` | Pure math: stops `{x,y,z,lookX,lookY,lookZ}`, smoothstep between them from the player's own view, `skip()`, reduced motion = one still of the last stop (2.0 s). No DOM, no camera. |
| Glimpse writer | `src/jobs/glimpselive.js` | Writes the camera **after** `player.update`; caption `#hud-job-caption` (TV scale, safe-area, placed under the HUD); skip by any key, pointer, touch or **pad button** after a 0.25 s grace (the press that started the walk cannot skip it); sets `session.glimpseHold`; `onDone`. Length now settable (`total`, `still`, `grace`). |
| Cat stands still | `src/game/avatar.js:145` | `session.glimpseHold` returns `stop(false)`: speed factor 0, input ignored for movement. `src/cat/headlife.js:61` also holds the head's idle life. `src/errands/index.js:67` and `cueerrands.js:128` treat it as "a job is busy" (no errand offered). |
| A story's camera hook | `docs/story-host.md`, `afterCamera(dt)` | "A cut sequence writes the camera here and holds the cat still through `session.glimpseHold`." The Long Dry ceremony uses it. |
| The one existing cut scene | `src/placestory/longdry/promotion.js` | ~26 s, fades, a **copy** of her cat sits at camp while hers stays put and hidden, skip by button / Escape / pad B / a press held 0.8 s, "a second cat joining on this screen ends it at once", reduced motion = cuts only, nothing saved by it. The pattern for the scene player. |
| Actors | `src/jobs/actors.js` (lazy jobs chunk) | `createCatActor`, `createPersonActor`, `createCritterActor`: `{ group, voice, lookAt(p), faceTo(p), walkTo(p, speed), sit(), call(), act(name), update(dt), dispose() }`. `act` names today: `sit`, `call`, `shoo`, `hop`. Never casts a shadow; `dispose()` frees only what it made. |
| Fight camera | `src/fightcam.js` | Another camera author: blends over the follow camera, cuts under reduced motion, "never touches the camera in photo mode". The scene player follows the same rules (and must never run during a fight: stories do not start one). |
| Reduced motion | `src/reducedmotion.js` | `stillMotion(inGame)` = in-game switch OR the device's setting; the walk's `host.reducedMotion`. |
| Words | `src/clanphrases.js` `phrase(id)` | One table, ids never change, both word sets; a test (`serieswords`) scans it. Scene captions are phrase ids, never inline strings. |
| Story record | `src/placestory/save.js` | `state.placeStories[place] = { step, done, flags, keeps, best, time, slot }`; merge by "only turn on" for bit fields. |

## 1. What a scene is

### 1.1 The data recipe

A scene is plain data in a place's own lazy file (`src/placestory/<place>/scenes.js`), validated like a job recipe (`src/jobs/recipe.js` `validate`) by a pure function
in a test, so a builder cannot ship a bad one.

```js
/** @typedef {{ x: number, y: number, z: number, lookX: number, lookY: number, lookZ: number }} Stop   // glimpse.js
 *  @typedef {{ x: number, z: number, y?: number }} Spot
 *  @typedef {
 *    | { kind: 'walk',  who: string, to: Spot, speed?: number }       // an actor walks to a spot
 *    | { kind: 'face',  who: string, at: Spot | string }              // an actor turns to look at a spot or at another actor
 *    | { kind: 'look',  who: string, at: Spot | string }              // head only (aimHead)
 *    | { kind: 'pose',  who: string, name: 'sit' | 'call' | 'hop' | 'wave' }  // a named pose from the allowed list (section 1.3)
 *    | { kind: 'move',  prop: string, path: Spot[], arc?: number }    // a named prop along a short path (boat, flag, ball)
 *    | { kind: 'sound', id: string } } Action                         // an existing sound id (cuesound.js / audio)
 *  @typedef {{ at: number, dur: number, cam: Stop, action?: Action | Action[], caption?: string }} Shot
 *  @typedef {{ id: string, place: string, story: string, when: 'open' | 'end', bit: number, shots: Shot[], skipTo: string, cast: Record<string, CastRow>, end: Record<string, Spot & { yaw?: number }> }} Scene */
```

- `id` is `<place>-open` or `<place>-end` (a place with two stories, as Venice may have: `<story>-open`). Never changes once shipped (a save bit hangs on it).
- `place` and `story` are the area id and the story row key (`PLACE_STORIES`). `when` is when it plays: `'open'` = the first time she is in the place with the story on and the story not started; `'end'` = the moment the story's `host.finish()` is true.
- `bit` is the scene's seen-bit (section 3), 0 to 29 inside the story's record; fixed per scene, never reused.
- `shots` run in order. `at` (seconds from the scene's start) and `dur` give the shot's span; a shot's camera move is a glimpse stop **plus a duration**: the pure path in `glimpse.js` is extended (slice 1) so each stop carries its own `dur` and `ease`, instead of the whole drift sharing one `total`. A shot with no `cam` holds the previous stop.
- `cast` names the actors a scene uses and where each comes from (`{ from: 'story' | 'copy', ... }`, section 1.3). `end` is the **end state** of every cast member and prop: where it stands after the last shot. It is what skip jumps to.
- `skipTo` is the id of the shot whose end state a skip lands on: always the last shot's end (`'end'`). It exists so a future scene can have a "title card" shot that a skip must not jump over; the first slice only accepts `'end'`.
- `caption` is a phrase id (`scene.market.open.1`). One caption per shot, 90 characters at most, reading level of the story card's lines. Captions appear in `#hud-job-caption`-style text inside the frame, never sung over the cat.

### 1.2 Hard limits (a validator, not a convention)

| | Opening | Ending |
|---|---|---|
| Total length (sum of the shots' span, not counting the 0.5 s fade in and out) | 8 to 15 s | 6 to 10 s |
| Shots | 2 to 5 | 2 to 4 |
| Actions at once in one shot | 3 | 3 |
| Cast members (actors + props) | 4 | 4 |
| Caption | 1 per shot, at most 3 per scene, 90 characters each | the same |
| New meshes built for the scene | none beyond the cat copy and a prop the story already draws | none |

A longer scene is a validator failure. The numbers are the owner's (8-15 and 6-10, from the brief), plus shot and caption limits proposed here (**proposed**, not owner decisions): a child should never read more than three short lines.

### 1.3 What the existing rigs can do, and what each action kind needs

| Action kind | Can it be done today? | What is missing (slice that adds it) |
|---|---|---|
| Camera move (stop + duration) | **Yes** for a single drift: `createGlimpse` blends from the player's view through 1-3 stops over one `total`. | Per-stop durations and a hold; up to 5 stops (the validator in `recipe.js` allows 3 for a job glimpse: scenes have their own limit). Pure math, ~25 lines (slice 1). |
| `walk` (an actor to a spot) | **Yes** for people, critters and a cat **copy**: `walkTo(p, speed)` follows the ground, honours `p.y`, turns toward its way (`TURN_RATE` 6 rad/s). | Nothing for a copy. **Her own cat is never walked by a scene**: a copy is (like the Long Dry ceremony); the real cat stays where it is under `glimpseHold`, hidden for the length. A scene that must *start* with her cat standing where she stands uses the copy placed at her cat's own position and yaw. Missing: an arrival signal (`walkTo` has `dest`; the player needs "has arrived" per actor: a 5-line `arrived()` in `actors.js`). |
| `face` (turn toward a spot or another actor) | **Yes** for a person/critter/cat copy: `faceTo(p)` (yaw only). | A named-target form (`at: 'boat'`): resolved by the player from cast and props. |
| `look` (head only) | **Yes** for a cat copy and for people (`lookAt(p)`, `aimHead`). | Critters have no head aim: the action is a no-op for them (the validator refuses `look` on a critter). |
| `pose` | **Partly.** Cat copy: `sit()`, `call()` (the "request pet" pose), `hop`. Person: `sit()` (kneel), `call()`, `hop`; the Market's boy has `pose('wave')` and `pose('stand')` inside his story's scene (`market/scene.js`). | A **short allowlist** of names per actor kind (the validator knows it); `act(name)` already exists, but each story's own people (the boy) take their pose from the story's code, not from `actors.js`: the story exports a `scenePoses` map. No new animation is authored. |
| `move` (a prop along a path) | **Partly.** A story already moves its own props (the Market boat rides a ring at 0.6 rad/s; a flag flies in an arc, `scene.fly`). | The player cannot move a prop it does not own. The story exports **handles** (section 2.4): `{ obj, put(spot, yaw), end() }` for each prop named in `cast`. A generic path-follower with an arc (a sin lift) is ~20 lines in the player; the Market's boat needs a "ring" path kind (`{ ring: { cx, cz, r, from, to } }`) because it sails round the fountain. |
| `sound` | **Yes**: `walk.audio` has `trill`, `landThump`, `tick` and the cue sounds in `src/jobs/cuesound.js`. | Ids are the existing function names, checked against a list by the validator; no new sounds in slice 1 to 3. Muted under the device's own mute and the game's sound setting: nothing new. |
| Caption | **Yes** (`glimpselive.js` caption, TV scale, safe areas, 0.5 s fade). | Moves inside the frame (section 2.2) and takes a phrase id. |
| Fade in/out | `promotion.js` does it (0.55 s black). | A shared 6-line helper both use. |
| Two cats' copies, a crowd | **No.** | Out of scope: a scene has at most one cat copy. |
| Speech, voice | **No** (and none promised). | Out of scope. Captions only. |

## 2. How it runs

### 2.1 One player, reusing the glimpse

One module, `src/scenes/player.js` (a lazy chunk, loaded only when a scene is due), builds on `createGlimpse` (the camera path) and the **frame**, and runs the shots as a tiny
timeline. It does not reuse `createGlimpseLive` whole (that one owns exactly one caption and one drift), but it copies its four proven behaviours, and the player imports them rather than re-writing them:

- **The camera is written after `player.update`**, from `afterCamera(dt)` (the story host's own hook, `docs/story-host.md`; the walk frame already runs it), and when the scene ends it simply stops writing: the follow rig is back next frame (as in `glimpselive.js`).
- **`session.glimpseHold = true`** for the length, set at start, cleared in one `finally`-style `release()`. The cat stands still, its head idle holds, errands and jobs stay quiet.
- **The first input never skips**: the same 0.25 s grace, autorepeat ignored, pad baseline recorded on the first update (`glimpselive.js` `attach`, `padScan`).
- **Caption placement** under the HUD and the toasts cleared (`world/guideroom.js` `placeBelow`, `clearToasts`).

### 2.2 The frame (from `story-preview-frame`)

While a scene plays the player shows the letterbox frame: bars top and bottom (the same ones the story preview card uses), the caption on the lower bar, the **Skip** hint on the upper one. What the design needs from it (the interface, **not yet in code**):

```js
const frame = createStoryFrame(hudRoot, { tv, reduced });   // adds the bars + a caption slot to the HUD, returns:
frame.caption(text);   // sets the caption (empty = none)
frame.hint(text);      // the "Tap to skip" line
frame.dispose();       // removes everything it added, always safe to call twice
```

It must use the HUD's safe-area inset and the TV scale (`--tv-s`), as `#hud-job-caption` does, and CSS only (no inline `on...=`, no `eval`; inline *styles* are allowed: `docs/csp.md`).

### 2.3 Input is blocked, and never stuck

- **Cat input.** `session.glimpseHold` stops the cat's walk. Buttons (meow, jump, hop, interact) are ignored by the same flag in the walk's input path **for the length**; slice 1 adds a pin test that a press during a scene starts nothing (no meow, no pounce, no interact), because only movement is held today. (`interact()` goes through the story's `prompt()`: a story's `prompt` returns null while `host.scenePlaying()` is true.)
- **Never stuck.** The player is wrapped: the update loop catches any exception, calls `end()` and logs through `diagnostics.note('scene', err)` (the host already does this for a throwing story). There is also a **time-out**: the scene ends at `1.5 x` its declared length even if a shot never reports "arrived". A scene also ends at once when: the walk ends or the page is hidden (`dispose`), a second cat joins on this screen (`paused()`), a room starts, the tab loses the walk (`sessionStore.isCurrent` false), a fight starts, photo mode is entered, or the scene's own data fails validation at load (then it never starts: the story goes on as if it had no scene). **Every end path runs the same `end()`.**
- **Reentry.** A scene started while one is playing is refused (one `active` flag, like `createApprentice`).

### 2.4 One tap skips, and skip is the END state

Skip, by any key, pointer, touch, pad button (after the grace), or the on-screen **Skip** (a real button, 44 px minimum, pad/keyboard focusable, Esc and pad B also work), does **not** stop the timeline where it is. It calls
`finishNow()`:

1. for every cast member, put it at its `end` spot and yaw, `end()` on every prop handle, stop every walk, clear every pose;
2. for every action of every *later* shot: apply its end state (a `move` puts the prop on the path's last point, a `walk` the last spot, a `face` the final yaw);
3. the sounds of unplayed shots are **not** played (a skip is quiet);
4. fade (0.25 s, none under reduced motion), then `end()`.

This is why every scene must list `end` for everything it moves, and why the validator checks that **every `who` and `prop` in any action has an `end` row** and every `end` row names a cast member. "Nothing half way" is a test (slice 1): run each scene, skip at each of 20 times in its span, compare the cast's final positions to `end` byte for byte.

**The story's own state, not the scene's, is the truth afterwards.** A scene never writes the save and never changes story logic. At the end the player calls the story's **`restore()`** (the Market's `scene.sync(st)` already puts every prop where the saved state says). So a skipped or broken scene can leave the world only *as it would have been without a scene*. The adapter a story exports for scenes is small:

```js
// in the story's start(host) return, next to update/prompt/interact
scene: { cast: { boy: { from: 'story', handle: () => boyHandle }, boat: { from: 'story', handle: ... }, cat: { from: 'copy' } }, poses: {...}, restore() { scene.sync(st); } }
```

### 2.5 Reduced motion

Under `host.reducedMotion` (in-game switch or device setting: `stillMotion`): **stills with captions**. The scene becomes one still per shot: the camera **cuts** to each shot's last stop, every actor and prop is placed at that shot's end state (no walking, no sailing, no fades), each shot holds `max(2.0 s, caption reading time)` (reading time = 0.06 s per character, **proposed**), and the total limit is not applied (it is for motion). Sound ids are skipped except one soft tick at each cut. Skip works the same. This matches `createGlimpse`'s reduced mode (one still, 2.0 s) and `promotion.js` ("cuts only, no fades, no hops").

### 2.6 TV/Board, pad and keyboard

- **TV/Board** (`html.tv`): the frame and caption scale with `--tv-s` (the 32 px / 900 px caption rule in `glimpselive.js`); bars stay inside the safe area. The Board's pad: any button skips (after grace).
- **Pad**: any fresh button press skips; the on-screen Skip is reachable by focus too (B/Escape always skips). The pad baseline logic from `glimpselive.js` is reused so the A press that dismissed the story card never skips the scene.
- **Keyboard**: any key (not autorepeat), Esc, Enter or Space on the focused Skip. **Phone**: a tap anywhere (not only on the button), so a child does not have to aim.
- The skip hint names the press for the device (`{Act}` convention, as the job hints do): "Tap to skip", "Press any button to skip".

### 2.7 Two cats on one screen, and online rooms

**Safest, and proposed: scenes play on a solo walk only, exactly like the stories they belong to.** `hook.js` already says "Stories run on a walk alone only: never in a room, never with a second cat on this screen" (`alone(roomSeed)`), and a scene is part of its story, so it inherits that rule for free: a room walk and a couch-co-op walk have no story, hence no scene, and **nothing is marked seen** (so she sees it the first time she is alone there). A second cat joining mid-scene ends it at once through `paused()` (the Long Dry ceremony's rule), with the end state applied. This means no new network message, no sync of a scene between two screens, and no camera taken from a second player. The cost: a child who only ever plays with a sibling never sees the scene. That is acceptable (the story itself is not offered either); say so in the PR. **Open question for the owner in section 6.**

## 3. Seen, replay, and children who are past the story

### 3.1 The seen flag, and the save step

One seen-bit per scene id. Two shapes fit; **recommended: a `seen` field inside each story's existing record** (`state.placeStories[place].seen`).

| Option | Where | Size | Format step |
|---|---|---|---|
| **A (recommended)** | a `seen` bit-field **inside** the story's record, beside `flags` and `keeps` (`save.js`: `cleanRecord`, `blank`, `merge.js`) | one whole number 0 to `0x3fffffff` per started story: about 10 bytes each, at most ~16 stories = ~160 bytes in a save that is tens of kB | **Yes**: "a new field inside one" top-level key (`docs/save-format.md`): bump `SAVE_FORMAT` 14 to 15, the next `save-keys.json` entry is the previous one **byte for byte** plus nothing (no new top-level key: the log line says "No new top-level key; `placeStories[…].seen`"), the place-story save tests and `catmerge` get the field. |
| B | a new top-level `scenesSeen` bitset (one bit per scene id in a fixed registry list) | ~8 bytes in all | **Yes**, and a **new top-level key** needs the merge rule in `catmerge.js`, a sentinel in `test/savekeys.test.js`, the `save-keys.json` entry, and a fixed bit registry that can never be reordered. |

Why A: the record already has the "bits that only turn on" rule (`flags`, `keeps`) and its merge: two devices' seen-bits are OR-ed, so a scene seen on either iPad is seen on both, and nothing can come undone. The Long Dry's five territories share one record, so its scenes take bits 0 to 9 of `longdry.seen`. It stays out of `STORY_PLACE_IDS`'s id gate (no new id). Why not B: a registry-wide bit order is a bigger thing to keep for ever, and a top-level key is more of a merge rule than the field is.

**This is a save-format step and the owner has not approved one for it.** Do not write it in slice 1 or 2's first PR. **Batch it with the next approved save step** (the world ladder's one save step for three world ids, format 15: `docs/superpowers/specs/2026-12-09-world-build-ladder-design.md`; the owner's 2026-12-10 ruling was "one save step for 3 world ids"). The `seen` field rides in that same bump if the owner says yes; otherwise slice 2 waits.

Checks the builder makes at slice 2 (a record only holding `seen` must not read as "the story is started"): every place that tests "has a record" rather than `step`/`done` (`blank()` in `save.js`, journal `line(rec)` functions: they test `rec.step`/`rec.done`, so they stay null; `cards.js` `soFar`; `hook.js`). A pin test: a record `{ seen: 1, step: 0, done: 0 }` gives the same journal pages and the same story card as no record.

Until the field exists (slice 1) a scene's "seen" is **session-only**: a module `Set` of ids, plays once per page load. Nothing is saved, and `?scenes=1&scene=<id>` forces one for the owner's picture check.

### 3.2 Replay from the journal

The journal's story pages (`src/placestory/journalpage.js`, drawn from the saved record) get, for each story page whose scenes are seen, a **"Watch again" button per scene** ("Watch the beginning", "Watch the ending"). A builder-written row in `list.js` names the scenes (`journal.scenes: [{ id: 'market-open', bit: 0, label: ... }]`): data only, so the journal page needs no lazy fetch and the start-up cost stays ~40 bytes per story (about 0.3 kB gz in all: inside the 0.5 kB budget with the flag, but the PR says so; the fallback is to read the label from the lazy file).

**Where it plays.** The journal lives in the home menu (`src/ui/homemenu.js`), not in a walk, and a scene is staged in the place's own world. So **Watch again = "take me there and play it"**: it starts a walk in that place with a one-shot `replay: '<id>'` (in memory, never saved) and the scene plays at walk start in the world as it is now. The story's `restore()` and the `cast` handles put the boy, boat and props at the scene's own state during the scene and back to the saved state after. So a replay of "the opening" **shows the opening's staging** even when the story is done (the scene owns its props' positions while it runs, then the story's `sync` restores the done state). A replay marks nothing and writes nothing. If the place cannot be reached for a child (locked: `canGoTo` fails), the button is not drawn.

### 3.3 A child who already finished a story before the scene exists

Nothing is written for her. **The seen state is derived**: `seenOf(rec, scene)` = the bit is set, **or** (`scene.when === 'open'` and the record has `step > 0` or `done`), **or** (`scene.when === 'end'` and the record is `done`). So:

- a finished story: neither scene ever plays on its own (no surprise ending she has already lived), and both show a **Watch** button in her journal (they are derived-seen);
- a story under way: the opening is treated as seen (no replaying a beginning on top of a story she is in the middle of), the ending is waiting and plays when she finishes it;
- a story not started: both are new.

The derived rule needs no migration and no extra save write, and it is deterministic across devices.

## 4. Authoring and cost

### 4.1 How a builder job writes a scene from a short brief

A brief for a builder is six lines: the story id, `open` or `end`, the **place** (`src/world/<place>plan.js` coordinates the builder reads), what happens in one sentence per shot, the captions (English, both word sets say the same: no series word), and a **sound** if any. The builder:

1. reads the story's `index.js`/`scene.js` for what a scene may touch (the actor handles, `restore`), adds the `scene:` adapter (about 10 lines) if the story has none;
2. writes `src/placestory/<place>/scenes.js` as data (a sample is below);
3. adds `phrase` ids `scene.<place>.<open|end>.<n>` to `src/clanphrases.js` (ids full, never composed; `test/serieswords` scans it) and the **caption** lines;
4. adds the scene to the area's **`*.contract.test.js`** (rule: new passes add rows to the area's contract test, not a new file): validator passes, total within limits, skip-at-20-times lands on `end`, reduced motion makes one still per shot, a throwing action ends the scene and gives control back;
5. adds `journal.scenes` to the row in `list.js` (data);
6. renders the **pictures** (the headless browser, `scripts/record-page.mjs` helpers): one still per shot, and the end state after a skip at 30 %, for the owner's check.

A scene needs no new feature line in `features/editions.json` while it is behind `?scenes=1`; the flag's line (`scenes`, per edition status) is added in slice 1 (rule: a new `?switch` needs its line).

### 4.2 A sample, fully written: the Market's "A Button for a Key"

World facts (read from `src/placestory/market/layout.js`, `scene.js`, `rules.js`): the boy stands by the fountain's east side at (4.35, 0.9) facing yaw 0.9; his toy boat rests at (4.75, 1.55); the lost-things basket is at (4.3, -0.75); the spawn is south of the fountain (the plan's `^ spawn` at the foot of the square); once the key is fitted the boat sails a ring of radius 2.2 m (height 0.75) round the fountain's centre (0, 0), and when the flag is given back (`FLAG.HOME`) it sails with its flag up and the boy waves.

**Opening** (`market-open`, plays when she first enters the Market with the story not started; 11.0 s, 4 shots, 3 captions):

```js
{
  id: 'market-open', place: 'market', story: 'market', when: 'open', bit: 0, skipTo: 'end',
  cast: {
    cat:  { from: 'copy' },                              // her cat, copied at her own place and yaw
    boy:  { from: 'story', handle: 'boy' },
    boat: { from: 'story', handle: 'boat' },
  },
  shots: [
    { at: 0,   dur: 3.0, cam: { x: 0.5, y: 4.2, z: 9.0, lookX: 3.8, lookY: 0.9, lookZ: 1.0 },       // the square from the south, the fountain small
      action: { kind: 'sound', id: 'tick' }, caption: 'scene.market.open.1' },                      // "A busy little square."
    { at: 3.0, dur: 3.0, cam: { x: 6.4, y: 1.7, z: 3.6, lookX: 4.5, lookY: 0.8, lookZ: 1.2 },        // closer: the boy and the boat
      action: [{ kind: 'face', who: 'boy', at: 'boat' }, { kind: 'pose', who: 'boy', name: 'stand' }], caption: 'scene.market.open.2' }, // "A boy is waiting for his toy boat."
    { at: 6.0, dur: 2.5, cam: { x: 5.6, y: 1.5, z: 3.0, lookX: 4.75, lookY: 0.5, lookZ: 1.55 },     // the boat, still
      action: { kind: 'move', prop: 'boat', path: [{ x: 4.75, z: 1.55 }, { x: 4.9, z: 1.5 }, { x: 4.75, z: 1.55 }], arc: 0.04 } }, // a little rock: it will not go
    { at: 8.5, dur: 2.5, cam: { x: 1.5, y: 1.4, z: 5.2, lookX: 4.3, lookY: 0.9, lookZ: 0.9 },       // back to her side, looking at the boy
      action: [{ kind: 'walk', who: 'cat', to: { x: 3.0, z: 2.4 }, speed: 1.4 }, { kind: 'face', who: 'boy', at: 'cat' }, { kind: 'sound', id: 'trill' }],
      caption: 'scene.market.open.3' },                                                              // "He has lost the key. Maybe the stalls can help."
  ],
  end: { cat: { x: 3.0, z: 2.4, yaw: -0.8 }, boy: { x: 4.35, z: 0.9, yaw: 0.9 }, boat: { x: 4.75, z: 1.55, yaw: 0.9 } },
}
```

Captions (phrase table, **same text in both word sets**; none uses a series word):

| id | English |
|---|---|
| `scene.market.open.1` | A busy little square. |
| `scene.market.open.2` | A boy is waiting for his toy boat. |
| `scene.market.open.3` | He has lost the key. Maybe the stalls can help. |

At the end she stands near the boy and the real cat takes over **where it was** (the copy is removed). **Note for the builder:** `end.cat` is where the *copy* stops; the real cat is **not** moved, so the end cat spot is only a stage mark and she is handed back at her own place: the camera's last stop must therefore return to the follow rig's view without a jump (the player blends the last 0.4 s toward the follow camera's pose, as `createGlimpseLive` starts from it).

**Ending** (`market-end`, plays the moment `host.finish()` succeeds: flag returned, the boat sails; 8.0 s, 3 shots, 2 captions):

```js
{
  id: 'market-end', place: 'market', story: 'market', when: 'end', bit: 1, skipTo: 'end',
  cast: { cat: { from: 'copy' }, boy: { from: 'story', handle: 'boy' }, boat: { from: 'story', handle: 'boat' } },
  shots: [
    { at: 0,   dur: 2.5, cam: { x: 6.0, y: 1.6, z: 3.4, lookX: 4.4, lookY: 0.9, lookZ: 1.0 },
      action: [{ kind: 'face', who: 'boy', at: 'cat' }, { kind: 'pose', who: 'boy', name: 'wave' }, { kind: 'sound', id: 'trill' }],
      caption: 'scene.market.end.1' },                                                              // "The boy jumps for joy."
    { at: 2.5, dur: 3.5, cam: { x: 0.0, y: 3.4, z: 5.6, lookX: 0.0, lookY: 0.9, lookZ: 0.0 },       // wide on the fountain
      action: { kind: 'move', prop: 'boat', path: { ring: { cx: 0, cz: 0, r: 2.2, from: 0.6, to: 6.9 } }, arc: 0.012 }, // the boat sails round once
      caption: 'scene.market.end.2' },                                                              // "The little boat sails, flag up."
    { at: 6.0, dur: 2.0, cam: { x: 2.5, y: 1.3, z: 3.6, lookX: 4.35, lookY: 1.0, lookZ: 0.9 },
      action: [{ kind: 'pose', who: 'boy', name: 'wave' }, { kind: 'look', who: 'cat', at: 'boy' }] },
  ],
  end: { cat: { x: 3.0, z: 2.4, yaw: -0.8 }, boy: { x: 4.35, z: 0.9, yaw: 0.9 }, boat: { ring: { cx: 0, cz: 0, r: 2.2, at: 6.9 } } },
}
```

| id | English |
|---|---|
| `scene.market.end.1` | The boy jumps for joy. |
| `scene.market.end.2` | The little boat sails, flag up. |

Notes on this sample, for honesty about what is **not** a given:

- It names one thing the story code does not export today: the boy and boat **handles** (`scene.boy`, `scene.boat` are internal to `market/scene.js`). Slice 1's Market adapter adds them. The poses used (`stand`, `wave`) are the two the story already has; the sample uses no pose that does not exist (the validator refuses an unknown one).
- The ending's end state equals the story's own saved `HOME` state (boat on its ring, flag up, boy waving). So a skipped ending, and the story's own `restore()` after a normal one, agree: `boat: ring at 6.9` is then overwritten by the live `moveBoat` on the very next frame.
- The ending's reward (the keepsake collar and the journal line) is **not** held back by default: see section 6.
- Coordinates are read from layout numbers, not tested against the live square: the builder runs the walk-through picture check (section 5) and nudges them.

### 4.3 Size cost

Measured today (`docs/headroom.md`, 2026-12-11): start-up **612.9 kB of 720.0**; the Market's story stage is 67.7 of 80.0 kB; several story chunks are tight (treehouse story 62.8 of 65.0, lighthouse 61.2, snowville 60.7, jungle 60.8). **Therefore scenes must not go into the story's own chunk.** They are their own lazy file per place and a shared player chunk.

| Part | Estimate, kB gz (to be **measured** in slice 1: these are estimates from similar files, not figures) | Where |
|---|---|---|
| The scene player, timeline, skip, frame wiring, validator | 3.0 to 4.5 once | lazy chunk `scenes` (the jobs chunk already holds `actors.js` and `glimpselive.js`, so they are shared, not copied) |
| One scene (a recipe of 3 to 4 shots + two caption lines) | 0.5 to 0.9 | `src/placestory/<place>/scenes.js`, lazy, fetched only when a scene is due and only that place's file |
| The adapter in a story (`scene:` handles, poses, `restore`) | 0.2 to 0.4 | the story's chunk (tight chunks: the builder checks `npm run headroom` and moves a helper out if a ceiling falls under 1 kB) |
| Phrase ids + captions (`clanphrases.js` is start-up code) | about 0.06 per line, 5 lines a place = 0.3 | **start-up**; the cost to watch |
| The `journal.scenes` rows + the flag test + the hook call | about 0.3 to 0.5 | **start-up** |

All 14 places with two scenes each: about 14 x 1.4 = **~20 kB of lazy data**, none of it on the start-up path, each fetched ~1 kB at a time. **Start-up growth across the whole plan stays near 0.6 to 0.9 kB**, over the 0.5 kB per-PR limit if done in one PR, so it is split across slices (each under 0.5 kB). If a slice would push over, the captions move into the place's lazy scene file (they are only needed there; `phrase` ids for a scene-only table, kept as a lazy second table the validator reads), which makes start-up growth ~0.1 kB per slice. Neither the 720 kB ceiling nor `startup-kb.json` is touched by a design.

## 5. Build order, and what the owner picture-checks each time

Each slice is its own small pull request, off by default, with before and after pictures from the headless browser (`scripts/record-page.mjs`).

| Slice | What | Behind | Save | The owner picture-checks |
|---|---|---|---|---|
| **1. The player and the Market's two scenes** | `src/scenes/player.js` (+ the per-stop duration in `glimpse.js`, the arrival signal in `actors.js`, the shared fade helper), the validator, the frame hookup (once `story-preview-frame` has merged; else a local stand-in the frame replaces), `market/scenes.js` (the two scenes of 4.2), the Market adapter (`scene:`), session-only "seen", `?scenes=1`, a line in `features/editions.json`; pin tests: skip at 20 times lands on `end`; reduced motion = stills; a throwing shot gives control back; a second cat ends it; no input starts anything during a scene | `?scenes=1`, **default off** | none | A strip of 6 stills per scene (one per shot + the end after a skip at 30 %), at phone, desktop and TV size; the caption/frame placement on all three; reduced-motion stills; a short screen recording the owner can play. |
| **2. Seen flag and journal replay** | `placeStories[*].seen`, the derived rule of 3.3, `journal.scenes` and the Watch button, replay as a one-shot walk intent | `?scenes=1` | **Yes: the save step (format +1), needs the owner's yes, batched with the next approved save step** | The journal page with and without the button; a replay from the home menu; a save from before (no field) shown to give no auto-play for a finished story; the cloud sync of the new field between two devices (the full suite and `save-keys.json` as the proof). |
| **3. Scenes for the stories with a camera already in their story** | the Long Dry's ceremony is already a scene: wrap it in the player (no new look), then the Docks, the Farm, the Park | `?scenes=1` | none (bits already there) | Per place: the strip of stills, plus the place's own "was it clear what happens" line. |
| **4. The rest, one place at a time** | Neighbourhood, Fair, House, Roofs, Seaside, Snowville, Greenhouse, Lighthouse, Mochi: each a `scenes.js`, a row in `list.js`, rows in the area's `*.contract.test.js` | `?scenes=1` | none | Same strip per place; a place's scenes can be held back without holding the rest. |
| **5. Default on** | flip the flag on for everyone, after the owner has seen slices 1 to 4 on a device | the owner's yes | none | One walk through each place's first visit on the real device (phone and TV). |

## 6. Risks and questions only the owner can decide

1. **The save step (slice 2).** A `seen` field in each story record is a save-format step. Decision needed: yes, batched with the next approved save step (my recommendation); or **no step ever**, in which case "first time only" can only be per page load (session) or derived from the story's own state (an opening shown when `step === 0`, an ending when `done` flips): that gives "first time" in practice for the common case but replays after a reinstall or on a second device, and the Watch button would not know which scenes she has seen.
2. **Does an ending hold back the reward?** Today `host.finish()` pays and the keepsake arrives at once. Options: (a) **the scene plays after the reward is saved and shown** (nothing is delayed; the proposal, since it cannot be lost: `payOwed` already waits for the last line), or (b) the scene first, then the reward card (a bigger moment, but a skipped or crashed scene must still pay: it would). Proposed: (a) for the first pass.
3. **A scene over a half-finished toast queue.** Opening: the story card and the "Ready" card are already shown at walk start; should the scene come before or after the card? Proposed: **after** the card is dismissed (the card is what she asks for; the scene is a bonus).
4. **A scene for a child alone only.** Rooms and the couch's second cat get none (section 2.7): a sibling pair never sees one unless one plays alone. OK, or should the scene play for the room's own cat only?
5. **Watch again means "go there".** The journal is in the home menu; replay starts a walk at the place. OK, or is a staged "theatre" view of the scene wanted (more work: it needs the place built without a walk)?
6. **The frame's final shape** (job `story-preview-frame` has no letterbox code yet): the player assumes bars top and bottom, caption on the lower bar, the Skip hint on the upper.
7. **Cat and people limits.** A scene can show one copy of her cat and a story's own characters; no crowd, no speech, no new animation. Is that the right ambition? (Anything bigger is new authoring and new size.)
8. **Sound.** Only sounds the game already has. A scene theme or a sting would be new audio and a new file.
9. **Which stories get scenes.** All 14 in slices 3 and 4, or only the ones the owner names? Venice and the ladder's new worlds get theirs with their stories, not before.
10. **Size.** The estimates above are not measurements; if slice 1 measures the player over 5 kB gz, the frame and caption move into the existing jobs chunk and the budget is re-checked before slice 3.
