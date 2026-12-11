// The home screen's settingsview part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { escapeHtml } from '../game/util.js';
import { CATALOG, asFiniteNonNeg } from '../progression.js';
import { listPlayers, setActive } from '../players.js';
import { settingsSwitchHtml } from './screencards.js';
import { seriesAvailable, seriesMode, SERIES_ON } from '../wordset.js';
import { note } from '../diagnostics.js';
import { line as tutorialLine } from '../tutorialwords.js';
import { tvState } from '../tvseam.js';
import { readSplash, shownStyle } from '../splash/store.js';
import { safeStorage } from '../safestorage.js';
import { HOLIDAY_DECOR } from '../settings.js';
import { clanPickerModel, clanLineHtml, woodsOpen } from './clanpicker.js';

export function createHomeSettingsView(ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { album, canBuzz, getIsTouch, players, progression, reducedNow, reload, rooms, settings, sync } = P;

  // Day / Dusk, at the top of Settings: the one place it is chosen. Dusk needs
  // the Glow Collar, so without it the choice shows greyed and says so (hidden,
  // she could never find out dusk exists). id dusk-toggle is the real control
  // Start reads when it is on screen.
  /** @param {{ equipped: { collar?: string | null } }} s */
  function duskChoiceHtml(s) {
    const glow = s.equipped.collar === 'glow';
    return `<div class="hb-dusk${glow ? '' : ' off'}">
      <label class="hb-dusk-switch"><input type="checkbox" id="dusk-toggle" role="switch" aria-label="Explore at dusk"${glow ? '' : ' aria-describedby="dusk-why" disabled'} ${glow && S.duskWanted ? 'checked' : ''} /><span class="hb-dusk-day">☀️ Day</span><span class="hb-dusk-night">🌙 Dusk</span></label>
      ${glow ? '' : '<small class="hb-dusk-why" id="dusk-why">wear the Glow Collar</small>'}
    </div>`;
  }

  // Her clan in one line, the door to the clan cards (clanpicker.js).
  /** @param {Parameters<typeof clanPickerModel>[0] & Parameters<typeof woodsOpen>[0] & { colony?: { partner?: { petName?: unknown } | null } | null }} s */
  function clanRowHtml(s) {
    const partner = s.colony?.partner?.petName;
    return clanLineHtml(clanPickerModel(s), typeof partner === 'string' && partner ? partner : 'your partner', { canChoose: woodsOpen(s, CATALOG) });
  }

  // Settings ⚙️ (Task 6), in two halves since the navigation review: Sound &
  // controls (the children's: volume, music, mute, the touch and look
  // controls, the map, reduced motion, chat) and Game settings (the
  // grown-ups': the edition, graphics, the closed game-maker fold and Start over, last
  // with nothing under it). Only where each control is drawn changed: every
  // id and its wiring below is as it was. Every control applies live via
  // onSettingsChange — no reload, no walk restart. The volume slider is wired
  // separately (an 'input' listener below, not this delegated click handler)
  // so dragging it doesn't fight a render() every tick; the checkboxes and
  // Start-over button DO go through the normal click-then-render() path since
  // a discrete toggle has no drag to disrupt.
  function renderControls() {
    if (!settings) return '';
    const s = settings.all();
    const pct = Math.round(s.volume * 100);
    const musicPct = Math.round(s.musicVolume * 100);
    // The corner map's mode is kept on the save, not in settings, because
    // tapping the map during a walk flips the same value.
    const mapMode = progression.state.mapMode;
    const splash = shownStyle(readSplash(safeStorage()));
    return `
      <section class="settings-section"><h2>Settings ⚙️</h2>
        ${duskChoiceHtml(progression.state)}${clanRowHtml(progression.state)}
        <div class="settings-grid">
          ${settingsSwitchHtml('set-muted', !!s.muted, 'Mute all sound')}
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
          ${canBuzz ? settingsSwitchHtml('set-haptics', s.haptics !== false, 'Vibration') : ''}
          <label class="settings-row settings-quality">
            <span class="settings-label">Map</span>
            <select id="set-map-mode">
              <option value="north" ${mapMode === 'north' ? 'selected' : ''}>North up</option>
              <option value="turn" ${mapMode === 'turn' ? 'selected' : ''}>Turns with me</option>
            </select>
          </label>
          ${typeof WebGLRenderingContext === 'undefined' ? '' : settingsSwitchHtml('set-walk-map', !!s.walkMap, 'Walk-around map')}
          ${typeof WebGLRenderingContext === 'undefined' ? '' : `<label class="settings-row settings-quality"><span class="settings-label">Map style</span><select id="set-map-style"><option value="diorama"${s.mapStyle === 'board' ? '' : ' selected'}>Diorama</option><option value="board"${s.mapStyle === 'board' ? ' selected' : ''}>Board</option></select></label>`}
          ${settingsSwitchHtml('set-show-tips', s.showTips !== false, tutorialLine('settings.tips'))}
          ${settingsSwitchHtml('set-zoom-buttons', !!s.zoomButtons, 'Zoom buttons on screen')}
          <label class="settings-row settings-quality">
            <span class="settings-label">Fights</span>
            <select id="set-fights"><option>Dance</option><option${s.fightButtons ? ' selected' : ''}>Buttons</option></select>
          </label>
          <label class="settings-row settings-quality">
            <span class="settings-label">Holiday decorations</span>
            <select id="set-holiday">${HOLIDAY_DECOR.map((v) => `<option value="${v}"${s.holidayDecor === v ? ' selected' : ''}>${v === 'auto' ? 'Automatic' : v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select>
          </label>
          <label class="settings-row settings-quality">
            <span class="settings-label">Loading screen</span>
            <select id="set-splash">${splash ? '' : '<option value="" disabled selected>Choose…</option>'}<option value="flat"${splash === 'flat' ? ' selected' : ''}>Drawn</option><option value="3d"${splash === '3d' ? ' selected' : ''}>3D</option></select>
          </label>
          ${settingsSwitchHtml('set-left-handed', !!s.leftHanded, 'Left-handed touch controls')}
          ${settingsSwitchHtml('set-reduced-motion', !!s.reducedMotion, 'Reduced motion')}
          ${settingsSwitchHtml('set-hide-chat', !!s.hideChat, 'Hide chat bubbles')}
          ${progression.saveWriteFailed ? `<p class="settings-note" id="set-save-note" role="status">${escapeHtml(tutorialLine('settings.save-failed'))}</p>` : ''}
        </div>
        ${H.settingsAdv.html({
          s, tvOn: !!(tvState.on || tvState.pending), touch: !!getIsTouch(), familyWords: familyWordsHtml(), codeDoor: H.availableSheets().includes('code'), replayNote: !!S.replayNote, cloudOn: !!sync?.available,
          tail: `<button id="btn-reset" class="danger">Start over</button>
        <button id="btn-fresh" class="danger">Start a fresh cat</button>${freshSlot()}${playersHtml()}`,
          maker: { perfReadout: !!s.perfReadout, usage: progression.state.usage, usageTotals: { visits: progression.state.visits, walks: Object.values(progression.state.walks ?? {}).reduce((a, b) => a + asFiniteNonNeg(b, 0), 0) } },
        })}
      </section>`;
  }

  // Start a fresh cat (src/ui/freshcat.js, a lazy chunk): only the two doors are here. Bring back my old cat shows once a
  // fresh cat has been started (the rollback slot is there); a slot made by that very button's swap says so.
  const freshSlot = () => {
    try {
      const v = globalThis.localStorage?.getItem('whisker-walk-fresh-backup');
      return v ? `<button id="btn-fresh-back" class="danger">${v.startsWith('{"role":"swap"') ? 'Switch back to the other cat' : 'Bring back my old cat'}</button>` : '';
    } catch { return ''; }
  };
  /** @param {boolean} back */
  const openFresh = (back) => import('./freshcat.js')
    .then((m) => m[back ? 'openBack' : 'open']({ ...H.catApi, progression, album, reload, doc: document, storage: () => globalThis.localStorage, rooms: () => rooms?.getState?.(), notice: H.showNotice, reduced: reducedNow }))
    .catch((err) => note('ui', err));

  // More than one player on this device (src/players.js): New player (now in the My cat sheet) keeps this player exactly as is and
  // starts a brand-new one; Switch player lists everyone on the device, tap to switch. Both only write the
  // small player list and reload (New player is in the My cat sheet). Hidden when the page could not set up its own storage per player.
  const playerList = () => (players ? listPlayers(players.raw, { saveKey: players.saveKey, nameOf: (id) => CATALOG.cats[id]?.name ?? null }) : []);
  function playersHtml() {
    if (!players) return '';
    const list = playerList();
    const rows = list.length > 1 ? `<div class="hb-players" role="group" aria-label="Players on this device">`
      + list.map((p) => `<button type="button" class="hb-row" data-switch-player="${escapeHtml(p.id)}"${p.active ? ' aria-current="true" disabled' : ''}>`
        + `<span class="hb-row-name">${escapeHtml(p.label)}${p.active ? ' (playing now)' : ''}</span><span class="hb-row-go" aria-hidden="true">${p.points} 🐾</span></button>`).join('')
      + '</div>' : '';
    return rows ? `<h3 class="hb-players-title">Players on this device</h3>${rows}` : '';
  }
  /** @param {string} id */
  function switchPlayerTo(id) {
    if (!players || !setActive(players.raw, id)) { H.showNotice?.('Could not switch players here. Nothing was changed.'); return; }
    reload();
  }

  // The family's words (src/serieslock.js): a switch once this device can show them. A save made with
  // them, opened on a device that cannot, says so once; any other locked device shows nothing at all.
  function familyWordsHtml() {
    if (seriesAvailable()) {
      return `${settingsSwitchHtml('set-family-words', seriesMode() === SERIES_ON, 'Family words')}
          <p class="settings-note" id="set-family-note">Your family code turned these on. Switching changes only the words. Nothing is lost.</p>`;
    }
    if (progression.state.wordSet === SERIES_ON) {
      return '<p class="settings-note" id="set-family-locked">This save was made with the family words. Type the family code in Gift code to see them on this device.</p>';
    }
    return '';
  }
  Object.assign(H, { renderControls, openFresh, playerList, switchPlayerTo });
}
