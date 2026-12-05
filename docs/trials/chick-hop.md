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
