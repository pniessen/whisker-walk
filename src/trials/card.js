// THE TRIAL'S CARD AND CLOCK RING (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.3, §3.5, §5): one small card
// in the page's #hud for both questions, the offer ("🏹 Level up Long Leap now?": Yes! / Not now) and the fail card
// ("Whoops! Try again?": Again / Stop), and the shrinking ring that is the clock. Plain DOM in the lazy trial chunk, built
// like the story card (src/ui/storycard.js): elements made one by one, every word set as textContent (never HTML, so no
// player text can reach markup), listeners added with addEventListener (no inline handlers: docs/csp.md), inline styles
// only. The card is a status card over the live walk: it never pauses it, and only its two buttons take a tap.
//
// INPUTS (spec §5, Review Focus #5; no new inputs): a tap or a click on a button; the keyboard's confirm keys (Enter,
// Space, E: the walk's own act keys) for the first button and Escape for the second; the pad's A for the first and B
// for the second, read here each frame (edges only, as the story card does). The first button (Yes! / Again) is the
// default: one tap, Enter or A answers it. While the card is up, a key it answers is the card's alone: it is taken in the
// window's capture phase, before the walk's own keys (game/walkkeys.js, player.js) see it, so Space does not also pounce.
// The pad cannot be taken that way (gamepad.js hands A to the walk as a pounce first); the runner's answers put her back
// at the start and halt her, which undoes that pounce. Under pointer lock Escape is the browser's: it pauses the walk,
// which ends an attempt or closes the offer just as Not now and Stop do (runner.js).
//
// THE RING: a conic-gradient circle (an inline style), full at the start and shrinking to nothing; warm red in its last
// quarter. No digits (spec §3.5). Its data-left attribute says the share left in percent, for a browser test.

import { phrase } from '../clanphrases.js';

/** @typedef {import('../types/trials.js').TrialInput} TrialInput */

const ACCENT = '#ffd98a';
const LOW = '#ff8a5c';
export const CONFIRM_KEYS = Object.freeze(['Enter', 'NumpadEnter', 'Space', 'KeyE']);
export const BACK_KEYS = Object.freeze(['Escape']);
export const PAD_YES = 0; // A / Cross (gamepadinput.js PAD_BUTTONS.A)
export const PAD_NO = 1; // B / Circle

/** @typedef {{ kind: 'offer' | 'fail', title: string, yes: string, no: string }} CardText */

/**
 * The card (see the top of this file). `onAnswer(yes)` is called once per showing.
 * @param {TrialInput & { onAnswer: (yes: boolean) => void }} opts
 */
