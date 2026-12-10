// The in-page "are you sure?" card. window.confirm cannot be used: the iOS
// app's web view has no confirm panel, so there it answers "no" without
// asking, and Start over did nothing. Like the news card it is mounted
// outside #homebase (render() rebuilds that) and never stacks: the home base
// passes `blocked` (another card is up) and its other cards wait while this
// one is open.
import { CONFIRM_DELAY_MS } from './colonypanel.js';
import { escapeHtml as esc } from '../escapehtml.js';
import { padTag } from '../tvseam.js';

export const CONFIRM_ATTR = 'data-confirm';

// A Yes counts only as a deliberate tap: never the tail of a double-tap
// (`detail` > 1; a keyboard's Enter has detail 0) and never within
// CONFIRM_DELAY_MS of the card going up. The one rule for every "Get it?"
// card (this one, and a gate's in game/crossing.js). Fails closed on a
// missing or odd time.
export function deliberateTap({ detail, shownAt, now } = /** @type {any} */ ({})) {
  if (typeof detail === 'number' && detail > 1) return false;
  if (typeof shownAt !== 'number' || typeof now !== 'number' || !Number.isFinite(shownAt) || !Number.isFinite(now)) return false;
  return now - shownAt >= CONFIRM_DELAY_MS;
}

// The card's markup. "Not now" comes first and takes focus: the safe answer
// is the one an Enter or a stray tap reaches.
export function confirmCardHtml({ text, note = '', yes, no = 'Not now', danger = false } = /** @type {any} */ ({})) {
  return `<div class="colony-news-card confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-card-line"${note ? ' aria-describedby="confirm-card-note"' : ''} tabindex="-1">`
    + `<p class="colony-notice-line" id="confirm-card-line">${esc(text)}</p>`
    + (note ? `<p class="colony-news-sub" id="confirm-card-note">${esc(note)}</p>` : '')
    + '<div class="nearby-card-btns">'
    + `<button type="button" class="nearby-card-later" id="confirm-card-no" ${CONFIRM_ATTR}="no">${esc(no)}${padTag('⟦back⟧')}</button>`
    + `<button type="button" class="colony-news-btn${danger ? ' confirm-card-danger' : ''}" id="confirm-card-yes" ${CONFIRM_ATTR}="yes">${esc(yes)}${padTag('⟦confirm⟧')}</button>`
    + '</div></div>';
}

