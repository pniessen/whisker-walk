/** @typedef {import('./types/save.js').Untrusted} Untrusted */
/** @typedef {import('./types/save.js').State} State */
/** @typedef {import('./types/save.js').Equipped} Equipped */
/** @typedef {import('./types/save.js').TutorialFirst} TutorialFirst */
/** @typedef {import('./types/save.js').CustomCat} CustomCat */
/** @typedef {import('./types/save.js').CatLook} CatLook */
/** @typedef {import('./types/save.js').Friend} Friend */
/** @typedef {import('./types/save.js').Streak} Streak */
/** @typedef {import('./types/save.js').Race} Race */
/** @typedef {import('./types/save.js').MoonState} MoonState */
/** @typedef {import('./types/save.js').ReefState} ReefState */
/** @typedef {import('./types/save.js').CrystalState} CrystalState */
/** @typedef {import('./types/save.js').SnowvilleState} SnowvilleState */
/** @typedef {import('./types/save.js').TreehouseState} TreehouseState */
/** @typedef {import('./types/save.js').JungleState} JungleState */
/** @typedef {import('./types/save.js').DenState} DenState */
/** @typedef {import('./types/save.js').Gift} Gift */
/** @typedef {import('./types/save.js').ClanName} ClanName */
/** @typedef {import('./types/save.js').ClanPick} ClanPick */
/** @typedef {import('./types/save.js').ClanRoles} ClanRoles */
/** @typedef {import('./types/save.js').Tutorial} Tutorial */
/** @typedef {import('./types/save.js').TutorialFacts} TutorialFacts */
/** @typedef {import('./types/save.js').Rank} Rank */
/** @typedef {import('./types/save.js').RankInfo} RankInfo */
/** @typedef {import('./types/save.js').SavePreview} SavePreview */
/** @typedef {import('./types/save.js').LoadedState} LoadedState */
/** @typedef {import('./types/save.js').SaveBackup} SaveBackup */
/** @typedef {import('./types/save.js').BackupInfo} BackupInfo */
/** @typedef {import('./types/save.js').SaveStorage} SaveStorage */
/** @typedef {import('./types/save.js').WalkOpts} WalkOpts */
/** @typedef {import('./types/save.js').CustomCatInput} CustomCatInput */
/** @typedef {import('./types/save.js').RedeemReward} RedeemReward */
/** @typedef {import('./types/save.js').RedeemResult} RedeemResult */
/** @typedef {import('./types/save.js').VisitResult} VisitResult */
/** @typedef {import('./types/save.js').FriendLevel} FriendLevel */
/** @typedef {import('./types/save.js').HolidayFindResult} HolidayFindResult */
/** @typedef {import('./types/save.js').FairWinResult} FairWinResult */
/** @typedef {import('./types/save.js').ColonyFeedResult} ColonyFeedResult */
/** @typedef {import('./types/save.js').ColonyShown} ColonyShown */
/** @typedef {import('./types/save.js').Colony} Colony */
/** @typedef {import('./types/save.js').Mark} Mark */
/** @typedef {import('./types/save.js').Scar} Scar */
/** @typedef {import('./types/save.js').FedCat} FedCat */
/** @typedef {import('./types/save.js').ColonyLink} ColonyLink */
/** @typedef {import('./types/save.js').ScarSite} ScarSite */
/** @typedef {import('./types/save.js').RenderedScar} RenderedScar */
/** @typedef {import('./types/save.js').ProgCtx} ProgCtx */
import { clanTitleOfWord, clanWordOfTitle } from './clanhomes.js';
import { sanitizeColony, mergeColony, feedCat, headStartFor, tradeEffect, rewardsDue, feedKey, isColonyId, settleTaming } from './colony.js';
import { isStrayName } from './straynames.js';
import { clanTitleFor } from './clannames.js';
import { YMD_PATTERN, KNOWN_ACCESSORY_IDS, isPrizeAccessory, isTradeableAccessory } from './progcatalogue.js';
import { asFiniteNonNegInt, sanitizeClanRoles } from './progsanitize.js';

/** @param {object} e @returns {Record<string, unknown>} */
const slotsOf = (e) => /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (e));


