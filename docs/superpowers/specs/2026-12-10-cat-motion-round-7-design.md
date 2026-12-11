# Cat motion, round 7: a flank rub, a back wriggle, a tail-up approach (design, 2026-12-10)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**: nothing under `src/` or `test/` changes here.
Rounds 1 to 6 designed eighteen motions (tilt, meerkat peek, sunny roll; tail chase, trot-skip, swimmer's head bob; nose-touch
hello, look over the edge, ear swivel in sleep; turn before lying down, loaf paw-tuck, tail wrapped round the paws; head-bunt,
listening paw, sleepy nod; bird chatter, watching tail tip, look-up). This round adds **three social and comfort motions of her
own cat**, each look only and approvable from a picture strip. The form and the shared rules are those of
`2026-12-09-cat-motion-round-design.md` ("What all three share": a layer after the pose, seeded, rare, gives way at once, the
eight tests); read that list first, it applies here unchanged except where a motion says otherwise below.

**Clash check (2026-12-10).** Read: the merged round-1 doc and the round-2 to round-6 docs on their branches
(`origin/cat-motion-round-N-design`), and `src/cat/`.

| Candidate | Nearest earlier motion | Verdict |
|---|---|---|
| Flank rub | round 5 *head-bunt* (head only, on a friend, while standing); round 3 *nose-touch hello* (nose to nose); round 4 *tail wrapped round the paws* (a sit) | **New.** The bunt is the forehead; the rub is cheek, then shoulder, then the length of the side, with the tail curling round: a different body part and a different length of time. They do not share a trigger moment (the bunt is on a friend glance, the rub on a friend *beside* her). |
| Back wriggle | round 1 *sunny roll* (a 40 degree side-tip, held) | **New, but a cousin.** The roll is a tip onto the side; the wriggle goes right over onto the back, paws up, and moves. They share a gate and a wrapper, see below, and must never both fire. |
| Tail-up approach | round 6 *watching tail tip* (a standing prey carriage); round 3 *nose-touch hello* (the arrival); round 5 *head-bunt* | **New.** Today only the standing greeting raises the tail (`taillife.js:167`). This one is a *walking* carriage for a friend; the nose-touch is what happens when she gets there, and the two meet without a seam (see 3). |

Round 6's own clash check names this round and says round 8 is *rump wiggle, paw-bat, sploot*; none of them overlaps these three.
No candidate was replaced.

## The pictures (mock-ups)

Rendered with the real `buildCat()` posed by the real `animateCat()` (reduced-motion pose so nothing else moves), then the motion
drawn by hand at its key frames: `tools/verify/cat-motion-round-7.html`, shot by `tools/verify/cat-motion-round-7-shot.mjs`
(PNGs go to `tools/verify/cat-motion-round-7-pics/`, gitignored; the copies below are in git). Tabby; the approach also has a calico friend
in the picture. **They are mock-ups, not the build.**

| Motion | Picture | What to look for |
|---|---|---|
| Flank rub | `docs/superpowers/specs/img/cat-motion-round-7/strip-rub.png` | Rows 3/4 (from the post's side), front, and top. Frame 2: the head turns to the post and tips, cheek toward it. Frames 3-4: the head slides back, the shoulder and then the flank lean in (watch the top row: the body bows toward the post). Frame 5: the tail rises and curls toward the post (top row, bottom right). Frame 6: level again, exactly as frame 1. The feet never move. |
| Back wriggle | `docs/superpowers/specs/img/cat-motion-round-7/strip-wriggle.png` | Rows 3/4 and front. Frame 2: half over (a sideways drop in the mock-up, see below). Frames 3-5: on her back about 150 degrees, paws up and loose, chin lifted, tail out; frames 4 and 5 are the two ends of the wriggle (about 16 degrees each way). Frame 6: upright. Is this a cat on her back, or a toppled toy? |
| Tail-up approach | `docs/superpowers/specs/img/cat-motion-round-7/strip-approach.png` | Three rows: **today** from behind (the game's camera side), **new** from behind, **new** from the side, six steps toward a friend. Compare the first two rows: today the tail sways in a question mark; new it stands straight up with the tip hooked and does not sway. Is the difference big enough to notice at the walk camera? (An honest warning: today's walking tail is already raised, so the new carriage is *straighter and steadier*, not a new height.) |

## What all three share

- **A layer after the pose, no brain state, no save key, no setting**, through the hook list in `src/cat/catlife.js:18`
  (`bodyLook`: `headLife`, `tailLife`, `askPet`, `whiskerLife`, `sitMove` today). One per-cat record on `userData`, made once, never saved.
- **Seeded** with the idle life's `slotEvent` (`src/cat/idlelife.js:84`) where a clock fits (the wriggle, the rub's pacing), and by a seeded value per *occasion* where it
  does not (the approach). No `Math.random`, no clock.
