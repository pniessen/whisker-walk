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

## Results (2026-12-04): BUILD

How to try it: `npm run dev`, open `/?punt=1`, walk the Docks. The punt starts at steps on the north quay, 28 m east of the main bridge.
Code: `src/devtrial/punt.js`, one DEV-gated line in `src/main.js`, `test/punttrial.test.js`.

Tried in headless Chrome at 375x812 and 812x375 with emulated touch (about 60 fps), and briefly in the app's browser pane.

| # | Result | What was seen |
|---|---|---|
| 1 Boarding | pass | One tap, from the quay (about 2 m either side, 2 m back) and from the wading band. |
| 2 Riding | pass | 1.40 m/s throughout; a held stick, paw and meow changed nothing. Fixed on the way: a paw tap in the same frame as "push off" cancelled it. |
| 3 Choosing | pass | At a step: across is 110 degrees of look, barge 90, ashore 150, and the button names it. At the barge the two steps are only 30 degrees apart: look left or right of them. |
| 4 Getting off | pass | Set down 4.7 m from the canal's middle, dry, walked straight inland. |
| 5 Camera | **fails for fishing, fine for riding** | Punt and far steps stayed on screen the whole crossing. But in portrait, looking straight across, a drifting thing shows only 1.3 s before she must push (2.5 s zoomed out one step). Looking 30 degrees upstream gives 4.2 s and the button still says "across". Landscape: over 10 s. |
| 6 Water edges | pass | No wet or stuck state. A walk note mid-glide holds a dry spot. |
| 7 No soft lock | pass | 6,000 frames of random presses in the test; pause mid-glide; page reload mid-glide; Head home mid-glide then a new walk; photo mode; 40 s idle. |
| 8 Phone controls | pass | The one action button does everything; paw is a second way ashore. Not tried on a real iPhone or iPad (Safari). |
| 9 Cost | pass | 204 triangles (about 6,200 spare), 17 meshes (merge in a real build), 2.3 kB gzip, nothing in a production build; build and headroom pass (start-up 707.5 of 720). |
| 10 Seat code | pass, with a correction | See below. |

### Does the seat code carry over?

`seatreef.js` and `seatpillion.js` are for **cat two only** (couch play). Cat one's punt came instead from the seal ride's pattern
(`world/reefsealride.js`): wrap `session.fair`, hold `session.perched`, keep `player.perchY` above 0, which already turns off the water
and collider passes. No change to `player.js` or the water data. For cat two, `seatpillion.js` carries as it is once the punt's ride id
is in `PILLION_RIDES` and `seats.js` has a `docks` row (`test/coopseats.test.js` pins that list). Tested in node by borrowing a ride id;
not seen on a split screen. Cat two cannot push off; hopping off mid-glide would drop it in the water, to be pushed to the shallows.
`seatreef.js` is not needed.

### Changes the story needs

1. **Fishing camera:** turn the view about 30 degrees upstream when she boards with things in the water (or use slower, bigger things).
   Looking further upstream than that selects the barge, so do not leave the turning to her.
2. **Where the steps go:** moored dressing boats fill the east end. Only x 27 to 29.7 is free on both banks. The trial uses 28.3, and runs
   mid-canal to and from the barge to miss the red boat.
3. **Punt look:** it reads as one more moored boat. It needs a pole, a lantern or a stronger colour.
4. **Resume:** a picked-up walk puts the punt back north while she may be on the south bank (not stuck: the main bridge). Save its
   mooring, or put her on the north bank.
5. **Barge:** she stays in the punt there. Its deck is crowded (cabin, three crates, rails). Use one held spot for the "washed up" find;
   a walkable deck would mean changing the water data.
6. **Short crossing:** the canal leaves 4.4 m of travel, about 3 s. Enough for timing; do not expect it to feel like a voyage.
7. The action button covers the punt's lower half, and the cat's too in landscape. Same as other rides; check on a device.

### Not built or tried

Room play (a partner would see her glide with no punt: needs a claim event), couch play on screen, gamepad, reduced motion, word tables,
saving, the barge find, the three different drift speeds and the miss help.

**Size:** the punt is M, not L. The review's "M/L if the seat code carries over" holds.
