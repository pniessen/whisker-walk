// The world map's picture card, and what the flags learn once it is here (all done, something new). Its own small lazy chunk,
// asked for as the map is first shown (index.js), so the map's own chunk stays under its ceiling. Pure strings but for
// dressStops; every word through the phrase table and every name and number through escapeHtml.
import { escapeHtml } from '../escapehtml.js';
import { phrase } from '../clanphrases.js';
import { CATALOG } from '../progression.js';
import { placeCardFor } from '../ui/placecard.js';
import { withTeaser } from '../ui/placeteaser.js';
import { storyLineOf, storyLineHtml } from '../ui/storylineseam.js';
import { progressMarks } from './model.js';
import { placeStatus } from './life/status.js';
import { flagIcon, flagLabel } from './views.js'; // (views.js also puts words.js into the phrase table)
import './card.css';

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

/** Put what is known now on the flags already drawn (in place, so the focus stays where it is). */
export function dressStops(/** @type {ParentNode} */ stopsEl, /** @type {Model} */ model, /** @type {State} */ state, catalog = CATALOG) {
  // (here, not in the map's own chunk, which is at its ceiling): the place buttons and the list are the map for a screen reader
  stopsEl.parentNode?.querySelector('.wwm-canvas')?.setAttribute('aria-hidden', 'true');
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (stopsEl.querySelectorAll('[data-wwm-stop]'))) {
    const s = model.stops.find((/** @type {Model['stops'][number]} */ x) => x.id === b.getAttribute('data-wwm-stop'));
    if (!s) continue;
    const news = newsOf(state, s, catalog), pin = b.querySelector('.wwm-pin');
    if (pin) pin.textContent = flagIcon(s, news);
    b.setAttribute('aria-label', flagLabel(s, news));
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
  const sid = escapeHtml(id);
  const button = card.action === 'go' ? `<button type="button" class="wwm-go" data-dr-place="${sid}" data-pad-default>${escapeHtml(phrase('wwm.go'))}</button>`
    : card.action === 'open' ? `<button type="button" class="wwm-go wwm-buy" data-dr-place-buy="${sid}" data-pad-default>${escapeHtml(phrase('wwm.open', s.price))}</button>` : '';
  const pic = picture(id), news = newsOf(state, s);
  return `<div class="wwm-card" role="dialog" aria-labelledby="wwm-card-name" data-wwm-card="${sid}">`
    + `<div class="wwm-pic" style="--wwm-flag:${escapeHtml(s.color)}">${pic ? `<img src="${escapeHtml(pic)}" alt="" data-hide-on-error>` : ''}</div>`
    + '<div class="wwm-card-body">'
    + `<h3 id="wwm-card-name">${s.open ? '' : '🔒 '}${escapeHtml(card.name)}</h3>`
    + `<p class="wwm-card-line">${escapeHtml(s.selected && s.open ? phrase('wwm.today') : card.line)}</p>`
    + (news === 'new' ? `<p class="wwm-new"><span aria-hidden="true">✨</span> ${escapeHtml(phrase('wwm.new'))}</p>` : '')
    + (state ? storyLineHtml(storyLineOf(id, state), { cls: 'wm-card-storyline' }) : '') // the same story line as home's
    + marksHtml(state, id, news === 'done') + button + '</div>'
    + `<button type="button" class="wwm-x" data-wwm-close aria-label="${escapeHtml(phrase('wwm.close'))}">✕</button></div>`;
}

const focusOn = (/** @type {Element | null} */ el) => { try { /** @type {HTMLElement | null} */ (el)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ } };

/** The card's button takes the focus, unless the focus is on another part of the page. */
export function focusCardIn(/** @type {Element} */ root) {
  const doc = root.ownerDocument, button = root.querySelector('.wwm-card-slot')?.querySelector('.wwm-go, .wwm-x') ?? null;
  if (!doc?.activeElement || doc.activeElement === doc.body || root.contains(doc.activeElement)) focusOn(button);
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
