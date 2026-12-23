// The world map's picture card, and what the flags learn once it is here (all done, something new). Its own small lazy chunk,
// asked for as the map is first shown (index.js), so the map's own chunk stays under its ceiling. Pure strings but for
// dressStops; every word through the phrase table and every name and number through escapeHtml.
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { note } from '../diagnostics.js';
import { CARD_LINES } from './cardwords.js';
import { CATALOG } from '../progression.js';
import { placeCardFor } from '../ui/placecard.js';
import { withTeaser } from '../ui/placeteaser.js';
import { storyLineOf, storyLineHtml } from '../ui/storylineseam.js';
import { progressMarks } from './model.js';
import { placeStatus } from './life/status.js';
import { flagIcon, flagLabel, stopHtml } from './views.js'; // (views.js also puts words.js into the phrase table)
import { padTag } from '../tvseam.js';
import './card.css';

addPhrases(CARD_LINES);

// Every place's job rows (placeStatus counts them for the flags' "done" mark) come in a lazy file of their own, so a new place adds nothing here:
// the map (index.js) takes this chunk as ready, and draws the flags, once they are in (a fetch that fails leaves the counts at zero, as no jobs).
// (a promise, not a top-level await: the bundler pulls a chunk with one into start-up). A chunk that does not come is noted in the diagnostics and the flags stay as no-jobs; it still resolves.
export const rowsReady = import('../jobs/allrows.js').then((m) => m.loadAllRows(), (err) => { note('area', err); });

// The flags' manners (names.js: her cat in view, a phone's names) are a lazy chunk of their own, asked for from here because
// the map's own chunk is at its ceiling and this one is not. Until it arrives the flags stay plain; then they are laid again.
let manners = /** @type {typeof import('./names.js') | null} */ (null);
let last = /** @type {Parameters<typeof import('./names.js').arrange> | null} */ (null);
import('./names.js').then((m) => { manners = m; if (last) m.arrange(...last); }, () => {});
/** names.js's arrange, for flags index.js has just positioned. */
export function arrange(/** @type {Parameters<typeof import('./names.js').arrange>} */ ...args) {
  last = args;
  manners?.arrange(...args);
}

/** @typedef {ReturnType<typeof import('./model.js').walkMapModel>} Model */
/** @typedef {import('../types/save.js').State} State */

/**
 * What a place's flag and card say besides open or shut: 'done' (its story told and its jobs done), 'new' (the next one to
 * open, or an open one she has not walked), or ''.
 * @param {import('../types/save.js').State} state @param {{ id: string, open: boolean, next?: boolean }} stop
 */
export function newsOf(state, stop, catalog = CATALOG) {
  if (!Object.hasOwn(catalog.areas, stop.id)) return '';
  if (stop.next) return 'new';
  if (!stop.open) return '';
  const status = placeStatus(state, catalog, stop);
  if (status.complete) return 'done';
  return status.walked ? '' : 'new';
}

// ---- the locked-place look trial (?maplocks=next or hidden). It lives in this chunk so the map's own stays under its ceiling:
// until this has arrived the flags are today's.

/** ?maplocks=hidden: a shut place shows (pin and gate) only while the cat is within this many world units of it. */
export const LOCK_NEAR = 40;

