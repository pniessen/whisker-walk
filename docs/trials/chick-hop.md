# Trial: the Farm story's hopping chick (not for merging)

Question: can the new big piece of "Appletree Farm: The Last Egg" work, a chick that comes when called, hops up a
chain of steps and shows why it will not come? Dev builds only: `npm run dev`, then `?chicktry=1` (`&chickscale=N`).

## Pass/fail criteria (written before any prototype code)

| | Question | Passes when |
|---|---|---|
| C1 | Reads from the follow camera | Default zoom and pitch, calling from 1.5 to 4 m, at 1024x768: the chick is at least 24 px tall, not hidden by the cat or a prop, and hop, flap-down, water, fence and "can't find her" can each be told apart in frame strips. |
| C2 | A child can steer it | With the game's real jump rule (`bestPerch`), the cat can land on every step of the intended chain on purpose: from where she stands on the step before, one press lands on the next one, not another. |
| C3 | It never gets stuck | Over every reachable (chick place, cat place) pair: the chick can always be brought to the top and back down; it never ends inside a solid thing; every call gets a visible answer. |
| C4 | The puzzle is a puzzle | The top is reachable, at least one start is a dead end, and at least one step refuses as too tall. |
| C5 | Cost | One new animal mesh (110 of 110), props under 1,500 triangles, nothing in the production build, repository gates green. |
| C6 | A 9-year-old | Cannot be tested here (no child). Proxy only: presses needed for the chain, and whether the reason shows within 1.5 s of the call. |

C1, C2 or C3 failing means "change". C1 and C3 failing with no cheap fix means "drop".

## Results (2026-12-04, build box, headless Chrome 1024x768, keyboard, tabby)

**Verdict: change.** The rules work; the chick as specified (today's model, one mesh, sharing the cat's step) does not read.

| | Result | Evidence |
|---|---|---|
| C1 reads | **Fail** as specified; size passes at 2.5x, gestures only partly | below |
| C2 steering | **Pass** | Real Space and V keys: A, B, C, D in 4 jumps and 4 meows. One press on each step picks the next. |
| C3 stuck | **Pass** for stuck, **partial** for answers | 1,388 reachable chick states: top and ground reachable from all, never in water or a solid. A call when it is already beside her, or while it is busy, shows nothing. |
| C4 puzzle | **Pass**, but thin | Dead end E, F, then G too tall. The right order is plain from the heights. |
| C5 cost | **Pass** and gates green: full suite 27,393 passed, 61 skipped | 1 mesh (the 110th of 110), 264 triangles; plain-box props about 220. No trace of the switch in `dist/`. |
| C6 9-year-old | **Not tested** | Proxy: 8 presses. Reason shows at once for gap and "lost", but for water and wood only after it walks there: up to about 4 s at 1.1 m/s, over the 1.5 s. |

### C1 in detail: chick size on screen (pixels tall, 1024x768, default zoom)

