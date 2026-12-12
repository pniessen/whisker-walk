# Cat motion, round 9: the yawn's mouth, a startled double-take, an impatient tail tap (design, 2026-12-10)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**: more than 20 pull requests are open, so no look
build is queued by this one. Same rules and shape as round 1 (`2026-12-09-cat-motion-round-design.md`, merged): three motions of
her own cat, look only, each approvable from a picture strip. Nothing under `src/` or `test/` changes here.

**One change from the brief: motion 1 (the sitting yawn) is narrowed to what is not already queued.** The brief said no yawn exists
on her cat, and in `src/cat` that is true (`grep -rni yawn src/cat`: no hit). But a build job for one is already queued:
`~/tripq-laptop/briefs/cat-yawn.md` ("Cat motion: a still cat now and then gives a slow, wide yawn", standing and sitting: chin up, head
tipped back, eyes squeezed shut about 1.4 s, ears back, one deep chest swell, a small head shake and a slow blink; salt and timer in
`idlelife.js`). The brief says to replace a motion that is already covered, and a second yawn timer would be the same picture twice.
What that job leaves out **on purpose** is the open mouth ("the face mouth is a painted vertex-colour line (`face.js:172`), not a
jaw, so the yawn is done by head, eyes, ears and chest only"). So motion 1 here is **the yawn's mouth**: the picture shows the whole
yawn so the owner can judge it, but the build is a small add-on that rides the queued yawn's own timer and adds only a mouth piece.
If the owner sees the strip and thinks the queued yawn reads well enough shut-mouthed, cut it: nothing else depends on it.

## The pictures (mock-ups)

Rendered with the real `buildCat()` posed by the real `animateCat()`, then each motion drawn by hand at its key frames
(`tools/verify/cat-motion-round-9.html`, shot by `tools/verify/cat-motion-round-9-shot.mjs`, copied from round 1's; the PNGs
under `tools/verify/` are gitignored, the copies below are in git). Tabby, bare, reduced-motion pose so nothing else moves.
**They are mock-ups, not the build**: the build draws the same shapes through the code described below and will differ in small
ways (see each motion's "what the mock-up does not show").

| Motion | Picture | What to look for |
|---|---|---|
| Yawn (head, eyes, ears, mouth) | `docs/superpowers/specs/img/cat-motion-round-9/strip-yawn.png` | Rows side and 3/4, sitting. Frames 2-3: the head tips back, a dark mouth opens wide, the eyes squeeze shut, the ears go back; frame 4: the mouth shuts; frame 5-6: eyes open, the ears flick as they settle. Judge: does the mouth read as a yawn and not a shout, and is the head tip (drawn at 0.5 rad, about 29 degrees; the build proposes 0.4) the right size? |
| Double-take | `docs/superpowers/specs/img/cat-motion-round-9/strip-double.png` | Rows 3/4 and front, standing. A small bird (the yellow dot, to her left) flaps up. Frame 2: head turns to it; frame 3-4: it swings away past straight ahead; frame 5: it snaps back to the bird with the ears pricked and held; frame 6: level again. The body, legs and tail do not move. Judge: is the second look clearly sharper than the first, with no fear in the face (no flat ears, no crouch)? |
| Impatient tail tap | `docs/superpowers/specs/img/cat-motion-round-9/strip-tap.png` | Rows side and 3/4, standing, the tail carried low to the ground (frame 1: tip on the ground). Frames 2 and 4: the tip is lifted; frame 3: the first tap, tip on the ground; frames 5 and 6: down at rest (the second tap falls between frames 4 and 5, the third between 5 and 6, so a still catches the lifts best). Judge: is the lift big enough to read as a tap in a still, and is a tail trailing low a believable "waiting" carriage? |

## What all three share

Exactly round 1's list, restated short; the build briefs carry the full text.

- **A layer after the pose, no brain state.** A function of (the cat's seed, `t`, what the walk session already says), written over
  the pose through the hook list in `src/cat/catlife.js` `bodyLook` (`headLife`, `tailLife`, `askPet`, `whiskerLife`, `sitMove`
  today). No walk-session state, no state name in `animateCat`, no save key, no setting. The only memory is a per-cat record on
  `userData`, made once, never saved. `features/editions.json` needs no line (no new feature, place, setting or switch).
- **Seeded and replayable.** `slotEvent(seed, channel, every, p, dur, t)` (`idlelife.js:82`) or a hash of (seed, a count, salt)
  for the one event-driven motion. **Salts, checked (2026-12-10):** `CH` in `idlelife.js` has 11, 23, 37, 41, 53, 67, 71, 83, 97,
  101, 109 and 150 (scratch); `askpet.js` 131 and 137; `taillife.js` `SALT` 211 (+1 for 212); `headlife.js` `SALT` 227 (+1 for 228);
  round 2 names 157; rounds 1 and 3 name 160-162; round 4 names 170; round 7 takes 180/181, 190/191 and 200/201 (and says round 8
  should start at 240); rounds 5 and 6 name none. **This round takes 250 (tail tap) and 260 (double-take), with 251 and 261 for a
  drift channel if a build wants one.** The yawn's mouth takes none (it rides the queued yawn's own channel). Each build re-greps
  `CH` and `git grep -nE "slotEvent\(.*, 2[5-6][0-9]"` before taking its number.
  **A clash found while checking: round 8's doc takes 190-192 for kneading, paw-bat and sploot, and round 7's back wriggle takes 190
  (and 191 for its drift).** Round 8 was written before round 7's doc existed (it says so). Round 8's builds should move to 240-242,
  which round 7 already reserved for it. Not changed here: that is round 8's file.
- **Rare**: at most once per 2-3 minutes per cat (the yawn: the queued job's own rate, about once a minute; see motion 1).
- **Never**: her place, heading or speed, the cat group's position, rotation or scale, `userData.drawnShift`'s inputs, collision, the
  save, the world. Her own cat only (`userData.walkOf`). Not Hagrid (no folds). Not while `busy` (`headlife.js:51`: a fight, a
  chase, a freeze, a job, a card, a ride, a swim, a climb, a head scratch...).
- **Gives way at once**: any change of pose, her moving faster than `IDLE.still` (0.1 m/s), a clock jump or `busy` drops the motion
  in that frame; the weight eases out over the last frames it was drawn, never snaps.
- **Reduced motion keeps only the breathing and the slow blink** (the idle life's rule), with one exception stated under motion 2:
  the double-take falls back to today's plain glance, which reduced motion already keeps (`GLANCE.soft`).
- **Tests (every build)**: (1) a pure function of (seed, t, inputs): two evaluations alike, two seeds differ; (2) over a simulated 10
  minutes a still cat fires at most as often as stated and at least once in some 6 minutes; none while moving faster than
  `IDLE.still`, none while `busy`; (3) at the motion's start and end every part's local transform equals today's pose within 1e-6;
  (4) at its peak the named parts differ from today's pose by the stated amounts; (5) the cat group's position, rotation and scale
  never change, nor do `userData.drawnShift`'s inputs; (6) reduced motion and Hagrid as stated; (7) **the fight poses are
  byte-identical**: `animateCat` in `'rearUp'`, `'roll'`, `'cross'`, `'flinch'` and `'pinned'` with the layer installed equals the
  layer not installed, every part's position, rotation and scale compared with `===`, over several `t`; (8) the existing
  `idlelife`, `headlife`, `catpose`, `catgait` and animator tests pass unchanged and the frozen flat-trace fixtures stay
  byte-identical (none of the three touches the walk). New rows go into the existing test files (`test/idlelife.test.js`, the
  head-life and tail-life tests), not new files.
- **Cost**: each lives in the lazy cat-life chunk (`catlife.js`), never in the start-up bundle. Estimates are minified, before
  gzip; `npm run headroom` is the judge, and the rule is start-up growth under 0.5 kB.

### Checked against rounds 1-8 and what is already in `src/cat`

| This round | Nearest earlier thing | Why it is different |
|---|---|---|
| Yawn's mouth | the queued `cat-yawn` job (everything but the mouth); round 5 *sleepy nod* (a drowsy head sinking and jerking up); round 3 *ear swivel in sleep*; round 1 *tilt* | The nod is a head sinking, the tilt is a head *roll*; the yawn is a head tipped *back* with an opening mouth. Not replaced: the queued job is kept as it is and this adds only the mouth. |
| Double-take | round 1 *tilt* (curious roll at a glance target), round 6 *look-up* (head tipped up at something overhead, slow ease out) and *chatter*, round 3 *look over the edge* (down), round 5 *listening paw*; the queued `cat-scared-tremble` and the `'scared'` state (`scaredease.js`) | A glance that *repeats*: toward, away, back, in 1.4 s, triggered by a sudden change in the target (not by a slot). No up or down look, no paw, no shaking, no flat ears. If the startled bird then climbs overhead the look-up can follow it: a double-take and then a look up is the natural order. |
| Tail tap | round 6 *watching tail tip* (the tip in the air quivers while she watches prey), round 4 *tail wrapped round the paws* (sitting), round 7 *tail-up approach* (walking), round 2 *tail chase*; `taillife.js` (the tip twitch, the sit swish) | Round 6's tip swings in the air *at* something; this one *hits the ground* on a beat with nothing watched. It needs a stillness of 6 s and no glance on, which round 6's motion forbids. They cannot be on together (see the hook). |

## 1. The yawn's mouth (with the whole yawn drawn)

**What the child sees.** A cat that has sat still a good while lifts her chin, tips her head back a little, and her **mouth opens
wide** as her eyes squeeze shut and her ears go back; she holds it about half a second, shuts her mouth, opens her eyes with a
small shake of the ears. About two seconds. Everything but the mouth is the queued `cat-yawn` job's (chin up, eyes shut, ears
back, chest swell, head shake, slow blink); the strip draws all of it, with the mouth, so the owner sees the picture whole.

**Where.** The queued yawn's own function in `src/cat/idlelife.js` (beside `ears`, `tail`, `glance`, `sneeze`; its `IDLE.yawn`
row and channel salt). The mouth is **not** drawn by the face: `src/cat/face.js:172` (`mouth: { from: -0.048, to: -0.09, width:
0.0034, ... }`) is a painted line in the head's vertex colours, with no jaw. So the build adds **one small dark piece parented to
the head** (`userData.yawnMouth`), made lazily on the first yawn, inside the cat-life chunk and not in `model.js`: a flattened
sphere about 4 cm wide by 6 cm tall at its fullest, at the mouth's place in head space (the mock-up uses (0, -0.078, -0.205); the
build reads the place from `NOSE_SHAPE.tipZ` and the `mouth` row). Hidden (`visible = false`) at weight 0, so at the start and the
end the cat is exactly today's cat; it scales with the yawn's own envelope, which the queued function already computes (it is
what the eyes and ears follow): one more line, `mouth.scale.set(0.04 w, 0.06 w, 0.04 w)`.

**Depends on** `cat-yawn` being merged. Until then this build cannot start.

| Time into the yawn (s) | What happens |
|---|---|
| 0 - 0.60 | the head eases back (smoothstep) to the tip, the mouth opens, the ears begin to go back |
| 0.10 - 0.50 | the eyes squeeze shut (the lids, as the sneeze does: `lidsTo`) |
| 0.60 - 1.00 | held, a slow chest swell (the queued job's own) |
| 1.00 - 1.40 | the mouth shuts and the head comes forward |
| 1.20 - 1.70 | the eyes open (a slow blink's pace) |
| 1.35 - 2.00 | a small ear shake (a quick damped flutter of the ears' z, as in the mock-up), then at rest |

**Frequency.** The queued job's: its own slot, every minute or so, never in step between cats. **Recommendation: also gate it to
sitting, or weight it to sitting**, because a standing cat that yawns is more often mid-walk and the picture is a *sitting* one;
that is a one-line change in the queued job's brief, noted here and not decided here.

**Never changes.** The shared list. The head turns about the middle of its own box (`turn.js` `turnHeadInPlace`, the mock-up's
call), so the head stays where it was on the ground. Only head pitch, the lids, the two ears' x and z and the one mouth piece
change. A **tall hat** swings back with a tipped head: the build caps the pitch at 0.25 rad when a hat is worn (the look-up's rule,
round 6) and looks at it in the pictures.

**Reduced motion.** **None** (the queued job's rule: it keeps breathing and the slow blink only). **Hagrid.** None (no folds).

**Tests it adds** (beyond the shared list): the mouth piece is hidden and its scale is exactly 1 (untouched) at weight 0; at the
peak it is visible and its box lies inside the head's box expanded by 2 cm (it cannot float off the face); one mouth piece per cat
however many yawns (made once); the triangle-count tests for a cat stay as they are once the piece is hidden, and the piece is
no more than about 100 triangles (an 8 by 6 sphere), counted only while visible (**the one thing to check against the cat
triangle budgets: "triangle caps full" in the Reef and Fair**; if a cap counts hidden meshes, the piece is added to the scene
only for the 2 s it is wanted).

**What the mock-up does not show.** The chest swell and the slow blink (the queued job's; the mock-up draws neither); the mouth's
true place and its shading (the mock-up's piece is a plain dark unlit ellipsoid, a stand-in; the build picks the colour the face
already uses for the inside of the mouth, and the cat's own light); a dressed cat's collar riding the tipped head (`refitNeck`
already follows a turned head: look at it).

**Start-up cost.** About 0.3 kB minified in the cat-life chunk.

## 2. The startled double-take

**What the child sees.** A bird flaps up near her, or a stray steps out from behind something. She glances at it (today's glance,
quick), flicks her head away as if it was nothing, then **snaps back** to it a second time, sharper, ears pricked, held for about a
beat, then lets her head come level. No crouch, no flat ears, no fear: she is surprised, not scared. About 1.4 seconds.

**What counts as a surprise** (two sources, both already in the walk session's lists that `headlife.js`'s `around()` reads):
(a) a critter that was calm and **starts fleeing** (`c.fleeing` goes true: `src/crittermove.js:94-128`, birds, seagulls and the
ground critters) within 4.5 m and in front of her (`GLANCE.range`, `GLANCE.behind`); (b) a stray cat (`s.strayCats.strays`) that
was beyond 4.5 m and is now within 3 m after less than 1 s (it "stepped out"). The edge is found in `around()`: the head's
record keeps one reference to the last thing it startled at (`r.startle.who`), so a bird that keeps fleeing is one surprise, not
sixty. Nothing is added to the walk session.

**Where.** `src/cat/headlife.js`: `around()` (reads the two edges), the head record `HeadRecord` (one new field,
`startle`), and the one `turnHeadInPlace(cat, parts.head, r.up * k, r.yaw * k, ...)` call in `headLife` that already turns the
head (so the head stays on the ground). The `busy` test (`:51`) already keeps it off during moves, fights and jobs. Ears:
`earaim.js` `aimEars` already pricks them toward the glance's target; the double-take adds its own extra prick share on the same
record, as the tilt does, so no second ear writer is born. The glance's yaw becomes `yaw(t)`: the target's bearing for the first
look, a swing to the other side of straight ahead for the glance away, the target's bearing again, a little faster and with
0.06 rad more pitch, for the snap back.

| Time into the double-take (s) | What happens |
|---|---|
| 0 - 0.25 | the head turns to the thing (the glance's own turn, a touch faster: the time constant 0.16 s becomes 0.1 s), the ears start to come forward |
| 0.25 - 0.40 | held, quick |
| 0.40 - 0.58 | the head swings back through straight ahead to about half the first bearing's size on the other side (the glance away) |
| 0.58 - 0.62 | a pause of a breath: she is "not sure" |
| 0.62 - 0.74 | the snap: the head returns to the thing, 0.75 of the bearing and 0.06 rad of pitch more than the first look, ears fully pricked (the mock-up's `ears` 1.0, x -0.22, z 0.6 of rest) |
| 0.74 - 1.05 | held |
| 1.05 - 1.40 | eases level (the glance's own out-time), the ears back to rest |

**Trigger and frequency.** Event-driven: the surprise edge, then a seeded draw from a hash of (seed, the count of surprises so far,
salt **260**) so about 8 in 10 surprises get the double-take and the rest stay a plain glance, never the same ones every time.
Cooldown 60 s per cat, so a flock flushing is one double-take. A cat that is never surprised never does it; in a short walk, often
never.

**Never changes.** The shared list; the head's place on the ground (`turnHeadInPlace`); the body, legs and tail; the glance's own
rules about what she looks at (it **adds** an edge, it does not widen the range or the angle). It is a glance that carries a
choreography, so everything the glance refuses (`GLANCE.behind`, `busy`) refuses it too.

**Reduced motion.** The double-take **falls back to today's plain glance** at its reduced share (`GLANCE.soft` 0.6): one look, no
swing, no snap. A quick repeated head movement is exactly the sort of thing the setting is for. **Hagrid.** None (`headLife`
returns first for him).

**Tests it adds** (beyond the shared list): with no surprise the glance equals today's exactly; a simulated bird that starts
fleeing at t = 10 s gives one double-take whose yaw crosses the sign of the first look and returns (three bearings: first, away,
snap), with the snap's absolute bearing 0.75 of the first's within 1e-6 and no look at all when the bird is behind her; a second
bird fleeing within 60 s gives a plain glance (the cooldown); the draw is 8 in 10 over many seeds (a distribution test); the
ears at the end equal `earBase`; with `r.w` 0 the call equals today's exactly.

**What the mock-up does not show.** The glance's pupil slide and the head's pitch to the target's real height (the mock-up turns the
head a fixed angle and draws a bird that only rises a little); the bird's real flight; that the first glance and the snap may
look at a thing that has *moved* by then (the build re-aims at the target's current bearing each frame, as the glance does).

**Start-up cost.** About 0.5 kB minified, in `headlife.js` (cat-life chunk).

## 3. The impatient tail tap

**What the child sees.** She has been standing waiting for a few seconds and nothing is happening. Her tail, which a waiting
cat carries lowish, eases down so the tip rests on the ground; the tip **lifts and taps the ground two or three times at an even
beat** (about two taps a second), then lies still and the tail comes back to the way she carries it. About 2.5 seconds.

**Where.** A new small module, `src/cat/tailtap.js`, installed in the `bodyLook` list in `src/cat/catlife.js:18` **right after
`tailLife`** (so it sees what the tail's mood wrote and adds over it), taking the tail's root `tail.rotation.x` and the last two
`tailPivots` links, which the tail's other writers use for other things (`taillife.js` `STATES`; the idle life's tip twitch at
`idlelife.js:179`). The tail's carriage while standing is the pose's own raised question mark; the tap **blends the root down by
0.8 rad and the links straight (0.05), over 0.5 s, taps, and blends back over 0.5 s**: the mock-up draws exactly that carriage
(root +0.8, links +0.05, the last two links lifting 1.3 and 0.7 rad) and shows it from the first frame, so the lowering is not in the
strip (see "does not show"). The taps are `lift` (0.1 to 0.3 of each 0.5 s beat, smoothstep) and `drop` (an instant fall, 0.05 s,
with a 0.02 rad bounce at the ground). The tail's own idle twitch (the idle life's tip flick) is turned off while it runs.

**A finding from the mock-up: a sitting cat's tail is hidden.** In the sit pose (`poseSit`, `posestates.js:295`) the tail is laid
under and behind the haunch (the top view in a first mock-up shows only a stub); a tap there is not visible from any camera the walk
uses. So **v1 is standing only** (`'follow'`). A sitting tap (the tail drawn out from under her for it) is a different, bigger
motion and is left under "Not decided".

| Time into the tap (s) | What happens |
|---|---|
| 0 - 0.50 | the tail lowers (smoothstep): the root down, the links straight, the tip comes to the ground |
| 0.50 - 2.00 | three taps, one beat of 0.5 s each: the last two links lift for 0.2 s (about 1.3 and 0.7 rad), fall on the ground, rest 0.2 s |
| 2.00 - 2.50 | the tail comes back to its carriage (smoothstep) |

(Two taps in 1 in 3 of the events: the third beat is skipped, from the event's own random value.)

**Trigger and frequency.** Slot on salt **250**, `every: 120`, `p: 0.75`, an armed window of 25 s, firing at the first moment in it
that: state `'follow'`, speed at or under `IDLE.still`, **still for at least 6 s** (the same "she has been waiting" the idle life
reads from its own clock), not `busy`, no glance on (`ud.headLife.w` under 0.01), and not greeting a friend (`ud.greeting`). At
most once per 2 minutes per cat; a cat that never stands still for 6 s never does it. **The "waiting for a job step or a door" case
is deliberately left out of v1:** `busy` includes `s.job.active` and `s.storyCard.isOpen()`, and the game has no "waiting at a door"
state in `src/cat` or the session (the teleport gates are a walk, not a wait). A job-step carve-out needs a `busy` variant that
leaves the job term out when the step is a wait, plus the job's own flag for "waiting on her": see "Not decided".

**Never changes.** The shared list; the tail's own length and the other links; no hit on the world (it is drawn; nothing is
tested against the ground except the cat's own test). **The ground contact is the build's job:** the mock-up lowers the tail by a
fixed 0.8 rad and its tip rests about at the paws' level; the build **measures the tail's lowest point per breed** (the tails
differ in length: Hagrid has none, and the others differ) and lowers the root only as far as puts the tip on the ground, so no tail
ever goes through it (a test over every breed).

**Reduced motion.** **None** (a repeated rhythm; the setting keeps only breathing and the slow blink). **Hagrid.** None.

**Tests it adds** (beyond the shared list): at the peak of a lift the last two links differ from the lowered carriage by the stated
angles; at the drops the tip's world height is within 5 mm of the ground for every breed and never under it by more than 2 mm; the
beat is even (the three drops are 0.5 s apart within 1e-6); the idle twitch is off while it runs and exactly back after; none
while a glance is on, none while she greets; none when the tail's mood is any state but standing (`'stalk'`, `'nap'` and the rest
get nothing).

**What the mock-up does not show.** The lowering and the raising of the tail (the strip starts and ends with the tail already
low); the 0.05 s bounce; contact with the real ground, as above (a flat plane here); how the tail hangs on a dressed cat with a cape
or a backpack (the cape's cloth hangs behind her and may cover the tip: **no tap while a cape or a backpack is worn**, as round 1
says for the roll, unless the pictures show the tip readable).

**Start-up cost.** About 0.7 kB minified for `tailtap.js`, in the cat-life chunk.

## The riskiest: the yawn's mouth

Not for the code (it is the smallest) but because it **adds a mesh to the cat**: the one thing in this round that changes geometry,
under a budget (the triangle caps) that is already full in places, on a face children look at. It also **cannot be built until
`cat-yawn` lands**. The double-take is second: it edits the glance's one function, which rounds 1, 5 and 6 all want to edit too
(tilt, listening paw, look-up, chatter), so the order the builds land in decides who resolves the conflicts. The tail tap is the
safest: one new file, one line in `bodyLook`, and the only open question is the per-breed ground contact, which is a test.

## Recommended build order and weights

| # | Build | Weight | Why this place |
|---|---|---|---|
| 1 | Impatient tail tap | **full** (1.3 and 0.7 rad lifts, 0.5 s beat, root down 0.8 rad, reaching the ground per breed) | A new file and one hook line, no queue dependency, no clash with the glance's file, a visible change on a cat standing still. The ground-contact test is the only care. |
| 2 | Startled double-take | **full** (0.75 of the first bearing, 0.06 rad more pitch, 8 in 10 surprises; reduced motion: today's glance) | After the tilt and the look-up have landed, so their edits to `headlife.js` are in and this one is a small addition; one pull request. Gets the owner's attention from the glance a child already sees most. |
| 3 | Yawn's mouth | **0.4 rad** head tip (the mock-up draws 0.5), the mouth about 4 by 6 cm at its fullest | Last: it needs `cat-yawn` merged first, and it is the one that adds a mesh. It may be cut by the owner after seeing the queued yawn on its own. |

Each build is one pull request of its own, a few hundred lines with tests, and a before/after strip of the real motion (not a
mock-up) from `tools/verify/` as the picture for the owner. The owner's approval from the three strips above is all that is needed
to queue them.

## Not decided here

- Whether a sitting cat should tap too (it needs the tail drawn out from under her: a bigger motion than v1's tap).
- Whether the tap should happen at a **job step** or a **door** (the carve-out above), which needs the job's "waiting on her" flag
  and a `busy` variant: a small plumbing change in the walk code for the owner to ask for.
- Whether a *person* stepping out (a villager) should count as a surprise for the double-take (v1: critters that start fleeing and
  strays only; people are not startling).
- Whether a yawn should be catching (a nearby cat yawns, she yawns a moment later): charming, a separate trigger, a later round.
- Whether the yawn should be sitting only (above, a one-line note for the queued job).
- Round 8's salt clash with round 7 (above): for round 8's builds to move to 240-242.
