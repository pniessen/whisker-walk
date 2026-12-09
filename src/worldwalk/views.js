// The world map's HTML: a place's name over the picture, the bar, the picture card and the list. Pure strings (no DOM), every word
// through the phrase table and every name and number through escapeHtml, so a test can read what a child would be offered.
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { placeCardFor } from '../ui/placecard.js';
import { storyLineOf, storyLineHtml } from '../ui/storylineseam.js';
import { withTeaser } from '../ui/placeteaser.js';
import { LINES } from './words.js';
import { progressMarks } from './model.js';

addPhrases(LINES);

/** A place's name button, over the picture (positioned by the controller). Colour is never the only cue: a lock, a paw, a sparkle. */
export function stopHtml(/** @type {import('./model.js').WalkStop} */ s) {
  const shut = !s.open;
  const icon = shut ? '🔒' : s.selected ? '🐾' : s.next ? '✨' : '';
  const label = shut ? `${s.name}. ${phrase('wwm.locked')}` : s.selected ? `${s.name}. ${phrase('wwm.today')}` : s.name;
  return `<button type="button" class="wwm-stop${shut ? ' shut' : ''}${s.selected ? ' here' : ''}${s.next ? ' next' : ''}" data-wwm-stop="${escapeHtml(s.id)}" aria-label="${escapeHtml(label)}">`
    + `<span class="wwm-pin" aria-hidden="true">${icon}</span><span class="wwm-name" aria-hidden="true">${escapeHtml(s.name)}</span></button>`;
}

/** The bar under the map: the list, the whole map (close up when zoomed out), and "back to cat" while the view is moved off her. */
export function barHtml(/** @type {{ listOpen?: boolean, whole?: boolean, hasScene?: boolean, back?: boolean, listFirst?: boolean }} */ { listOpen, whole, hasScene, back = false, listFirst = false }) {
  const mapWord = listFirst && listOpen && hasScene; // the list-first trial: while the list is up, the same button is the way to the map
  return `<button type="button" class="wwm-btn" data-wwm-list aria-expanded="${!!listOpen}">${mapWord ? '🗺️' : '🗒️'} ${escapeHtml(phrase(mapWord ? 'wwm.map' : 'wwm.list'))}</button>`
    + (hasScene ? `<button type="button" class="wwm-btn" data-wwm-whole aria-pressed="${!!whole}">${whole ? '🐾' : '🔭'} ${escapeHtml(phrase(whole ? 'wwm.near' : 'wwm.whole'))}</button>` : '')
    + (hasScene && back ? `<button type="button" class="wwm-btn" data-wwm-back>🐈 ${escapeHtml(phrase('wwm.back'))}</button>` : '');
}

function marksHtml(/** @type {import('../types/save.js').State | null | undefined} */ state, /** @type {string} */ id) {
  const card = withTeaser({ id }, state);
  const m = progressMarks(state, id, /** @type {{ story?: { finished?: boolean } }} */ (card).story ?? null);
  const items = [];
  if (m.story) items.push(`<li class="${m.story === 'done' ? 'done' : 'some'}"><span aria-hidden="true">📖</span> ${escapeHtml(phrase('wwm.story'))}: ${escapeHtml(phrase(m.story === 'done' ? 'wwm.story.done' : 'wwm.story.begun'))}</li>`);
  items.push(`<li class="${m.jobs ? 'done' : ''}"><span aria-hidden="true">🛠️</span> ${escapeHtml(phrase('wwm.jobs'))}: ${Number(m.jobs)}</li>`);
  if (m.finds !== null) items.push(`<li class="${m.finds ? 'done' : ''}"><span aria-hidden="true">✨</span> ${escapeHtml(phrase('wwm.finds'))}: ${Number(m.finds)}</li>`);
  items.push(`<li><span aria-hidden="true">🐾</span> ${escapeHtml(phrase('wwm.walks', m.walks))}</li>`);
  return `<ul class="wwm-marks">${items.join('')}</ul>`;
}

