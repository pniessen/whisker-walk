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

### What was built

The root is on the grass at (-31, 12), 3.5 m east of the willow (9 m); the twinkle is at 7.2 m beside its crown. How to try
it: the same URL as above; walk to the glowing seed between the willow and the pond and meow. On a leaf: stick left or
right (or drag) turns the aim, meow grows, paw goes up, and on the top leaf paw goes down. Still all behind `?ladder=1`
(`src/dev/`, plus the camera passed on the one trial line in `main.js`).

- **Stick:** the trial holds the game's own let-go rule off on a ladder leaf; 1.8 rad/s at a full push (one aim in about
  0.44 s). A stick still held as she lands does nothing until let go once.
- **Jump:** on leaf k only leaves k and up are listed as hop spots, so the unchanged jump rule goes up, or from the top
  finds nothing and hops her down.
- **Outline:** hot pink disc, a pink stem from the last leaf (or the seed), a dark shadow on the ground under it.
- **Willow:** the trees near the root are cut out of the one tree mesh for the walk and given to the game's own tree fade,
  which watches both her and the outline.

### Results (2026-12-05): verdict BUILD the willow ladder, once a child has aimed it

How measured: `test/leafladder.test.js` (the real follow camera, player and jump rule; the built garden with rays from the
camera) and headless Chrome on the development server on the build box, with touch emulation and finger events at 375x812,
820x1180 and 1180x820. The cat was put at the root by script and the aim was mostly set by script; plant, grow, jump, the
stick and a camera drag were real touches. Pictures were looked at and not kept. No child, no real iPad or phone, no iOS Safari.

| # | Result | Measured | By eye |
|---|---|---|---|
| C1 | **Pass**, with a limit on height | 11,013 cases a screen: outline on screen in all, at least 106 px wide (155 px upright tablet), clear of her; stem on screen in all; shadow on screen in all, all heights (behind a leaf or tree in 428 of 4,488 rays, 9.5%). Nothing between camera and outline in 4,488 of 4,488 sampled views. Colour distance from what is behind it: median 55 to 112 over 57 pictures (the passing mark was a median of 25; in one view on leaf two a tenth of the disc differed by under 10, at all three sizes). | The pink is found at once in every picture. From the seed the stem and shadow show the height well. **On a leaf they say less:** the camera is always straight behind the aim, so the stem is a short stub from her head to the disc, the same at every height, and the shadow lies far below her and does not look joined to it. "One hop up" reads; "how far above the ground" comes mostly from the leaves below. |
| C2 | **Pass** | On leaf three, seven stick pushes at each screen (30 px nudge to a long diagonal) and a camera drag: she never moved or dropped. Left and right turned the aim (a 30 px nudge, about 0.85 rad: one aim), up and down did nothing. In tests, 16 directions x 3 strengths on six leaves: none moved her. Jump took her up six leaves, down from the top, and six presses back up. | - |
| C6 | **Pass** | Camera in the map and above ground in all views. Her view blocked in 0 of 4,488 (without the fade: 287, 6.4%; outline 250, 5.6%). Also 0 with the camera dragged to its lowest. | Never mostly leaves, at the root or up high. A reed or fern sometimes sits in a bottom corner. |
| C4 | Pass | All 89,441 ladders, with and without Spring Paws: up one leaf, nothing from the top, leaf one from the ground. 75,779 reach six leaves, 1,816 (2.4%) end beside the twinkle, none dead-ends. | - |
| C5 | Pass | 6 meshes, 316 triangles. The fade cut adds 4 draw calls and no triangles (a full build would make the willow its own mesh). | - |
| C7 | Pass | Nothing of the trial found in `dist/`; nothing saved; start-up 707.5 kB. | - |
| C3 | **Not tested** | As round 1: eight aims, 45 degrees each; the leaf grows exactly where outlined. | Needs the child. |

Found and fixed on the way: a pond reed 0.4 m from the first root choice hid her (root moved 0.5 m); a top leaf over the
fallen log made jump take her onto the log (no leaf now grows within reach of a garden perch); the planted seed, drawn
tall, covered the stem; the won twinkle covered her from the top leaf (it now disappears when reached).

Tests: the full suite has one failure, `test/lazybuild.test.js` start-up 707.513 > 707.46, the same figure with the trial
line taken out of `main.js` (as in round 1; not re-recorded). Typecheck, lint and the other ratchets pass.

### Left over, in order
1. **A 9-year-old on an iPad** (C3): does she see where the leaf will land, is the stick's turning speed right, does she
   understand that paw on the top leaf goes down.
2. **A stray paw press on the top leaf** is now the one costly slip: she drops to the ground, must walk to within reach of
   leaf one (already in reach from under the top leaf in only 39% of ladders) and press once a leaf. Consider a second
   press to confirm, or landing at the foot.
3. If she misjudges height, try the camera a little to one side of the aim so the stem is seen side-on.
4. Not covered: the game's small dark diamonds round the tree crowns are not part of the fade (they show without the trial
   too); the sight rays sample up to about 40 standing places per height and judge the fade when settled, not while easing;
   frame rate and touch feel on a real device.

The size estimate stays **L**. The two parts round 1 costed as risks for an outdoor place (the stick rule and a readable
outline) were each small; camera work under glass is still unpaid and not needed for the willow.
