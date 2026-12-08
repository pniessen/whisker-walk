// The trial's on-screen bits: one two-button card (the offer, the fail card) and the shrinking clock ring. Plain DOM in
// #hud, built with textContent (no HTML strings, so nothing player-written can reach a sink), removed in dispose().
// Touch taps the buttons; the keyboard takes E or Enter for the first and Escape or N for the second; a pad takes A and B.
// No new inputs: these are the confirm and back buttons the game already has.
import { phrase } from '../clanphrases.js';
import './words.js';

/** @typedef {import('../types/trials.js').TrialInput} TrialInput */

const ACCENT = '#ffd98a';
const PAD_FIRST = 0; // A
const PAD_SECOND = 1; // B

/**
 * @param {TrialInput} input
 * @param {{ touch?: boolean }} [opts]
 */
export function createTrialUi(input, { touch = false } = {}) {
  const doc = input.doc;
  const host = doc?.getElementById?.('hud') ?? doc?.body ?? null;
  /** @type {HTMLElement | null} */
  let card = null;
  /** @type {HTMLElement | null} */
  let ring = null;
  /** @type {{ first(): void, second(): void } | null} */
  let handlers = null;
  let prev = [false, false];
  let gone = false;
  const padOf = () => { try { return [...(input.nav?.getGamepads?.() ?? [])].find((p) => p?.connected) ?? null; } catch { return null; } };

  /** @param {KeyboardEvent} e */
  const onKey = (e) => {
    if (gone || !handlers || e.repeat) return;
    if (/^(INPUT|TEXTAREA)$/.test(/** @type {Element | null} */ (doc?.activeElement)?.tagName || '')) return;
    const first = e.code === 'KeyE' || e.code === 'Enter';
    const second = e.code === 'Escape' || e.code === 'KeyN';
    if (!first && !second) return;
    e.stopPropagation(); // the card has it: Escape must not also open the pause card
    e.preventDefault?.();
    const h = handlers;
    if (first) h.first(); else h.second();
  };
  doc?.addEventListener?.('keydown', onKey, true);

  /** @param {string} tag @param {Partial<CSSStyleDeclaration>} style @param {string} [text] */
  function el(tag, style, text) {
    const e = /** @type {HTMLElement} */ (/** @type {Document} */ (doc).createElement(tag));
    Object.assign(e.style, style);
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function hideCard() {
    handlers = null;
    card?.remove?.();
    card = null;
  }

  return {
    get cardOpen() { return !!card; },
    /** @param {{ title: string, line?: string, first: string, second: string, onFirst(): void, onSecond(): void }} c */
    showCard(c) {
      if (gone || !host || !doc) return;
      hideCard();
      card = el('div', { position: 'absolute', left: '50%', top: '22%', transform: 'translateX(-50%)', width: 'min(90vw, 24em)', boxSizing: 'border-box', textAlign: 'center', color: '#fff', background: 'rgba(30,24,40,.92)', border: `2px solid ${ACCENT}`, fontWeight: '700', zIndex: '3', padding: '0.6em 0.9em', borderRadius: '1em', pointerEvents: 'none' });
      card.setAttribute('data-trial-card', '');
      card.setAttribute('role', 'dialog');
      card.appendChild(el('div', { fontSize: '1.1em' }, c.title));
      if (c.line) card.appendChild(el('div', { fontSize: '0.8em', opacity: '0.85', marginTop: '0.25em' }, c.line));
      const row = el('div', { display: 'flex', gap: '0.6em', justifyContent: 'center', marginTop: '0.6em' });
      /** @param {string} label @param {boolean} primary @param {() => void} fn */
      const btn = (label, primary, fn) => {
        const b = el('button', { pointerEvents: 'auto', font: 'inherit', padding: '0.25em 1.1em', borderRadius: '1em', border: primary ? 'none' : `2px solid ${ACCENT}`, background: primary ? ACCENT : 'transparent', color: primary ? '#1e1828' : '#fff', fontWeight: '800', cursor: 'pointer' }, label);
        b.addEventListener('click', fn);
        return b;
      };
      const h = { first: c.onFirst, second: c.onSecond };
      row.append(btn(c.first, true, () => handlers === h && h.first()), btn(c.second, false, () => handlers === h && h.second()));
      card.appendChild(row);
      if (!touch) card.appendChild(el('div', { fontSize: '0.7em', opacity: '0.7', marginTop: '0.4em' }, padOf() ? phrase('trial.footer.pad') : phrase('trial.footer.keys')));
      host.appendChild(card);
      handlers = h;
      const pad = padOf(); // a button already held when the card came does not answer it
      prev = [!!pad?.buttons?.[PAD_FIRST]?.pressed, !!pad?.buttons?.[PAD_SECOND]?.pressed];
    },
    hideCard,
    /** The clock: a shrinking ring (a conic gradient), `f` the share of time left, or null to hide it. @param {number | null} f @param {string} [label] */
    setRing(f, label = '') {
      if (gone || !host || !doc) return;
      if (f === null) { ring?.remove?.(); ring = null; return; }
      if (!ring) {
        ring = el('div', { position: 'absolute', right: '4%', top: '14%', width: '3.2em', height: '3.2em', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: '800', fontSize: '0.8em', zIndex: '2', pointerEvents: 'none', textShadow: '0 1px 2px #000' });
        ring.setAttribute('data-trial-ring', '');
        host.appendChild(ring);
      }
      const k = Math.max(0, Math.min(1, f));
      ring.style.background = `conic-gradient(${k > 0.25 ? '#8fe08f' : '#ff7a6a'} ${k * 360}deg, rgba(30,24,40,.55) 0deg)`;
      ring.textContent = label;
    },
    /** Pad edges (the keyboard and touch are events). */
    update() {
      if (gone || !handlers) return;
      const pad = padOf();
      if (!pad) return;
      const down = [!!pad.buttons?.[PAD_FIRST]?.pressed, !!pad.buttons?.[PAD_SECOND]?.pressed];
      const h = handlers;
      const edge = [down[0] && !prev[0], down[1] && !prev[1]];
      prev = down;
      if (edge[0]) h.first(); else if (edge[1]) h.second();
    },
    dispose() {
      if (gone) return;
      gone = true;
      doc?.removeEventListener?.('keydown', onKey, true);
      hideCard();
      ring?.remove?.();
      ring = null;
    },
  };
}
