# Save guard and cat key: can any path still push a bad save over a good one?

2026-12-10, review only (lane E1). Read at `5d81cb8c4`. Nothing under `src/`, `test/`, `supabase/` or `features/` changed.
No live service was called; the server's behaviour is read from `docs/supabase-v11-cat-login.sql`.

**Short answer: yes, five paths.** The guard from #669 and #747 does hold the page it was written for. The holes are around it:
Start over, a restore after changing cats, the merge that runs *after* a held page, a full device, and a cat loaded while a
sync is still on its way. All five were reproduced with a throwaway test (fake cloud with revisions, real `createProgression`
and `createCloudSync`), which is not committed.

## Findings

"PR" is the pull request, or the commit where the work predates pull requests, that wrote the path.

| # | PR | Where file:line | The exact sequence of events that loses data | Severity | Already pinned by a test? |
|---|---|---|---|---|---|
| 1 | commit `58c859ee0` (Start over's copy), `f20775645` (revision push) | `src/progression.js:163` (`reset`), `src/game/catsync.js:165` (`rounds`) | A linked, synced device taps **Start over**. `reset()` writes a fresh save but keeps the link and the sync base. The next walk or buy pushes with `baseRev` equal to the cloud's revision, so the server takes it: cloud name, paws and lifetime paws are replaced (reproduced: Pickle, 500 lifetime, became no name, 1). A **second device** on the same cat then merges "base + both changes" and its own paws drop too (reproduced: 120 to 1). Bought things stay, by union. The device that reset can bring it back with "Bring back the save from before Start over", until a later Start over replaces that copy. | **High** | No |
| 2 | commit `58c859ee0` (restore), `f20775645` (merge) | `src/progpayload.js:202` (`restoreBackup`), `src/ui/settingssheet.js:16` | A device keeps a "before Start over" (or "unreadable") copy of cat X. Later it **loads cat Y** by its code. A grown-up then taps "Bring back the save from before Start over". X's save returns but the link still points at Y (only the `cloud` kind restores the key). The base is forgotten, so the next sync merges with no base and this device's choices win: **Y's cloud row takes X's name, worn cat, den and area**, and the larger of each counter (reproduced: Mo's row now says Pickle). | **Medium-High** | No |
| 3 | #669 (failed load), #747 (vanished key) | `src/progression.js:87`, `src/catmerge.js:59` (`newer`), `:486` (`cloudNewer`) | The save key vanishes (or will not parse, and the child then plays). The first page is held, correctly, and a fresh save is written. On the **next** load the merge has no base, the fresh save has `changedAt` 0, so `cloudNewer` is only `savedAt > now`: false. **The fresh device's defaults win every choice** and are pushed: reproduced for the worn cat and outfit, the area, and the den layout (emptied). `mapMode`, `edition` and `wordSet` go by the same rule (not reproduced). Name, paws and unlocked things survive. The same happens with a link and no base (just after Save cat or Load from cloud). | **Medium** | Partly: `test/saveguard.test.js` walks this path but checks only the name and lifetime paws |
| 4 | `f20775645` | `src/game/catsync.js:169-210`, `src/progression.js:54-64` (`save`) | The device's storage is full: writing the save throws and the old save stays, but the smaller sync base can still be written. A walk's progress is pushed from memory and the base moves to the new revision. After a reload the **older** save is read, the base says "we agree with the cloud", and the next push is accepted: the cloud loses what the earlier push had saved (reproduced: 550 lifetime became 501). | **Medium** (needs a full device) | No |
| 5 | `f20775645` | `src/game/catsync.js:169` (the round loop holds `link` from the start) | A push or catch-up for cat X is slow. Before it answers, **Load from cloud for cat Y** is confirmed on the same page (`confirmLoad` does not wait for or cancel it). The answer is `merge`: X's cloud save is merged into Y's, applied on the device, and pushed to **X's code**. X's row now carries Y's name and choices (reproduced). The loop also does not look at `syncHeld` again between rounds. | **Low-Medium** (narrow window: two network calls inside a few seconds) | No |

## Every code path that writes a save to the cloud

| Path | Server call | Reached by | Guard on the device | Guard on the server | Gap |
|---|---|---|---|---|---|
| `catsync.rounds` (`src/game/catsync.js`) | `sync_save` | open (`catchUp`), after a walk or buy (`autoSync`), Sync now, Start a fresh cat's last sync | `progression.syncHeld`, newer local save, newer cloud save, base tied to the link's code | right secret; `base_rev` must equal the row's revision | 1, 3, 4, 5: a matching revision is trusted whatever the payload holds |
| `runSync` (`src/game/cloudsync.js`) | `upsert_save` | server without v11, or the catch-up chunk failing; again after `stale` | `heldMessage` (held page, newer save) | refuses a row `sync_save` has written (`v >= 2`) and a lower lifetime | none found |
| `sync.saveToCloud` (`cloudsync.js`) | `upsert_save` | Save cat; Save this cat first | none needed: a new random code and secret | a taken code with another secret is `denied` | none found |
| `sync.changeCode` | `rotate_cat_code` | Change my cat code | link and key change all four or none | the server copies the stored payload; the device sends none | none found |
| `sync.deleteCloudSave` (removes, not writes) | `delete_save` | Delete my online data, behind a confirm | explicit tap | right secret | none found |

`cloud.saveToCloud` / `cloud.syncSave` (`src/cloud.js`) are the only wrappers that send a save. Profile, friend, colony,
room and hop calls send none.

## Checked, nothing found

- **Private browsing, or storage that throws on read** (`safestorage.js`): an in-memory store has no link, so nothing is pushed.
- **All site storage cleared**: no link, no push. A typed code only reads until the device syncs.
- **Only the save key removed** on a synced device: the page is held and pushes nothing (the later merge is finding 3).
- **Unreadable save, newer `version`, newer `format`, newer cloud save**: held or "update the game"; the stored save is not written over by a newer-format hold.
- **Restoring a copy of the same cat**: the base is forgotten, so counters take the larger side and things are a union. No cloud progress is lost.
- **Undo the last cloud load**: save and key go back together.
- **First sync after a code is typed again**: Load from cloud writes only the device; the base is forgotten and the next sync merges.
- **Change my cat code**: old link answers `denied`; nothing is written there.
- **Start a fresh cat**: the link and cat key come off before the save is replaced.
- **Second player on one device**: the link and sync base keys are per player (`savekeys.js`, `players.js`).
- **Second tab**: a tab that sees the other tab write the save stands down, and `applyMerged` and both push paths honour it.
- **Clock jumps**: whether a push is accepted is decided by revision numbers, not time, and the vanished-save guard reads no clock.
  A clock gone back can replace the local "before cloud load" copy (`keepsFirstPair`). A clock set ahead can make its device's
  date-based fields (streak, race day, monthly hunt month) win a merge; that is local-clock trust by design and was not pursued.
- **Legacy `upsert_save` against a revised row**: the server answers `stale`.

Read but **not reproduced**, so not listed as findings: the two-tab watcher is a lazy chunk, and if it fails to load there is no
stand-down; a page revived from the browser's back-forward cache may not receive `storage` events; `othertab.js` ignores a removal,
so a stale tab can write its old save back after another tab's Start a fresh cat (the device only: the link is gone by then).

## Suggested fix jobs

None needs a save-format or database change, so none is marked OWNER on that ground. Job 1 changes what Start over means for
the cloud copy, so the owner should choose that behaviour first.

fix job: start-over-leaves-the-cloud | Make Start over on a linked device unlink (as Start a fresh cat does), after the owner confirms that is what Start over should mean, so a reset save is never pushed over the cat's cloud copy.

fix job: restore-keeps-cats-apart | Record which cat each kept copy belongs to (in the device-only backup wrapper) and, when restoring another cat's copy, take the cloud link off first, so one cat is never merged into another's row.

fix job: recovery-merge-takes-cloud-choices | Mark on the device that this save was started fresh over a lost one, and let the first merge after it take the cloud's choices (worn cat, outfit, area, den layout, map and word settings).

fix job: base-never-ahead-of-disk | When the save could not be written, do not advance the sync base (or drop it), so the next load merges instead of pushing the older save over the newer cloud copy.

fix job: sync-rechecks-link | Make the catch-up loop stop if the link, the loaded cat or `syncHeld` changed while it was waiting for an answer.
