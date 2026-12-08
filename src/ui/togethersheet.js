// The Play together sheet's drawing (rooms, the friend name box, the friend code) and the Colony sheet's friends lists:
// lazy, in the sheet kit (src/ui/sheetkit.js). Each function takes what it reads from homebase.js as one object, so the
// words and the markup are exactly what they were there.
import { escapeHtml } from '../game/util.js';
import { validPetName } from '../net.js';
import { candidateStarNames } from '../clannames.js';
import { renderStarNamePicker } from './hometabs.js';
import { renderPartnerWalkHtml, renderRoomTitleHtml } from './colonypanel.js';
import { rosterChipHtml } from './roomui.js';
import { emptyStateHtml } from './emptystates.js';
import { PAW } from './pawicon.js';
import { tvState, tvHooks } from '../tvseam.js';
import { WALKING_NAME, WALKING_NAME_HELP, WALKING_NAME_SAFETY, offeredWalkingName, walkingNameIntro } from './walkingname.js';

/** @type {Record<string, string>} */
const LEVEL_ICON = { best: '💕', friend: '♥', met: '♡' };
/** @typedef {{ state: Parameters<typeof offeredWalkingName>[0] & { petName?: string, colony?: unknown, friends: Record<string, { greets: number, breed: string }> }, friendLevel(name: string): string }} TogetherProgression */
/** @typedef {{ petNameError?: string | null }} NameErrorCtx */
/** @typedef {{ cloud?: { available?: boolean, myId: string } | null, progression: TogetherProgression, friendCodeBusy?: boolean, friendCodeError?: string | null, friendCodeSuccess?: string | null, friendCodeCandidate?: { petName: string, breed: string } | null }} FriendCodeCtx */
/** @typedef {NameErrorCtx & FriendCodeCtx & { rooms?: { available?: boolean, getState(): (Parameters<typeof rosterChipHtml>[1] & { roster: Parameters<typeof rosterChipHtml>[0][] }) | null } | null, nearby?: { available?: boolean, advertising(): boolean } | null, colonySync?: { status(): NonNullable<Parameters<typeof renderPartnerWalkHtml>[0]>['status'] | null } | null, joinOpen?: boolean, joinCodeDraft?: string, joinError?: string | null, editingName?: boolean, myId: string, roomCats(roster: Parameters<typeof rosterChipHtml>[0][]): Parameters<typeof rosterChipHtml>[0][], nearbyRowsHtml(): string, nameNeeded: string, getIsTouch(): boolean }} WalkTogetherCtx */


