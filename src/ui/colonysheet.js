// The Colony sheet's drawing (the cats, the pairing area and the swaps), split out of colonypanel.js so it ships in the
// lazy sheet kit (sheetkit.js, see sheetseam.js) instead of start-up. Pure strings, no DOM. The small helpers the home
// screen needs at once (Start, the room title, the pairing words and timer) stay in colonypanel.js.
import { tamingProgress, COLONY_MAX, colonyCap } from '../colony.js';
import { strayBreed } from '../straynames.js';
import { clanNameOf, colonyRankFor } from '../clannames.js';
import { rankWord, rankShown, RANK_KEYS } from '../wordset.js';
import { phrase } from '../clanphrases.js';
import { roleFor } from '../clanroles.js';
import { isTradeableAccessory } from '../progression.js';
import { emptyStateHtml } from './emptystates.js';
import { placeName } from '../edition.js';
import './colonytiles.css';
import { PAW, pawify } from './pawicon.js';
import { escapeHtml } from '../escapehtml.js';
import { PICK_WALKING_NAME } from './walkingname.js';
import { INVITE_CODE_LENGTH, sanitizeInviteCode, pairingErrorLine, tradeErrorLine } from './colonypanel.js';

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
/** @typedef {import('../types/save.js').ColonyCat} ColonyCat */
/** @typedef {import('../types/save.js').TamingProgress} TamingProgress */
/** @typedef {{ accessories: Record<string, { name: string }> }} ItemCatalog */
/** @typedef {{ medicine: unknown, deputy: unknown }} Verdicts */
/** @typedef {{ me?: string, partner: import('../types/save.js').ColonyPartner | null, partnerName: string, feeds: import('../types/save.js').ColonyFeed[] }} KnewCtx */
/** @typedef {KnewCtx & { catalog: ItemCatalog, owned?: string[], edition?: string, verdicts: Verdicts }} CardCtx */

const own = (/** @type {unknown} */ obj, /** @type {string} */ key) => !!obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, key);

// The header line for each sync mode. 'unpaired' and 'needs-name' still work
// locally, so they read like 'local' until Task 9's pairing area says more.
function modeLine(/** @type {string | null | undefined} */ mode, /** @type {string} */ partnerName) {
  switch (mode) {
    case 'paired': return `Shared with ${partnerName} 🐾`;
    case 'not-set-up': return phrase('mycats.notSetUp');
    case 'offline': return phrase('mycats.offline');
    default: return 'Just you for now';
  }
}

function dressSelect(/** @type {ColonyCat} */ cat, /** @type {string[] | undefined} */ owned, /** @type {ItemCatalog} */ catalog, /** @type {string | undefined} */ edition) {
  const accessories = catalog && catalog.accessories;
  /** @type {string[]} */ const ids = [];
  for (const id of Array.isArray(owned) ? owned : []) {
    if (typeof id === 'string' && own(accessories, id) && !ids.includes(id)) ids.push(id);
  }
  // A cat can be wearing something no longer in the list; keep it selectable
  // so the select never silently shows "nothing" for a dressed cat.
  if (typeof cat.wear === 'string' && own(accessories, cat.wear) && !ids.includes(cat.wear)) ids.push(cat.wear);
  const opts = ids.map((id) =>
    `<option value="${escapeHtml(id)}"${cat.wear === id ? ' selected' : ''}>${escapeHtml(accessories[id].name)}</option>`);
  return `<label class="colony-dress">Dress ${escapeHtml(cat.name)}
      <select data-colony-dress="${escapeHtml(cat.name)}" aria-label="Dress ${escapeHtml(cat.name)}">
        <option value=""${cat.wear ? '' : ' selected'}>nothing</option>${opts.join('')}
      </select></label>`;
}

// Who already knew this cat? The head start is the largest `head` on any feed
// for it, so name whoever's feeds carry that value: me, the partner, or both.
function knewLine(/** @type {string} */ catName, /** @type {TamingProgress} */ p, /** @type {KnewCtx} */ { me, partner, partnerName, feeds }) {
  let mine = false;
  let theirs = false;
  for (const f of feeds) {
    if (f.cat !== catName || f.head !== p.headStart) continue;
    if (f.by === me) mine = true;
    else if (partner && f.by === partner.playerId) theirs = true;
  }
  if (mine && theirs) return `You both already knew ${catName} ♥`;
  if (theirs) return `${partnerName} already knew ${catName} ♥`;
  return `You already knew ${catName} ♥`;
}