| Drawn at | 1.5 m | 2.5 m | 4 m | Height in the world |
|---|---|---|---|---|
| 1x (today's chick) | 12 | 11 | 9 | 0.19 m |
| 2x | 29 | 27 | 19 | 0.38 m |
| 2.5x | 37 | 34 | 29 | 0.48 m (a hen is 0.47 m) |

Judged by eye from picture strips at 2.5x (not film, not a child):

- **Reads:** the hop; the flap down (it can end half hidden behind the step); pecking the hurdle; turning this way and that.
- **Weak:** water (the bow reads as looking, the toe dip is only a tilt, and the puddle's glare swamps a yellow chick at 1x);
  the gap (a lean that looks much like a peck or like nothing).
- **Bad:** on the cat's own step the chick and the cat overlap. At 1x the cat hides nearly all of it (12 to 41 magenta pixels
  against about 180 on the ground); at 2.5x it is seen but sits inside the cat's back.
- The follow camera puts the cat between camera and chick: a low rail plus her head hides much of a small chick.
- Not measured: phone or iPad screens (smaller than this), touch controls, a straw-yellow chick on straw bales.

### Steering

`bestPerch` takes the highest perch in reach. From the ground within reach of the first step, 67% of positions jump to
it, 27% to the second and 6% to the third. That is recoverable (a call then shows "too tall"), and from each step one press
goes to the next. A jump never goes from a step to the ground while another step is in reach: she walks off.

### What to change before building the story

1. Draw the chick at about 2.2x to 2.5x, and then make the grown hen clearly different (bigger, other colour).
2. Make each step wide enough (about 0.9 m) for the chick to sit **beside** her, not under her. This moves the jump reaches,
   so the chain has to be re-measured with the test here.
3. Walk at about 2.5 m/s to the obstacle, and always peep, so every call is answered (the prototype has no chick sound).
4. Redraw "gap" and "water" with bigger movements and a sound; decide whether one mesh is enough. A second mesh (a head)
   needs a slot the 110 ceiling does not have.
5. Try it again on an iPad, with the child, before the hatching, plank and roof are built.

### Size of the full story (an estimate, not a measurement)

**L, nearer XL.** The existing place stories are about 700 to 1,000 lines each. This one is likely 2,000 to 2,500 lines of
source plus 1,000 or more of tests: chick and hen movement, gestures, hatching, the yard, plank and roof stair, the hen on
later walks, words and save. Perhaps five or six milestones. The prototype's rules (about 150 lines) have no saving, help,
sound, co-walker, couch or reduced-motion handling and no moving plank. The triangle budget question in the spec is
unchanged and was not re-measured here.

## Round 2: pass/fail criteria (written before any round 2 code)

Round 1's changes 1 to 4. Judged at 1024x768 (keyboard) and at phone size 375x812 (device scale 3, touch events on the
game's own buttons), default zoom and pitch, headless Chrome on the build box. Sizes are CSS pixels.

| | Passes when, at **both** screen sizes unless said |
|---|---|
| C1a size | The chick, drawn at 2.2x to 2.5x, is at least 24 px tall at 1.5, 2.5 and 4 m (measured: a flat marker colour, counted). |
| C1b beside | After it arrives on each of A, B, C, D with the cat on it, at least 60% of the chick's pixels are visible (measured against the same picture with nothing hiding it). |
| C1c hen | The grown hen is at least 1.4x the chick's height in the world and a plainly different colour. |
| C1d gestures | hop, flap-down, gap, water, wood, lost and "here I am" are told apart in frame strips (by eye). Gap and water each move the bird's middle by at least half its own height (measured). |
| C2 steering | With the real jump rule and the wider steps: one press on each step of the chain gives the next (test), and Space (keyboard) and the paw button (touch) climb A to D in play. |
| C3 answers | Over every reachable (chick place, cat place) pair: top and ground always reachable, never in water or a solid, no walk gives up on its timeout. Every call, busy or already beside her included, moves the bird visibly. For calls from up to 3.5 m the reason starts within 1.5 s. |
| C4 puzzle | The top is reachable, a dead end exists, and a too-tall step and a too-wide gap both refuse. |
| C5 cost | Nothing in `dist/`, nothing saved, gates green, no limit raised. |

C1 or C3 failing again means "change"; both failing with no cheap fix means "drop". A child and an iPad are still not
available: nothing here can pass for them.

## Round 2: results (2026-12-05, build box, headless Chrome)

Desktop 1024x768 with Space and V; phone 375x812 (scale 3, mobile emulation) with real touch events on the paw and meow
buttons. Tabby. The weather was whatever each walk drew (sunset, rain, grey).

**Verdict: change, but a small one.** The four changes work: the chick reads, sits beside her, is quick and always
answers. By the rule above it is not yet "build": three quiet gestures are weak, and on a phone the chick can simply be
off the screen.

### What changed

- Chick drawn at 2.4x (0.46 m). A grown hen stands in the yard: black, 1.6x a farm hen (0.75 m).
- Steps are 0.9 m wide, 1.07 m apart. It sits 0.36 m from her, to one side as the camera sees it.
- Walks 2.5 m/s, round the steps by corner points. Every call, busy or beside her, gets a double bounce and two peeps.
- Gap: run-up, teeter on the edge, hop back. Water: darts down to it, leaps back, shakes.
- Two things the brief did not ask for: on the ground it also stops **beside** her (it could end hidden straight behind
  her), and the yard's water is a dull disc (the rain puddle's glare washed the bird out of the pictures and the measure).

