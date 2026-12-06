// The grown-ups' sheets' drawing (Settings, Sound & controls, For grown-ups and the kept copies of the save): lazy,
// in the sheet kit (src/ui/sheetkit.js), drawn only when one of those sheets is open. Each function takes what it reads
// from homebase.js as one object, so the words and the markup are exactly what they were there.
import { escapeHtml } from '../game/util.js';
import { SHEET_ICON, SHEET_NAME, GROWNUP_SHEETS } from './dressingroom.js';
import { settingsSwitchHtml } from './screencards.js';
import { line as tutorialLine } from '../tutorialwords.js';
import { tvState } from '../tvseam.js';
import { usageHtml } from '../usage.js';
import { BUILD_STAMP } from '../buildstamp.js';
import { seriesAvailable, seriesMode, SERIES_ON } from '../wordset.js';
import { asFiniteNonNeg } from '../progression.js';

export function renderBackups({ progression, backupMsg }) {
    let info = [];
    try { info = progression.backupInfo?.() ?? []; } catch { info = []; }
    const find = (kind) => info.find((b) => b.kind === kind);
    const pts = (b) => (b.points === null ? '' : ` <small class="sync-backup-pts">(${escapeHtml(b.points)} 🐾)</small>`);
    const rows = [];
    const cloudCopy = find('cloud');
    if (cloudCopy?.restorable) rows.push(`<button data-backup-restore="cloud">Undo the last cloud load${pts(cloudCopy)}</button>`);
    const resetCopy = find('reset');
    if (resetCopy?.restorable) rows.push(`<button data-backup-restore="reset">Bring back the save from before Start over${pts(resetCopy)}</button>`);
    const bad = find('unreadable');
    if (bad?.restorable) {
      rows.push('<p class="sync-backup-line">This device found a save it couldn’t open, and kept a copy.</p>'
        + `<button data-backup-restore="unreadable">Try to restore${pts(bad)}</button>`);
    } else if (bad?.newer) {
      rows.push('<p class="sync-backup-line">This device has a save from a newer version of the game. It’s kept safe: update the game to get it back.</p>');
    } else if (bad) {
      rows.push('<p class="sync-backup-line">This device found a save it couldn’t open, and kept a copy in case it can be fixed.</p>');
    }
    if (!rows.length && !backupMsg) return '';
    return `<div class="sync-backups">${rows.join('')}${backupMsg ? `<div class="tag">${escapeHtml(backupMsg)}</div>` : ''}</div>`;
}

