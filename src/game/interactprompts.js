// The prompt ladder, lifted out of createInteractions: each frame, what the cat can do here and what the
// E key will do. updateInteractions runs the world scan (sightings, proximity grants, scuffles), then the
// ladder in priority order. The first rung that sets s.prompt wins; the order below is the order of the
// original single function, split only at rung boundaries so the chain behaves exactly as before.
//
// The pieces are top-level functions that take a deps bag `k` (what createInteractions already had in
// scope), so no one function here is large. interactions.js builds the bag once and calls updateInteractions.

import { FLAT_GROUND } from '../ground.js';
import { hasSkill } from '../skills.js'; import { revealRange } from '../catstats/effects.js';
import { isGrudgeableStray } from '../straycats.js';
import { labelFor, critterLabel } from './labels.js';
import { canFeed, feedsHere } from '../colony.js';
import { CATALOG } from '../progression.js';
import { RANK_KEYS } from '../wordset.js';
import { carryLabel } from '../carry.js';
import { farmPromptText, farmObjective } from './farmplay.js';
import { fairPromptText } from './fairplay.js';
import { JOB_WORDS } from '../farmwords.js';
import { postNear } from '../borderposts.js';
import { postStatus, promptFor, hidePost } from '../bordercross.js';
import { holdAtStart } from './startgate.js';
import { gatewayNear } from '../gateways.js';
import { gateStatus, gatePrompt } from '../gatecross.js';
import { phrase } from '../clanphrases.js';
import { tele } from '../telehook.js';
import { weekCard } from '../raceweekhook.js';
import * as THREE from 'three';
import { villagerPos } from '../critters.js';
import { REST_PROMPTS } from '../rests.js';
import { note } from '../diagnostics.js';
import { lessonOpen } from './straycare.js';
import { stepNear } from './stepnear.js'; import { starPress } from './starpress.js';
import { overDeck, yarnInReach, CARRY_REACH } from './interactcarry.js';
import { hooks } from '../lazyhooks.js';

/** @typedef {import('../types/gameplay.js').PlaySession} PlaySession */
/** @typedef {import('../types/gameplay.js').PromptDeps} PromptDeps */
/** @typedef {import('../types/gameplay.js').Ground} Ground */
// How far off the cat spots the Gorge's goat for the journal: past its 6 m
// notice (critters.js GOAT_NOTICE), so she sees it before it bolts.
export const GOAT_SPOT = 10;
// How near a treasure E picks it up: a generous step (the owner, 2026-12-10: a gold star a metre or two off must answer).
const COLLECT_REACH = 2.4;
// The shipped 2.5 m greet reach, named so the reconciliation prompt and the greet cannot drift apart.
export const STRAY_PROMPT_RANGE = 2.5;
// The reconciliation price: a treat bought with whisker points, deliberately the 10 a found gift pays.
export const TREAT_COST = 10;
// How close you stand to pet a tamed cat at home in the den.
const DEN_CAT_PET_RANGE = 2.2;
// v21 3b Task 10: how close a perched cat must be to something on its ledge to knock it off.
const KNOCK_REACH = 1.0;
// A story's label may carry its own "the" ("the gardener's ball of twine"): the prompt adds one, so take it off first.
export const bare = (/** @type {string} */ label) => label.replace(/^(?:the|a|an)\s+/i, '');
const _vpos = new THREE.Vector3(); // scratch for villagerPos
const _to = new THREE.Vector3(); // scratch for scanWorld bearings

function scanWorld(/** @type {PlaySession} */ s, /** @type {THREE.Vector3} */ catP, /** @type {PromptDeps} */ k) {
  const { progression, log, player, claimFoundGift, maybeScuffle } = k;
  const reveal = revealRange(s.cat.userData.breed, s.cat.userData.stars); // Senses (catstats/effects.js)
  if (!k.second) for (const [id, m] of s.collectibleMeshes) { // (second: couch play's asking for cat two, src/coop/acts.js)
    const c = /** @type {{ x: number, z: number }} */ (s.areaData.collectibles.find((x) => x.id === id));
    m.visible = Math.hypot(c.x - catP.x, c.z - catP.z) < reveal;
  }
  for (const c of s.critters.list) {
    // The goat (G9) notices her at 6 m and is off at 7 m/s, faster than she
    // closes, so it is seen from further, a big animal against the sky
    // (GOAT_SPOT), and while it bounds too. Every other critter: 6 m, still.
    const goat = c.type === 'goat';
    if (!c.spottable || (c.fleeing && !goat)) continue;
    const to = _to.copy(c.group.position).sub(catP).setY(0);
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
    const to = _to.copy(stray.group.position).sub(catP).setY(0);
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
    const to = _to.copy(sec.group.position).sub(catP).setY(0);
    if (to.length() < sec.spotRange && to.normalize().dot(player.forward()) > 0.5) {
      log.awardOnce(sec.award, sec.key, sec.label);
    }
  }
}