/** @param {WalkTogetherCtx} c */
export function renderWalkTogetherHtml(c) {
    const { rooms, nearby, progression, colonySync, cloud, joinOpen, joinCodeDraft, joinError, editingName, myId, roomCats, nearbyRowsHtml } = c;
    if (!rooms || !rooms.available) {
      return `<div class="tag">multiplayer not configured</div>`;
    }
    const st = rooms.getState();
    const colony = progression.state.colony;
    if (st) {
      return `
        <div class="wt-room">
          <div class="wt-room-code">${renderRoomTitleHtml(st, colony)}</div>
          <div class="wt-roster">
            ${st.roster.length
              ? roomCats(st.roster).map((p) => rosterChipHtml(p, st, myId)).join('')
              : '<span class="tag">waiting for friends…</span>'}
          </div>
          ${nearby?.available && nearby.advertising() ? '<div class="tag wt-nearby-on">Nearby cats can join with one tap</div>' : ''}
          <button id="wt-leave">Leave room</button>
        </div>`;
    }
    const name = progression.state.petName ?? '';
    // a joiner with no valid pet name can never build a profile row (their
    // own recordGreet calls are denied server-side), so their greets would
    // silently fail — Join is gated the same as Host, not just Host. Both
    // stay tappable: with no name a tap leads to the name box (needName).
    const hasValidPetName = validPetName(name);
    // Paired siblings get their own room with nothing to type (Task 12).
    const pairWalk = renderPartnerWalkHtml({ status: colonySync ? colonySync.status() : null, colony, room: st });
    // Menu review #8, from the top. Play now: the two big choices (quiet, side
    // by side; pink is only on Start), the room-code box once Join a room is
    // tapped, the rooms found nearby, the walk with her sibling. Friends: her
    // friend name (the box until one is saved, then one row with a pencil),
    // the star names (Clan Edition), her friend code.
    return `
      <h3 class="wt-heading">Play now</h3>
      <div class="wt-choices">
        <button id="wt-host" class="wt-choice">Start a room</button>
        <button id="wt-join-open" class="wt-choice" aria-expanded="${joinOpen ? 'true' : 'false'}">Join a room</button>
      </div>
      ${joinOpen ? `<div class="wt-actions">
        <div class="code-field">
          <label class="code-label" for="wt-join-code">Room code</label>
          <div class="wt-join-row">
            <input type="text" id="wt-join-code" maxlength="12" placeholder="CODE" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Room code" class="wt-code-input wt-room-code-input" value="${escapeHtml(joinCodeDraft)}" />
            <button id="wt-join">Join</button>
          </div>
        </div>
      </div>` : ''}
      ${joinError ? `<div class="tag error wt-join-error">${escapeHtml(joinError)}</div>` : ''}
      ${nearby?.available ? `<div id="wt-nearby" class="wt-nearby">${nearbyRowsHtml()}</div>` : ''}
      ${pairWalk && hasValidPetName ? `<div class="wt-pair">${pairWalk}</div>` : ''}
      <h3 class="wt-heading">Friends</h3>
      ${hasValidPetName && !editingName ? renderSavedName(name, c) : renderNameBox(name, hasValidPetName, c)}
      ${renderStarNamePicker(candidateStarNames(myId), name)}
      ${cloud && cloud.available ? renderFriendCodeHtml(c) : ''}`;
}

// Her friend name, saved: one quiet row, and the ✏️ opens the box again.
/** @param {string} name @param {NameErrorCtx} ctx */
function renderSavedName(name, { petNameError }) {
    return `
      <div class="wt-name-row">
        <span class="wt-name-saved">${escapeHtml(WALKING_NAME)}: <strong>${escapeHtml(name)}</strong></span>
        <button type="button" id="wt-name-edit" class="wt-name-edit" aria-label="Change your friend name">✏️</button>
      </div>
      ${petNameError ? `<div class="tag error">${escapeHtml(petNameError)}</div>` : ''}`;
}

// The name box. The line above it names it until a name is saved; after
// that (the pencil reopened it) its label does.
/** @param {string} name @param {boolean} hasValidPetName @param {NameErrorCtx & { progression: TogetherProgression, nameNeeded: string, getIsTouch(): boolean }} ctx */
function renderNameBox(name, hasValidPetName, { progression, nameNeeded, getIsTouch, petNameError }) {
    // Walking a cat she made and named, with no friend name yet: that name
    // is offered as a button. A tap saves it; nothing saves it for her.
    const offered = offeredWalkingName(progression.state);
    return `
      ${hasValidPetName ? '' : `<p class="wt-first${nameNeeded ? ' wt-name-needed' : ''}">${escapeHtml(walkingNameIntro(nameNeeded, { touch: !!getIsTouch() }))}</p>`}
      <div class="wt-petname">
        ${hasValidPetName ? `<label class="wt-name-label" for="wt-petname-input">${escapeHtml(WALKING_NAME)}</label>` : ''}
        ${tvState.on && typeof tvHooks.picker === 'function' ? `<button type="button" id="wt-petname-open" class="wt-name-open">${escapeHtml(name || tvState.padLine?.('pad.picker.empty') || '')} ✏️</button>` : ''}
        <input type="text" id="wt-petname-input" maxlength="16" placeholder="Type a name" aria-label="${escapeHtml(WALKING_NAME)}" value="${escapeHtml(name)}" />
        <button id="wt-petname-save">Save</button>
        ${offered ? `<button type="button" id="wt-petname-use" class="wt-name-use">Use “${escapeHtml(offered)}”</button>` : ''}
        <div class="tag wt-name-hint">${escapeHtml(WALKING_NAME_HELP)} ${escapeHtml(WALKING_NAME_SAFETY)}</div>
        ${petNameError ? `<div class="tag error">${escapeHtml(petNameError)}</div>` : ''}
      </div>`;
}