### Against the criteria

| | Result | |
|---|---|---|
| C1a size | **Pass** | table below |
| C1b beside | **Pass** | 91% to 97% of the chick visible on A to D, both sizes, camera along and across the chain. By eye it touches her flank but is plainly a second animal. |
| C1c hen | **Pass** | 1.65x the chick's height, black against yellow. |
| C1d gestures | **Partial** | below |
| C2 steering | **Pass** | One press per step in the test; Space and the paw button climbed A to D in play. From the ground in reach of A: 81% A, 19% B (round 1: 67 / 27 / 6). |
| C3 answers | **Pass** | 1,117 reachable chick states: top and ground reachable from all, never in water or a solid, no walk timed out, every call answered. Slowest reason from 3.5 m or less: 1.03 s (5,839 cases). |
| C4 puzzle | **Pass**, still thin | Top reachable; E, F is a dead end; G is too tall; A to C is too wide. |
| C5 cost | **Pass** | Nothing in `dist/`, nothing saved, no baseline or ceiling changed; typecheck, any, file size, cycles, function length, lint, build, headroom green; full suite 27,397 passed, 61 skipped. |

Chick height on screen, CSS px, and how much of it shows with the chick placed **in line behind her** (the worst case):

| | 1.5 m | 2.5 m | 4 m |
|---|---|---|---|
| 1024x768 | 35 (0% shows) | 31 (100%) | 27 (100%) |
| 375x812 | 36 (4% shows) | 33 (95%) | 28 (100%) |

A call moves it out from behind her (tested in the rules), but she can still walk or turn the camera so that she hides it.

Gestures, judged **by eye** from frame strips about 0.22 s apart (not film). "Travel" is the **measured** farthest distance
the bird's middle moved on screen during it.

| | Reads? | Travel / bird height (desk; phone) |
|---|---|---|
| hop, flap-down | Clear | |
| gap | Clear: it rocks right over the edge, twice, then hops back | 70 / 48; 50 / 38 (camera turned to it) |
| water | Clear: head down at the edge, then a big leap back. The shake is only a wobble in stills | 35 / 28; 43 / 29 |
| wood | **Weak**: the pecks are half behind the rail and her head | 16 / 34; 16 / 35 |
| lost | **Weak**: it only turns, at about 27 px | 11 / 27; 6 / 28 |
| here (beside her) | **Weak**: a short double bounce, one or two frames | |

**Phone framing.** The first phone run of "gap" (cat on C looking ahead, chick on A about 2 m behind and to the side) had
the chick almost wholly off the right edge. The gesture was only judged after turning the camera towards it. A 375 px
portrait screen shows much less to each side than 1024x768; no gesture can fix that.

### Measured, by eye, and not tested

- **Measured:** sizes, visible share, gesture travel (screenshot pixels, flat marker colour); states, answers, timing and
  jump picks (`test/chicktry.test.js`, 9 tests). The 1.03 s is simulated time, not a stopwatch on a device. Phone
  captures were slow, so its travel figures come from few samples.
- **By eye only (mine):** whether each gesture can be told apart, and whether the hen is clearly a different bird.
- **Not tested:** sound (the run is muted: the peeps are called, nobody heard them); a real iPad or phone (Chrome
  emulation is not Safari, and has no thumbs over the screen); whether a 9-year-old understands any gesture or enjoys it.
  The desktop run fakes the mouse lock. Cat, chick and camera were placed by script for sizes and gestures.

### Before the story is built

1. Keep the chick in view when she calls: turn the camera a little, or point to it from the screen edge.
2. Bigger "wood" (hop at the rail and bounce off) and "lost"; give each reason its own sound.
3. Let a new call cut a gesture short and plan again. Now it only bounces, for up to 3.6 s.
4. The farm's own hens are 0.47 m, the chick's size: they differ only by colour. The story's grown hen should be one of
   them scaled up, because a new one does not fit under the 110 mesh ceiling (the trial's hen is dev only).
5. Try it on an iPad with the child. One mesh was enough for gap and water; they decide whether it is for the rest.

Round 1's size estimate (L, nearer XL) stands.

## Round 3: pass/fail criteria (written before any round 3 code)

Round 2's changes 1 to 4. Same two screens: 1024x768 (keyboard) and 375x812 (device scale 3, touch events on the game's
own buttons), default zoom and pitch, headless Chrome on the build box. "On screen" means the middle of the bird is
inside the picture with 5% to spare on every side.

