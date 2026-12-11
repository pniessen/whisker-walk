# Pre-merge review: the open save, paws, cat-code and name pull requests

Reviewed on 2026-12-10 (the file keeps the date in the job's name): #694, #696, #677, #676 and #584. Review only, no code
change. Line numbers are at each PR's head: #694 `8269939`, #696 `1a9fc41`, #677 `5dbb81d`, #676 `77b793e`, #584
`e2c3d74`. All five had every check green on that head. None was merged or closed at the start. **Two merged while
the review ran:** #677 at 01:20 UTC (`adf1aa7`), so its finding is now on `main`, and #676 at 01:45 UTC (`1ef7f8c`;
its name code was the same as reviewed).

Findings marked *shown* were reproduced with a throwaway test (not committed).

| PR | What it is | Verdict | Owner needed? |
|---|---|---|---|
| #694 | Paws: no double charge on merge | **Fix first** (one small bug) | No |
| #696 | Save codes no longer share the player secret | **Fix first** (two bugs, one locks a cat out) | Not to merge; the privacy wording is theirs to change |
| #677 | Undo after Load from cloud | **Already merged**; follow-up fix wanted | No |
| #676 | Name safety | **Safe**; merged during the review | No |
| #584 | Den style packs | **Fix first** (format number clash, conflicts) | Save-format change: see its section |

Nothing in the five needs a change to the live Supabase project in order to work. Two want a server follow-up later
(#696, #676).

## Merge order

#677 and #676 are in. For the other three:

1. **#694**, after the `deferred` fix. No conflict with `main`.
2. **#696**, after its two fixes and after merging `main`.
3. **#584** last: merge `main`, renumber to format 11, drop its `denRefund` edit.

Conflicts, checked with `git merge-tree`:

| Pair | Result |
|---|---|
| #696 against `main` (now with #677) | `src/catkey.js`; and 4 tests in `test/cloudundo.test.js` then fail (see #696) |
| #584 against `main` | `docs/save-format.md`, `test/holidayformat9.test.js`; **and a format clash git does not see** |
| #694 with #584 | `src/denrecord.js` |
| every other pair of the five | no textual conflict |

#415 (an old typing PR, already conflicting) also edits `src/catmerge.js` and will have to be redone over #694.

## #694: Paws merge, no double charge

**Verdict: fix first.** The refund list itself is sound. **Owner:** no; the save and sanitizer shapes are unchanged
(only the device-local sync base gains `moreCatSlots` and `fightMoves`).

### Findings

1. **Medium, shown. "Sync now" says "Synced ✓" when nothing was merged or sent.** `src/progpayload.js:157` now makes
   `applyMerged` return false when the `.before-merge` copy cannot be written. `src/game/catsync.js:203` reads any
   false as "in a walk, merge later" and answers `deferred`, and `src/game/cloudsync.js:361` counts `deferred` as
   success. *Scenario:* storage is full enough to refuse the new copy, and the cloud holds a newer save from another
   device. At home the child taps Sync now: it says "Synced ✓", the device's save did not change, nothing was sent, and
   the sheet's status stays `catching`. It repeats until space is freed. Before this PR the merge went ahead.
   *Fix:* answer `deferred` only when not at home; otherwise report a failure (`offline`, or its own words).
2. **Low, shown. A move bought on both devices is not refunded once a side passes `earnAt`.** `src/catmerge.js:85`
   decides "bought" from the fights won **now**. *Scenario:* base 500 paws and 2 fights won; both devices buy Rear-up
   Swat (300); one then wins its third fight before the two sync. The merged save has **0** paws instead of 200. No worse
   than `main`, which never refunds a move, but the PR says this case is covered. Accept and say so in the comment, or
   fix later.
3. **Low. A resumed walk can forget what it earned.** `src/game/walkresume.js:309-310`: if she had spent more than she
   earned before the reload (a den walk: earn 10, buy the 25-paw bed), the earned count restarts at 0. Cosmetic.
4. **Note.** `settleAbandoned` (`src/game/walkresume.js:336`) still scores the change in points, as the PR says.

### Old saves and mixed versions

- A base written by an older build lacks `moreCatSlots` and `fightMoves`, so the first new merge gives nothing back for
  those two kinds. Correct and tested.
- Whichever device does the merge decides. If the **old** build merges two purchases of a den piece (outside the
  Upstairs), a slot or a move, the paws stay charged twice and a later new build cannot tell. No new harm.
- `visitPrizesSeen`: an old build still adds the two counts. A new build takes the larger of what it is given, so it
  does not make an inflated number worse, and cannot lower one.
- Refunding free-but-priced accessories that both devices received (trades, story wear) is as on `main`.

**Supabase:** nothing.

## #696: Save codes share the cat, not the player secret

**Verdict: fix first.** The direction is right and closes the main part of a serious exposure for **new** rows. Rows
made before it are still exposed until a server change; the detail is deliberately not written here (public
repository). **Owner:** the behaviour was already approved. It is not a save-format or live change. But
`docs/PRIVACY.md` (around lines 106 and 166) will then describe the old behaviour, and only the owner changes that
wording (CLAUDE.md, ask-first item 3).

### Findings

1. **High, shown. "Change my cat code" can lock a device out of its own profile, friends and colony.** A second device
   now keeps its own id, and writes it into the shared save (`src/game/cloudpayload.js:40`). The live
   `rotate_cat_code` moves the profile named by the **stored payload's** `cat.id`
   (`supabase/migrations/0005_cat_login_v11_step2_codes.sql:82,93`), while the client changes the device's secret
   whenever it equals the row's (`src/game/cloudsync.js:381`). *Scenario:* device A saved to cloud before this change.
   Device B loads the code and plays one walk (the row now names B). A taps Change my cat code. The server moves no
   profile, A takes the new secret, and A's profile still has the old one: every profile, friend and colony call from A
   is refused, with no way back in the game. On `main` this does not happen, because B takes A's id.
   *Fix (client only):* have `changeCode` push this device's own save to the row before rotating, so the row names A,
   and do not rotate if that push fails. A more robust fix is a server one (owner): move the profile by its secret, not
   by the payload's id.
2. **Medium. An older build that loads a new code gets a key that does not work.** The payload still names the new
   device's `cat.id` (`src/game/cloudpayload.js:40`), and `main`'s `catKeyFromPayload` pairs that id with the row
   secret, which for new rows is no longer the player's secret. *Scenario:* an iPad with an app not yet refreshed (or a
   tab left open across the deploy) loads a code saved by the new build. It takes the other device's id with a secret
   that does not match; its online profile, friend and colony writes are refused, and it should not be using that id
   at all. *Fix:* send `payload.cat` only when the row secret equals this device's player secret (the old rows, where
   rotation needs it); omit it otherwise. An old build then keeps its own key.
