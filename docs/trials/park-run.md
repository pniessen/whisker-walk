# Trial: the Park "Meadow Run" (hoops, splash trays, a racing dog)

Trial only, not for merging. The story draft itself is not in the repository.

## Pass and fail criteria (written before any prototype code)

Setup: a start pad and five hoops on the east lawn. Hoops 1 and 5 are fixed. Hoops 2, 3 and 4 each stand either in a
paddling tray (**S**, splash, short way) or further out on grass (**D**, dry, long way): eight layouts. A stand-in dog
runs the same layout at one speed (a fixed multiple of the cat's pace) and stops for one fixed shake time at each tray.
Dog speed and shake time are the same for every layout and for both cats. "Ordinary" has no skill; "Long" has Long Zoomies.

| # | Criterion | Pass |
|---|---|---|
| P1 | No way round | Every way of counting a splash hoop wets her paws and ends her dash: walking, pouncing, climbing, with or without skills. |
| P2 | A real choice | For both cats, neither SSS nor DDD is the best layout (the best beats both by 0.25 s or more), at least two layouts beat the dog and at least two lose to it. |
| P3 | A stable answer | The same holds at a slow, middle and fast pace, and for straight, keyboard-like (8 directions) and wobbly steering; a layout that wins for one steering style does not become clearly the worst for another. |
| P4 | A reason to tell | A splash costs her at least 0.5 s more at one flag than at another, and the dearest flag is the one the story says it is (before the long straight), so "she cannot afford to get wet there" is true. |
| P5 | Corners | The angle of every corner is reported. On the intended line, no corner takes away a dash or a build-up in a dry run. |
| P6 | Triangles | The Park with the course in it stays at or under 40,000 triangles. |
| P7 | Room | The course fits inside the Park's bounds, clear of its trees and props. |

**Rule:** run the first course. If P2, P3 or P4 fails, change the straights **once** and run again. If it still fails,
the verdict is **drop** (no more rewrites). "A child can say why one ring did better" cannot be tested here: it needs a
real child, and P4 is only the condition that makes it possible.

## Result: **drop**

P2 and P4 failed on the first course and again after the one change of straights. The cause is the dash itself, not
the layout: a wiped dash comes back after a fixed time of running (1.5 s, or 0.9 s with Long Zoomies), so the length of
the stretch after a splash does not change what the splash costs.

| # | Course 1 | Course 2 (the one change) |
|---|---|---|
| P1 No way round | pass | pass |
| P2 A real choice | **fail** | **fail** |
| P3 Stable answer | **fail** | **fail** |
| P4 A reason to tell | **fail** | **fail** |
| P5 Corners | pass | **fail** |
| P6 Triangles | pass | pass |
| P7 Room | **fail** (kennel, narrowly) | **fail** (kennel, narrowly) |

Courses (`src/dev/parkruncourse.js`), stretch lengths in the all-splash layout: course 1 is 10, 9, 13, 7, 18 m; course 2
is 9, 6, 6, 6, 31 m.

### The measurement that decides it

One tray on a 45 m straight, 4.2 m/s, seconds lost by metres still to run after the tray:

| Metres left | 2 | 4 | 6 | 8 | 12 | 18 | 24 | 30 |
|---|---|---|---|---|---|---|---|---|
| Ordinary | 0.55 | 0.70 | 0.87 | 0.98 | 1.02 | 1.02 | 1.02 | 1.02 |
| Long Zoomies | 0.53 | 0.70 | 0.78 | 0.78 | 0.80 | 0.80 | 0.78 | 0.80 |

Past about 8 m the cost is flat. A splash before a long last straight costs the same as one before an 8 m stretch, and
a splash just before the finish is the **cheapest**. The story's rule ("a splash before the long final straight costs a
lot") is not how the game moves.

### P2, P3, P4: her times (seconds, 4.2 m/s, steering straight at the hoops)

| Layout | SSS | SSD | SDS | DSS | SDD | DSD | DDS | DDD |
|---|---|---|---|---|---|---|---|---|
| Course 1, ordinary | 12.18 | 12.20 | 12.17 | 11.82 | 12.28 | 11.82 | 12.08 | 12.20 |
| Course 1, Long | 11.53 | 11.62 | 11.52 | 11.40 | 11.85 | 11.42 | 11.65 | 11.98 |
| Course 2, ordinary | 12.00 | 11.67 | 12.63 | 12.02 | 12.32 | 11.63 | 12.35 | 12.58 |
| Course 2, Long | 11.57 | 11.27 | 11.67 | 11.60 | 11.55 | 11.25 | 11.93 | 11.87 |

- The layouts differ by well under a second; the steering style (straight, 8 directions, wobbly) moves a single
  layout's time by as much or more, and changes which layout is quickest.
- Water cost at flags 2, 3, 4 (same path, tray filled or empty): course 1 ordinary 0.98, 0.82, 0.93, Long 0.77, 0.62,
  0.72; course 2 ordinary 1.23, 0.77, 0.97, Long 0.68, 0.58, 0.75. The spread is under 0.5 s, and for the ordinary cat
  the dearest flag is the first, not the one before the long straight.
- The dog: I searched speeds 0.8 to 2.0 times her pace and shake times 0 to 5 s for one dog that passes P2 for both
  cats at the middle pace. **None does, on either course, in any steering style**, even choosing the dog separately for
  each style. Some dogs pass for one cat alone (best margin 0.61 s, keyboard-like steering); on straight steering the
  Long Zoomies cat never gets past 0.10 s. P3 therefore fails with it.

### Reviewer's points

- **Water wipes the dash at once:** confirmed with the game's own mover.
- **Sharp turns:** a sudden turn of the stick of **63° or more** costs an ordinary cat its build-up (79° with Long
  Zoomies); a running dash is lost at **114°** (both).
- **Where the corners fall** (degrees at hoops 1 to 4):

| Layout | SSS | SSD | SDS | DSS | SDD | DSD | DDS | DDD |
|---|---|---|---|---|---|---|---|---|
| Course 1 | 13 17 22 30 | 13 17 53 78 | 13 41 73 58 | 43 66 40 30 | 13 41 88 89 | 43 66 72 78 | 43 83 85 58 | 43 83 100 89 |
| Course 2 | 9 19 19 11 | 9 19 52 53 | 9 52 85 44 | 43 85 52 11 | 9 52 102 69 | 43 85 85 53 | 43 102 102 44 | 43 102 118 69 |

  Dry rings make the sharp corners, several well past 63°, just where a cat that has been splashed would be building up
  again (read from the table, not timed corner by corner). In an all-dry run on the straight line course 1 loses no dash;
  course 2 loses it once (the 118° corner). In all-dry runs keyboard-like steering loses it at most once and wobbly
  steering once or twice.
- **"No way round":** true **only because the splash hoop stands inside the tray**. A hoop counts within 1.2 m; a 3.2 m
  square tray puts all of that circle in water (0 dry spots of 33,837 sampled). 84 pounces through a hoop, from eight
  directions, both skills: none stayed dry or kept the dash. A box beside a tray does not block anything by itself: a
  cat can walk round it, and a perched cat counts as dry. Here the boxes have no perch record, so no cat can climb them,
  and their centres are 1.95 m from the hoop, outside the counting circle even if they had one. The nearest Park perch
  is 6.1 m away.
- **Triangles:** the Park builds 33,527, 34,365 with its gateways (limit 40,000). The course adds 3,529 (three trays,
  six boxes, six chalk rings, three flags, a cart, five hoops and pad, a 84-triangle stand-in dog): **37,894**. That
  leaves 2,106 for a keeper figure and anything better than a block dog; neither was counted. The prototype's pieces are
  separate meshes and would need merging (mesh count not measured).

### P7 and a thing the draft should know

The only clear stretch of east lawn long enough is the **keeper's dog's own lawn**. Both courses start 3 m inside it,
with the running line passing 1.0 m from the kennel's centre (0.45 m from its edge). The kennel is added when a walk
starts, so a check of the area's own props misses it. Without holding the chase off, the dog chased the cat during a
run. Moving the start a couple of metres would probably fix the room; it does not change the verdict.

### What is evidence and what is not

- **Measured, headless:** all times, turn limits, corners, water costs, triangles, P1, P7. The harness drives the game's
  real `createPlayer` at 60 frames a second. The "straight / keys / wobbly" steering is a bot, not a child; the dog is
  arithmetic (path length over speed, plus shake time).
- **Checked in the real game** (dev server, headless Chrome on the build box, tabby, pace 3.8): the prototype loads,
  trays wet the cat, hoops count, the dog runs, a result shows, no page errors, no requests off localhost. SDS, SSS and
  DDD took 13.8, 13.0, 13.8 s against 13.77, 13.12, 13.67 s headless. One earlier run, started seconds after the dev
  server, never showed the trial; three runs after it did. Cause not confirmed.
- **Judged by eye only:** hoops, cart, kennel and stand-in dog are visible in two screenshots. How a splash looks, and
  whether the chalk rings, flags and trays read, were not judged.
- **Not tested:** a real child (so "can say why" is untested), an iPad or touch, a walking partner, a Sea Legs cat in a
  tray, the flag keys 2 to 4, frame rates other than 60.

### To run the prototype (dev server only)

`npm run dev`, then open the game with `?parkrun=SDS` (S splash, D dry; add `&course=1` for the first course), walk in
the Park, step on the pad at the east lawn's south end. Keys 2, 3, 4 move a flag between races. The switch is off without
the address parameter and sits inside `import.meta.env.DEV`: a build with it has the same files and byte count as
`main`'s (only `build.json`'s metadata differs). The trial saves nothing of its own; the walk around it still saves as
usual on that dev server.

Tools: `npx vite-node tools/trials/park-run.mjs` (timings), `park-near.mjs` (dog search), `park-checks.mjs` (P1, P5,
P6, P7), and `node tools/trials/park-play.mjs SDS` with the dev server on port 5199.
