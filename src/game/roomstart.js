// Private rooms: gathering a start and launching the room's walk (split out of rooms.js's createRooms,
// a pure move). The mutable room state stays in rooms.js; it is reached through the accessors in `env`.
import { CATALOG } from '../progression.js';
import { safeRemoteName } from '../net.js';
import { seedFromCode } from '../rng.js';
import { note } from '../diagnostics.js';
import { phrase } from '../clanphrases.js';
import { decideLobbyEvent, unknownPlaceFrom, pickRoomStart, walkersIn, START_GATHER_MS, MEMBER_GATHER_MS } from './lobby.js';

/** @typedef {{ net: ReturnType<typeof import('../net.js').createNet>, code: string, roster: { playerId?: string, petName?: string }[], pair: boolean, lastStateAt: Record<string, number>, hosted?: boolean, toldOlder?: boolean }} PendingRoom */
/** @typedef {{ room: PendingRoom | null, proposals: NonNullable<Parameters<typeof pickRoomStart>[0]>, timer: ReturnType<typeof setTimeout> }} Gathering */

/** @param {{ pid: string, progression: ReturnType<typeof import('../progression.js').createProgression>, startWalk: (opts: import('../types/gamenet.js').RoomWalkOpts) => unknown, prefetchArea: (a: string) => void, getSession: () => unknown, toast?: (t: string) => void, getIsTouch: () => boolean, say: (t: string) => void, notifyRoomChange: () => void, getPendingRoom: () => PendingRoom | null, getGathering: () => Gathering | null, setGathering: (g: Gathering | null) => void, getStartingWalk: () => PendingRoom | null, setStartingWalk: (r: PendingRoom | null) => void }} env */
export function createRoomStart(env) {
  const { pid, progression, startWalk, prefetchArea, getSession, toast, getIsTouch, say, notifyRoomChange } = env;
  const starting = () => env.getStartingWalk() !== null && env.getStartingWalk() === env.getPendingRoom();

  function clearGathering() {
    const gathering = env.getGathering();
    if (!gathering) return false;
    clearTimeout(gathering.timer);
    env.setGathering(null);
    return true;
  }

  // Start this member's half of a room walk. An area I haven't unlocked is
  // rendered for this one walk via the override instead of being forced onto
  // my save; an unlocked one becomes my area, as it always has.
  //
  // F6: the start may wait for the place to load. A slow device stays on
  // "Starting…" and joins the walk late; one whose place does not come
  // ('failed': walk.js has said the gentle line), or whose start was dropped
  // or busy, stays home and in the room, and its next Explore gets the usual
  // "X is exploring" answer. A start that throws or rejects is noted, never
  // thrown. setArea runs before startWalk: a place changed during the wait is
  // how startWalkWhenReady knows to drop it.
  /** @param {{ area: string, dusk: boolean, seed: number }} p */
  async function startRoomWalk({ area, dusk, seed }) {
    clearGathering();
    const room = env.getPendingRoom();
    env.setStartingWalk(room);
    notifyRoomChange();
    try {
      let opts;
      if (progression.isUnlocked('areas', area)) {
        progression.setArea(area);
        // setArea may refuse (it checks the edition itself); if it did, walk
        // the room's place by override rather than whatever the save holds,
        // so this device never builds a different place from its partner's.
        if (progression.state.area === area) opts = { duskMode: dusk, roomSeed: seed };
        else opts = { duskMode: dusk, roomSeed: seed, areaOverride: area };
      } else {
        opts = { duskMode: dusk, roomSeed: seed, areaOverride: area };
      }
      await Promise.resolve(startWalk(opts));
    } catch (err) {
      console.warn('Whisker Walk: a room walk did not start', err);
      note('room', err);
    } finally {
      if (env.getStartingWalk() === room) env.setStartingWalk(null); // a newer room's start is its own
      notifyRoomChange();
    }
  }

  // Collect `proposal`, opening the gather window if none is open. When the
  // window closes, every device in the room starts the same proposal.
  /** @param {NonNullable<Parameters<typeof pickRoomStart>[0]>[number]} proposal */
  function gather(proposal) {
    prefetchArea(proposal.area);
    const open = env.getGathering();
    if (open) {
      open.proposals.push(proposal);
      return;
    }
    const room = env.getPendingRoom();
    const ms = /** @type {NonNullable<typeof room>} */ (room).net.isHost() ? START_GATHER_MS : MEMBER_GATHER_MS;
    env.setGathering({
      room,
      proposals: [proposal],
      timer: setTimeout(() => {
        const g = env.getGathering();
        env.setGathering(null);
        if (!g || getSession() || env.getPendingRoom() !== g.room) return;
        const winner = pickRoomStart(g.proposals);
        if (winner) startRoomWalk(winner);
        else notifyRoomChange();
      }, ms),
    });
    notifyRoomChange(); // "Starting…"
  }

  // The home base's Start in a room, from anyone in it (v21 Play together):
  // propose a walk in MY area with a fresh seed, and gather. A host whose phone
  // is asleep no longer strands the room. False (and nothing sent) when there
  // is no room, a walk is running, or a start is already being gathered: a
  // second press, or a press after someone else's Start was heard.
  /** @param {{ area: string, dusk?: boolean }} p */
  function startRoomTogether({ area, dusk }) {
    const room = env.getPendingRoom();
    if (!room || env.getGathering() || starting() || getSession()) return false;
    // Someone in the room is already out walking: starting now would put us
    // in two different worlds in one room. Say so instead.
    const walkers = walkersIn(room.lastStateAt, room.roster.map((p) => p?.playerId), pid, Date.now());
    if (walkers.length) {
      const who = room.roster.find((p) => p?.playerId === walkers[0]);
      const name = safeRemoteName(who?.petName, 'Your friend'); // another device's name: never shown raw
      try { toast?.(`${name} is exploring. ${getIsTouch() ? 'Tap' : 'Click'} Explore when they’re back.`); } catch { /* a toast is never worth a crash */ }
      return false;
    }
    // The player id is mixed in so two presses in the same millisecond still
    // propose different seeds (only the winner's is ever used).
    const seed = (seedFromCode(room.code) ^ seedFromCode(pid) ^ Date.now()) >>> 0;
    const proposal = { from: pid, area, dusk: !!dusk, seed };
    // Gathering opens BEFORE the send: the fake hub delivers synchronously, and
    // a reply proposal must land in this window, not open a second one.
    gather(proposal);
    room.net.sendEvent({ v: 1, id: pid, type: 'walk-config', area, dusk: !!dusk, seed });
    // A host still running the previous version ignores a member's walk-config
    // but answers a walk-request with its own walk-config, which this member
    // then gathers (the host's id wins), so both share the host's world. A
    // current host is already gathering and ignores the request.
    if (!room.net.isHost()) room.net.sendEvent({ v: 1, id: pid, type: 'walk-request', area, dusk: !!dusk });
    return true;
  }

  // Every member is idle on the home base screen with this handler wired up
  // via setupRoomNet, so hearing someone's Start is what actually launches
  // their walk — there's no separate "join the walk" click. The rules (whose
  // proposal counts, and when) are lobby.js's decideLobbyEvent.
  /** @param {Parameters<typeof decideLobbyEvent>[0]} ev */
  function handleLobbyEvent(ev) {
    // A start already on its way (its place loading) takes no other.
    const room = env.getPendingRoom();
    if (!room || starting()) return;
    const ctx = {
      roster: room.roster,
      selfId: pid,
      inWalk: !!getSession(),
      knownAreas: Object.keys(CATALOG.areas),
      unlockedAreas: progression.state.unlocked.areas,
    };
    const d = decideLobbyEvent(ev, ctx);
    if (!d) {
      // A Start for a place this build has never heard of: say so, once, rather than nothing.
      if (unknownPlaceFrom(ev, ctx)) say(phrase('coop.partnerNoPlace'));
      return;
    }
    if (d.kind === 'propose') gather(/** @type {import('../types/gamenet.js').Proposal} */ ({ from: d.from, area: d.area, dusk: d.dusk, seed: d.seed }));
    // A previous-version member asks the host instead of proposing.
    else if (d.kind === 'config') startRoomTogether(d);
  }

  return { clearGathering, startRoomTogether, handleLobbyEvent, starting };
}