3. **Merge work.** `main` now has #677: `src/catkey.js` conflicts (keep #677's new functions, drop
   `catKeyFromPayload`). After resolving, **4 tests in `test/cloudundo.test.js` fail** (*shown*) because they expect a
   load to take the loaded cat's id and row secret. Update those expectations to the device's own key; the behaviour
   they guard (Undo gives back the first copy) still holds.

### Old saves and mixed versions

- Old save, new build: loads as before; the device keeps its own key; the link changes.
- New save, old build: finding 2.
- Old shared row, old and new device both linked: both can still sync; finding 1 applies to code changes.
- Undo of a load made by an older build still puts the old key back (tested in the PR).
- Two devices on one code are now two players online. Their saves still merge, and a colony link carried over from the
  other device is dropped by the next colony sync if this id is not a member.
- An old build's Save to cloud still shares the player secret until that device updates.

**Supabase:** nothing needed to merge. The PR's server follow-up (separate the secrets on old rows) is wanted and is
the owner's.

## #677: Undo after Load from cloud (merged during the review)

**Verdict: merged; a follow-up fix is wanted.** **Owner:** no; the three storage keys are device-local and unchanged.

### Findings

1. **Medium, shown. Progress made between two loads can be in no copy at all.** `src/progpayload.js:92-93` skips the
   backup while the first pair is under 30 days old, then overwrites the save (`src/progpayload.js:95`). *Scenario:*
   load code A, unlink (or stay offline), play for two weeks, load code B. Undo gives back the save from before A; the
   two weeks exist nowhere on the device and were never sent to the cloud. Before this PR, Undo gave them back.
   *Fix:* also keep the save being replaced in a second slot that the restore list shows.
