// The Colony tab's pure HTML renderer. No DOM, no THREE: it takes plain data
// and returns a string, so it is unit-tested (test/colonypanel.test.js).
// homebase.js reaches for document at module scope and so cannot be imported
// by the suite — the same reason hometabs.js owns the Skills renderer.
//
// The binding rule from the playtests: ONE progress bar per cat. A head start
// from earlier greets is a differently shaded segment INSIDE that bar, never a
// second track. Who fed what is shown in words ("you fed 3 · Robin fed 1"),
// never as points: nothing in this tab is a score.
//
// Every interpolated value goes through escapeHtml. The partner's pet name and
// the colony's cats ultimately come from a cloud payload; colony.js sanitizes
// them, and this renderer escapes them again rather than trusting that.
import { phrase } from '../clanphrases.js';
import { PAW } from './pawicon.js';
import { escapeHtml } from '../escapehtml.js';
import { CODE_ALPHABET } from '../codealphabet.js';


/** @typedef {import('../types/net.js').PairingStatus} PairingStatus */
/** @typedef {import('../types/net.js').PairingUi} PairingUi */
/** @typedef {import('../types/net.js').PairingPollOptions} PairingPollOptions */
/** @typedef {import('../types/net.js').ConfirmClickInput} ConfirmClickInput */
/** @typedef {import('../types/net.js').TradesUi} TradesUi */
/** @typedef {import('../types/net.js').RoomState} RoomState */
/** @typedef {import('../types/net.js').NewsLines} NewsLines */
/** @typedef {import('../types/net.js').ColonyPanelInput} ColonyPanelInput */
/** @typedef {import('../types/net.js').TradesPanelInput} TradesPanelInput */
/** @typedef {import('../types/net.js').PartnerWalkInput} PartnerWalkInput */


// ---- Pairing (Task 9) -------------------------------------------------------
// Pure too: the home base owns the state (busy, error, the half-typed code)
// and the timer; everything it decides or prints comes from here so it can be
// tested without a DOM.

// The characters an invite code can contain (no 0/O, 1/I/L), as the SQL mints.
export const INVITE_ALPHABET = CODE_ALPHABET;
export const INVITE_CODE_LENGTH = 6;
export const PAIRING_POLL_MS = 3000;

// What the code box holds: uppercase, only invite characters, at most 6.
// Spaces and look-alike characters (0, O, 1, I, L) are dropped as typed.
/**
 * @param {unknown} raw
 * @returns {string}
 */
export function sanitizeInviteCode(raw) {
  let out = '';
  for (const ch of String(raw ?? '').toUpperCase()) {
    if (INVITE_ALPHABET.includes(ch)) out += ch;
    if (out.length >= INVITE_CODE_LENGTH) break;
  }
  return out;
}

// Is a pairing waiting on the other person: I have an open code, or I typed
// theirs and await their yes? Only an 'unpaired' status can be pending.
/**
 * @param {PairingStatus | null | undefined} status
 * @returns {boolean}
 */
export function pairingPending(status) {
  return !!status && status.mode === 'unpaired' && !!(status.invite || status.joining);
}

// The poll runs only while a pairing is pending, the Colony tab is showing, the
// home base is on screen and no walk is under way. (Visible already implies no
// walk; the flag is the belt to that braces.)
/**
 * @param {PairingStatus | null | undefined} status
 * @param {PairingPollOptions} [opts]
 * @returns {boolean}
 */
export function shouldPollPairing(status, { tab, visible, inWalk = false } = /** @type {PairingPollOptions} */ ({})) {
  return pairingPending(status) && tab === 'colony' && visible === true && inWalk !== true;
}

// A plain line for each way a pairing step can fail; null when it did not.
/**
 * @param {string} word
 * @returns {string | null}
 */
