# Cat motion, round 6: a chatter, a watching tail tip, a look up (design, 2026-12-10)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**: nothing under `src/` or `test/` changes here.
Rounds 1 to 5 designed fifteen motions (tilt, meerkat peek, sunny roll; tail chase, trot-skip, swimmer's head bob; nose-touch
hello, look over the edge, ear swivel in sleep; turn before lying down, loaf paw-tuck, tail wrapped round the paws; head-bunt,
listening paw, sleepy nod). This round adds **three more that share one moment: she is watching a bird or a critter**. Each is
a look-only layer, approvable from a picture sheet, buildable as its own pull request. The form is the one of
`2026-12-09-cat-motion-round-design.md`; read its "What all three share" list first, it applies here unchanged (seeded and
replayable, rare, gives way at once, never her place, heading, collision, save or the frozen flat-trace fixtures, her own cat
only, not Hagrid, one lazy chunk). Only what differs is restated below.

**Clash check (2026-12-10).** Queued briefs in `~/tripq-laptop/briefs` (`cat-*`): `cat-whisker-quiver` (the whiskers fan forward
for sniff, stalk, pounce; merged as `src/cat/whiskerlife.js`, PR #741), `cat-sniff-ground`, `cat-stalk-creep`, `cat-purr-flutter`,
`cat-request-pet-lean`, `cat-nap-*`, `cat-sit-scratch`, `cat-knead-paws`, `cat-sneeze`, `cat-yawn`, `cat-scared-tremble`, and
the design jobs for rounds 7 and 8 (flank rub, back wriggle, tail-up approach; rump wiggle, paw-bat, sploot). The round-5 doc
(branch `cat-motion-round-5-design`) already names this round and notes that its listening paw shares the "watching a critter"
gate but not the limb. Rounds 1 to 4 on their branches: no chatter, no tail-tip motion and no look up (round 3's *edge look* is a
*downward* look at a drop, the look up is its opposite and a different trigger). Remote branches `cat-*`: none named for these.
`grep -rni "chatter\|tail tip\|lookup" src/cat`: no hit as a motion. **All three are new; none replaced.** Two near-misses to
keep apart: the whisker fan is a *state* look (sniff, stalk), the chatter's whisker shake is an *event* on a watched bird, and
borrows the fan's blend (below); round 7's tail-up approach is a *walking* carriage for a friend, the tip twitch is a *standing
or sitting* carriage for prey.

## The pictures (mock-ups)

Drawn flat in SVG, side view, one cat facing right, sizes exaggerated about 1.3x (the form of round 5):
`tools/verify/cat-motion-round-6.html`, photographed by `tools/verify/cat-motion-round-6-shot.mjs` into
`tools/verify/cat-motion-round-6/` (the PNGs are gitignored, not in git; HQ forwards them). **Mock-ups, not the build.**

| Motion | Picture | What to look for |
|---|---|---|
| Chatter | `tools/verify/cat-motion-round-6/strip-chatter.png` | Frames 3 and 4: the faint second head shows the shake (about 2 degrees, 9 times a second) and the whiskers shake with it, the mouth line never opens. Does that read as chattering, not as a shiver? |
| Watching tail tip | `tools/verify/cat-motion-round-6/strip-tip.png` | The plan view (from above) in every frame: only the last third of the tail swings, the rest lies still. From the side (the cat) you see almost nothing, which is the point: is a sideways tip swing enough to notice at game camera distance? |
| Look up | `tools/verify/cat-motion-round-6/strip-lookup.png` | Frames 3 and 4: head tipped back and chin lifted toward a bird overhead, ears aimed up; frame 5 the slow settle. The mock-up draws the tilt about 44 degrees so it reads; the build is about 35. |

## OWNER READ BEFORE ANY BUILD

1. **None of these is built.** Approve or cut each from its picture; a build is then one pull request each, in the order at the end.
2. **No state, no save, no setting, no new place.** All three are layers on the head, tail and whiskers of her own cat, like the
   glance. No `features/editions.json` line is needed (no new feature, place, setting or switch).
3. **They all hang on the glance** (`src/cat/headlife.js`, "she turns her head to a critter she sees moving"). They are
   therefore only as frequent as the glance: she must be standing or sitting still 0.9 s, the target must move, and she
   glances about every 5.5 s with chance 0.65. Two builds change *when the glance ends* or *what it can see* (the chatter
   extends the glance by up to 1.2 s; the look up widens what it can pick), and that is the one thing to look at in their pictures.
4. **The look up has one open plumbing question** (see motion 3): the birds that pass overhead on their own (the sky flock,
   `src/skylife.js`) are scene meshes the walk session does not list, so **without a six-line getter outside `src/cat/` she only
   looks up at critters that fly** (a startled bird, a butterfly, a firefly). Owner call: critters only (no plumbing, rarer),
   or add the getter (the flock is what makes the look up *happen*, about once a minute).
5. **Build one at a time.** All three edit `headlife.js`; parallel builds would conflict. The chatter and the tip also share
   the glance's new "held for" counter (added by whichever builds first).
6. Reduced motion: the chatter's shake and the tip's swing are *off or much smaller* (a fast tremor is exactly what the setting
   is for); the look up is kept, gently. Each section says how.

## What all three share, in this round

- **Gate: a glance that has a target.** `headLife` (`headlife.js:136`) keeps one record per cat (`ud.headLife`: `w` the look's
  weight 0..1, `target`, `friend`, `rise`, `r.on`). The glance picks a target 0.25 s after it opens (`GLANCE.watch`, `:17`; the pick
  is in `look()`, `:113`), holds it 1.7 to 2.8 s (`GLANCE.dur`) and lets go (`GLANCE.out`, 0.2 s). Everything here reads that
  record. Two new fields on it, both set in `look()`/`headLife`: `held` (seconds `w` has been above 0.9, 0 when not) and `kind`
  (the target's type: `'bird'`, `'critter'` or `'cat'`; `around()` at `:61` already knows it and drops it today).
- **`ud.watching`** (new, beside `ud.greeting`, `headlife.js:159`): true while she looks at a **non-friend** thing with `w > 0.5`
  in `follow`, `perch` or `requestPet`. The tail tip and the chatter read it; one writer, no second scan.
- **Which targets.** `around()` today sees cats and people as friends (`friend` true) and every critter type
  except villagers as moving things at eye height 0.15. "Bird-like" for the chatter is `bird`, `seagull`, `butterfly`,
  `firefly` and `squirrel` (what real cats chatter at); `rat`, `mouse` and `frog` are left out on purpose (a child sees it).
- **Her own cat only, standing or sitting** (`IDLE_STATES` `follow`, `perch`, `requestPet`, `headlife.js:25`), never `busy`,
  never Hagrid: all as the glance.
- **Cost.** Estimates, minified: tip 0.25 kB, look up 0.35 kB (0.5 kB with the getter), chatter 0.5 kB, all in the lazy
  cat-life chunk (`catlife.js`), none in start-up. `npm run headroom` judges; the rule is start-up growth under 0.5 kB.
- **Tests go into `test/cattailhead.test.js`** (it already holds the three suites `the tail`, `the head` and `the whiskers pay
  attention (cat motion, look only)`), never a new file. The shared rows each build adds: (1) a pure function of (seed, t, record);
  (2) at the motion's start and end every part's transform equals today's within 1e-6; (3) the cat group's position, rotation and
  scale and `userData.drawnShift` never change; (4) the fight poses are byte-identical with the layer installed
  (`rearUp`, `roll`, `cross`, `flinch`, `pinned`, compared with `===`); (5) Hagrid and a cat with no `walkOf` write nothing;
  (6) the existing `cattailhead`, `idlelife`, `headaim`, `headnotice` and `catpose` tests pass unchanged and the frozen
  flat-trace fixtures stay byte-identical.

## 1. The watching tail tip

**What a real cat does.** Watching prey she cannot reach yet, the body is still and the *very end* of the tail twitches slowly
from side to side, the base and middle hanging quiet. It is attention you can read from the back.

**Hooks into.** `src/cat/taillife.js` `mood()` (`:92`), as a new branch beside the greeting's (`:103`, `if (state === 'follow' &&
r.greet > 1e-3)`), following the greeting's form of a per-cat weight on the tail record (`r.greet`, `:173`) that eases in and out
at `TAIL_LIFE.ease`. New: `r.watch`, eased toward 1 while `ud.watching` (`taillife.js:167` is where `greetTo` is read, add
`watchTo` next to it). It writes only `tailPivots[3].rotation.y` and `tailPivots[4].rotation.y` (the last link fully, the one
before about half: the last third of a five-link tail) and never `ROOT`, the bends (`PX`) or the length. The sitting swish
(`taillife.js:129`, shares up to 0.24 on the outer links) is multiplied by `1 - r.watch` while she watches, so the tip's beat
replaces the swish instead of adding to it.

| Number | Value |
|---|---|
| Links moved (share of the swing) | link 3: 0.45, link 4: 1.0, links 0 to 2: 0 |
| Swing at the tip link | 0.42 rad (24 degrees) each side; about 34 degrees of tip travel from the two links together |
| Beat | 0.9 Hz (a swing every 1.1 s), with the sitting swish's seeded drift: size x (0.75 to 1.0), beat x (0.9 to 1.1) |
| Link lag | link 3 trails link 4 by 0.5 rad of phase, so the tip whips a little |
| Ease in / out | 0.35 s in, 0.45 s out (slower out: she "keeps an eye" a moment) |
| Which glances | 7 in 10 (a seeded value per glance, from `r.count`, not `Math.random`); side of the first swing from the same value |
| Duration | the glance's own (1.7 to 2.8 s), about two swings; nothing outlasts the glance |

**Never touches.** The tail's root lift, the bends, the length (`stretchTail`), the walk's streaming carriage, the greeting,
the stalk's own flick, the landing's counter-swing; the body, head, legs. It runs only in `follow` (standing, still) and the sit
states, where the greeting cannot also be on (greeting needs `friend`).

**Reduced motion.** Kept, small and slow: amplitude `TAIL_LIFE.soft` (0.35) of the table, beat 0.6 Hz. A slow low-amplitude
swing is gentle; there is no fast part.

**Tests it adds.** At `r.watch` 0 the tail equals today's (the greeting row's form); links 0 to 2's `rotation.y` and all `rotation.x`
are within 1e-6 of today's at every `t` while it plays; the tip's peak swing over a glance is 0.38 to 0.46 rad; with a friend
target (`greeting` true) the tip does not move; in `perch` the swish's outer-link share is 0 at full watch weight; ten
simulated minutes with a critter walking past give 7 in 10 of the glances a tip swing within +- 15 points over many seeds.

**Mock-up does not show.** The tail's real thickness (the tip is a tapered cylinder, the sideways swing is a smaller picture at
camera distance), a dressed cat's tail wear (a tail ribbon would swing with it: look at it in the build's pictures).
**Recommendation: build first.** Smallest, safest, most often seen (every glance at a critter), and it adds the `ud.watching`
flag the chatter reuses.

## 2. The look up

**What a real cat does.** A bird crosses the sky above her: she freezes, tips her head right back so the chin points up, ears
swivelled to the sound, and follows it; when it is gone she lets the head down slowly, as if she is not sure it is gone.

**Hooks into.** `src/cat/headlife.js` `look()` and `aim()` (`:113`, `:96`): the elevation of the target is clamped to
`GLANCE.maxUp` (0.3 rad, 17 degrees) in `aim()`, and `weigh()` (`:81`) throws away anything more than 2 m above her
(`Math.abs(o.position.y - cat.position.y) > 2`). Both are why she cannot look up today. The look up adds, to `around()`, a fourth
class of target: **flying things higher than her head**, and, when the chosen target is one, replaces the clamp by `LOOKUP.maxUp`
and uses its own slower eases. The head turns through the same `turnHeadInPlace(cat, parts.head, r.up * k, r.yaw * k, ...)`
(`headlife.js:158`, `src/cat/turn.js:144`: the head turns about its own middle, so it stays where it was on the ground).
Ears: **one extra line** after it, `earL.rotation.x -= LOOKUP.earShare * r.up * k` and the same for `earR` (the ears ride the tipped
head and so lean back; this pitches them forward again so they stay aimed up). It uses the record `aimEars` keeps
(`earaim.js:19`, `ud.earBase`), so it adds no second ear writer.

Sources, in order of how often a child will see them:

1. The **sky flock** (`src/skylife.js`: three birds at `BIRD_Y` 14 m, gorge 34 m, one pass every 40 to 80 s). It is a set of scene
   meshes `createSkyLife` owns; nothing the walk session lists. **Needs one read-only getter**, say `skyLife.flock()` returning the
   three positions or `null`, exposed on the session as `s.sky` and typed in the `Walk` typedef (`headlife.js:38`): about six lines
   in `skylife.js` and one in `avatar.js`'s session, **outside `src/cat/`**, in the walk chunk (not start-up). Reached from a
   cat at the ground up to about 20 m horizontal (elevation 35 degrees at 20 m, 55 at 10 m, clamped to 43).
2. A **startled bird or seagull** (`crittermove.js:94`: a fleeing bird climbs 6 m/s) and a **butterfly or firefly** that has
   risen above her head (a trail butterfly orbits her at about 1 m up). In `around()` already, but dropped by `weigh()`'s 2 m rule and
   `maxUp`. Rare, because a bird flees from her 2.5 m, mostly while she is moving.

| Number | Value |
|---|---|
| Counts as "overhead" | target at least 0.25 m above her head and at least 0.35 rad (20 degrees) of elevation; 0.5 m of hysteresis to let go |
| Reach | flock: 20 m horizontal, 40 m high; critters: 6 m horizontal, 10 m high (today's glance range is 4.5 m, 2 m high) |
| Head pitch | follows the target, held to `LOOKUP.maxUp` 0.75 rad (43 degrees); about 35 degrees is typical (a 14 m bird at 15 m away is 43 degrees: the clamp) |
| Turn | the glance's own: `maxYaw` 0.75 (a target further round than 1.9 rad off her nose is ignored, `GLANCE.behind`), the head follows at most 4 rad/s |
| Ease in | 0.22 s time constant (the glance's `in` is 0.16: a little slower, the head is heavier tipped back) |
| Hold | while the target stays overhead, at most 3.5 s (a hard cap so a circling gull cannot hold her forever) |
| Ease out | 0.28 s time constant (the glance's `out` is 0.2): the slow let-down is the whole point of the last frame |
| Ears | pitch forward by 0.4 x the head's tilt (about 14 degrees at 35), twist as `aimEars` already does |
| Frequency | the glance's own slots (every 5.5 s, p 0.65); no extra window: she looks up whenever the flock passes while she is idle. A cooldown of 20 s per cat after a look up, so a flock of three is one look, not three |

**Never touches.** Everything shared, and the glance's own friend and critter behaviour: a look up is only chosen when an
overhead target exists *and* nothing nearer is stirring (the `weigh` score keeps "nearer first", so a mouse at her feet wins over a
bird 14 m up). The body does not rear, lean or lift a paw. A head tipped back with a **tall hat** swings its top backward by about
`sin(35 degrees) x hat height`; the build checks the hats (`cathats.test.js`) and a cape clasp (`refitNeck`, which the glance
already calls for the head), and below a hat height of 12 cm caps the pitch at 25 degrees if the hat clips the back.

**Reduced motion.** Kept, gentler: `GLANCE.soft` 0.6 of the pitch (about 21 degrees) and eases 1/0.6 slower, exactly as the glance
does for its own turn.

**Tests it adds.** With no overhead target the glance equals today's exactly (the clamp is still 0.3); a target 5 m up and 3 m
away gives a pitch of 0.9 to 1.0 rad clamped to 0.75; a target at 1.8 m up, 4 m away does **not** trigger (elevation under 0.35);
the cooldown makes two flock birds one look; the head's place on the ground (`drawnShift` inputs) is unchanged at peak; the ears
at the end equal `earBase`; without the getter (`s.sky` absent) nothing changes and the critter sources alone work; a cat in a
room (no sky) never looks up at the flock.

**Mock-up does not show.** The ears' twist toward the target's side, the whiskers (they ride the head), a head tipped back with
the neck's skin refitting (`refitNeck`): look at the neck in the build's pictures, especially a cat with a neck piece.
**Recommendation: build second, critters-only first** (no plumbing, one pull request in `src/cat/`), then the flock getter as
its own small pull request if the owner wants her to look up at passing flocks. Do not wait for the getter to ship the look.

## 3. The chatter

**What a real cat does.** At a bird she cannot get to, after watching a while, her jaw shivers and she makes a rapid clicking
chatter; the head trembles and the whiskers shiver with it, a mix of excitement and frustration. It lasts a second or two.
*Look only:* the mouth is a baked line (`catface.js`), so the build moves **no jaw**: a fast small head tremor plus the whiskers.

**Hooks into.** Three small edits, the biggest of the round:

- `src/cat/headlife.js:113` `look()` and `:136` `headLife`: the new `held` counter (above); a **chatter event** gated on `held >=
  1.0 s`, the target `kind` bird-like (above) and an armed window; it is a record `r.chat = { u }` that runs 1.2 s (1.0 to 1.4,
  `slotEvent`-seeded duration). While it runs, the glance's `on` is held true (`want` at `:150`: `free && (r.on || chatting)`),
  **which extends a short glance by up to 1.2 s past its slot**; this is the one change in the glance's timing, and the reason the
  chatter is built last. The tremor is two more terms on the one `turnHeadInPlace` call (`:158`): pitch `+= 0.035 * env * sin(2*pi*9*t)`
  and yaw `+= 0.015 * env * sin(2*pi*9*t + 1.1)` (a thin ellipse, not a line).
- `src/cat/whiskerlife.js:15` and `:17`: `WANT` stays by state, and one more source is read, `ud.chatterW` (0..1, the chatter's
  envelope, written by `headLife`). The blend's target becomes `max(WANT[state], chatterW)` (forward fan, as for sniff), and the
  quiver in `whiskerPose` grows from `WHISKER.quiver` (0.012 rad, 15 Hz) to `0.012 + 0.045 * chatterW` rad at the head's 9 Hz,
  **in phase with the tremor** so face and whiskers shake as one. `whiskerLife` runs after `headLife` in `bodyLook` (`catlife.js:22`),
  so `chatterW` is fresh.
- Ears: `aimEars`' own prick (`earaim.js:22`, the glance's ear forward share) already stands the ears; the chatter adds nothing.

| Number | Value |
|---|---|
| Gate | glance held 1.0 s at a bird-like target within 4 m; chance by an armed window: a slot of 240 s, p 0.7, a 20 s window (the tilt's "armed window" form), the first glance in it fires |
| Frequency | at most once per 4 minutes per cat (in a short walk, often never; it is a treat, like the sneeze) |
| Length | 1.2 s (1.0 to 1.4), the envelope 0.2 s in, 0.3 s out (`smooth`, never a sudden stop) |
| Head tremor | 9 Hz; pitch 0.035 rad (2 degrees), yaw 0.015 rad (0.9 degrees), 1.1 rad out of phase; at 30 fps that is 3.3 samples a cycle (still visible); the build also keeps it below the glance's own pitch limit |
| Whiskers | the sniff's forward sweep (18 degrees) and fan (x1.06) blended in over 0.15 s, quiver 0.012 + 0.045 rad (about 3.3 degrees) at 9 Hz, in phase |
| Jaw / mouth | none: the baked line is never touched |
| With the tip | the watching tail tip (motion 1) keeps going: chatter and tip together is the full picture, and needs no code between them |
| With the look up | allowed: a cat looking up and chattering at a bird overhead is the best picture of the three; the gate does not exclude it |

**Never touches.** The jaw (none exists), the eyes (the lids' blink continues), the body, legs, tail, her heading. The head's
ground place is held (`turnHeadInPlace`).

**Reduced motion.** **No shake** (a fast tremor is exactly what the setting is for): the chatter becomes a held "intent" face:
whiskers forward at 0.6 of the sweep, no quiver, the head dips 0.03 rad once over 0.6 s and holds, ears forward; the same gate and
length. (The whisker layer already keeps the blend without the quiver in reduced motion; this reuses it.)

**Tests it adds.** At `chatterW` 0 the whiskers and head equal today's (the whisker fan's own row: reuse it) within 1e-6; in a
simulated 10 minutes with a bird visible, at most one chatter per 240 s and at least one over 8 minutes of many seeds; the
tremor's peak pitch is 0.03 to 0.04 rad; the whiskers' quiver at full chatter is 5 to 6 times `WHISKER.quiver` and the **from-behind
visibility rule** (the whiskers hide behind the head) still passes with the fan at its widest; with reduced motion no part's
position or rotation oscillates (a test over 60 consecutive frames: the head's pitch changes monotonically, then holds); the glance
has not run longer than its slot **plus** 1.2 s; no chatter at `mouse`, `rat`, `frog`, a friend or a person.

**Mock-up does not show.** The head's yaw part of the ellipse (a side view hides it), the whisker shake on the far side, and how a
cat with a mouth-line scar or a face mark (`fitScars`) reads when the head shakes by 2 degrees: the build's pictures must include one.
**Recommendation: build third.** It is the most characterful but touches three files and changes when the glance ends; build it
after the tip (which supplies `ud.watching`) and, ideally, after the look up (which supplies `kind`).

## What the three do not do

Nothing in this round changes her heading, speed, position, scale or collision box; no new state or save key; no co-walk
partner's cat (their cat is not marked by `walkOf`, as for every glance); no sound (a real chatter has a voice: none is added here,
and none should be without the owner, because the game's cat voices are a separate system); no change to the fight poses.

## Recommended build order and weights

| # | Build | Weight | Why this place |
|---|---|---|---|
| 1 | Watching tail tip | **full** (tip link 0.42 rad, 0.9 Hz; reduced 0.35 size, 0.6 Hz) | Smallest and most often seen; adds `ud.watching` and the `held` counter. One file besides a flag line. About 0.25 kB. |
| 2 | Look up (critters first, flock getter as its own PR) | **full** (cap 0.75 rad, typical 35 degrees; reduced 0.6) | Changes what the glance may see, not when it ends; the hat and neck check is the risk. About 0.35 kB. |
| 3 | Chatter | **full** (9 Hz, 2 degrees head, whiskers x5; reduced: no shake) | Last: three files and a change to when the glance ends; it wants `held` (build 1) and `kind` (build 2) already there. About 0.5 kB. |

Each is one pull request with a before/after strip of the **real** motion from `tools/verify/` (a copy of `cat-gait.html` or
`cat-stretch.html`), as for the earlier rounds. If any would grow start-up past 0.5 kB it goes behind the lazy cat-life chunk
(it already does), and `npm run headroom` decides.

## Not decided here

- Whether **she should keep watching longer** than the glance's 1.7 to 2.8 s when a critter is still moving (so the tip has
  more than two swings): a change to the glance, left for the owner's pictures.
- Whether **a person's hand holding up a toy** or a hanging thing should also arm the chatter and the tip (round 8's paw-bat is
  that moment): not here.
- Whether the chatter should have **a sound** (a soft click): out of scope, and a cat voice question for the owner.
