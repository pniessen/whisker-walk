// Help choosing, on the pick card ("Time to pick a home!"). A lazy chunk: homebase.js loads it when the card opens
// and calls mountPickHelp(); nothing here is in the start-up download. Two ways to a suggestion:
//   - a few quick two-button questions, each answer pointing at the places the crews live;
//   - the cat sniffs one out (about a second), a random pickable crew.
// Either ends on the same screen: the crew's emblem, "You'd fit in with ...!", a Join button and "Pick a different one".
// Join is a pick button like the five cards (it carries PICK_ATTR), so homebase's own card handler picks it:
// nothing is saved here, and only a pickable crew is ever suggested.
import { addPhrases, phrase } from '../clanphrases.js';
import { escapeHtml } from '../escapehtml.js';
import { PICK_ATTR, emblemOf } from './clanpicker.js';
import { LINES } from './pickhelpwords.js';
import './pickhelp.css';

addPhrases(LINES);

const HELP_ATTR = 'data-pickhelp';
export const SNIFF_MS = 1000;

// What each answer says about the five places, from their lines: Woods (oak woods, ferns, sunny clearings),
// River (reeds, riverbank, pond), Pines (tall pines and the swamp), Moor (open heather, big skies, wind),
// Gorge (rocks, cliff dens, tall pines). Higher is more like it. Ties go to the first clan listed in ORDER.
/** @typedef {{ id: 'land' | 'way' | 'spot', a: Record<string, number>, b: Record<string, number> }} Question */
export const QUESTIONS = Object.freeze(/** @type {Question[]} */ ([
  { id: 'land', a: { river: 2, pines: 1 }, b: { woods: 2, pines: 1, gorge: 1 } },
  { id: 'way', a: { pines: 2, woods: 1, river: 1 }, b: { gorge: 2, moor: 2 } },
  { id: 'spot', a: { woods: 2, river: 1 }, b: { moor: 2, gorge: 1 } },
]));
// The words of each question: [the question, answer a, answer b] (literal ids, so the phrase scan can read them).
const SAY = {
  land: () => [phrase('pickhelp.q.land'), phrase('pickhelp.q.land.a'), phrase('pickhelp.q.land.b')],
  way: () => [phrase('pickhelp.q.way'), phrase('pickhelp.q.way.a'), phrase('pickhelp.q.way.b')],
  spot: () => [phrase('pickhelp.q.spot'), phrase('pickhelp.q.spot.a'), phrase('pickhelp.q.spot.b')],
};
const ORDER = ['pines', 'river', 'woods', 'gorge', 'moor'];

/** The suggested clan for a list of answers ('a' | 'b', one per question), among `pickable` ids only. */
export function suggestFor(/** @type {('a' | 'b')[]} */ answers, /** @type {string[]} */ pickable) {
  const score = Object.fromEntries(pickable.map((id) => [id, 0]));
  answers.forEach((ans, i) => {
    const w = QUESTIONS[i]?.[ans] ?? {};
    for (const id of Object.keys(w)) if (id in score) score[id] += w[id];
  });
  const rank = (/** @type {string} */ id) => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length);
  return [...pickable].sort((x, y) => score[y] - score[x] || rank(x) - rank(y))[0] ?? null;
}

/**
 * @param {HTMLElement} el the moment's element (it holds the card, with an empty .join-moment-help)
 * @param {ReturnType<typeof import('./clanpicker.js').clanPickerModel>} model
 * @param {{ rng?: () => number, sniffMs?: number }} [opts]
 */