export function pairingErrorLine(word) {
  switch (word) {
    case 'ok': case 'pending': case 'paired': case 'declined': return null;
    case 'bad-code': return "That code didn't work — check it and try again.";
    case 'already-paired': return phrase('mycats.alreadyPaired');
    case 'taken': return 'Someone else is already using that code.';
    case 'self': return "That's your own code! Give it to them to type in.";
    case 'no-joiner': return 'Nobody is waiting for a yes right now.';
    default: return 'Something went wrong — try again.';
  }
}

// Shown once when a join we typed is gone on a successful sync while we are
// still unpaired: the inviter said No (or the invite was removed).
export const PAIR_DECLINED_LINE = 'They said no — ask them for a new code.';

// theySaidNo(prev, next): did my pending join just vanish without a yes? Both
// are colonySync.status() results. A failed sync (lastError) proves nothing,
// and a 'paired' next is a yes, so only a clean, still-unpaired status with no
// join left counts.
/**
 * @param {PairingStatus | null | undefined} prev
 * @param {PairingStatus | null | undefined} next
 * @returns {boolean}
 */
export function theySaidNo(prev, next) {
  return !!prev && !!next
    && prev.mode === 'unpaired' && !!prev.joining
    && next.mode === 'unpaired' && !next.joining && !next.lastError;
}



// ---- "While you were out" (Task 10) -----------------------------------------
// renderNewsHtml(news, partnerName) -> HTML for the card that overlays the home
// base on open. `news` is colony.colonyNews's { lines, any }: plain text, escaped
// here, one list item each. '' when there is nothing to say. The button id
// (colony-news-ok) is what homebase.js listens for.
/**
 * @param {NewsLines | null | undefined} news
 * @param {string} [partnerName]
 * @returns {string}
 */
export function renderNewsHtml(news, partnerName) {
  const lines = news && Array.isArray(news.lines) ? news.lines.filter((l) => typeof l === 'string' && l) : [];
  if (lines.length === 0) return '';
  const sub = partnerName ? `What's new with you and ${escapeHtml(partnerName)}` : phrase('mycats.newsSub');
  return `<div class="colony-news-card" role="dialog" aria-modal="true" aria-labelledby="colony-news-title">
    <h2 id="colony-news-title">While you were out ${PAW}</h2>
    <p class="colony-news-sub">${sub}</p>
    <ul class="colony-news-list">${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
    <button type="button" id="colony-news-ok" class="colony-news-btn">Let's go!</button>
  </div>`;
}

// ---- Trading (Task 11) -------------------------------------------------------
// A one-for-one accessory swap between the two siblings. The binding rule: a
// completed swap is FINAL — neither side can take it back — so the UI says so
// plainly and the accepting side must click twice: "Swap!" only reveals a
// "Yes — swap forever" button; nothing is answered until that second click.
// homebase.js owns the state (the chosen items, which offer awaits its second
// click, busy, error) and the delegated click handler; every button here
// carries data-trade-action (offer | cancel | accept | decline | confirm |
// back) and, for a specific offer, data-trade-id.

// A plain line for each way a trade step can fail; null when it did not.
/**
 * @param {string} word
 * @returns {string | null}
 */
export function tradeErrorLine(word) {
  switch (word) {
    case 'ok': case 'accepted': case 'declined': case 'cancelled': return null;
    case 'not-owned': return "You don't have that one any more.";
    case 'gone': return "That swap isn't there any more.";
    default: return 'Something went wrong — try again.';
  }
}

// The second click of a swap must be a deliberate one. render() is synchronous,
// so the "Yes — swap forever" button can appear right under the pointer of a
// double-tap on "Swap!": a confirm click is honoured only for the offer whose
// confirm step is showing, not as part of a multi-click (`detail` > 1), and not
// within CONFIRM_DELAY_MS of the step appearing. Fails closed on anything odd.
export const CONFIRM_DELAY_MS = 600;
/**
 * @param {ConfirmClickInput} [click]
 * @returns {boolean}
 */
