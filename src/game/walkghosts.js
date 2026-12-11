// The ghost visits of a solo walk, lifted out of walk.js's createWalkLifecycle unchanged (engineering review F).
// What the lifecycle owned and spawnGhosts read (the cloud, the player id, the session store, the block list and the two
// ghost factories the place's pack brings) is passed in the first argument.

import { ownStream, GHOST_WANDER_SALT } from './walkconsts.js';
import { metOnly, deviceMetPlayers } from '../metplayers.js';
import { note } from '../diagnostics.js';

/** @typedef {import('../types/net.js').StrayCats} Strays */
/** @typedef {{ getCloud: () => ReturnType<typeof import('../cloud.js').createCloud> | null | undefined, pid: string, sessionStore: { isCurrent(s: unknown): boolean }, blockList: { has(id: string): boolean }, rollGhosts: typeof import('../ghosts.js').rollGhosts, createGhosts: typeof import('../ghosts.js').createGhosts }} GhostDeps */
// Ghost visits (Task 4): fetch this player's cross-walk friendships +
// their public profiles, roll which (if any) show up via rollGhosts, and
// spawn them into `mySession`'s scene. Called fire-and-forget from
// startWalk right after the session is built — `mySession` is captured
// up front (rather than reading the outer `session` variable at resolve
// time) so a slow response can't attach ghosts to a scene that's since
// been torn down (endWalk) or replaced by a different walk; every await
// re-checks `session === mySession` before touching anything.
/** @param {GhostDeps} deps @param {import('../types/session.js').WalkSession} mySession */
export async function spawnGhosts({ getCloud, pid, sessionStore, blockList, rollGhosts, createGhosts }, mySession) {
  const cloud = getCloud();
  if (!cloud) return;
  try {
    const rows = await cloud.fetchFriendships(pid);
    if (!sessionStore.isCurrent(mySession)) return;
    const greetsById = new Map();
    const allIds = [];
    for (const r of rows) {
      const otherId = r.a_id === pid ? r.b_id : r.a_id;
      allIds.push(otherId);
      greetsById.set(otherId, r.greets);
    }
    // Only players this device booped or added by code (src/metplayers.js):
    // anyone can write a friendships row naming this child.
    const otherIds = metOnly(deviceMetPlayers(), allIds);
    if (!otherIds.length) return;
    const profiles = await cloud.fetchProfiles(otherIds);
    if (!sessionStore.isCurrent(mySession)) return;
    const profileById = new Map(profiles.map((p) => [p.player_id, p]));
    const friends = otherIds
      .map((id) => ({ playerId: id, greets: greetsById.get(id) ?? 0, profile: profileById.get(id) }))
      // a friendship row with no matching profile (deleted/unpublished) can't be
      // visited; a blocked playerId (Task 3 — see src/blocklist.js) never spawns
      // as a ghost either, regardless of how many greets are on record.
      .filter((f) => f.profile && !blockList.has(f.playerId));
    const chosen = rollGhosts(Math.random, friends);
    if (!chosen.length) return;
    // v18 Gift Paws: if a stray was tapped at walk start to find one of
    // this player's stashed gifts, a ghost gets it instead — a friend
    // finding your present is the version of this the spec is actually
    // describing, and a stray is only the offline stand-in. The hand-over
    // clears the stray so exactly one holder exists; even if it did not,
    // progression.claimGift is the single gate on the payout.
    const handover = /** @type {Strays} */ (mySession.strayCats).strays.find((s) => s.foundGift)?.foundGift ?? null;
    if (handover) {
      for (const s of /** @type {Strays} */ (mySession.strayCats).strays) s.foundGift = null;
    }
    mySession.ghosts = createGhosts(
      mySession.scene,
      mySession.areaData,
      chosen.map((f) => ({
        playerId: f.playerId,
        petName: f.profile.pet_name,
        breed: f.profile.breed,
        accessories: f.profile.accessories,
        greets: f.greets,
      })),
      Math.random,
      {
        gift: handover,
        ground: mySession.ground,
        reducedMotion: !!mySession.reducedMotion,
        // Review S2: the wander rolls on a stream of the ghosts' own. Ghosts
        // visit solo walks only, so soloSeed is set; Math.random otherwise.
        wanderRng: mySession.soloSeed !== undefined
          ? ownStream(mySession.soloSeed, GHOST_WANDER_SALT)
          : Math.random,
      }
    );
    // Ghosts are the one mover class that arrives asynchronously, so they
    // cannot be registered in the startWalk pass with the cat, the strays
    // and the critters — they do it here, the frame they exist. The rig
    // reserves capacity for them (see MOVER_CAPACITY) and a follow() past
    // that ceiling is a silent no-op, so this cannot fail a walk. The
    // sessionStore.get() guard above is what keeps a slow fetch from registering
    // into a rig endWalk has already disposed.
    for (const ghost of /** @type {ReturnType<typeof import('../ghosts.js').createGhosts>} */ (mySession.ghosts).list) /** @type {{ follow(o: unknown): void }} */ (/** @type {unknown} */ (mySession.decals)).follow(ghost.group);
  } catch (err) {
    console.warn('Whisker Walk: ghost spawn failed', err);
    note('room', err);
  }
}
