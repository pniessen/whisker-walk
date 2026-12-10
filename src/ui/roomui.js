// The room parts of Play together (ui/homebase.js), out of that file: the chip for one cat in the room's
// list, and typing a room code. The name is another device's, so it goes
// through safeRemoteName and is escaped; the id only ever goes into an attribute, escaped. The room's
// host (the child who tapped Start a room, `room.hosted`) also gets "Send away" on every other cat's chip:
// it asks the server (game/rooms.js kick), which keeps that cat out and moves the rest to a new channel.
// A pair room has no host to send anyone away.
import { escapeHtml } from '../escapehtml.js';
import { safeRemoteName, normalizeRoomCode, ROOM_CODE_LENGTH } from '../net.js';
import './roomui.css';

/**
 * @param {{ playerId?: string, petName?: string }} p a roster entry
 * @param {{ hosted?: boolean, pair?: boolean }} room rooms.getState()
 * @param {string} myId this device's player id
 */
export function rosterChipHtml(p, room, myId) {
  const name = safeRemoteName(p?.petName);
  const away = room.hosted && !room.pair && typeof p?.playerId === 'string' && p.playerId !== myId
    ? ` <button class="wt-kick" data-kick-id="${escapeHtml(p.playerId)}" aria-label="Send ${escapeHtml(name)} away">Send away</button>` : '';
  return `<span class="wt-roster-chip">🟢 ${escapeHtml(name)}${away}</span>`;
}

// What she typed in the room-code box, joined: the code is made of capitals only (spaces and dashes are
// dropped, so "abc def" works). Returns { ok, error }: error is a gentle line for the home base, or null.
export async function joinTypedRoom(/** @type {{ join(code: string): Promise<{ ok: boolean, reason?: string }> }} */ rooms, /** @type {unknown} */ text) {
  const code = normalizeRoomCode(text);
  if (code.length !== ROOM_CODE_LENGTH) return { ok: false, error: `Enter the ${ROOM_CODE_LENGTH}-character room code.` };
  const res = await rooms.join(code);
  if (res.ok) return { ok: true, error: null };
  if (res.reason === 'busy') return { ok: false, error: 'That is a lot of tries. Wait a few minutes, then try again.' };
  if (res.reason === 'removed') return { ok: false, error: 'That room is not open to you.' };
  return { ok: false, error: 'Could not join that room — check the code and try again.' };
}
