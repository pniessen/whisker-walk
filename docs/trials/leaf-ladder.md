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