// The words under a cat's clan name. A TAMED cat shows its den role in place of
// the plain warrior word: the stored verdicts it holds (both, when one cat is
// both), else its derived elder/queen role, else warrior (roleFor's default).
// An UNTAMED cat keeps its rank word (kit/apprentice), because it has no den
// yet; a fed kit (a KIT_NAMES cat) is at least an apprentice (colonyRankFor). Every word is taken by reference from RANK_WORDS; this is a label,
// never a score or a permission. `verdicts` holds only strings or nulls (see
// verdictsOf), and a verdict naming a cat that isn't on this card simply never
// matches, so a stale or hostile one changes nothing.
function descriptorFor(/** @type {ColonyCat} */ cat, /** @type {TamingProgress} */ p, /** @type {Verdicts} */ verdicts) {
  if (!p.tamed) return rankWord(colonyRankFor(cat.name, p));
  const held = [];
  if (verdicts.medicine === cat.name) held.push(rankWord(RANK_KEYS.medicine));
  // A set with no second-in-command shows that rank as another one
  // (rankShown): the stored verdict is then left unread, never removed.
  if (verdicts.deputy === cat.name && rankShown(RANK_KEYS.deputy) === RANK_KEYS.deputy) held.push(rankWord(RANK_KEYS.deputy));
  return held.length ? held.join(' · ') : rankWord(roleFor(cat.name));
}

// The stored verdicts, read defensively: a missing, non-object or malformed
// clanRoles renders as no verdicts and never throws. Own-property reads, so an
// inherited value cannot appear either.
function verdictsOf(/** @type {Record<string, unknown>} */ clanRoles) {
  const read = (/** @type {string} */ key) => (own(clanRoles, key) && typeof clanRoles[key] === 'string' ? clanRoles[key] : null);
  return { medicine: read(RANK_KEYS.medicine), deputy: read(RANK_KEYS.deputy) };
}

// The stray's details, shown in the card a tap on its tile opens (the tile itself shows only four things).
function catCard(/** @type {ColonyCat} */ cat, /** @type {TamingProgress} */ p, /** @type {CardCtx} */ ctx) {
  const { me, partner, partnerName, catalog, owned, edition } = ctx;
  const name = escapeHtml(cat.name);
  // The clan name is a pure display layer over the STORED name, which never
  // changes. clanNameOf passes an unknown non-empty name through verbatim, so a
  // hostile stored name reaches this template by this path too: escape it.
  // The rank is a word, never a level; its text comes by reference from
  // RANK_WORDS so no borrowed vocabulary is typed outside clanwords.js.
  const headline = escapeHtml(clanNameOf(cat.name, p, colonyRankFor(cat.name, p)));
  const rank = ` <span class="colony-rank">${escapeHtml(phrase('colony.rankAfterName', descriptorFor(cat, p, ctx.verdicts)))}</span>`;
  const mine = p.byPlayer.find((b) => b.by === me)?.n ?? 0;
  const theirs = partner ? (p.byPlayer.find((b) => b.by === partner.playerId)?.n ?? 0) : 0;
  const fed = partner ? `you fed ${mine} · ${partnerName} fed ${theirs}` : `you fed ${mine}`;

  // Waiting on whoever hasn't fed it yet: usually the partner, but if only
  // the partner has fed it, it is waiting for me.
  const waitingFor = p.byPlayer.some((b) => b.by === me) ? partnerName : 'you';
  // placeName gives the Neighborhood its Clan Edition name; an unknown area
  // keeps showing its raw id, as before.
  const area = placeName(cat.area, edition, catalog) || cat.area;
  let where;
  if (p.tamed) where = 'lives in your den 🏠';
  else if (p.needsSecondFeeder) where = `shy — waiting for ${waitingFor} 🐾`;
  else where = `in ${area}`;

  const found = cat.finder === me ? 'found by you' : `found by ${partnerName}`;

  // Segments are widths of the one bar: the head start first, then the feeds.
  const need = Math.max(1, p.need);
  const headPct = Math.round((p.headStart / need) * 100);
  const fedPct = Math.round(((p.have - p.headStart) / need) * 100);
  const head = p.headStart > 0 ? `<span class="colony-head" style="width:${headPct}%"></span>` : '';

  const knew = p.headStart > 0 ? `<div class="colony-knew">${escapeHtml(knewLine(cat.name, p, ctx))}</div>` : '';
  // The stored name stays on the card (a cat stays findable by the name it was
  // found under) with the breed beside it. Breed hashes the STORED name: hashing
  // the clan name would change a known cat's coat colour. When the clan name is
  // just the stored name (unknown name passes through), don't print it twice.
  const stored = headline === name ? '' : `${name} `;
  const breed = escapeHtml(typeof cat.name === 'string' ? strayBreed(cat.name) : '');
  const titleLine = `<div class="colony-title">${stored}<span class="colony-breed">${breed}</span></div>`;
  const dress = cat.finder === me ? dressSelect(cat, owned, catalog, edition) : '';

  return `<div class="colony-overlay" data-colony-overlay>
  <div class="card colony-card colony-detail ${p.tamed ? 'selected' : ''}" data-cat="${name}" role="dialog">
    <div class="colony-pic" data-breed="${breed}" aria-hidden="true"></div>
    <div class="card-name">${headline}${rank}</div>
    ${titleLine}
    <div class="colony-bar" role="progressbar" aria-label="${headline}'s trust"
      aria-valuemin="0" aria-valuemax="${p.need}" aria-valuenow="${p.have}">${head}<span class="colony-fed" style="width:${fedPct}%"></span></div>
    <div class="colony-count">${p.have} of ${p.need} feeds${p.tamed ? ' · tamed ✅' : ''}</div>
    ${knew}
    <div class="colony-fedby">${escapeHtml(fed)}</div>
    <div class="colony-where">${pawify(escapeHtml(where))}</div>
    <div class="colony-found">${escapeHtml(found)}</div>
    ${dress}
    <button type="button" class="colony-back" data-colony-close>Back to the cats</button>
    <button type="button" class="colony-close" data-colony-close aria-label="Close">✕</button>
  </div></div>`;
}

