// Player interactions and prompts, lifted out of main.js's init() closure.
//
// Two related layers live here:
//   * the touch dispatch that shares the action helpers (interactactions.js: doMeow/doPounceOrClimb/doCameraToggle)
//     with the keydown handler, and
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

import { PERSONALITIES } from '../cat/brain.js';
import { FLAT_GROUND } from '../ground.js';
import { isGrudgeableStray } from '../straycats.js';
import { keySniff } from './autosniff.js';
import { CATALOG } from '../progression.js';
import { nowSec } from './util.js';
import { hatAtDoor } from './farmplay.js';
import { treatItemId } from '../marketnone.js';
import { knockNoun } from '../propsets.js';
import { borderMarkId } from '../marks.js';
import { postsFor } from '../borderposts.js';
import { postStatus } from '../bordercross.js';
import { liveEndsFor, GATE_PREFETCH_REACH } from '../gateways.js';
import { gateStatus } from '../gatecross.js';
import { phrase } from '../clanphrases.js';
import { startRest, REST_TOASTS, NAP_PURR_LEN, REST_REACH } from '../rests.js';
import { bus } from '../events.js';
import { note, track } from '../diagnostics.js';

// How far off the cat spots the Gorge's goat for the journal: past its 6 m
// notice (critters.js GOAT_NOTICE), so she sees it before it bolts.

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
import { createStrayCare } from './straycare.js';
import { createInteractSenses } from './interactsenses.js';
import { createInteractMarks } from './interactmarks.js';
import { createInteractActions } from './interactactions.js';
import { createPromptScan, GOAT_SPOT, STRAY_PROMPT_RANGE, TREAT_COST } from './interactprompts.js';
export { GOAT_SPOT, TREAT_COST } from './interactprompts.js';
import { createInteractCarry, yarnInReach } from './interactcarry.js';
export { yarnInReach } from './interactcarry.js';
export { CLAN_PAY_CAP } from './straycare.js';
/** @typedef {import('../types/gameplay.js').PlaySession} PlaySession */
// How close you stand to pet a tamed cat at home in the den.
// v21 3b Task 10: how close a perched cat must be to something on its ledge
// to knock it off.
// v21 3b Task 15: REST_REACH, how close the cat must be to a bowl, a dish or a
// cushion to drink, eat or nap there, is rests.js's (imported above; the
// Market's fountain and flour-sack finds read the same one).

/** @param {any} opts @returns {import('../types/gameplay.js').InteractionCalls} */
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
  function prefetchNearGates(/** @type {PlaySession} */ s, /** @type {import('three').Vector3} */ catP) {
    let done = gatesFetched.get(s);
    const fetch = (/** @type {string} */ id, /** @type {string} */ to) => {
      if (!done) { done = new Set(); gatesFetched.set(s, done); }
      done.add(id);
      prefetchArea(to);
    };
    const near = (/** @type {{ x: number, z: number }} */ p) => Math.hypot(p.x - catP.x, p.z - catP.z) <= GATE_PREFETCH_REACH;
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
  const { doMeow, doPounceOrClimb, doCameraToggle } =
    createInteractActions({ progression, hud, audio, log, player, catVoice, petNameFor, getSession });

  // Touch action-cluster/pause/prompt-pill dispatch — mirrors the same
  // session/engaged/mode guards the keydown handler below applies per key.
  function handleTouchAction(/** @type {string} */ name) {
    const session = getSession(); track('use', `btn:${name}`);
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
  function setPrompt(/** @type {string | null} */ text) {
    hud.setPrompt(text, getIsTouch());
  }

  const { updateSenses, openScenicNear, claimFoundGift, maybeScuffle, restInReach } =
    createInteractSenses({ progression, hud, audio, log, player, getSession });
  const { markableToScratch, borderDecalToScent, leaveMark } = createInteractMarks({ progression, hud });


  const { spendablePoints, clanPay, endClanPatrol, awardStrayGreet, outsider, livesElsewhere, canFeedStray, feedStray, feedDenLittle } =
    createStrayCare({ progression, hud, audio, log, pid, colonySync, catVoice });

  const { pickUpYarn, pickUpCarryable, putDownCarried, tickCarryRain } = createInteractCarry({ hud, player, audio });

  // Built here, after the stray and carry helpers it hands on (a const is not usable before its line).
  const updateInteractions = createPromptScan({
    progression, log, hud, audio, player, pid, getSession, getIsTouch, colonySync, prefetchArea, askCrossing, askGate, askGateBuy,
    setPrompt, spendablePoints, outsider, livesElsewhere, restInReach, markableToScratch, borderDecalToScent, openScenicNear,
    claimFoundGift, maybeScuffle, prefetchNearGates, updateSenses, canFeedStray, catVoice, petNameFor, MP, getCloud, getPsecret,
  });

  function handleInteract(/** @type {PlaySession} */ s) {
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
      s.scene.remove(/** @type {import('three').Object3D} */ (s.collectibleMeshes.get(c.id)));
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
            .then((/** @type {number | null | undefined} */ greets) => {
              // same 1/3/6 ladder wording as Task 3's completeBoop toasts
              if (greets === 1) hud.toast(`You've met ${name} before! ♡`);
              else if (greets === 3) hud.toast(`${name} is now your friend! ♥`);
              else if (greets === 6) hud.toast(`${name} is now your BEST friend! 💕`);
            })
            .catch((/** @type {unknown} */ err) => { console.warn('Whisker Walk: ghost recordGreet failed', err); note('cloud', err); });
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
    } else if (s.prompt.kind === 'area-life' || s.prompt.kind === 'story') {
      (s.prompt.data ?? s.areaLife).interact?.(); // (a story's prompt carries the story itself)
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
      hud.toast(REST_TOASTS[/** @type {keyof typeof REST_TOASTS} */ (rest.kind)]);
      if (rest.kind === 'nap') { audio.purr?.(NAP_PURR_LEN); bus.emit('purr', { seconds: NAP_PURR_LEN }); }
    } else if (s.prompt.kind === 'scratch') {
      s.prompt.data.scratched = true;
      s.critters.scratchHello?.(s.prompt.data); // they kneel for it (lifelike people)
      log.award('pet', 'pet', 'blissful head scratches');
      audio.purr(2.5);
      bus.emit('purr', { seconds: 2.5 }); // the haptic purr, as long as the sound
      if (PERSONALITIES[/** @type {keyof typeof PERSONALITIES} */ (s.cat.userData.breed)].special === 'napper') {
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
