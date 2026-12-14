# Review: the play-fight dance switched on for everyone, slice 3 and the switch-on (2026-12-10)

Read: PR #807 (`fight-flow-3`, head `3efd9d7`) and PR #861 (`fight-flow-on`, head `28ddaf9`), both open. #861 contains #807 and #794.
Line numbers are at `28ddaf9`. Slices 1 and 2 were read in #806; its findings are not repeated here.
Report only: no code was changed. Findings come from reading the code, except where a line says a probe was run.

**Short answer: do not merge #861 as it is.** Finding 1 puts the dance's main cue, the icon over the other cat, in the wrong place.
It is on `main` already behind `?flow=1`, and the switch-on gives it to everyone. Nothing found strands a child, and the old panel can still be chosen.

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong;
**low** rare, cosmetic, or a cost with no visible effect.

| # | PR | Where file:line | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #400 (on `main`), made default by #861 | `src/ui/flowfightui.js:310-327` (`placeTell`), `:330-344` (`placeRing`); `src/boot/walkframe.js:477`, `:480` | The icon is projected inside `clanFight.update`, after `player.update` has moved the shared camera to the follow view and before `fightCam.update` moves it back to the fight view. So it is projected from a camera that is never drawn. The harness `tools/verify/fight-flow.html` has no follow camera, so its pictures do not show this. **Probe run** (real follow rig, fight camera and fight; percent of screen, left/top): landscape, camera behind her: icon at 92/78, the spot above the foe at 58/30. Portrait: 50/22 against 50/33. Camera at her side: 22/78 against 39/24. | The icon sits at an edge or corner of the screen, or well above the other cat, instead of over it. With reduced motion the sparkle ring is misplaced the same way. | **high** | Reported |
| 2 | #794 / #861 (couch play) | `src/ui/flowfightui.js:323`; `src/coop/splitview.js:137` | The icon and ring are placed with cat one's camera over the whole screen. In split screen, cat one's view is only the left half (another aspect), and cat two's fight is in the right half under its own camera. | On couch play with the screen split, the icon is on or near the divider, or in the other child's half. Needs a fix beyond finding 1's. Not seen with two real pads. | medium | Reported |
| 3 | #807 | `src/ui/flowfightwords.js:11` | "It slipped away. Nothing lost!" uses "lost", which is on the winter banned-word list that `docs/superpowers/specs/2026-12-09-summer-splash-design.md:50` names. (The Settings label "Fights" uses "fight", also on that list, but the game already says "Fight!".) | A gentle line, but one with a listed word, at the moment a child misses. | low | Reported |

Still open from #806 and now reaching everyone: its findings 5 to 8 (#861 says so). Finding 5, a sideways push held from the first half second
that never dodges, is the one a child is most likely to meet.

## Checked, nothing found

- **Old panel still reachable: yes.** Settings, Fights: Dance / Buttons (`homesettingsview.js:64`, `homesettingsclick.js:204`, in the `change` handler), "Show buttons" during a fight (touch, H, pad L1), and `?flow=0`. Both walk fight builders get the setting (`walkrival.js`, `walkfight.js`), read after `walk.js` sets it.
- **Existing choice kept: yes.** `fightButtons` is a new key; nothing earlier stored this choice (`?flow=1` was never saved), so no choice can be overwritten. Only `true` keeps the buttons.
- **No save change: yes.** `src/saveformat.js` and `test/fixtures/save-keys.json` are untouched, and so are the flat-trace fixtures. The setting is per device.
- **No new per-frame garbage: yes**, beyond what #806 finding 8 already lists. The animator hook is one optional call and allocates nothing itself. The combo code allocates only when the sheet changes.
- **Children's wording: does not hold to the letter** (finding 3, "lost"). No hurt, dead or blood, and nothing scary.
- **A fight that cannot end:** every clue still times out. The combo is offered at most once (on the first win), cannot take a second look, and a miss goes to the next round, so the best of three still ends. A special is refused during the combo and is not used up. Walk end and a hidden tab still abort.
- **Input after the end:** unchanged from #806. `flow-fighting` is removed on every end, and the other pad's reader stops when it is gone.
- **Co-walk:** wire events are unchanged. The combo and the setting are local to each device, and neither is sent.
- **Board tag-team:** `coop.mate` needs a joined cat two with both pads, so #806 finding 2 is fixed. The tray copies `data-flow` and hides its zoom pair, and hides altogether with "Two players", so finding 1 there is fixed. The hint no longer asks for a sideways push (finding 3), and the game's Reduced motion stills the pulse (finding 4).
- **Reduced motion in slice 3:** the reply does not carry into the beat. The "2" badge is still. The icon's bob and the pulse stop with the game's setting.
- **Editions:** `flow-fights` is updated (on everywhere, swift missing, `fightButtons` listed). `docs/editions.md` also gains rows from other features, because it is regenerated whole.
- **Tests:** none weakened. The changed expectations in `flowfight`, `boardtray`, `coopseam` and `settings` follow the new default and the new key, and `series-words-off-home.json` only gains the three new Settings words. No test covers the click on the Settings row reaching a walk's fight.

## Cannot be checked without a device or a real fight

- Finding 1 on a real screen: the probe runs the real camera code without a renderer or a page.
- Finding 2, and any two-pad tag-team, need two pads.
- Board: the far row against the tray, a second child's touch while the first rests a finger on the glass, and the 180 degree labels.
- The icon's size and colours against bright and dark places, and against the score strip on a small phone held sideways.
- Whether 4 s plus the combo's second tell is comfortable for a young player: that needs a real fight.

## Suggested fix jobs

| name | files | done when |
|---|---|---|
| `fight-flow-icon-after-camera` | `src/ui/flowfightui.js`, `src/game/clanfight.js`, `src/boot/walkframe.js`, `test/flowfight.test.js` | The icon and ring are placed after the fight camera has written the frame's camera. A test with the real follow rig and fight camera finds the icon within 2 percent of the spot above the foe as drawn. A real-game picture (not the harness) shows it over the cat. |
| `fight-flow-icon-split` | `src/ui/flowfightui.js`, `src/coop/splitview.js`, `test/` (split or flowfight test) | In split screen the icon and ring are placed with the fighting cat's camera, inside that cat's half. A test covers cat one's and cat two's fight. |
| `fight-flow-gentle-miss-line` | `src/ui/flowfightwords.js`, `test/flowfight.test.js` | The missed-combo line has no word from the winter banned list (for example "It slipped away. Have another go!"), and a test scans `FLOW_LINES` for those words except "fight". |

Finding 1 should be fixed before #861 merges.