// One tile in the grid: the picture, the name, one bar with one label, and a heart once tamed. Nothing else.
/**
 * @param {{ name: string }} cat
 * @param {ReturnType<typeof tamingProgress>} p
 */
function catTile(cat, p) {
  const name = escapeHtml(cat.name);
  const headline = escapeHtml(clanNameOf(cat.name, p, colonyRankFor(cat.name, p)));
  const breed = escapeHtml(typeof cat.name === 'string' ? strayBreed(cat.name) : '');
  const need = Math.max(1, p.need);
  const headPct = Math.round((p.headStart / need) * 100);
  const fedPct = Math.round(((p.have - p.headStart) / need) * 100);
  const head = p.headStart > 0 ? `<span class="colony-head" style="width:${headPct}%"></span>` : '';
  return `<button type="button" class="card colony-tile ${p.tamed ? 'selected' : ''}" data-cat="${name}" data-colony-open="${name}">
    <span class="colony-pic" data-breed="${breed}" aria-hidden="true"></span>
    <span class="card-name">${headline}${p.tamed ? ' <span class="colony-heart" aria-label="tamed">♥</span>' : ''}</span>
    <span class="colony-bar" role="progressbar" aria-label="${headline}'s trust"
      aria-valuemin="0" aria-valuemax="${Number(p.need)}" aria-valuenow="${Number(p.have)}">${head}<span class="colony-fed" style="width:${fedPct}%"></span></span>
    <span class="colony-count">fed ${Number(p.have)} of ${Number(p.need)}</span>
  </button>`;
}

// renderPairingHtml(status, { busy, error, hasPetName, code }) -> HTML string.
// Every name is escaped once, here. `error` is plain text (see pairingErrorLine).
/**
 * @param {PairingStatus | null | undefined} status
 * @param {PairingUi} [opts]
 * @returns {string}
 */
