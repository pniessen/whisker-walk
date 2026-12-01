// Player interactions and prompts, lifted out of main.js's init() closure.
//
// Two related layers live here:
//   * the action helpers (doMeow/doPounceOrClimb/doCameraToggle) plus
//     the touch dispatch that shares them with the keydown handler, and
//   * the per-frame prompt scan (updateInteractions/setPrompt) and the E-press
//     handler it feeds (handleInteract), together with the one shared stray
//     greet-award body (awardStrayGreet).
//
// The prompt/interact functions already took the live session `s` as their
// first argument. The action helpers instead read main.js's live `session`
// binding, which is now reached through the injected getSession() accessor —
// each takes a synchronous snapshot at entry so its body is unchanged, and
// doMeow's reply timeout still re-reads getSession() so an ended walk stays
// silent exactly as before.

import { callVoice, isChicken } from '../catvoice.js';
import { PERSONALITIES } from '../cat/brain.js';
import { bestPerch, canReach, fenceRunning } from '../climbing.js';
import { placeArc, placeBudget, gentleHop } from '../placephysics.js';
import { climbArc } from '../climbarc.js';
import { FLAT_GROUND } from '../ground.js';
import { hasSkill } from '../skills.js';
import { pounceArc } from '../player.js';
import { GIFT_LEAVE_RANGE } from '../gifts.js';
import { friendRungCrossed, isGrudgeableStray } from '../straycats.js';
import { isLegendaryName } from '../legendary.js';
import { shouldTurnHostile, SCUFFLE_COST, SCUFFLE_FREEZE } from '../enemies.js';
import { labelFor, critterLabel } from './labels.js';
import { questTrailStep } from '../questscent.js';
import { keySniff } from './autosniff.js';
import { canFeed, outsideTag, feedsHere } from '../colony.js';
import { CATALOG } from '../progression.js';
import { placeName } from '../edition.js';
import { isKittypetName } from '../straynames.js';
import { wanderStayLine, kittypetTamedLine, shedKittypetCollar } from '../housecats.js';
import { RANK_KEYS } from '../wordset.js';
import { PATROL_MIN } from '../clancats.js';
import { nowSec } from './util.js';
// Renamed on import: `drop` reads better as putDown beside pickUp.
import { pick as pickUp, drop as putDown, tickRain, carryLabel } from '../carry.js';
import { farmPromptText, farmObjective, hatAtDoor } from './farmplay.js';
import { fairPromptText } from './fairplay.js';
import { treatItemId } from '../marketnone.js';
import { JOB_WORDS } from '../farmwords.js';
import { knockNoun, propsFor } from '../propsets.js';
import { markKey, borderMarkId } from '../marks.js';
import { postNear, postsFor } from '../borderposts.js';
import { postStatus, promptFor } from '../bordercross.js';
import { gatewayNear, liveEndsFor, GATE_PREFETCH_REACH } from '../gateways.js';
import { gateStatus, gatePrompt } from '../gatecross.js';
import { phrase } from '../clanphrases.js';
import { tele } from '../telehook.js';
import * as THREE from 'three';
import { villagerPos } from '../critters.js';
import { startRest, REST_PROMPTS, REST_TOASTS, NAP_PURR_LEN, REST_REACH } from '../rests.js';
import { bus } from '../events.js';
import { note } from '../diagnostics.js';

// How far off the cat spots the Gorge's goat for the journal: past its 6 m
// notice (critters.js GOAT_NOTICE), so she sees it before it bolts.
export const GOAT_SPOT = 10;

// ---------------------------------------------------------------------------
// v20 "Ruffled Fur" — the constants this module owns.
//
// STRAY_PROMPT_RANGE is the shipped 2.5m greet reach, named rather than
// retyped because v20 gives the same slot a second prompt (the reconciliation)
// and the two must not drift apart — a treat you can only offer from closer
// than you can greet would be a bug nobody would find.
//
// SCUFFLE_RANGE is where a cross cat swats. Deliberately well inside
// STRAY_PROMPT_RANGE: the swat is the price of CROWDING a cross cat, so the
// reconciliation prompt has to be reachable from outside it — otherwise the
// only way to offer the treat would be to get swatted first, which inverts the
// whole beat. (Pressing E while frozen does work — main.js's KeyE handler has
// no freeze guard, unlike Space — so a player who gets it wrong is not locked
// out either.) The cost and the freeze are enemies.js's, not ours.
//
// TREAT_COST is the reconciliation price, and it is a decision, not a
// derivation: the user resolved the spec's open question by making the "gift"
// a TREAT BOUGHT WITH WHISKER POINTS at 10 points, deliberately the same 10
// AWARDS.gift pays for a gift found — you hand back exactly what a gift is
// worth. It is written as its own constant rather than read off AWARDS
// because AWARDS.gift is what a discovery PAYS and this is what a treat
// COSTS; test/interactions.test.js asserts the two are equal so the
// deliberate match cannot silently become a mismatch.
// ---------------------------------------------------------------------------
const STRAY_PROMPT_RANGE = 2.5;
// The guided first walk's steps 1 to 5 (game/guidewalk.js sets session.lesson).
const lessonOpen = (s) => s?.lesson?.open === true;

// Task 5 (the clanmates): the most a walk pays for each clan verb (touch noses for
// the first 4 clan cats, boop for 4, patrols for 2). A verb past its cap
// still happens; it just pays nothing. Counted in session.clanPaid.
export const CLAN_PAY_CAP = Object.freeze({ friend: 4, boop: 4, patrol: 2 });
// How close you stand to pet a tamed cat at home in the den.
const DEN_CAT_PET_RANGE = 2.2;
const SCUFFLE_RANGE = 1.4;
export const TREAT_COST = 10;
// v21 3b: how close a thing on the ground must be to pick it up in the mouth.
const CARRY_REACH = 1.2;
// v21 3b Task 10: how close a perched cat must be to something on its ledge
// to knock it off.
const KNOCK_REACH = 1.0;
// v21 3b Task 11: how close the cat must be to a post, trunk or bollard to
// scratch its mark into it (test/propsets.test.js places every markable's
// standing spot inside this).
const MARK_REACH = 1.2;
// v21 3b Task 12: how close the cat must be to one of a rival's border decals
// to scent over it.
const BORDER_MARK_REACH = 1.0;
// v21 3b Task 15: REST_REACH, how close the cat must be to a bowl, a dish or a
// cushion to drink, eat or nap there, is rests.js's (imported above; the
// Market's fountain and flour-sack finds read the same one).

// v21 3b ruling R42 — is the cat, or the thing in its mouth, over a raised
// deck (the seaside pier, the Docks bridges)? A drop is placed at ground
// height, which is under those boards. `s.carry.onDeck(x, z)` is the walk's
// own deck test (walk.js passes it in, the way it passes isWalkable to the
// rival and the dog), so this module never imports the world builder. A
// carry without one (a stand-in test session, the den) has no decks. The
// mouth point is where carryables.update last put the held mesh: at a deck's
// edge the cat can stand on the sand with its mouth over the boards.
function overDeck(s) {
  const onDeck = s.carry?.onDeck;
  if (typeof onDeck !== 'function') return false;
  const c = s.cat?.position;
  if (c && onDeck(c.x, c.z)) return true;
  const held = s.carry.mouth?.held;
  const at = !held ? null
    : held.toy ? s.toy?.mesh?.position
      : s.carry.items?.list.find((it) => it.id === held.id)?.mesh?.position;
  return !!at && Number.isFinite(at.x) && Number.isFinite(at.z) && onDeck(at.x, at.z);
}

const _vpos = new THREE.Vector3(); // scratch for villagerPos
const _yarnFrom = new THREE.Vector3(); // where a put-down yarn ball leaves the mouth

// Is this device's yarn ball lying within carry reach, slow enough to pick up
// (toy.js idleTime: slow and on the ground)? Not one in a mouth, not one that
// is a co-walker's (inactive here).
export function yarnInReach(s, catP) {
  const toy = s?.toy;
  if (!toy?.active || toy.held || !(toy.idleTime > 0)) return false;
  const p = toy.mesh.position;
  return Math.hypot(p.x - catP.x, p.z - catP.z) <= CARRY_REACH;
}