function ladderA(/** @type {PlaySession} */ s, /** @type {THREE.Vector3} */ catP, /** @type {Ground} */ g, /** @type {number} */ perchWorldY, /** @type {PromptDeps} */ k) {
  const { setPrompt } = k;
  for (const c of s.stepNear ? [] : s.areaData.collectibles) {
    if (!s.collectibleMeshes.has(c.id)) continue;
    if (Math.hypot(c.x - catP.x, c.z - catP.z) < COLLECT_REACH &&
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
  if (!s.prompt && !s.stepNear && s.perched && s.knockables) {
    const thing = s.knockables.nearest(catP, perchWorldY, KNOCK_REACH);
    if (thing) {
      s.prompt = { kind: 'knock', data: thing };
      setPrompt('E — knock it off! 😼');
    }
  }
  if (!s.prompt && !s.stepNear) {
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
  if (!s.prompt && !s.stepNear) {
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
    const action = /** @type {NonNullable<ReturnType<typeof s.farm.actionFor>>} */ (s.farm.actionFor()); // (null is only for text to refuse below)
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
    const action = /** @type {NonNullable<ReturnType<typeof s.fair.actionFor>>} */ (s.fair.actionFor()); // (null is only for text to refuse below)
    const text = fairPromptText(action);
    if (text) {
      s.prompt = { kind: 'fair', data: action };
      setPrompt(text);
    }
  }
  // The Market Square's treats (marketlive.js): a treat out within reach,
  // from the ground, with no treat already in her mouth. NO_MARKET (every
  // other place) offers nothing; a stand-in session without one, nothing.
  if (!s.prompt && !s.stepNear && s.market) {
    const action = s.market.actionFor(s);
    if (action) {
      s.prompt = { kind: 'market', data: action };
      setPrompt(action.prompt);
    }
  }
}

function ladderB(/** @type {PlaySession} */ s, /** @type {THREE.Vector3} */ catP, /** @type {Ground} */ g, /** @type {ReturnType<typeof lessonOpen>} */ lesson, /** @type {PromptDeps} */ k, /** @type {boolean} */ hushed, /** @type {string | null | undefined} */ own) {
  const { progression, player, pid, setPrompt, spendablePoints, outsider, livesElsewhere, restInReach } = k;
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
    const stray = hushed ? null : s.strayCats.nearest(catP, STRAY_PROMPT_RANGE, { promptable: true });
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
    if (!hushed && colony && progression.feedColonyCat && feedsHere(s.areaId)) {
      const members = progression.colonyMembers?.() ?? 1;
      const now = Date.now();
      const answer = (/** @type {{ name: string }} */ st) => canFeed(colony, st.name, pid, s.walkStamp, { members, now });
      const scanFor = (/** @type {string} */ want) => s.strayCats.nearest(catP, STRAY_PROMPT_RANGE, {
        excludeCross: true,
        where: (/** @type {import('../types/net.js').Stray} */ st) => st.greeted && isGrudgeableStray(s.strayCats, st) && !progression.hasGrudge?.(st.name)
          && !livesElsewhere(colony, st.name, s.areaId) && answer(st) === want,
      });
      const feedable = scanFor('ok');
      const stray = feedable ?? scanFor('waiting');
      if (feedable) {
        s.prompt = { kind: 'stray-feed', data: feedable };
        setPrompt(`E — feed ${feedable.name} 🐟`);
      } else if (stray) {
        // Holds the slot (so nothing below claims it) and does nothing on E:
        // handleInteract has no 'stray-wait' branch. No "E — " prefix, so
        // the line does not pretend to be an action.
        s.prompt = { kind: 'stray-wait', data: stray };
        setPrompt(`${stray.name} is shy — waiting for ${colony.partner?.petName ?? 'your partner'} 🐾`);
      }
    }
  }
  if (!s.prompt && !hushed && s.clanCats?.list.length) {
    // Task 5 (the clanmates): the nearest clanmate that still has an offer. Below
    // the stray slots (a stray standing nearer still gets its greet first),
    // above the ghost. Touch noses anywhere; boop and patrol only at home.
    // The clanmates are not in strayCats, so no feed prompt can ever see them.
    // Task 6: a warrior or apprentice I have booped offers a patrol (once a
    // walk per cat, one at a time; the leader, deputy, elders and kits keep
    // the camp), and my patrol buddy offers goodbye while it walks with me.
    const offerFor = (/** @type {import('../types/gameplay.js').ClanMate} */ c) => {
      if (c === s.clanBuddy) return 'clan-bye';
      if (c.buddy) return null; // walking with a co-walker: nothing until it is free
      if (!c.greeted) return 'clan-greet';
      if (!s.clanHome) return null;
      if (!c.booped) return 'clan-boop';
      const roams = c.rank === RANK_KEYS.warrior || c.rank === RANK_KEYS.apprentice;
      if (roams && !c.patrolled && !c.buddy && !s.clanBuddy) return 'clan-patrol';
      return null;
    };
    const mate = s.clanCats.nearest(catP, STRAY_PROMPT_RANGE, { where: (/** @type {import('../types/gameplay.js').ClanMate} */ c) => offerFor(c) !== null });
    if (mate) {
      const kind = /** @type {NonNullable<ReturnType<typeof offerFor>>} */ (offerFor(mate));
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
    const ghost = hushed ? null : s.ghosts.nearest(catP, 2.5);
    if (ghost) {
      s.prompt = { kind: 'ghost', data: ghost };
      setPrompt(`E — touch noses with ${ghost.petName} 👻`);
    }
  }
  // The guided first walk (steps 1 to 5) keeps the yellow button for the
  // guide: no lost-kitten, race, mark or gift offer competes with it.
  if (!s.prompt && !s.stepNear && s.kittenEnc && !lesson) {
    const kp = s.kittenEnc.promptAt(catP);
    if (kp) {
      s.prompt = { kind: 'kitten' };
      setPrompt(kp);
    }
  }
  // An area life's own offer (Lighthouse Point's kitten): its promptAt(catP) says the line, or null.
  // (a job's or story's own thing to pick up, in reach, outranks it: a gadget beside the jar must not take the button)
  if (!s.prompt && own && !(s.carry && !s.carry.mouth.held && !s.perched && s.carry.items.nearest(catP, CARRY_REACH, true))) {
    s.prompt = { kind: 'area-life' };
    setPrompt(own);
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
    const restNearer = !!rest && Math.hypot(rest.x - catP.x, rest.z - catP.z) < /** @type {NonNullable<typeof offer>} */ (offer).group.position.distanceTo(catP);
    if (restNearer) {
      // Nothing here: the 'rest' branch below takes the slot.
    } else if (little) {
      s.prompt = { kind: 'den-little-feed', data: /** @type {import('../types/gameplay.js').DenLittle} */ (little) };
      setPrompt(`E — feed ${little.name} 🐟`);
    } else if (dc) {
      s.prompt = { kind: 'den-cat', data: dc };
      setPrompt(`E — pet ${dc.name}`);
    }
  }
  if (!s.prompt && !lesson && !s.stepNear && !s.job?.active && !s.race.held) { // (no zoomies race on a place-job walk: its pad is hidden there)
    const rp = s.race.promptAt(catP);
    if (rp) {
      s.prompt = { kind: 'race' };
      setPrompt(weekCard(rp, s.race, s.areaId));
    }
  }
  if (!s.prompt) {
    for (const c of s.critters.list) {
      if (hushed || c.type !== 'villager' || c.scratched) continue;
      if (villagerPos(c, _vpos).distanceTo(catP) < 2.2) {
        s.prompt = { kind: 'scratch', data: c };
        setPrompt('E — get head scratches');
        break;
      }
    }
  }
}

function ladderC(/** @type {PlaySession} */ s, /** @type {THREE.Vector3} */ catP, /** @type {Ground} */ g, /** @type {ReturnType<typeof lessonOpen>} */ lesson, /** @type {PromptDeps & { own?: string | null }} */ k, /** @type {boolean} */ hushed) {
  const { progression, log, hud, player, prefetchArea, setPrompt, restInReach, markableToScratch, borderDecalToScent, openScenicNear, prefetchNearGates, updateSenses } = k;
  for (const c of s.critters.list) {
    if (c.type === 'villager' && c.scratched && villagerPos(c, _vpos).distanceTo(catP) > 4) c.scratched = false;
  }
  if (!s.prompt) {
    const remote = hushed ? null : s.remotes.nearest(catP, 1.5);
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
    const item = carry.items.nearest(catP, CARRY_REACH, s.stepNear);
    if (item) {
      s.prompt = { kind: 'carry', data: item };
      setPrompt(item.job && !item.label ? JOB_WORDS.goat.pickPrompt() : `E — pick up the ${bare(item.label ?? carryLabel(item.kind))}`);
    }
  }
  // The found yarn ball (controls review, 2026-11-19): picked up through the
  // same mouth, once it has slowed down, never from a perch or swimming. A
  // ball that is a co-walker's (shown as the ghost ball) is not this
  // device's to pick up: her toy is inactive here.
  if (!s.prompt && carry && !carry.mouth.held && !s.perched && !player.swimming && yarnInReach(s, catP) && !(s.stepNear && stepNear(/** @type {Parameters<typeof stepNear>[0]} */ (/** @type {unknown} */ (s)), catP, k.own, true))) {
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
  if (!s.prompt && !hushed && s.playerMarks && !s.perched && !player.swimming && !lesson) {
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
  if (!s.prompt && !hushed && s.playerMarks && s.rival?.borderMarks && !s.perched && !player.swimming && !lesson) {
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
    const spot = hushed ? null : restInReach(s, catP);
    if (spot) {
      s.prompt = { kind: 'rest', data: spot };
      setPrompt(REST_PROMPTS[spot.kind]);
    }
  }
  // World map step 3: a gate, just before the posts and on the same terms.
  // Its sign, or "Head to ...?", or the "Get it?" question for a place she
  // can open now; a room's guest reads the sign only (gatePrompt).
  prefetchNearGates(s, catP);
  const stayAtStart = !!s.story && holdAtStart(s, catP); // (a place story's first steps first)
  if (!s.prompt && !stayAtStart && !s.perched && !player.swimming && !s.fight && !s.clanFight?.uiShowing) {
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
  if (tg) { s.prompt = /** @type {PlaySession['prompt']} */ (/** @type {unknown} */ (tg.prompt)); setPrompt(tg.text); }
  // Border crossings: a waymark post. After the rest (so
  // anything a kid walked up to comes first) and before gift-leave and the
  // drop (so a held thing never hides a post). Never mid-fight.
  if (!s.prompt && !stayAtStart && !s.perched && !player.swimming && !s.fight && !s.clanFight?.uiShowing) {
    const post = postNear(s.areaId, catP.x, catP.z);
    const status = post && postStatus(post, progression.state, CATALOG, s.areaId);
    if (post && !hidePost(status, lesson)) { // (the guided first walk shows no locked post: it would name places she has not heard of)
      const line = promptFor(status, { inRoom: !!s.net, isHost: !!s.net?.isHost?.() });
      s.prompt = { kind: /** @type {'border' | 'border-info'} */ (line.kind), data: { post, status } };
      setPrompt(line.text);
    }
  }
  // v18 Gift Paws. LAST in the chain on purpose: every prompt above it is
  // something the player came over to do, and a scenic spot is a big
  // 3m-wide target that would otherwise shadow a stray standing on it. A
  // cat without the skill never reaches this branch at all, so the prompt
  // ladder is byte-identical to today's for a no-skills save.
  if (!s.prompt && !hushed && s.gifts && !lesson && hasSkill(progression.state, 'gift-paws') && progression.canLeaveGift?.() !== false) { // (none left to leave: no offer, and E is free for what else is here)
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
  // pier, the Docks bridges; ruling R42): the cat just keeps holding it.
  // (On the rooftops, where the jump button would make a move, E says so and makes it: traversallive.js.)
  const move = !s.prompt && !s.perched ? hooks.move(s, k.player) : null;
  if (move) { s.prompt = { kind: 'move' }; setPrompt(move); }
  if (!s.prompt && carry?.mouth.held && !carry.mouth.held.treat && !carry.mouth.held.story && !s.perched && !player.inWater && !overDeck(s)) {
    s.prompt = { kind: 'drop' }; setPrompt(carry.mouth.held.job && !carry.mouth.held.label ? JOB_WORDS.goat.putPrompt() : `E — put the ${bare(carry.mouth.held.label ?? carryLabel(carry.mouth.held.kind))} down`);
  }
  if (!s.prompt) setPrompt(null); s.story?.offer(s, setPrompt); // (a place story's line, by its own things: src/placestory/)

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
}

/** Builds updateInteractions(s) over the deps bag. */
export function createPromptScan(/** @type {PromptDeps} */ k) {
  const { setPrompt, audio } = k;
  return function updateInteractions(/** @type {PlaySession} */ s) {
    const catP = s.cat.position;
    scanWorld(s, catP, k);
    s.prompt = null;
    // Clan Life Part 2: no prompts during a fight (the sheet owns the keys).
    if (s.fight) {
      setPrompt(null);
      s.lastPromptKind = null;
      return;
    }
    // no prompts on a plank or in the air: what is near her in x, z is a floor below
    if (s.traversal?.busy) { setPrompt(null); s.lastPromptKind = null; return; }
    if (s.fair?.hopOff) { s.prompt = { kind: 'area-life', data: s.fair.hopOff }; setPrompt(s.fair.hopOff.line); s.lastPromptKind = 'area-life'; return; } // on the skateboard the button is always "Hop off" (src/skate/)
    // Gorge part 1 (R10): the perched-collectible and knock checks compare
    // world heights; on flat ground these are the relative heights as shipped.
    const g = s.ground ?? FLAT_GROUND;
    const perchWorldY = g.flat ? (s.perched?.y ?? 0)
      : s.perched ? g.y(s.perched.x, s.perched.z) + s.perched.y : g.y(catP.x, catP.z);
    const lesson = lessonOpen(s);
    let own = lesson ? null : s.areaLife?.promptAt?.(catP);
    if (own && s.areaLife?.weak && s.scent?.nearestMound?.(catP, 1.2)?.revealed) own = null; // a replay offer (the Reef's housewarming) never hides the dig at her paws
    s.stepNear = stepNear(/** @type {Parameters<typeof stepNear>[0]} */ (/** @type {unknown} */ (s)), catP, own); // (an open step's target in reach: it has the button to itself; game/stepnear.js)
    const hushed = s.stepNear || !!s.job?.hush?.(catP); // a place job at hand: no bystander offers (nose touch, feed, scratch, mark, nibble)
    const lift = /** @type {{ kind?: string } | null} */ (s.prompt)?.kind === 'story' ? null : s.job?.lift?.(catP) ?? s.trial?.lift?.(catP) ?? s.areaLife?.lift?.(catP); // something to get up to: E does the climb
    if (lift) { s.prompt = { kind: 'lift', data: lift }; setPrompt(lift.line); }
    ladderA(s, catP, g, perchWorldY, k);
    ladderB(s, catP, g, lesson, k, hushed, own);
    ladderC(s, catP, g, lesson, { ...k, own }, hushed);
    if (!s.prompt) starPress(/** @type {Parameters<typeof starPress>[0]} */ (/** @type {unknown} */ (s)), catP, setPrompt, perchWorldY); // (E by a star never does nothing: game/starpress.js)
    // Approach-trill: a short "brrrup?" the moment a stray first comes
    // within greeting range, distinct from the "meow" played on the actual
    // E-to-greet (awardStrayGreet). Only fires on the transition INTO
    // 'stray' from some other (or no) prompt kind, not on every frame the
    // prompt stays 'stray'.
    const shown = /** @type {PlaySession['prompt']} */ (s.prompt); // (the ladders above set it; narrowing cannot see that)
    const promptKind = shown ? shown.kind : null;
    if (promptKind === 'stray' && s.lastPromptKind !== 'stray') {
      audio.trill(0.6);
    }
    s.lastPromptKind = promptKind;
  };
}
