// The stray-cat verbs lifted out of createInteractions: a greet's award (and the grudge roll), a clan verb's
// per-walk pay cap, the end of a patrol, and feeding a stray or a queen's little one for the colony.
//
// One factory over the few things these read (the progression, hud, audio, log, the player id, the colony
// sync, the cat's voice). They share no mutable binding with the rest of createInteractions, so nothing here
// assigns an outer `let`. interactions.js still returns awardStrayGreet, endClanPatrol and canFeedStray.

import { hasSkill } from '../skills.js';
import { friendRungCrossed, isGrudgeableStray } from '../straycats.js';
import { isLegendaryName } from '../legendary.js';
import { shouldTurnHostile } from '../enemies.js';
import { canFeed, outsideTag, feedsHere } from '../colony.js';
import { CATALOG } from '../progression.js';
import { placeName } from '../edition.js';
import { isKittypetName } from '../straynames.js';
import { kittypetTamedLine, wanderStayLine, shedKittypetCollar } from '../housecats.js';
import { PATROL_MIN } from '../clancats.js';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';

// The guided first walk's steps 1 to 5 (game/guidewalk.js sets session.lesson).
export const lessonOpen = (/** @type {{ lesson?: { open?: unknown } | null } | null | undefined} */ s) => s?.lesson?.open === true;

// Task 5 (the clanmates): the most a walk pays for each clan verb (touch noses for
// the first 4 clan cats, boop for 4, patrols for 2). A verb past its cap
// still happens; it just pays nothing. Counted in session.clanPaid.
export const CLAN_PAY_CAP = Object.freeze({ friend: 4, boop: 4, patrol: 2 });

// The toast for a meal. The very first meal the colony ever has says what "1/6" means (the same plain words in both word sets).
export const feedToast = (/** @type {string} */ name, /** @type {number} */ have, /** @type {number} */ need, /** @type {boolean} */ first) => `You fed ${name} 🐟 — ${have}/${need}${first ? ` · ${need} meals and ${name} will trust you` : ''}`;