export function renderPairingHtml(status, { busy = false, error = null, hasPetName = true, code = '' } = /** @type {PairingUi} */ ({})) {
  if (!status) return '';
  const mode = status.mode;
  const err = error ? `<p class="colony-pair-error" role="alert">${escapeHtml(error)}</p>` : '';
  const off = busy ? ' disabled' : '';

  if (mode === 'needs-name') {
    return `<div class="colony-pair" data-pair="needs-name">
      <p class="colony-pair-text">${escapeHtml(phrase('mycats.needsName'))}</p>
      <div class="colony-pair-row">
        <button type="button" id="colony-pair-name" class="colony-pair-btn">${escapeHtml(PICK_WALKING_NAME)} →</button>
      </div>
    </div>`;
  }
  if (mode !== 'unpaired') return ''; // local, not-set-up, offline, paired

  const invite = status.invite && typeof status.invite === 'object' ? status.invite : null;
  const joining = status.joining && typeof status.joining === 'object' ? status.joining : null;

  if (invite && invite.joinerPetName) {
    const who = escapeHtml(invite.joinerPetName);
    return `<div class="colony-pair" data-pair="confirm">
      <p class="colony-pair-text"><strong>${who}</strong> ${escapeHtml(phrase('mycats.wantsToShare'))}</p>
      <div class="colony-pair-row">
        <button type="button" id="colony-pair-yes" class="colony-pair-btn"${off}>Yes, share!</button>
        <button type="button" id="colony-pair-no" class="colony-pair-btn secondary"${off}>No</button>
      </div>${err}
    </div>`;
  }
  if (invite) {
    return `<div class="colony-pair" data-pair="inviting">
      <p class="colony-pair-text">Your code: <strong class="colony-pair-code">${escapeHtml(invite.code)}</strong> — read it out to them. It works for 20 minutes.</p>
      <p class="colony-pair-wait">Waiting for them to type it…</p>${err}
    </div>`;
  }
  if (joining) {
    return `<div class="colony-pair" data-pair="joining">
      <p class="colony-pair-wait">Waiting for <strong>${escapeHtml(joining.inviterPetName)}</strong> to say yes…</p>${err}
    </div>`;
  }
  const dis = busy || !hasPetName ? ' disabled' : '';
  return `<div class="colony-pair" data-pair="offer">
    <p class="colony-pair-text">${escapeHtml(phrase('mycats.offer'))}</p>
    <div class="colony-pair-row">
      <button type="button" id="colony-pair-open" class="colony-pair-btn"${dis}>Get a sharing code</button>
    </div>
    <div class="colony-pair-row">
      <label class="colony-pair-label" for="colony-pair-code">Got a code?</label>
      <input type="text" id="colony-pair-code" class="colony-pair-input" maxlength="${INVITE_CODE_LENGTH}"
        autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false"
        placeholder="CODE" value="${escapeHtml(sanitizeInviteCode(code))}" />
      <button type="button" id="colony-pair-join" class="colony-pair-btn"${dis}>Join</button>
    </div>${err}
  </div>`;
}

// renderColonyHtml({ colony, me, members, now, status, owned, catalog }) -> HTML
// string for the Colony panel body. Safe to call with anything; never throws.
// `now` (epoch ms, the caller's Date.now()) is the clock for the shy rule,
// which only waits on a partner who is still playing (colony.tamingProgress).
// `clanRoles` (progression.state.clanRoles) names the medicine cat and the
// deputy; it is optional and read defensively.
// `trades` ({ give, want, confirmId, busy, error }) feeds renderTradesHtml.
// `pairing` ({ busy, error, hasPetName, code }) feeds renderPairingHtml; the
// pairing area sits right under the header so it is never buried under a long
// list of cats. With nothing to show it is still the same empty placeholder.
/**
 * @param {ColonyPanelInput} [input]
 * @returns {string}
 */