| | Passes when, at **both** screen sizes unless said |
|---|---|
| R1a in view | Cat standing, chick at 8 bearings round her (every 45 degrees, including straight between her and the camera and straight beyond her) and at 1.5, 2.5 and 4 m: from 1.5 s after the call until the answer ends, the chick is on screen in every sample. |
| R1b not hidden | In the same cases, once it is still, at least 60% of its pixels show (measured: marker colour against nothing hiding it). |
| R1c hands off | While she is walking, or after the player turns the camera, the camera is not turned for her. While walking, a screen-edge arrow shows on the chick's side when it is off screen, and never when it is on screen. |
| R2a bigger | "wood", "lost" and "here I am" each move the bird's middle by at least 1.2 times its own height on screen (round 2: 0.47, 0.40, not measured). |
| R2b told apart | hop, flap-down, gap, water, wood, lost and "here" can each be told apart in frame strips (by eye, mine). |
| R2c sounds | gap, water, wood, lost and "here" each have their own sound, different in pitch and rhythm (test), started with the gesture and stopped when it is cut (logged in the browser). Whether they can be told apart by ear cannot be judged here. |
| R3 cut short | A call during a gesture whose answer has changed starts the new plan within 0.1 s. A call mid-hop is planned on landing, not dropped. Calling again every 0.5 s still shows the whole of the gesture's big movement. With calls interrupting at any moment: no walk gives up, never in water or a solid, top and ground still reachable. |
| R4 hen | The grown hen is one of the farm's five hens, scaled up, no new hen built; farm animals plus the chick are at most 110 meshes (counted in the running game); at least 1.4 times the chick's height and a plainly different colour. |
| R5 still holds | Round 2's size (24 px), steering, answers (reason within 1.5 s from 3.5 m) and puzzle checks still pass. |
| R6 cost | Nothing in `dist/`, nothing saved, gates green, no limit raised. |

**Build**: R1 to R6 pass; the story can be planned, with the child and iPad test as its first milestone. **Change**:
one fails and has a cheap fix. **Drop**: R1 and R2 both fail with no cheap fix. A child and an iPad are still not available:
nothing here can pass for them.

## Round 3: results (2026-12-05, build box, headless Chrome)

Desktop 1024x768 with V; phone 375x812 (scale 3, mobile emulation) with real touch events on the meow button. Tabby.
The box was heavily loaded by other work, so timings are pessimistic for that machine and say nothing about an iPad.

**Verdict: change (small).** The camera finds the chick, the gestures are big, a call cuts them short and the hen is a
farm hen. By the rule above it is not "build": the new "wood" gesture throws the chick off the bottom of the screen, and
in the hop yard itself scenery can still hide it.

### What changed

- A call turns the view toward the chick, only while she stands. While she walks, or once she turns the view herself, an
  arrow at the screen edge points to it instead.
