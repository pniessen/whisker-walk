# Trial: can a child aim the Greenhouse leaf ladder? (not for merging)

How to try it: `npm run dev -- --host`, then open `http://<this machine>:5173/?greenhouse=1&ladder=1` and press Explore.
Walk to the glowing seed by the Palm House's north wall and meow to plant it. Meow grows a leaf where the pale outline is;
drag the right side of the screen to move the outline; the paw button hops on. Development server only: a build has none of it.

## Pass/fail criteria (written before any code or result)

Screens: 375x812 phone, 820x1180 and 1180x820 tablet. Default zoom unless said.

| # | Question | Passes when |
|---|---|---|
| C1 | Does the outline read from the follow camera? | At every aim and every ladder height the outline's centre and width are on screen, it is at least 24 CSS px wide and its centre is clear of the cat. In a still picture, a person can tell where the leaf will be. |
| C2 | Can she aim without letting go? | Dragging the camera and meowing never moves her. An accidental stick push costs at most one jump press to get back. |
| C3 | Can she put a leaf where she means to? | Each aim holds over at least 30 degrees of turn (about 100 px of drag); meow grows exactly the leaf outlined; a half turn takes at most 2 swipes. A real 9-year-old on a real screen: only a person can pass this. |
| C4 | Does the jump button pick the right leaf? | From every leaf of every ladder, one press goes to the next leaf up. |
| C5 | Cost | At most 1,400 triangles and 6 meshes for the ladder, counting every copy; the Greenhouse stays under 62,000 triangles. |
| C6 | Camera under the glass | The camera stays inside the hall at every ladder height. |
| C7 | Safety of the trial | Off without `?ladder=1`; no bytes in a build; nothing saved. |

## Results (2026-12-04): verdict CHANGE

How measured: `test/leafladder.test.js` (the real follow camera and jump rule; every ladder from the root) and headless Chrome on
the development server with touch emulation and real finger events at 375x812, 820x1180 and 1180x820. The pictures were looked at
and not kept. No child, no real phone and no iOS Safari were used.

| # | Result | What was seen |
|---|---|---|
| C1 | **Fail** | The numbers pass (outline at least 107 px wide on the phone, 155 px on the upright tablet, clear of her, on screen). The pictures do not: the pale disc shows no height, fades into the pale floor and mist, and is hard to see by leaf five. It stays within 52 px (75 px) of the middle of the screen, so turning moves the room behind it, not the outline. |
| C2 | **Fail** | Dragging and meowing never move her (pass). A 30 px nudge on the stick side dropped her from leaf five (6 m) to the floor, and jump presses there did not take her back: she has to walk to leaf one and press once per leaf. |
| C3 | Pass on numbers, child unproven | Eight aims, 45 degrees (175 px of drag) each. The leaf grew exactly where outlined. A half turn is 698 px: two full-width swipes leftward on the phone, but about four rightward if she stays on the camera side. Whether a 9-year-old reads where it will land: **not tested**. |
| C4 | Pass | Every one of 133,694 ladders, from the root and from each leaf, with and without Spring Paws. On the top leaf the jump button shows "hop down" and takes her down one leaf, so "pounce to take it back" needs its own rule. |
| C5 | Pass | 4 meshes, 296 triangles with six leaves, outline, seed and twinkle (counted per copy). The build tests do not see it: it is added during the walk. |
| C6 | **Fail** | Near the north wall the camera is outside the glass in 17% of aims at leaf one and 48% at leaf six. From there the glass and mist wash the view out. |
| C7 | Pass | Dev switch only; nothing of it is in `dist/` and start-up is the same 707.522 kB with it removed; nothing saved (the leaves have no label or vantage). |

Also seen:
- At the root (0, -14.5), facing north, the camera sat inside the plants south of her: the screen was green and she was hidden.
- The spec's places do not fit together. The Orchid Room's ridge is 5.2 m (about four leaves at most) and no ladder from the Palm
  House's north wall can reach it. The seed must be planted at each place, and the Orchid Room is too low to be the first one.
- The ladder itself is a fair puzzle: of 112,378 six-leaf ladders, 2,720 (2.4%) end beside the twinkle, and none dead-ends early.

## What to change before building
1. Start at the willow (outdoors, 9 m), not under glass. Glass houses need their own camera framing first.
2. On a ladder leaf the stick must not drop her: let the stick turn the aim (the same thumb the child already uses), and leave by the jump button.
3. The outline needs a height cue (a stem from the last leaf and a shadow on the ground) and a stronger colour.
4. Keep the plants round the root clear of the camera.
Then repeat C1, C2 and C6, and put it in a 9-year-old's hands. That, not this trial, decides C3.

## Honest size of the full story: **L** (the spec says M/L)
The leaves, hop spots and jump come almost free (this prototype is two small files). The cost is the part the spec did not count:
a stick rule while perched (`game/avatar.js`, `player.js`), an outline that reads, camera work under glass (`player.js`, shared by
every place), a take-back rule on the jump button, touch checks on real devices, then three places, goals, dew drops, the warm-up,
words, the saved record (needs the owner) and its own cost test. The smallest version (warm-up, willow only plus one more open-air
place) is still M to L. Triangles are not the risk: the spec measured about 2,000 spare under 62,000 and the ladder uses about 300.

## Round 2

The four changes above, in the same dev-only switch: the ladder at the willow outdoors; the stick turns the aim on a ladder
leaf and she leaves by the jump button; the outline gets a stem, a ground shadow and a stronger colour; the plants round
the root are kept out of the camera's way.

### Pass/fail criteria (written before any round 2 prototype code or result)

Screens as before: 375x812, 820x1180, 1180x820, default zoom. "Plant" means any drawn mesh of the garden or the willow;
a thing the trial fades while it is in the way counts as clear.

| # | Question | Passes when |
|---|---|---|
| C1 | Does the outline read from the follow camera? | At every aim, from the root and every ladder height: outline centre on screen, at least 24 CSS px wide, clear of her, and nothing opaque between it and the camera in at least 95% of cases. The stem is partly on screen in every case; the ground shadow is on screen for leaves 1 to 3 (higher up it is reported, not required). In real pictures the outline differs from what is behind it by a median CIE76 colour distance of at least 25, and I can find it at a glance and see how high it is (by eye). |
| C2 | Can she aim without letting go? | On a ladder leaf no stick push, of any direction, strength or length, moves or drops her, and dragging and meowing never do. Left or right turns the aim. The jump button goes up a leaf, from the top leaf it takes her down, and from the ground the same button climbs back. |
| C6 | Camera at the willow | At every aim and height the camera is inside the map and above the ground, and nothing opaque is between it and her in at least 95% of cases, 100% at the root. In real pictures from the root the screen is never mostly leaves. |
| C4, C5, C7 | Not asked again, checked because the code changes | As in round 1 (C5's triangle count now includes the stem and shadow). |
