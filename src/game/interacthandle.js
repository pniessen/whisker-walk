// What the E button does, lifted out of interactions.js's createInteractions closure (a pure move, no change in
// behaviour). handleInteract takes the live session `s` and a context object `d` holding what the closure
// used to share: the logger, hud, audio, the stray-care, carry and mark helpers, and the crossing openers.
// interactions.js builds `d` once and hands handleInteract back as `(s) => handleInteract(s, d)`.
//
// The longer branches sit in named module-level helpers below (tipProp, farmAct, reconcileStray, ghostGreet).
import { PERSONALITIES } from '../cat/brain.js';
import { FLAT_GROUND } from '../ground.js';
import { isGrudgeableStray } from '../straycats.js';
import { nowSec } from './util.js';
import { hatAtDoor } from './farmplay.js';
import { treatItemId } from '../marketnone.js';
import { knockNoun } from '../propsets.js';
import { borderMarkId } from '../marks.js';
import { phrase } from '../clanphrases.js';
import { startRest, REST_TOASTS, NAP_PURR_LEN } from '../rests.js';
import { bus } from '../events.js';
import { note } from '../diagnostics.js';
import { TREAT_COST } from './interactprompts.js';

/** @typedef {ReturnType<typeof JSON.parse>} Loose the session and the context are loose by nature (JSON.parse is typed to give back the any type), as they were in the closure */

// The tip prompt: Big Swat's cascade, each prop that goes over paying its own award.
/** @param {Loose} s @param {Loose} d @returns {boolean} the prop went over now */
function tipProp(s, d) {
  const { log } = d;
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
  const standing = s.tippables.list.filter((/** @type {Loose} */ e) => !e.tipped && e !== target);
  if (s.tippables.tip(target)) {
    log.awardOnce('mischief', `tip-${target.id}`, 'a gravity check 🐾');
    for (const e of standing) {
      if (e.tipped) log.awardOnce('mischief', `tip-${e.id}`, 'a gravity check 🐾');
    }
    s.critters.dismayNear(target.group.position, 8);
    if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'tip', tipId: target.id });
    return true;
  }
  return false; // (already down: a co-walker or a cascade got there first)
}

// The farm prompt: a Farm job taken on, its saucer lapped, its hat handed in, or the scarecrow's hat tried on.
/** @param {Loose} s */
function farmAct(s) {
  // What it pays and says comes with the events (game/farmplay.js); here only what the cat herself does.
  const action = s.prompt.data;
  const ok = !!s.farm.act(action);
  if (ok) {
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
  return ok; // (whether the job's act went through: the press answers yes or not yet)
}

// The stray-gift prompt: the reconciliation, a treat bought with whisker points.
/** @param {Loose} s @param {Loose} d */
function reconcileStray(s, d) {
  const { progression, hud, spendablePoints, catVoice } = d;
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
  if (!isGrudgeableStray(s.strayCats, stray) || !progression.hasGrudge?.(stray.name)) return false;
  if (spendablePoints() < TREAT_COST) {
    hud.toast(`A treat costs ${TREAT_COST} 🐾. Find some more first.`);
    return false;
  }
  if ((progression.deductPoints?.(TREAT_COST) ?? 0) <= 0) return false;
  hud.setPoints?.(progression.state.points);
  // forgiveGrudge is the SINGLE gate on everything below, exactly as
  // leaveGift/claimGift are for Gift Paws: it returns false when there
  // was nothing to forgive, so a second E-press cannot repaint the tag,
  // re-toast, or hand out a second re-greet. The hasGrudge check above
  // means it cannot fail here — but riding the return value rather than
  // assuming it is what stops the two from ever drifting apart.
  if (!progression.forgiveGrudge?.(stray.name)) return false;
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
  return true;
}

// The ghost prompt: greeting another player's ghost.
/** @param {Loose} s @param {Loose} d */
function ghostGreet(s, d) {
  const { log, hud, catVoice, MP, getCloud, pid, getPsecret } = d;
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
        .then((/** @type {Loose} */ greets) => {
          // same 1/3/6 ladder wording as Task 3's completeBoop toasts
          if (greets === 1) hud.toast(`You've met ${name} before! ♡`);
          else if (greets === 3) hud.toast(`${name} is now your friend! ♥`);
          else if (greets === 6) hud.toast(`${name} is now your BEST friend! 💕`);
        })
        .catch((/** @type {Loose} */ err) => { console.warn('Whisker Walk: ghost recordGreet failed', err); note('cloud', err); });
    }
  }
}

