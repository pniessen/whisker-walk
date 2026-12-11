# Review: the `?flow=1` fight, slices 1 and 2, before it is switched on (2026-12-10)

Read as a whole: slice 1 (#400) on `main` at `cc97809`, and slice 2 (open PR #794, branch `fight-flow-2`) at `6819325`.
Line numbers marked **main** are in the first, lines marked **#794** in the second. Slices 3 and "on" are not written yet and were not read.
The 2026-12-10 daily review's notes on #400 (editions line, `escapeHtml`, body classes removed on hide, end and abort) are not repeated.
Report only: no code was changed. Findings come from reading the code, except where a line says a probe was run.

**Short answer:** no way was found for the fight to strand a child, or to leave `flow-fighting` on `<body>`. Co-walk cannot disagree on a
result. Findings 1 to 4 are worth fixing before it is switched on; 1 and 2 only matter on the Board.

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong;
**low** rare, cosmetic, or a cost with no visible effect. Everything here is behind `?flow=1`.

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #400, #794 | `src/ui/flowfightui.js:137` (main), `:180` (#794); `src/board/tray.js:10`, `:34`, `:49` | The fight renames only the first `.tui-btn` of each action. The Board's mirrored tray (the second set of walk buttons along the top edge) copies `aria-label` and `class` from them but not `data-flow`, and `flow-fighting` does not hide it. Its taps pass through to the real buttons, so they answer the fight. Its zoom buttons do nothing during a fight. | On the Board, the far-side buttons keep the paw, meow and photo pictures during a fight; meow silently means Swipe and photo means Dodge. With #794's "Two players" on, the far side has two rows at the top, and the tray one answers as the *near* child (it uses up that child's guess). | medium (Board) | Reported |
| 2 | #794 | `src/coop/index.js:179`; `src/coop/cattwo.js:23`, `:122`; `src/ui/flowfightui.js:153` | The tag-team is on whenever `coop.two` is true, and `coop.two` is `state.joined \|\| w.carry`. `carry` stays true when cat two is only waiting: the walk is in a room (online co-walk), or pad two is lost. No partner can then answer. | After couch play, a child alone in a room walk reads "Tag team!" and, after a wrong guess, "Your partner can still get it". Their buttons are ignored until the window runs out and the round is lost. | medium (needs couch play first) | Reported |
| 3 | #794 | `src/ui/flowfightui.js:97`; `src/board/touchplay.js:89` | #794 rightly stops a leading finger from producing a stick during the fight, but the Board still shows the touch hint, "Push sideways to dodge, or tap a move". In finger mode (the default) pushing now does nothing. Joystick mode still works. | A child on the Board drags sideways as told and nothing happens. Tapping Dodge works. | low (Board) | Reported |
| 4 | #794 | `src/ui/flowfight.css:69`; `src/ui/flowfightui.js:334-338` | The "Show buttons" pulse is stilled only by the system's `prefers-reduced-motion`. The game's own reduced-motion setting (`src/game/walk.js:441`, `s.reducedMotion`) is not read here, unlike the tell icon, which gets `.still`. | With the game's Reduced motion on (system setting off), the right button still pulses. | low | Reported |
| 5 | #400 | `src/ui/flowfightui.js:242-249` (main), `:343-349` (#794) | `sidestep()` sets `rested = false` before `play('dodge')`, and `play` drops anything in the first 0.5 s of the clue. A push made early is used up. | A child who pushes sideways as soon as the clue appears, and holds it, never dodges; they must let go and push again. | low | Reported |
| 6 | #794 | `src/ui/flowfightui.js:156`; `:362-379` | `setFightTell` is a module-wide hook that nothing clears on `hide()` or at walk end; it keeps `foe` and `mine` (the old walk's cat) until the next fight UI is built. While a fight is on it bends *any* cat but mine that is in the clue's pose within 1.1 m of the foe's spot. | Nothing, normally. Possibly a co-walker's cat sneaking right beside the foe is stretched too. | low, possible | Reported |
| 7 | #794 | `src/coop/fightmate.js:23-27`; `src/coop/index.js:241` | `mate.step` is not run while the walk is paused, so the partner pad's last-seen buttons are from before the pause. A button held on the first frame after Resume reads as a new press. | Possibly one unmeant guess by the second player after a pause. In a tag-team a wrong one is only held. | low, possible | Reported |
| 8 | #400, #794 | `src/ui/flowfightui.js:225`, `:236-237` (main); `:156-163`, `:329`, `:334-338` (#794); `src/coop/fightmate.js:23`; `src/ui/flowtell.js` | Per-frame allocations: template strings for the tell key and positions; `querySelector` with a built selector and a `find` closure every frame under "Show buttons"; a `find` closure per animated cat per frame during a clue; a new `down` array per pad per frame. | Nothing directly; garbage-collection pressure on older iPads. | low | Reported |

## Choices for the owner, not counted as defects

- #794: "Two players" has no way back for the rest of the walk. A child alone who taps it then has two guesses (their own buttons and the far row).
- #794: with "Show buttons" on, the tag-team stops: the partner cannot answer on the sheet.
- #400: speed does not score, but any answer in the first 0.5 s is ignored without a sign.

## Cannot be checked without a device

- Board: the walk buttons and the tray answer on `click`, while #794's far row answers on `touchstart` because "a second finger makes no click". If
  that holds on the console, the near child's Pounce, Swipe and Dodge may not register while the far child has a finger resting on the glass.
- Board: whether #794's far row and the tray overlap (by the CSS sums they come within a few pixels, and overlap with Zoom buttons on), and whether
  the far row's 1.15 rem text is readable (it has no `html.tv` size rule, unlike the rest of the strip).
- The tell icon against the score strip on a phone held sideways; whether the stretch and tail lash read on a phone.
- Couch play with two real pads; VoiceOver reading the renamed buttons.

## Checked, nothing found

| Point | What was checked |
|---|---|
| A child stranded | With no input every window times out and the best of three ends. Walk end (`src/game/walkend.js:31`) and a hidden tab (`src/boot/pagelife.js:16`) abort the fight. Pause stays reachable: `flowPress` never takes `pause`, Start still works on a pad, and keyboard pause is the same as in the panel fight. |
| `flow-fighting` left on `<body>` | `drop()` removes it (and `flow-pair`, the strip, icon, ring, far row and button names) on hide, on the pill, and on "Show buttons"; every end of a fight goes through `ui.hide()`. One fight UI is built per walk. |
| Input captured after the end or an abort | `flowPress` needs `uiShowing === 'fight'` and the body class; `key()` falls back to the panel when no fight is on; the strip's and far row's listeners go with their elements. |
| Co-walk disagreeing | Wire events are unchanged. Each device runs its own fight and sends only "begun" and "done"; the shorter flow timings change nothing shared. |
| Bent cats after the tell (#794) | Probe run: tabby, Siamese and Hagrid, all three moves, with and without reduced motion. 100 frames of the tell equal one frame (nothing piles up), and the six poses tried afterwards match a cat that never had it. |
| Tag-team state between fights and walks (#794) | Held guesses reset on each new fight, round and second look; `boardPair` lives in the per-walk UI object. |
| HTML and CSP | `renderFlowHtml` and `renderMateHtml` escape every value; `fightScore` is allowlisted with a reason; the sparkle ring's `innerHTML` is a constant. No inline handler, `eval` or inline script. |
| Phrase table | #794's three new lines (`flow.two`, `flow.team`, `flow.tried`) are in `flowfightwords.js`. Move names and the teach line are the panel's own constants, as before. |
| Reduced motion, apart from 4 | Held tell pose, backed-up charge, still icon, still sparkle ring, no tail lash. |
| Editions | `flow-fights` has its line (`?flow`, "flag"); #794 adds nothing that needs a switch of its own. |
| #794's own checks | All its CI checks were green when read. |

## Suggested fix jobs

| name | files | done when |
|---|---|---|
| `fight-flow-board-tray` | `src/board/tray.js`, `src/ui/flowfight.css`, `test/` (tray or flowfight test) | During a flow fight the tray either shows Pounce / Swipe / Dodge like the near buttons or is hidden (hidden whenever "Two players" is on); its zoom pair is hidden; it is back as before after the fight. |
| `fight-flow-partner-present` | `src/coop/index.js`, `src/coopseam.js` or `src/ui/flowfightui.js`, `test/flowfight.test.js` | The tag-team is on only when a second player can answer now: with cat two carried but not joined, or its pad lost, one wrong guess loses the round as it does solo. |
| `fight-flow-board-hint` | `src/ui/flowfightui.js`, `src/ui/flowfightwords.js`, `test/flowfight.test.js` | On a Board in finger mode the hint does not ask for a sideways push. |
| `fight-flow-pulse-still` | `src/ui/flowfightui.js`, `src/ui/flowfight.css`, `test/flowfight.test.js` | With the game's reduced motion on, the right button has a steady ring and no animation. |
| `fight-flow-early-push` | `src/ui/flowfightui.js`, `test/flowfight.test.js` | A sideways push begun in the first 0.5 s and still held dodges once the tell has shown. |
| `fight-flow-tell-hook` | `src/ui/flowfightui.js`, `test/flowfight.test.js` | `hide()` leaves no reference to the walk's cats, and only the foe's own cat is bent. |
| `fight-flow-mate-pause` | `src/coop/fightmate.js`, `src/coop/index.js`, `test/flowfight.test.js` | A button held across Pause and Resume does not answer. |
| `fight-flow-frame-allocs` | `src/ui/flowfightui.js`, `src/coop/fightmate.js` | A frame with an unchanged clue builds no strings, arrays or closures in the flow code. |

Jobs for #794's findings can go on its branch before it merges, or follow it.