export function renderColonyHtml({ colony, me, members = 1, now, status, owned, catalog, pairing, trades, clanRoles, clanName, alliesName, edition, openCat = null } = /** @type {ColonyPanelInput} */ ({})) {
  const cats = /** @type {NonNullable<NonNullable<typeof colony>['cats']>} */ (Array.isArray(colony && colony.cats) ? /** @type {NonNullable<typeof colony>} */ (colony).cats : []);
  // cast: the spread of a possibly-partial colony is read defensively below, so it is treated as a whole one here
  const safeColony = /** @type {import('../types/save.js').Colony} */ ({ ...(colony || {}), cats, feeds: Array.isArray(colony && colony.feeds) ? /** @type {NonNullable<typeof colony>} */ (colony).feeds : [] });
  const partner = colony && colony.partner && typeof colony.partner === 'object' ? colony.partner : null;
  // Kept RAW: every line that names the partner is escaped once, when it is
  // placed into the HTML, so nothing is ever escaped twice or not at all.
  const partnerName = partner && partner.petName ? String(partner.petName) : 'your partner';

  const ctx = { me, partner, partnerName, catalog, owned, edition, feeds: safeColony.feeds, verdicts: verdictsOf(clanRoles) };
  const rows = cats.map((cat) => ({ cat, p: tamingProgress(safeColony, cat.name, { members, now }) }));
  rows.sort((a, b) =>
    // @ts-ignore tamed is a boolean on purpose: the subtraction counts true as 1
    (b.p.tamed - a.p.tamed) || (b.p.have - a.p.have) || (a.cat.name < b.cat.name ? -1 : a.cat.name > b.cat.name ? 1 : 0));

  const mode = status && status.mode;
  const header = `<p class="colony-mode" data-mode="${escapeHtml(mode)}">${pawify(escapeHtml(modeLine(mode, partnerName)))}</p>`;
  const list = rows.length
    ? `<div class="cards colony-cards">${rows.map((r) => catTile(r.cat, r.p)).join('')}</div>`
    : emptyStateHtml('colony');
  // Full at the same cap canFeed uses: 12 alone, 24 as a pair.
  const cap = colonyCap(members);
  const roomTogether = cap < COLONY_MAX ? phrase('mycats.fullRoom', COLONY_MAX) : '';
  const full = cats.length >= cap
    ? `<p class="colony-full">${escapeHtml(phrase('mycats.full', cap))}${escapeHtml(roomTogether)}</p>` : '';

  const pair = renderPairingHtml(status, pairing || {});
  // Swaps live in the Play together sheet now (togethersheet.js), not here. `trades` is still accepted so an old caller does not break.
  void trades;
  const openRow = typeof openCat === 'string' ? rows.find((r) => r.cat.name === openCat) : undefined;
  const card = openRow ? catCard(openRow.cat, openRow.p, ctx) : '';
  // With an allies name (the sibling picked a different clan) the title names both.
  const allies = typeof alliesName === 'string' && alliesName ? ` &amp; ${escapeHtml(alliesName)} · ${phrase('colony.allies')}` : '';
  const title = typeof clanName === 'string' && clanName ? `${escapeHtml(clanName)}${allies}` : '';
  const heading = title ? `<h3 class="colony-banner">${title}</h3>` : '';
  return `${heading}${header}<div id="colony-pairing">${pair}</div>${list}${full}${card}`;
}

const NO_TAKE_BACKS = 'Swaps are forever — no take-backs!';

// An item's display name, or null when the catalog doesn't know it (a hostile
// or newer-version id): such items are never offered or shown.
function itemName(/** @type {ItemCatalog} */ catalog, /** @type {string} */ id) {
  const acc = catalog && catalog.accessories;
  return typeof id === 'string' && own(acc, id) && acc[id] && typeof acc[id].name === 'string' ? acc[id].name : null;
}

function itemSelect(/** @type {string} */ attr, /** @type {string} */ label, /** @type {string[]} */ ids, /** @type {ItemCatalog} */ catalog, /** @type {string | null | undefined} */ chosen, /** @type {string} */ off) {
  const picked = ids.includes(/** @type {string} */ (chosen)) ? chosen : ids[0];
  const opts = ids.map((id) =>
    `<option value="${escapeHtml(id)}"${id === picked ? ' selected' : ''}>${escapeHtml(itemName(catalog, id))}</option>`);
  return `<label class="colony-trade-label">${escapeHtml(label)}
      <select ${attr} aria-label="${escapeHtml(label)}"${off}>${opts.join('')}</select></label>`;
}

// renderTradesHtml({ colony, me, owned, catalog, state }) -> HTML string, or ''
// unless the colony is paired. `state` = { give, want, confirmId, busy, error }.
/**
 * @param {TradesPanelInput} [input]
 * @returns {string}
 */
