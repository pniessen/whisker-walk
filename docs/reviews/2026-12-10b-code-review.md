# Code review: the merges to `main` since 2026-12-10 03:25 UTC

17 first-parent merges, from #763 (`8e4b78232`) to #723 (`d71ccd5a1`), merge trains opened up. It starts where the late
2026-12-09 review (#766, merges up to `04f9aebfb`) stopped, and its findings are not repeated here. Line numbers are at `5d6289d26`
(the three merges after it touch none of the lines cited).

Behaviour was read with comments stripped (`src/` of each merge compared as parsed code), so type-only steps were checked for real
code changes only. The test diets were checked by counting removed and added `it`/`expect` calls in each train (both counts went up, no
`skip` or `only` was added); their assertions were not compared one by one. No baseline was raised in the range. The findings come from
reading the code; none was reproduced in a browser or against a server. Nothing is fixed in this pull request.

Severity: **high** breaks play for many players; **medium** a player can get stuck or loses something;
**low** rare, behind a trial switch, or a cost with no visible effect.

| # | PR | Severity | In one line |
|---|---|---|---|
| 1 | #696 save-code-secret | medium (needs two devices and "Change my cat code") | The first device can be locked out of its own online profile for good. |
| 2 | #694 (train #770) | low | With storage nearly full a catch-up is refused, and Sync now says "Synced ✓". |
| 3 | #708 (train #805) | low (`?maplocks=hidden`) | Keyboard focus on a map flag is lost when a shut place comes into view. |
| 4 | #685 (train #763) | low | A new object every frame on the Rooftops while the cat carries the bell. |

## #723, Kwanzaa design

None (a design and its mock-up tools; no `src/` change).

## #724, save format log note

None (one line in `docs/save-format.md`).

## #721, a straight-up ride leap keeps the cat's facing

None.

## #805, merge train: #708, #719, #718

1. **Low, behind `?maplocks=hidden`** (#708). `src/worldwalk/card.js:66` replaces every flag button (`stopsEl.innerHTML = ...`), and
   `src/worldwalk/index.js:76` does that from the frame loop each time the set of near shut places changes. *Input:* put the keyboard
   focus on a flag and walk (arrow keys) until a shut place crosses the 40-unit line: the focused button is destroyed and the focus
   falls to the page. `input.focused` is put back only on `attach`.

Noted by #708 itself, not new: `stop.next` in `src/worldwalk/model.js` never matches, so the gold pin and the gem cue never show.

#719 (the Fair's helter-skelter chute) and #718 (gait and idle allocations): none.

## #673, cat `pose()` split

None.

## #595, Moon beauty pass (Star Hill cairns, shades, dust)

None.

## #696, save codes share the cat, not the player secret

1. **Medium.** `src/game/cloudsync.js:394` (`changeCode`) assumes the device that holds the row secret as its own is also the cat the
   save names. After this merge those can be two devices. `rotate_cat_code` (`supabase/migrations/0005_cat_login_v11_step2_codes.sql:82`
   and `:93`) moves only the profile named by `payload.cat.id`, which is whichever device pushed last
   (`src/game/cloudpayload.js:40`), and a load no longer adopts a key (`:65`). This affects rows made before this merge, where the
   first device (A) has player secret = row secret, and only once the owner's step 2 migration is live.
   - *Input 1:* A uses "Save to cloud" (old build). Tablet B loads the code (new build) and syncs, so `payload.cat.id` is B. A then
     taps **Change my cat code**: `before.secret === link.secret`, so A's player secret becomes the new one, but the server updates
     no profile of A's (B's secret does not match). A's profile still has the old secret, which A has just dropped.
   - *Input 2:* A pushed last and the code is changed on B. The server moves A's profile to the new secret. A types the new code:
     it gets it as the link secret only. Before this merge the load adopted it and A recovered.
   - *Effect on A:* the server refuses its profile pushes, friend greets, colony calls and **delete online data**, with no way
     back from the app. In input 1, anyone who had the old code can also still act as A.
2. Not a code bug, and already said in the PR: `docs/PRIVACY.md` (lines 87, 106 and 166) still says that loading
   a cat takes its key. That wording is the owner's to change.

## #394, noImplicitAny step 12 (`src/jobs/`)

None (the few new guards only add `?.` or a null check).

## #714, noImplicitAny step 85

None.

## #711, noImplicitAny step 84

None.

## #712, Woods fireflies hold still with reduced motion

None.

## #713, walk-around map: list first and "Back to the last place"

None.

## #775, merge train: #706, #583, #710, #709, #707

None.

## #772, merge train: #703, #702, #700, #699, #705, #611

None. (#705 now reuses the job cues' points; the callers checked either copy them or are told each frame.)

## #770, merge train: #693, #695, #694, #698, #697

1. **Low** (#694). `src/progpayload.js:159` now refuses a merge when the `merge` backup cannot be written. `mergeIn` then answers
   `'deferred'`, the word for "in a walk, merge later", and `src/game/cloudsync.js:373` shows **"Synced ✓"** for it. *Input:* a
   linked device whose storage has room to replace the save but not to hold a second copy of it, then Sync now: nothing is merged,
   every later catch-up does the same, and nothing says so.

#693, #695, #697 and #698: none.

## #768, merge train: #686, #689, #688, #692, #691, #690

None (type steps with no code change, designs and a review).

## #763, merge train: #572, #615, #659, #674, #685, #684

1. **Low** (#685). `src/placestory/roofs/index.js:340` calls `cuesOn()` every frame while the cat carries the bell, and `cuesOn()`
   builds a `new URLSearchParams` on each call (`src/cues.js:12`). *Input:* the magpie story, from taking the bell to hanging it,
   without `?cues=1`. #705 removed the same cost from the job cues.

#572, #615, #659, #674 and #684: none.

## Fix briefs

**`catlogin-rotate-keeps-owner`** (finding #696). Files: `src/game/cloudsync.js` (`changeCode`), `src/game/cloudpayload.js`,
`src/catkey.js`, `test/catkey.test.js`; a server change (a new file in `supabase/migrations/` and `test/supabase-schema.test.js`) only
if the client cannot do it, and that needs the owner. Done: with a fake server that behaves as `rotate_cat_code` does, two devices on
one pre-2026-12-09 row can change the code from either one, whichever pushed last, and afterwards each device's player secret still
matches its own profile row (profile push and delete online data answer `ok`). The code holder's access to the first device's profile
ends, or the app says plainly that it has not. If this needs the profile's secret rotated on the server (the split RPC that #696's
description proposes), stop and ask the owner before touching the live project. Do this before anyone with two devices changes a code.

**`catchup-full-storage-line`** (finding #694). Files: `src/game/catsync.js`, `src/game/cloudsync.js`, `test/catsync.test.js`. Done: a
merge refused because the device cannot write answers with its own word (not `'deferred'`), and Sync now says that this device could
not store it. The "no copy, no merge" rule stays. A test with a storage that rejects the backup key checks the message and that the
save is unchanged.

**`maplocks-keep-focus`** (finding #708). Files: `src/worldwalk/card.js`, `test/worldwalk.views.test.js`. Done: when the flags are
redrawn, a focused flag keeps the focus (or the buttons are kept and only shown or hidden). A test focuses a flag, moves the cat
across `LOCK_NEAR` and checks `document.activeElement`. `?maplocks=all` output stays unchanged.

**`rooftops-loft-mark-alloc`** (finding #685). Files: `src/placestory/roofs/index.js`. Done: `cuesOn()` is read once when the story
starts and the frame loop uses that value; the Rooftops contract tests stay green.
