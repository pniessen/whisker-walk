// "For the game maker" in Game settings: the tools that are for the person who builds the game, not the children. One closed
// <details> holds the performance readout switch, the speed log (Show / Copy / Clear), the crash report copy, the usage line and
// the build number. The text boxes are state kept here because render() rebuilds the card; so is whether the fold is open
// (closed on every fresh page load, but kept open across the re-render after Show or Copy so the text box is visible).
import { escapeHtml } from '../game/util.js';
import { line as tutorialLine } from '../tutorialwords.js';
import { settingsSwitchHtml } from './screencards.js';
import { usageHtml } from '../usage.js';
import { BUILD_STAMP } from '../buildstamp.js';
import { note } from '../diagnostics.js';

const BUTTONS = '#set-perf-show, #set-perf-copy, #set-perf-clear';

/**
 * @param {{ toast?: ((msg: string) => void) | null, render: () => void }} deps
 */
export function createSettingsMaker({ toast, render }) {
  let open = false;
  let perfLogText = /** @type {string | null} */ (null);      // the speed log summary, or the CSV when the clipboard is not available
  let crashReportText = /** @type {string | null} */ (null);  // the Copy report text, shown in a box when the clipboard is not available
  /** @param {string} id @param {string} name */
  const btn = (id, name) => `<button type="button" id="${id}" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine(name))}</span></button>`;
  return {
    /** @param {{ perfReadout: boolean, usage: Parameters<typeof usageHtml>[0], usageTotals: Parameters<typeof usageHtml>[1] }} p */
    html({ perfReadout, usage, usageTotals }) {
      return `<details class="settings-maker" id="settings-maker"${open ? ' open' : ''}><summary style="cursor:pointer;font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:#a8c0e0;padding:10px 0;min-height:44px;display:flex;align-items:center">For the game maker</summary>
        <div class="settings-grid settings-advanced">
          ${settingsSwitchHtml('set-perf-readout', !!perfReadout, 'Performance readout (fps counter)')}
          ${btn('set-crash-copy', 'settings.crash-copy')}
          ${crashReportText === null ? '' : `<p class="settings-note">${escapeHtml(tutorialLine('settings.crash-copy-hint'))}</p><textarea id="set-crash-text" class="settings-crash-text" readonly rows="8">${escapeHtml(crashReportText)}</textarea>`}
          <p class="settings-note" id="set-perf-note">${escapeHtml(tutorialLine('settings.perf-note'))}</p>
          ${btn('set-perf-show', 'settings.perf-show')}${btn('set-perf-copy', 'settings.perf-copy')}${btn('set-perf-clear', 'settings.perf-clear')}
          ${perfLogText === null ? '' : `<textarea id="set-perf-text" class="settings-crash-text" readonly rows="8">${escapeHtml(perfLogText)}</textarea>`}
        </div>${usageHtml(usage, usageTotals)}
        <p class="settings-note" id="hb-build">Build ${escapeHtml(BUILD_STAMP)}</p>
      </details>`;
    },
    /** Returns true when the click was one of the maker's. @param {import("../types/domevent.js").TargetEvent<PointerEvent>} e */
    async onClick(e) {
      const t = e.target;
      if (t.closest?.('#settings-maker > summary')) { open = !open; return true; } // the browser toggles it; we only remember
      if (t.closest?.('#set-crash-copy')) {
        open = true;
        try { // the report (sanitised, bounded) is read from this device's crash log, in its own small chunk
          const m = await import('../crashlog.js');
          const text = m.reportText(globalThis.localStorage, BUILD_STAMP);
          let copied = false;
          try { await globalThis.navigator?.clipboard?.writeText(text); copied = true; } catch { copied = false; }
          if (copied) { crashReportText = null; toast?.(tutorialLine('settings.crash-copied')); } else crashReportText = text; // no clipboard (an iPad page): show it for a long-press copy
        } catch (err) { note('error', err); }
        render();
        return true;
      }
      if (t.closest?.(BUTTONS)) {
        open = true;
        const id = /** @type {HTMLElement} */ (t.closest(BUTTONS)).id;
        try { // the speed log is read from this device's own storage, in its own small chunk
          const m = await import('../perflog.js');
          const store = globalThis.localStorage;
          if (id === 'set-perf-clear') { m.clearRows(store); perfLogText = null; toast?.(tutorialLine('settings.perf-cleared')); }
          else {
            const rows = m.loadRows(store);
            if (id === 'set-perf-show') perfLogText = rows.length ? m.summaryLines(rows).join('\n') : tutorialLine('settings.perf-empty');
            else {
              let copied = false;
              try { await globalThis.navigator?.clipboard?.writeText(m.toCsv(rows)); copied = true; } catch { copied = false; }
              if (copied) { perfLogText = null; toast?.(tutorialLine('settings.perf-copied')); } else perfLogText = m.toCsv(rows); // no clipboard: show it for a long-press copy
            }
          }
        } catch (err) { note('error', err); }
        render();
        return true;
      }
      return false;
    },
  };
}
