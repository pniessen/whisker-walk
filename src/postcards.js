// The Postcard Album (behind ?postcards=1, src/postcardsflag.js): a passport stamp opens into a postcard of the place. A lazy chunk,
// called by src/passport.js only with the switch on. It is worked out from state.walks alone (the passport's own stamp rule), keeps
// no counter, adds no save key and writes nothing. The way in is a native <details>/<summary>: no click handler, no sheet, no Back rule.
// Everything that is text goes through `esc`; the ids come from regions.js (never from a save); the picture is the baked
// public/places/thumb/<id>.webp, fetched only when the card is opened (loading="lazy" inside a closed <details>).
import { phrase, addPhrases } from './clanphrases.js';
import { POSTCARD_ROWS, POSTCARD_LINES } from './postcardwords.js';
/** The baked picture of a place (the same file the world door uses; not imported from there, which only the door may do). @param {string} id */
const thumbUrl = (id) => `${import.meta.env.BASE_URL}places/thumb/${id}.webp`;
import './postcards.css';

addPhrases(POSTCARD_LINES);

// Places whose baked picture is missing get the plain card (no picture). Empty today: test/postcards.test.js checks it against public/places/thumb.
export const NO_THUMB = Object.freeze(/** @type {string[]} */ ([]));

/** @param {unknown} id @returns {{ look: string, fact?: string } | null} */
export function postcardRow(id) {
  return typeof id === 'string' && Object.hasOwn(POSTCARD_ROWS, id) ? POSTCARD_ROWS[id] : null;
}

/** The card's inside. kit = { icon, name, esc }. */
/** @typedef {{ icon: string, name: string, esc: (s: unknown) => string }} CardKit */
/** @param {string} id @param {CardKit} kit */
function cardHtml(id, { icon, name, esc }) {
  const row = /** @type {{ look?: string, fact?: string }} */ (postcardRow(id) ?? {});
  const nm = esc(name);
  const pic = NO_THUMB.includes(id) ? '' : `<img class="postcard-pic" src="${esc(thumbUrl(id))}" alt="${nm}" width="400" height="225" loading="lazy" decoding="async">`;
  const look = row.look ? `<p class="postcard-note postcard-look">${esc(row.look)}</p>` : '';
  const fact = row.fact ? `<p class="postcard-note"><b>${esc(phrase('postcard.fact'))}</b> ${esc(row.fact)}</p>` : '';
  return `<div class="postcard">${pic}<div class="postcard-text"><span class="postcard-postmark" aria-hidden="true">${esc(icon)}</span>`
    + `<p class="postcard-from">${esc(phrase('postcard.from'))} <span class="postcard-place">${nm}</span></p>${look}${fact}</div></div>`;
}

/** A stamp that opens into its postcard. @param {string} id @param {CardKit} kit */
export function postcardStampHtml(id, kit) {
  const { esc } = kit;
  return `<details class="journal-card spotted passport-stamp postcard-stamp"><summary>`
    + `<span class="journal-emoji" aria-hidden="true">${esc(kit.icon)}</span><span class="journal-name">${esc(kit.name)}</span></summary>`
    + `${cardHtml(id, kit)}</details>`;
}

/** The blank dotted postcard under the empty-state line. @param {(s: unknown) => string} esc */
export function postcardEmptyHtml(esc) {
  return `<div class="postcard-blank"><span class="postcard-blank-stamp" aria-hidden="true"></span><p>${esc(phrase('postcard.empty'))}</p></div>`;
}