/** Is this shut place shown with maplocks=hidden: near (x, z), or its flag (`keep`) has the focus, which hiding would drop. */
const shownNow = (/** @type {Model['stops'][number]} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ keep) => !s.open && (s.id === keep || Math.hypot(s.x - x, s.z - z) <= LOCK_NEAR);

/** The shut places drawn now: all of them, except with maplocks=hidden, where only those near (x, z) and `keep`. An open place is never in this set. */
export function shownLocks(/** @type {Model} */ model, locks = 'all', x = 0, z = 0, keep = '') {
  const shut = model.stops.filter((s) => !s.open);
  return new Set((locks === 'hidden' ? shut.filter((s) => shownNow(s, x, z, keep)) : shut).map((s) => s.id));
}

const drawn = /** @type {WeakMap<ParentNode, boolean[]>} */ (new WeakMap()); // per place, whether a map's flags were last drawn with it shown (shut, and near or focused)

/** The place whose flag has the focus, or ''. */
const focusedStop = (/** @type {Document | undefined} */ doc) => /** @type {Element | null | undefined} */ (doc?.activeElement)?.closest?.('[data-wwm-stop]')?.getAttribute('data-wwm-stop') ?? '';
let kept = ''; // the focused place while keepFocus draws (the old flag is gone by the time the new ones are chosen)

/** ?maplocks=hidden: has the cat's walking, or the focus leaving a far flag, changed which shut places show since these flags were drawn? */
export function locksMoved(/** @type {ParentNode} */ stopsEl, /** @type {Model} */ model, /** @type {{ x: number, z: number }} */ at, /** @type {Document | undefined} */ doc = undefined) {
  const was = drawn.get(stopsEl); // (place by place, so a frame with nothing moved allocates nothing)
  if (!was || was.length !== model.stops.length) return true;
  const keep = focusedStop(doc);
  for (let i = 0; i < was.length; i++) if (shownNow(model.stops[i], at.x, at.z, keep) !== was[i]) return true;
  return false;
}

/**
 * A place's flag in a look: 'all' is today's; 'next' names only the next shut place (the others show "Locked"; their label keeps the
 * name); 'hidden' draws a shut place not in `shown` as nothing (the list still has it).
 */
export function lockedStopHtml(/** @type {Model['stops'][number]} */ s, locks = 'all', shown = /** @type {Set<string> | null} */ (null)) {
  if (!s.open && locks === 'hidden' && shown && !shown.has(s.id)) return '';
  return stopHtml(s, !s.open && locks === 'next' && !s.upNext ? phrase('wwm.locked') : s.name);
}

/** Draw the flags again in a trial look, for the cat at `at`; hidden also leaves out the gates of far shut places. */
function lockFlags(/** @type {Element} */ stopsEl, /** @type {Model} */ model, /** @type {string} */ locks, /** @type {{ x: number, z: number }} */ at, /** @type {{ showGatesOf(ids: Set<string>): void } | null} */ scene) {
  const shown = shownLocks(model, locks, at.x, at.z, kept);
  const flagsHtml = model.stops.map((s) => lockedStopHtml(s, locks, shown)).join('');
  stopsEl.innerHTML = flagsHtml;
  drawn.set(stopsEl, model.stops.map((s) => shown.has(s.id)));
  if (locks === 'hidden') scene?.showGatesOf(shown);
}

/** Draw the flags again (`draw`) and put the focus back on the place's flag that had it; the focusin handler lets that one pass without walking the cat. */
export function keepFocus(/** @type {HTMLElement} */ stopsEl, /** @type {Document} */ doc, /** @type {() => void} */ draw) {
  const was = doc.activeElement, id = focusedStop(doc);
  kept = id;
  try { draw(); } finally { kept = ''; }
  if (!id || doc.activeElement === was) return; // (no flag had it, or the flags were only dressed in place)
  const hush = (/** @type {Event} */ ev) => ev.stopPropagation(); // (input.js listens on the root: it never hears this focus)
  stopsEl.addEventListener('focusin', hush);
  try {
    const flag = /** @type {HTMLElement | null} */ (stopsEl.querySelector(`[data-wwm-stop="${CSS.escape(id)}"]`));
    if (flag) { flag.style.visibility = 'visible'; flag.focus?.({ preventScroll: true }); } // (a new flag is hidden until placed, and a hidden one takes no focus)
  } catch { /* a nicety */ }
  stopsEl.removeEventListener('focusin', hush);
}

/** Put what is known now on the flags already drawn (in place, so the focus stays where it is). */
export function dressStops(/** @type {Element} */ stopsEl, /** @type {Model} */ model, /** @type {State} */ state, catalog = CATALOG, locks = 'all', at = { x: 0, z: 0 }, scene = /** @type {Parameters<typeof lockFlags>[4]} */ (null)) {
  // (here, not in the map's own chunk, which is at its ceiling): the place buttons and the list are the map for a screen reader
  stopsEl.parentNode?.querySelector('.wwm-canvas')?.setAttribute('aria-hidden', 'true');
  if (locks === 'next' || locks === 'hidden') lockFlags(stopsEl, model, locks, at, scene);
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (stopsEl.querySelectorAll('[data-wwm-stop]'))) {
    const s = model.stops.find((/** @type {Model['stops'][number]} */ x) => x.id === b.getAttribute('data-wwm-stop'));
    if (!s) continue;
    const news = newsOf(state, s, catalog), pin = b.querySelector('.wwm-pin');
    const can = !s.open && !!s.canOpen; // she can pay for it now: an open padlock and a glow (names.css), not a locked place
    b.classList?.toggle('can', can); b.classList?.toggle('wwm-new', news === 'new'); // (wwm-new: not yet visited, told apart from her last place on a pad, padmap.css)
    if (pin) pin.textContent = can && !s.next ? '🔓' : flagIcon(s, news);
    b.setAttribute('aria-label', can ? `${flagLabel(s, news)}. ${phrase('wwm.canopen')}` : flagLabel(s, news));
  }
}

