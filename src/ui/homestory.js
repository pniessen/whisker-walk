// The story card on the home screen (a tap on home's story line): the walk's own "Story so far" card (ui/storycard.js), opened over home
// until OK, E or Esc. A LAZY file, with the card. The card is a plain DOM card (no mesh); here it is fixed over the page and takes taps.
import { createStoryCard } from './storycard.js';

/** @param {string} place @param {{ state: unknown }} progression @returns {{ dispose: () => void } | null} */
export function openStoryCardHome(place, progression, doc = globalThis.document) {
  const card = createStoryCard({ doc, win: globalThis.window, nav: globalThis.navigator, place, progression, jobCard: true });
  const el = /** @type {HTMLElement | null} */ (card.els.card);
  if (!el) return null;
  Object.assign(el.style, { position: 'fixed', zIndex: '60', pointerEvents: 'auto' });
  card.open();
  const done = () => card.dispose();
  el.querySelector('button')?.addEventListener('click', done);
  const onKey = (/** @type {KeyboardEvent} */ e) => { if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Escape') { done(); doc.removeEventListener('keydown', onKey); } };
  doc.addEventListener('keydown', onKey);
  return { dispose: () => { doc.removeEventListener('keydown', onKey); card.dispose(); } };
}