export function renderControlsHtml({ settings, progression, canBuzz, getIsTouch, perfLogText, crashReportText }) {
    if (!settings) return '';
    const s = settings.all();
    const pct = Math.round(s.volume * 100);
    const musicPct = Math.round(s.musicVolume * 100);
    // The corner map's mode is kept on the save, not in settings, because
    // tapping the map during a walk flips the same value.
    const mapMode = progression.state.mapMode;
    return `
      <section class="settings-section"><h2>Sound &amp; controls 🔊</h2>
        <div class="settings-grid">
          <label class="settings-row settings-volume">
            <span class="settings-label">Volume</span>
            <input type="range" class="settings-range" id="set-volume" style="--fill:${pct}%" min="0" max="100" step="1" value="${pct}" />
            <span id="set-volume-value" class="settings-volume-value">${pct}%</span>
          </label>
          <label class="settings-row settings-volume">
            <span class="settings-label">Music 🎵</span>
            <input type="range" class="settings-range" id="set-music-volume" style="--fill:${musicPct}%" min="0" max="100" step="5" value="${musicPct}" />
            <span id="set-music-volume-value" class="settings-volume-value">${musicPct}%</span>
          </label>
          ${settingsSwitchHtml('set-muted', !!s.muted, 'Mute all sound')}
          ${canBuzz ? settingsSwitchHtml('set-haptics', s.haptics !== false, 'Vibration') : ''}
          ${settingsSwitchHtml('set-left-handed', !!s.leftHanded, 'Left-handed touch controls')}
          ${settingsSwitchHtml('set-invert-y', !!s.invertY, 'Invert look (Y axis)')}
          ${settingsSwitchHtml('set-zoom-buttons', !!s.zoomButtons, 'Zoom buttons on screen')}
          <label class="settings-row settings-quality">
            <span class="settings-label">Map</span>
            <select id="set-map-mode">
              <option value="north" ${mapMode === 'north' ? 'selected' : ''}>North up</option>
              <option value="turn" ${mapMode === 'turn' ? 'selected' : ''}>Turns with me</option>
            </select>
          </label>
          ${settingsSwitchHtml('set-reduced-motion', !!s.reducedMotion, 'Reduced motion')}
          <label class="settings-row settings-quality">
            <span class="settings-label">Holiday decorations</span>
            <select id="set-holiday">${['auto', 'christmas', 'hanukkah', 'off'].map((v) => `<option value="${v}"${s.holidayDecor === v ? ' selected' : ''}>${v === 'auto' ? 'Automatic' : v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select>
          </label>
          <label class="settings-row settings-quality">
            <span class="settings-label">Two-player couch mode</span>
            <select id="set-couch"><option>Off</option><option${s.couchMode ? ' selected' : ''}>On</option></select>
          </label>
          ${settingsSwitchHtml('set-split', s.splitScreen !== false, 'Split screen when the cats wander apart')}${settingsSwitchHtml('set-hide-chat', !!s.hideChat, 'Hide chat bubbles')}
          ${settingsSwitchHtml('set-tv-mode', !!(tvState.on || tvState.pending), tutorialLine('pad.settings.tv'))}
          <p class="settings-note" id="set-tv-note">${escapeHtml(tutorialLine('pad.settings.tv-note', { touch: !!getIsTouch() }))}</p>
          ${settingsSwitchHtml('set-crash-upload', s.crashUpload === true, tutorialLine('settings.crash-upload'))}
          <p class="settings-note" id="set-crash-note">${escapeHtml(tutorialLine('settings.crash-upload-note'))}</p>
          <button type="button" id="set-crash-copy" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine('settings.crash-copy'))}</span></button>
          <p class="settings-note" id="set-perf-note">${escapeHtml(tutorialLine('settings.perf-note'))}</p>
          <button type="button" id="set-perf-show" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine('settings.perf-show'))}</span></button>
          <button type="button" id="set-perf-copy" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine('settings.perf-copy'))}</span></button>
          <button type="button" id="set-perf-clear" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine('settings.perf-clear'))}</span></button>
          ${perfLogText === null ? '' : `<textarea id="set-perf-text" class="settings-crash-text" readonly rows="8">${escapeHtml(perfLogText)}</textarea>`}
          ${crashReportText === null ? '' : `<p class="settings-note">${escapeHtml(tutorialLine('settings.crash-copy-hint'))}</p><textarea id="set-crash-text" class="settings-crash-text" readonly rows="8">${escapeHtml(crashReportText)}</textarea>`}
        </div>
      </section>`;
}

export function renderGrownupsHtml({ availableSheets: on, replayNote }) {
    const rows = GROWNUP_SHEETS.filter((id) => on.includes(id))
      .map((id) => `<button class="hb-row" data-dr-sheet="${id}"><span class="hb-row-icon" aria-hidden="true">${SHEET_ICON[id]}</span>`
        + `<span class="hb-row-name">${escapeHtml(SHEET_NAME[id])}</span><span class="hb-row-go" aria-hidden="true">›</span></button>`).join('');
    return `
      <section class="hb-grownups"><h2>For grown-ups ⚙️</h2>
        <div class="hb-rows">${rows}
          <div class="settings-replay">
            <button type="button" id="set-replay-first" class="hb-row"><span class="hb-row-icon" aria-hidden="true">🎓</span><span class="hb-row-name">${escapeHtml(tutorialLine('guide.replay'))}</span><span class="hb-row-go" aria-hidden="true">›</span></button>
            ${replayNote ? `<p class="settings-note" id="set-replay-note" role="status">${escapeHtml(tutorialLine('guide.replay-set'))}</p>` : ''}
          </div>
        </div>
      </section>`;
}

function freshSlot() {
    try {
      const v = globalThis.localStorage?.getItem('whisker-walk-fresh-backup');
      return v ? `<button id="btn-fresh-back" class="danger">${v.startsWith('{"role":"swap"') ? 'Switch back to the other cat' : 'Bring back my old cat'}</button>` : '';
    } catch { return ''; }
}

function playersHtml(list) {
    if (!list) return '';
    const rows = list.length > 1 ? `<div class="hb-players" role="group" aria-label="Players on this device">`
      + list.map((p) => `<button type="button" class="hb-row" data-switch-player="${escapeHtml(p.id)}"${p.active ? ' aria-current="true" disabled' : ''}>`
        + `<span class="hb-row-name">${escapeHtml(p.label)}${p.active ? ' (playing now)' : ''}</span><span class="hb-row-go" aria-hidden="true">${p.points} 🐾</span></button>`).join('')
      + '</div>' : '';
    return rows ? `<h3 class="hb-players-title">Players on this device</h3>${rows}` : '';
}

function familyWordsHtml(progression) {
    if (seriesAvailable()) {
      return `${settingsSwitchHtml('set-family-words', seriesMode() === SERIES_ON, 'Family words')}
          <p class="settings-note" id="set-family-note">Your family code turned these on. Switching changes only the words. Nothing is lost.</p>`;
    }
    if (progression.state.wordSet === SERIES_ON) {
      return '<p class="settings-note" id="set-family-locked">This save was made with the family words. Type the family code in Gift code to see them on this device.</p>';
    }
    return '';
}

export function renderSettingsHtml({ settings, progression, players }) {
    if (!settings) return '';
    const s = settings.all();
    return `
      <section class="settings-section"><h2>Game settings ⚙️</h2>
        <div class="settings-grid">
          ${familyWordsHtml(progression)}
          ${settingsSwitchHtml('set-show-tips', s.showTips !== false, tutorialLine('settings.tips'))}
          ${progression.saveWriteFailed ? `<p class="settings-note" id="set-save-note" role="status">${escapeHtml(tutorialLine('settings.save-failed'))}</p>` : ''}
        </div>
        <h3 class="settings-group">Advanced</h3>
        <div class="settings-grid settings-advanced">
          ${settingsSwitchHtml('set-perf-readout', !!s.perfReadout, 'Performance readout (fps counter)')}
          <label class="settings-row settings-quality">
            <span class="settings-label">Graphics quality (changes next time you explore)</span>
            <select id="set-quality">
              <option value="auto" ${s.quality === 'auto' ? 'selected' : ''}>Auto</option>
              <option value="high" ${s.quality === 'high' ? 'selected' : ''}>High detail</option>
              <option value="low" ${s.quality === 'low' ? 'selected' : ''}>Low detail</option>
              <option value="bare" ${s.quality === 'bare' ? 'selected' : ''}>Smoothest (older iPads)</option>
            </select>
          </label>
        </div>${usageHtml(progression.state.usage, { visits: progression.state.visits, walks: Object.values(progression.state.walks ?? {}).reduce((a, b) => a + asFiniteNonNeg(b, 0), 0) })}
        <p class="settings-note" id="hb-build">Build ${escapeHtml(BUILD_STAMP)}</p>
        <button id="btn-reset" class="danger">Start over</button>
        <button id="btn-fresh" class="danger">Start a fresh cat</button>${freshSlot()}${playersHtml(players)}
      </section>`;
}

// "Delete my online data": the confirm card, and the line for each answer.
const KEEPS = 'The game on this device stays as it is, except that your friend name is cleared. This can’t be undone.';
export function onlineDeleteAsk(code) {
    return {
      text: 'Delete this device’s online data?',
      note: code
        ? `Deletes the cloud save and photo album under the code ${code}, and this device’s cat profile, friends and colony sharing. ${KEEPS} Another device linked to the same save code will upload the save again, unless you unlink it or delete there too.`
        : `Deletes this device’s cat profile, friends and colony sharing. ${KEEPS}`,
      yes: 'Yes, delete it',
      danger: true,
    };
}
const NOTHING = 'Nothing was deleted.';
export function onlineDeleteMessage({ outcome, player, save }, touch) {
    if (outcome === 'done') return 'Done. Your online data is deleted. To play together again, pick a friend name in Play together.';
    if (outcome === 'unavailable') return `Deleting isn’t switched on yet. ${NOTHING}`;
    if (outcome === 'denied') return `The cloud wouldn’t let this device delete it. ${NOTHING}`;
    if (outcome === 'busy') return `The cloud is busy right now — try again later. ${NOTHING}`;
    if (outcome === 'partial') {
      const playerGone = player === 'ok' || player === 'none';
      const again = `${touch ? 'Tap' : 'Click'} Delete my online data again to finish.`;
      return playerGone
        ? `The cat profile, friends and colony sharing are deleted, but the cloud save isn’t yet. ${again}`
        : `The cloud save is deleted and this device is unlinked, but the cat profile, friends and colony sharing aren’t yet. ${again}`;
    }
    return `Could not reach the cloud — check your connection and try again. ${NOTHING}`;
}

// What each kept copy's confirm says.
export const BACKUP_ASK = {
    cloud: { text: 'Undo the last cloud load?', note: 'This device goes back to what it had before. Photos don’t come back.', yes: 'Yes, undo it' },
    reset: { text: 'Bring back the save from before Start over?', note: 'It replaces what’s on this device now.', yes: 'Yes, bring it back' },
    unreadable: { text: 'Try to restore the save this device kept?', note: 'It replaces what’s on this device now.', yes: 'Yes, try it' },
};
