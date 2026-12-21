# People who talk: a "talk" pose and a pair rule (design only)

Status: design, no code. Nothing under `src/` or `test/` changes in this PR. Lane E3 (people pass), 2026-12-10.

## The problem

A person can stand, walk, wave, show dismay, kneel, bow or juggle (`POSE_MODES`, `src/people/pose.js:31`). The mode dispatch is
`src/people/pose.js:344` and the wave is `:414`. The only thing a person ever turns toward is the cat: `src/people/gaze.js:1-12`
turns the chest, neck and head to her within 4 m and glances away every 4 s. So two shopkeepers at neighbouring stalls, or two
visitors in the Fairground queue, stand side by side and never look at each other. Grepped: no person in `src/people` addresses
another person. The world reads as a set of mannequins that wake up when the cat arrives. A talking pair is the cheapest way to
make a place feel inhabited when she is not looking at them, and it costs no triangles.

## The pictures

Throwaway page `tools/verify/people-talk.html` (copied from `tools/verify/cat-motion-round.html`): two real people from the kit
(`buildSpot`, `pose('stand')`, `applyPose`, the real `stepGaze`) with the talk joints drawn by hand at the key frames below. The
mock-up numbers are the frame tables' numbers. Outputs under `tools/verify/people-talk-pics/` are gitignored; copies:

| Picture | What to judge |
|---|---|
| `docs/superpowers/specs/img/people-talk/speaker-beat.png` | Six frames of one 1.6 s speaker beat: does the raised hand with the small head tilt read as "talking", not "waving" or "pointing"? Is it slow and gentle enough? |
| `docs/superpowers/specs/img/people-talk/listener-nod.png` | Two nods, then a glance at the cat (the tabby, front right) while the speaker keeps going: does the nod read, and does the glance read as "noticed her" without a stare? |
| `docs/superpowers/specs/img/people-talk/swap-and-breakup.png` | A speaks, roles swap at 3.2 s, the cat arrives at 5.6 s and both turn to her (the real gaze); last frame is reduced motion (no gesture, a slow head turn only). Is the swap readable and the break-up friendly? |

## What it uses from the other people designs (and what it needs)

The four sibling briefs (seated, faces, hands, walk) are not landed as docs yet, so talk is built on today's figure and asks only
for small things from each, none a blocker:

- **hands** (`people-hands-design`): talk uses the right hand's open palm, today a rounded mitten (`hand: [6, 4]`,
  `src/people/parts.js:38`). A thumb makes the gesture read better but is not needed. Needs: the hand pose set, if it lands,
  gets an "open palm" entry the talk can name; until then the wrist roll alone carries it.
- **faces** (`people-faces-design`): talk would like a "glad" mouth for the speaker; it works without it (the gaze's smile
  widening stays as it is). Talk never sets the mouth or the eyes itself except the listener's eye turn on a glance.
- **seated** (`people-seated-design`): a pair on a bench is the Park's best case. Talk is a layer on the upper body only (chest,
  neck, head, arms), so it composes with a sitting lower body; it needs the seated pose to leave the arms and head free when a
  `talk` layer is on (talk replaces the "hands on knees" arms while a beat is up, and restores them after).
- **walk** (`people-walk-design`): nobody walks while talking. A pair that breaks up and goes on walking just hands its people
  back to whatever the place does; talk never moves a figure's position.

## The talk pose

`talk` is a **layer**, not a full mode: it writes only the arms, chest, neck and head on top of the place's own base pose (`stand`
today, a sit later). That is why it does not need its own leg and grounding code (the kneel needed it; talk never moves a foot,
so there is nothing for the sliding-foot test to catch) and why it composes with the seated design.

API shape (for the build, not built here): `pose(person, { mode: 'stand', talk: { role: 'speak' | 'listen', u, side }, t, reducedMotion })`
where `u` is seconds into the current beat or nod, `side` is `+1`/`-1` for the head's tilt side. `POSE_MODES` is unchanged:
a mode string `'talk'` would force every `mode ===` switch and the blend state (`st.mode`) to learn a new base, for no gain.

Joints (names in `src/people/parts.js:17`; angles in radians, added to the stand pose; right arm +x is forward, +z is out):

