# Cue checks: every story, job and errand step (2026-12-11)

The automatic half of the all-areas playtest. `test/cuechecks.test.js` plays as someone who knows nothing beforehand: it goes where the map pin (or
the errand cue) says, and does what a step asks there. It runs on `main` at b57d177ce, cues on (the default). It looks at no pictures: whether a
mark is visible on screen, behind a wall or too small is the other half of the audit.

Each `KNOWN_` list in the test holds today's gaps. A new gap fails the test; a fixed one does not (delete its entry when you fix it).

"Open PR" below means [#1139](https://github.com/pniessen/cat-game/pull/1139) (fix-reach-step-hint) or
[#1173](https://github.com/pniessen/cat-game/pull/1173) (fix-docks-job-guidance); both were still open when this was written.

## Findings

| # | Area | Step | What is missing | Pinned in the test as | Open PR? |
|---|---|---|---|---|---|
| 1 | Reef | `reef-lanterns` step 2 (listed as `reef-lanterns` in the test) | The step's lantern effect throws as it starts: `JOB_THREE` in `src/game/walk.js` has no `OctahedronGeometry`, which `src/jobs/places/reefacts.js` uses with cues on. The real lantern corals are not lit by the job, and its halos and columns never appear. The order is still shown by the repeat step's own coloured columns, so the job can be finished. | `KNOWN_ERRORS` | Neither |
| 2 | Neighbourhood | story, warm the mouse's nest | The pin leads to the nearest soft thing, which from the nest is the big towel. The mouse hands it back, and the pin leads to the towel again, for ever. Only the pompom works; nothing points there. | `KNOWN_LOOPS` | Neither |
| 3 | Farm, Market, Lighthouse, Greenhouse, Moon, Reef, Crystal, Treehouse, Jungle, Snowville | any recipe job, while a hand-built job or an errand of the day is held | Noticing the trouble does nothing and says nothing (the Lighthouse kitten keeps the glasses job shut). It opens again when that job ends, or after 90 s without progress. The other way round is silent too: the hand-built offers go while a recipe job runs. | `KNOWN_SILENT` (now empty) | **Fixed** for the noticed trouble: it says "Finish what you are doing first", once an approach. The other way round is still silent. |
| 4 | Roofs | `roofs-kite` steps 1 and 2 | The motes of step 1 run on to where step 2 ends, about 10 m past the pin. The stair twinkles of step 2 stop at the chimney stack, about 9 m short of the pin (the ridge leads on). Possibly meant; worth a look on screen. | `KNOWN_ASTRAY` | Neither |
| 5 | House | `house-toymouse` step 1 | The motes run on toward step 2, past the pin. Possibly meant. | `KNOWN_ASTRAY` | Neither |
| 6 | Every job place | every step | No words say which button or verb the step wants (the job card shows the premise and the ending only). From reading the code; not tested. | not pinned | **#1139** addresses it |
| 7 | Every job place | carry steps | While she carries a job's thing, "E, put it down" is offered anywhere, though every such step completes by itself on arrival. Pressing it only drops the thing. From reading the code; not tested. | not pinned | **#1139** partly (a drop near enough counts; elsewhere it is marked and can be picked up) |

## What passed

- **Jobs.** All 48 recipes: the pin is there on every step, and every step completes at a spot the pin leads to.
- **Light pools, stair tops and mote paths** lie by something their step names, apart from rows 4 and 5.
- **E prompts.** Every kind of prompt the game sets is handled by the E button (`stray-wait` only says to wait, and has no "E"). An errand's E
  either starts it or says why not.
- **Errands.** Every errand at every place can be finished by going only where its cue says (hop with the hoop's height; race on a stand-in
  course; on flat, open ground).
- **Stories.** Seaside and Lighthouse can be played from first step to last by following the pin and pressing E, and the Pillar stands where
  the pin is.

## The Seaside flag pin ("about 9 m off")

Not reproduced from the code: the pin is on the flag until she holds it, then on the step's own finishing spot, and the step completes there.
The screen playtest (#1222) did see something there, so treat it as open until someone looks at it on screen.

## Not checked automatically

- **Heights, walls, water and timing.** The job and errand players walk straight lines on flat ground, take the pin's step height, and leave
  out the watchers (the creatures that notice a noisy cat). The map pin itself has no height.
- **Stories other than Seaside and Lighthouse** are not walked by this test. In a one-off trial walk, Farm, Greenhouse, Fair and Docks reached a
  moment with no pin (whether that was the end was not checked). Market, House, Park, Snowville Pocket and Rooftops stopped part way, some at
  something the simple player does not do (a balcony, a meow facing the right way); the Park, Pocket and Rooftops stops were not looked into.
  None of these is claimed as a gap (the Neighbourhood one, row 2, is). The five Long Dry places, Mochi and Lantern Night were not tried;
  `test/longdryguide*.test.js` and `test/cuestory*.test.js` cover parts of them.
- **Hand-built jobs and errands of the day** (Farm, Market, Lighthouse, Greenhouse, and the kinds at Moon, Reef, Crystal, Treehouse, Jungle,
  Snowville) are checked only for blocking (row 3), not walked step by step.
