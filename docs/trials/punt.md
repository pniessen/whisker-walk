# Trial: the Docks punt (supper story, chapter 3)

Prototype only, not for merging. Dev server only: `?punt=1` (off by default; a build has none of it).

## Pass / fail criteria (written before building)

| # | Area | Pass | Fail |
|---|---|---|---|
| 1 | Boarding | At the steps one press of the action button puts her in the punt, from dry quay or from the wading band, in the same frame or two. | Needs aiming to the half metre, a second press, or a jump; another prompt hides it. |
| 2 | Riding | The punt glides at one steady speed to the mooring; stick, paw button, meow and repeated presses never drop her in the water or change the speed. | She falls off, jitters, is pushed by the water or collider pass, or passes through a barge or bridge. |
| 3 | Choosing | "Look at another mooring and press" picks what she meant, and the prompt names it before she presses. | She cannot tell where she will go, or cannot reach one of the three moorings. |
| 4 | Getting off | At the steps she lands on dry ground facing inland and walks off at once. | Lands in the canal, inside the quay edge, or is shoved on the next frame. |
| 5 | Camera | At 375x812 and 812x375 the punt, the cat and the far steps stay visible through a whole crossing; a thing drifting from the east barge is seen long enough to react (2 s or more) without losing the choice of destination. | The punt leaves the screen, the camera clips through something, or watching for the drifting thing fights choosing the crossing. |
| 6 | Water edges | Boarding and landing are clean at both banks; a walk note taken mid-glide holds a dry spot. | Any stuck, wet or stranded state at an edge. |
| 7 | No soft lock | From every state (each mooring, mid-glide, after pause, after leaving and starting a walk) there is a way to dry land with one or two presses. | Any state with no way out. |
| 8 | Phone controls | Everything is done with the on-screen action button and look drag. | Needs a keyboard key, or the button is missing or covered. |
| 9 | Cost | Prototype is under 600 triangles (6,200 spare under the Docks' 83,584 test cap), under 4 kB gzip, 0 bytes in a production build. | Over any of those. |
| 10 | Seat code | The seal ride / pillion code gives the punt with only small additions, for one cat and for two. | It needs a new system, or changes to the player's movement or the water data. |

Verdict: **build** if 1, 2, 4, 6, 7, 8, 9 pass and 3, 5 are fixable with a small rule; **change** if the ride works but 3 or 5 needs a
different design; **drop** if 2, 7 or 10 fails.
