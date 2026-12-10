// The start-up side of the rarely opened home sheets (review E, 2026-12-06): a slot and a loader, nothing else.
// The Journal's page tables (every place's finds, jobs and hints), the things-to-wear page and the gift-code form
// are drawn only when their sheet is open, so they live in one lazy chunk (src/ui/sheetkit.js) that
// homebase.js fetches the first time the Menu is shown (a tile is one tap away) and again, if it is not here yet, when
// such a sheet is asked for: the sheet then shows one "Opening..." line and draws itself the moment the chunk arrives.
// Nothing here may import sheetkit.js statically; test/sheetseam.test.js reads the source to keep it so.
//
// Under vitest the kit is imported at once (top-level await), so every test that draws these sheets sees them
// the moment it asks, as it did when they were static; test/sheetseam.test.js empties the slot to test the late path.
import { note } from '../diagnostics.js';
export { frameMap } from './mapframe.js'; // the map's first framing, which must not wait for the kit (Change place)
export const sheets = { kit: /** @type {typeof import('./sheetkit.js') | null} */ (import.meta.env.MODE === 'test' ? await import('./sheetkit.js') : null) };
let loading = /** @type {Promise<typeof import('./sheetkit.js')> | null} */ (null);

/** The kit, fetched once; a failed fetch (offline) is tried again at the next ask. */
export function loadSheetKit() {
  if (sheets.kit) return Promise.resolve(sheets.kit);
  loading ??= import('./sheetkit.js').catch((err) => { loading = null; throw err; });
  return loading.then((k) => (sheets.kit = k));
}

let failed = false; // the last fetch failed: the next draw says so once, and the draw after that tries again

/** A sheet whose kit has not arrived: when it does, `render` runs if the sheet is still `open`; returns the one line shown meanwhile. */
export function lateSheetHtml(/** @type {() => unknown} */ open, /** @type {() => void} */ render) {
  if (failed) { failed = false; return '<section class="sheet-loading"><p role="status">Couldn’t open this just now. Try again.</p></section>'; }
  loadSheetKit().then(() => { if (open()) render(); }, (err) => { note('ui', err); failed = true; if (open()) render(); });
  return '<section class="sheet-loading"><p role="status">Opening…</p></section>';
}

let prefetched = false;
/** Once, when the browser is idle after home is first shown (`shown()`: never while a walk has the screen): fetch the kit. */
export function prefetchKitWhenIdle(/** @type {() => boolean} */ shown) {
  if (prefetched) return;
  prefetched = true;
  const go = () => { if (shown()) loadSheetKit().catch(() => {}); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2000);
}
export const forgetPrefetch = () => { prefetched = false; }; // for tests
