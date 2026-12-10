// What game/rooms.js asks of the server for a room, lifted out of createRooms: the private-room calls
// (src/cloud.js coop_room_*), the cat's public profile push, and opening a hosted room.

import { rankFor } from '../progression.js';
import { generateRoomCode } from '../net.js';
import { note } from '../diagnostics.js';
import { catProfileFields, scarKey } from '../customcats.js';

/**
 * What a private (typed) room asks of the server: this cat's id and secret go with every call. A device
 * with no cloud, or a server without migration 0010, answers { ok: false, status: 'offline' }.
 * @returns {import('../types/net.js').RoomApi}
 */
export function createRoomApi(/** @type {import('../types/gamenet.js').RoomApiDeps} */ { getCloud, pid, getPsecret }) {
  /** @param {'coopRoomOpen' | 'coopRoomJoin' | 'coopRoomKick' | 'coopRoomLeave'} fn @param {...string} args */
  async function ask(fn, ...args) {
    const cloud = getCloud();
    if (!cloud || typeof cloud[fn] !== 'function') return { ok: false, status: 'offline' };
    const r = await cloud[fn](pid, getPsecret(), ...args);
    return { ok: r?.status === 'ok', status: String(r?.status ?? 'offline'), topic: r?.topic };
  }
  return {
    open: (code) => ask('coopRoomOpen', code),
    join: (code) => ask('coopRoomJoin', code),
    kick: (code, target) => ask('coopRoomKick', code, target),
    leave: (code) => ask('coopRoomLeave', code),
  };
}

// The server checks a cat's secret against its profile row, so for a typed room the row must be there
// before the first call (a just-named cat). Waits for the push, but never longer than 4 s.
export async function profileThere(/** @type {import('../types/gamenet.js').PushProfile} */ pushProfileNow) {
  let timer;
  await Promise.race([pushProfileNow(), new Promise((resolve) => { timer = setTimeout(resolve, 4000); })]);
  clearTimeout(timer);
}

// Why a join failed, in the one word the home base can say something kind about: the server's answer is
// in the error (net.js's transport throws 'room <status>').
export function failReason(/** @type {import('../types/gamenet.js').RpcError} */ err) {
  const m = /^room (busy|removed|bad-code|denied|full)$/.exec(String(err?.message ?? ''));
  return m ? m[1] : 'failed';
}

// The host's new room: the device makes the code (crypto); a transport with a server registers it, and
// another code is made if it is taken (a few tries: 887 million codes, so a second try is already rare).
// A transport with no server (a test's) just takes the code. Resolves with the code; throws 'room <status>'.
export async function openHostedRoom(/** @type {Pick<import('../types/net.js').Transport, 'open'>} */ transport) {
  for (let tries = 0; ; tries++) {
    const code = generateRoomCode();
    const opened = transport.open ? await transport.open(code) : { ok: true, status: 'ok' };
    if (opened.ok) return code;
    if (opened.status !== 'taken' || tries >= 4) throw new Error('room ' + opened.status);
  }
}

// Cloud profile push (Task 3): publishes what's currently equipped under this device's playerId/secret.
// Guarded on MP and on having a pet name — an unnamed pet was never walk-together-visible either, so
// there's nothing meaningful to publish yet. Fire-and-forget with a console-only catch, same pattern as
// sync.autoSync: profile visibility lagging by one push is fine, but it must never block or throw into a
// caller. Returns the push's promise (resolved even on failure, since the catch below handles it) rather
// than nothing: most callers still fire-and-forget it, but homebaseCloud.addFriendByCode awaits it so a
// just-named pet's profile row exists before the friend-code flow's recordGreet call.
export function makeProfilePusher(/** @type {import('../types/gamenet.js').ProfilePusherDeps} */ { MP, pid, progression, getCloud, getPsecret }) {
  return function pushProfileNow() {
    if (!MP) return Promise.resolve();
    const st = progression.state;
    if (!st.petName) return Promise.resolve();
    const cloud = getCloud();
    if (!cloud) return Promise.resolve();
    const fields = catProfileFields(st, progression.catScars(scarKey(st)));
    return cloud.pushProfile({
      playerId: pid,
      secret: getPsecret(),
      petName: st.petName,
      breed: fields.breed,
      accessories: {
        ...fields.accessories,
        // The clan pick rides the PUBLIC profile row (not the room roster) so a
        // sibling's device can read it (colonysync.js); null before a pick.
        // No reader iterates this object's keys.
        home: st.clanPick?.mine ?? null,
      },
      rankTitle: rankFor(st.lifetimePoints).title,
    }).then(() => true, (err) => {
      // Resolves false on a failed push (never rejects), so a caller that
      // cares (the clan pick) can try again; every other caller ignores it.
      console.warn('Whisker Walk: pushProfile failed', err);
      note('cloud', err);
      return false;
    });
  };
}