// E pressed with a prompt showing: do what that prompt kind does. `s` is the live session, `d` the context
// interactions.js builds once (see the top of this file).
/** @param {Loose} s @param {Loose} d */
export function handleInteract(s, d) {
  const {
    log, hud, audio, catVoice, progression, completeBoop,
    pickUpYarn, pickUpCarryable, putDownCarried, leaveMark,
    awardStrayGreet, feedStray, feedDenLittle, clanPay, endClanPatrol,
    askCrossing, askGate, askGateBuy,
  } = d;
  if (!s.prompt || s.fight) return;
  // Every press answers (src/answers/index.js, d.answer): the reaction at the thing, its sound and a line near the action. The HUD toast stays.
  const at = (/** @type {{ x: number, z: number }} */ q) => ({ x: q.x, z: q.z });
  const say = (/** @type {string} */ kind, /** @type {{ x: number, z: number }} */ where, /** @type {Record<string, unknown>} */ opts = {}) =>
    d.answer?.(kind, at(where), { fx: s.fx, audio, ground: s.ground, scene: s.scene, reduced: !!s.reducedMotion, ...opts });
  // v21 3b Task 15 — any other E action gets the cat up: pressing E to pet a
  // den cat or greet a stray beside the cushion ends the nap (or the sip)
  // first, so nothing is done by a cat still drawn asleep. The 'rest' prompt
  // itself never shows while a rest is on (restInReach).
  const answerWalk = d.answerWalk; // (the walk's own press answers: src/answers/walkkinds.js; absent in a test that does not wire it)
  if (s.rest && s.prompt.kind !== 'rest') s.rest = null;
  if (s.prompt.kind === 'bday-candles') {
    s.birthday?.blow();
    answerWalk?.(s);
  } else if (s.prompt.kind === 'carry') {
    pickUpCarryable(s, s.prompt.data);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'yarn-pick') {
    pickUpYarn(s);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'drop') {
    putDownCarried(s);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'collect') { // a find a co-walker just took is not counted or paid twice
    if (!(s.walk.carried < s.walk.carryCap && s.collectibleMeshes.has(s.prompt.data.id))) answerWalk?.(s, false); // (paws full, or taken already)
    else {
      const c = s.prompt.data;
      s.scene.remove(s.collectibleMeshes.get(c.id));
      s.collectibleMeshes.delete(c.id);
      s.walk.carried += 1;
      log.awardOnce('collectible', `col-${c.id}`, c.label);
      s.fx.burst(s.cat.position, 0xf2c14e, 12);
      bus.emit('guide:did', { what: 'collect' }); // the guided walk's step 4
      if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'collect', collectibleId: c.id });
      answerWalk?.(s);
    }
  } else if (s.prompt.kind === 'tip') {
    const target = s.prompt.data;
    const went = tipProp(s, d);
    say(went ? 'success' : 'notyet', target.group.position, { lineId: went ? 'answer.success.tip' : 'answer.notyet.tip' });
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
      answerWalk?.(s);
    } else answerWalk?.(s, false);
  } else if (s.prompt.kind === 'tip-gnome') {
    const gnome = s.prompt.data;
    gnome.group.rotation.z = -1.4;
    gnome.group.userData.tipped = true;
    log.awardOnce('mischief', 'tip-gnome', 'a gnome bowled over 🧙');
    if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'tip-gnome' });
    say('success', gnome.group.position, { lineId: 'answer.success.gnome' });
  } else if (s.prompt.kind === 'farm') {
    answerWalk?.(s, farmAct(s));
  } else if (s.prompt.kind === 'fair') {
    // A Fairground game taken on, the tins batted, a duck picked up. What it
    // pays and says comes with the events (game/fairplay.js).
    const fairOk = !!s.fair.act(s.prompt.data);
    if (fairOk && s.prompt.data.kind === 'bat') {
      // she turns to the shelf to bat at the tins
      const tin = s.areaData?.anchors?.tinCans?.[1];
      if (tin) s.cat.rotation.y = Math.atan2(-(tin.x - s.cat.position.x), -(tin.z - s.cat.position.z));
    }
    answerWalk?.(s, fairOk);
  } else if (s.prompt.kind === 'market') {
    // A treat grabbed (anything in her mouth set down first), or, seen, a
    // shoo. What it pays and says comes with the events (game/marketplay.js);
    // a grab goes out as the existing carry-pick, nothing new (M7).
    const marketOk = !!s.market.act(s.prompt.data, s, { dropHeld: () => putDownCarried(s, { kick: false }) });
    if (marketOk && s.net) {
      s.net.sendEvent({ v: 1, id: s.playerId, type: 'carry-pick', itemId: treatItemId(s.prompt.data.stall) });
    }
    answerWalk?.(s, marketOk);
  } else if (s.prompt.kind === 'quest-accept') {
    s.quest.accept();
    hud.toast(s.quest.texts.offer);
    hud.setObjective(s.quest.texts.objective);
    if (s.questObject) s.questObject.visible = true;
    if (s.questGiver.marker) s.questGiver.marker.visible = false;
    say('accept', s.cat.position, { lineId: 'answer.accept.quest' });
  } else if (s.prompt.kind === 'quest-complete') {
    if (s.quest.tryComplete(s.cat.position)) {
      log.award('quest', 'quest', s.quest.texts.done);
      hud.setObjective(null);
      if (s.questObject) s.questObject.visible = false;
      say('success', s.cat.position, { lineId: 'answer.success.quest' });
    } else {
      say('notyet', s.cat.position, { lineId: 'answer.notyet.quest' });
    }
  } else if (s.prompt.kind === 'stray') {
    awardStrayGreet(s, s.prompt.data);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'stray-feed') {
    answerWalk?.(s, feedStray(s, s.prompt.data) !== false);
  } else if (s.prompt.kind === 'den-little-feed') {
    answerWalk?.(s, feedDenLittle(s, s.prompt.data) !== false);
  } else if (s.prompt.kind === 'stray-gift') {
    answerWalk?.(s, reconcileStray(s, d));
  } else if (s.prompt.kind === 'clan-greet') {
    const cat = s.prompt.data;
    s.clanCats.greet(cat, s.cat.position);
    audio.trill();
    clanPay(s, 'friend', `clan-friend-${cat.id}`, `a nose touch with ${cat.name}`);
    // her made cat's role: the cat says one kind line to her (game/rolewalk.js, loaded only for a role with lines)
    const said = s.roleWalk?.clanCatSays(s.cat.userData?.role, cat.id, cat.name);
    if (said) hud.toast(said);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'clan-boop') {
    const cat = s.prompt.data;
    s.clanCats.boop(cat, s.cat.position);
    audio.purr();
    hud.toast(`💕 boop with ${cat.name}!`);
    clanPay(s, 'boop', `clan-boop-${cat.id}`, `a nose boop with ${cat.name} 💕`);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'clan-patrol') {
    // Task 6: no award here; endClanPatrol pays at the end, if long enough.
    const cat = s.prompt.data;
    if (s.clanBuddy || cat.patrolled || !s.clanCats.startBuddy(cat, s.cat)) { say('notyet', s.cat.position, { lineId: 'answer.notyet.patrol' }); return; }
    cat.patrolled = true;
    s.clanBuddy = cat;
    hud.toast(phrase('patrol.start', cat.name));
    if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'clan-buddy', catId: cat.id, on: true });
    say('accept', s.cat.position, { lineId: 'answer.accept.patrol' });
  } else if (s.prompt.kind === 'clan-bye') {
    const cat = s.prompt.data;
    if (s.clanBuddy !== cat) { say('notyet', s.cat.position, { lineId: 'answer.notyet.bye' }); return; }
    const { seconds } = s.clanCats.endBuddy(cat);
    endClanPatrol(s, cat, 'bye', seconds);
    say('success', s.cat.position, { lineId: 'answer.success.bye' });
  } else if (s.prompt.kind === 'ghost') {
    ghostGreet(s, d);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'kitten') {
    s.kittenEnc.interact();
    // Dispatches on the walk's fixed plan kind (set once in startWalk),
    // never the live progression.state.kitten.stage — see the comment on
    // session.kittenPlanKind above for why.
    if (s.kittenPlanKind === 'trail') {
      progression.setKittenStage(1);
      hud.toast('A tiny mew… but nothing here. Maybe next time. 🐾');
      log.award('quest', 'kitten-trail', 'you followed the tiny paw prints');
      say('look', s.cat.position, { lineId: 'answer.look.kitten' });
    } else if (s.kittenPlanKind === 'meet') {
      progression.setKittenStage(2);
      hud.toast('The kitten trusts you! She follows close. 🐱');
      log.award('quest', 'kitten-meet', 'a lost kitten befriended');
      say('success', s.cat.position, { lineId: 'answer.success.kitten' });
    } else {
      log.awardOnce('pet', 'kitten-nuzzle', 'a nuzzle from Mochi');
      say('success', s.cat.position, { lineId: 'answer.success.nuzzle' });
    }
  } else if (s.prompt.kind === 'area-life' || s.prompt.kind === 'story') {
    if ((s.prompt.data ?? s.areaLife).interact?.() === 'eat' && !s.rest) s.rest = startRest('eat'); // (a story's prompt carries the story itself; a plate's press answers 'eat': the short eat pose, Kettle Quay)
    if (s.prompt.kind !== 'story') answerWalk?.(s); // (a story answers its own press)
  } else if (s.prompt.kind === 'den-cat') {
    // A purr from a tamed colony cat. One award per cat, ever (awardOnce);
    // petting again just makes it sit up and purr for a moment.
    const dc = s.prompt.data;
    s.denCats.pet(dc);
    log.awardOnce('pet', 'den-' + dc.name, `a purr from ${dc.name}`);
    catVoice();
    answerWalk?.(s);
  } else if (s.prompt.kind === 'gift-leave') {
    // v18 Gift Paws. progression.leaveGift is the gate: it refuses an
    // unknown area, a spot that already holds one, and the save's cap, and
    // returns false without writing — so the award, the prop and the toast
    // all hang off "a gift was actually stashed" rather than off "E was
    // pressed near a viewpoint".
    const sc = s.prompt.data;
    const giftOk = !!progression.leaveGift?.(s.areaId, sc.id);
    if (giftOk) {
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
    answerWalk?.(s, giftOk);
  } else if (s.prompt.kind === 'lift') {
    d.doLift(s.prompt.data);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'move') {
    s.traversal.jump({ cat: s.cat, player: d.player, session: s });
    answerWalk?.(s);
  } else if (s.prompt.kind === 'race') {
    s.race.begin();
    answerWalk?.(s, s.race.state === 'running');
  } else if (s.prompt.kind === 'dig') {
    const treat = s.scent.digAt(s.cat.position);
    if (treat) {
      log.awardOnce('treasure', treat.id, 'a buried treasure!');
      s.fx.burst(s.cat.position, 0xf2c14e, 12);
      if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'dig', treatId: treat.id });
      // v21 3b Task 11 — the hole, filled back in, stays as a private mark.
      leaveMark(s, { kind: 'dig', id: null, x: treat.x, z: treat.z });
      answerWalk?.(s);
    } else answerWalk?.(s, false);
  } else if (s.prompt.kind === 'mark') {
    // v21 3b Task 11 — pays nothing. A re-mark refreshes the one mark (same
    // key) and clears contested. A puff of bark so the press shows even when
    // the cat's own body hides the patch at the foot of the post.
    const m = s.prompt.data;
    const markOk = leaveMark(s, { kind: 'scratch', id: m.id, x: m.x, z: m.z });
    if (markOk) s.fx?.burst({ x: m.x, y: (s.ground ?? FLAT_GROUND).y(m.x, m.z) + 0.3, z: m.z }, 0x9c7a55, 8);
    answerWalk?.(s, markOk);
  } else if (s.prompt.kind === 'border-mark') {
    // v21 3b Task 12 — pays nothing, says nothing. My paw goes down on their
    // mark and their mark goes pale, now and on every later walk (walk.js
    // reads my border marks back at walk start). Nobody contests it back.
    const dd = s.prompt.data;
    const borderOk = leaveMark(s, { kind: 'border', id: borderMarkId(s.areaId, dd.ring), x: dd.x, z: dd.z });
    if (borderOk) {
      s.rival?.borderMarks?.setContested(dd.index);
      s.fx?.burst({ x: dd.x, y: (s.ground ?? FLAT_GROUND).y(dd.x, dd.z) + 0.2, z: dd.z }, 0xe0782f, 8);
    }
    answerWalk?.(s, borderOk);
  } else if (s.prompt.kind === 'border') {
    askCrossing(s, s.prompt.data);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'border-info') {
    // Says which way; nothing to do.
    answerWalk?.(s);
  } else if (s.prompt.kind === 'gate') {
    askGate(s, s.prompt.data);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'gate-buy') {
    askGateBuy(s, s.prompt.data);
    answerWalk?.(s);
  } else if (s.prompt.kind === 'gate-info') {
    // A gate's sign; nothing to do.
    answerWalk?.(s);
  } else if (s.prompt.kind === 'rest') {
    // v21 3b Task 15 — for nothing but the fun of it: no award, no feat, no
    // goal, no discovery, nothing saved, nothing on the wire (ruling P1).
    // avatar.js holds the pose and ends it: a drink or a nibble after three
    // seconds, a nap the moment the cat moves. A nap purrs from the start.
    if (s.rest) { answerWalk?.(s, false); return; }
    const rest = startRest(s.prompt.data?.kind);
    if (!rest) { answerWalk?.(s, false); return; }
    s.rest = rest;
    hud.toast(/** @type {Loose} */ (REST_TOASTS)[rest.kind]);
    if (rest.kind === 'nap') { audio.purr?.(NAP_PURR_LEN); bus.emit('purr', { seconds: NAP_PURR_LEN }); }
    answerWalk?.(s);
  } else if (s.prompt.kind === 'star') {
    // (an errand's start answers itself, errands/index.js offer(): accept, or not yet with its line; a pounce answers here)
    const star = s.prompt.data;
    if (star.run) { const why = star.run(); if (why) hud.toast(why); }
    else if (star.pounce || !star.again) { d.doPounce(); say('use', s.cat.position, { lineId: 'answer.use.pounce' }); } // no run and no again: a pounce (the hunt's star)
    else star.again?.(); // a line only: it cannot be taken now, its line is on the screen, and it answers again
  } else if (s.prompt.kind === 'scratch') {
    s.prompt.data.scratched = true;
    s.critters.scratchHello?.(s.prompt.data); // they kneel for it (lifelike people)
    log.award('pet', 'pet', 'blissful head scratches');
    audio.purr(2.5);
    bus.emit('purr', { seconds: 2.5 }); // the haptic purr, as long as the sound
    answerWalk?.(s);
    if (/** @type {Loose} */ (PERSONALITIES)[s.cat.userData.breed].special === 'napper') {
      log.award('perk', 'nap-pet', 'a deep contented purr'); // Persians LIVE for this
    }
  } else if (s.prompt.kind === 'boop') {
    const remote = s.prompt.data;
    // if they already sent us a request within the last 4s, this E press
    // IS the counter-request — complete the boop immediately instead of
    // starting a fresh wait.
    if (s.incomingBoop && s.incomingBoop.fromId === remote.playerId && nowSec() <= s.incomingBoop.until) {
      completeBoop(s, remote.playerId);
      say('success', s.cat.position, { lineId: 'answer.success.boop' });
    } else {
      s.pendingBoop = { withId: remote.playerId, until: nowSec() + 4 };
      if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'boop-request', toId: remote.playerId });
      hud.toast('waiting for a boop back… 💕');
      say('use', s.cat.position, { lineId: 'answer.use.boop' });
    }
  }
}