/**
 * The picture card of a place: its picture, name, line, progress marks and its one button. Go is today's own place button
 * (data-dr-place) and Open its buy button (data-dr-place-buy), so a pick goes through the same code as Change place always has.
 * A place behind a gate has no button but Open (when she can pay).
 */
export function cardHtml(/** @type {import('./model.js').WalkModel} */ model, /** @type {import('../types/save.js').State | null | undefined} */ state, /** @type {string} */ id, picture = (/** @type {string} */ _id) => '') {
  const s = model.stops.find((x) => x.id === id);
  const card = s ? placeCardFor(model.wm, id, state?.points) : null;
  if (!s || !card) return '';
  const sid = escapeHtml(id);
  const button = card.action === 'go' ? `<button type="button" class="wwm-go" data-dr-place="${sid}" data-pad-default>${escapeHtml(phrase('wwm.go'))}</button>`
    : card.action === 'open' ? `<button type="button" class="wwm-go wwm-buy" data-dr-place-buy="${sid}" data-pad-default>${escapeHtml(phrase('wwm.open', s.price))}</button>` : '';
  const pic = picture(id);
  return `<div class="wwm-card" role="dialog" aria-labelledby="wwm-card-name" data-wwm-card="${sid}">`
    + `<div class="wwm-pic">${pic ? `<img src="${escapeHtml(pic)}" alt="" data-hide-on-error>` : ''}<span class="wwm-pic-tint" style="background:${escapeHtml(s.color)}"></span></div>`
    + '<div class="wwm-card-body">'
    + `<h3 id="wwm-card-name">${s.open ? '' : '🔒 '}${escapeHtml(card.name)}</h3>`
    + `<p class="wwm-card-line">${escapeHtml(s.selected && s.open ? phrase('wwm.today') : card.line)}</p>`
    + (state ? storyLineHtml(storyLineOf(id, state), { cls: 'wm-card-storyline' }) : '') // the same story line as home's
    + marksHtml(state, id) + button + '</div>'
    + `<button type="button" class="wwm-x" data-wwm-close aria-label="${escapeHtml(phrase('wwm.close'))}">✕</button></div>`;
}

/**
 * Every place, to tap straight in: a place she can walk starts it (Go), a shut one shows its card. List-first (?maplist=first): the
 * place she stands at is the first row and a big button above the rows goes straight back to it (the same data-dr-place button).
 */
export function listHtml(/** @type {import('./model.js').WalkModel} */ model, { first = false } = {}) {
  const hereStop = first ? model.stops.find((s) => s.selected && s.open) : undefined;
  const stops = hereStop ? [hereStop, ...model.stops.filter((s) => s !== hereStop)] : model.stops;
  const rows = stops.map((s) => {
    const sid = escapeHtml(s.id);
    const here = s.selected && s.open;
    const line = s.open ? (here ? phrase('wwm.today') : '') : (s.mapLine || s.line || phrase('wwm.locked'));
    return `<li><button type="button" class="wwm-row${s.open ? '' : ' shut'}${here ? ' here' : ''}" ${s.open ? 'data-dr-place' : 'data-wwm-show'}="${sid}"><span class="wwm-row-pin" aria-hidden="true">${s.open ? (here ? '🐾' : '▸') : '🔒'}</span>`
      + `<span class="wwm-row-name">${escapeHtml(s.name)}</span>${line ? `<small>${escapeHtml(line)}</small>` : ''}</button></li>`;
  });
  const last = hereStop ? `<button type="button" class="wwm-lastplace" data-dr-place="${escapeHtml(hereStop.id)}">🐾 ${escapeHtml(phrase('wwm.lastplace'))}: ${escapeHtml(hereStop.name)}</button>` : '';
  return `<div class="wwm-list" role="dialog" aria-labelledby="wwm-list-title"><div class="wwm-list-head"><h3 id="wwm-list-title">${escapeHtml(phrase('wwm.list.title'))}</h3>`
    + `<button type="button" class="wwm-x" data-wwm-list-close aria-label="${escapeHtml(phrase('wwm.list.back'))}">✕</button></div>${last}<ul>${rows.join('')}</ul></div>`;
}
