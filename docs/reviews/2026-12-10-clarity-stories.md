# Review: the five story and errand clarity fixes, 2026-12-10

The five open clarity PRs, read as one set. Report only: no code was changed.

| PR | Branch | Head | Story or errand | Against `main` at `4d7c12ca4` |
|---|---|---|---|---|
| #858 | clarity-story-lighthouse | `184941ca6` | Gull Rock and Pebble | **conflicts** |
| #869 | clarity-story-jungle | `e0866f91b` | Rain Supper | merges |
| #874 | clarity-story-neighborhood | `cdb819db9` | Odd Sock Mystery | **conflicts** |
| #882 | clarity-story-market-lunch | `1092c443c` | the cheese seller's lunch | merges |
| #890 | clarity-errand-stalk | `22f49565a` | the stalk errand | merges |

Line numbers are at each PR's head. All five were also merged together on a throwaway local branch (the two conflicts
resolved by hand, see finding 10), and `pebblestory`, `sockstory`, `placestorymarket.walk`, `market.contract`, `errands` and
`jungle.contract` passed there (374 tests). Findings 1, 3, 4 and 6 were reproduced with short scratch tests that are not
committed. Finding 2 was shown at the cue function; the pick-up before seeing Pebble comes from reading the code.

**No step can now be completed out of order, twice or never.** None of the five changes a step rule, an id, a reward or the
save, so a child who comes back mid-story lands where she did before. What is wrong is in the marks.

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong;
**low** rare, cosmetic, or a cost with no visible effect.

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #890 | `src/errands/stalk.js:28`, `:77` | `PREY_SCALE = 3.5` applies to every prey in all **14** stalk places, not only the Neighborhood and Farm of the title. Only those two (mice) were pictured. Measured boxes: Docks rat 2.1 m long, Moor rabbit 1.1 m tall and 1.5 m long, Seaside crab 1.1 m wide. The player's cat measures 1.6 m long with its tail and 0.95 m tall. Roofs and Market birds and the House mouse (indoors) are scaled too. | A rat longer than the cat, a rabbit taller than she is, sitting in the open from the start of the walk. The look needs pictures to judge. | medium | Reported |
| 2 | #858 | `src/placestory/lighthouse/cue.js:17` | The step-0 cue returns all three coil spots as `take` without looking at `held`. Coils can be picked up before Pebble is seen (the frayed one is far from the rock). The other rope cues drop the Twinkles once one is held. | A gold "take me" star stays on the empty ground where the coil in her mouth was, until she gets within 15 m of Pebble. | medium | Reported |
| 3 | #869 | `src/world/jungleclarity.js:20`; `src/world/junglelife.js:449` | Mossy's Pillar does not step aside for another Pillar, and sets no `cuePin`, so an errand's (on a meow, or after the wait) or a job's can stand beside it. Reproduced with an errand: two `cue:pillar` objects visible. The meow ring's own goal Pillar does defer correctly. It also shows at once, where the design gives a story the Pillar after 20 s (the PR's choice). | Two gold columns in view, against "at most one". She cannot tell which is wanted. | medium | Reported |
| 4 | #882 | `src/placestory/market/cue.js:21` | After the lunch the goal (Pillar, paw trail) is the cheese **stall**, though the step first needs the brush from the middle of the square; empty-mouthed there is nothing to do at the stall. And if the brush is in the lost-things basket (she offered it at the wrong stall), the new branch is skipped and the cue falls back to the balcony flag. | When she asks for help, she is led to the stall, not the brush. With the brush in the basket, she is led to a flag she cannot reach yet. | low | Reported |
| 5 | #874 | `src/placestory/neighborhood/cue.js:52` | `caller` is set to the nearest wool stub, so Call rings spread from a ball of wool. The cue language keeps rings for a character or animal calling her: "Never used for: a goal on the ground with nobody there." | "Somebody is calling you" from an empty lawn. | low | Reported |
| 6 | #890 | `src/errands/markerrand.js:73`; `src/errands/stalk.js:133` | `startTake` does not look at whether this walk's stalk is already done, or whether a job holds the screen. `cueerrands.js` draws takes for every errand regardless. After the 6 s rest the prey and star come back. | The "take me" star returns after she has done it, and shows during a job, when touching the spot only gets a "not now". | low | Reported |
| 7 | #890 | `src/errands/stalk.js:116` | The rise reads `ctx.reducedMotion`, which is the in-game switch only (`src/game/walk.js:441`); the device's "Reduce motion" is not read (`stillMotion`, `src/reducedmotion.js`). Also, the PR says the prey turns to look at her on the first creep: it turns as soon as she touches the start spot. With the in-game switch on and sound off, the first creep changes nothing. | A small hop for a family that asked the device for less motion. | low | Reported |
| 8 | #882 | `src/placestory/market/index.js:178-184` | The three arm swings are not held under reduced motion (the old single nod was not either), and they run with `?cues=0` too, though the PR says `?cues=0` behaviour did not change. | The seller's arm swings three times whatever the settings. | low | Reported |
| 9 | #890 | `src/errands/markerrand.js:73` | While idle, `cue()` now calls `cuesOn()` (a new `URLSearchParams` each time) and builds two objects, and it is asked up to three times a frame. Same class as finding 4 of the code review of this date. | Nothing directly: garbage-collection pressure in every stalk place. | low | Reported |
| 10 | #858, #874 | `lighthouse/cue.js`, `neighborhood/cue.js` | Both conflict with `main`, which now prebuilds the cue objects. Taking `main`'s side drops the fix. #858 needs `SEE = { key: 'see', goal: pebble, take: coilAt, caller: biscuit }` (and finding 2's fix). #874 needs `STUB_STEP.caller` set each call and declared on the object for the type check (or not at all, per finding 5). | Nothing yet. A wrong resolution silently loses the change. | low | Must resolve before merge |

