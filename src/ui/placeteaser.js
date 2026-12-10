// The world map card's story teaser: a place's story title and its opening line (src/placestory/cards.js placeTeaser),
// so a place, locked or not, says what waits there. Shown where the card has room (the Board, a TV, a tablet); a phone's
// card pops up over the map, so it stays short there (style.css hides .wm-card-story under html.phone).
// The words sit in the place stories' lazy chunk: the first map model asks for it, and every card after it arrives has
// its teaser (a card opened before then gets it at the next render). DOM-free, like placecard.js.
import { escapeHtml } from '../escapehtml.js';
import './placeteaser.css';

/** @type {{ placeTeaser: (place: string, state: Parameters<typeof import('../placestory/cards.js').placeTeaser>[1]) => { title: string, line: string | null, finished: boolean } | null } | null} */
let cards = null;
/** @type {Promise<unknown> | null} */
let loading = null;

/** Starts fetching the story words once; never rejects. */
export function preloadTeasers(load = () => import('../placestory/cards.js')) {
  loading ??= load().then((m) => { cards = /** @type {typeof cards} */ (m); }).catch(() => { loading = null; });
  return loading;
}

/** The place card with its story teaser added (`story`), when the words are here and the place has one. */
/** @template {{ id: string } | null | undefined} C @param {C} card @param {Parameters<typeof import('../placestory/cards.js').placeTeaser>[1]} state */
export function withTeaser(card, state) {
  if (!card) return card;
  preloadTeasers();
  const t = cards ? cards.placeTeaser(card.id, state) : null;
  return t ? { ...card, story: t } : card;
}

/** The teaser's HTML for the card, or '' for none. */
export function teaserHtml(/** @type {import('../types/ui-hud.js').PlaceTeaser | null | undefined} */ t) {
  if (!t) return '';
  return `<div class="wm-card-story"><b>${t.finished ? '✓ ' : '📖 '}${escapeHtml(t.title)}</b>${t.line ? `<span>${escapeHtml(t.line)}</span>` : ''}</div>`;
}

/** For tests: forget the loaded words. */
export function resetTeasers() { cards = null; loading = null; }