| Role | Joint | Change at full weight |
|---|---|---|
| speaker | `upperArmR` | x +0.30, z +0.30 (up and a little out) |
| speaker | `forearmR` | x +1.45 (forearm rises), plus a drift of 0.04 sin(5.5 u) |
| speaker | `handR` | y -0.6 (palm turns to the listener), z +-0.12 sin(6 u) (wrist roll) |
| speaker | `forearmL` | x +0.25 (the other hand lifts a little and rests) |
| speaker | `head` | z side x 0.10 x (0.4 + 0.6 g) (tilt toward the listener), x -0.06 g (chin lifts on the stroke) |
| speaker | `chest` | x +0.04 + 0.03 g (leans in) |
| listener | `neck` | x +0.30 n, `head` x +0.16 n, `chest` x +0.03 n (n is the nod, below) |
| listener | `upperArmL/R`, `forearmL/R` | x +0.12 / +0.20 (hands loosely folded in front) |
| listener | `head`, `eyeL/R` (glance) | head y +0.4 c, eye y +0.2 c (c is the glance, 0..1) |

`g` is the beat's gesture amount, 0 to 1: rises over 0.3 s, holds, falls over 0.5 s (a smoothstep both ways, the same `smooth` as
`pose.js`). One beat is 1.6 s. `n` is the nod: down in 0.2 s, up in 0.3 s, once per 1.1 s, twice per listening turn, then still.
Every angle stays under 0.6 rad apart from the forearm; the hand stays at least 0.3 m from the head's middle (the dismay's
ruling R8), which the test pins.

### Frame table: a speaker beat (the mock-up's `speaker-beat.png`)

| Frame | t (s) | g | Right hand | Head tilt | Note |
|---|---|---|---|---|---|
| 1 | 0.00 | 0 | at the side | 0.04 | rest |
| 2 | 0.30 | 1 | chest height, 0.3 m out | 0.10 | stroke complete |
| 3 | 0.60 | 1 | held, drift +0.02 | 0.10 | hold |
| 4 | 0.95 | 1 | held, drift +0.03 | 0.10 | hold |
| 5 | 1.25 | 0.5 | falling | 0.07 | fall |
| 6 | 1.60 | 0 | at the side | 0.04 | beat ends, next begins after a rest of 0 to 0.8 s (seeded) |

### Frame table: a listener's nod and glance (`listener-nod.png`)

| Frame | t (s) | Neck x | Head x | Glance c | Note |
|---|---|---|---|---|---|
| 1 | 0.00 | 0 | 0 | 0 | rest |
| 2 | 0.20 | +0.30 | +0.16 | 0 | first nod, lowest |
| 3 | 0.50 | 0 | 0 | 0 | first nod done |
| 4 | 1.30 | +0.30 | +0.16 | 0 | second nod, lowest |
| 5 | 1.50 | 0 | 0 | 0 | done; still |
| 6 | 2.00 | 0 | 0 | 1 | head 0.4 rad and eyes 0.2 rad toward the cat (she is nearby but not near enough to break the pair), held to 2.2 s |

## The pair rule

Two people, `a` and `b`, with a `gap` of 1.2 m (the mock-up draws that line). Each is turned to face the other, then talks:

- **Facing.** The figure's yaw is set once by the place from its row (below), toward the other person; talk adds a head
  turn only if the two are not exactly aligned (at most 0.25 rad, through the existing gaze shares). Talk never rotates or moves
  the figure group, so it cannot disturb the place's own placement, colliders or jobs.
- **Roles and swaps.** One speaks, the other listens. A turn lasts 3 to 7 s; at the end the speaker finishes the beat and drops,
  and after a 0.4 s overlap of stillness the other raises. All timing comes from one seeded function of the pair's `seed` and the
  walk clock `t`: `turn k` starts at the sum of earlier lengths, each length `3 + 4 * hash01(seed, k)`; the first speaker is
  `hash01(seed, -1) < 0.5 ? a : b`. `hash01` is the integer hash already in `gaze.js` (it is module-private: the build would
  export it, one line, or copy it into `src/people/talk.js`). No clock, no `Math.random`, and the walk clock is the same one
  `pose()` already receives as `spec.t`, so the whole conversation is a pure function of `(seed, t)`: replaying a frame gives
  the same pose, and the frozen flat-trace fixtures are untouched (no person feeds the trace).
- **Beats and nods.** While speaking: beats back to back, each 1.6 s plus a rest of `0.8 * hash01(seed, 100 + k)` s, so no two
  beats are the same length and no two pairs gesture in step. While listening: nods start at `0.6 + 1.4 * hash01(seed, 200 + k)`
  s after the turn begins and again every 2 to 3.5 s; two quick nods at most, not a metronome.
