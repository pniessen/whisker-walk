# Mochi Grows Up, slices 1 and 2: how it is built

Design: `docs/superpowers/specs/2026-12-06-new-arcs-design.md` (sections 4 and 5). This page is only the map of the code and
the numbers a builder will want to tune. **Slice 1 is ON for everyone (owner, 2026-12-06); `?mochi=0` turns it off for one page load.** With the switch off a walk is
exactly as it was (Mochi circles her gate, nothing is fetched).

## What it does

In the Neighbourhood and the Park (slice 2 adds the Farm and the den, below), on a walk alone, once Mochi is home (`state.kitten.stage >= 2`, the walk's own plan kind
`home`):

- She stands at her gate, faces the cat, bows and chirps. One press beside her (the prompt "nuzzle Mochi" that exists) and she
  circles the cat once and falls in behind. Not greeted, she trots after the cat about ten metres, sits, mews once and goes back.
- She follows the cat's own track (`follow.js`): never blocks, never needs minding, is put back out of view when she cannot keep
  up. About a minute in, she chirps "look!" and trots ahead (never over six metres, waiting for the cat) to a small find on the
  ground, at most twice a walk.
- **Up** (`lesson.js`, `pose.js`): the first hop she cannot make. She stops at its foot and says so; the child hops up again
  where she can see (a show, three of them); each time she then does what the child did and fails a little less (a try); the
  third makes it. A bead goes on a collar (`look.js`) and she follows over hops from then on.
- No words: `host.say` and the toast are never called by the arc (`test/mochi.walk.test.js` pins it). While her beat plays the
  walk's own toasts wait (`hud.setToastHold`).

## Where it hangs

`src/placestory/hook.js` (start-up; a dozen of its lines are hers) fetches `placestory/mochi/index.js` (a lazy chunk, `story-mochi` in
`scripts/buildjson.mjs`, 30 kB ceiling) beside the place's own story and hangs both on the one `session.story`:
`joinMochi(session, inner, opts)` returns a story-shaped object that hands everything to the place's story (the Neighbourhood
has the Odd Sock one; the Park has none) and adds hers. **No new lines in `walk.js`.** She is the kitten the walk already
draws (`session.kittenEnc.group`); while this runs she is held by `userData.jobHeld`, the way the Old House job holds her, so
`kitten.js` is unchanged. Couch play or a co-walk (`coop.two`) lets her go: she circles as today.

## The save

One new id, `mochi`, in `STORY_PLACE_IDS` (`placestory/save.js`), in the existing record shape; the sanitizer, the writer
(`change.js`) and the merge are the existing ones.

| Field | Holds |
|---|---|
| `step` | 1 she has been greeted; 2 Up learned (Hush does not move it) |
| `flags` | bit 0: Up learned, bit 1: Hush learned (bits 2 to 5 are the other four lessons, later; the Hayloft bits are under Slice 2) |
| `slot[0]` | the open lesson (1 = Up, 2 = Hush), `slot[1]` its half-steps (0 to 5) |

The lesson's half-steps are written the moment a show is made. A save without the key reads as `{}`. No text is saved.

## The log (device only)

`placestory/mochi/log.js`, key `whisker-walk-mochi-log` (a kept key, never uploaded): per walk (greeted, seconds to the greeting,
metres walked together, times put back, "look!"s and how many were followed) and per beat of the lesson (`cant`, `show`, `try`,
`learned`, with the walk's seconds and the half-steps). Not yet written: the "ran away within ten seconds of a can't" and the
help-rung rows (slice 1 has no help ladder), and no viewer in For grown-ups yet.

## Numbers to tune by watching (`follow.js`, `lesson.js`, `index.js`)

Following gap 1.8 m (`GAP_M`); put back after 25 m out of view or 8 s out of view (`CATCH_M`, `LOST_S`), at 6/5/4/3 m behind;
a show counts within 8 m; a try starts 1 s after the show and lasts 2.6 / 3.2 / 3.8 s; at most one "can't" in 2 minutes; she
offers a trot after the cat at 6 m from her gate and goes 10 m; the first "look!" after 60 s of following.

## Not in slice 1

The camera ease that holds both cats during a beat; growing the cat's Agility from teaching (needs a decision about a growth
tag, see the pull request); the map mark and the home line; Firsts, the den corner, the other five lessons; any co-walk or couch
behaviour.

Pictures: `tools/verify/mochi-s1.html` (shots `follow`, `cant`, `try1`, `try2`, `win`, `bead`, `beadfar`), taken with
`scripts/record-page.mjs`.

## Slice 2: "The Hayloft, and home" (ON for everyone, owner 2026-12-06; no `?mochi=2`)

Design: `docs/superpowers/specs/2026-12-07-next-arcs-design.md`, section A.3 (the owner's decisions are recorded at its end). **No save change:**
every bit is in the `mochi` record's existing fields (`next.js` names them: flags bit 1 Hush, bits 6/12/18 Hayloft seen/done/clean; `keeps` bit 0
the corn-husk mouse; `slot[2]` the keepsakes standing on her shelf). Lessons pay Heart through the existing `quest` tag.

| Piece | File | Notes |
|---|---|---|
| She follows at the Farm, and in the den | `placestory/hook.js` | `mochiHere` gains `farm` and `den`. The Farm's `farm-kitten` job is hushed while the Hayloft waits (`quietStoryJobs`). |
| The pointer | `mochi/next.js`, `ui/nextthing.js`, `worldmap.js`, `ui/territorymap.js` | Home line "Mochi wants to go to ..." (rule 0, after the clan pick) and her face on the Farm on the map, while Up is learned and the Hayloft is not done. Start-up. |
| The camera | `mochi/camera.js` | During a beat, no drag for 2 s: eases to hold both cats (`coop/framing.js` maths). Any drag drops it at once. Also the Hayloft's shots. |
| The Hayloft | `mochi/hayloft.js` (lazy chunk), `hayrules.js` (pure) | Card, 3 s glimpse, the goat's tell and butt, four hops a beat behind the cat, tumbles into the hay, the pay-off, the corn-husk mouse, the barn mouse (her first Hush can't). Silent help: goat waits longer after 3 tumbles at a landing, wanders off after 6. |
| Hush | `mochi/index.js`, `pose.js`, `slice2.js` | Same grammar as Up. A show = the cat creeps to pouncing range (1.8 m) of prey, Mochi within 8 m; clean if the prey did not bolt. Learned: she goes flat and still when the cat creeps. Works wherever she follows. |
| Her corner | `mochi/corner.js`, `slice2.js` | Basket and a three-place shelf on the den's east wall, drawn by the walk (not a `world/den.js` fixture, so no clash with the beauty passes). |
| Home | `boot/overlayclicks.js` | After a walk with a keepsake not yet on her shelf, Continue goes to the den first (once), where she brings it in and shelves it. |

The Hayloft is held through its climb only; before and after she is the ordinary follower. Inside the climb nothing is saved: it restarts at the foot.
Log rows (`lesson: 'hayloft'`): `glimpse`, `climb`, `tumble`, `popped`, `done` / `done-clean`.
Not in slice 2: the Hen House First (slice 3), the ending (4), Mochi as an owned cat (save change B, shown to the owner again first).