export function renderTradesHtml({ colony, me, owned, catalog, state } = /** @type {TradesPanelInput} */ ({})) {
  const partner = colony && colony.partner && typeof colony.partner === 'object' ? colony.partner : null;
  if (!partner || !colony || !colony.id) return '';
  const st = state && typeof state === 'object' ? state : {};
  const off = st.busy ? ' disabled' : '';
  const pname = escapeHtml(partner.petName ? String(partner.petName) : 'your partner');
  const mine = new Set(Array.isArray(owned) ? owned : []);
  const err = st.error ? `<p class="colony-trade-error" role="alert">${escapeHtml(st.error)}</p>` : '';
  const open = (Array.isArray(colony.trades) ? colony.trades : []).filter((t) => t && t.status === 'offered'
    && itemName(catalog, t.give) !== null && itemName(catalog, t.want) !== null);
  const sent = open.find((t) => t.from === me && t.to === partner.playerId);
  const got = open.find((t) => t.to === me && t.from === partner.playerId);

  let body = '';

  if (got) {
    const give = escapeHtml(itemName(catalog, got.give));
    const want = escapeHtml(itemName(catalog, got.want));
    const id = escapeHtml(got.id);
    // Swap! is offered only for a swap that makes sense: I still own what they
    // want, I don't already own what they give, and neither is a starter or a visit
    // prize (which can never be traded). Otherwise the child sees why, and can only say no.
    const gname = escapeHtml(itemName(catalog, got.give));
    let block = /** @type {string | null} */ (null);
    if (!isTradeableAccessory(got.give)) block = `${give} can't be swapped`;
    else if (!isTradeableAccessory(got.want)) block = `${want} can't be swapped`;
    else if (mine.has(got.give)) block = `You already have ${gname}`;
    else if (!mine.has(got.want)) block = `You don't have your ${want} any more, so you can't swap.`;
    const have = block === null;
    if (st.confirmId === got.id && have) {
      body += `<div class="colony-trade-offer" data-trade="confirm">
        <p class="colony-trade-text">Swap your <strong>${want}</strong> for ${pname}'s <strong>${give}</strong>?
          <strong>This is forever</strong> — it can't be undone, not by you and not by ${pname}.</p>
        <div class="colony-trade-row">
          <button type="button" class="colony-trade-btn" data-trade-action="confirm" data-trade-id="${id}"${off}>Yes — swap forever</button>
          <button type="button" class="colony-trade-btn secondary" data-trade-action="back"${off}>Not yet</button>
        </div></div>`;
    } else {
      body += `<div class="colony-trade-offer" data-trade="incoming">
        <p class="colony-trade-text">${pname} offers ${give} for your ${want}</p>
        ${have ? '' : `<p class="colony-trade-note">${block}</p>`}
        <div class="colony-trade-row">
          ${have ? `<button type="button" class="colony-trade-btn" data-trade-action="accept" data-trade-id="${id}"${off}>Swap!</button>` : ''}
          <button type="button" class="colony-trade-btn secondary" data-trade-action="decline" data-trade-id="${id}"${off}>No thanks</button>
        </div></div>`;
    }
  }

  if (sent) {
    body += `<div class="colony-trade-offer" data-trade="outgoing">
      <p class="colony-trade-text">You offered ${escapeHtml(itemName(catalog, sent.give))} for ${escapeHtml(itemName(catalog, sent.want))}</p>
      <div class="colony-trade-row">
        <button type="button" class="colony-trade-btn secondary" data-trade-action="cancel" data-trade-id="${escapeHtml(sent.id)}"${off}>Cancel</button>
      </div></div>`;
  } else if (!(got && st.confirmId === got.id)) {
    // Make a swap: my tradeable items for the partner's I don't own. Starters
    // and prizes are never offered, and an id the catalog doesn't know is never listed.
    const ok = (/** @type {string} */ id) => itemName(catalog, id) !== null && isTradeableAccessory(id);
    const giveIds = [...new Set(Array.isArray(owned) ? owned : [])].filter(ok);
    const wanted = Array.isArray(partner.wardrobe) ? partner.wardrobe : [];
    const wantIds = [...new Set(wanted)].filter((id) => ok(id) && !mine.has(id));
    let form;
    if (giveIds.length === 0) form = '<p class="colony-trade-note">Unlock some accessories to trade 🎩</p>';
    else if (wantIds.length === 0) form = `<p class="colony-trade-note">${pname} has nothing you don't already have</p>`;
    else {
      form = `<div class="colony-trade-row">
        ${itemSelect('data-trade-give', 'You give', giveIds, catalog, st.give, off)}
        ${itemSelect('data-trade-want', `${partner.petName ? String(partner.petName) : 'Your partner'} gives`, wantIds, catalog, st.want, off)}
        <button type="button" class="colony-trade-btn" data-trade-action="offer"${off}>Offer swap</button>
      </div>`;
    }
    body += `<div class="colony-trade-make" data-trade="make"><h4>Make a swap</h4>${form}</div>`;
  }

  return `<section class="colony-trades" data-trades>
    <h3>Swap accessories 🔄</h3>${body}
    <p class="colony-trade-forever">${NO_TAKE_BACKS}</p>${err}
  </section>`;
}