- **Glances at the cat.** A listener glances at the cat for 0.6 s once per turn, but only while she is within 8 m and
  in front of the listener (the gaze's own `BEHIND` rule); it is the existing gaze `target`, with `GLANCE_YAW` replaced by
  the real direction. Speaker and listener glance on different turns (the seed picks the turn). A glance is a head and eye turn
  only; arms and nod are unchanged.

## A place declares a pair: one data row

A place adds rows, no world code beyond passing them to the kit when it builds its people:

```js
// e.g. in a place's plan file; a frozen row of plain data
export const TALK_PAIRS = Object.freeze([
  { id: 'market-baker-cheese', a: 'baker', b: 'cheese', gap: 2.2, seed: 0.37, mode: 'turn' },
  { id: 'fair-queue-3', a: 'v3', b: 'v4', gap: 1.2, seed: 0.81, mode: 'place' },
]);
```

- `a`, `b`: the ids the place already gives its people (a stall id, a spot's key). The row names no coordinates for them.
- `gap`: the intended distance (m). `1.2` is the default. If the place's figures are already further apart (stalls are), the
  row says so. The gap changes nothing in the gesture: a shopkeeper two metres off raises the hand the same small amount
  (the gap is for the data test's cone check and for a reader of the row).
- `seed`: a number in [0, 1), written in the row (never rolled). It decides first speaker, turn lengths, rests.
- `mode`: `'turn'` (both are already placed: they only turn upper bodies toward each other, within the gaze's 75 degrees, so a
  pair of stalls side by side must be placed within that cone, which the data test checks) or `'place'` (the row also gives the
  figures' yaw, nothing else: the place still owns the positions).

The pair never moves a person, never takes a collider, a path or a job step into account (it changes no collider and no spot the cat can walk), and has
no save: a pair is rebuilt from rows every visit. Rows go beside each place's existing people rows. Per CLAUDE.md, a new feature
needs a line in `features/editions.json` (status per edition); the build job adds `people-talk` there.

## How a pair breaks up

The cat is the existing gaze's `target`. Today a person is "near" her within 4 m (leaves at 5 m, `GAZE.NEAR`/`FAR`). The pair rule
reuses that exactly and adds a wider "notice" ring so the talk winds down before she arrives:

1. **8 m (notice, new):** listeners may glance (above). Nothing else changes.
2. **4 m (near, existing):** the pair breaks. The talk layer's weight `w` ramps to 0 over 0.8 s (the `HEAD_IN` is 0.6 s: the turn to
   her and the gesture dropping then overlap), the nod and beat stop starting, the speaker finishes the current rise or
   fall rather than freezing mid-gesture. The existing `stepGaze` is already turning chest, neck and head to her; no new turn code.
3. **Both** turn to her (the picture's frames 4 and 5: ponytail and head round to the tabby). Nobody steps toward her or moves.
4. **5 m (existing exit):** she leaves; after a 2 s pause (so they do not bounce back at once if she lingers at the edge), `w`
   ramps back up over 1.2 s and the talk resumes at the next turn boundary, *which is still the seeded one* (the conversation
   never jumps: it is a function of `t`, so it resumes where it would have been).

A second cat (split screen, co-walk) counts: a pair breaks for the nearer cat, using the same `near` rule the gaze already has for
a pair's child (ruling R27). A child with a grown-up (`pairFor`) is not a talk pair; they keep their own rules.

## Reduced motion

`reducedMotion` (kit flag, `src/people/index.js:46`): no arm gesture, no nod, no tilt, no glance. Each person holds the base
pose and the **role is shown by a slow head turn only**: the speaker's head turns toward the listener by 0.12 rad and holds, the
listener's by the same; roles swap on the same seeded clock, so it still reads as "these two are talking", twice as slow as the
normal gaze turn (the gaze's own reduced rule). The picture's frame 6 shows the break-up in reduced motion: the head turn to the
cat only.

## Which places and people first

1. **Market Square stalls** (`src/marketkeeper.js`, `src/world/marketplan.js` `TREAT_STALLS`): eight keepers who stand at their
   counters all day and never move: the best first case. Pair neighbours that are within the gaze cone: baker with cheese, milk
   with toys, plants with bric-a-brac, fish with butcher (the plan's coordinates decide; the data test checks the cone). Gap is
   about 2 to 3 m, so `mode: 'turn'`. The keepers' trade clothes (the market-keepers pass) are unaffected. The street musician
   is not paired.
2. **The Fairground queue** (`src/fairvisitors.js`): visitors in a line: pairs of adjacent queue members, 1.2 m, `mode: 'place'`.
   The visitors move, so a pair is only active while both stand still; when either walks, the layer weight is 0 and resumes
   on standing.
3. **A Park bench**: two people sitting, once the seated design lands: the only place the 1.2 m face-to-face gap is a side-by-side
   gap, so the heads turn in toward each other by 0.3 rad and the gestures are smaller. Not before the seated pose exists.

First people: adults only. Children keep their pairing with a grown-up. An **older** person nods and gestures at 0.6 of the
amplitudes (the standing idle does the same, `amp = 0.6`), and the head tilt is kept. Nothing scary or hurt-looking: there is no
pointing at the other person, no raised arm above the chin, no turning away mid-turn.

## Tests (in the style of the kneel's pose test)

New rows in `test/people.pose.test.js` and `test/people.gaze.test.js` (never a new test file; people passes add rows):

- **Hand clear of the face**: posing `talk.role: 'speak'` at every `u` in a beat, for each of adult and child and older, the right hand's
  skinned verts stay at least 0.3 m from the head's middle (the `skinnedVerts` and `world` helpers as in the kneel's "stays home" row).
- **Stays home**: pelvis x and z within 0.05 m of rest; the feet are unmoved (`feet on the ground` row with `talk` on).
- **Gentle**: at 0.3 s into a beat the right forearm is within 0.3 to 0.7 of its full rise (as the kneel's half-way row).
- **Weight 0 is exactly the base pose**: `talk` with weight 0, and `reducedMotion`, give joint rotations byte-for-byte equal to `stand`'s,
  apart from the head's slow turn.
- **Seeded**: `turnAt(seed, t)` is a pure function: calling it for the same `(seed, t)` twice gives the same; a scan row asserts the new file
  has no `Math.random` or `Date.now` (via `readSource`, `test/helpers/readsrc.js`).
- **Swap**: over 60 s every pair has at least 8 and at most 16 turns, never two speakers at once (they overlap at most 0.4 s of stillness).
- **Breaks up**: with a cat target at 3 m the layer weight reaches 0 within 0.8 s and `stepGaze`'s head yaw points at her; at 6 m after 2 s it comes back.
- **Data**: each `TALK_PAIRS` row names ids the place has, the seed is in [0, 1), the pair's ids are different, and for `mode: 'turn'` each
  figure's yaw to the other is within `GAZE.LOOK_MAX` (75 degrees).
- Frozen flat-trace fixtures stay byte-identical (no person feeds them).

## Cost

- **Triangles: none.** No new shapes, no new draws: only joint rotations that `applyPose` already writes.
- **Draws: none.** Poses stay inside `PERSON_REAL_DRAWS = 36`.
- **Start-up kB:** the code is one small module (about 80 lines, roughly 0.8 kB raw, under 0.4 kB gzipped) living in the people chunk,
  which is already lazy (the start-up file does not import `src/people`: `src/people/index.js` is loaded by the place packs). Expected
  start-up growth: 0 kB, and in any case under the 0.5 kB rule; `npm run headroom` confirms it in the first job. (est., not measured:
  this is a design.)
- **Per frame:** two small `hash01` calls per pair per turn boundary and about 20 rotation writes: negligible. Nobody allocates (module scratch).

## Build order: three finishable jobs

1. **talk-core** (one builder, no place): `src/people/talk.js` with `turnAt`, the beat and nod curves, the layer's weight; `pose()` accepts
   `talk`; the pose tests above; a picture page row. Nothing is declared, so no player sees a change. Finishable alone.
2. **talk-market**: the `TALK_PAIRS` rows for four Market stall pairs, the break-up wired to the existing gaze `target`, the reduced-motion form,
   the data test, the `features/editions.json` line. Before/after pictures of the square. Behind the usual flag if the owner wants one.
3. **talk-fair-park**: the Fairground queue pairs (only while both stand), and the Park bench pair once the seated pose exists. Separate job
   because it depends on the seated design landing and on the Fair visitors' own movement rules.

## What the mock-up does not show

It shows a hand-set key frame at each time, not the real eased blend of a pose change, so it hides how the talk layer fades in and out;
it uses one adult man and one adult woman, no child or older person; it shows no sitting pair, no queue and no stall counter in between;
the camera is a fixed three-quarter view, so the head tilt and the nod read less than they would at the game camera's distance (people
under about 6 pixels are too small for any of it); the cat is the model tabby standing still; and it cannot show timing over a
whole conversation (only one beat, two nods and one swap).

## Open questions (for the owner, none blocks job 1)

- Whether a first speaker should ever be the stall keeper facing a *visitor* (a person who is not a pair row): this design says no,
  keepers talk only to keepers.
- Whether the Fairground queue should talk at all while the rides run (it may feel busy): job 3 can drop the queue and keep the bench.