// "Get it?" before paw points are spent from a menu (a hat, a cat, a place, a
// fighting move, a piece of den furniture): one tap only asks, Yes buys. A
// purchase is a happy Yes, so it keeps the friendly yellow (no `danger`).
// kind: 'item' (default) | 'cat' (a name, so no "the") | 'place' | 'move'.
const SPEND_WORDS = {
  item: { verb: 'Get the', yes: 'Yes, get it' },
  cat: { verb: 'Get', yes: 'Yes, get it' },
  place: { verb: 'Open', yes: 'Yes, open it' },
  move: { verb: 'Learn', yes: 'Yes, learn it' },
  slots: { verb: 'Unlock', yes: 'Yes, unlock them' },
};
const whole = (/** @type {unknown} */ v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
export function spendAsk(/** @type {{ kind?: string, name?: string, price?: number, points?: number }} */ { kind = 'item', name = '', price = 0, points = 0 } = {}) {
  const w = Object.hasOwn(SPEND_WORDS, kind) ? SPEND_WORDS[/** @type {keyof typeof SPEND_WORDS} */ (kind)] : SPEND_WORDS.item;
  const p = whole(price);
  return {
    text: `${w.verb} ${String(name)} for ${p} 🐾?`,
    note: `You’ll have ${Math.max(0, whole(points) - p)} 🐾 left.`,
    no: 'Not now',
    yes: w.yes,
  };
}

// mount(el): puts the card on the page. blocked(): another card is up.
// onClosed(answer): after the card is gone ('yes', 'no'; not after close()).
// doc: the document to build it in (the den shop passes its own).
export function createConfirmCard({ mount, blocked = () => false, onClosed = () => {}, now = () => Date.now(), doc = null } = /** @type {any} */ ({})) {
  const d = () => doc ?? document;
  let el = /** @type {HTMLElement | null} */ (null);
  let asked = /** @type {{ text: string, onYes: () => void, returnFocus?: () => void, note?: string, yes?: string, no?: string, danger?: boolean } | null} */ (null);
  let shownAt = 0;
  let waitTimer = /** @type {number | null} */ (null);

  function finish(/** @type {'yes' | 'no'} */ answer) {
    if (!el) return;
    const a = /** @type {NonNullable<typeof asked>} */ (asked);
    clearTimeout(/** @type {number} */ (waitTimer));
    el.remove();
    el = null;
    asked = null;
    // Focus goes back where she was before the action moves it anywhere.
    try { a.returnFocus?.(); } catch { /* a nicety */ }
    if (answer === 'yes') a.onYes();
    onClosed(answer);
  }

  // ask({ text, note, yes, no, danger, onYes, returnFocus }): true when the
  // card went up. onYes runs only from its Yes button.
  function ask(/** @type {Partial<NonNullable<typeof asked>> | null | undefined} */ opts) {
    if (el || !opts || typeof opts.onYes !== 'function' || typeof opts.text !== 'string' || !opts.text || blocked()) return false;
    asked = /** @type {NonNullable<typeof asked>} */ (opts);
    shownAt = now();
    el = /** @type {HTMLElement} */ (d().createElement('div'));
    el.id = 'confirm-card';
    el.className = 'colony-news confirm-overlay';
    el.setAttribute?.('data-pad-layer', '');
    el.innerHTML = confirmCardHtml(opts);
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', onKeydown);
    mount(el);
    try { el.querySelector('#confirm-card-no')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
    return true;
  }

  function onClick(/** @type {MouseEvent} */ e) {
    const answer = /** @type {HTMLElement | null} */ (e?.target)?.closest?.(`[${CONFIRM_ATTR}]`)?.getAttribute?.(CONFIRM_ATTR);
    if (answer === 'no') finish('no');
    // Yes counts only as a deliberate tap: never the tail of a double-tap on
    // the button that asked (the same rule as the colony's swap).
    else if (answer === 'yes') {
      if (deliberateTap({ detail: e.detail, shownAt, now: now() })) finish('yes');
      else if (!(e.detail > 1)) wait(); // too early (a pad's A lands here): show it, do not confirm
    }
  }

  // A Yes inside the delay is not lost silently: the card shows a short
  // `confirm-wait` cue (class only, no text) until the delay is over; the next
  // Yes after that confirms, once (finish() takes the card down).
  function wait() {
    if (!el) return;
    el.classList?.add('confirm-wait');
    clearTimeout(/** @type {number} */ (waitTimer));
    const card = el;
    waitTimer = setTimeout(() => { card.classList?.remove('confirm-wait'); }, Math.max(0, CONFIRM_DELAY_MS - (now() - shownAt)));
  }

  function onKeydown(/** @type {KeyboardEvent} */ e) {
    if (e.key === 'Escape') { finish('no'); return; }
    // aria-modal: Tab stays inside the card
    if (e.key !== 'Tab' || !el) return;
    const btns = [...(el.querySelectorAll?.('button') ?? [])];
    if (!btns.length) return;
    const i = btns.indexOf(d().activeElement);
    const next = e.shiftKey ? (i <= 0 ? btns.length - 1 : i - 1) : (i === -1 || i === btns.length - 1 ? 0 : i + 1);
    e.preventDefault();
    btns[next].focus?.();
  }

  return {
    ask,
    isOpen: () => !!el,
    // The browser's Back: the same as its "Not now" button.
    cancel() { finish('no'); },
    // Taken down without an answer (a walk is starting): nothing runs.
    close() {
      if (!el) return;
      clearTimeout(/** @type {number} */ (waitTimer));
      el.remove();
      el = null;
      asked = null;
    },
  };
}