export function confirmClickAllowed({ confirmId, id, shownAt, now, detail = 1 } = /** @type {ConfirmClickInput} */ ({})) {
  if (!Number.isSafeInteger(id) || confirmId !== id) return false;
  if (typeof shownAt !== 'number' || typeof now !== 'number' || !Number.isFinite(shownAt) || !Number.isFinite(now)) return false;
  if (typeof detail === 'number' && detail > 1) return false;
  return now - shownAt >= CONFIRM_DELAY_MS;
}


// ── Walk together with your partner (Task 12) ──────────────────────────
// `room` is rooms.getState(): null outside a room, else { code, roster,
// isHost, pair, starting }. These three go into homebase.js's hero and its
// 👫 Play together sheet.

function partnerOf(/** @type {{ partner?: unknown } | null | undefined} */ colony) {
  const p = colony && colony.partner;
  return p && typeof p === 'object' ? p : null;
}
const partnerNameOf = (/** @type {{ petName?: unknown } | null} */ partner) => (partner && partner.petName ? String(partner.petName) : 'your partner');

// The home base's Start. In a room every member gets the same button: the
// host's starts everyone, anyone else's asks the host (game/rooms.js), so
// nobody is told to wait. While that ask is out it reads "Starting…" and is
// disabled, so a second press can't send a second ask.
// as: the owned cat's name while a locked cat or a try-on is on show, so
// Start says which cat it really is ("Explore as Tabby 🐾"). The words were
// "Start the walk" until 2026-11-19, a leftover from the first version where a
// person took a cat for a walk; the owner asked for "Explore".
// gettingReady: a place's code is still loading (F6), so Start waits, disabled,
// and says so. "Starting…" in a room still wins over it.
/**
 * @param {RoomState | null | undefined} room
 * @param {{ as?: string | null, gettingReady?: boolean, place?: string | null }} [opts]
 * @returns {string}
 */
export function renderStartButtonHtml(room, { as = null, gettingReady = false, place = null } = /** @type {{ as?: string | null, gettingReady?: boolean, place?: string | null }} */ ({})) {
  const who = typeof as === 'string' && as ? escapeHtml(as) : null;
  const where = typeof place === 'string' && place ? ` ${escapeHtml(place.replace(/^The /, 'the '))}` : ''; // "Explore the Reef 🐾": the place today's walk goes to
  if (gettingReady && !room?.starting) return `<button id="btn-start" class="primary" disabled>${escapeHtml(phrase('start.gettingReady'))}</button>`;
  if (!room) return `<button id="btn-start" class="primary">${who ? `Explore${where} as ${who}` : `Explore${where}`} ${PAW}</button>`;
  if (room.starting) return '<button id="btn-start" class="primary" disabled>Starting…</button>';
  return `<button id="btn-start" class="primary">${who ? `Explore together as ${who}` : 'Explore together'} ${PAW}</button>`;
}

// One button, no code to type: only while paired (status.mode is 'local'
// whenever multiplayer is off) and not already in a room. The quiet outlined
// style, not .primary: the one bright button on home is Start (Explore).
/**
 * @param {PartnerWalkInput} [input]
 * @returns {string}
 */
export function renderPartnerWalkHtml({ status, colony, room } = /** @type {PartnerWalkInput} */ ({})) {
  const partner = partnerOf(colony);
  if (!status || status.mode !== 'paired' || !partner || room) return '';
  return `<button id="wt-pair-walk">${PAW} Explore with ${escapeHtml(partnerNameOf(partner))}</button>`;
}

// The room panel's heading. A pair room's code is the colony id, which is
// never shown: it reads as who you're walking with instead.
/**
 * @param {RoomState | null | undefined} room
 * @param {any} colony
 * @returns {string}
 */
export function renderRoomTitleHtml(room, colony) {
  if (room && room.pair) return `Exploring with ${escapeHtml(partnerNameOf(partnerOf(colony)))}`;
  return `Room ${escapeHtml(room && room.code)} — share this code!`;
}
