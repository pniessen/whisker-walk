# Review: do the newer motions and animations honour Reduced motion?, 2026-12-10

Read against `main` at `dda73cf0f`; line numbers are at that commit. Report only: no code or test was changed.

A family can ask for less motion in two places: the game's **Reduced motion** switch (Sound & controls) and the **device's**
setting (`prefers-reduced-motion`). `src/reducedmotion.js:5-10` combines them. The audit's "0 running animations"
(`docs/a11y-audit.md:35`) emulated the device setting and counted page (CSS) animations. It did not measure the switch
alone, or the 3D drawing in a walk.

**In short:** neither setting is honoured everywhere.
- In a walk, the device setting is not read: only the switch is (the shared cue marks are the exception).
- On the home screen and in several cards, the switch does not reach CSS animations: only the device setting stops them.
- Other cats are posed without either, so the newer cat motions play on them in full.

Severity: **medium** a family that asked for less motion clearly still gets it; **low** small, brief or rare.

## Findings, ranked

| # | file:line | What moves | Does reduced motion stop it? | Evidence | Severity |
|---|---|---|---|---|---|
| 1 | `src/game/walk.js:441` (and `:964`, `src/game/walkbuild.js:74`, `src/game/avatar.js:530`) | Almost everything in a walk: her cat's bob and newer motions, camera easing, wind, weather, particles, jobs, stories, the opening glimpse, the skateboard, the play-fight tell, gate pieces | Switch: yes. **Device setting: no** | `const reducedMotion = settings.get('reducedMotion')`, handed to every walk module and to `session.reducedMotion`. `src/settings.js:14` defaults it to `false` and nothing in that file reads `matchMedia`. | medium |
| 1a | `src/jobs/jobbox.js:20-23`, `src/jobs/live.js:141`, `:165` | The job card's pulsing step (`job-now`, endless) and `job-pop` | Switch: yes. **Device: no** | Stopped only by `.hud-job.reduced`, set from the same walk value; the CSS has no media query. | (in 1) |
| 1b | `src/ui/flowfight.css:30-36`, `src/ui/flowfightui.js:318`, `:395`; `src/ui/flowtell.js:18-37` | The play-fight dance (on by default): the bobbing icon, the other cat's stretch and tail lash | Switch: yes. **Device: no** | `.still` and `bendTell`'s held pose both come from `s.reducedMotion`; no media query for `.flow-tell`. | (in 1) |
| 2 | `src/ui/visitcelebration.js:286`; `src/style.css:2367`, `:2385`, `:2403`, `:2409`, `:2417-2421` | The visit celebration on home: falling confetti, the card's pop, the **endlessly wiggling present** | Device: yes. **Switch: no** | The file never reads the setting; the only stop is the media query. These are the very animations the audit counted. | medium |
| 3 | `src/strayupdate.js:74-203`, `src/clancats.js:335-379`; also ghosts, birthday gathering, Long Dry gatherings and ceremonies, role-quest rings | Other cats: ears, sneeze, scratch, tail drift (`idlelife.js`), sit-down, nap and stretch eases, turn and start/stop lean, scared tremble, ask-to-be-petted, tail swish, whiskers, body bob | **Neither** | `animateCat(...)` is called with four arguments, so `reducedMotion` is `false`. The modules honour the flag when given it. The comment at `src/cat/animator.js:112-114` (only her own cat is passed it) predates these motions. | medium |
| 4 | `src/style.css:175` (`guide-key` is stopped by device only), `:1232`, `:1502`, `:2298`, `:2436`, `:2534`, `:2611`, `:2858` | Key-cap flashes in the hint (endless), skill-unlock card pop, visit badge pop, open den spot pulse (endless), welcome bubble's slide, name-box pulse, waiting fight buttons' fade (endless, opacity only), HUD skill badge pop | Device: yes. **Switch: no** | Each has a `prefers-reduced-motion` rule only; no code that adds these classes reads the setting. | low |
| 5 | `src/rolequest/queendeeds.js:59`, `src/rolequest/deputydeeds.js:48`, `:123`, `src/trials/hoops.js:99-106`, `src/world/denwishdraw.js:178` | Bobbing "find me" and "mark me" signs, the trial hoops' pulse, flag and badge, the den cats' wish bubble | **Neither** | `Math.sin(clock …)` on position or opacity with no flag read anywhere in the file. | low |
| 6 | `src/skate/boardpose.js:156-160` | Skateboard: her tail keeps waving as she rides | **Neither** (the rest of the ride does stop) | `R.tailWave * Math.sin(t * 2.2 - i * 0.7)` is not gated by `reduced`; `lean`, `wobble` and the phase are. Behind `?skate=1`. | low |
| 7 | `src/placestory/mochi/hayloft.js:156-170`, `src/placestory/longdry/beavers.js:41-49` | Mochi's tumbling kittens and nose touch; the beavers' waddle, breathing and tail pats | **Neither** | No flag is read in either file. Brief or small. | low |