- **Her own cat only** (`userData.walkOf`, as the glance), not Hagrid, not while `busy` (`src/cat/headlife.js:49`), look only: her place,
  heading, speed, collision, scale, the people's touch, the save and the frozen flat-trace fixtures never change.
- **Gives way at once** to any change of pose, to a clock jump and to `busy`; the weight eases out, never snaps.

### Channel salts (checked against the table and the earlier rounds)

| Where | Salts in use |
|---|---|
| `idlelife.js:62` `CH` | 11, 23, 37, 41, 53, 67, 71, 83, 97, 101, 109, 150 (scratch) |
| `askpet.js:15` | 131, 137 |
| `taillife.js:52` `SALT` | 211 (and 212 for the stalk flick: the file uses `SALT + 1`) |
| `headlife.js:30` `SALT` | 227 (and 228, the hair of tilt's drift) |
| Earlier designs | round 2: 157 (tail chase); round 4: 170 (tail wrap); rounds 1 and 3: 160, 161, 162 (round 4 says "rounds 1 to 3 take 157, 160 to 162"); rounds 5 and 6 name none (they ride the glance's slot and the whisker fan) |

**This round takes 180 (flank rub), 190 (back wriggle) and 200 (tail-up approach).** Each is spaced by ten because the files add
`SALT + 1` for a drift channel (as `headlife.js:158` and `taillife.js:109` do): the builds use 181, 191 and 201 for that, and nothing else uses them.
None is in `CH`, in any file above, or in rounds 1 to 6. Round 8 should start at 240.

The tests (every build): (1) pure in (seed, t, inputs); (2) a simulated 10 minutes fires as stated, never while moving faster than the stated speed or `busy`;
(3) at start and end every part's local transform equals today's pose within 1e-6; (4) at the peak the named parts differ by the stated amounts; (5) the group's
position, rotation, scale and `userData.drawnShift`'s inputs never change; (6) reduced motion and Hagrid as stated; (7) the fight poses are byte-identical with the layer
installed; (8) the existing `idlelife`, `headlife`, `taillife`/`cattail`, `catpose`, `catgait` tests pass unchanged and the flat-trace fixtures stay byte-identical. New rows go in
the existing test files.

## 1. The flank rub

**What the child sees.** She is standing by a friend (a cat, a person: the glance's friends), a hand's width away. She turns her head
to them and rubs her cheek along, then the whole of her side leans in and slides along them from shoulder to hip, and the tail curls up
round them. A short, warm "hello, you are mine" of about four seconds, then she straightens up. It is what a cat does at a leg.

**Targets: a decision.** The brief asks for a post, a stall leg or a friend's legs. **Recommended: friends only in v1** (cats and people from the glance's
own list, `around()` at `headlife.js:76`). Reason: there is no registry of posts or stall legs in the game (`grep` of `src` for post, bollard, lamp post
finds only the den, prop sets, climbing and the landmark kit, none a list of rub-able uprights). A post v2 needs a flag on each prop in `src/world/`, the
files `main` changes the most (CLAUDE.md warns of conflicts there), and 22 areas to walk; that is a separate owner decision, after v1 is seen. The mock-up draws a
post only because a post is the clearest thing to look at in a still: the build rubs a friend.

**Hook point.** A new `src/cat/flankrub.js` (lazy cat-life chunk), called in `bodyLook` right after `headLife`, because the rub reads the glance's friend
and must not run while the head is turned to look. It needs one export, `around`, from `headlife.js` (or a copy of its 14 lines). It writes after the pose and its fits:
`head` through `turnHeadInPlace` (`src/cat/turn.js:144`), the head's position by up to 4 cm toward the friend, `body.rotation.z` and `body.rotation.y`, `body.position.x`, the legs' `rotation.z`, and the tail
(`tail.rotation.x` and each `tailPivots[i]`). The tail's draw goes through `tailLife`'s own record, so the rub adds its curl to `r.cur` before `write` (one more term in `mood`, state `follow` and `perch`), not as a second writer, for the same reason as round 4's tail wrap.

**Trigger and gate.** A slot on salt **180**, `every: 90, p: 0.6`, an armed window of 25 s, firing at the first moment in the window that: state `follow` or `perch`, speed under
`IDLE.still` (0.1 m/s) for 1.5 s, not `busy`, a friend 0.25 to 0.6 m from her centre and standing still too (speed under 0.1 m/s, or a person not walking), on her left or her right
(the side whichever the friend is on, the mock-up draws one), `|bearing|` between 60 and 120 degrees (beside her, not in front or behind), and no glance in progress. At most once per about 2 minutes per cat,
and a cat that never stands next to a friend never does it. **Recommended**: this is deliberately rare, so the rub stays a small gift.

| Time into the rub (s) | What happens |
|---|---|
| 0 - 0.50 | the head eases to the friend (yaw about 57 degrees, a tip of about 24 degrees), ears forward |
| 0.50 - 1.40 | held; the head slides back along the friend (yaw 57 to 26 degrees), the chest begins to lean in |
| 1.00 - 1.80 | the shoulder and flank lean in: `body.rotation.z` 0.16 rad, body 5 cm toward the friend, legs lean a few degrees |
| 1.80 - 2.60 | the hips swing round to the friend (`body.rotation.y` from +0.22 to -0.28 rad), the tail rises and curls toward them (links bend 0.1 to 0.38 rad sideways, root lifted 0.35 rad) |
| 2.60 - 3.20 | held on the hips, the tail round |
| 3.20 - 4.00 | everything eases back to the pose, tail last |

Total 4.0 s. If the friend moves off more than 0.3 m further, the rub lets go from where it is, in 0.5 s.

**Never changes.** The shared list; and her feet and the group stay where they are (the mock-up's 5 cm is the body inside the group). The cached body box and `userData.drawnShift`:
the build writes the body's 5 cm and the head's 4 cm into `drawnShift` the way `sitdown.js:355` does, so a person's soft bump reads the drawn place, and a test checks it. Touching the friend:
the friend is never moved or pushed; the lean stops 3 cm short of the friend's own box.

**Reduced motion.** Kept, at the glance's 0.6 share (a rub is gentle). **Hagrid.** None.

**Tests it adds**: both sides (friend left, friend right) mirror each other exactly; none when the friend is more than 0.6 m or less than 0.25 m away, in front or behind; the lean never brings the body closer than 3 cm to the friend's box; the feet's world positions are within 1e-6 throughout; the tail's links at 2.6 s equal the stated values; the tail at the end equals today's.

**What the mock-up does not show.** The friend (a post stands in for it); the head's sliding contact (only its start and end are drawn, with no fur squash); the head's real turn is toward a moving friend, not a fixed post; the mock-up draws one side only; a dressed cat's hat or cape against the friend (the build's pictures must check a hat); a person's legs are taller than a post's height of 0.8 m in the picture (a cat's cheek reaches a calf, the build aims at 0.2 to 0.4 m, so a villager is rubbed at the shin).

**Start-up cost.** About 0.9 kB minified in the cat-life chunk (not start-up), plus the export.

## 2. The back wriggle

**What the child sees.** On a warm sunny day a cat that has been still for a good while on open ground *drops, rolls over onto her
back* and wriggles from side to side, paws up and loose, chin lifted, for about two seconds; then she rolls back onto her feet and shakes it off.
It is the roll of a cat in the dust. Distinct from the sunny roll, which is a quiet side-tip held for a moment: this one goes much
further over and moves.

**Where.** The same group as round 1's roll: the fight's `poseRoll` (`posestates.js:526`) is **not used** here (its legs are folded geometry that cannot be blended, round 1's finding): the mock-up uses plain leg rotations only
(forelegs -0.9 rad folded to the chest, hind legs +0.5 rad bent, each paddling a little: `legs[i].rotation.x` and `.z`), the head tipped back by `turnHeadInPlace`, the ears opened a little, the tail pushed out to the side, and the roll itself.

**The roll, and the ground.** The roll must not turn the cat group (the shared list). Same two forms as round 1's roll and peek: **(a)** one wrapper node inside the group,
rolled about the torso centre (`catPivot`, `model.js:817`) and then lowered so the **lowest point of the drawn cat is on the ground** (the mock-up does exactly this: it measures the lowest vertex and sets the height to match, so the back lies on the ground and never under it);
or **(b)** none, and a smaller wriggle: the body's own scale and the legs, a side-tip to about 70 degrees, not onto the back. **Recommended: (a), sharing round 1's step-0 spike** (it answers the wrapper question for the peek, the roll and this at once). If the
spike finds no wrapper, **cut this motion** rather than building (b): without the picture of a cat on her back it is only a worse sunny roll.

**Gate.** It uses round 1's one render-only flag `userData.sunny` (clear weather, not evening, not a room; round 1, "Daylight input"). If round 1's roll is not built, this job adds that flag (about 0.1 kB, in
`game/avatar.js`, in the walk chunk) and the rest of the gate: still for 10 s, on open ground (no perch, boat, ride, ledge, traversal), no cat or person within 3 m, no glance in progress,
**no backpack, no cape and no hat worn** (a rolled cat would put them under her or through the ground; round 1's note on a cape, a backpack and a hat). **One timer for both:** the roll and the wriggle are one "sunny rest" event on salt
**190**, `every: 200, p: 0.6`, a 30 s armed window, and the event's own seeded value picks which (the wriggle 4 in 10): so they can never fire together and a cat rests in the sun about once per 3 minutes, not twice. If round 1's roll is cut, the wriggle takes the slot alone.
"Warm ground" is the sunny flag; the game has no ground temperature and none is invented here. A walk on stone or boards still counts as open ground; the picture does not depend on what the ground is.

| Time into the wriggle (s) | What happens |
|---|---|
| 0 - 0.60 | she drops (front down first) and tips over; the head lowers, ears go out |
| 0.60 - 1.20 | over onto her back (about 2.55 rad = 146 degrees), paws come up and fold loose, chin lifts |
| 1.20 - 2.30 | wriggles: the roll swings about 0.28 rad each way at about 1 Hz, the paws paddle a little, the tail brushes the ground side to side |
| 2.30 - 3.40 | rolls back, legs set down first, then the body, the head last; the ground-fit eases to zero |

Total 3.4 s.

**Never changes.** The shared list; the footprint on the ground is not allowed to change by more than the body's own width (a test measures it), the cached body box (`drawnShift` again).

**Reduced motion.** **None** (a big body motion, as round 1's roll). **Hagrid.** None (no folds, and a hen on her back is another picture).

**Tests it adds**: no wriggle with `userData.sunny` false or absent, in rain, at sunset, in a room, or with a backpack, cape or hat worn (10 simulated minutes each); the lowest point of any part never goes below the ground, for every breed, dressed and bare;
the roll's end is the standing pose within 1e-6; roll and wriggle never overlap in 1000 simulated minutes.

**What the mock-up does not show.** The mock-up's frame 2 shows her lying on her side while she goes over (it interpolates the roll angle only; the build drops the front first, which the first 0.6 s must show); the paws' real paddle (they only swing about a fixed rate); the ground contact with each breed (the mock-up fits the lowest vertex for the tabby only); whiskers and tail pressed against the ground; any accessory; dust (a puff would be a particle and is not proposed).

**Start-up cost.** About 1.1 kB minified, cat-life chunk, plus the flag if round 1's roll is not built (walk chunk).

## 3. The tail-up approach

**What the child sees.** Walking toward a friend (a cat or a person) she carries her tail **straight up with the tip hooked and a tiny
quiver in it**, the way a cat greets someone it is glad to see, from about four metres out until she arrives; then the standing greeting
(already in the game) and the nose-touch hello take over. She does it for some friends and not for others.

**Where.** Today only the *standing* greeting raises the tail: `headlife.js:159` sets `ud.greeting` only for a glance at a friend, and `taillife.js:167` reads it as
`greetTo = state === 'follow' && moveSpeed <= 0.1 && ud.greeting ? 1 : 0`. The greeting's carriage is already there: `TAIL_LIFE.greet` = lifts `[1.1, 1.35, 1.36, 1.0, 0.35]` rad and a tip hook `greetHook`
(`taillife.js:31, 37`), eased in over `ease` 0.22 s through the record's `r.greet`, with a blend when the state changes. Today's walk tail is the "question mark" of `animator.js:36` `TAIL_S`
(lifts about 0.77, 1.09 and 0.34 rad, sideways hook, sway): already high, so the change in the picture is **straighter, steadier and hooked at the tip**, not a new height (the mock-up's top two rows show exactly that).

**What changes in the code.** Two small edits, both in files that already own the carriage:

1. `headlife.js`: a second, cheap scan while she *walks*. Every 0.25 s (not every frame) `around()` is run for the nearest friend within 1.2 to 4.5 m, within 0.5 rad of straight ahead, whose distance fell by at
   least 5 cm since the last scan; if found, `ud.approach` is set (a number: the friend's distance, else 0). Never while `busy`, never in a clock jump, never for a critter that is not a friend.
2. `taillife.js:167`: `greetTo` also becomes 1 when `state === 'follow' && moveSpeed > 0.1 && moveSpeed < 1.6 && ud.approach > 0`, and the greeting branch of `mood` (`:103`) gets a small quiver term:
   the last three links `+= 0.06 * share * sin(2 pi * 7 * bt)` rad with shares 0.2, 0.6, 1, only while `ud.approach` is set (the standing greeting stays exactly as today, its test unchanged). The walk's own sway fades with `r.greet` through the existing carriage code.

**Which friends: seeded, not a clock.** The shared rule "at most once per 2-3 minutes" does not fit: an approach is an occasion, not an idle event. Instead each *approach* (a friend first found after none was)
carries the tail with a seeded chance of **0.7**, from a hash of (seed, approach count, salt **200**): so about 7 in 10 friends are greeted this way, never the same ones every time. The choice is made once per approach and held to its end,
so the tail never flickers on and off. **Recommended** over a clock: a cat that never meets a friend never does it, and one that meets many greets most, as a real cat does.

| Distance to the friend (m) | What happens |
|---|---|
| 4.5 to 3.0 | the friend is noticed (the scan finds it); the tail eases up over 0.22 s to the straight carriage, the walk's sway fades |
| 3.0 to 1.0 | held, hook at the tip; the quiver starts at 1.5 m and grows over 0.5 s to its full 0.06 rad |
| 1.0 to 0.5 | held; the walk slows as she does today (this layer never touches speed) |
| under 0.5, or she stops | the standing greeting's carriage is the same carriage, so nothing snaps; the quiver stops with her steps (the standing greeting has none) |
| friend gone, behind, or she turns away more than 0.5 rad, or speed over 1.6 | the tail eases back to the walk's carriage over 0.22 s |

**Never changes.** The shared list; her speed (she walks as fast as the player moves her), the gait, the legs and the head (the glance is untouched, she may or may not look at the friend).

**Reduced motion.** The carriage kept, the quiver at `TAIL_LIFE.soft` (0.35 of its size), as every tail movement there. **Hagrid.** None (`taillife.js` returns first for him).

**Tests it adds**: pure in (seed, approach count); no approach tail at speed over 1.6 or with the friend behind, 5 m away, or with a critter that is not a friend; 7 in 10 approaches over many seeds (a distribution test); at the start and end the tail equals today's walk tail within 1e-6 (through the existing blend); the standing greeting's rows pass unchanged; the quiver's amplitude at its peak is 0.06 rad on the tip link and zero on links 0 and 1.

**What the mock-up does not show.** The quiver: a still shows it only as a frame-to-frame difference at the tip (the mock-up draws a different phase in each frame, so it reads as a slight wobble, not a 7 Hz shake); the friend's turning toward her; her speed changing; how steady it looks on a moving camera at 60 fps, where the walk camera sees the tail mostly end-on from behind (the second row of the picture is that camera, which is the one to judge by).

**Start-up cost.** About 0.5 kB minified, in `headlife.js` and `taillife.js` (lazy chunk); no new module.

## The riskiest: the back wriggle

It is the only one whose picture can go wrong. It needs round 1's **wrapper** (the same spike), the **daylight flag**, a ground fit for every breed and every kit, and a body on its back where a cape, a backpack or a hat can pass through the ground; so the plan above takes accessories out of the gate rather than draw them.
It is also the one a child will look at most, so it must be right or not built. The flank rub is second (it leans a body toward a friend; the lean is small, 5 cm, and the friend is never touched, but the friend's size varies from a kitten to a villager). The tail-up approach is the safest: two lines in files that already own the greeting.

## Recommended build order and weights

| # | Build | Weight | Why this place |
|---|---|---|---|
| 1 | Tail-up approach | **full** (greet carriage as today, quiver 0.06 rad, seeded 0.7 per approach) | Smallest and safest, reuses the existing greeting carriage and blend, no new module, no plumbing outside `src/cat/`, about 0.5 kB. Visible every time she walks to a friend. |
| 2 | Flank rub | **full for friends** (head 57 degrees, lean 0.16 rad, 5 cm); posts and stall legs a separate later decision | Medium. Needs the one `around` export and the `drawnShift` write; nothing outside `src/cat/`. Pairs naturally with #1: she approaches tail up, stands beside them, the nose-touch or the rub follows. |
| 3 | Back wriggle | **146 degrees roll, 4 in 10 of the sunny rests** | Last because it needs round 1's wrapper spike and the sunny flag; build only after round 1's step 0 has found a wrapper, and cut it if it has not. |

Each is one pull request of its own (a few hundred lines with tests), with a before/after strip of the real motion from `tools/verify/` as the picture for the owner, no `features/editions.json` line (no new feature, place, setting or switch), and no save or settings change.

## Not decided here

- **Posts and stall legs for the rub (v2).** Needs a per-prop flag in `src/world/`; asked of the owner only after the rub on friends has been seen.
- **Whether the rub and the head-bunt (round 5) should share one "affection" slot** so a friend is bunted or rubbed, not both within a minute: recommended yes (one shared 60 s cool-down on `userData`), decided when the second of the two is built.
- **Whether a co-walk partner's cat does these:** all three are her own cat's (`userData.walkOf`), so a partner's cat on her screen does not; not checked further here.
