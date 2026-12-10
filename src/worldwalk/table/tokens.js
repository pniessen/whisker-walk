// The other children's cats on the table map: a small token over the place each of the device's other players last chose.
// Read-only (only getItem), this device only (nothing is sent anywhere), and a name only ever reaches the page as text
// (textContent and setAttribute, never HTML).
import { listPlayers, suffixOf } from '../../players.js';
import { phrase } from '../../clanphrases.js';

/** @typedef {{ id: string, name: string, area: string, n: number }} Other `n`: their number on the player list, from 1 */

/**
 * The device's other players who have a cat. `raw` is the unscoped storage (playerboot.js RAW_STORAGE).
 * @param {Pick<Storage, 'getItem'> | null} raw @param {{ saveKey: string, nameOf: (catId: string) => string | null }} o
 * @returns {Other[]}
 */
export function otherPlayers(raw, { saveKey, nameOf }) {
  if (!raw) return [];
  /** @type {Other[]} */
  const out = [];
  listPlayers(raw, { saveKey, nameOf }).forEach((p, i) => {
    if (p.active || !p.equipped) return; // herself, or nobody has played there yet (or the save cannot be read)
    let area = '';
    try { const s = JSON.parse(raw.getItem(saveKey + suffixOf(p.id)) ?? 'null'); if (typeof s?.area === 'string') area = s.area; } catch { /* at home */ }
    out.push({ id: p.id, name: String(p.label), area, n: i + 1 });
  });
  return out;
}

/** Take every token off the places' names, and put their labels back. */
export function clearTokens(/** @type {HTMLElement} */ stopsEl) {
  for (const el of stopsEl.querySelectorAll('.wwm-tokens')) el.remove();
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (stopsEl.querySelectorAll('[data-wwm-label]'))) {
    b.setAttribute('aria-label', b.getAttribute('data-wwm-label') ?? '');
    b.removeAttribute('data-wwm-label');
  }
}

/**
 * Stand each player's token on their place's name button (so it goes where the name goes, with nothing to do per frame).
 * A place the map does not show: their token waits at home (the neighbourhood).
 */
export function drawTokens(/** @type {HTMLElement} */ stopsEl, /** @type {Other[]} */ players) {
  clearTokens(stopsEl);
  const doc = stopsEl.ownerDocument;
  const stops = new Map([...stopsEl.querySelectorAll('[data-wwm-stop]')].map((b) => [b.getAttribute('data-wwm-stop'), b]));
  /** @type {Map<Element, Other[]>} */
  const at = new Map();
  for (const p of players) {
    const b = stops.get(p.area) ?? stops.get('neighborhood');
    if (b) at.set(b, [...(at.get(b) ?? []), p]);
  }
  const span = (/** @type {string} */ cls, text = '') => { const el = doc.createElement('span'); el.className = cls; el.textContent = text; return el; };
  for (const [b, list] of at) {
    const row = span('wwm-tokens');
    row.setAttribute('aria-hidden', 'true'); // (the button's label says who is here)
    for (const p of list) {
      const token = span(`wwm-token wwm-token-${p.n}`);
      token.append(span('wwm-token-face', '🐱'), span('wwm-token-name', p.name));
      row.append(token);
    }
    b.append(row);
    const label = b.getAttribute('aria-label') ?? '';
    b.setAttribute('data-wwm-label', label);
    b.setAttribute('aria-label', `${label}. ${list.map((p) => phrase('wwm.table.here', p.name)).join('. ')}`);
  }
}
