// Colony sync's read of the partner's clan pick, with its own once-a-minute and retry clock. Lifted out of colonysync.js.
import { isPlayerId } from '../colony.js';
/** @typedef {import('../types/colonysync.js').ColonyCloud} ColonyCloud */

// The partner's clan pick is read from their profile at most this often.
export const PICK_FETCH_MS = 60_000;
// A failed partner-pick fetch is retried after PICK_RETRY_MS, doubling each
// failure in a row up to PICK_FETCH_MS; a success goes back to once a minute.
export const PICK_RETRY_MS = 5_000;

export function createPartnerPick(/** @type {{ progression: import('../types/colonysync.js').ColonySyncDeps['progression'], warnOnce: (key: string, detail: unknown) => void }} */ { progression, warnOnce }) {
  // The partner-pick fetch: when it was last ATTEMPTED (success or not), and
  // for whom, so a failing server is tried at most once a minute.
  let lastPickTry = -Infinity;
  let lastPickFor = /** @type {string | null} */ (null);
  let pickFails = 0;      // failed fetches in a row, for lastPickFor

  // The partner's clan pick. Each device publishes its own pick as `home`
  // inside the `accessories` jsonb of its PUBLIC profile row (rooms.js
  // pushProfileNow), so reading it needs no SQL step: both devices already
  // push that row and upsert_profile stores any jsonb. A paired pull reads the
  // partner's row at most once a minute (and at once for a new partner, or on
  // a freshPick pull such as joining the siblings' room); after a failure it
  // tries again sooner (PICK_RETRY_MS, doubling, up to the minute). A row with no valid
  // `home` (an old build, or no pick yet) NEVER clears the cached pick for the
  // same partner: only a valid pick replaces it. A NEW partner resets the
  // cache first (progression.setPartnerClanPick). Nothing goes on
  // the co-walk wire. Two devices can briefly disagree on the patrol's name (a
  // stale cache, or a room friend who isn't the partner); that is cosmetic.
  // Any failure is swallowed: a pick never fails a pull.
  async function fetch(/** @type {ColonyCloud} */ cloud, /** @type {string} */ partnerId) {
    if (!isPlayerId(partnerId)) return;
    const now = Date.now();
    if (partnerId !== lastPickFor) pickFails = 0;
    const wait = pickFails > 0 ? Math.min(PICK_FETCH_MS, PICK_RETRY_MS * 2 ** (pickFails - 1)) : PICK_FETCH_MS;
    if (partnerId === lastPickFor && now - lastPickTry < wait) return;
    lastPickFor = partnerId;
    lastPickTry = now;
    try {
      const rows = await cloud.fetchProfiles([partnerId]);
      pickFails = 0;
      if (!Array.isArray(rows)) return; // "no row", silently
      const row = rows.find((/** @type {Record<string, unknown> | null} */ r) => r && typeof r === 'object' && r.player_id === partnerId);
      const acc = row && row.accessories;
      if (!acc || typeof acc !== 'object' || Array.isArray(acc)) return;
      const home = Object.hasOwn(acc, 'home') ? acc.home : null;
      // setPartnerClanPick sanitises: a new partner with no valid home resets the
      // cache to null for that partner; the same partner keeps their cached pick.
      progression.setPartnerClanPick(partnerId, home);
    } catch (err) {
      if (lastPickFor === partnerId) pickFails += 1;
      warnOnce('partner pick fetch failed', err);
    }
  }

  // The next fetch goes at once (a freshPick pull).
  function expire() { lastPickTry = -Infinity; }

  return { fetch, expire };
}
