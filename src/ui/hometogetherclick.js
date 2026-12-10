// The home screen's Play together, friend-code, name and Colony clicks: the middle group (split out of src/ui/homebaseclick.js).
import { validPetName, goodNewPetName, safeRemoteName, safeRemoteBreed } from '../net.js';
import { joinTypedRoom } from './roomui.js';
import { WALKING_NAME_RULE, offeredWalkingName } from './walkingname.js';
import { note } from '../diagnostics.js';
import { tvHooks } from '../tvseam.js';
import { CONTINUE } from './homeclicksig.js';

// Friend codes (Task 4): a code is just "CAT-" + the first 8 hex chars of
// a playerId (the first hyphen-free chunk of the underlying UUID) —
// normalizing strips a leading "CAT-" (any case), trims, and lowercases so
// it matches the lowercase hex `player_id` column that findByFriendCode's
// `like`-prefix query runs against (Postgres `like` is case-sensitive).
/** @param {unknown} input */
function normalizeFriendCode(/** @type {unknown} */ input) {
  return String(input ?? '').trim().replace(/^cat-/i, '').toLowerCase();
}
const FRIEND_CODE_RE = /^[0-9a-f]{6,32}$/;

export function createTogetherClicks(/** @type {import('../types/ui-home.js').HomeHandlerCtx} */ ctx) {
  const { progression, rooms, cloud, nearby, met, S, root, playerPetNames, loadPlayerPets, confirmCard, needName, joinNearby, render, back } = ctx;

  /** @param {import('../types/domevent.js').TargetEvent<PointerEvent>} e */
  function clickTogether(e) {
    const starPick = e.target.dataset?.topName;
    if (starPick !== undefined) {
      if (goodNewPetName(starPick)) {
        progression.setPetName(starPick);
        S.petNameError = null;
        S.editingName = false;
      } else {
        S.petNameError = WALKING_NAME_RULE;
      }
      render();
      return;
    }
    // "Use {her cat's name}": the offer is worked out again from the save,
    // never read back from the page.
    if (e.target.id === 'wt-petname-use') {
      const offer = offeredWalkingName(progression.state);
      if (offer) {
        progression.setPetName(offer);
        S.petNameError = null;
      }
      render();
      return;
    }
    // TV mode: the walking name is typed with the letter picker (same rule as Save).
    if (e.target.id === 'wt-petname-open') {
      Promise.resolve(tvHooks.picker?.({ initial: root.querySelector('#wt-petname-input')?.value ?? '', valid: goodNewPetName, titleId: 'pad.picker.title.walker' }))
        .catch(() => null)
        .then((picked) => {
          if (picked != null && goodNewPetName(picked)) {
            progression.setPetName(picked);
            S.petNameError = null;
            S.editingName = false;
          }
          render();
        });
      return;
    }
    if (e.target.id === 'wt-petname-save') {
      const input = root.querySelector('#wt-petname-input');
      const name = (input?.value ?? '').trim();
      if (goodNewPetName(name)) {
        progression.setPetName(name);
        S.petNameError = null;
        S.editingName = false;
      } else {
        S.petNameError = validPetName(name) ? 'Please pick a different name.' : WALKING_NAME_RULE;
      }
      render();
      return;
    }
    // The ✏️ on her saved friend name: the box again, her name in it.
    if (e.target.id === 'wt-name-edit') {
      S.editingName = true;
      S.petNameError = null;
      render();
      try { root.querySelector('#wt-petname-input')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
      return;
    }
    // Join a room: the room-code box opens under the two choices, and she is
    // put in it. With no name yet its Join leads to the name box (below). A
    // second tap closes it again; what she typed is kept for this visit.
    if (e.target.id === 'wt-join-open') {
      if (S.joinOpen) {
        const typed = root.querySelector('#wt-join-code')?.value;
        if (typeof typed === 'string') S.joinCodeDraft = typed.slice(0, 12);
        S.joinOpen = false;
        S.joinError = null; // the line was about the closed box
        render();
        return;
      }
      S.joinOpen = true;
      render();
      try { root.querySelector('#wt-join-code')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
      return;
    }
    // Host or Join with no cat name yet: say so above the name box and go
    // there, as a nearby Join does, instead of a dead button.
    if ((e.target.id === 'wt-host' || e.target.id === 'wt-join') && !validPetName(progression.state.petName ?? '')) {
      if (e.target.id === 'wt-join') {
        const typed = root.querySelector('#wt-join-code')?.value; // kept for when she has a name
        if (typeof typed === 'string') S.joinCodeDraft = typed.slice(0, 12);
      }
      needName();
      return;
    }
    if (e.target.id === 'wt-host') {
      return (async () => {
        nearby?.noteOptIn(); // hosting is what makes this device findable nearby
        S.joinError = null;
        e.target.disabled = true;
        const res = await rooms.host();
        if (!res.ok) S.joinError = 'Could not host a room — try again.';
        render();
        return;
      })();
    }
    if (e.target.id === 'wt-join') {
      return (async () => {
        const input = root.querySelector('#wt-join-code');
        if (typeof input?.value === 'string') S.joinCodeDraft = input.value.slice(0, 12);
        e.target.disabled = true;
        const out = await joinTypedRoom(rooms, input?.value ?? '');
        S.joinError = out.error;
        if (out.ok) S.joinCodeDraft = '';
        render();
        return;
      })();
    }
    // A room found nearby: its row's Join.
    const nearbyCode = e.target.dataset?.nearbyCode;
    if (nearbyCode !== undefined && nearby?.available) {
      return (async () => {
        await joinNearby(nearbyCode, e.target);
        return;
      })();
    }
    if (e.target.id === 'wt-pair-walk') {
      return (async () => {
        S.joinError = null;
        e.target.disabled = true;
        const res = await rooms.walkWithPartner();
        if (!res.ok) S.joinError = 'Could not start exploring together — try again.';
        render();
        return;
      })();
    }
    if (e.target.dataset?.kickId !== undefined) { // the host's Send away on a cat's chip (ui/roomui.js)
      return (async () => {
        e.target.disabled = true;
        if (!(await rooms.kick(e.target.dataset.kickId)).ok) S.joinError = 'Could not send that cat away — try again.';
        render(); return;
      })();
    }
    if (e.target.id === 'wt-leave') {
      return (async () => {
        await rooms.leave();
        render();
        return;
      })();
    }
    if (e.target.dataset.action === 'hide-player') {
      // Unilateral-friendship mitigation (Task 3, final fix wave): stop
      // showing this visitor in the roster (and, on future walks, as a
      // ghost) on THIS device — see src/blocklist.js for why this can't be
      // a server-side fix. Asks first; Show again undoes it. Re-fetches +
      // re-filters the roster rather than just removing the DOM row, so the
      // "No player pets yet…" empty state appears correctly if this was the
      // last one.
      const id = e.target.dataset.playerId;
      const name = playerPetNames.get(/** @type {string} */ (id)) ?? 'this cat';
      const q = String(id).replace(/["\\]/g, '');
      confirmCard.ask({
        text: `Hide ${name}?`,
        note: 'You won’t see their cat any more.',
        yes: 'Yes, hide',
        returnFocus: () => root.querySelector(`[data-action="hide-player"][data-player-id="${q}"]`)?.focus?.({ preventScroll: true }),
        onYes: () => {
          cloud.blockPlayer?.(id);
          loadPlayerPets();
        },
      });
      return;
    }
    if (e.target.dataset.action === 'unhide-player') {
      cloud.unblockPlayer?.(e.target.dataset.playerId);
      loadPlayerPets();
      return;
    }
    if (e.target.id === 'friend-code-add') {
      return (async () => {
        const input = root.querySelector('#friend-code-input');
        const prefix = normalizeFriendCode(input?.value ?? '');
        S.friendCodeError = null;
        S.friendCodeCandidate = null;
        S.friendCodeSuccess = null;
        if (!FRIEND_CODE_RE.test(prefix)) {
          S.friendCodeError = 'Enter a valid friend code, e.g. CAT-3FA85F64.';
          render();
          return;
        }
        S.friendCodeBusy = true;
        render();
        try {
          const rows = await cloud.findByFriendCode(prefix);
          const self = rows.some((/** @type {{ player_id: string }} */ r) => r.player_id === cloud.myId);
          const match = rows.find((/** @type {{ player_id: string }} */ r) => r.player_id !== cloud.myId);
          if (match) {
            S.friendCodeCandidate = { playerId: match.player_id, petName: safeRemoteName(match.pet_name), breed: safeRemoteBreed(match.breed) };
          } else {
            S.friendCodeError = self ? "That's your own code!" : 'No player found with that code.';
          }
        } catch (err) {
          note('cloud', err);
          S.friendCodeError = 'Could not look up that code — try again.';
        }
        S.friendCodeBusy = false;
        render();
        return;
      })();
    }
    if (e.target.id === 'friend-code-confirm') {
      return (async () => {
        S.friendCodeBusy = true;
        render();
        try {
          const result = await cloud.addFriendByCode(/** @type {import('../types/domevent.js').FriendCodeCandidate} */ (S.friendCodeCandidate).playerId);
          // 'already': a friendship row for this pair already exists (any
          // greets > 0) — addFriendByCode deliberately skipped recordGreet
          // rather than re-sending it, so repeated add clicks on the same
          // code can't farm greets. 'failed': recordGreet was denied (-1) —
          // almost always because the CALLER's own profile row doesn't exist
          // yet, even though the UI gates this section on a valid pet name
          // (the push could still have failed, e.g. offline). 'self'/anything
          // else: no-op, shouldn't be reachable since the UI already excludes
          // your own code above.
          // A friend added by code is one this child chose: she shows in Player pets.
          if (result?.status === 'already' || result?.status === 'added') met().add(/** @type {import('../types/domevent.js').FriendCodeCandidate} */ (S.friendCodeCandidate).playerId);
          if (result?.status === 'already') {
            S.friendCodeSuccess = `You're already friends with ${/** @type {import('../types/domevent.js').FriendCodeCandidate} */ (S.friendCodeCandidate).petName}!`;
            S.friendCodeError = null;
          } else if (result?.status === 'added') {
            S.friendCodeSuccess = `Added ${/** @type {import('../types/domevent.js').FriendCodeCandidate} */ (S.friendCodeCandidate).petName} as a friend!`;
            S.friendCodeError = null;
          } else if (result?.status === 'failed') {
            S.friendCodeSuccess = null;
            S.friendCodeError = "Couldn't add friend — pick your friend name first";
          } else {
            S.friendCodeSuccess = null;
            S.friendCodeError = null;
          }
          S.friendCodeCandidate = null;
        } catch (err) {
          S.friendCodeSuccess = null;
          note('cloud', err);
          S.friendCodeError = 'Could not add that friend — try again.';
        }
        S.friendCodeBusy = false;
        render();
        return;
      })();
    }
    if (e.target.id === 'friend-code-cancel') {
      S.friendCodeCandidate = null;
      render();
      return;
    }
    return CONTINUE;
  }

  return { clickTogether };
}
