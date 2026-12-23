# Play-test: Scent Meadow (2026-12-23)

Branch `switchon-scentmeadow-r2-sonnet`, played headless with `scripts/playtest` (item `scentmeadow-trails`, `?scentmeadow=1`).
The seam now reads the trails (`scent.found`, `scent.gathered`); the watch is "three finds, then the family at the rug".

| Player | Result | Actions | Time |
|---|---|---|---|
| control (guided) | passed | 25 | 1.9 min |
| careful newcomer | **stuck at 2 of 3** | 132 | 9.1 min |

## Control, step by step
1. Start. The cat stands at the gate.
2. E at "E — sniff the trail": paw prints appear; walk the prints to the end of the first trail (hedgehog, west).
3. Sit still and wait (about 3 s) at the end: found.
4. Back to the gate, E to sniff the next trail (mouse, east); sit still about 2 s: found.
5. Third trail (basket, north-east): E at "E — nose the lid": found.
6. Wait a few seconds: the family gathers at the rug.

## Careful newcomer, step by step
1. Start. Read the "Today's errands" panel (say hello to 3 cats, dig up a treasure, take 2 photos) and did those: E on cats, C for photos.
2. Saw "E — sniff the trail", pressed E, followed the blue paw prints to the picnic, pressed E at "E — nose the lid": one find.
3. Went back to the errands: followed the orange ring on the minimap ("Dig up a treasure") for about 90 actions, past the gate, onto the road, and never tried the other two trails.
4. Stopped: stuck at 2 (the harness counted two finds; the third trail and the picnic were never reached).

## Unclear steps, worst first
**1. The errands panel and the orange ring pull the newcomer off the trails.**
- Seen: 90 actions chasing the dig ring after the first find (`2026-12-23-scentmeadow-newcomer-last.jpg`, `...-errands.jpg`).
- Cause: `goalTypes` in `src/world/scentmeadow.js` lists `photo`, `treasure`, `friend`, so the generic errands show in a place whose real task is the trails.
- One-line fix (not applied): do not draw errands in Scent Meadow, or point the panel at the trails. Removing `treasure` alone is **not** safe: `createGoals` draws three goals, and `photo` plus `friend` leave a pool of two (it would draw `undefined`). It needs a guard in `goals.js` or a fourth type, which changes shared code, so it is left for the owner.

**2. The waits are not said in words.** Sitting still (about 2 to 3 s) and waiting for the family at the rug are shown, not told. The control followed a guide line; the newcomer never got that far. Fix: one line of text near each end spot ("sit quietly and wait", already shown at the spot) and "the family is coming" after the third find.

**3. Not checked:** the World Tour map step (travel to Scent Meadow), by script or by hand. No job notice appears in Scent Meadow (it has no jobs), but this was not played from the map.

## Checks
Harness: new `scent` watch, seam read, item in the inventory. Contract rows added to `test/scentmeadow.contract.test.js` (the item and its progress reading; the errand pool stays at three or more). Save format unchanged; no baseline touched.
Gates: typecheck 0 (baseline 0), typecheck:nia 8413 (baseline 8413), any 560 (560), lint, filesize, cycles, fnlength ok, build ok, headroom ok.

Pictures: `pictures/2026-12-23-scentmeadow-*.jpg`.
