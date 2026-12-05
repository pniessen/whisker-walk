// The builder's live stats card and the cat picker's stars (spec 8 and 13 step 4). A lazy chunk
// (src/catstats/liveload.js): the home screen's start-up carries only the door to it.
//
// Stars follow the profile (spec 16.1), so a made cat's can sit below what her breed gives her in play. floorNotes
// says so in words, asking the same functions the walk asks (effects.js), so a card never undersells the cat.
import { escapeHtml } from '../escapehtml.js';
import { pawify } from '../ui/pawicon.js';
import { presetFor } from '../customcats.js';
import { statsCardModel, tipHtml } from './card.js';
import { effectStars, paceFor, isBrave, dryPaws, revealRange, BRAVE_AT } from './effects.js';
import { paceOf } from './profiles.js';
import { STAT_IDS, STAR_MAX } from './stats.js';
import { STAT_NAMES, CARD_WORDS } from './words.js';
import './live.css';

/** @typedef {import('./held.js').MadeCat} MadeCat */
/** @typedef {import('./card.js').StatsCardModel} StatsCardModel */
/** @typedef {{ catStats?: Record<string, { grow?: Record<string, number>, skills?: string[] }>, customCats?: unknown }} Save */

export const LIVE_WORDS = Object.freeze({
  legs: '💨 Her legs are quicker than her Speed stars show.',
  brave: '🦁 Dogs don’t scare her already.',
  braveDry: '🦁 Dogs and puddles don’t bother her already.',
  nose: '👃 Her nose finds things further off than her Senses stars show.',
  pick: 'Pick a cat',
  walking: 'Walking now',
  mine: 'Your cat',
  /** @param {number} price @returns {string} */
  locked: (price) => `🔒 ${price} 🐾`,
  /** @param {number} price @returns {string} */
  lockedAria: (price) => `Locked, ${price} paw points`,
});

const EPS = 1e-6;
const NEW_ID = 'new-cat'; // a cat not made yet: no record, so no growth
const nameOf = (/** @type {string} */ id) => STAT_NAMES[/** @type {keyof typeof STAT_NAMES} */ (id)];

/** What a made cat does in play beyond what her stars show. @param {Save} state @param {MadeCat} cat @param {StatsCardModel} m @returns {string[]} */
export function floorNotes(state, cat, m) {
  const breed = presetFor(cat.personality);
  const eff = effectStars({ catStats: state?.catStats, customCats: [cat] }, cat.id, breed);
  const shown = Object.fromEntries(m.stats.map((s) => [s.id, s.stars]));
  const notes = [];
  if (paceFor(breed, eff) > paceOf(shown.speed) + EPS) notes.push(LIVE_WORDS.legs);
  if (shown.courage < BRAVE_AT - EPS && isBrave(breed, eff)) notes.push(dryPaws(breed, eff) ? LIVE_WORDS.braveDry : LIVE_WORDS.brave);
  if (revealRange(breed, eff) > revealRange(undefined, eff) + EPS) notes.push(LIVE_WORDS.nose);
  return notes;
}

const starsText = (/** @type {number} */ whole) => '★'.repeat(whole) + '☆'.repeat(STAR_MAX - whole);

/** @param {string[]} notes @returns {string} */
const notesHtml = (notes) => notes.map((n) => `<span class="cs-note">${escapeHtml(n)}</span>`).join('');

const starsLabel = (/** @type {StatsCardModel['stats'][number]} */ s) => CARD_WORDS.starsAria(nameOf(s.id), Math.round(s.stars * 10) / 10);

// What makes a builder cell its own keyboard stop, read out with its stars and what the stat does. A picker row's
// cells are not (they sit inside the row's button: the legend above the rows is the keyboard's way to the words).
/** @param {StatsCardModel['stats'][number]} s @returns {string} */
const stopAttrs = (s) => ` tabindex="0" role="img" aria-label="${escapeHtml(starsLabel(s))}" aria-describedby="cs-tip-build-${escapeHtml(s.id)}"`;