## Checked, nothing found

**All five**
- Step order and repeats: no rule file changed. Each new one-off (mew, burst, chime, munch) fires on a change of state and
  cannot refire every frame: `savePlaceStory` applies in memory even if the write to storage fails.
- Coming back mid-story: nothing new is saved. Wool and crumbs are drawn from the saved flags on `sync`; the jungle marks
  are rebuilt from the saved step; the mew and the bursts do not replay. A walk picked up with the lunch done shows crumbs
  and no eating.
- Text: no new words, so nothing to add to a words table or to escape.
- Screen readers: no new DOM. The new marks are 3D only, like every existing mark, so they say nothing to a screen reader.
- Source-reading tests: the one new one (#882) uses `readSource`.
- `test/helpers/walkharness.js`: #858 and #882 make the identical change (an optional `audio`), it merges cleanly, and both
  sets of tests pass together.

**#858**
- The mew is gated on `cuesOn()` and fires once. The burst on Pebble comes from the cue engine, once per step change.
- Pillar on Pebble with Call rings on Biscuit is one Pillar and one caller.
- Coil Twinkles are keyed by position, so the step change does not double them.

**#869**
- Both marks are disposed with the walk, including when the lazy import lands after `dispose`.
- The Pillar goes on the greeting (her own or a room friend's); the Twinkle goes while the mango is carried and after it is
  delivered. A mango is never saved, so a returning walk marks it under the tree again.
- `?cues=0` never loads the file. Reduced motion: the Twinkle goes through `stillMotion`; the Pillar does not move by itself.

**#874**
- The wool patch hides once its stub appears and after the thief is named. Burst and chime only for newly set stub bits.
- Under reduced motion the burst is dropped by `fx.js`; the chime and the patch change remain.
- With `?cues=0` there is no patch, burst or new chime. `rules.js` is unchanged.

**#882**
- `rules.js` unchanged. The new branch applies only after the balcony is open and before the cheese board is placed.
- The lunch can finish only once, so he eats once. `walk.audio.tick` exists.

**#890**
- Only the stalk errand sets `startTake`; the other errands' cues are unchanged.
- No clash with other grass: with the cue language on the grass mark is **not added to the scene at all** (as on `main`).
  What reads as the mark is the shared Twinkle, not the grass.
- The prey is disposed on reset and on walk end; the rustle plays once per run. All 14 spots are within 8 m.

## Not checked (needs a device or pictures)

- How the scaled prey looks in the 12 unpictured places, and whether any clips a wall, step or plant.
- Whether the market tick (very quiet, 30 ms) can be heard, and how the arm motion reads.
- Whether the wool patch, Mossy's Pillar through the roof and the mango Twinkle are seen from where the PRs claim.

## Suggested fix jobs

Each can go into its PR before it merges.

| Name | Files | Done when |
|---|---|---|
| `stalk-prey-size` (finding 1) | `src/errands/stalk.js`, `test/errands.test.js` | Scale is per prey (or capped by size) so none is longer or taller than the cat; a test measures all 14 places; pictures of rat, rabbit, crab and bird. |
| `pebble-coil-stars` (2, and 10 for #858) | `src/placestory/lighthouse/cue.js`, `test/pebblestory.test.js` | At step 0 a held coil has no Twinkle at its home spot; merged onto `main` with the prebuilt cue objects. |
| `jungle-one-pillar` (3) | `src/world/jungleclarity.js`, `test/jungle.contract.test.js` | With an errand or job Pillar up, only one `cue:pillar` is visible (for example through `goalPillar`, which already defers). |
| `market-brush-goal` (4, 8) | `src/placestory/market/cue.js`, `index.js`, `test/market.contract.test.js` | With empty mouth the goal is the brush (or the basket when it lies there), the seller still calls; the arm holds still under reduced motion; the PR text says `?cues=0` also gets the eating. |
| `sock-stub-rings` (5, and 10 for #874) | `src/placestory/neighborhood/cue.js`, `test/sockstory.test.js` | No Call rings from a thing on the ground (drop `caller`, or the owner accepts the exception); merged onto `main`. |
| `stalk-star-and-motion` (6, 7, 9) | `src/errands/markerrand.js`, `stalk.js`, `src/errands/index.js`, `test/errands.test.js` | No star after this walk's stalk is done or while a job is open; the rise is flat with the device's "Reduce motion"; the idle cue is built once, not each frame. |