2. **Low. The button still says "Undo the last cloud load"** but now goes back to before the **first** load of the
   last 30 days. A child who loads the wrong second code cannot Undo back to the first; they must type its code again.
   `docs/PRIVACY.md` quotes the label, so the wording is the owner's.

Checked, nothing found: the pair rule (a missing side, a clock gone back, copies written apart), a device with no save,
and the ring keeping one oversized newest copy.

### Old saves and mixed versions

Same keys and shapes. An older build sharing the storage reads the kept copy, and overwrites it on its next load, as it
always did. Two devices merging one cloud save are not affected.

**Supabase:** nothing.

## #676: Name safety (merged during the review)

**Verdict: safe; merged.** **Owner:** no. No save, sanitizer or SQL change. `validPetName`, which gates Host and Join,
is unchanged, so no cat that already has a name is locked out.

### Findings

1. **Low, shown. Some harmless names are now refused as new names, and shown to friends as "Mystery Cat".**
   `src/namesafety.js:36-37`: `Sky Peach`, `Sky Pepper` (they start "skype"), `Shiitake` (stretched letters match a rude
   word anywhere), `Red Ditto`, `Por Nando`. All pass `main`. The built-in name lists are clean. Worth a small
   follow-up (apply the across-a-space check to social-app names only as whole words).

### Old saves and mixed versions

No save effect. An old device still shows a name that a new device replaces. An old host can still draw a rude room
code, and new devices accept it.

**Supabase:** nothing to merge. Colony invite codes are drawn by SQL and can still spell words; the PR describes the
migration, which is the owner's.

## #584: Den style packs

**Verdict: fix first. Do not just resolve the two visible conflicts and merge.**

**Owner:** this changes the saved-game format, which the owner approved in principle on 2026-12-09. Under the
2026-12-07 exception a session may then merge after review once the new save-keys entry is the previous one
byte-for-byte plus the new keys, the full suite is green and **the owner has the pictures**. The PR body says it is
held for the owner; confirm the pictures reached them.

### Findings

1. **High, shown. It takes format 10, which `main` already uses** (Pocket and the Snow). Both sides made the same
   9 to 10 edit (`src/saveformat.js:10`, `test/fixtures/save-keys.json:620`), so git merges them **silently**. With
   `main` merged in and only the two text conflicts resolved, `SAVE_FORMAT` is still 10 and `test/saveformat.test.js`,
   `test/holidayformat9.test.js` and `test/denpacks.test.js` all pass: CI would not catch it. *Scenario:* a device on
   today's `main` (format 10) meets a cloud save holding pack pieces. The format gate does not trigger; it drops the 48
   new ids and the two style spots as unknown and writes the save back. The paws stay spent, and a device that gets the
   save only from the cloud never sees what was bought. *Fix:* `SAVE_FORMAT` **11**; keep `main`'s "10" entry; add "11"
   as a byte-for-byte copy of it (there is no new top-level key); write the log line in `docs/save-format.md` as 11;
   correct "save format 10" in `features/editions.json:49`. Take `main`'s `test/holidayformat9.test.js`.
2. **Medium. Conflicts with #694** in `src/denrecord.js`. #694 removes `denRefund`; this PR extends it
   (`src/denrecord.js:46`) and its test imports it (`test/denpacks.test.js:7,69-70`). *Fix after #694:* drop the edit
   to `denRefund` (#694's list prices every `DEN_ITEMS` row, the packs included) and rewrite those two assertions
   through `mergeSaves`, as #694 did in `test/upstairs.test.js`.

Checked, nothing found: with the switch off nothing pack-related is sold or drawn and bought ids are kept; the
sanitizer allows a paper or floor only on its own spot; the owned cap (128) covers every id.

On the format rule: as the PR stands its "10" entry equals format 9's byte for byte, with no new key. No other open PR
changes `src/saveformat.js` or the save-keys file, so 11 is free.

### Old saves and mixed versions

- Old save, new build: nothing changes.
- Format-11 cloud save, a device on today's `main` (format 10): it stops writing and asks for an update. Intended.
- Older local save re-saved by an old build: pack ids, style spots and anything over 64 owned are dropped (the
  accepted cost, as for formats 7 and 8).
- Two devices buying the same pack row: refunded once by a new build.

**Supabase:** nothing.