// The six stats, each with its name, whole stars and the bar toward the next, and what it does for a pointer.
/** @param {StatsCardModel} m @param {boolean} [stops] @returns {string} */
function sixHtml(m, stops = false) {
  return `<span class="cs-six">${m.stats.map((s) => `<span class="cs-cell"${stops ? stopAttrs(s) : ''} data-stat="${escapeHtml(s.id)}">`
    + `<span class="cs-name">${escapeHtml(nameOf(s.id))}</span>`
    + `<span class="cs-stars">${escapeHtml(starsText(s.whole))}</span>`
    + `<span class="cs-bar"><i style="width:${escapeHtml(String(Math.round(s.part * 100)))}%"></i></span>${tipHtml(s.id, stops ? `cs-tip-build-${s.id}` : '')}</span>`).join('')}</span>`;
}

// The picker's six words, each a keyboard stop that says what the stat does (hidden where there is no hover).
/** @returns {string} */
const legendHtml = () => `<div class="cs-legend">${STAT_IDS.map((s) => `<span class="cs-key" tabindex="0" aria-describedby="cs-tip-pick-${escapeHtml(s)}">`
  + `${escapeHtml(nameOf(s))}${tipHtml(s, `cs-tip-pick-${s}`)}</span>`).join('')}</div>`;

/** @param {StatsCardModel} m @returns {string} */
const sixText = (m) => m.stats.map(starsLabel).join(', ');

/** @typedef {{ id?: string | null, draft: { personality: string, look: object } }} Draft */

// The cat being built: her starting profile from the draft's personality and look, plus (when she is being
// changed) the growth already on her record.
/** @param {Save} state @param {Draft} builder @returns {{ m: StatsCardModel, notes: string[], label: string } | null} */
function draftCard(state, builder) {
  const cat = { id: builder.id ?? NEW_ID, personality: builder.draft.personality, look: builder.draft.look };
  const m = statsCardModel(state, cat.id, [cat]);
  if (!m) return null;
  const notes = floorNotes(state, cat, m);
  return { m, notes, label: [`${CARD_WORDS.label}: ${sixText(m)}`, ...notes].join('. ') };
}

/** @param {Save} state @param {Draft} builder @returns {string} */
export function builderStatsHtml(state, builder) {
  const c = draftCard(state, builder);
  if (!c) return '';
  return `<div class="cs-live" role="group" aria-label="${escapeHtml(c.label)}">`
    + `${sixHtml(c.m, true)}<span class="cs-note" aria-hidden="true">${escapeHtml(c.notes.join('\n'))}</span></div>`;
}

// The size slider changes the draft without a render: the card on the page is brought up to date in place.
/** @param {Element} card @param {Save} state @param {Draft} builder @returns {void} */
export function patchBuilderStats(card, state, builder) {
  const c = draftCard(state, builder);
  if (!c) return;
  card.setAttribute('aria-label', c.label);
  for (const s of c.m.stats) {
    const cell = card.querySelector(`[data-stat="${s.id}"]`);
    cell?.setAttribute?.('aria-label', starsLabel(s));
    const stars = cell?.querySelector('.cs-stars');
    const bar = /** @type {HTMLElement | null | undefined} */ (cell?.querySelector('.cs-bar i'));
    if (stars) stars.textContent = starsText(s.whole);
    if (bar) bar.style.width = `${Math.round(s.part * 100)}%`;
  }
  const note = card.querySelector('.cs-note');
  if (note) note.textContent = c.notes.join('\n');
}

// Under the home screen's card, for a made cat: the same lines the builder showed.
/** @param {Save} state @param {string} id @returns {string} */
export function heroNotesHtml(state, id) {
  const cats = Array.isArray(state?.customCats) ? /** @type {MadeCat[]} */ (state.customCats) : [];
  const cat = cats.find((c) => c.id === id);
  const m = cat ? statsCardModel(state, id, cats) : null;
  const notes = cat && m ? floorNotes(state, cat, m) : [];
  return notes.length ? `<div class="cs-notes">${notesHtml(notes)}</div>` : '';
}