export function mountPickHelp(el, model, { rng = Math.random, sniffMs = SNIFF_MS } = {}) {
  const help = /** @type {HTMLElement} */ (el.querySelector?.('.join-moment-help'));
  if (!help || model.mine) return;
  const pickable = model.cards.filter((c) => c.pickable).map((c) => c.id);
  if (!pickable.length) return;
  const nameOf = (/** @type {string} */ id) => model.cards.find((c) => c.id === id)?.name ?? '';
  /** @type {HTMLElement[]} */
  let stashed = []; // the ask line and the five cards, set aside while a help view is up
  let timer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
  const alive = () => el.isConnected !== false && el.contains?.(help) !== false;
  const focusFirst = () => { try { help.querySelector('button')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ } };
  const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };

  function menu() {
    clear();
    for (const n of stashed) help.before(n); // back where they were
    stashed = [];
    help.innerHTML = `<button type="button" class="join-moment-help-btn" ${HELP_ATTR}="quiz">${escapeHtml(phrase('pickhelp.quiz'))}</button>`
      + `<button type="button" class="join-moment-help-btn" ${HELP_ATTR}="sniff">${escapeHtml(phrase('pickhelp.sniff'))}</button>`;
  }
  function view(/** @type {string} */ html) {
    if (!stashed.length) {
      stashed = /** @type {HTMLElement[]} */ ([el.querySelector('.join-moment-ask'), el.querySelector('.dr-homerow')].filter(Boolean));
      for (const n of stashed) n.remove();
    }
    help.innerHTML = html;
    focusFirst();
  }
  function ask(/** @type {number} */ i, /** @type {('a' | 'b')[]} */ answers) {
    const q = QUESTIONS[i];
    const [say, a, b] = SAY[q.id]();
    const btn = (/** @type {string} */ k, /** @type {string} */ label) => `<button type="button" class="join-moment-help-btn" ${HELP_ATTR}="answer" data-pickhelp-pick="${k}">${escapeHtml(label)}</button>`;
    view(`<p class="join-moment-ask" aria-live="polite">${escapeHtml(phrase('pickhelp.step', i + 1, QUESTIONS.length))}</p>`
      + `<h3 class="join-moment-q">${escapeHtml(say)}</h3>`
      + `<div class="join-moment-help-row">${btn('a', a)}${btn('b', b)}</div>`);
    help.dataset.pickhelpAnswers = answers.join('');
  }
  function suggest(/** @type {string} */ id) {
    const c = model.cards.find((x) => x.id === id);
    if (!c) { menu(); return; }
    const emblem = emblemOf(id) ? `<span class="dr-home-emblem">${emblemOf(id)}</span>` : '';
    view(`<div class="join-moment-fit" aria-live="polite">`
      + `<p class="join-moment-q">${escapeHtml(phrase('pickhelp.fit', c.name))}</p>`
      + `<div class="dr-home dr-home-${escapeHtml(id)} join-moment-fitcard"><span class="dr-home-name">${emblem}${escapeHtml(c.name)}</span>`
      + `<small>of ${escapeHtml(c.place)}</small><small>${escapeHtml(c.line)}</small></div></div>`
      + `<div class="join-moment-help-row">`
      + `<button type="button" class="join-moment-help-btn join-moment-help-go" ${PICK_ATTR}="${escapeHtml(id)}">${escapeHtml(phrase('pickhelp.join', c.name))}</button>`
      + `<button type="button" class="join-moment-help-btn" ${HELP_ATTR}="other">${escapeHtml(phrase('pickhelp.other'))}</button></div>`);
  }
  function sniff() {
    view(`<p class="join-moment-q join-moment-sniff" role="status"><span class="join-moment-nose" aria-hidden="true">🐾🐽</span> ${escapeHtml(phrase('pickhelp.sniffing'))}</p>`);
    timer = setTimeout(() => {
      timer = null;
      if (!alive()) return;
      suggest(pickable[Math.min(pickable.length - 1, Math.floor(rng() * pickable.length))]);
    }, sniffMs);
  }

  menu();
  el.addEventListener('click', (ev) => {
    const t = /** @type {HTMLElement} */ (ev.target).closest?.(`[${HELP_ATTR}]`);
    if (!t) return;
    const what = t.getAttribute(HELP_ATTR);
    if (what === 'quiz') ask(0, []);
    else if (what === 'sniff') sniff();
    else if (what === 'other') { menu(); focusFirst(); }
    else if (what === 'answer') {
      const answers = /** @type {('a' | 'b')[]} */ ([...(help.dataset.pickhelpAnswers ?? '')].concat(t.getAttribute('data-pickhelp-pick') ?? 'a'));
      if (answers.length < QUESTIONS.length) ask(answers.length, answers);
      else suggest(suggestFor(answers, pickable));
    }
  });
}
