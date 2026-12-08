// The Board console's profiles as the game's players (src/players.js: up to MAX_PLAYERS cats on one device, one
// active at a time, switched by writing the small index and reloading). Each Board profile gets its own cat: the
// first profile the game ever sees keeps the cat already here, a new profile starts a new player, and a profile seen
// before plays its own cat again. The map (profile id -> player id) is a kept key, so it travels in the Board save
// (src/board/save.js) and a fresh cat does not lose it. Pure; the console calls stay in src/board/boot.js.
import { readIndex, setActive, addPlayer } from '../players.js';

export const PROFILE_MAP_KEY = 'whisker-walk-board-profiles';

/** { profileId: playerId } from the raw store; {} for anything else. */
export function readMap(/** @type {{ getItem: (k: string) => string | null }} */ raw) {
  try {
    const v = JSON.parse(raw.getItem(PROFILE_MAP_KEY) ?? '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([k, p]) => typeof k === 'string' && typeof p === 'string'));
  } catch { return {}; }
}

/**
 * What to do for the Board's active profile, given the map and the players index.
 * -> { do: 'stay' } | { do: 'adopt' } (map this profile to the player who is playing) | { do: 'switch', id }
 *    | { do: 'add' } (start a new player for this profile) | { do: 'full' } (no room for another player)
 * @param {Record<string, string>} map
 * @param {string | null | undefined} profileId
 * @param {{ active: string, players: { id: string }[] }} index
 * @param {number} maxPlayers
 * @param {string} [kind]  Board's player type ('profile', 'guest', 'ai'). A Guest gets a fresh id every launch, so
 *   it never gets a cat of its own and is never remembered: it plays the cat that is active (nothing added, nothing lost).
 */
export function decide(map, profileId, index, maxPlayers, kind = 'profile') {
  if (!profileId || kind !== 'profile') return { do: 'stay' };
  const mine = map[profileId];
  if (mine && index.players.some((p) => p.id === mine)) return mine === index.active ? { do: 'stay' } : { do: 'switch', id: mine };
  // Never seen (or its player was removed). The first profile ever keeps the cat already here; any later one gets
  // a cat of its own, never another child's.
  const mapped = new Set(Object.values(map).filter((id) => index.players.some((p) => p.id === id)));
  if (mapped.size === 0) return { do: 'adopt' };
  if (index.players.length >= maxPlayers) return { do: 'full' };
  return { do: 'add' };
}

/**
 * Carries out decide() on the raw store. -> true when the page must reload to play as another player.
 * @param {Storage} raw
 * @param {string} profileId
 * @param {ReturnType<typeof decide>} plan
 * @param {string} saveKey
 */
export function apply(raw, profileId, plan, saveKey) {
  const map = readMap(raw);
  const write = (/** @type {string | undefined} */ id) => raw.setItem(PROFILE_MAP_KEY, JSON.stringify({ ...map, [profileId]: id }));
  if (plan.do === 'adopt') { write(readIndex(raw).active); return false; }
  if (plan.do === 'switch') return setActive(raw, plan.id);
  if (plan.do === 'add') {
    const r = addPlayer(raw, { saveKey });
    if (!r.ok) return false;
    write(r.id);
    return true;
  }
  return false;
}
