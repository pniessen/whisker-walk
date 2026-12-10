// The cat's three action buttons, lifted out of createInteractions: meow (and the duet reply), pounce / climb /
// hop down, and the camera toggle. The keydown handler and the touch action cluster both call these.
//
// One factory over what they read (the progression, hud, audio, log, the player, the cat's voice, the live
// session through getSession()). Each takes a synchronous snapshot of the session at entry, as before, and
// doMeow's reply timeout re-reads getSession() so an ended walk stays silent. Nothing here assigns an outer binding.

import { callVoice, isChicken } from '../catvoice.js';
import { bestPerch, canReach, fenceRunning } from '../climbing.js';
import { placeArc, placeBudget, gentleHop } from '../placephysics.js';
import { climbArc } from '../climbarc.js';
import { FLAT_GROUND } from '../ground.js';
import { hasSkill } from '../skills.js';
import { pounceArc } from '../player.js';
import { bus } from '../events.js';
import { nowSec } from './util.js';
/** @typedef {import('../types/gameplay.js').PlaySession} PlaySession */
/** @typedef {import('../types/gameplay.js').SessionArg} SessionArg */

/** @typedef {{ progression: import('../types/gameplay.js').Progression, hud: import('../types/gameplay.js').Hud, audio: import('../types/gameplay.js').Audio, log: import('../types/gameplay.js').Log, player: import('../types/gameplay.js').Player, catVoice: (pitch?: number) => void, petNameFor(s: SessionArg, playerId: string): string, getSession: () => SessionArg | null }} ActionDeps */
/** @param {ActionDeps} deps */
export function createInteractActions({ progression, hud, audio, log, player, catVoice, petNameFor, getSession }) {
  // Bodies extracted out of the keydown handlers below (pure move — same
  // logic, no behavior change) so both the keyboard path and the touch
  // action-button path can invoke them. Callers are responsible for the
  // session/engagement/mode guards, exactly as the keydown handler always was.
  function doMeow() {
    const session = /** @type {PlaySession} */ (getSession());
    if (session.fair?.trick?.('flip')) return; // on the skateboard the meow button is the kickflip (src/skate/)
    catVoice();
    bus.emit('tip:did', { id: 'call' }); // she knows how to call a cat over
    bus.emit('guide:did', { what: 'meow' }); // the guided walk's guide answers
    session.cueAsk?.(); // the meow is asking (?cues=1): the open step climbs one rung of the help ladder
    // v18 Far Call ('far-call'): the same meow, carried farther — strays AND
    // curious critters in the outer band come over to see who shouted
    // (movement only; see straycats.reactToMeow and critters.reactToMeow).
    // The critter half is CF-5, added once critters.js came into scope.
    //
    // The skill is read locally and the broadcast below is unchanged with or
    // without it — no new event kind, no new field — so a co-walker who has
    // not earned it sees exactly today's meow. The remote path
    // (game/netevents.js) deliberately keeps calling reactToMeow with `far`
    // off, because the wire event carries no skill information and inventing
    // one would be the protocol change the spec's non-goals rule out.
    const farCall = hasSkill(progression.state, 'far-call');
    session.critters.reactToMeow(session.cat.position, { far: farCall });
    session.farm?.reactToMeow(session.cat.position); // a cow moos back
    session.fair?.meow?.(session.cat.position); session.story?.meow(session.cat.position); // a visitor at the fair says hello; a place story hears it
    if (session.strayCats.reactToMeow(session.cat.position, { far: farCall }) > 0) {
      setTimeout(() => { const now = getSession(); if (now) callVoice(audio, isChicken(now.cat?.userData?.breed) ? 'hagrid' : 'tabby'); }, 350); // a reply from a friend
    }
    if (session.net) {
      session.net.sendEvent({
        v: 1,
        id: session.playerId,
        type: 'meow',
        breed: session.cat.userData.breed,
        pos: [session.cat.position.x, session.cat.position.z],
      });
    }
    // duet: replying while a nearby remote meow's 3s window is open
    if (session.duetWindow && nowSec() <= session.duetWindow.until) {
      const withId = session.duetWindow.withId;
      session.duetWindow = null;
      log.awardOnce('duet', `duet-${withId}`, `a harmonized duet with ${petNameFor(session, withId)} 🎶`);
      catVoice(1.26); // layered on top of the normal-pitch meow just played above
      if (session.net) session.net.sendEvent({ v: 1, id: session.playerId, type: 'duet', withId });
    }
  }

  // A perch climb or hop down, DRAWN as a jump (climbarc.js): render only, the logical move above is already done.
  // None in reduced motion. avatar.js plays the pounce pose and the one landing thump off session.climbT.
  function startClimbJump(/** @type {PlaySession} */ session, /** @type {import('three').Vector3} */ from, /** @type {import('three').Vector3} */ to) {
    if (session.reducedMotion) return;
    const breed = session.cat?.userData?.breed;
    const base = placeArc(pounceArc(progression.state, { reducedMotion: false }), session.areaId, breed);
    const g = gentleHop(session.areaId, breed); // Hagrid on the Moon: a gentler drawn hop (placephysics.js)
    const arc = climbArc(from, to, g ? { ...base, apexMul: g.height, durMul: g.hang } : base);
    player.startClimb?.(arc);
    session.climbT = arc.dur;
  }

  function doPounceOrClimb() {
    const session = /** @type {PlaySession} */ (getSession());
    // A rival's chase is a 0.65s scamper that owns the cat's position; a climb
    // or pounce pressed mid-scamper would be overwritten (and could strand the
    // cat at perch height outside the border).
    if (session.chasing) return;
    // Under the sea (the Reef) there is no pounce hop: the same button is the kick, held (game/walk.js hands the player the place's float row).
    if (player.canFloat) return;
    // The Fairground's rides (src/fairlive.js) answer first: a seat in reach,
    // a hop from seat to seat, or getting off. Everywhere else, and beside a
    // ride with no seat in reach, this is false and the ordinary jump runs.
    // Never while the moves are busy: a press on a crossing or mid-hop is
    // theirs, and boards no ride.
    if (!session.traversal?.busy && session.fair?.jump({ cat: session.cat, player, session })) {
      catVoice();
      bus.emit('guide:did', { what: 'pounce' });
      return;
    }
    // Then the moves (src/traversallive.js): a leap, a drop or a climb-up at
    // a spot the area places, a look across one she cannot take yet, or
    // anything at all while she is on a crossing or in a hop. NO_TRAVERSAL
    // (every shipped area) is false, and the ordinary jump runs.
    if (session.story?.jump()) return; // a place story's own use of the button (src/placestory/)
    if (session.traversal?.jump({ cat: session.cat, player, session })) { bus.emit('guide:did', { what: 'pounce' }); return; }
    // Look for a NEW perch reachable from wherever the cat is right now —
    // canReach uses player.perchY, which still holds the current perch's
    // height while perched (it's only zeroed by the hop-down branch below),
    // so a chain of perches within the climb budget can be walked upward with
    // repeated presses of this same key, never dropping to the ground in
    // between. That budget is 1.6m a hop for an unskilled cat and rises with
    // Spring Paws / Sure Claws (climbing.js's climbBudget composes the two by
    // max). bestPerch prefers the HIGHEST reachable candidate (drops are
    // always "reachable" per canReach, so a naive first-match pick could
    // shadow a higher chain-mate with a lower one) — climbs beat drops
    // whenever both are in reach. Hopping down (or off a perch with nothing
    // else in reach) is the fallback.
    //
    // v18 CF-10a: this call passed four arguments, so bestPerch fell back to
    // its no-skills default and Spring Paws and Sure Claws did nothing in the
    // running game. The budget is computed HERE, per press, off the live save
    // rather than captured at walk start, so a skill earned mid-walk raises
    // the cat's reach on the very next hop.
    //
    // v18 Task 3.1 Fence Runner: the second reachability path, handed in as
    // an option rather than folded into the budget (see climbing.js's header
    // on why a horizontal rule cannot be a climb budget). It only does
    // anything when the cat is ALREADY perched — bestPerch checks that
    // itself off `session.perched` — so an unskilled hop and a grounded hop
    // both behave exactly as they do today. Read live off the save, same as
    // the budget above, so the 25th vantage perch enables the wall-run on
    // the very next press.
    const budget = placeBudget(progression.state, session.areaId);
    // Gorge part 1 (R5): perch heights are metres above the ground at the
    // perch; bestPerch compares world heights and never leaves the cat's level.
    const ground = session.ground ?? FLAT_GROUND;
    const next = bestPerch(
      session.areaData.perches ?? [], session.cat.position, player.perchY, session.perched,
      budget,
      // v18 CF-9b: `state` is what makes the 49 gated `requires: 'sure-claws'`
      // perches visible — the scenery props (tree forks, fence tops, market
      // awnings, benches) that Sure Claws opens. Without it bestPerch filters
      // every one of them out and that half of the ability ships DEAD, which
      // is precisely the CF-10 failure this wave exists to finish cleaning up.
      // Read live off the save, same as the budget and the fence-run flag
      // above, so the 25th tip-over opens the trees on the very next press.
      { fenceRun: fenceRunning(progression.state), state: progression.state, ground, aim: session.errands?.hop?.aim() }, // (a hop course's glowing hoop wins the aim)
    );
    if (next) {
      // Did the wall-run pay for this hop? Asked exactly — "the ordinary
      // climb rule would have refused this one" — rather than by guessing
      // from the height difference, so a short level hop that was always
      // legal is not mislabelled. Computed BEFORE the position is moved.
      const dy = ground.flat ? 0
        : ground.y(next.x, next.z) - ground.y(session.cat.position.x, session.cat.position.z);
      const ranTheFence = !canReach(next, session.cat.position, player.perchY, budget, dy);
      session.perched = next;
      // jumped up with the stick still held: it holds her until it is let go (climbing.js stickTakesOff)
      session.perchHold = player.inputActive ? next : null;
      // and she stands still on it from this frame (avatar.js sets the same each frame), not a step on
      if (session.perchHold) player.speedFactor = 0;
      player.perchY = next.y; // relative: metres above the ground under the cat (R4)
      player.halt();
      const from = session.cat.position.clone();
      const drawn = session.cat.position.clone(); // where she is DRAWN now (a press mid-jump starts from here)
      session.cat.position.set(next.x, ground.flat ? next.y : ground.y(next.x, next.z) + next.y, next.z);
      startClimbJump(session, drawn, session.cat.position);
      catVoice();
      bus.emit('guide:did', { what: 'pounce' }); // the paw button did its thing
      // A puff of dust at the take-off point, so a wall-run reads as an
      // ability firing rather than as the cat merely not falling off.
      if (ranTheFence) session.fx?.burst(from, 0xd8cdb8, 6);
      if (next.vantage) {
        // v18 Task 1.4: a SECOND, dedicated tally recorded alongside the
        // award — deliberately not a retyping of it. The 'scenic' award type
        // is load-bearing elsewhere: GOAL_POOL's 'scenic-spots' goal
        // ("Visit 2 scenic spots") counts 'scenic' discoveries, so giving
        // perches their own award type would quietly make that goal harder
        // to complete. The award, its point value, the goal it advances and
        // the discovery-log line are all byte-identical to before; this call
        // only adds a lifetime perch count.
        //
        // It exists because feats.scenic conflates climbing to a perch with
        // visiting a viewpoint, and Spring Paws / Fence Runner are climbing
        // abilities: without this, ten scenic spots would hand out a
        // climbing ability to a player who never climbed anything.
        //
        // GATED ON THE AWARD ACTUALLY PAYING (v18 final review). awardOnce
        // returns 0 when the key was already seen this walk and the points
        // otherwise, so `paid > 0` is exactly "this perch is new this walk".
        // Tallying unconditionally made feats.perch farmable: climbing onto
        // one perch and hopping straight back down re-enters this branch
        // every time, so 100 taps of Space on the same walk-up-reachable
        // perch bought both Spring Paws (10) and Fence Runner (25) while the
        // deduped 'scenic' award paid only once. Riding the return value
        // inherits discoveries.js's per-walk per-key cap rather than
        // inventing a second bookkeeping scheme that could drift from it.
        //
        // Optional-called for the same reason discoveries.js's pay() does
        // it — a stand-in progression in a test need not implement it.
        const paid = log.awardOnce('scenic', `perch-${next.label}`, next.label);
        if (paid > 0) progression.recordFeat?.('perch');
      }
    } else if (session.perched) {
      const drawn = session.cat.position.clone();
      session.perched = null;                    // hop down
      player.perchY = 0; // onto the ground right below: the perch's own level (R5)
      session.fx.burst(session.cat.position, 0xcbb8a0, 8);
      startClimbJump(session, drawn, session.cat.position.clone().setY(ground.flat ? 0 : ground.y(session.cat.position.x, session.cat.position.z)));
    } else if (session.pounceCooldown <= 0 && !player.swimming) {
      // v18 CF-9a: Spring Paws' OTHER half — "your pounce jump goes markedly
      // higher". Until now that clause described nothing: pounce() was a
      // purely horizontal lunge and the cat's Y was pinned to perchY, so
      // only the climb-budget half of the ability existed. player.pounceArc
      // supplies the hop height; player.js owns the arc itself (and the
      // argument for why it is a render offset rather than a perch height).
      //
      // Read HERE, per press, off the live save — the same discipline as
      // `budget` above rather than a value captured at walk start, so Spring
      // Paws earned mid-walk lifts the very next pounce.
      //
      // session.reducedMotion is walk.js's once-per-walk snapshot of
      // settings.reducedMotion; main.js's zoomies sparkle trail reads the
      // same field. Going through the session (rather than injecting
      // `settings` into this module) keeps the setting read off the 60Hz
      // path and out of this factory's dependency list, and a stand-in
      // session without the field simply reads as "motion allowed".
      const arc = placeArc(pounceArc(progression.state, { reducedMotion: session.reducedMotion }), session.areaId, session.cat?.userData?.breed);
      player.pounce(arc);
      audio.pounceWhoosh();
      // 0.3s is also the hop's duration (POUNCE_HOP_TIME) — the arc is tied
      // to this pose window on purpose, so the paws touch down on the frame
      // game/avatar.js plays the landing thump. Changing one means changing
      // the other.
      session.pounceTime = arc.time; // 0.3 s, or the place's own (the Moon's hop hangs longer: placephysics.js)
      session.pounceCooldown = 1.2;
      bus.emit('guide:did', { what: 'pounce' }); // the guided walk's step 5
    }
  }

  // The 'lift' prompt (jobs/lift.js and the like): E climbs or hops to a spot, however the way up goes. `then` is what happens there.
  function doLift(/** @type {{ x?: number, y?: number, z?: number, then?: () => void }} */ t) {
    const session = /** @type {PlaySession} */ (getSession());
    if (t.x !== undefined && t.z !== undefined) {
      const ground = /** @type {import('../types/gameplay.js').Ground & { focus?: (y: number, x: number, z: number) => void }} */ (session.ground ?? FLAT_GROUND);
      const lie = (/** @type {number} */ x, /** @type {number} */ z) => (ground.flat ? 0 : ground.y(x, z));
      ground.focus?.(t.y ?? lie(t.x, t.z), t.x, t.z);
      const top = t.y ?? lie(t.x, t.z);
      const perch = top - lie(t.x, t.z) > 0.25 ? { x: t.x, z: t.z, y: top - lie(t.x, t.z) } : null; // (every lift aims at its perch's own spot)
      const { x, z } = t;
      const drawn = session.cat.position.clone();
      session.perched = perch;
      session.perchHold = perch && player.inputActive ? perch : null;
      player.perchY = perch?.y ?? 0;
      player.halt();
      session.cat.position.set(x, lie(x, z) + (perch?.y ?? 0), z);
      startClimbJump(session, drawn, session.cat.position);
      catVoice();
      bus.emit('guide:did', { what: 'pounce' });
    }
    t.then?.();
  }

  // E with no prompt beside something to get up on: do it rather than answer "nothing". -> whether she hopped.
  function doHopIfAny() {
    const session = /** @type {PlaySession} */ (getSession());
    if (session.cameraMode || session.freezeTime > 0 || session.chasing || session.perched || session.rest || player.canFloat) return false;
    const kind = session.traversal?.pressKind?.({ cat: session.cat, player, session });
    if (!kind) {
      const next = bestPerch(session.areaData?.perches ?? [], session.cat.position, player.perchY, session.perched,
        placeBudget(progression.state, session.areaId), { state: progression.state, ground: session.ground ?? FLAT_GROUND });
      if (!next || next.y <= player.perchY + 0.2) return false;
    } else if (kind === 'busy' || kind === 'look') return false;
    doPounceOrClimb();
    return true;
  }

  function doCameraToggle() {
    const session = /** @type {PlaySession} */ (getSession());
    if (!session.cameraMode && session.fair?.trick?.('spin')) return; // and the camera button the spin
    session.cameraMode = !session.cameraMode;
    hud.setCamera(session.cameraMode);
  }

  return { doMeow, doPounceOrClimb, doCameraToggle, doLift, doHopIfAny };
}
