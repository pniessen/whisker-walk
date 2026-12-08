// "Advanced settings": the closed fold at the bottom of the Settings card (src/ui/homebase.js). It holds the rarely used rows and
// everything that was For grown-ups: graphics, invert look, TV mode, couch mode, the send-reports switch, the family words, the
// Gift code door and Do the first lesson again, the nested "For the game maker" fold (src/ui/settingsmaker.js), and Start over /
// Start a fresh cat / Players last. Every id and its wiring are as they were; only where each is drawn changed.
// Whether it is open is kept here (closed on a fresh page load, kept open across render() once opened).
import { escapeHtml } from '../game/util.js';
import { line as tutorialLine, editionLine } from '../tutorialwords.js';
import { settingsSwitchHtml } from './screencards.js';
import { SHEET_ICON, SHEET_NAME } from './dressingroom.js';
import { createSettingsMaker } from './settingsmaker.js';

const SUMMARY = 'font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:#a8c0e0;padding:10px 0;min-height:44px;display:flex;align-items:center;cursor:pointer';

/** @param {{ toast?: ((msg: string) => void) | null, render: () => void }} deps */
export function createSettingsAdvanced(deps) {
  let open = false;
  const maker = createSettingsMaker(deps);
  return {
    maker,
    /** Open it (the Menu's For grown-ups door). */
    expand() { open = true; },
    /**
     * @param {{ s: ReturnType<ReturnType<typeof import('../settings.js').createSettings>['all']>, tvOn: boolean, touch: boolean, familyWords: string, codeDoor: boolean, replayNote: boolean, cloudOn?: boolean, tail: string, maker: Parameters<typeof maker.html>[0] }} p
     */
    html({ s, tvOn, touch, familyWords, codeDoor, replayNote, tail, maker: mk, cloudOn }) {
      return `<details class="settings-advanced-fold" id="settings-advanced"${open ? ' open' : ''}><summary style="${SUMMARY}">Advanced settings</summary>
        <div class="settings-grid settings-advanced">
          <label class="settings-row settings-quality">
            <span class="settings-label">Graphics quality (changes next time you explore)</span>
            <select id="set-quality">
              <option value="auto" ${s.quality === 'auto' ? 'selected' : ''}>Auto</option>
              <option value="high" ${s.quality === 'high' ? 'selected' : ''}>High detail</option>
              <option value="low" ${s.quality === 'low' ? 'selected' : ''}>Low detail</option>
              <option value="bare" ${s.quality === 'bare' ? 'selected' : ''}>Smoothest (older iPads)</option>
            </select>
          </label>
          ${settingsSwitchHtml('set-invert-y', !!s.invertY, 'Invert look (Y axis)')}
          ${settingsSwitchHtml('set-tv-mode', tvOn, tutorialLine('pad.settings.tv'))}
          <p class="settings-note" id="set-tv-note">${escapeHtml(tutorialLine('pad.settings.tv-note', { touch }))}</p>
          <label class="settings-row settings-quality">
            <span class="settings-label">Two-player couch mode</span>
            <select id="set-couch"><option>Off</option><option${s.couchMode ? ' selected' : ''}>On</option></select>
          </label>
          ${settingsSwitchHtml('set-split', s.splitScreen !== false, 'Split screen when the cats wander apart')}
          ${settingsSwitchHtml('set-crash-upload', s.crashUpload === true, tutorialLine('settings.crash-upload'))}
          <p class="settings-note" id="set-crash-note">${escapeHtml(tutorialLine('settings.crash-upload-note'))}</p>
          ${familyWords}
          <p class="settings-note" id="hb-edition">${escapeHtml(editionLine(!!cloudOn))}</p>
        </div>
        <div class="hb-rows">
          ${codeDoor ? `<button class="hb-row" data-dr-sheet="code"><span class="hb-row-icon" aria-hidden="true">${SHEET_ICON.code}</span><span class="hb-row-name">${escapeHtml(SHEET_NAME.code)}</span><span class="hb-row-go" aria-hidden="true">›</span></button>` : ''}
          <div class="settings-replay">
            <button type="button" id="set-replay-first" class="hb-row"><span class="hb-row-icon" aria-hidden="true">🎓</span><span class="hb-row-name">${escapeHtml(tutorialLine('guide.replay'))}</span><span class="hb-row-go" aria-hidden="true">›</span></button>
            ${replayNote ? `<p class="settings-note" id="set-replay-note" role="status">${escapeHtml(tutorialLine('guide.replay-set'))}</p>` : ''}
          </div>
        </div>
        ${maker.html(mk)}
        ${tail}
      </details>`;
    },
    /** Whether the click is the fold's summary or one of the game-maker tools. @param {import('../types/domevent.js').TargetEvent<PointerEvent>} e */
    owns(e) { return !!e.target.closest?.('#settings-advanced > summary, #settings-maker > summary, #set-crash-copy, #set-perf-show, #set-perf-copy, #set-perf-clear'); },
    /** True when the click was the fold's own summary or one of the game-maker tools. @param {import('../types/domevent.js').TargetEvent<PointerEvent>} e */
    async onClick(e) {
      if (e.target.closest?.('#settings-advanced > summary')) { open = !open; return true; } // the browser toggles it; we only remember
      return maker.onClick(e);
    },
  };
}
