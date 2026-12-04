// The stats card on the home screen (spec 8, layout A): six stats in two rows of three, each with its name, stars and
// a bar toward the next, and the nearest milestone under them. Pointing at a stat (or tabbing to it) says what it
// does; a tap anywhere on the card opens the Skills sheet, which lists the same sentences for touch.
import { escapeHtml } from '../escapehtml.js';
import { SKILLS, isTrialSkill, trialReady } from '../skills.js';
import { converted } from './held.js';
import { STAT_IDS, starsOf, STAR_MAX } from './stats.js';
import { startProfile } from './profiles.js';
import { nearestMilestone, MILESTONES } from './milestones.js';
import { STAT_NAMES, STAT_HELP, HELP_TITLE, CARD_WORDS } from './words.js';
import './card.css';

const SKILL_NAME = new Map(SKILLS.map((s) => [s.id, s.name]));
const SKILL_ICON = '🏹'; // (the per-skill pictures live in a lazy file; the card keeps one)

/** @typedef {{ stats: { id: string, stars: number, whole: number, part: number }[], next: { name: string, stat: string, level: number, ready: boolean, progress: number } | null }} StatsCardModel */

// The card for one cat (a preset id, or a made cat's id), read from the save without changing it. Null when the id
// is not a cat she has a profile for. Before the conversion the milestone line shows for a cat with a record only.
/** @param {{ catStatsSince?: string | null, catStats?: Record<string, { grow?: Record<string, number>, skills?: string[] }> } | null | undefined} state @param {string} id @param {ReadonlyArray<{ id: string, personality: string, look: import('./profiles.js').LookLike }>} [customCats] @returns {StatsCardModel | null} */
export function statsCardModel(state, id, customCats = []) {
  const start = startProfile(id, customCats);
  if (!start) return null;
  const rec = state?.catStats && Object.hasOwn(state.catStats, id) ? state.catStats[id] : null;
  /** @type {Record<string, number>} */
  const stars = {};
  const stats = STAT_IDS.map((s) => {
    const v = Math.min(STAR_MAX, starsOf(start[s], rec?.grow?.[s] ?? 0));
    stars[s] = v;
    const whole = Math.floor(v + 1e-9);
    return { id: s, stars: v, whole, part: whole >= STAR_MAX ? 0 : Math.max(0, v - whole) };
  });
  // Converted: this card's cat, whose stars open its skills. Before that, the walked cat's counters decide.
  const per = converted(state);
  const listed = Array.isArray(rec?.skills) ? rec.skills : [];
  const reached = (/** @type {string} */ sid) => stars[MILESTONES[sid].stat] >= MILESTONES[sid].level - 1e-9;
  const held = per ? [...listed, ...Object.keys(MILESTONES).filter((sid) => !isTrialSkill(sid) && reached(sid))] : listed;
  const ready = (/** @type {string} */ sid) => (per ? isTrialSkill(sid) && !held.includes(sid) && reached(sid) : trialReady(state, sid));
  const next = per || rec ? nearestMilestone(stars, held, ready, (sid) => SKILL_NAME.get(sid) ?? sid) : null;
  return { stats, next };
}

/** @param {number} whole @returns {string} */
const starsText = (whole) => '★'.repeat(whole) + '☆'.repeat(STAR_MAX - whole);

// A stat's sentence, shown by card.css while its parent is pointed at or has keyboard focus. `ref` is the id an
// aria-describedby names ('' where the parent is not read out by itself).
/** @param {string} stat @param {string} [ref] @returns {string} */
export function tipHtml(stat, ref = '') {
  return `<span class="cs-tip" role="tooltip" id="${escapeHtml(ref)}">${escapeHtml(STAT_HELP[/** @type {keyof typeof STAT_HELP} */ (stat)])}</span>`;
}

// The six sentences for the Skills sheet: card.css shows them only where there is no hover.
/** @returns {string} */
export function statHelpHtml() {
  const rows = STAT_IDS.map((s) => `<dt>${escapeHtml(STAT_NAMES[/** @type {keyof typeof STAT_NAMES} */ (s)])}</dt><dd>${escapeHtml(STAT_HELP[/** @type {keyof typeof STAT_HELP} */ (s)])}</dd>`).join('');
  return `<div class="cs-help"><h3>${escapeHtml(HELP_TITLE)}</h3><dl>${rows}</dl></div>`;
}

// `door`: the card opens the Skills sheet (data-dr-sheet, read by the dressing room's click handler). The stats cannot
// sit inside a button (each is focusable), so the card takes the tap and one button in it takes a keyboard or a pad:
// its click reaches the card. Its id keeps focus on it through a redraw.
/** @param {StatsCardModel | null} m @param {{ door?: boolean }} [opts] @returns {string} */
export function statsCardHtml(m, { door = false } = {}) {
  if (!m) return '';
  const cells = m.stats.map((s) => {
    const name = STAT_NAMES[/** @type {keyof typeof STAT_NAMES} */ (s.id)];
    const pct = Math.round(s.part * 100);
    const ref = `cs-tip-home-${s.id}`;
    return `<span class="cs-stat" tabindex="0" role="img" aria-label="${escapeHtml(CARD_WORDS.starsAria(name, Math.round(s.stars * 10) / 10))}" aria-describedby="${escapeHtml(ref)}">`
      + `<span class="cs-word" aria-hidden="true">${escapeHtml(name)}</span>`
      + `<span class="cs-stars" aria-hidden="true">${escapeHtml(starsText(s.whole))}</span>`
      + `<span class="cs-bar" aria-hidden="true"><i style="width:${escapeHtml(String(pct))}%"></i></span>${tipHtml(s.id, ref)}</span>`;
  }).join('');
  const n = m.next;
  const next = n
    ? `<span class="cs-next${n.ready ? ' ready' : ''}" aria-label="${escapeHtml(CARD_WORDS.nextAria(n.name, STAT_NAMES[/** @type {keyof typeof STAT_NAMES} */ (n.stat)], n.level))}">`
      + `<span aria-hidden="true">${SKILL_ICON}</span> ${escapeHtml(n.name)} `
      + (n.ready ? `<b>${escapeHtml(CARD_WORDS.trialReady)}</b>` : `<span class="cs-bar wide" aria-hidden="true"><i style="width:${escapeHtml(String(Math.round(n.progress * 100)))}%"></i></span>`)
      + '</span>'
    : '';
  const open = door ? `<button type="button" class="cs-open" id="cs-open">${escapeHtml(CARD_WORDS.skills)} <span aria-hidden="true">›</span></button>` : '';
  const foot = next || open ? `<span class="cs-foot">${next}${open}</span>` : '';
  return `<div class="cs-card${door ? ' cs-door' : ''}" role="group" aria-label="${escapeHtml(CARD_WORDS.label)}"${door ? ' data-dr-sheet="skills"' : ''}><span class="cs-grid">${cells}</span>${foot}</div>`;
}