- The turn also avoids scenery between the camera and the chick or her (rays against the farm's meshes). Added after the
  first measurements showed the well and the puzzle's own steps hiding it.
- "wood": a leap at the rail, thrown back, legs in the air. "lost": runs a ring, then stretches tall and peers. "here":
  three high bounces. Each of the five answers has its own synth sound.
- A call cuts a gesture or a walk and plans again; mid-hop it is planned on landing. The same answer is not restarted
  until its big movement is over, so calling and calling still shows it.
- The grown hen is the farm's own black hen (hen-4) at 1.6x, moved beside the yard.

### Against the criteria

| | Result | |
|---|---|---|
| R1a in view | **Pass** on open grass | 24 cases a size (and 8 more at 6 m): 0 off-screen samples from 1.5 s (218 desk, 250 phone); on screen by 0.45 s / 0.64 s at the latest. At 1.5 and 2.5 m the answer is mostly over before 1.5 s; all end on screen. |
| R1b not hidden | **Pass** on open grass | Least visible: 96% desk, 86% phone (a first-walk card lay over the bird in the phone's two lowest). |
| R1c hands off | **Pass** | 5 walking cases a size: view not turned at all, arrow on the correct side, never with the bird on screen. A scripted drag keeps the view hers. |
| R2a bigger | **Pass** | table below |
| R2b told apart | **Fail** | below |
| R2c sounds | **Pass** for what can be measured | Five recipes differ (test); each started once with its gesture; notes stopped on a cut. **Nobody heard them.** |
| R3 cut short | **Pass** | New plan within 53 ms (desk), 29 ms (phone). Mid-hop, repeated calls and 3,000 random interruptions in the rules test: no walk gave up, never in water or a solid, top and home still reachable. |
| R4 hen | **Pass** | 109 farm animal meshes + the chick = 110, counted in the game; hen 0.80 m to the chick's 0.47 m (1.7x), black to yellow. No new hen is built. |
| R5 still holds | **Pass** | 1,117 states, slowest reason 1.03 s, one press a step (tests); chick 41 px or more at 1.5 to 4 m (phone: except the two under the card). The Space and paw-button climb was not repeated in the browser this round. |
| R6 cost | **Pass** | typecheck, any, file size, cycles, function length, lint, build, headroom green (start-up 705.1 of 720 kB); no trace in `dist/`; no storage calls; no baseline or ceiling changed. Full suite on the loaded box: 27,402 passed, 61 skipped, 4 timed out (Fair and Reef files); those three files pass run alone. |

Gestures, with the camera held still: farthest the middle of the drawn bird moved, over its own height.

| | wood | lost | here | gap | water |
|---|---|---|---|---|---|
| 1024x768 | 4.8 | 2.3 | 1.6 | 1.2 | 1.6 |
| 375x812 | 4.8 | 2.2 | 1.6 | 1.2 | 1.6 |
| Round 2, desk (measured a little differently) | 0.47 | 0.40 | not measured | 1.46 | 1.25 |

By eye, from frame strips (mine, not film, not a child):

- **gap**, **water**, **here**: clear.
- **wood**: the leap and bounce are unmistakable, but it then lands **below the screen** for about 0.7 s of 2.4 (44 of 144
  frames, both sizes), with only the arrow showing. An earlier run, with the camera at another angle, kept it in. The turn
  judges where the bird stands, not where a gesture throws it.
- **lost**: reads as running about, then looking; at 25 px the stretch is slight.
- **hop / flap-down**: in this round's stills they look much alike but for where it ends. Their code is as in round 2.
  The phone's hop strip was under a first-walk card and was not judged.

### The hop yard (not in the criteria: added once scenery was seen to matter)

18 usable cases a size, chick 2.5 m off, in and round the steps:

| Under 60% visible once still | desk | phone |
|---|---|---|
| Turning past the cat only | 6 | 3 |
| Turning past scenery too | 2 | 2 (one at 1%) |

The ray test is also **too dear to keep**: a median 9 ms a frame while it works, single frames of 230 to 610 ms, and up
to 180 ms on a call. A story would need a short list of the few things that can hide the chick (well, steps, walls) as
boxes and circles, and the layout chosen so that one side is always open.

### Measured, by eye, and not tested

- **Measured:** on-screen samples and gesture travel (the real camera, in the page); visible share (marker colour in
  screenshots); mesh count and heights; sound starts and stops; camera timings; rules and interruptions
  (`test/chicktry.test.js`, 18 tests).
- **By eye only (mine):** which gestures can be told apart; that the hen is plainly another bird.
- **Needs a real child or iPad:** whether the camera turn helps or confuses her (it can be 160 degrees); whether she
  notices or follows the arrow; every sound; what each gesture means to a 9-year-old; the frame cost; Safari and thumbs.
- Not tried: zoom steps other than the default, reduced motion, couch or co-walk, a second cat's call.

### Before the story is built

1. Keep a gesture's whole reach in the picture (judge the view against where it throws the bird, or throw it sideways).
2. Replace the rays with a short occluder list, and lay the yard out so the chick can be seen from some side.
3. Then the iPad and the child, before the hatching, plank and roof.

Round 1's size estimate (L, nearer XL) stands; the camera help is a new part of it (about 200 lines in the trial).