export function createTrialCard({ doc, win, nav, touch = false, onAnswer }) {
  const live = { open: false, kind: /** @type {CardText['kind'] | null} */ (null) };
  if (!doc?.body || typeof doc.createElement !== 'function') {
    return { get open() { return false; }, get kind() { return null; }, els: { card: null, yes: null, no: null }, show() {}, hide() {}, poll() {}, dispose() {} };
  }
  const host = doc.getElementById?.('hud') ?? doc.body;
  doc.querySelector?.('#trial-card')?.remove?.(); // a stale one from a walk that ended without its dispose
  const card = doc.createElement('div');
  card.id = 'trial-card';
  Object.assign(card.style, { position: 'absolute', left: '50%', top: '18%', transform: 'translateX(-50%)', width: 'min(90vw, 22em)', boxSizing: 'border-box', textAlign: 'center', color: '#fff', background: 'rgba(30,24,40,.9)', border: `2px solid ${ACCENT}`, fontWeight: '700', pointerEvents: 'none', zIndex: '3', padding: '0.6em 0.9em', borderRadius: '1em', lineHeight: '1.3', display: 'none' });
  card.setAttribute?.('role', 'alertdialog');
  card.setAttribute?.('aria-labelledby', 'trial-card-title');
  const title = doc.createElement('div');
  title.id = 'trial-card-title';
  Object.assign(title.style, { fontSize: '1.15em' });
  const row = doc.createElement('div');
  Object.assign(row.style, { display: 'flex', gap: '0.6em', justifyContent: 'center', marginTop: '0.5em' });
  const btn = (/** @type {string} */ id, /** @type {boolean} */ primary) => {
    const b = doc.createElement('button');
    b.id = id;
    Object.assign(b.style, { pointerEvents: 'auto', font: 'inherit', padding: '0.25em 1.2em', borderRadius: '1em', cursor: 'pointer', fontWeight: '800', border: primary ? 'none' : `2px solid ${ACCENT}`, background: primary ? ACCENT : 'transparent', color: primary ? '#1e1828' : ACCENT });
    if (primary) { b.setAttribute?.('data-pad-default', ''); b.classList?.add?.('primary'); }
    return b;
  };
  const yes = btn('trial-yes', true);
  const no = btn('trial-no', false);
  const hint = doc.createElement('div');
  Object.assign(hint.style, { fontSize: '0.75em', opacity: '0.75', marginTop: '0.4em' });
  row.appendChild(yes);
  row.appendChild(no);
  for (const e of [title, row, hint]) card.appendChild(e);
  host.appendChild(card);

  const padOf = () => { try { return [...(nav?.getGamepads?.() ?? [])].find((p) => p?.connected) ?? null; } catch { return null; } };
  const padDown = (/** @type {number} */ i) => !!padOf()?.buttons?.[i]?.pressed;
  let prev = [false, false];
  let gone = false;

  /** @param {boolean} first the first button (Yes! / Again) */
  function answer(first) {
    if (!live.open || gone) return;
    hide();
    onAnswer(first);
  }
  function hide() {
    live.open = false;
    live.kind = null;
    card.style.display = 'none';
    card.removeAttribute?.('data-trial-card');
    yes.blur?.();
    no.blur?.();
  }
  const onYes = () => answer(true);
  const onNo = () => answer(false);
  yes.addEventListener?.('click', onYes);
  no.addEventListener?.('click', onNo);

  /** @param {KeyboardEvent} e */
  const onKey = (e) => {
    if (!live.open || gone || e.repeat) return;
    if (/^(INPUT|TEXTAREA)$/.test(doc.activeElement?.tagName || '')) return; // someone is typing
    const yesKey = CONFIRM_KEYS.includes(e.code), noKey = BACK_KEYS.includes(e.code);
    if (!yesKey && !noKey) return;
    e.preventDefault?.();
    e.stopPropagation?.(); // the card's key: the walk's own key handlers never see it
    answer(yesKey);
  };
  win?.addEventListener?.('keydown', onKey, true);

  return {
    get open() { return live.open; },
    get kind() { return live.kind; },
    els: { card, yes, no },
    /** @param {CardText} t */
    show(t) {
      if (gone) return;
      title.textContent = t.title;
      yes.textContent = t.yes;
      no.textContent = t.no;
      hint.textContent = touch ? '' : padOf() ? phrase('trial.pad', t.yes, t.no) : phrase('trial.keys', t.yes, t.no);
      card.setAttribute?.('data-trial-card', t.kind);
      card.style.display = 'block';
      live.open = true;
      live.kind = t.kind;
      prev = [padDown(PAD_YES), padDown(PAD_NO)]; // a button already held when the card comes up must be let go first
    },
    hide,
    /** The pad, once a frame: A answers the first button, B the second (a fresh press only). */
    poll() {
      if (gone) return;
      const now = [padDown(PAD_YES), padDown(PAD_NO)];
      const yesEdge = now[0] && !prev[0], noEdge = now[1] && !prev[1];
      prev = now;
      if (!live.open) return;
      if (yesEdge) answer(true);
      else if (noEdge) answer(false);
    },
    dispose() {
      if (gone) return;
      gone = true;
      live.open = false;
      win?.removeEventListener?.('keydown', onKey, true);
      yes.removeEventListener?.('click', onYes);
      no.removeEventListener?.('click', onNo);
      card.remove?.();
    },
  };
}

/**
 * The clock ring (see the top of this file), hidden until shown.
 * @param {TrialInput} input
 */
export function createClockRing({ doc }) {
  if (!doc?.body || typeof doc.createElement !== 'function') return { el: null, show() {}, hide() {}, set() {}, dispose() {} };
  const host = doc.getElementById?.('hud') ?? doc.body;
  doc.querySelector?.('#trial-ring')?.remove?.();
  const ring = doc.createElement('div');
  ring.id = 'trial-ring';
  Object.assign(ring.style, { position: 'absolute', left: '50%', top: '3.6em', transform: 'translateX(-50%)', width: '3.4em', height: '3.4em', borderRadius: '50%', pointerEvents: 'none', zIndex: '2', display: 'none' });
  ring.setAttribute?.('role', 'img');
  ring.setAttribute?.('aria-label', phrase('trial.clock'));
  const inner = doc.createElement('div');
  Object.assign(inner.style, { position: 'absolute', inset: '18%', borderRadius: '50%', background: 'rgba(30,24,40,.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2em' });
  inner.textContent = '🏹';
  ring.appendChild(inner);
  host.appendChild(ring);
  let drawn = -1;
  let gone = false;

  /** @param {number} share the clock left, 0..1 */
  function set(share) {
    const s = Math.min(1, Math.max(0, Number.isFinite(share) ? share : 0));
    const deg = Math.round(s * 180) * 2; // 2-degree steps: the style is written only when the ring visibly moves
    if (deg === drawn || gone) return;
    drawn = deg;
    ring.style.background = `conic-gradient(${s > 0.25 ? ACCENT : LOW} ${deg}deg, rgba(255,255,255,0.18) 0deg)`;
    ring.setAttribute?.('data-left', String(Math.round(s * 100)));
  }

  return {
    el: ring,
    show() { if (!gone) { ring.style.display = 'block'; set(1); } },
    hide() { ring.style.display = 'none'; drawn = -1; },
    set,
    dispose() {
      if (gone) return;
      gone = true;
      ring.remove?.();
    },
  };
}