## Proposed fix jobs

| # | Job (`name \| goal`) |
|---|---|
| 1 | `walk-os-reduced-motion` \| The walk's one reduced-motion value (and the three other reads in finding 1, and `src/boot/guidance.js:29`) comes from `prefersReducedMotion(settings)`, with a test that fakes `matchMedia`. **Owner's choice first:** the same value goes to `qualityAdapter.beginWalk`, so device-setting families on Auto quality would move to the Low tier (`src/render/quality.js:342`; `docs/VISUAL-PASS.md` says "Auto + reduced motion stays LOW"). Either accept that, or give quality its own value. Covers 1a and 1b. |
| 2 | `visit-celebration-still` \| With the switch on, the celebration has no confetti, pop or wiggle. |
| 3 | `other-cats-still` \| Strays, clan, ghost, gathering and ceremony cats are posed with the walk's reduced-motion value, with a test. (Their legs still walk.) |
| 4 | `ui-switch-css` \| One class on `<html>`, set from the switch (as `hf-still` is), stops the animations in finding 4; extend it to finding 2 if job 2 prefers CSS. A test lists every `@keyframes` and its two stops. |
| 5 | `quest-signs-still` \| The signs, hoops and wish bubble in finding 5 hold still. |
| 6 | `skate-tail-still` \| No tail wave in the riding pose with reduced motion (before the skateboard goes on for all). |
| 7 | `story-extras-still` \| Hayloft and beavers hold still. Lowest value; skip if not wanted. |

## Already reported elsewhere (not repeated)

- Job stairs and light pool ignore the device setting: PR #956 (cue soft-fail review), finding 9.
- The new loading screens ignore the switch: `docs/reviews/2026-12-10-splash-wire.md`, finding 6 (#784 and #837 are still open).

## Checked, nothing found

- **Cat motions on her own cat, with the switch on:** `stairclimb.js` (held pose), `jumppose.js` (flat pounce, shallower
  landing, no tail steering), `sitdown.js` (a short soft change), `turn.js` (softer bend, no lean), `stalkcreep.js` (half
  roll, no wiggle), `idlelife.js` (only breathing and slow blink), `startstop.js`, `askpet.js`, `scaredease.js`,
  `stretchease.js`, `purrflutter.js` (all off), `napease.js` (snaps), `swimpose.js`, `headlife.js`, `taillife.js` (softer),
  `restlook.js` (one slow dip), `whiskerlife.js` (no quiver), `henfight.js`.
- **Cue marks:** `src/cuemarks.js` reads both settings itself (`stillMotion`) for the twinkle, call rings and burst; the
  pillar and paw trail have no timed motion. (Exceptions are in #956.)
- **Skateboard:** no wobble, deck lean, push or tricks' tuck; the leaps on and off are instant. The camera still eases out,
  which `docs/reviews/2026-12-10-skateboard.md` records as the same as the sleds.
- **CSS stopped by both:** guide ring, arrow and thumb; teleport swirl; tunnel crawl; party banner, balloons, confetti,
  present and new portrait; holiday strip and snow; map and Today-card nudges; "role up" title; the "Show buttons" pulse.
- **CSS that is a fade or colour change only** (no travel): the splash fade, the toast fade (its rise is stopped by the
  device setting), settings switches, small hover and filter transitions.
- **Home and map:** home scrolling is not smooth under either setting (`homenav.js`) or under the device setting
  (`dressingroomdom.js:93-94`, which does not read the switch: a smooth scroll the player's own tap starts). The walk-around
  map passes `reducedNow` (both) to its camera, walker, sway and cat. The dressing room's cat turns only when dragged.
- **Woods fireflies** (finding 3 of the 2026-12-10 code review): the anchor is now set once under reduced motion.

## Not checked

- Nothing was run in a browser or on a device: every row comes from reading the code.
- The many `src/world/` beauty passes were not read one by one. They take the walk's value, so finding 1 applies to them; a
  search for sine-driven movement in files that never mention reduced or calm motion turned up only those listed above and
  older effects.