/** @param {ProgCtx} ctx */
export function colonyApi(ctx) {
  const { save, settleRoles } = ctx;
  return {
    // ---------------------------------------------------------------------
    // v21 Stream 2 — the shared colony. colony.js holds the rules and the
    // sanitizer; these are its writers, here because this module owns `state`
    // and is the only thing that calls save(). Every one of them leaves
    // state.colony in sanitized shape, and none pays points (spec §4 anti-goal:
    // no whisker points for any colony action).
    // ---------------------------------------------------------------------

    // colonyMembers() → 1 | 2. Two only while linked to a partner (both the
    // colony id and the partner present). It is what switches the shy rule
    // on, so a solo player is never stuck waiting for a second feeder.
    /** @returns {1 | 2} */
    colonyMembers() {
      return ctx.state.colony.id !== null && ctx.state.colony.partner !== null ? 2 : 1;
    },

    // feedColonyCat({ name, by, walk, area, x, z }) → { result, tamedNow,
    // progress }. The head start counts greets from BEFORE this walk: the
    // greet that made feeding possible on this walk has already been recorded
    // (state.friends[name].lastWalk === walk), so it is taken back out —
    // otherwise meeting a cat for the first time would already be a head
    // start. Saves only when feedCat says 'ok'; any refusal ('bad' for a
    // non-stray name, unknown area, bad id/stamp or spot) writes nothing.
    // `friends` is read with an own-property check, so '__proto__' and other
    // inherited keys read as strangers (and are refused as 'bad' anyway).
    /** @param {FedCat} [fed] @returns {ColonyFeedResult} */
    feedColonyCat({ name, by, walk, area, x, z } = /** @type {FedCat} */ ({})) {
      const f = isStrayName(name) && Object.hasOwn(ctx.state.friends, /** @type {string} */ (name)) ? ctx.state.friends[/** @type {string} */ (name)] : null;
      const greets = asFiniteNonNegInt(f?.greets, 0);
      const prior = Math.max(0, greets - (f && f.lastWalk === walk ? 1 : 0));
      const r = feedCat(ctx.state.colony, { name, by, walk, area, x, z, head: headStartFor(prior) },
        { members: ctx.api.colonyMembers(), now: Date.now() });
      if (r.result === 'ok') {
        ctx.state.colony = r.colony;
        // Solo, the local data IS the whole truth, so settle now. Paired, this
        // device may hold a feed its partner has not seen, and a verdict
        // written from it could disagree with theirs forever: wait for the
        // next merge instead.
        if (ctx.api.colonyMembers() === 1) settleRoles(ctx.state.colony);
        save();
      }
      return { result: r.result, tamedNow: r.tamedNow, progress: r.progress };
    },

    // mergeColonySnapshot(remote) — fold the server's snapshot ({ id,
    // partner, cats, feeds, trades }) into the local colony, add-only (see
    // colony.mergeColony for the conflict policy). The remote is sanitized
    // inside the merge, so a hostile snapshot can add only valid things and
    // can remove or un-tame nothing. No write when nothing changed.
    // A remote that isn't a plain object with a valid colony id is ignored
    // outright: mergeColony takes id/partner/trades from the remote, so a
    // failed or garbage response would otherwise clear the colony link.
    /** @param {Untrusted} remote @returns {void} */
    mergeColonySnapshot(remote) {
      if (!remote || typeof remote !== 'object' || Array.isArray(remote) || !isColonyId(remote.id)) return;
      const next = mergeColony(ctx.state.colony, remote, { knownItems: KNOWN_ACCESSORY_IDS });
      // A paired device's only trustworthy moment to settle is right after
      // absorbing the partner's data, so settle on EVERY validated merge,
      // even one that changes nothing: a device whose verdicts were just reset
      // at pairing must not wait for an unrelated colony change. A remote that
      // failed validation returned above and settles nothing.
      const unchanged = JSON.stringify(next) === JSON.stringify(ctx.state.colony);
      if (!unchanged) ctx.state.colony = next;
      const rolesChanged = settleRoles(ctx.state.colony);
      if (!unchanged || rolesChanged) save();
    },

    // ensureClanName(playerId): mint the name from the player's own id if none
    // is set. A no-op once a name exists.
    /** @param {unknown} playerId @returns {void} */
    ensureClanName(playerId) {
      if (ctx.state.clan.name !== null) return;
      // clanTitleFor falls back to a default title for an unusable seed; here
      // that would mint a name from nothing, so refuse non-string/empty ids.
      if (typeof playerId !== 'string' || playerId === '') return;
      const word = clanWordOfTitle(clanTitleFor(playerId));
      if (word === null) return;
      ctx.state.clan = { name: clanTitleOfWord(word), word, adopted: ctx.state.clan.adopted };
      save();
    },

    // adoptClanName(name): take the pair's shared name, the one minted from
    // the smaller of the two player ids (R23). Both devices call it on every
    // successful paired sync; the device whose own id is smaller adopts its
    // own name. Invalid names are ignored, and it is a no-op once adopted.
    /** @param {string} name @returns {void} */
    adoptClanName(name) {
      const word = clanWordOfTitle(name);
      if (ctx.state.clan.adopted || word === null) return;
      ctx.state.clan = { name: clanTitleOfWord(word), word, adopted: true };
      save();
    },

    // setColonyLink({ id, partner }) — record the colony id and partner
    // after pairing or a pull, sanitized like everything else. An OMITTED
    // field (undefined) keeps its current value, so updating just the partner
    // can't drop the id; an explicit null clears it, which is how a pull that
    // finds the owner unpaired us unlinks ({ id: null, partner: null }). The
    // cats and feeds are never touched.
    /** @param {ColonyLink} [link] @returns {void} */
    setColonyLink({ id, partner } = /** @type {ColonyLink} */ ({})) {
      const c = ctx.state.colony;
      ctx.state.colony = sanitizeColony({ ...c,
        id: id === undefined ? c.id : id,
        partner: partner === undefined ? c.partner : partner,
      }, { knownItems: KNOWN_ACCESSORY_IDS });
      // A NEW pairing (the id becomes a different, real id) forgets the stored
      // verdicts so both devices re-settle from the merged, shared colony at
      // the next merge. settleRoles' strictly-earlier rule is what makes the
      // two devices converge (the first to merge has not seen the partner's
      // solo history yet); the reset just starts both from the shared colony
      // instead of a solo verdict. This mirrors spec §6.6's clan name, which
      // also changes once, visibly, at pairing. It is a separate event from
      // settling: re-linking to the SAME id resets nothing, and an unlink
      // (id -> null) is not a new pairing, so it keeps what was settled.
      if (ctx.state.colony.id !== null && ctx.state.colony.id !== c.id) {
        ctx.state.clanRoles = sanitizeClanRoles(null);
      }
      save();
    },

    // settleColonyTaming(me) → the names tamed by this call. colony.settleTaming
    // under the current member count and clock: a full, untamed bar that no
    // longer waits for a second feeder (after the owner unpaired us, or once
    // the partner has not fed any cat for SHY_PARTNER_DAYS) and that `me` has
    // fed is tamed by `me`, so no cat is ever stuck full. Saves only when
    // something settled.
    /** @param {string} me @returns {string[]} */
    settleColonyTaming(me) {
      const r = settleTaming(ctx.state.colony, me, { members: ctx.api.colonyMembers(), now: Date.now() });
      if (r.settled.length > 0) ctx.state.colony = sanitizeColony(r.colony, { knownItems: KNOWN_ACCESSORY_IDS });
      // Solo only. colonysync calls this on EVERY sync cycle, including after
      // a pull that failed or went offline, and those paths never unlink, so
      // a paired device here may hold feeds its partner has not seen. A paired
      // device settles roles only inside mergeColonySnapshot, right after
      // absorbing the partner's data.
      const rolesChanged = ctx.api.colonyMembers() === 1 && settleRoles(ctx.state.colony);
      if (r.settled.length > 0 || rolesChanged) save();
      return r.settled.map((s) => s.name);
    },

    // settleClanRoles(colony) — settle the verdicts from `colony` by the same
    // rule as settleRoles: a set verdict moves only to a strictly earlier
    // pick, so adding a cat or a feed later cannot displace the incumbent.
    // Nothing is written while no cat qualifies. Saves only when something
    // was written. TEST-ONLY: no src/ module calls it (src settles inside
    // mergeColonySnapshot and settleColonyTaming, per R12a′); the role tests
    // use it to settle from a hand-built colony.
    /** @param {Colony} colony @returns {void} */
    settleClanRoles(colony) {
      if (settleRoles(colony)) save();
    },

    // dressColonyCat(name, item, me) → bool. Only the cat's FINDER may dress
    // it, and only with an accessory they own; null takes the accessory off.
    // The item stays in the wardrobe (dressing is showing, not giving away).
    /** @param {string} name @param {string | null} item @param {string} me @returns {boolean} */
    dressColonyCat(name, item, me) {
      if (!isStrayName(name)) return false;
      const cat = ctx.state.colony.cats.find((c) => c.name === name);
      if (!cat || typeof me !== 'string' || cat.finder !== me) return false;
      if (item !== null && (typeof item !== 'string' || !KNOWN_ACCESSORY_IDS.has(item)
        || !ctx.state.unlocked.accessories.includes(item))) return false;
      ctx.state.colony = { ...ctx.state.colony, cats: ctx.state.colony.cats.map((c) => (c.name === name ? { ...c, wear: item } : c)) };
      save();
      return true;
    },

    // applyColonyTrades(me) → the trades applied by THIS call, in id order.
    // An accepted trade naming me is applied exactly once, ever: its id goes
    // into colony.tradesApplied, which is persisted and survives a reload.
    // For each one: the outgoing item leaves unlocked.accessories unless it is
    // a starter or a visit prize (neither can ever be traded away). Any equipped
    // slot holding it is cleared, and so is the `wear` of any colony cat I
    // found. The incoming item is added if it is a known accessory and not a prize. All of it
    // lands in one save(); with nothing to do there is no write.
    /** @param {string} me @returns {Colony['trades']} */
    applyColonyTrades(me) {
      const done = new Set(ctx.state.colony.tradesApplied);
      const applied = [];
      let owned = ctx.state.unlocked.accessories.slice();
      const equipped = { ...ctx.state.equipped };
      // Colony cats of mine dressed in an item I trade away: they take it off
      // (the partner must not see my cat wearing what I no longer own).
      let cats = ctx.state.colony.cats;
      for (const t of [...ctx.state.colony.trades].sort((a, b) => a.id - b.id)) {
        if (done.has(t.id)) continue;
        const eff = tradeEffect(t, me);
        if (!eff) continue;
        if (isTradeableAccessory(eff.remove) && owned.includes(eff.remove)) {
          owned = owned.filter((id) => id !== eff.remove);
          for (const slot of Object.keys(equipped)) {
            if (slot !== 'cat' && slot !== 'custom' && slotsOf(equipped)[slot] === eff.remove) slotsOf(equipped)[slot] = null;
          }
          if (cats.some((c) => c.finder === me && c.wear === eff.remove)) {
            cats = cats.map((c) => (c.finder === me && c.wear === eff.remove ? { ...c, wear: null } : c));
          }
        }
        if (KNOWN_ACCESSORY_IDS.has(eff.add) && !isPrizeAccessory(eff.add) && !owned.includes(eff.add)) owned.push(eff.add);
        done.add(t.id);
        applied.push({ ...t });
      }
      if (applied.length === 0) return [];
      ctx.state.unlocked.accessories = owned;
      ctx.state.equipped = equipped;
      ctx.state.colony = sanitizeColony({ ...ctx.state.colony, cats,
        tradesApplied: [...ctx.state.colony.tradesApplied, ...applied.map((t) => t.id)] },
      { knownItems: KNOWN_ACCESSORY_IDS });
      save();
      return applied;
    },

    // grantColonyRewards() → the accessory ids newly unlocked by this call.
    // Each due milestone (colony.rewardsDue) is recorded in colony.rewarded
    // even when its item is null (all three already owned), so it never
    // fires again — the reward toast cannot repeat.
    /** @returns {string[]} */
    grantColonyRewards() {
      const due = rewardsDue(ctx.state.colony, ctx.state.unlocked.accessories);
      if (due.length === 0) return [];
      const items = [];
      for (const { item } of due) {
        if (item && KNOWN_ACCESSORY_IDS.has(item) && !ctx.state.unlocked.accessories.includes(item)) {
          ctx.state.unlocked.accessories.push(item);
          items.push(item);
        }
      }
      ctx.state.colony = sanitizeColony({ ...ctx.state.colony, rewarded: [...ctx.state.colony.rewarded, ...due.map((d) => d.id)] },
        { knownItems: KNOWN_ACCESSORY_IDS });
      save();
      return items;
    },

    // markColonySeen(ymd, shown?) — the "while you were out" card was read.
    // Without `shown`: record every current feed key, tamed cat and trade id,
    // plus the day (a YYYY-MM-DD string; anything else leaves the stored day
    // alone). With `shown` ({ feedKeys, tamed, trades, day }, as colonyNews
    // returns it as `seen`): record ONLY what the card displayed, merged into
    // what was already seen (the sanitizer dedupes and applies the caps), so
    // anything that arrived while the card sat open stays unread.
    /** @param {unknown} ymd @param {ColonyShown} [shown] @returns {void} */
    markColonySeen(ymd, shown) {
      const c = ctx.state.colony;
      const okDay = (/** @type {unknown} */ d) => typeof d === 'string' && YMD_PATTERN.test(d);
      let seen;
      if (shown && typeof shown === 'object' && !Array.isArray(shown)) {
        const list = (/** @type {unknown} */ v) => (Array.isArray(v) ? v : []);
        seen = {
          feedKeys: [...c.seen.feedKeys, ...list(shown.feedKeys)],
          tamed: [...c.seen.tamed, ...list(shown.tamed)],
          trades: [...c.seen.trades, ...list(shown.trades)],
          day: okDay(shown.day) ? shown.day : c.seen.day,
        };
      } else {
        seen = {
          feedKeys: c.feeds.map(feedKey),
          tamed: c.cats.filter((k) => k.tamedBy !== null).map((k) => k.name),
          trades: c.trades.map((t) => t.id),
          day: okDay(ymd) ? ymd : c.seen.day,
        };
      }
      ctx.state.colony = sanitizeColony({ ...c, seen }, { knownItems: KNOWN_ACCESSORY_IDS });
      save();
    },
  };
}