/** @param {FriendCodeCtx} ctx */
export function renderFriendCodeHtml({ cloud, progression, friendCodeBusy, friendCodeError, friendCodeSuccess, friendCodeCandidate }) {
    const code = `CAT-${/** @type {{ myId: string }} */ (cloud).myId.slice(0, 8).toUpperCase()}`;
    // Gated the same as Host/Join above: addFriendByCode's recordGreet call
    // validates the CALLER's own profile row, which only exists once a
    // valid pet name has been set — without one, "Add a friend by code"
    // would always fail server-side, so disable it up front rather than
    // let the player hit that error blind.
    const hasValidPetName = validPetName(progression.state.petName ?? '');
    return `
      <div class="friend-code-block">
        <div class="tag">Your friend code: <strong>${escapeHtml(code)}</strong></div>
        <p class="tag friend-code-share">Only share it with people you know.</p>
        <div class="code-field">
          <label class="code-label" for="friend-code-input">Friend code</label>
          <div class="wt-join-row">
            <input type="text" id="friend-code-input" maxlength="20" placeholder="CAT-XXXXXXXX" class="wt-code-input sync-code-input" ${hasValidPetName ? '' : 'disabled'} />
            <button id="friend-code-add" ${friendCodeBusy || !hasValidPetName ? 'disabled' : ''}>Add a friend by code</button>
          </div>
        </div>
        ${!hasValidPetName ? '<div class="tag">Pick your friend name above to add friends by code.</div>' : ''}
        ${friendCodeError ? `<div class="tag error">${escapeHtml(friendCodeError)}</div>` : ''}
        ${friendCodeSuccess ? `<div class="tag on">${escapeHtml(friendCodeSuccess)}</div>` : ''}
        ${friendCodeCandidate ? `
          <div class="friend-code-confirm">
            <div class="tag">Add <strong>${escapeHtml(friendCodeCandidate.petName)}</strong>
              (${escapeHtml(friendCodeCandidate.breed)}) as a friend?</div>
            <div class="sync-actions">
              <button id="friend-code-confirm" class="primary" ${friendCodeBusy ? 'disabled' : ''}>Add friend</button>
              <button id="friend-code-cancel" ${friendCodeBusy ? 'disabled' : ''}>Cancel</button>
            </div>
          </div>` : ''}
      </div>`;
}

/** @param {{ cloud?: { available?: boolean } | null, playerPetsShown?: 'failed' | { roster: string, hidden: string } | null }} ctx */
export function renderPlayerPetsHtml({ cloud, playerPetsShown }) {
    if (!cloud || !cloud.available || playerPetsShown === 'failed') return '';
    return `
      <div id="player-pets-section" class="player-pets">
        <h3>Player pets</h3>
        ${playerPetsShown ? playerPetsShown.roster : '<div id="player-pets-roster" class="tag">loading…</div>'}
        <div id="player-pets-hidden">${playerPetsShown ? playerPetsShown.hidden : ''}</div>
      </div>`;
}

/** @param {{ progression: TogetherProgression }} ctx */
export function renderStrayFriendsHtml({ progression }) {
    const s = progression.state;
    const entries = Object.entries(s.friends);
    return `<h3>Stray cats</h3>
      <div class="friends-list">
        ${entries.length
          ? entries
              .sort(([, a], [, b]) => b.greets - a.greets)
              .map(([name, f]) => `<div class="friend-row">
                <span class="friend-icon">${LEVEL_ICON[progression.friendLevel(name)] ?? '♡'}</span>
                <span class="friend-name">${escapeHtml(name)}</span> — ${escapeHtml(f.breed)}, ${f.greets} greets
              </div>`).join('')
          : emptyStateHtml('friends')}
      </div>`;
}