function marksHtml(/** @type {State} */ state, /** @type {string} */ id, /** @type {boolean} */ complete) {
  const card = withTeaser({ id }, state);
  const m = progressMarks(state, id, /** @type {{ story?: { finished?: boolean } }} */ (card).story ?? null);
  const items = [];
  if (complete) items.push(`<li class="done"><span aria-hidden="true">✓</span> ${escapeHtml(phrase('wwm.alldone'))}</li>`);
  if (m.story) items.push(`<li class="${m.story === 'done' ? 'done' : 'some'}"><span aria-hidden="true">📖</span> ${escapeHtml(phrase('wwm.story'))}: ${escapeHtml(phrase(m.story === 'done' ? 'wwm.story.done' : 'wwm.story.begun'))}</li>`);
  items.push(`<li class="${m.jobs ? 'done' : ''}"><span aria-hidden="true">🛠️</span> ${escapeHtml(phrase('wwm.jobs'))}: ${Number(m.jobs)}</li>`);
  if (m.finds !== null) items.push(`<li class="${m.finds ? 'done' : ''}"><span aria-hidden="true">✨</span> ${escapeHtml(phrase('wwm.finds'))}: ${Number(m.finds)}</li>`);
  items.push(`<li><span aria-hidden="true">🐾</span> ${escapeHtml(phrase('wwm.walks', m.walks))}</li>`);
  return `<ul class="wwm-marks">${items.join('')}</ul>`;
}

/**
 * The picture card of a place: its picture on top, name, line, progress marks and its one button. Go is today's own place
 * button (data-dr-place) and Open its buy button (data-dr-place-buy), so a pick goes through the same code as Change place
 * always has. A place behind a gate has no button but Open (when she can pay).
 */
