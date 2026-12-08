// The home base's pure HTML renderers for the golden-mice tally and the star-name picker. Pure, no DOM, so they are
// unit-tested. (The Skills sheet's page and fighting moves moved to ui/skillsheet.js, in the lazy sheet kit; the tab set
// that used to live here went away with the tab bar in v21 Stream 5, see dressingroom.js's HOME_SHEETS.)
import { escapeHtml } from '../escapehtml.js';
import { phrase } from '../clanphrases.js';

// Feat counts reach this function already coerced by skills.js's own
// hostile-state helpers, but this is an innerHTML display path fed
// (ultimately) by a cloud payload, so they are coerced AGAIN here rather
// than trusted — the same escape-at-render defence-in-depth homebase.js
// applies to streakCount and raceBestMs, which are likewise pre-sanitized
// upstream. A hostile or absent value reads as 0, never NaN.
export function safeCount(/** @type {unknown} */ v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
}

// ---------------------------------------------------------------------------
// Golden mice tally (home base header)
//
// `known` is passed IN (homebase.js hands over goldmice.js's KNOWN_GOLD)
// rather than imported, because goldmice.js imports THREE and this module
// has to stay headless. Counting only known ids means a shape-valid fake id
// in a hostile save can never push the tally past the total.
// ---------------------------------------------------------------------------

export function goldenFound(/** @type {unknown} */ golden, /** @type {{ has(id: string): boolean } | null | undefined} */ known) {
  if (!Array.isArray(golden) || !known || typeof known.has !== 'function') return 0;
  const seen = new Set();
  for (const id of golden) if (typeof id === 'string' && known.has(id)) seen.add(id);
  return seen.size;
}

export function renderGoldenTallyHtml(/** @type {unknown} */ found, /** @type {unknown} */ total) {
  const t = safeCount(total);
  const f = Math.min(safeCount(found), t);
  const phrase = `${f} of ${t} golden mice`;
  // The words "golden mice" are visually hidden by CSS on a phone (one line
  // only), clipped rather than display:none so a screen reader still reads
  // them; the title keeps the whole phrase for a hover.
  return `<span class="hb-gold" title="${phrase}" aria-label="${phrase}">🥇 ${f} of ${t}<span class="hb-gold-word"> golden mice</span></span>`;
}

// ---------------------------------------------------------------------------
// Star-name picker (👫 Play together sheet, beside the free-text pet-name field)
//
// Offers a few closed-pool names from clannames.js's candidateStarNames. The
// chosen name IS state.petName (set through the existing setPetName path), so
// there is no new save field, wire change or schema change (spec §6.1). The
// free-text field is untouched; a legacy name like "Noodle" is shown as-is.
// Rank is a label: picking one of these gates nothing.
// Every interpolated value is escaped; junk input renders nothing, never throws.
// ---------------------------------------------------------------------------
export function renderStarNamePicker(/** @type {unknown} */ candidates, /** @type {unknown} */ current) {
  const options = Array.isArray(candidates)
    ? candidates.filter((c) => typeof c === 'string' && c !== '')
    : [];
  if (options.length === 0) return '';
  const chosen = typeof current === 'string' ? current : '';
  const buttons = options.map((c) =>
    `<button type="button" class="star-name-pick${c === chosen ? ' chosen' : ''}" data-top-name="${escapeHtml(c)}">${escapeHtml(c)}</button>`
  ).join('');
  return `<div class="star-name-picker">
    <div class="tag">${phrase('star.pick')}${chosen ? ` (now: ${escapeHtml(chosen)})` : ''}</div>
    ${buttons}
  </div>`;
}