/** @param {{ progression: ReturnType<typeof import('../progression.js').createProgression>, hud: ReturnType<typeof import('../ui/hud.js').createHud>, audio: ReturnType<typeof import('../audio.js').createAudio>, log: import('../types/save.js').DiscoveryLog, pid: string, colonySync?: ReturnType<typeof import('./colonysync.js').createColonySync> | null, catVoice: () => void }} deps */
export function createStrayCare({ progression, hud, audio, log, pid, colonySync, catVoice }) {
  // One cat's lifetime greet count off the live save. recordGreet's return
  // value names only the BASE 1/3/6 rungs, so Charmer — which moves the
  // rungs and never the count — has to read the raw number to know which rung
  // a greet just crossed. Coerced rather than trusted: state.friends round
  // trips through a cloud payload the server stores as opaque jsonb.
  function greetsFor(/** @type {string} */ name) {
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
  function clanPay(/** @type {import('../types/gamefights.js').StraySession} */ s, /** @type {keyof typeof CLAN_PAY_CAP} */ type, /** @type {string} */ key, /** @type {string} */ label) {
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
  function endClanPatrol(/** @type {import('../types/gamefights.js').StraySession | null | undefined} */ s, /** @type {{ id: string, name: string } | null | undefined} */ cat, /** @type {string} */ reason, /** @type {number} */ seconds) {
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
  function awardStrayGreet(/** @type {import('../types/gamefights.js').StraySession} */ s, /** @type {ReturnType<typeof import('../straycats.js').createStrayCats>['strays'][number]} */ stray) {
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
      hud.toast(`${stray.name} hisses and backs away…${outsider(stray.name, 'grudge', (/** @type {string} */ w) => phrase('outside.crossNow', w))} 😾`);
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
  /** @param {string} name @param {string} key @param {(w: string) => string} [make] */
  function outsider(name, key, make) {
    return outsideTag(progression.state?.colony, name, key, make);
  }

  // livesElsewhere(colony, name, areaId) → bool. This name is already a
  // colony cat with its fixed spot in a DIFFERENT area. Shared by the prompt
  // scan and feedStray so the two cannot disagree.
  function livesElsewhere(/** @type {import('../types/save.js').Colony | null | undefined} */ colony, /** @type {string} */ name, /** @type {string} */ areaId) {
    const entry = Array.isArray(colony?.cats) ? colony.cats.find((c) => c.name === name) : null;
    return !!entry && entry.area !== areaId;
  }

  // Could this stray be fed on this walk, once greeted? The feed prompt's own
  // rules, asked by the guided first walk before it asks the child to share a
  // fish (a full colony, or a cat that lives elsewhere, passes that step over).
  function canFeedStray(/** @type {import('../types/gamefights.js').StraySession} */ s, /** @type {ReturnType<typeof import('../straycats.js').createStrayCats>['strays'][number]} */ stray) {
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
  function feedStray(/** @type {import('../types/gamefights.js').StraySession} */ s, /** @type {ReturnType<typeof import('../straycats.js').createStrayCats>['strays'][number]} */ stray) {
    if (!isGrudgeableStray(s.strayCats, stray) || stray.cross || !stray.greeted) return false;
    if (progression.hasGrudge?.(stray.name) || !progression.feedColonyCat) return false;
    if (livesElsewhere(progression.state.colony, stray.name, s.areaId)) return false;
    const name = stray.name;
    const wasColony = progression.state.colony.cats.some((c) => c.name === name);
    const r = progression.feedColonyCat({
      name, by: pid, walk: s.walkStamp, area: s.areaId, x: stray.home.x, z: stray.home.z,
    });
    if (r.result !== 'ok') return false;

    s.fx?.burst(stray.group.position, 0xf2c14e, 12);
    audio.trill(0.8);
    bus.emit('guide:did', { what: 'feed', stray }); // the guided walk's step 3
    // The bar after this feed. With a partner, who fed how much — the bar is
    // shared, and seeing your sibling's share is the point of sharing it.
    const { have, need, byPlayer } = /** @type {import('../types/save.js').TamingProgress} */ (r.progress);
    const partner = progression.colonyMembers?.() === 2 ? progression.state.colony.partner : null;
    let text = feedToast(name, have, need, !wasColony && progression.state.colony.cats.length === 1);
    if (partner) {
      const fedBy = (/** @type {string} */ id) => byPlayer.find((p) => p.by === id)?.n ?? 0;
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
    return true;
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
  function feedDenLittle(/** @type {import('../types/gamefights.js').StraySession} */ s, /** @type {{ name: string, queen?: string, fed?: boolean, group: import('three').Object3D }} */ little) {
    if (!progression.feedColonyCat || little.fed) return false;
    const mother = progression.state.colony.cats.find((c) => c.name === little.queen);
    if (!mother) return false;
    const name = little.name;
    const r = progression.feedColonyCat({
      name, by: pid, walk: s.walkStamp, area: mother.area, x: mother.x, z: mother.z,
    });
    if (r.result !== 'ok') return false;

    little.fed = true;
    little.group.visible = false;
    s.fx?.burst(little.group.position, 0xf2c14e, 12);
    audio.trill(0.8);
    const { have, need } = /** @type {import('../types/save.js').TamingProgress} */ (r.progress);
    hud.toast(`You fed ${name} 🐟 — ${have}/${need}`);
    colonySync?.pushFeed({ cat: name, walk: s.walkStamp });
    if (s.net && s.colonyWalk) s.net.sendEvent({ v: 1, id: s.playerId, type: 'colony-feed', cat: name });
    return true;
  }

  return { spendablePoints, clanPay, endClanPatrol, awardStrayGreet, outsider, livesElsewhere, canFeedStray, feedStray, feedDenLittle };
}
