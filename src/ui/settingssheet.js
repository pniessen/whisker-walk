// The kept copies of the save and the "Delete my online data" words: lazy, in the sheet kit (src/ui/sheetkit.js), drawn
// only when the cloud-save sheet is open. Each function takes what it reads from homebase.js as one object, so the words
// and the markup are exactly what they were there. (The Settings card itself is drawn by homebase.js and settingsadvanced.js.)
import { escapeHtml } from '../game/util.js';

/** @typedef {{ kind: string, points: number | null, restorable?: boolean, newer?: boolean }} BackupInfo */
/** @param {{ progression: { backupInfo?: () => BackupInfo[] }, backupMsg?: string | null }} args */
export function renderBackups({ progression, backupMsg }) {
    /** @type {BackupInfo[]} */ let info = [];
    try { info = progression.backupInfo?.() ?? []; } catch { info = []; }
    const find = (/** @type {string} */ kind) => info.find((b) => b.kind === kind);
    const pts = (/** @type {BackupInfo} */ b) => (b.points === null ? '' : ` <small class="sync-backup-pts">(${escapeHtml(b.points)} 🐾)</small>`);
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

// "Delete my online data": the confirm card, and the line for each answer.
const KEEPS = 'The game on this device stays as it is, except that your friend name is cleared. This can’t be undone.';
export function onlineDeleteAsk(/** @type {string | null | undefined} */ code) {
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
/** @param {{ outcome: string, player?: string, save?: string }} res @param {boolean} [touch] */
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
