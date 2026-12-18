// The loading screen's own tiny store (docs/superpowers/specs/2026-12-09-loading-screen-design.md): the splash runs
// before the save is read, so it keeps one localStorage key of its own, `ww.splash` = { next, style, coat }. `next` is
// the ending (1 to 5) the coming launch plays; `style` is the renderer that played last ('flat' | '3d'); `coat` is the
// player's own cat as five colours (no names, never cloud-synced, never part of the save). Anything missing or
// corrupt reads as the logo's cream cat and ending 1. Pure and tiny: this file is in the start-up chunk.

export const SPLASH_KEY = 'ww.splash';
export const ENDINGS = 5;
/** The logo's own cat: what a brand-new device (no cat yet) shows. */
export const LOGO_COAT = Object.freeze({ base: '#f1e0c2', belly: '#f1e0c2', stripe: '#d8bd8f', pattern: 'solid', eye: '#1c2431' });

/** The coat patterns the flat drawing has layers for (the cat builder's five, plus the ready-made calico's two-colour patches). */
export const PATTERNS = Object.freeze(['solid', 'stripes', 'points', 'patches', 'socks', 'calico']);
/** @typedef {{ base: string, belly: string, stripe: string, pattern: string, eye: string, patch2?: string }} SplashCoat */
/** @typedef {{ next: number, style: 'flat' | '3d' | null, coat: SplashCoat, known: boolean }} SplashRecord */

const HEX = /^#[0-9a-f]{6}$/i;

/** The ending after `n`, wrapping 5 to 1. @param {number} n */
export const followingEnding = (n) => (n % ENDINGS) + 1;

/** @param {unknown} n @returns {number} 1 to 5, else 1 */
export function cleanEnding(n) {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= ENDINGS ? n : 1;
}

/**
 * Which loading screen to play: `?splash=flat|3d` forces one for this page load; else the Settings choice kept in the record's `style`
 * ('flat' = Drawn, '3d' = 3D); else '3d' (the new default), falling back to Drawn if 3-D is unavailable or slow.
 * `?splash=off` or `?splash=plain` falls back to today's splash for a page load (not stored).
 * @param {string | null | undefined} query the page's `?splash=` value @param {SplashRecord} record @returns {'flat' | '3d' | null}
 */
export function wantedStyle(query, record) {
  if (query === 'flat' || query === '3d') return query;
  if (query === 'off' || query === 'plain') return null;
  return record.style ?? '3d';
}

/** What the Settings row shows as picked: the chosen one, else '' (its "Choose…" line), so that picking either one is a change the browser reports. @param {SplashRecord} record @returns {'flat' | '3d' | ''} */
export const shownStyle = (record) => record.style ?? '';

/** The Settings row: keeps the player's choice (anything but 'flat' or '3d' is ignored). @param {Pick<Storage, 'getItem' | 'setItem'> | null | undefined} storage @param {unknown} style @returns {boolean} whether it was kept */
export function chooseSplash(storage, style) {
  if (style !== 'flat' && style !== '3d') return false;
  writeSplash(storage, { style });
  return readSplash(storage).style === style;
}

/** All five colours valid, else the logo's cat (never half a coat). @param {unknown} raw @returns {SplashCoat} */
export function cleanCoat(raw) {
  const c = /** @type {Record<string, unknown> | null} */ (raw && typeof raw === 'object' ? raw : null);
  if (!c) return LOGO_COAT;
  const { base, belly, stripe, pattern, eye } = c;
  if (![base, belly, stripe, eye].every((x) => typeof x === 'string' && HEX.test(x))) return LOGO_COAT;
  const out = { base: /** @type {string} */ (base), belly: /** @type {string} */ (belly), stripe: /** @type {string} */ (stripe), pattern: typeof pattern === 'string' && PATTERNS.includes(pattern) ? pattern : 'solid', eye: /** @type {string} */ (eye) };
  const p2 = c.patch2; // the calico's second patch colour; anything but a plain colour is left out
  return typeof p2 === 'string' && HEX.test(p2) ? { ...out, patch2: p2 } : out;
}

/** @param {Pick<Storage, 'getItem'> | null | undefined} storage @returns {SplashRecord} */
export function readSplash(storage) {
  /** @type {unknown} */ let raw = null;
  try { raw = JSON.parse(storage?.getItem(SPLASH_KEY) ?? 'null'); } catch { raw = null; }
  const r = /** @type {Record<string, unknown> | null} */ (raw && typeof raw === 'object' ? raw : null);
  if (!r) return { next: 1, style: null, coat: LOGO_COAT, known: false };
  return { next: cleanEnding(r.next), style: r.style === 'flat' || r.style === '3d' ? r.style : null, coat: cleanCoat(r.coat), known: true };
}

/** Writes the record (nothing thrown: a full or blocked store just means the logo cat next time). @param {Pick<Storage, 'getItem' | 'setItem'> | null | undefined} storage @param {Partial<SplashRecord>} patch */
export function writeSplash(storage, patch) {
  if (!storage) return;
  const cur = readSplash(storage);
  const next = { next: cur.next, style: cur.style, coat: cur.coat, ...patch };
  try { storage.setItem(SPLASH_KEY, JSON.stringify({ next: next.next, style: next.style, coat: next.coat })); } catch { /* a full or blocked store */ }
}
