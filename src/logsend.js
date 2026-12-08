// The one way a report row leaves the device (docs/telemetry.md): a plain POST of one row, or a small batch, to the
// project's REST endpoint for crash_reports or perf_reports, with the public key, asking for nothing back. Loaded only
// by the report chunks (src/crashlog.js, src/perfupload.js, src/telemetry.js), never on the start-up path.
//
// No cloud client (src/net.js) on purpose: the family build never makes one, and it still sends its reports, through a
// connect-src that names only this origin over https (docs/csp.md). Without the keys, offline, or for any other table:
// nothing. A failed send is dropped, never retried: a device that cannot reach the server simply stays quiet.

export const PRODUCTS = Object.freeze(['web', 'ios-app', 'board', 'family', 'swift', 'android']);
const TABLES = Object.freeze(['crash_reports', 'perf_reports']);
export const BATCH_MAX = 20;

/** The build mode (vite.config.js) -> the product a row is tagged with. The Board's family build counts as the Board. */
export function productOf(mode) {
  if (mode === 'ios') return 'ios-app';
  if (mode === 'board' || mode === 'board-family') return 'board';
  if (mode === 'family') return 'family';
  if (mode === 'android') return 'android';
  return 'web';
}

export const PRODUCT = productOf(import.meta.env?.MODE);

/** The build stamp ('abc1234 · 2026-12-06', '+' when the tree was dirty) as the table's build word ('abc1234.2026-12-06'); '' if it is not one. */
export function reportBuild(stamp) {
  const s = typeof stamp === 'string' ? stamp.replace(/\s*·\s*/g, '.') : '';
  return /^[A-Za-z0-9._+-]{1,40}$/.test(s) ? s : '';
}

/**
 * Posts rows to one report table. -> true when the server said yes; false for anything else (and never throws).
 * @param {string} table
 * @param {object | object[]} rows
 * @param {{ url?: string, key?: string, nav?: { onLine?: boolean } | null, fetchFn?: typeof fetch }} [opts]
 */
export async function postReport(table, rows, { url, key, nav = globalThis.navigator, fetchFn = globalThis.fetch } = {}) {
  try {
    const list = (Array.isArray(rows) ? rows : [rows]).filter((r) => r && typeof r === 'object').slice(0, BATCH_MAX);
    if (!TABLES.includes(table) || !list.length || !url || !key || nav?.onLine === false || typeof fetchFn !== 'function') return false;
    const res = await fetchFn(`${String(url).replace(/\/+$/, '')}/rest/v1/${table}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(list.length === 1 ? list[0] : list),
      keepalive: true, // a walk's last rows still go when the page is being hidden
      credentials: 'omit',
    });
    return !!res?.ok;
  } catch {
    return false;
  }
}

/** The game's sender: this build's project and key. `table` and the rows as postReport. */
export function reportSender({ url = import.meta.env?.VITE_SUPABASE_URL, key = import.meta.env?.VITE_SUPABASE_ANON_KEY, nav = globalThis.navigator, fetchFn = globalThis.fetch } = {}) {
  return (/** @type {string} */ table, /** @type {object | object[]} */ rows) => postReport(table, rows, { url, key, nav, fetchFn });
}