export function cardHtml(/** @type {Model} */ model, /** @type {State} */ state, /** @type {string} */ id, picture = (/** @type {string} */ _id) => '') {
  const s = model.stops.find((/** @type {Model['stops'][number]} */ x) => x.id === id);
  const card = s ? placeCardFor(model.wm, id, state?.points) : null;
  if (!s || !card) return '';
  const sid = escapeHtml(id), key = `<kbd aria-hidden="true">E</kbd>${padTag('⟦confirm⟧')}`; // (what to press: the key on a laptop, card.css, or the pad's button on a TV)
  const button = card.action === 'go' ? `<button type="button" class="wwm-go" data-dr-place="${sid}" data-pad-default>${escapeHtml(phrase('wwm.go'))}${key}</button>`
    : card.action === 'open' ? `<button type="button" class="wwm-go wwm-buy" data-dr-place-buy="${sid}" data-pad-default>${escapeHtml(phrase('wwm.open', s.price))}${key}</button>` : '';
  const pic = picture(id), news = newsOf(state, s);
  return `<div class="wwm-card" role="dialog" aria-labelledby="wwm-card-name" data-wwm-card="${sid}">`
    + `<div class="wwm-pic" style="--wwm-flag:${escapeHtml(s.color)}">${pic ? `<img src="${escapeHtml(pic)}" alt="" data-hide-on-error>` : ''}</div>`
    + '<div class="wwm-card-body">'
    + `<h3 id="wwm-card-name">${s.open ? '' : s.canOpen ? '🔓 ' : '🔒 '}${escapeHtml(card.name)}</h3>`
    + `<p class="wwm-card-line">${escapeHtml(s.selected && s.open ? phrase('wwm.today') : card.line)}</p>`
    + (news === 'new' ? `<p class="wwm-new"><span aria-hidden="true">✨</span> ${escapeHtml(phrase('wwm.new'))}</p>` : '')
    + (state ? storyLineHtml(storyLineOf(id, state), { cls: 'wm-card-storyline' }) : '') // the same story line as home's
    + marksHtml(state, id, news === 'done') + button + '</div>'
    + `<button type="button" class="wwm-x" data-wwm-close aria-label="${escapeHtml(phrase('wwm.close'))}">✕</button></div>`;
}

const focusOn = (/** @type {Element | null} */ el) => { try { /** @type {HTMLElement | null} */ (el)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ } };

/** E presses the open card's button, as it does everything in a walk, wherever the focus is (but not while typing, nor from a held key). */
export function cardKey(/** @type {KeyboardEvent} */ ev) {
  if (ev.key.toLowerCase() !== 'e' || ev.repeat || ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return false;
  const at = /** @type {Element | null} */ (ev.target);
  if (at?.closest?.('input, textarea, select, [contenteditable], [role="dialog"]:not(.wwm-card)')) return false;
  const button = /** @type {HTMLElement | null} */ (/** @type {Document | undefined} */ (globalThis.document)?.querySelector?.('.wwm-card .wwm-go'));
  if (!button) return false;
  ev.preventDefault();
  button.click();
  return true;
}
globalThis.document?.addEventListener?.('keydown', cardKey); // (once, with this chunk; with no card up it does nothing)

const onPad = (/** @type {Document | null | undefined} */ doc) => !!doc?.body?.classList?.contains?.('pad-focus');

/** A pad's press on the place whose card is already up (its flag keeps the focus after a hop): that is "go there", so press the card's button. */
export function padGo(/** @type {Element} */ root) {
  const button = onPad(root.ownerDocument) ? /** @type {HTMLElement | null} */ (root.querySelector('.wwm-card .wwm-go')) : null;
  button?.click();
  return !!button;
}

/**
 * The card's button takes the focus, unless the focus is on another part of the page. With a pad it always does: she was walked here
 * with the stick, so the ring may still be on the sheet's Back button, and the press meant for "Go here" went back home.
 */
export function focusCardIn(/** @type {Element} */ root) {
  const doc = root.ownerDocument, button = root.querySelector('.wwm-card-slot')?.querySelector('.wwm-go, .wwm-x') ?? null;
  if (!doc?.activeElement || doc.activeElement === doc.body || root.contains(doc.activeElement) || onPad(doc)) focusOn(button);
}

/**
 * Asked before a card is shut. With the focus inside it, what to run once it is gone: the place's own button takes the focus
 * back (the bar's first button if that place is gone), marked so landing there does not walk her to it again (input.js).
 */
export function returnFocus(/** @type {Element} */ root, /** @type {string} */ id) {
  const active = root.ownerDocument?.activeElement;
  if (!active || !root.querySelector('.wwm-card-slot')?.contains(active)) return;
  return () => {
    const el = root.querySelector('[data-wwm-stop="' + CSS.escape(id) + '"]') ?? root.querySelector('.wwm-bar button');
    el?.setAttribute('data-quiet', '');
    focusOn(el);
    el?.removeAttribute('data-quiet');
  };
}