/** @param {string} attr @param {string} id @param {string} face @param {string} name @param {string} status @param {string} cls @param {boolean} pressed @param {StatsCardModel} m @param {string[]} notes @param {string} [spoken] the status in words, when its picture says it @returns {string} */
function rowHtml(attr, id, face, name, status, cls, pressed, m, notes, spoken = status) {
  const label = [name, spoken, sixText(m), ...notes].filter(Boolean).join('. ');
  return `<button class="cs-row ${escapeHtml(cls)}" ${escapeHtml(attr)}="${escapeHtml(id)}" aria-pressed="${escapeHtml(String(pressed))}" aria-label="${escapeHtml(label)}">`
    + `<span class="cs-face" aria-hidden="true">${face}</span>`
    + `<span class="cs-body" aria-hidden="true"><span class="cs-who"><b>${escapeHtml(name)}</b>${status ? `<small>${pawify(escapeHtml(status))}</small>` : ''}</span>`
    + `${sixHtml(m)}${notesHtml(notes)}</span></button>`;
}

const imgHtml = (/** @type {string} */ url) => `<img src="${escapeHtml(url)}" alt="">`;

// The picker's page: every cat in the strip, in its order (hers, then the locked ones), each with her six stars.
// `model` is buildDressingModel's; a tap on a row is a tap on that cat's portrait. Done is the way out.
/** @param {Save} state @param {{ cats: { id: string, name: string, owned: boolean, price: number, selected: boolean }[], mine: { id: string, name: string, selected: boolean, key: string, coatHex: string }[] }} model @param {{ cats?: Record<string, string>, mine?: Record<string, string> } | null | undefined} thumbs @returns {string} */
export function pickerHtml(state, model, thumbs) {
  const cats = Array.isArray(state?.customCats) ? /** @type {MadeCat[]} */ (state.customCats) : [];
  const preset = (/** @type {typeof model.cats[number]} */ c) => {
    const m = statsCardModel(state, c.id);
    if (!m) return '';
    const pic = thumbs?.cats?.[c.id];
    const status = c.selected ? LIVE_WORDS.walking : c.owned ? '' : LIVE_WORDS.locked(c.price);
    return rowHtml('data-dr-cat', c.id, pic ? imgHtml(pic) : '', c.name, status, `${c.selected ? 'sel' : ''} ${c.owned ? '' : 'locked'}`, c.selected, m, [], c.owned ? status : LIVE_WORDS.lockedAria(c.price));
  };
  const made = (/** @type {typeof model.mine[number]} */ c) => {
    const cat = cats.find((x) => x.id === c.id);
    const m = statsCardModel(state, c.id, cats);
    if (!cat || !m) return '';
    const pic = thumbs?.mine?.[c.key];
    const face = pic ? imgHtml(pic) : `<span class="dr-mine-dot" style="--sw:${escapeHtml(c.coatHex)}">${escapeHtml(c.name.charAt(0))}</span>`;
    return rowHtml('data-dr-mine', c.id, face, c.name, c.selected ? LIVE_WORDS.walking : LIVE_WORDS.mine, c.selected ? 'sel' : '', c.selected, m, floorNotes(state, cat, m));
  };
  return `<div class="dr dr-choosing" id="dr"><section class="cs-pick" aria-label="${escapeHtml(LIVE_WORDS.pick)}">`
    + `<div class="cs-pick-head"><h2>${escapeHtml(LIVE_WORDS.pick)}</h2><button class="dr-done" data-dr-choose-done>Done ✓</button></div>`
    + `${legendHtml()}<div class="cs-list">${model.cats.filter((c) => c.owned).map(preset).join('')}${model.mine.map(made).join('')}`
    + `${model.cats.filter((c) => !c.owned).map(preset).join('')}</div></section></div>`;
}