/** @param {any} opts */
export function createInteractions({
  // getIsTouch, not a captured boolean: a hybrid device upgrades into touch
  // mode mid-session (onFirstTouch), and setPrompt must see that upgrade.
  MP, pid, getCloud, getPsecret, getSession, getIsTouch,
  player, progression, log, hud, audio, catVoice, snapPhoto,
  petNameFor, completeBoop,
  // v21 Stream 2: game/colonysync.js. Optional (tests and a bare boot omit
  // it); the feed handler (feedStray) calls colonySync?.pushFeed, which is
  // fire-and-forget and a no-op while unpaired or offline.
  colonySync,
  // Border crossings: the crossing card's opener (game/crossing.js). Optional.
  askCrossing = () => {},
  // World map step 3: a gate's crossing card and its "Get it?" card
  // (game/crossing.js askGate / askGateBuy), and the place loader's prefetch
  // (main.js: areas.prefetch, which never throws). Optional.
  askGate = () => {},
  askGateBuy = () => {},
  prefetchArea = () => {},
}) {
  // The gate ends and border posts whose place beyond has been fetched, per
  // walk (session), by id.
  const gatesFetched = new WeakMap();
  // Nearing a gate she can go through or open (gateStatus 'go' or 'buy'), or
  // a border post she can go through (postStatus 'go', Task 10), the place
  // beyond starts downloading, once per end or post per walk.
  function prefetchNearGates(s, catP) {
    let done = gatesFetched.get(s);
    const fetch = (id, to) => {
      if (!done) { done = new Set(); gatesFetched.set(s, done); }
      done.add(id);
      prefetchArea(to);
    };
    const near = (p) => Math.hypot(p.x - catP.x, p.z - catP.z) <= GATE_PREFETCH_REACH;
    for (const end of liveEndsFor(s.areaId, CATALOG)) {
      if (done?.has(end.id) || !near(end)) continue;
      const kind = gateStatus(end, progression.state, CATALOG).kind;
      if (kind === 'go' || kind === 'buy') fetch(end.id, end.to);
    }
    for (const post of postsFor(s.areaId)) {
      if (done?.has(post.id) || !near(post)) continue;
      if (postStatus(post, progression.state, CATALOG, s.areaId).kind === 'go') fetch(post.id, post.to);
    }
  }
  // Bodies extracted out of the keydown handlers below (pure move — same
  // logic, no behavior change) so both the keyboard path and the touch
  // action-button path can invoke them. Callers are responsible for the
  // session/engagement/mode guards, exactly as the keydown handler always was.
  function doMeow() {
    const session = getSession();
    catVoice();
    bus.emit('tip:did', { id: 'call' }); // she knows how to call a cat over
    bus.emit('guide:did', { what: 'meow' }); // the guided walk's guide answers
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
    session.fair?.meow?.(session.cat.position); // a visitor at the fair says hello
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
  function startClimbJump(session, from, to) {
    if (session.reducedMotion) return;
    const breed = session.cat?.userData?.breed;
    const base = placeArc(pounceArc(progression.state, { reducedMotion: false }), session.areaId, breed);
    const g = gentleHop(session.areaId, breed); // Hagrid on the Moon: a gentler drawn hop (placephysics.js)
    const arc = climbArc(from, to, g ? { ...base, apexMul: g.height, durMul: g.hang } : base);
    player.startClimb?.(arc);
    session.climbT = arc.dur;
  }

  function doPounceOrClimb() {
    const session = getSession();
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
    const budget = /** @type {any} */ (placeBudget(progression.state, session.areaId));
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
      { fenceRun: fenceRunning(progression.state), state: progression.state, ground },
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

  function doCameraToggle() {
    const session = getSession();
    session.cameraMode = !session.cameraMode;
    hud.setCamera(session.cameraMode);
  }

  // Touch action-cluster/pause/prompt-pill dispatch — mirrors the same
  // session/engaged/mode guards the keydown handler below applies per key.
  function handleTouchAction(name) {
    const session = getSession();
    if (name === 'pause') {
      player.setTouchEngaged(false);
      // A hybrid device can upgrade into touch mode mid-walk while still
      // pointer-locked from before the upgrade — without this, ⏸ would
      // disengage touch but the mouse would stay captured and the pause
      // overlay's buttons would be unreachable.
      if (document.pointerLockElement) document.exitPointerLock();
      return;
    }
    if (!session || !player.engaged) return;
    if (name === 'pounce') {
      if (!session.cameraMode && session.freezeTime <= 0) doPounceOrClimb();
    } else if (name === 'meow') {
      doMeow();
    } else if (name === 'camera') {
      doCameraToggle();
    } else if (name === 'interact') {
      if (!session.prompt && session.job?.active) keySniff(session, () => {}); else handleInteract(session); // the pad's X with nothing to do, during a place job: the job's quiet ask (as the E-key sniff, no words)
    } else if (name === 'tapWorld') {
      if (session.cameraMode) snapPhoto(session);
    }
  }

  // touch has no E key — the prompt pill becomes tappable there (hud.js
  // strips the "E — " prefix and wires the tap to hud.onPromptTap above).
  function setPrompt(text) {
    hud.setPrompt(text, getIsTouch());
  }

  // ---------------------------------------------------------------------
  // v18 Task 2.3 — Twitchy Nose and Whisker Sense.
  //
  // Both are always-on PERCEPTION abilities, so neither hangs off a keypress:
  // they run from updateSenses below, called once a frame out of
  // updateInteractions. Both are throttled on wall-clock seconds rather than
  // a dt accumulator because updateInteractions is not handed a dt — the
  // per-walk timestamps live on the session, so they reset with the walk.
  //
  // Neither sends anything over the wire, and neither reads anything a
  // co-walker sent: a skilled and an unskilled player in the same room walk
  // see different trails and hear different pings, and the protocol is
  // unchanged. That is the spec's "abilities are local", intact.
  // ---------------------------------------------------------------------

  // How far the nose reaches. Deliberately wider than updateInteractions'
  // 7m/14m collectible REVEAL radius: the point of the ability is to be
  // pulled toward something you cannot see yet.
  const NOSE_RANGE = 22;
  // ...but the trail itself is short. See scent.trailTo — a full-length trail
  // to a 20m target reads as a paved road, not a scent.
  const NOSE_TRAIL_DIST = 6;
  const NOSE_REFRESH = 3.5;   // seconds between relays; decals live 4s
  const NOSE_RETRY = 1;       // cheaper re-check when nothing is in range

  const WHISKER_RANGE = 12;   // spec: "within ~12m of an unfound golden mouse"
  const WHISKER_MIN_GAP = 0.6;  // ping interval right on top of a mouse
  const WHISKER_MAX_GAP = 2.6;  // ...and at the very edge of range

  // The nearest collectible still on the ground, within `range`. A collected
  // one has had its mesh pulled from s.collectibleMeshes (handleInteract's
  // 'collect' branch, and netevents' remote-collect path), so that Map is the
  // authority on "not picked up yet" — including a collectible a co-walker
  // grabbed, which correctly stops drawing a trail to nothing.
  function nearestUncollected(s, catP, range) {
    let best = null;
    let bestD = range;
    for (const c of s.areaData.collectibles) {
      if (!s.collectibleMeshes.has(c.id)) continue;
      const d = Math.hypot(c.x - catP.x, c.z - catP.z);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  function updateSenses(s, catP) {
    const state = progression.state;
    const now = nowSec();

    // --- Twitchy Nose -------------------------------------------------
    if (hasSkill(state, 'twitchy-nose') && s.scent) {
      if (now >= (s.noseNextAt ?? 0)) {
        const target = nearestUncollected(s, catP, NOSE_RANGE);
        // Relaid from wherever the cat is NOW, so the trail keeps turning to
        // follow the player rather than pointing along a stale heading.
        const laid = target ? s.scent.trailTo(catP, target, { maxDist: NOSE_TRAIL_DIST }) : null;
        s.noseNextAt = now + (laid ? NOSE_REFRESH : NOSE_RETRY);
      }
    }

    // --- Quest scent trail --------------------------------------------
    // Not skill-gated and not stalking-gated: it is how the objective is
    // findable at all. Reduced motion halves the prints, never removes them.
    // updateInteractions carries no dt, so `since` is read off the same
    // wall clock the other sense throttles use.
    const sinceLay = now - (s.questTrailAt ?? -Infinity);
    const qt = questTrailStep({
      quest: s.quest, scent: s.scent, catPos: catP,
      since: sinceLay, reducedMotion: !!getSession?.()?.reducedMotion,
    });
    if (qt.laid) s.questTrailAt = now;

    // --- Whisker Sense ------------------------------------------------
    if (hasSkill(state, 'whisker-sense') && s.goldMice) {
      if (now >= (s.whiskerNextAt ?? 0)) {
        // The LIVE found list, re-read per ping. state.golden is the player's
        // own record of which mice they have caught, so a mouse already found
        // — this walk, a previous walk, or a save restored mid-session —
        // cannot ping. (goldMice.list is unfound-only by construction too;
        // this is the belt to that pair of braces. See goldmice.js.)
        const found = new Set(Array.isArray(state.golden) ? state.golden : []);
        const near = s.goldMice.nearestUnfound(catP, WHISKER_RANGE, found);
        if (near) {
          const closeness = 1 - near.dist / WHISKER_RANGE;    // 0 at the edge, 1 on top
          s.whiskerNextAt = now + WHISKER_MAX_GAP - (WHISKER_MAX_GAP - WHISKER_MIN_GAP) * closeness;
          // A sparkle a step out from the cat's nose, ON the bearing to the
          // mouse: the ping says "something is near", the shimmer says which
          // way. Never at the mouse itself — that would hand the player the
          // location outright and make the hunt a walk.
          const dx = near.mouse.x - catP.x;
          const dz = near.mouse.z - catP.z;
          const len = Math.hypot(dx, dz) || 1;
          const at = catP.clone();
          at.x += (dx / len) * 1.1;
          at.z += (dz / len) * 1.1;
          at.y += 0.45;
          s.fx?.shimmer(at, 0xf2c14e, 10);
          audio.whiskerPing(closeness);
        } else {
          s.whiskerNextAt = now + 0.5;
        }
      }
    }
  }

  // -------------------------------------------------------------------
  // v18 Task 3.2 — Gift Paws.
  //
  // Two halves, both here because this module owns the prompt scan and the
  // proximity grants: leaving a gift at a scenic spot (the E prompt below)
  // and a visitor turning up with one they found (claimFoundGift).
  //
  // Neither half sends or reads a network event. Real-time discovery by a
  // LIVE co-walker is deliberately NOT built — it would need a new broadcast
  // kind, which the wave's non-goals forbid. See src/gifts.js's header for
  // the full ruling.
  // -------------------------------------------------------------------

  // The nearest scenic spot the cat could stash something at: in range, and
  // not already holding one of this player's gifts. s.gifts.list is the
  // authority on "already holding one" — it is built from the save at walk
  // start and gains anything left during this walk, so the prompt can never
  // offer a spot twice.
  function openScenicNear(s, catP) {
    const taken = new Set(s.gifts.list.map((g) => g.spot));
    const g = s.ground ?? FLAT_GROUND; // R10: only a spot on her own level
    let best = /** @type {{ id: string, x: number, z: number, label?: string } | null} */ (null);
    let bestD = GIFT_LEAVE_RANGE;
    for (const sc of s.areaData.scenics ?? []) {
      if (taken.has(sc.id)) continue;
      // The Pines' island finds are not gift spots: with no stash there, no
      // ghost can ever bring a gift from it.
      if (sc.gifts === false) continue;
      const d = Math.hypot(sc.x - catP.x, sc.z - catP.z);
      if (d < bestD && g.sameLevel(catP.x, catP.z, sc.x, sc.z)) {
        bestD = d;
        best = sc;
      }
    }
    return best;
  }

  // A visitor (stray or ghost) hands over a gift this player stashed on an
  // earlier walk. `holder` is whichever object carries it, `who` is the
  // display name already decorated by the caller.
  //
  // progression.claimGift is the SINGLE gate: it removes the gift from the
  // save and returns false if it was not there, so a second frame inside the
  // 3m radius, a stray and a ghost both somehow holding it, or a save
  // reloaded mid-walk can none of them pay twice.
  function claimFoundGift(s, holder, who) {
    const gift = holder.foundGift;
    holder.foundGift = null;
    if (!gift || !progression.claimGift?.(gift.area, gift.spot)) return;
    log.awardOnce('gift', `gift-found-${gift.area}-${gift.spot}`,
      `${who} found the gift you left at ${gift.label}! 🎁`);
    const entry = s.gifts?.list?.find((g) => g.spot === gift.spot);
    if (entry) s.gifts.remove(entry);
    s.fx?.burst(holder.group.position, 0xe05a7a, 14);
  }

  // -------------------------------------------------------------------
  // v20 Ruffled Fur — the scuffle. Crowd a cross cat and it swats you.
  //
  // D6: built from what was then the ONE hostile mechanic in the game, the
  // old critter dog's scare (retired in v21 3b Task 16 — today's yard dog
  // freezes nobody) — freezeTime = 1.5, player.halt(), the `scared` pose and
  // a toast. Note the pose is not played here: avatar.js derives it from
  // s.freezeTime (`if (s.freezeTime > 0) pose = 'scared'`), so setting the
  // timer IS playing the pose. There are no hit points, no health bar and no way
  // to lose a walk. Everything genuinely new is the point cost (D3) and the
  // rate limit, both of which are enemies.js's.
  //
  // Called once per stray per frame out of updateInteractions' existing
  // stray loop, so it adds no second pass over 22 cats.
  // -------------------------------------------------------------------
  function maybeScuffle(s, stray, catP) {
    if (!stray.cross) return;
    // The guided first walk (steps 1 to 5): nobody swats a new child.
    if (lessonOpen(s)) return;
    // Clan Life Part 2: never beside a fight, nor while its challenge is up,
    // so a cross stray can't cost points while the kid is reading a move.
    if (s.fight || s.clanFight?.uiShowing) return;
    // GUARD ONE, which enemies.js explicitly leaves to the call site because
    // it is a session read that module has no handle on: never fire while
    // the player is already frozen. Without it, a cross cat you happen to be
    // standing next to would swat again the instant each 1.5s freeze expired
    // — a freeze-lock, and a drain on a player who is merely walking past.
    if (s.freezeTime > 0) return;
    if (stray.group.position.distanceTo(catP) >= SCUFFLE_RANGE) return;
    // GUARD TWO, and the ONLY thing permitted to authorise a deduction:
    // at most once per cat and at most SCUFFLE_MAX_PER_WALK (3) times per
    // walk. allowScuffle mutates on success — enemies.js models it on
    // walk.js's sendGate.allow for exactly this reason — so the rate limit
    // cannot be forgotten by a later edit at this site. A session with no
    // enemy log (a stand-in in a test) never scuffles at all.
    if (!s.enemies?.allowScuffle(stray.name)) return;

    audio.hiss();
    bus.emit('tip', { id: 'hiss', name: stray.name });
    s.fx?.burst(stray.group.position, 0xd8cdb8, 10);   // a dust-puff scuffle
    // D3, and the one place this wave is allowed to subtract. deductPoints
    // touches state.points ONLY and floors at zero — state.lifetimePoints,
    // the sole input to the rank ladder, is never touched, so a bad walk can
    // never demote a hard-won title. It returns what was ACTUALLY taken, so
    // a player already at zero gets the hiss and the freeze but no phantom
    // "-5", and the HUD counter is refreshed off the live save (main.js only
    // repaints it on a 'discovery' event, and a deduction is not one).
    const lost = progression.deductPoints?.(SCUFFLE_COST) ?? 0;
    if (lost > 0) hud.setPoints?.(progression.state.points);
    // The old dog scare's breed rule, verbatim: 'fearless' and 'steady' cats are
    // not cowed, so they skip the freeze/halt/toast block. What sits OUTSIDE
    // that block is deliberately the same shape too — the bark plays for
    // everyone, and so do the hiss, the dust and the cost. The special
    // governs the player's NERVE, which is precisely what the freeze models;
    // it is not a discount on the swat, and letting two breeds walk through
    // the feature for free would delete the sting D3 exists to deliver.
    const special = PERSONALITIES[s.cat.userData.breed]?.special;
    const paid = lost > 0 ? ` −${lost} 🐾` : '';
    if (special !== 'fearless' && special !== 'steady') {
      s.freezeTime = SCUFFLE_FREEZE;
      player.halt();                 // frozen means frozen — no sliding
      hud.toast(`${stray.name} swats you! You freeze.${paid} 🙀`);
    } else {
      hud.toast(`${stray.name} takes a swipe — you hold your ground.${paid}`);
    }
  }

  // Each area's markables, read once: propsFor hands back a fresh deep copy,
  // too dear for every frame. Curated data that never changes while the game
  // runs, so one copy per area serves every walk.
  const markablesByArea = new Map();
  function markablesIn(areaId) {
    let list = markablesByArea.get(areaId);
    if (!list) {
      list = propsFor(areaId).markables;
      markablesByArea.set(areaId, list);
    }
    return list;
  }

  // The nearest markable within MARK_REACH that has no uncontested scratch of
  // mine on it, or null. "Mine" is read off the marks renderer's own list,
  // which sync() rebuilds from the save whenever a mark is added and which
  // setContested updates when a rival scents one over — so no save copy is
  // made per frame. (A scratch on a current markable is always drawn, so the
  // list holds every one there is.)
  function markableToScratch(s, catP) {
    const drawn = s.playerMarks.list;
    let best = null;
    let bestD = MARK_REACH;
    const g = s.ground ?? FLAT_GROUND; // R10: only a post on her own level
    for (const m of markablesIn(s.areaId)) {
      const d = Math.hypot(m.x - catP.x, m.z - catP.z);
      if (d >= bestD || !g.sameLevel(catP.x, catP.z, m.x, m.z)) continue;
      const key = markKey({ kind: 'scratch', id: m.id });
      if (drawn.some((e) => e.key === key && !e.contested)) continue;
      best = m;
      bestD = d;
    }
    return best;
  }

  // The nearest of the rival's rendered border decals within BORDER_MARK_REACH
  // whose ring has no border mark of mine, as { index, ring, x, z } (index is
  // the decal's place in borderMarks.list, ring its place in the full ring:
  // they differ on the low tier), or null. "Mine" is read off the marks
  // renderer's list, as markableToScratch does: nothing is copied per frame.
  function borderDecalToScent(s, catP) {
    const decals = s.rival.borderMarks.list;
    const drawn = s.playerMarks.list;
    let best = /** @type {{ index: number, ring: unknown, x: number, z: number } | null} */ (null);
    let bestD = BORDER_MARK_REACH;
    const g = s.ground ?? FLAT_GROUND; // R10: only a mark on her own level
    for (let i = 0; i < decals.length; i++) {
      const d = decals[i];
      const dist = Math.hypot(d.x - catP.x, d.z - catP.z);
      if (dist >= bestD || !g.sameLevel(catP.x, catP.z, d.x, d.z)) continue;
      const key = markKey({ kind: 'border', id: borderMarkId(s.areaId, d.ring) });
      if (drawn.some((e) => e.key === key)) continue;
      best = { index: i, ring: d.ring, x: d.x, z: d.z };
      bestD = dist;
    }
    return best;
  }

  // A mark's `at`: now, or one past the same-key mark already in the save if
  // that one is newer (the clock stepped back). marks.js keeps the newer of two
  // same-key marks, so a re-mark stamped earlier would be dropped silently.
  function markStamp(s, key) {
    const prior = progression.marksIn(s.areaId).find((m) => markKey(m) === key);
    const now = Date.now();
    return prior && Number.isFinite(prior.at) ? Math.max(now, prior.at + 1) : now;
  }

  // Write one private mark and redraw this area's marks. Marks pay nothing,
  // record no feat, and never go on any wire.
  function leaveMark(s, mark) {
    const full = { contested: false, item: null, ...mark, at: markStamp(s, markKey(mark)) };
    if (!progression.addMark(s.areaId, full)) return false;
    s.playerMarks?.sync(progression.marksIn(s.areaId));
    // Task 6: a clanmate on patrol with me marks it too. Display only.
    if (s.clanBuddy) { s.clanCats?.markBeside?.(s.clanBuddy); hud.toast(phrase('mark.buddyToo', s.clanBuddy.name)); }
    return true;
  }

  // The nearest drink / eat / nap spot within REST_REACH, or null: only from
  // the ground (never perched, never swimming), never while a rest is already
  // on (no "curl up for a nap" over a sleeping cat), and only with the walk's
  // rests (a stand-in test session without them never offers one).
  function restInReach(s, catP) {
    if (!s.rests || s.rest || s.perched || player.inWater) return null;
    return s.rests.nearest(catP, REST_REACH);
  }

  function updateInteractions(s) {
    const catP = s.cat.position;
    const reveal = PERSONALITIES[s.cat.userData.breed].special === 'keenNose' ? 14 : 7;
    for (const [id, m] of s.collectibleMeshes) {
      const c = s.areaData.collectibles.find((x) => x.id === id);
      m.visible = Math.hypot(c.x - catP.x, c.z - catP.z) < reveal;
    }
    for (const c of s.critters.list) {
      // The goat (G9) notices her at 6 m and is off at 7 m/s, faster than she
      // closes, so it is seen from further, a big animal against the sky
      // (GOAT_SPOT), and while it bounds too. Every other critter: 6 m, still.
      const goat = c.type === 'goat';
      if (!c.spottable || (c.fleeing && !goat)) continue;
      const to = c.group.position.clone().sub(catP).setY(0);
      if (to.length() < (goat ? GOAT_SPOT : 6) && to.normalize().dot(player.forward()) > 0.5) {
        if (log.awardOnce('critter', `spot-${c.id}`, critterLabel(c)) > 0) progression.recordSighting(c.type);
      }
    }
    // Appletree Farm's animals: met the same way (6 m, looking at one), the
    // same critter award and journal page, once a walk for each KIND of
    // animal, so a yard of hens is one meeting and not five.
    for (const a of [...(s.farm?.spottable ?? []), ...(s.areaLife?.spottable ?? [])]) { // (an area's own animals too: the Reef's sea life, each with its label and range)
      const dx = a.pos.x - catP.x;
      const dz = a.pos.z - catP.z;
      const d = Math.hypot(dx, dz);
      const f = player.forward();
      if (d < (a.range ?? 6) && d > 1e-6 && (dx * f.x + dz * f.z) / d > 0.5) {
        if (log.awardOnce('critter', `spot-farm-${a.type}`, a.label ?? labelFor(a.type)) > 0) progression.recordSighting(a.type);
      }
    }
    // v21 3b Task 16: the yard dog is spotted like the critter dog it
    // replaced — the same distance and facing test, the same critter award
    // and the same journal sighting, once a walk.
    const dogAt = s.dog?.spotPos;
    if (dogAt) {
      const dx = dogAt.x - catP.x;
      const dz = dogAt.z - catP.z;
      const d = Math.hypot(dx, dz);
      const f = player.forward();
      if (d < 6 && d > 1e-6 && (dx * f.x + dz * f.z) / d > 0.5) {
        if (log.awardOnce('critter', 'spot-dog', labelFor('dog')) > 0) progression.recordSighting('dog');
      }
    }
    for (const stray of s.strayCats.strays) {
      const to = stray.group.position.clone().sub(catP).setY(0);
      if (to.length() < 6 && to.normalize().dot(player.forward()) > 0.5) {
        log.awardOnce('critter', `spot-${stray.id}`, 'a wandering stray cat');
      }
      if (stray.hasGift && stray.group.position.distanceTo(catP) < 3) {
        log.awardOnce('gift', 'gift-' + stray.name, stray.name + ' brought you a gift! 🎁');
        stray.hasGift = false;
      }
      // v18 Gift Paws: ...and the other direction — a stray who found the
      // gift YOU left at a scenic spot on an earlier walk. Same proximity
      // grant, opposite gesture, deliberately a separate field (see
      // ghosts.js's note on foundGift vs hasGift).
      if (stray.foundGift && stray.group.position.distanceTo(catP) < 3) {
        claimFoundGift(s, stray, stray.name);
      }
      // v20 Ruffled Fur — last in the body on purpose: a cross cat can still
      // be spotted and can still hand over a gift; the swat is what it does
      // once you crowd it, after everything friendly has had its turn.
      maybeScuffle(s, stray, catP);
    }
    // best-friend ghosts (greets >= 6) may be carrying a gift, rolled once
    // at spawn by createGhosts — same "close enough" proximity grant as the
    // stray gift check just above.
    for (const ghost of s.ghosts.list) {
      if (ghost.hasGift && ghost.group.position.distanceTo(catP) < 3) {
        log.awardOnce('gift', 'gift-ghost-' + ghost.playerId, `${ghost.petName} 👻 brought you a gift!`);
        ghost.hasGift = false;
      }
      // v18 Gift Paws — the ghost visitor found the gift you stashed here.
      // This is the discovery half of the ability as the spec describes it;
      // the stray path above is the offline stand-in for a player with no
      // cross-walk friends.
      if (ghost.foundGift && ghost.group.position.distanceTo(catP) < 3) {
        claimFoundGift(s, ghost, `${ghost.petName} 👻`);
      }
    }
    for (const sec of s.secrets.list) {
      if (!sec.group.visible) continue;
      const to = sec.group.position.clone().sub(catP).setY(0);
      if (to.length() < sec.spotRange && to.normalize().dot(player.forward()) > 0.5) {
        log.awardOnce(sec.award, sec.key, sec.label);
      }
    }
    s.prompt = null;
    // Clan Life Part 2: no prompts during a fight (the sheet owns the keys).
    if (s.fight) {
      setPrompt(null);
      s.lastPromptKind = null;
      return;
    }
    // no prompts on a plank or in the air: what is near her in x, z is a floor below
    if (s.traversal?.busy) { setPrompt(null); s.lastPromptKind = null; return; }
    // Gorge part 1 (R10): the perched-collectible and knock checks compare
    // world heights; on flat ground these are the relative heights as shipped.
    const g = s.ground ?? FLAT_GROUND;
    const perchWorldY = g.flat ? (s.perched?.y ?? 0)
      : s.perched ? g.y(s.perched.x, s.perched.z) + s.perched.y : g.y(catP.x, catP.z);
    for (const c of s.areaData.collectibles) {
      if (!s.collectibleMeshes.has(c.id)) continue;
      if (Math.hypot(c.x - catP.x, c.z - catP.z) < 1.6 &&
          Math.abs(perchWorldY - (g.flat ? (c.y ?? 0) : g.y(c.x, c.z) + (c.y ?? 0))) < 0.9) {
        s.prompt = { kind: 'collect', data: c };
        setPrompt(s.walk.carried >= s.walk.carryCap
          ? 'Paws full! (carry limit reached)'
          : `E — pick up ${c.label}`);
      }
    }
    // Her birthday (world/birthdaygathering.js): beside the cake, anywhere
    // round it, while its candles are lit. Right after 'collect', so a find
    // lying at her paws still comes first; never from a perch.
    if (!s.prompt && !s.perched && s.birthday?.promptAt(catP)) {
      s.prompt = { kind: 'bday-candles' };
      setPrompt(phrase('bday.prompt'));
    }
    // v21 3b Task 10 — knock it off the ledge. Right after 'collect': only
    // while perched, beside a thing still standing on a ledge at the cat's own
    // height (knockables.nearest checks the height). Carry is never offered
    // while perched, so the two never compete; what this outranks is the tip
    // and everything after it. Guarded so a stand-in test session without
    // knockables simply never offers it.
    if (!s.prompt && s.perched && s.knockables) {
      const thing = s.knockables.nearest(catP, perchWorldY, KNOCK_REACH);
      if (thing) {
        s.prompt = { kind: 'knock', data: thing };
        setPrompt('E — knock it off! 😼');
      }
    }
    if (!s.prompt) {
      const tippable = s.tippables.nearest(catP, 1.3);
      const gnome = s.secrets.list.find((e) => e.key === 'gnome');
      if (tippable) {
        s.prompt = { kind: 'tip', data: tippable };
        setPrompt(tippable.prompt ?? 'E — paw it over'); // a spot's own line (Lighthouse Point's lever)
      } else if (gnome && !gnome.group.userData.tipped &&
          gnome.group.position.distanceTo(catP) < 1.3) {
        s.prompt = { kind: 'tip-gnome', data: gnome };
        setPrompt('E — paw over the gnome');
      }
    }
    if (!s.prompt) {
      const mound = s.scent.nearestMound(catP, 1.2);
      if (mound && mound.revealed) {
        s.prompt = { kind: 'dig' };
        setPrompt('E — dig it up');
      }
    }
    if (!s.prompt && s.quest && s.questGiver) {
      if (s.quest.state === 'offered' &&
          villagerPos(s.questGiver, _vpos).distanceTo(catP) < 2.5) {
        s.prompt = { kind: 'quest-accept' };
        setPrompt('E — meow at the neighbor');
      } else if (s.quest.state === 'active' &&
          Math.hypot(s.quest.target.x - catP.x, s.quest.target.z - catP.z) < 2 &&
          g.sameLevel(catP.x, catP.z, s.quest.target.x, s.quest.target.z)) {
        s.prompt = { kind: 'quest-complete' };
        setPrompt(s.quest.texts.prompt);
      }
    }
    // Appletree Farm's jobs and finds (farmjobs.js): a job offered beside its
    // giver, the saucer of milk, the farmhouse door for the hat, the
    // scarecrow's hat. Right after the neighbour's quest, the other job a walk
    // has: what the cat walked over to do. From the ground only; NO_FARM (every
    // other place, and a stand-in session without one) never offers anything.
    if (!s.prompt && s.farm?.jobs) {
      const action = s.farm.actionFor();
      const text = farmPromptText(action);
      if (text) {
        s.prompt = { kind: 'farm', data: action };
        setPrompt(text);
      }
    }
    // The Fairground's three games (fairgames.js): a game offered at its spot,
    // the tins to bat from the counter, a duck to pick up in the pool. NO_FAIR
    // (every other place, and a stand-in session without one) offers nothing.
    if (!s.prompt && s.fair?.games) {
      const action = s.fair.actionFor();
      const text = fairPromptText(action);
      if (text) {
        s.prompt = { kind: 'fair', data: action };
        setPrompt(text);
      }
    }
    // The Market Square's treats (marketlive.js): a treat out within reach,
    // from the ground, with no treat already in her mouth. NO_MARKET (every
    // other place) offers nothing; a stand-in session without one, nothing.
    if (!s.prompt && s.market) {
      const action = s.market.actionFor(s);
      if (action) {
        s.prompt = { kind: 'market', data: action };
        setPrompt(action.prompt);
      }
    }
    if (!s.prompt) {
      // v20 Ruffled Fur. ONE branch, in the exact slot the greet prompt has
      // always occupied, offering one of two mutually exclusive things to the
      // same cat: an ungreeted stray gets the greet, a cross one gets the
      // chance to make up. `promptable` is a single scan returning the
      // NEAREST cat with either offer (see straycats.nearest), so a cross cat
      // can never shadow a friendly one standing closer, nor the reverse —
      // which is what a second branch elsewhere in the chain would have done.
      //
      // The placement is the point. A cross cat offers no greet, so for a
      // save with no grudges this branch is byte-identical to today's, and
      // for one with grudges the reconciliation inherits the greet's own
      // position in the ladder rather than claiming a new one:
      //
      //   * everything ABOVE it (collect / tip / dig / quest) still wins, so
      //     nothing the player walked over to do is shadowed;
      //   * everything BELOW it (ghost, kitten, race, scratch, boop and —
      //     critically — 'gift-leave', which is deliberately last) still
      //     loses. That last one is load-bearing: a cross cat sitting on a
      //     scenic spot must not have "leave a gift here" shadow the one
      //     prompt that can un-cross it, which is the payoff beat of the
      //     entire feature.
      //
      // The affordability message lives in the PROMPT, not only in the press,
      // mirroring the 'collect' branch's "Paws full!" — the player finds out
      // before committing. handleInteract re-checks it regardless.
      const stray = s.strayCats.nearest(catP, STRAY_PROMPT_RANGE, { promptable: true });
      if (stray && stray.cross) {
        s.prompt = { kind: 'stray-gift', data: stray };
        setPrompt(spendablePoints() >= TREAT_COST
          ? `E — offer ${stray.name} a treat (${TREAT_COST} 🐾)`
          : `${stray.name}${outsider(stray.name, 'grudge')} is cross — a treat costs ${TREAT_COST} 🐾`);
      } else if (stray) {
        s.prompt = { kind: 'stray', data: stray };
        setPrompt(`E — touch noses with ${stray.name}`);
      }
    }
    if (!s.prompt) {
      // v21 Stream 2 — THE FEED VERB, and the second half of the same slot.
      // Touching noses is what earns the chance to feed: once a cat has been
      // greeted this walk, `promptable` stops offering it above, and this
      // branch picks the same cat up and offers food instead. So the slot
      // reads, per cat, "touch noses" → "feed" → nothing, and the greet and the
      // treat (the two offers above) always win it first:
      //
      //   * the greet must, because it is what makes the feed possible at all
      //     (decisions.md: "only after you have greeted that cat on this
      //     walk"), and because a greeted cat that could be fed must never
      //     hide an ungreeted one standing a little further off;
      //   * the treat must, because a cross cat is never fed — food is for a
      //     cat that trusts you, and spec §9.2 keeps the grudge (one player's
      //     private fact) and the colony (shared progress) apart. The filter
      //     below excludes cross cats as well, so a cross cat cannot surface
      //     here even when it is the only cat in range.
      //
      // It sits ABOVE ghost/kitten/race/scratch/boop/gift-leave for the
      // same reason the greet does: the player walked up to this cat.
      //
      // canFeed is the one source of truth for "can I feed it now" — the same
      // answer feedColonyCat will give on the press, because both run the same
      // rules over the same save. 'ok' gets the prompt. 'waiting' (a shy cat
      // whose bar I have filled alone, waiting for my partner — decisions.md,
      // "Two-feeder cat") gets a line that names the partner and has no
      // action: there is nothing for E to do, and saying why beats a cat that
      // silently stops offering anything. Every other answer ('fed-this-walk',
      // 'tamed', 'full', and 'bad' for malformed input) shows nothing, so the
      // slot falls through to the prompts below.
      //
      // Guarded on the colony existing so a stand-in progression in a test
      // (which has no colony at all) behaves exactly as before this wave.
      //
      // Two scans, 'ok' first: a shy cat that is only waiting must never hide
      // a cat I CAN feed standing a little further off. The waiting line is
      // the fallback when nothing in range is feedable.
      //
      // A cat whose colony entry lives in another area is not fed here
      // (livesElsewhere). On a colony walk it cannot be here at all (walk.js
      // excludes it from the cast); off one — a room with a non-partner — it
      // can be, as an ordinary stray, and feeding it would tame a cat whose
      // fixed spot is somewhere the player is not.
      // No feed prompt in an area the colony does not feed (feedsHere, i.e.
      // not in colony.js's COLONY_AREAS — the den): a feed there would settle
      // nothing and tame a cat out of place. The territories (the Woods, the
      // River, the Moor, the Pines) are in COLONY_AREAS and are fed.
      const colony = progression.state?.colony;
      if (colony && progression.feedColonyCat && feedsHere(s.areaId)) {
        const members = progression.colonyMembers?.() ?? 1;
        const now = Date.now();
        const answer = (st) => canFeed(colony, st.name, pid, s.walkStamp, { members, now });
        const scanFor = (want) => s.strayCats.nearest(catP, STRAY_PROMPT_RANGE, {
          excludeCross: true,
          where: (st) => st.greeted && isGrudgeableStray(s.strayCats, st) && !progression.hasGrudge?.(st.name)
            && !livesElsewhere(colony, st.name, s.areaId) && answer(st) === want,
        });
        const feedable = scanFor('ok');
        const stray = feedable ?? scanFor('waiting');
        if (feedable) {
          s.prompt = { kind: 'stray-feed', data: stray };
          setPrompt(`E — feed ${stray.name} 🐟`);
        } else if (stray) {
          // Holds the slot (so nothing below claims it) and does nothing on E:
          // handleInteract has no 'stray-wait' branch. No "E — " prefix, so
          // the line does not pretend to be an action.
          s.prompt = { kind: 'stray-wait', data: stray };
          setPrompt(`${stray.name} is shy — waiting for ${colony.partner?.petName ?? 'your partner'} 🐾`);
        }
      }
    }
    if (!s.prompt && s.clanCats?.list.length) {
      // Task 5 (the clanmates): the nearest clanmate that still has an offer. Below
      // the stray slots (a stray standing nearer still gets its greet first),
      // above the ghost. Touch noses anywhere; boop and patrol only at home.
      // The clanmates are not in strayCats, so no feed prompt can ever see them.
      // Task 6: a warrior or apprentice I have booped offers a patrol (once a
      // walk per cat, one at a time; the leader, deputy, elders and kits keep
      // the camp), and my patrol buddy offers goodbye while it walks with me.
      const offerFor = (c) => {
        if (c === s.clanBuddy) return 'clan-bye';
        if (c.buddy) return null; // walking with a co-walker: nothing until it is free
        if (!c.greeted) return 'clan-greet';
        if (!s.clanHome) return null;
        if (!c.booped) return 'clan-boop';
        const roams = c.rank === RANK_KEYS.warrior || c.rank === RANK_KEYS.apprentice;
        if (roams && !c.patrolled && !c.buddy && !s.clanBuddy) return 'clan-patrol';
        return null;
      };
      const mate = s.clanCats.nearest(catP, STRAY_PROMPT_RANGE, { where: (c) => offerFor(c) !== null });
      if (mate) {
        const kind = offerFor(mate);
        s.prompt = { kind, data: mate };
        setPrompt(
          kind === 'clan-greet' ? `E — touch noses with ${mate.name}`
            : kind === 'clan-boop' ? `E — boop ${mate.name} 💕`
              : kind === 'clan-patrol' ? phrase('patrol.prompt', mate.name)
                : `E — say goodbye to ${mate.name}`,
        );
      }
    }
    if (!s.prompt) {
      const ghost = s.ghosts.nearest(catP, 2.5);
      if (ghost) {
        s.prompt = { kind: 'ghost', data: ghost };
        setPrompt(`E — touch noses with ${ghost.petName} 👻`);
      }
    }
    // The guided first walk (steps 1 to 5) keeps the yellow button for the
    // guide: no lost-kitten, race, mark or gift offer competes with it.
    const lesson = lessonOpen(s);
    if (!s.prompt && s.kittenEnc && !lesson) {
      const kp = s.kittenEnc.promptAt(catP);
      if (kp) {
        s.prompt = { kind: 'kitten' };
        setPrompt(kp);
      }
    }
    // An area life's own offer (Lighthouse Point's kitten): its promptAt(catP) says the line, or null.
    if (!s.prompt && !lesson && s.areaLife?.promptAt) {
      const lp = s.areaLife.promptAt(catP);
      if (lp) {
        s.prompt = { kind: 'area-life' };
        setPrompt(lp);
      }
    }
    if (!s.prompt && s.denCats) {
      // v21 Stream 2: a tamed colony cat at home in the den.
      const dc = s.denCats.nearest(catP, DEN_CAT_PET_RANGE);
      // A queen's little one sitting beside her, if I can feed it. Little ones
      // are not in denCats.list, so nearest() above never sees them; they are
      // scanned here, and ONLY offered when canFeed (the same single source of
      // truth the stray path uses) says 'ok' — a full colony, a kit already
      // fed this walk, or a tamed one shows nothing at all.
      //
      // Ordering against the pet prompt: whichever the player is actually
      // standing nearer to wins. A little one sits right beside its mother, so
      // "always feed first" would hide the pet prompt for a mother who has a
      // feedable little one at her side, and "always pet first" would make
      // the little one unreachable. Nearest-wins lets the player choose by
      // where they stand. Ties go to petting (the shipped behaviour).
      const colony = progression.state?.colony;
      let little = /** @type {{ name: string, fed?: boolean, group: THREE.Object3D } | null} */ (null);
      if (colony && progression.feedColonyCat && s.denCats.littles?.length) {
        const members = progression.colonyMembers?.() ?? 1;
        const now = Date.now();
        let best = DEN_CAT_PET_RANGE;
        for (const e of s.denCats.littles) {
          if (e.fed || !e.group.visible) continue;
          const d = e.group.position.distanceTo(catP);
          if (d >= best) continue;
          if (canFeed(colony, e.name, pid, s.walkStamp, { members, now }) !== 'ok') continue;
          little = e;
          best = d;
        }
        if (little && dc && dc.group.position.distanceTo(catP) <= best) little = null;
      }
      // v21 3b Task 15 — the bowls and the hearth rug. Tamed cats can live
      // within the pet reach of both (corner-c, corner-d, home-fireside,
      // home-south-east), and this slot is far above the rest's, so it would
      // hide them for good in a full den. The same rule as the little one:
      // whichever the cat stands nearer wins, ties to petting. Nearer the bowl,
      // the slot is left to the 'rest' prompt below.
      const offer = little ?? dc;
      const rest = offer ? restInReach(s, catP) : null;
      const restNearer = !!rest && Math.hypot(rest.x - catP.x, rest.z - catP.z) < offer.group.position.distanceTo(catP);
      if (restNearer) {
        // Nothing here: the 'rest' branch below takes the slot.
      } else if (little) {
        s.prompt = { kind: 'den-little-feed', data: little };
        setPrompt(`E — feed ${little.name} 🐟`);
      } else if (dc) {
        s.prompt = { kind: 'den-cat', data: dc };
        setPrompt(`E — pet ${dc.name}`);
      }
    }
    if (!s.prompt && !lesson && !s.job?.active) { // (no zoomies race on a place-job walk: its pad is hidden there)
      const rp = s.race.promptAt(catP);
      if (rp) {
        s.prompt = { kind: 'race' };
        setPrompt(rp);
      }
    }
    if (!s.prompt) {
      for (const c of s.critters.list) {
        if (c.type !== 'villager' || c.scratched) continue;
        if (villagerPos(c, _vpos).distanceTo(catP) < 2.2) {
          s.prompt = { kind: 'scratch', data: c };
          setPrompt('E — get head scratches');
          break;
        }
      }
    }
    for (const c of s.critters.list) {
      if (c.type === 'villager' && c.scratched && villagerPos(c, _vpos).distanceTo(catP) > 4) c.scratched = false;
    }
    if (!s.prompt) {
      const remote = s.remotes.nearest(catP, 1.5);
      if (remote) {
        s.prompt = { kind: 'boop', data: remote };
        setPrompt(`E — touch noses with ${remote.petName}`);
      }
    }
    // v21 3b — carry, picked up in the mouth. After the boop (ruling R43, the
    // same reasoning as R23): a stray, a quest, the kitten, the race, a
    // villager's head scratches or a sister's nose-touch is never blocked by a
    // sock lying beside it. Above the mark, the rest, gift-leave and the drop:
    // a thing on the ground is still something the player walked over to. A
    // cat holds one thing at a time, and only from the ground (not from a
    // perch). The mouth is not the collectibles pocket (s.walk.carried), so a
    // full pocket does not stop it. Guarded so a stand-in test session without
    // a carry simply never offers it; every real walk has one (inert in the den).
    const carry = s.carry;
    if (!s.prompt && carry && !carry.mouth.held && !s.perched) {
      const item = carry.items.nearest(catP, CARRY_REACH);
      if (item) {
        s.prompt = { kind: 'carry', data: item };
        setPrompt(item.job && !item.label ? JOB_WORDS.goat.pickPrompt() : `E — pick up the ${item.label ?? carryLabel(item.kind)}`);
      }
    }
    // The found yarn ball (controls review, 2026-11-19): picked up through the
    // same mouth, once it has slowed down, never from a perch or swimming. A
    // ball that is a co-walker's (shown as the ghost ball) is not this
    // device's to pick up: her toy is inactive here.
    if (!s.prompt && carry && !carry.mouth.held && !s.perched && !player.swimming && yarnInReach(s, catP)) {
      s.prompt = { kind: 'yarn-pick' };
      setPrompt(`E — pick up the ${carryLabel('yarn')}`);
    }
    // v21 3b Task 11 — scratch your mark into a post, trunk or bollard. After
    // the head scratches AND the boop (ruling R23): a person, or a sister's
    // cat, you walked up to always wins over a post that happens to be there.
    // Only a post with no scratch of mine on it, or one a rival has scented
    // over (contested): re-marking takes it back. From the ground only, never
    // swimming. Guarded on the session's marks renderer, so a stand-in test
    // session without one never offers it. The den has no markables.
    if (!s.prompt && s.playerMarks && !s.perched && !player.swimming && !lesson) {
      const target = markableToScratch(s, catP);
      if (target) {
        s.prompt = { kind: 'mark', data: target };
        setPrompt(phrase('mark.promptScratch'));
      }
    }
    // v21 3b Task 12 — scent over one of the rival's border marks. Right after
    // the mark, under the same rules: from the ground, never swimming, only
    // with a marks renderer, and only where the walk has a rival border (the
    // den's NO_RIVAL has borderMarks: null). Only a decal whose ring has no
    // border mark of mine on it yet.
    if (!s.prompt && s.playerMarks && s.rival?.borderMarks && !s.perched && !player.swimming && !lesson) {
      const target = borderDecalToScent(s, catP);
      if (target) {
        s.prompt = { kind: 'border-mark', data: target };
        setPrompt(phrase('mark.promptScent'));
      }
    }
    // v21 3b Task 15 — have a drink, a nibble or a nap. Right after the border
    // mark: anyone the cat walked up to, and its own marks, come first. Above
    // gift-leave and drop, so holding something never hides a bowl. From the
    // ground only (restInReach), and never over a rest already on.
    if (!s.prompt) {
      const spot = restInReach(s, catP);
      if (spot) {
        s.prompt = { kind: 'rest', data: spot };
        setPrompt(REST_PROMPTS[spot.kind]);
      }
    }
    // World map step 3: a gate, just before the posts and on the same terms.
    // Its sign, or "Head to ...?", or the "Get it?" question for a place she
    // can open now; a room's guest reads the sign only (gatePrompt).
    prefetchNearGates(s, catP);
    if (!s.prompt && !s.perched && !player.swimming && !s.fight && !s.clanFight?.uiShowing) {
      const end = gatewayNear(s.areaId, catP.x, catP.z, CATALOG);
      if (end) {
        const status = gateStatus(end, progression.state, CATALOG);
        const line = gatePrompt(status, { inRoom: !!s.net, isHost: !!s.net?.isHost?.() });
        s.prompt = { kind: line.kind, data: { end, status } };
        setPrompt(line.text);
      }
    }
    // The teleport gates (?gates=1, src/teleport.js, lazy): either edition, just after the map's gates and on the same terms;
    // a gate she can go through is a 'gate' prompt (its own card), a refusal a sign. Couch play is shut out of a gate
    // until both places' couch rows are ready; a room's host may take one (a guest reads the sign).
    const tg = tele.kit?.prompt(s, catP, progression.state, !!s.net, prefetchArea,
      !s.prompt && !s.perched && !player.swimming && !s.fight && !s.clanFight?.uiShowing, !s.net || !!s.net.isHost?.());
    if (tg) { s.prompt = tg.prompt; setPrompt(tg.text); }
    // Border crossings: a waymark post. After the rest (so
    // anything a kid walked up to comes first) and before gift-leave and the
    // drop (so a held thing never hides a post). Never mid-fight.
    if (!s.prompt && !s.perched && !player.swimming && !s.fight && !s.clanFight?.uiShowing) {
      const post = postNear(s.areaId, catP.x, catP.z);
      if (post) {
        const status = postStatus(post, progression.state, CATALOG, s.areaId);
        const line = promptFor(status, { inRoom: !!s.net, isHost: !!s.net?.isHost?.() });
        s.prompt = { kind: line.kind, data: { post, status } };
        setPrompt(line.text);
      }
    }
    // v18 Gift Paws. LAST in the chain on purpose: every prompt above it is
    // something the player came over to do, and a scenic spot is a big
    // 3m-wide target that would otherwise shadow a stray standing on it. A
    // cat without the skill never reaches this branch at all, so the prompt
    // ladder is byte-identical to today's for a no-skills save.
    if (!s.prompt && s.gifts && !lesson && hasSkill(progression.state, 'gift-paws')) {
      const spot = openScenicNear(s, catP);
      if (spot) {
        s.prompt = { kind: 'gift-leave', data: spot };
        setPrompt(`E — leave a gift at ${spot.label}`);
      }
    }
    // v21 3b — after even 'gift-leave': holding something must never hide a
    // prompt the player walked over for. Put it down wherever nothing else is,
    // but only from the ground: dropped from a roof or a car, or in water, it
    // could land somewhere the cat cannot reach. Nor on a raised deck (the
    // pier, the Docks bridges; ruling R42): a drop is placed at ground height,
    // under the boards, where it cannot be seen. The cat just keeps holding it.
    if (!s.prompt && carry?.mouth.held && !carry.mouth.held.treat && !s.perched && !player.inWater && !overDeck(s)) {
      s.prompt = { kind: 'drop' }; setPrompt(carry.mouth.held.job && !carry.mouth.held.label ? JOB_WORDS.goat.putPrompt() : `E — put the ${carry.mouth.held.label ?? carryLabel(carry.mouth.held.kind)} down`);
    }
    if (!s.prompt) setPrompt(null);

    // v18 Task 2.3 — the two passive senses abilities. updateInteractions is
    // the one per-frame hook this module owns (main.js's render loop calls it
    // every frame with the live session), which is what makes them reachable
    // in a running walk rather than merely implemented.
    updateSenses(s, catP);

    // Metre count on the objective, fed once a frame (setObjective caches, so
    // an unchanged readout touches nothing). Only while the quest is active:
    // after completion the accept/complete paths own the objective text, and
    // den walks have no quest at all.
    if (s.quest?.state === 'active' && s.quest.target) {
      hud.setObjective(
        s.quest.texts.objective,
        Math.hypot(s.quest.target.x - catP.x, s.quest.target.z - catP.z),
      );
    } else if (s.farm?.jobs) {
      // A Farm job under way has the same line, when the neighbour's quest and
      // the race are not using it. It goes when the job is done.
      const racing = s.race?.state && s.race.state !== 'idle' && s.race.state !== 'done';
      const line = racing ? null : farmObjective(s.farm, catP);
      if (line) {
        hud.setObjective(line.text, line.meters);
        s.farmObjective = true;
      } else if (s.farmObjective) {
        if (!racing) hud.setObjective(null);
        s.farmObjective = false;
      }
    }

    for (const sc of s.areaData.scenics) {
      if (Math.hypot(sc.x - catP.x, sc.z - catP.z) < 4 && g.sameLevel(catP.x, catP.z, sc.x, sc.z)) {
        log.awardOnce('scenic', `scenic-${sc.id}`, sc.label);
        // The corner map greys out spots already visited this walk.
        s.scenicsVisited?.add(sc.id);
      }
    }

    // Approach-trill: a short "brrrup?" the moment a stray first comes
    // within greeting range, distinct from the "meow" played on the actual
    // E-to-greet (awardStrayGreet). Only fires on the transition INTO
    // 'stray' from some other (or no) prompt kind, not on every frame the
    // prompt stays 'stray'.
    const promptKind = s.prompt ? s.prompt.kind : null;
    if (promptKind === 'stray' && s.lastPromptKind !== 'stray') {
      audio.trill(0.6);
    }
    s.lastPromptKind = promptKind;
  }

  // One cat's lifetime greet count off the live save. recordGreet's return
  // value names only the BASE 1/3/6 rungs, so Charmer — which moves the
  // rungs and never the count — has to read the raw number to know which rung
  // a greet just crossed. Coerced rather than trusted: state.friends round
  // trips through a cloud payload the server stores as opaque jsonb.
  function greetsFor(name) {
    const g = progression.state?.friends?.[name]?.greets;
    return typeof g === 'number' && Number.isFinite(g) && g >= 0 ? g : 0;
  }

  // The save's SPENDABLE balance (state.points, the currency buy() already
  // deducts) — never state.lifetimePoints, which is monotonic and drives the
  // rank ladder. Coerced rather than trusted for the same reason greetsFor
  // above is: the save round-trips through a cloud payload the server stores
  // as opaque jsonb.
  function spendablePoints() {
    const p = progression.state?.points;
    return typeof p === 'number' && Number.isFinite(p) && p >= 0 ? p : 0;
  }

  // A clan verb's award, under its per-walk cap. The count goes up only when
  // awardOnce actually paid, so a repeat on the same cat never uses a slot.
  function clanPay(s, type, key, label) {
    const paid = s.clanPaid ?? (s.clanPaid = { friend: 0, boop: 0, patrol: 0 });
    if (paid[type] >= CLAN_PAY_CAP[type]) return;
    if (log.awardOnce(type, key, label) > 0) paid[type] += 1;
  }

  // Task 6: the end of a patrol with MY buddy (s.clanBuddy), however it ends:
  // 'bye' from my E, or 'time' / 'camp' / 'edge' / 'far' / 'terrain' from
  // clancats.js's update (walk.js hands its onBuddyEnd here). Only 'far' (she
  // outran it) says it couldn't keep up; 'terrain' (water or the truce path
  // stopped it) gets the ordinary goodbye. Pays only a patrol of at least
  // PATROL_MIN seconds, under the walk's cap. Any other cat (a co-walker's
  // buddy, or one already ended) is a no-op, so nothing pays twice.
  function endClanPatrol(s, cat, reason, seconds) {
    if (!s || !cat || s.clanBuddy !== cat) return;
    s.clanBuddy = null;
    const paying = Number.isFinite(seconds) && seconds >= PATROL_MIN;
    hud.toast(reason === 'far' ? `${cat.name} couldn't keep up!`
      : phrase(paying ? 'patrol.endGood' : 'patrol.endShort', cat.name));
    if (paying) {
      clanPay(s, 'patrol', `patrol-${cat.id}`, phrase('patrol.award', cat.name));
    }
    if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'clan-buddy', catId: cat.id, on: false });
  }

  // Shared greet-award body for a stray cat: friend-points award, progression
  // ladder toast, and marking the stray greeted (so nearest(...,
  // {ungreetedOnly:true}) stops surfacing it). Used by BOTH the E-to-boop
  // interact prompt (below) and chat greetings (sendPhrase in startWalk) so
  // there is exactly one path that can ever pay out a stray friendship
  // award — talking never awards more than booping.
  function awardStrayGreet(s, stray) {
    // -------------------------------------------------------------------
    // v20 Ruffled Fur — THE STRAYS-ONLY RULE IS ENFORCED HERE, not in enemies.js.
    //
    // enemies.js is pure rules over (save, name, walkStamp) and says plainly
    // that it cannot tell a stray from a family pet or a ghost visitor. This
    // is the guard. It is structural in two independent ways — see
    // straycats.isGrudgeableStray: the cat must be an object out of THIS
    // walk's stray array (no ghost, no co-walker's remote pet and no player
    // avatar ever is), AND its name must come from the closed stray and
    // little-one name lists, which contain none of the family pets. Asked once, up front, and consulted by
    // every enemy branch below, so there is no path into the enemy system
    // that skips it.
    // -------------------------------------------------------------------
    const grudgeable = isGrudgeableStray(s.strayCats, stray);

    // THE GRUDGE. A cross cat is not greetable by ANY path. The prompt scan
    // already refuses to offer one (see updateInteractions), so this covers
    // the OTHER door into this function: greet-by-chat (walk.js's sendPhrase
    // → greetStrayByChat), which finds its target with a plain nearest() and
    // would otherwise pay a friendship award to a cat that has been cross
    // since a previous walk. This function is the single path that can ever
    // pay out a stray friendship award, so it is the right place to say no.
    if (grudgeable && progression.hasGrudge?.(stray.name)) return;

    // THE RUPTURE. shouldTurnHostile owns every rule (D5's friend immunity,
    // the Charmer modifier, the derived per-(walk, cat) seed); nothing about
    // the roll is re-decided here. `forgivenThisWalk` is what stops a cat you
    // just made up with from rolling hostile again on the very next greet —
    // the roll is a pure function of (walkStamp, name), so without it the
    // reconciliation would eat itself.
    //
    // recordGrudge is inside the condition, not after it, so the whole beat
    // is GATED ON THE SAVE WRITE ACTUALLY LANDING (the v18 feats.perch
    // lesson). It returns false for an unusable name, a cat already cross, or
    // a full grudge table — and in that last case the `&&` short-circuits
    // into the ordinary greet below, so a player who has somehow fallen out
    // with all 48 cats gets a normal greet rather than a silent dead end
    // that pays nothing and remembers nothing.
    if (grudgeable
        // A wanderer is a harmless visitor (Kittypets decision 6): it never turns hostile.
        && !stray.wanderer
        // The guided first walk (steps 1 to 5): the first stranger is friendly,
        // and so is every other cat until the lesson is over.
        && !lessonOpen(s)
        && shouldTurnHostile(progression.state, stray.name, s.walkStamp, {
          forgivenThisWalk: s.enemies?.wasForgiven(stray.name) ?? false,
        })
        && progression.recordGrudge?.(stray.name)) {
      // turnHostile sets stray.greeted itself, so the prompt stops re-offering
      // the cat and the player moves on rather than mashing E at it.
      s.strayCats.turnHostile(stray, s.cat.position);
      audio.hiss();
      s.fx?.burst(stray.group.position, 0x8a3a4a, 10);
      hud.toast(`${stray.name} hisses and backs away…${outsider(stray.name, 'grudge', (w) => phrase('outside.crossNow', w))} 😾`);
      bus.emit('tip', { id: 'hiss', name: stray.name });
      // No friendship award and NO recordGreet: it did not go well. That is
      // also why the greet count — and therefore the ♡/♥/💕 ladder and D5's
      // immunity — cannot be advanced by a greet that ruptured.
      return;
    }

    s.strayCats.greet(stray, s.cat.position);
    log.awardOnce('friend', `friend-${stray.name}`, 'a new cat friend');
    s.catsGreeted += 1;
    // Still exactly one recordGreet call per greet, with the same arguments
    // as ever — the walkStamp is what its once-per-cat-per-walk dedup guard
    // keys on, and that guard is the whole reason talking to a cat can never
    // out-farm booping it. v18 Charmer ('charmer') reads the count that call
    // produced and decides which RUNG it lands on; it cannot make the count
    // move faster. If the guard rejected this greet, `after` equals `before`
    // and friendRungCrossed returns null — the same silence recordGreet's
    // null return has always produced here.
    const before = greetsFor(stray.name);
    progression.recordGreet(stray.name, stray.breed, s.walkStamp);
    const after = greetsFor(stray.name);
    const level = friendRungCrossed(before, after, {
      charmer: hasSkill(progression.state, 'charmer'),
    });
    // v21 3b — the first greet EVER of a legendary cat (its count going 0 → 1
    // on this greet, so recordGreet's per-walk guard and the lifetime count
    // both stand between it and a second payout) is the big moment: the one
    // new award in 3b, on top of the ordinary friend award above. Later greets
    // pay the friend award only.
    if (before === 0 && after === 1 && isLegendaryName(stray.name)) {
      log.award('legend', 'legend-' + stray.name, `a legendary cat — ${stray.name}! ✨`);
      audio.fanfare?.();
    }
    if (level === 'met') hud.toast(`You met ${stray.name}${outsider(stray.name, 'met')}! ♡`);
    else if (level === 'friend') hud.toast(`${stray.name}${outsider(stray.name, 'met')} is now your friend! ♥`);
    else if (level === 'best') hud.toast(`${stray.name}${outsider(stray.name, 'met')} is your BEST friend! 💕`);
    catVoice();
    bus.emit('guide:did', { what: 'greet', stray }); // the guided walk's step 2
  }

  // The clan's outsider word after a stray's name (" the loner").
  function outsider(name, key, make) {
    return outsideTag(progression.state?.colony, name, key, make);
  }

  // livesElsewhere(colony, name, areaId) → bool. This name is already a
  // colony cat with its fixed spot in a DIFFERENT area. Shared by the prompt
  // scan and feedStray so the two cannot disagree.
  function livesElsewhere(colony, name, areaId) {
    const entry = Array.isArray(colony?.cats) ? colony.cats.find((c) => c.name === name) : null;
    return !!entry && entry.area !== areaId;
  }

  // Could this stray be fed on this walk, once greeted? The feed prompt's own
  // rules, asked by the guided first walk before it asks the child to share a
  // fish (a full colony, or a cat that lives elsewhere, passes that step over).
  function canFeedStray(s, stray) {
    const colony = progression.state?.colony;
    if (!colony || !progression.feedColonyCat || !feedsHere(s.areaId)) return false;
    if (!isGrudgeableStray(s.strayCats, stray) || stray.cross || progression.hasGrudge?.(stray.name)) return false;
    if (livesElsewhere(colony, stray.name, s.areaId)) return false;
    return canFeed(colony, stray.name, pid, s.walkStamp, { members: progression.colonyMembers?.() ?? 1, now: Date.now() }) === 'ok';
  }

  // -------------------------------------------------------------------
  // v21 Stream 2 — feeding a stray, the colony's one verb.
  //
  // Ordered so that nothing happens unless the feed actually lands:
  //   1. re-check what the prompt checked: a real stray of THIS walk (the
  //      strays-only identity guard, so a ghost or a co-walker's pet can never be fed into
  //      the colony), not cross, and greeted this walk. The prompt can be a
  //      frame stale, and a rupture or a forgive can land in between;
  //   2. progression.feedColonyCat is the single gate and the only writer. It
  //      runs colony.canFeed again, so a second press on the same walk, a
  //      tamed cat or a full colony come back as something other than 'ok'
  //      and NOTHING below runs — no toast, no push, no event;
  //   3. only then the beat, the sync push, the live event and the taming.
  //
  // The cat is recorded at its HOME, never at where it happens to be standing
  // as the player presses E. home is its spawn point (or, for a colony cat,
  // the fixed spot it already has), so a stray first fed mid-wander is founded
  // at a spot that is inside the area and that every later walk can stand it
  // at. feedCat ignores the spot for a cat that already exists — first insert
  // wins — so this can never move a colony cat.
  //
  // No whisker points, ever (spec §4 anti-goal): no log.award, no awardOnce.
  // The friendship award was paid by the greet that unlocked this prompt.
  // -------------------------------------------------------------------
  function feedStray(s, stray) {
    if (!isGrudgeableStray(s.strayCats, stray) || stray.cross || !stray.greeted) return;
    if (progression.hasGrudge?.(stray.name) || !progression.feedColonyCat) return;
    if (livesElsewhere(progression.state.colony, stray.name, s.areaId)) return;
    const name = stray.name;
    const wasColony = progression.state.colony.cats.some((c) => c.name === name);
    const r = progression.feedColonyCat({
      name, by: pid, walk: s.walkStamp, area: s.areaId, x: stray.home.x, z: stray.home.z,
    });
    if (r.result !== 'ok') return;

    s.fx?.burst(stray.group.position, 0xf2c14e, 12);
    audio.trill(0.8);
    bus.emit('guide:did', { what: 'feed', stray }); // the guided walk's step 3
    // The bar after this feed. With a partner, who fed how much — the bar is
    // shared, and seeing your sibling's share is the point of sharing it.
    const { have, need, byPlayer } = r.progress;
    const partner = progression.colonyMembers?.() === 2 ? progression.state.colony.partner : null;
    let text = `You fed ${name} 🐟 — ${have}/${need}`;
    if (partner) {
      const fedBy = (id) => byPlayer.find((p) => p.by === id)?.n ?? 0;
      text += ` (you ${fedBy(pid)} · ${partner.petName} ${fedBy(partner.playerId)})`;
    }
    hud.toast(text);
    if (stray.wanderer && !wasColony) {
      hud.toast(wanderStayLine(name, placeName(s.areaId, progression.state.edition, CATALOG) || s.areaId));
    }
    // Fed, so it is no kittypet now: its collar comes off for the rest of the
    // walk (collarFor leaves it off from the next walk on).
    if (!wasColony) shedKittypetCollar(stray);

    // The durable copy goes to the server (fire-and-forget; a no-op offline
    // or unpaired — colonysync re-pushes anything the server lacks on its
    // next pull). The live copy goes to the room only on a colony walk, where
    // everyone else is my partner: it is display-only, never saved, and
    // carries a stray name (CAT_NAMES, KIT_NAMES or LEGENDARY_NAMES, the names feedStray can
    // feed) and nothing else (no free text on the wire).
    colonySync?.pushFeed({ cat: name, walk: s.walkStamp });
    if (s.net && s.colonyWalk) s.net.sendEvent({ v: 1, id: s.playerId, type: 'colony-feed', cat: name });

    if (r.tamedNow) {
      hud.toast(isKittypetName(name)
        ? kittypetTamedLine(name)
        : `${name} trusts you! She'll be waiting in the den 🏠`);
      audio.fanfare?.();
      // Cosmetic milestones (1/3/6/12 tamed). grantColonyRewards records each
      // milestone as it pays, so this toast can never repeat.
      for (const item of progression.grantColonyRewards?.() ?? []) {
        const label = CATALOG.accessories[item]?.name;
        if (label) hud.toast(`🎁 New for your wardrobe: ${label}`);
      }
    }
  }

  // A queen's little one, fed in the den. The den is NOT a colony area, so the
  // cat cannot be recorded "in the den": client feedCat, sanitizeCat and the
  // server's feed RPC all refuse it. It is recorded where its MOTHER was found
  // — her own colony.cats record's area and spot ("born where its mother was
  // found"). That also gives it a spot every later walk can stand it at. If
  // her record is somehow missing, do nothing rather than guess an area.
  //
  // No whisker points (spec §4), same as feedStray. The den is built once per
  // visit and only drops a fed little one on the NEXT build, so it is hidden
  // here at once and flagged so the prompt scan never offers it again.
  function feedDenLittle(s, little) {
    if (!progression.feedColonyCat || little.fed) return;
    const mother = progression.state.colony.cats.find((c) => c.name === little.queen);
    if (!mother) return;
    const name = little.name;
    const r = progression.feedColonyCat({
      name, by: pid, walk: s.walkStamp, area: mother.area, x: mother.x, z: mother.z,
    });
    if (r.result !== 'ok') return;

    little.fed = true;
    little.group.visible = false;
    s.fx?.burst(little.group.position, 0xf2c14e, 12);
    audio.trill(0.8);
    const { have, need } = r.progress;
    hud.toast(`You fed ${name} 🐟 — ${have}/${need}`);
    colonySync?.pushFeed({ cat: name, walk: s.walkStamp });
    if (s.net && s.colonyWalk) s.net.sendEvent({ v: 1, id: s.playerId, type: 'colony-feed', cat: name });
  }

  // v21 3b — carry. Neither half pays, records a feat or touches the save; the
  // only trace is the mouth's own bookkeeping, which endWalk (walk.js) turns
  // into marks. The item must still be on the ground when E lands: the prompt
  // is a frame old by then. In a co-walk each half tells the others (Task 8;
  // netevents.js's applyRemoteCarry), so they see it in my mouth or where I
  // left it — world state only, never a mark or a point on their side.
  // The yarn ball (controls review, 2026-11-19) goes in the mouth like a
  // carryable, but it is the walk's toy, not a 3b prop: no carry-pick event
  // (a co-walker sees it in the state message's toy position instead), no
  // mark, nothing saved. Picking it up makes it this device's (claimed).
  function pickUpYarn(s) {
    const toy = s.toy;
    if (!toy?.active || toy.held || !yarnInReach(s, s.cat.position)) return false;
    if (!pickUp(s.carry.mouth, { id: 'yarn', kind: 'yarn', toy: true })) return false;
    toy.hold();
    s.yarnStuck = 0;
    return true;
  }

  function pickUpCarryable(s, item) {
    if (!item?.onGround) return false;
    if (!pickUp(s.carry.mouth, item)) return false;
    s.carry.items.hold(item.id, s.cat);
    // (a job's own item is this device's alone: farmjobs.js)
    if (s.net && !item.job) s.net.sendEvent({ v: 1, id: s.playerId, type: 'carry-pick', itemId: item.id });
    return true;
  }

  // The one local drop path, whoever lets go (the player, or rain): set down
  // straight below the mouth, where carryables.update last put the held mesh,
  // so it lands in front of the cat and not hidden under its body. Kept inside
  // the area's bounds; if the mesh position is unusable, the cat's own spot.
  // Remembered against the item's home so a walk-end mark can say whether it
  // moved. The carry-drop is sent from here, not from the prompt, so a rain
  // slip reaches co-walkers too. Never over a raised deck (R42): the prompt
  // and the rain both hold off there already, and this refuses too, so an E
  // pressed on the frame the cat steps onto the pier keeps the thing held.
  function putDownCarried(s, /** @type {{ kick?: boolean }} */ { kick = true } = {}) {
    if (overDeck(s)) return null;
    if (s.carry.mouth.held?.toy) return putDownYarn(s, kick);
    const item = s.carry.items.list.find((it) => it.id === s.carry.mouth.held?.id);
    const at = item?.mesh?.position;
    const fromMouth = Number.isFinite(at?.x) && Number.isFinite(at?.z);
    let x = fromMouth ? at.x : s.cat.position.x;
    let z = fromMouth ? at.z : s.cat.position.z;
    const b = s.areaData?.bounds;
    if (b) {
      x = Math.min(b.maxX, Math.max(b.minX, x));
      z = Math.min(b.maxZ, Math.max(b.minZ, z));
    }
    const released = putDown(s.carry.mouth, x, z, item ? { x: item.homeX, z: item.homeZ } : null);
    if (released) {
      s.carry.items.placeAt(released.id, x, z);
      if (s.net && !released.job) s.net.sendEvent({ v: 1, id: s.playerId, type: 'carry-drop', itemId: released.id, pos: [x, z] });
    }
    return released;
  }

  // The yarn ball leaves the mouth with the little forward kick the old 🧶
  // button gave it (a ball to chase), from the mouth, kept in the bounds. A
  // rain slip just lets it fall where the mouth was.
  function putDownYarn(s, kick) {
    const toy = s.toy;
    const released = putDown(s.carry.mouth, 0, 0, null);
    if (!released || !toy) return released;
    const at = toy.mesh.position;
    const g = s.ground ?? FLAT_GROUND;
    const b = s.areaData?.bounds;
    let x = Number.isFinite(at.x) ? at.x : s.cat.position.x;
    let z = Number.isFinite(at.z) ? at.z : s.cat.position.z;
    if (b) {
      x = Math.min(b.maxX, Math.max(b.minX, x));
      z = Math.min(b.maxZ, Math.max(b.minZ, z));
    }
    const floor = g.flat ? 0 : g.y(x, z);
    if (kick) {
      _yarnFrom.set(x, Math.max(floor + 0.3, Number.isFinite(at.y) ? at.y : floor + 0.3), z);
      toy.throwFrom(_yarnFrom, player.forward(), 2.5);
    } else {
      toy.setPosition(_yarnFrom.set(x, floor, z));
    }
    s.batReady = true;
    return released;
  }

  // Falling rain loosens the grip (carry.js's tickRain). When the grip gives
  // out the item goes through the same putDownCarried the player's E uses, so
  // the carry-drop event goes out to co-walkers and the walk-end 'drop' mark
  // follows on its own. Nothing else happens: no points, no feat, no freeze.
  // While perched, swimming or over a raised deck the grip does not loosen at
  // all (the count simply resumes once the cat is back on solid ground): a
  // slip there could set the item inside a roof or car footprint, on the water
  // bed, or under the pier's boards (R42). Nor while the moves
  // (src/traversallive.js) are busy: on a crossing or mid-hop the floor
  // below her is an alley or a yard, not where she is. A walk without a
  // weather object (the den) or with a stub that lacks isRaining is dry.
  function tickCarryRain(s, dt) {
    const carry = s.carry;
    if (!carry?.mouth.held) return;
    if (s.perched || player.inWater || overDeck(s) || s.traversal?.busy || (carry.mouth.held.job && s.job?.active)) return; // (a place job's item stays in her mouth in the rain: no slip between its premise and its finish)
    const raining = s.weather?.isRaining?.() === true;
    if (!tickRain(carry.mouth, dt, raining)) return;
    const released = putDownCarried(s, { kick: false });
    if (released) hud.toast(`Slippery paws! You dropped the ${released.label ?? (released.job ? JOB_WORDS.goat.hat() : carryLabel(released.kind))}. 💧`);
  }

  function handleInteract(s) {
    if (!s.prompt || s.fight) return;
    // v21 3b Task 15 — any other E action gets the cat up: pressing E to pet a
    // den cat or greet a stray beside the cushion ends the nap (or the sip)
    // first, so nothing is done by a cat still drawn asleep. The 'rest' prompt
    // itself never shows while a rest is on (restInReach).
    if (s.rest && s.prompt.kind !== 'rest') s.rest = null;
    if (s.prompt.kind === 'bday-candles') {
      s.birthday?.blow();
    } else if (s.prompt.kind === 'carry') {
      pickUpCarryable(s, s.prompt.data);
    } else if (s.prompt.kind === 'yarn-pick') {
      pickUpYarn(s);
    } else if (s.prompt.kind === 'drop') {
      putDownCarried(s);
    } else if (s.prompt.kind === 'collect' && s.walk.carried < s.walk.carryCap) {
      const c = s.prompt.data;
      s.scene.remove(s.collectibleMeshes.get(c.id));
      s.collectibleMeshes.delete(c.id);
      s.walk.carried += 1;
      log.awardOnce('collectible', `col-${c.id}`, c.label);
      s.fx.burst(s.cat.position, 0xf2c14e, 12);
      bus.emit('guide:did', { what: 'collect' }); // the guided walk's step 4
      if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'collect', collectibleId: c.id });
    } else if (s.prompt.kind === 'tip') {
      const target = s.prompt.data;
      // v18 CF-2. Big Swat's cascade takes neighbouring props down with the
      // one you swatted, and EVERY prop that actually goes over pays its own
      // awardOnce('mischief', `tip-<id>`).
      //
      // This is not a rebalance: one tipped prop has always paid exactly one
      // mischief award. Before this, only the directly-swatted prop paid, so
      // flattening three in one cascade scored 1 point and moved the "Tip 3
      // things over" goal by 1 where three separate taps scored 3 and moved
      // it by 3 — an ability earned by tipping 40 things made tipping goals
      // slower. An earned ability must never be a downgrade.
      //
      // Which props went over is read back off tippables.list rather than
      // returned by tip(), so nothing about the tippables contract changes —
      // and neither does the wire event, which still names only the swatted
      // prop (a cascade is deliberately local spectacle; the spec's non-goals
      // forbid a new broadcast kind).
      //
      // Farming stays bounded exactly as before: awardOnce is keyed per prop
      // id per walk, and a prop that is down cannot be tipped again this
      // walk, so no prop can pay twice and the per-walk ceiling is still the
      // number of props the area has.
      const standing = s.tippables.list.filter((e) => !e.tipped && e !== target);
      if (s.tippables.tip(target)) {
        log.awardOnce('mischief', `tip-${target.id}`, 'a gravity check 🐾');
        for (const e of standing) {
          if (e.tipped) log.awardOnce('mischief', `tip-${e.id}`, 'a gravity check 🐾');
        }
        s.critters.dismayNear(target.group.position, 8);
        if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'tip', tipId: target.id });
      }
    } else if (s.prompt.kind === 'knock') {
      // v21 3b Task 10. Pays exactly what a tip pays (ruling P1): the shipped
      // mischief award, once per thing per walk, and its feat through pay() —
      // nothing more. knock() refuses a thing already down (a co-walker may
      // have knocked it since the prompt was drawn), so nothing pays twice.
      const target = s.prompt.data;
      if (s.knockables?.knock(target)) {
        // A noun phrase, like the tip's 'a gravity check 🐾': the HUD toasts
        // every discovery as "You spotted <label>" (ui/hud.js), so this reads
        // "You spotted the cup go over the edge 😼".
        log.awardOnce('mischief', 'knock-' + target.id, `the ${knockNoun(target.kind)} go over the edge 😼`);
        s.critters.dismayNear(target.group.position, 8);
        if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'knock', knockId: target.id });
      }
    } else if (s.prompt.kind === 'tip-gnome') {
      const gnome = s.prompt.data;
      gnome.group.rotation.z = -1.4;
      gnome.group.userData.tipped = true;
      log.awardOnce('mischief', 'tip-gnome', 'a gnome bowled over 🧙');
      if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'tip-gnome' });
    } else if (s.prompt.kind === 'farm') {
      // A Farm job taken on, its saucer lapped, its hat handed in, or the
      // scarecrow's hat tried on. What it pays and says comes with the events
      // (game/farmplay.js); here only what the cat herself does.
      const action = s.prompt.data;
      if (s.farm.act(action)) {
        if (action.kind === 'milk') {
          // head down to the saucer, facing it
          const dish = s.farm.jobs.saucer;
          const dx = dish.x - s.cat.position.x;
          const dz = dish.z - s.cat.position.z;
          if (Math.hypot(dx, dz) > 0.15) s.cat.rotation.y = Math.atan2(-dx, -dz);
          s.rest = startRest('drink');
        }
        else if (action.kind === 'deliver') hatAtDoor(s.carry, s.areaData);
      }
    } else if (s.prompt.kind === 'fair') {
      // A Fairground game taken on, the tins batted, a duck picked up. What it
      // pays and says comes with the events (game/fairplay.js).
      if (s.fair.act(s.prompt.data) && s.prompt.data.kind === 'bat') {
        // she turns to the shelf to bat at the tins
        const tin = s.areaData?.anchors?.tinCans?.[1];
        if (tin) s.cat.rotation.y = Math.atan2(-(tin.x - s.cat.position.x), -(tin.z - s.cat.position.z));
      }
    } else if (s.prompt.kind === 'market') {
      // A treat grabbed (anything in her mouth set down first), or, seen, a
      // shoo. What it pays and says comes with the events (game/marketplay.js);
      // a grab goes out as the existing carry-pick, nothing new (M7).
      if (s.market.act(s.prompt.data, s, { dropHeld: () => putDownCarried(s, { kick: false }) }) && s.net) {
        s.net.sendEvent({ v: 1, id: s.playerId, type: 'carry-pick', itemId: treatItemId(s.prompt.data.stall) });
      }
    } else if (s.prompt.kind === 'quest-accept') {
      s.quest.accept();
      hud.toast(s.quest.texts.offer);
      hud.setObjective(s.quest.texts.objective);
      if (s.questObject) s.questObject.visible = true;
      if (s.questGiver.marker) s.questGiver.marker.visible = false;
    } else if (s.prompt.kind === 'quest-complete') {
      if (s.quest.tryComplete(s.cat.position)) {
        log.award('quest', 'quest', s.quest.texts.done);
        hud.setObjective(null);
        if (s.questObject) s.questObject.visible = false;
      }
    } else if (s.prompt.kind === 'stray') {
      awardStrayGreet(s, s.prompt.data);
    } else if (s.prompt.kind === 'stray-feed') {
      feedStray(s, s.prompt.data);
    } else if (s.prompt.kind === 'den-little-feed') {
      feedDenLittle(s, s.prompt.data);
    } else if (s.prompt.kind === 'stray-gift') {
      // -----------------------------------------------------------------
      // v20 Ruffled Fur — THE RECONCILIATION. Resolved by the user, so the
      // spec's open question ("what is a gift here?") is answered rather
      // than re-opened:
      //
      //   * it is a TREAT BOUGHT WITH WHISKER POINTS, 10 of them. state.gifts
      //     is a list of world locations already stashed, not an inventory,
      //     and s.walk.carried is a count of collectibles in paw capped at
      //     2 — the game has no carried-gift concept, and inventing one is
      //     what the spec told us not to do. Whisker points are the one
      //     inventory the game actually has, and buy()/deductPoints are the
      //     one spending verb it already understands.
      //   * it is DETERMINISTIC. There is no roll. The grudge has already
      //     cost the player a friendship award and up to three scuffles; an
      //     offer that could fail and still eat the price is a slot machine.
      //
      // Ordered so nothing is consumed unless everything can succeed:
      //   1. is this really a stray (the strays-only rule) with a grudge left to clear;
      //   2. can it be paid for — checked BEFORE deducting, because
      //      deductPoints floors at zero and would otherwise happily take a
      //      player's last 4 points for a 10-point treat and hand back
      //      nothing. This is the "if they cannot afford it, nothing is
      //      consumed and no grudge is cleared" clause, and it is why the
      //      check is not simply `deductPoints(TREAT_COST) > 0`;
      //   3. only then deduct, and only then forgive.
      // -----------------------------------------------------------------
      const stray = s.prompt.data;
      if (!isGrudgeableStray(s.strayCats, stray) || !progression.hasGrudge?.(stray.name)) return;
      if (spendablePoints() < TREAT_COST) {
        hud.toast(`A treat costs ${TREAT_COST} 🐾. Find some more first.`);
        return;
      }
      if ((progression.deductPoints?.(TREAT_COST) ?? 0) <= 0) return;
      hud.setPoints?.(progression.state.points);
      // forgiveGrudge is the SINGLE gate on everything below, exactly as
      // leaveGift/claimGift are for Gift Paws: it returns false when there
      // was nothing to forgive, so a second E-press cannot repaint the tag,
      // re-toast, or hand out a second re-greet. The hasGrudge check above
      // means it cannot fail here — but riding the return value rather than
      // assuming it is what stops the two from ever drifting apart.
      if (!progression.forgiveGrudge?.(stray.name)) return;
      // LOAD-BEARING, and called only now that the forgive actually paid.
      // The hostility roll is a pure function of (walkStamp, name), so the
      // cat just forgiven would roll hostile again on the very next greet and
      // the reconciliation would eat itself. This exemption is what lets the
      // spec's "the greet then proceeds normally" actually be normal. Gating
      // it on the return value is what stops a no-op forgive from quietly
      // granting a free re-roll exemption.
      s.enemies?.markForgiven(stray.name);
      // The payoff beat, on the spot: the name tag repaints in place (the
      // entire reason nametag.setNameTagMood exists) and the cat turns to
      // you in the greeting pose. forgive() also clears stray.greeted, so the
      // greet prompt is back on the very next frame — capped as ever by
      // recordGreet's per-walk dedup and awardOnce's per-walk `friend-<name>`
      // key, so the round trip costs 10 and pays 6 at most once. Nothing to
      // farm: it is a net loss by design.
      s.strayCats.forgive(stray, s.cat.position);
      s.fx?.burst(stray.group.position, 0xe05a7a, 14);
      hud.toast(`${stray.name} takes the treat… and forgives you ♡`);
      catVoice();
    } else if (s.prompt.kind === 'clan-greet') {
      const cat = s.prompt.data;
      s.clanCats.greet(cat, s.cat.position);
      audio.trill();
      clanPay(s, 'friend', `clan-friend-${cat.id}`, `a nose touch with ${cat.name}`);
      // her made cat's role: the cat says one kind line to her (game/rolewalk.js, loaded only for a role with lines)
      const said = s.roleWalk?.clanCatSays(s.cat.userData?.role, cat.id, cat.name);
      if (said) hud.toast(said);
    } else if (s.prompt.kind === 'clan-boop') {
      const cat = s.prompt.data;
      s.clanCats.boop(cat, s.cat.position);
      audio.purr();
      hud.toast(`💕 boop with ${cat.name}!`);
      clanPay(s, 'boop', `clan-boop-${cat.id}`, `a nose boop with ${cat.name} 💕`);
    } else if (s.prompt.kind === 'clan-patrol') {
      // Task 6: no award here; endClanPatrol pays at the end, if long enough.
      const cat = s.prompt.data;
      if (s.clanBuddy || cat.patrolled || !s.clanCats.startBuddy(cat, s.cat)) return;
      cat.patrolled = true;
      s.clanBuddy = cat;
      hud.toast(phrase('patrol.start', cat.name));
      if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'clan-buddy', catId: cat.id, on: true });
    } else if (s.prompt.kind === 'clan-bye') {
      const cat = s.prompt.data;
      if (s.clanBuddy !== cat) return;
      const { seconds } = s.clanCats.endBuddy(cat);
      endClanPatrol(s, cat, 'bye', seconds);
    } else if (s.prompt.kind === 'ghost') {
      const ghost = s.prompt.data;
      s.ghosts.greet(ghost, s.cat.position);
      s.catsGreeted += 1;
      catVoice();
      // local one-time award, same shape as the stray 'friend' award above —
      // only fires cloud.recordGreet on the walk this ghost is first
      // greeted (points > 0 means awardOnce actually paid out this time).
      const points = log.awardOnce('friend', `friend-ghost-${ghost.playerId}`, `${ghost.petName} 👻 visited`);
      if (points > 0 && MP) {
        const cloud = getCloud();
        if (cloud) {
          const name = ghost.petName;
          cloud.recordGreet(pid, getPsecret(), ghost.playerId, s.walkStamp)
            .then((greets) => {
              // same 1/3/6 ladder wording as Task 3's completeBoop toasts
              if (greets === 1) hud.toast(`You've met ${name} before! ♡`);
              else if (greets === 3) hud.toast(`${name} is now your friend! ♥`);
              else if (greets === 6) hud.toast(`${name} is now your BEST friend! 💕`);
            })
            .catch((err) => { console.warn('Whisker Walk: ghost recordGreet failed', err); note('cloud', err); });
        }
      }
    } else if (s.prompt.kind === 'kitten') {
      s.kittenEnc.interact();
      // Dispatches on the walk's fixed plan kind (set once in startWalk),
      // never the live progression.state.kitten.stage — see the comment on
      // session.kittenPlanKind above for why.
      if (s.kittenPlanKind === 'trail') {
        progression.setKittenStage(1);
        hud.toast('A tiny mew… but nothing here. Maybe next time. 🐾');
        log.award('quest', 'kitten-trail', 'you followed the tiny paw prints');
      } else if (s.kittenPlanKind === 'meet') {
        progression.setKittenStage(2);
        hud.toast('The kitten trusts you! She follows close. 🐱');
        log.award('quest', 'kitten-meet', 'a lost kitten befriended');
      } else {
        log.awardOnce('pet', 'kitten-nuzzle', 'a nuzzle from Mochi');
      }
    } else if (s.prompt.kind === 'area-life') {
      s.areaLife.interact?.();
    } else if (s.prompt.kind === 'den-cat') {
      // A purr from a tamed colony cat. One award per cat, ever (awardOnce);
      // petting again just makes it sit up and purr for a moment.
      const dc = s.prompt.data;
      s.denCats.pet(dc);
      log.awardOnce('pet', 'den-' + dc.name, `a purr from ${dc.name}`);
      catVoice();
    } else if (s.prompt.kind === 'gift-leave') {
      // v18 Gift Paws. progression.leaveGift is the gate: it refuses an
      // unknown area, a spot that already holds one, and the save's cap, and
      // returns false without writing — so the award, the prop and the toast
      // all hang off "a gift was actually stashed" rather than off "E was
      // pressed near a viewpoint".
      const sc = s.prompt.data;
      if (progression.leaveGift?.(s.areaId, sc.id)) {
        s.gifts.add(s.areaId, sc);
        // The existing 'gift' award type at its existing value — the same
        // one the receiving paths pay. Nothing is rebalanced: this is a new
        // discovery, not a new price. It is also what makes the ability's
        // own feat ("Give or receive 3 gifts") count giving, which until now
        // nothing in the game could do. Bounded: one per scenic spot, and
        // the save holds at most 8 outstanding gifts.
        log.awardOnce('gift', `gift-left-${s.areaId}-${sc.id}`, `a gift tucked away at ${sc.label}`);
        s.fx.burst(s.cat.position, 0xe05a7a, 12);
        hud.toast(`Gift hidden at ${sc.label} 🎁 someone will find it`);
        catVoice();
      } else {
        hud.toast('You are out of gifts to leave for now 🎁');
      }
    } else if (s.prompt.kind === 'race') {
      s.race.begin();
    } else if (s.prompt.kind === 'dig') {
      const treat = s.scent.digAt(s.cat.position);
      if (treat) {
        log.awardOnce('treasure', treat.id, 'a buried treasure!');
        s.fx.burst(s.cat.position, 0xf2c14e, 12);
        if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'dig', treatId: treat.id });
        // v21 3b Task 11 — the hole, filled back in, stays as a private mark.
        leaveMark(s, { kind: 'dig', id: null, x: treat.x, z: treat.z });
      }
    } else if (s.prompt.kind === 'mark') {
      // v21 3b Task 11 — pays nothing. A re-mark refreshes the one mark (same
      // key) and clears contested. A puff of bark so the press shows even when
      // the cat's own body hides the patch at the foot of the post.
      const m = s.prompt.data;
      if (leaveMark(s, { kind: 'scratch', id: m.id, x: m.x, z: m.z })) {
        s.fx?.burst({ x: m.x, y: (s.ground ?? FLAT_GROUND).y(m.x, m.z) + 0.3, z: m.z }, 0x9c7a55, 8);
      }
    } else if (s.prompt.kind === 'border-mark') {
      // v21 3b Task 12 — pays nothing, says nothing. My paw goes down on their
      // mark and their mark goes pale, now and on every later walk (walk.js
      // reads my border marks back at walk start). Nobody contests it back.
      const d = s.prompt.data;
      if (leaveMark(s, { kind: 'border', id: borderMarkId(s.areaId, d.ring), x: d.x, z: d.z })) {
        s.rival?.borderMarks?.setContested(d.index);
        s.fx?.burst({ x: d.x, y: (s.ground ?? FLAT_GROUND).y(d.x, d.z) + 0.2, z: d.z }, 0xe0782f, 8);
      }
    } else if (s.prompt.kind === 'border') {
      askCrossing(s, s.prompt.data);
    } else if (s.prompt.kind === 'border-info') {
      // Says which way; nothing to do.
    } else if (s.prompt.kind === 'gate') {
      askGate(s, s.prompt.data);
    } else if (s.prompt.kind === 'gate-buy') {
      askGateBuy(s, s.prompt.data);
    } else if (s.prompt.kind === 'gate-info') {
      // A gate's sign; nothing to do.
    } else if (s.prompt.kind === 'rest') {
      // v21 3b Task 15 — for nothing but the fun of it: no award, no feat, no
      // goal, no discovery, nothing saved, nothing on the wire (ruling P1).
      // avatar.js holds the pose and ends it: a drink or a nibble after three
      // seconds, a nap the moment the cat moves. A nap purrs from the start.
      if (s.rest) return;
      const rest = startRest(s.prompt.data?.kind);
      if (!rest) return;
      s.rest = rest;
      hud.toast(REST_TOASTS[rest.kind]);
      if (rest.kind === 'nap') { audio.purr?.(NAP_PURR_LEN); bus.emit('purr', { seconds: NAP_PURR_LEN }); }
    } else if (s.prompt.kind === 'scratch') {
      s.prompt.data.scratched = true;
      s.critters.scratchHello?.(s.prompt.data); // they kneel for it (lifelike people)
      log.award('pet', 'pet', 'blissful head scratches');
      audio.purr(2.5);
      bus.emit('purr', { seconds: 2.5 }); // the haptic purr, as long as the sound
      if (PERSONALITIES[s.cat.userData.breed].special === 'napper') {
        log.award('perk', 'nap-pet', 'a deep contented purr'); // Persians LIVE for this
      }
    } else if (s.prompt.kind === 'boop') {
      const remote = s.prompt.data;
      // if they already sent us a request within the last 4s, this E press
      // IS the counter-request — complete the boop immediately instead of
      // starting a fresh wait.
      if (s.incomingBoop && s.incomingBoop.fromId === remote.playerId && nowSec() <= s.incomingBoop.until) {
        completeBoop(s, remote.playerId);
      } else {
        s.pendingBoop = { withId: remote.playerId, until: nowSec() + 4 };
        if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'boop-request', toId: remote.playerId });
        hud.toast('waiting for a boop back… 💕');
      }
    }
  }

  return {
    doMeow, doPounceOrClimb, doCameraToggle, handleTouchAction,
    setPrompt, updateInteractions, awardStrayGreet, handleInteract, tickCarryRain,
    // Task 6: walk.js's onClanBuddyEnd calls it (patrol together).
    endClanPatrol,
    // The guided first walk (game/guidewalk.js) asks before step 3.
    canFeedStray,
    // Exported for test/interactions.test.js. updateInteractions calls it
    // itself — main.js does not need to, and must not start, or the senses
    // would run twice a frame.
    updateSenses,
  };
}
