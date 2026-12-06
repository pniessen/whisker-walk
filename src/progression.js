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
import { note, crumb } from './diagnostics.js';
import { adoptCatRanks } from './catranks.js';
import { friendRungs, hasSkill } from './skills.js';
import { adoptCatStats } from './catstats/save.js';
import { growSeam } from './catstats/seam.js';
import { writeSkills, adoptTrialRule } from './skillwrites.js';
import { isClanId, pickableClans } from './clanhomes.js';
import { FIGHT_MOVE_IDS, moveById, earnedMoves } from './fightmoves.js';
import { SCAR_SITES, addScar, fadeScars, isCastId, renderScars, SCARRED_INTRUDERS_MAX } from './scars.js';
import { isPlayerId, tamedCats } from './colony.js';
import { isStrayName } from './straynames.js';
import { medicineOrder, deputyOrder } from './clanroles.js';
import { RANK_KEYS } from './wordset.js';
import { areaShown } from './edition.js';
import { FAIR_GAME_IDS, FAIR_PRIZES, gameJournalId } from './fairprizes.js';
import { holidayApi } from './foundwear/holidayapi.js';
import { shelfOpen } from './holidays.js';
import { sanitizeEvents, eventWear, eventWearOnOpen, isEventId, eventPresent } from './giftevents.js';
import { HINT_IDS, HINT_COUNT_MAX } from './hints.js';
import { areaOffer } from './areaoffer.js';
import { createChangeStamp } from './saveformat.js';
import { bearsGrudge, isGrudgeName } from './enemies.js';
import { addMark as addMarkTo, contestMark as contestMarkIn, MARK_AREAS } from './marks.js';
import { GIFTS_MAX, GRUDGES_MAX, KNOWN_AREA_IDS, SAVE_KEY, JOURNAL_TYPES, CRITTER_TYPES, GOLD_ID_PATTERN, FEAT_TYPES, FEAT_COUNT_MAX, DUSK_WALKS_MAX, ROSA_FAREWELL, CATALOG, HOLIDAY_AREAS } from './progcatalogue.js';
import { summarizeSaveForPreview, asFiniteNonNeg, asFiniteNonNegInt, REDEEMED_MAX, REDEEM_HASH_RE, defaultState, TUTORIAL_FIRST, TOLD_VISITS_MAX, TUTORIAL_GIFT, ymdToUTCms, FIGHTS_WON_MAX, ADDED_MOVES } from './progsanitize.js';
import { parseOrNull, readBackup, writeBackup, removeBackup, readRaw, loadState } from './progbackups.js';
import { payloadApi } from './progpayload.js';
import { colonyApi } from './progcolony.js';
import { catsApi } from './progcats.js';
export { SAVE_KEY, SAVE_VERSION, JOURNAL_TYPES, RANKS, rankFor, ROSA_FAREWELL, BASE_ACCESSORY_IDS, accessoriesWithFound, CATALOG, STARTER_ACCESSORIES, isPrizeAccessory, isTradeableAccessory } from './progcatalogue.js';
export { summarizeSaveForPreview, asFiniteNonNeg, REDEEMED_MAX, FOUND_WEAR_MAX, freshStateKeys, TUTORIAL_FIRST, sanitizeTutorial, TUTORIAL_GIFT, sanitizeClanPick, sanitizeClan, sanitizeClanRoles, moonRelay, reefLab, reefWreck, sanitizeSave } from './progsanitize.js';
export { BACKUP_KEYS } from './progbackups.js';


/** @param {SaveStorage} storage */
export function createProgression(storage) {
  /** @type {State} */
  let state;
  // The farewell line waits here until the UI asks for it (takeFarewell).
  let pendingFarewell = /** @type {string | null} */ (null);
  let keyChanged = false; // an Undo changed the cat key: see takeKeyChanged
  // Moves the sanitiser added on load wait here for takeNewMoves (R18).
  /** @type {string[]} */
  let pendingMoves = [];
  // A newer version's save is on the main key: leave it be (see loadState).
  // Only an explicit Start over, cloud load or restore writes over it, and
  // each of those keeps its own copy first.
  let keepMain = false; const changes = createChangeStamp();
  // Whether the last write threw (a full device): Game settings tells a
  // grown-up. A keepMain skip is not a write and leaves it as it was.
  let lastWriteFailed = false;

  /** @returns {void} */
  const save = () => {
    if (keepMain) return; changes.stamp(state); // a choice that changed moves changedAt (src/saveformat.js)
    try {
      storage.setItem(SAVE_KEY, JSON.stringify(state));
      lastWriteFailed = false;
    } catch (err) {
      lastWriteFailed = true;
      console.warn('Whisker Walk: could not write save', err);
      note('save', err);
    }
  };

  // One place for every load path: adopt the loaded state, persist at once if
  // retirement or the trial rule rewrote it, and queue the farewell if the equipped cat was retired.
  // One write either way (Polish 3: the farewell path used to write twice).
  /** @param {LoadedState} loaded @returns {void} */
  const adopt = (loaded) => {
    state = loaded.state;
    keepMain = !!loaded.keepMain; changes.reset(state);
    const granted = adoptTrialRule(state); // the trial rule's one-time grant, written at once (src/skillwrites.js)
    adoptCatStats(state); adoptCatRanks(state, !!loaded.failed || !readRaw(storage)); // the one-time per-cat conversions (each marker rides along with the next write)
    for (const id of ADDED_MOVES.get(state) ?? []) if (!pendingMoves.includes(id)) pendingMoves.push(id);
    if (loaded.farewell) {
      // The line names the preset that takes over, so it must be the one walked.
      state.equipped.custom = null;
      pendingFarewell = ROSA_FAREWELL(CATALOG.cats[state.equipped.cat].name);
    }
    if (loaded.changed || loaded.farewell || granted) save();
  };
  {
    const raw = readRaw(storage);
    const loaded = loadState(storage);
    adopt(loaded);
    // The kept unreadable copy is the very save this build just read (a
    // newer version's, now that the game caught up): it is in use again.
    if (raw && !loaded.failed && readBackup(storage, 'unreadable')?.raw === raw) removeBackup(storage, 'unreadable');
  }

  // Settle each verdict from `colony`; true when something was written.
  // A stored verdict is kept unless the new pick is STRICTLY earlier than it,
  // by the same ordering pickMedicineCat / pickDeputy use (taming stamp, or
  // two-feeder completion stamp; ties by name). A newly tamed cat USUALLY
  // sorts later, but not always: when the partner's feeds fill a bar,
  // settleTaming stamps it with this device's last feed on that cat, which can
  // predate the incumbent, so the role can move once at that taming (final
  // review N1, accepted: both devices still agree, so it never diverges).
  // A verdict otherwise moves only when earlier history first arrives,
  // which is the partner's solo history in the window after pairing: the
  // first device to merge has not seen it yet. So both devices end on the same
  // global-earliest cat, and a verdict can only ever move earlier, never back.
  // This also closes R14's deputy race. A stored verdict the colony cannot
  // rank (not in the order) is kept. A null pick writes nothing. The caller
  // saves, so the mutators persist once, with the colony change that
  // triggered this. Where settling happens is R12a′ (see the callers). A
  // deputy verdict may name a cat that is not yet tamed: two feeders is the
  // whole qualification.
  /** @param {Colony} colony @returns {boolean} */
  const settleRoles = (colony) => {
    let changed = false;
    const roles = state.clanRoles;
    for (const [key, order] of /** @type {[keyof ClanRoles, string[]][]} */ ([[RANK_KEYS.medicine, medicineOrder(tamedCats(colony))],
      [RANK_KEYS.deputy, deputyOrder(colony.feeds)]])) {
      if (order.length === 0) continue;
      const stored = roles[key];
      // indexOf > 0: the stored cat is ranked, and order[0] is strictly earlier.
      if (stored === null || order.indexOf(stored) > 0) { roles[key] = order[0]; changed = true; }
    }
    return changed;
  };

  /** @type {ProgCtx} */
  const ctx = {
    storage, save, adopt, settleRoles,
    get state() { return state; },
    get pendingMoves() { return pendingMoves; }, set pendingMoves(v) { pendingMoves = v; },
    get keepMain() { return keepMain; }, set keepMain(v) { keepMain = v; },
    get keyChanged() { return keyChanged; }, set keyChanged(v) { keyChanged = v; },
    get api() { return api; },
  };

  const api = {
    get state() {
      return state;
    },
    get saveWriteFailed() {
      return lastWriteFailed;
    },
    /** @param {number} n @returns {void} */
    addPoints(n) {
      state.points += n;
      state.lifetimePoints += n;
      save();
    },
    // redeemCode(hash, reward): once per hash per save. Pays points and refunds
    // to state.points ONLY (never lifetimePoints, like the Rosa refund). Items
    // are unlocked, not equipped; ones already owned are refunded at price.
    // An area from a code skips its walk and price gates (the owner's way to
    // open an area directly, e.g. the Docks for a performance check).
    /** @param {unknown} hash @param {RedeemReward | null | undefined} reward @returns {RedeemResult} */
    redeemCode(hash, reward) {
      if (typeof hash !== 'string' || !REDEEM_HASH_RE.test(hash)) return { ok: false, reason: 'bad-hash' };
      if (state.redeemed.includes(hash)) return { ok: false, reason: 'used' };
      let points = asFiniteNonNegInt(reward?.points, 0);
      const items = [];
      for (const kind of ['cats', 'accessories', 'areas']) {
        const ids = Array.isArray(reward?.[kind]) ? reward[kind] : [];
        for (const id of new Set(ids)) {
          if (typeof id !== 'string' || !Object.hasOwn(CATALOG[kind], id)) continue;
          // Prizes are won by visiting only: no unlock, and no refund either.
          // A gift outfit (`code`) is the one kind of prize a code may give.
          if (CATALOG[kind][id].prize && !CATALOG[kind][id].code) continue;
          const owned = state.unlocked[kind].includes(id);
          const refund = owned ? CATALOG[kind][id].price : 0;
          if (!owned) state.unlocked[kind].push(id);
          points += refund;
          items.push({ kind, id, name: CATALOG[kind][id].name, owned, refund });
        }
      }
      // Gift events (src/giftevents.js): known ids only, each kept once. An
      // event's own outfits are owned from now (and rebuilt on every load).
      const events = Array.isArray(reward?.events) ? [...new Set(reward.events.filter(isEventId))] : [];
      const opened = events.filter((ev) => !state.events.includes(ev));
      if (events.length) state.events = sanitizeEvents([...state.events, ...events]);
      for (const ev of events) {
        for (const id of eventWear(ev)) {
          if (!Object.hasOwn(CATALOG.accessories, id) || state.unlocked.accessories.includes(id)) continue;
          state.unlocked.accessories.push(id);
          items.push({ kind: 'accessories', id, name: CATALOG.accessories[id].name, owned: false, refund: 0 });
        }
      }
      // An event opened by this code (not one the save already had) dresses
      // the cat in its own outfit at once: her Birthday Hat goes straight on.
      for (const ev of opened) {
        const id = eventWearOnOpen(ev);
        const item = id ? CATALOG.accessories[id] : null;
        if (item && state.unlocked.accessories.includes(id)) state.equipped[item.slot] = id;
      }
      state.points += points;
      state.redeemed = [...state.redeemed, hash].slice(-REDEEMED_MAX);
      save();
      // events (when it switched any on) and confetti (a one-time burst on
      // home, passed back, never kept) are there only when the code has them.
      /** @type {Extract<RedeemResult, { ok: true }>} */
      const out = { ok: true, items, points };
      if (events.length) out.events = events;
      if (reward?.confetti === true) out.confetti = true;
      return out;
    },
    // hasEvent(id) -> true when a gift code has switched event `id` on for
    // this save (the camp gathering reads the birthday through this).
    // Whether its window is still open is giftevents.js eventWindowOpen's.
    /** @param {string} id @returns {boolean} */
    hasEvent(id) {
      return isEventId(id) && state.events.includes(id);
    },
    // openPresent(eventId) -> the cat id it gave, or null. Event `eventId`'s
    // present, once per save: the save must have the event and not own the
    // cat yet. She owns the cat from now; the cat she plays as stays the same
    // (the owner, 2026-11-21: the kitten joins her cats, nothing is swapped).
    /** @param {string} eventId @returns {string | null} */
    openPresent(eventId) {
      const cat = api.hasEvent(eventId) ? eventPresent(eventId) : null;
      if (!cat || !Object.hasOwn(CATALOG.cats, cat) || state.unlocked.cats.includes(cat)) return null;
      state.unlocked.cats.push(cat);
      save();
      return cat;
    },
    // True while event `eventId`'s present is still wrapped for this save.
    /** @param {string} eventId @returns {boolean} */
    presentWaiting(eventId) {
      const cat = api.hasEvent(eventId) ? eventPresent(eventId) : null;
      return !!cat && Object.hasOwn(CATALOG.cats, cat) && !state.unlocked.cats.includes(cat);
    },
    // -------------------------------------------------------------------
    // deductPoints(n) → the number of points ACTUALLY deducted (0 if none).
    //
    // v20 Ruffled Fur, D3, and read this before reusing it: THIS IS THE ONLY
    // PLACE IN THE CODEBASE PERMITTED TO SUBTRACT OUTSIDE buy(). It exists
    // for exactly one caller — the scuffle a cross cat starts when you crowd
    // it (see SCUFFLE_COST in src/enemies.js) — which the user explicitly
    // asked to carry a real point cost, the first negative award in
    // nineteen waves. A second caller is a spec decision, not a refactor.
    //
    // It touches state.points ONLY, floored at zero, and NEVER
    // state.lifetimePoints. That split is the whole reason a negative award
    // can exist here at all:
    //
    //   * state.points is spendable and already goes down — buy() and
    //     buyDenItem() deduct it for cats, hats and den furniture. Taking
    //     some away means fewer hats this week, which is the sting that was
    //     asked for.
    //   * state.lifetimePoints is MONOTONIC and is the sole input to
    //     rankFor. A rank must never go backwards: a title a child earned
    //     cannot be taken away by a bad roll, and a cloud save must never
    //     appear to regress. Three tests pin non-demotion
    //     (progression.test.js:147, :285, :789).
    //
    // Returns the amount actually taken so the caller can gate its toast and
    // its FX on a deduction having really happened — a player already at
    // zero points gets the hiss and the freeze but no phantom "-5" message.
    // `n` is coerced rather than trusted (a NaN would poison state.points
    // permanently, exactly like the state.walks.docks NaN trap), and a
    // negative or zero n is a no-op rather than a sneaky way to ADD points
    // through the one method allowed to subtract.
    // -------------------------------------------------------------------
    /** @param {unknown} n @returns {number} */
    deductPoints(n) {
      const amount = asFiniteNonNegInt(n, 0);
      if (amount <= 0) return 0;
      const before = asFiniteNonNeg(state.points, 0);
      const after = Math.max(0, before - amount);
      if (after === before) return 0;
      state.points = after;
      save();
      return before - after;
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    isUnlocked(kind, id) {
      return state.unlocked[kind].includes(id);
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    canBuy(kind, id) {
      const item = CATALOG[kind][id];
      if (!item || item.prize || api.isUnlocked(kind, id)) return false;
      // A seasonal shop item is sold only while its shelf is open (its holiday's window and the week before).
      if (kind === 'accessories' && item.season && !shelfOpen(item.season, new Date())) return false;
      // A place asks areaOffer, which knows a kept offer; cats and wear their catalog entry.
      const offer = kind === 'areas' ? areaOffer(state, CATALOG, id) : item;
      if (!offer || state.points < offer.price) return false;
      if (offer.requires && state.walks[offer.requires.area] < offer.requires.walks) return false;
      // A place behind a switch (the gates, the Treehouse, the Jungle) is not for sale while it is off.
      if (kind === 'areas' && !areaShown(item)) return false;
      return true;
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    buy(kind, id) {
      if (!api.canBuy(kind, id)) return false;
      state.points -= kind === 'areas' ? /** @type {{ price: number }} */ (areaOffer(state, CATALOG, id)).price : CATALOG[kind][id].price;
      state.unlocked[kind].push(id);
      // A bought place needs no kept offer: drop its mark so none goes stale.
      if (kind === 'areas') state.keptOffers = state.keptOffers.filter((k) => k !== id);
      save();
      return true;
    },
    // A won clan fight: count it and add the moves that count has earned.
    // Returns the newly unlocked move ids, catalogue order.
    /** @returns {string[]} */
    recordFightWon() {
      state.fightsWon = Math.min(FIGHTS_WON_MAX, state.fightsWon + 1);
      const earned = earnedMoves(state.fightsWon);
      const fresh = FIGHT_MOVE_IDS.filter((id) => earned.includes(id) && !state.fightMoves.includes(id));
      if (fresh.length > 0) state.fightMoves = FIGHT_MOVE_IDS.filter((id) => state.fightMoves.includes(id) || fresh.includes(id));
      save();
      return fresh;
    },
    /** @returns {string[]} */
    ownedMoves() {
      return FIGHT_MOVE_IDS.filter((id) => state.fightMoves.includes(id));
    },
    // Only the two priced moves can be bought (R16).
    /** @param {unknown} id @returns {boolean} */
    canBuyMove(id) {
      const m = moveById(id);
      if (!m || m.price === null || state.fightMoves.includes(m.id)) return false;
      return state.points >= m.price;
    },
    /** @param {unknown} id @returns {boolean} */
    buyMove(id) {
      if (!api.canBuyMove(id)) return false;
      const m = /** @type {{ id: string, price: number }} */ (moveById(id));
      state.points -= m.price;
      state.fightMoves = FIGHT_MOVE_IDS.filter((x) => state.fightMoves.includes(x) || x === m.id);
      save();
      return true;
    },
    // Moves granted silently on load, returned once (R18). Taking them saves
    // the state that holds them, so the next load adds (and toasts) nothing.
    /** @returns {string[]} */
    takeNewMoves() {
      const out = pendingMoves;
      pendingMoves = [];
      if (out.length > 0) save();
      return out;
    },
    // A cat the player can scar: a preset except hagrid, or an existing custom cat.
    /** @param {unknown} key @param {ScarSite} site @returns {boolean} */
    scarCat(key, site) {
      if (typeof key !== 'string' || !SCAR_SITES.includes(site)) return false;
      const ok = (Object.hasOwn(CATALOG.cats, key) && key !== 'hagrid') || state.customCats.some((c) => c.id === key);
      if (!ok) return false;
      state.scars[key] = addScar(state.scars[key], site);
      save();
      return true;
    },
    /** @param {unknown} key @returns {RenderedScar[]} */
    catScars(key) {
      if (typeof key !== 'string' || !Object.hasOwn(state.scars, key)) return [];
      return renderScars(state.scars[key], key);
    },
    /** @param {string} castId @param {ScarSite} site @returns {boolean} */
    scarIntruder(castId, site) {
      if (!isCastId(castId) || !SCAR_SITES.includes(site)) return false;
      const at = state.scarredIntruders.findIndex((e) => e.id === castId);
      const prev = at >= 0 ? state.scarredIntruders.splice(at, 1)[0].scars : [];
      state.scarredIntruders.push({ id: castId, scars: addScar(prev, site) });
      while (state.scarredIntruders.length > SCARRED_INTRUDERS_MAX) state.scarredIntruders.shift();
      save();
      return true;
    },
    /** @param {string} castId @returns {RenderedScar[]} */
    intruderScars(castId) {
      const e = state.scarredIntruders.find((x) => x.id === castId);
      return e ? renderScars(e.scars, castId) : [];
    },
      ...catsApi(ctx),

    /** @param {string} mode @returns {void} */
    setMapMode(mode) {
      if (mode === 'north' || mode === 'turn') {
        state.mapMode = mode;
        save();
      }
    },
    // The words this save reads in: 'on' or 'off'. Anything else is refused.
    /** @param {string} id @returns {boolean} */
    setWordSet(id) {
      if (id !== 'on' && id !== 'off') return false;
      if (state.wordSet !== id) {
        state.wordSet = id;
        save();
      }
      return true;
    },
    // Only a pickable clan. Touches clanPick.mine and nothing else.
    /** @param {string} id @returns {boolean} */
    setClanPick(id) {
      if (!pickableClans().includes(id)) return false;
      if (state.clanPick.mine !== id) {
        state.clanPick.mine = id;
        save();
      }
      return true;
    },
    // The pick from the cards (design section 7, owner's answer 2). The FIRST
    // pick also opens that land at once, whatever its gate says, and makes it
    // today's walk; a later change of group does neither. A group's id is its
    // land's area id. 'first' | 'changed' | false (refused, as setClanPick).
    /** @param {string} id @returns {boolean | 'changed' | 'first'} */
    pickHome(id) {
      const first = state.clanPick.mine === null;
      if (!api.setClanPick(id)) return false;
      if (!first) return 'changed';
      if (Object.hasOwn(CATALOG.areas, id) && areaShown(CATALOG.areas[id])) {
        if (!state.unlocked.areas.includes(id)) state.unlocked.areas.push(id);
        state.area = id;
        save();
      }
      return 'first';
    },
    // ---- The guided first walk and the hints (state.tutorial) ---------------
    // A hint went up: one more on its count (never past HINT_COUNT_MAX).
    /** @param {string} id @returns {number} */
    countHint(id) {
      if (!HINT_IDS.includes(id)) return 0;
      const n = Math.min(HINT_COUNT_MAX, (state.tutorial.hints[id] ?? 0) + 1);
      if (state.tutorial.hints[id] !== n) {
        state.tutorial.hints[id] = n;
        save();
      }
      return n;
    },
    // She did the thing without being told: that hint is never needed.
    /** @param {string} id @returns {void} */
    knowHint(id) {
      if (!HINT_IDS.includes(id) || state.tutorial.hints[id] === HINT_COUNT_MAX) return;
      state.tutorial.hints[id] = HINT_COUNT_MAX;
      save();
    },
    // Where the guided first walk stands (TUTORIAL_FIRST). For the guided
    // walk itself (step 3 of the build): 'part' when left half way, 'done' at
    // its finish, 'skipped', and null again for "Play the first walk again".
    /** @param {TutorialFirst} v @returns {boolean} */
    setTutorialFirst(v) {
      if (!TUTORIAL_FIRST.includes(v) || state.tutorial.first === v) return false;
      state.tutorial.first = v;
      save();
      return true;
    },
    // The guide cat of the guided first walk, by name (a stray's): the home
    // line of a walk left half way says who is waiting.
    /** @param {string} name @returns {boolean} */
    setTutorialGuide(name) {
      if (!isStrayName(name) || state.tutorial.guide === name) return false;
      state.tutorial.guide = name;
      save();
      return true;
    },
    // The finish gift: TUTORIAL_GIFT points, once per save. Returns the
    // points given (0 the second time, so a replay gives no second gift).
    /** @returns {number} */
    giveTutorialGift() {
      if (state.tutorial.gift === true) return 0;
      state.tutorial.gift = true;
      state.points += TUTORIAL_GIFT;
      state.lifetimePoints += TUTORIAL_GIFT;
      save();
      return TUTORIAL_GIFT;
    },
    // The first camp walk has been shown (or skipped): never again.
    /** @returns {boolean} */
    setTutorialCamp() {
      if (state.tutorial.camp === true) return false;
      state.tutorial.camp = true;
      save();
      return true;
    },
    // The home line pointed at a thing to wear on this visit (nextthing.js
    // rule 8): counted per thing, so after three visits it stops saying so.
    /** @param {unknown} thing @returns {void} */
    noteTold(thing) {
      if (typeof thing !== 'string' || !Object.hasOwn(CATALOG.accessories, thing)) return;
      const t = state.tutorial.told;
      state.tutorial.told = t.thing === thing
        ? { thing, visits: Math.min(TOLD_VISITS_MAX, t.visits + 1) }
        : { thing, visits: 1 };
      save();
    },
    // The partner's pick, cached. A new partner replaces both fields; the same
    // partner with no valid id (an old build) never erases a known pick.
    /** @param {string} partnerId @param {string} id @returns {boolean} */
    setPartnerClanPick(partnerId, id) {
      if (!isPlayerId(partnerId)) return false;
      const pick = isClanId(id) ? id : null;
      const cur = state.clanPick;
      if (cur.partnerId !== partnerId) {
        state.clanPick = { ...cur, partner: pick, partnerId };
      } else if (pick && cur.partner !== pick) {
        state.clanPick = { ...cur, partner: pick };
      } else {
        return false;
      }
      save();
      return true;
    },
    // A place behind a switch that is off cannot be chosen; refusing leaves state.area alone.
    /** @param {string} id @returns {void} */
    setArea(id) {
      if (api.isUnlocked('areas', id) && areaShown(CATALOG.areas[id])) {
        state.area = id;
        save();
      }
    },
    // pickPlace(id) -> 'set' | 'bought' | false. The map's pick: set an owned
    // place, else take it when open and affordable, then report whether it
    // is now state.area (setArea refuses a place behind a switch that is off).
    /** @param {unknown} id @returns {false | 'set' | 'bought'} */
    pickPlace(id) {
      if (typeof id !== 'string' || !Object.hasOwn(CATALOG.areas, id)) return false;
      /** @type {false | 'set' | 'bought'} */
      let outcome = false;
      if (api.isUnlocked('areas', id)) {
        api.setArea(id);
        outcome = 'set';
      } else if (api.buy('areas', id)) {
        api.setArea(id);
        outcome = 'bought';
      }
      return state.area === id ? outcome : false;
    },
    // completeWalk(areaId = state.area) — defaults to the persisted area so
    // every existing call site (which never passed an area) keeps counting
    // whatever area is currently equipped, same as before. main.js's endWalk
    // now passes session.areaId explicitly (Task 7.2 fix): a den walk never
    // persists state.area (areaOverride semantics), so without this the
    // default would silently credit whatever OTHER area was last set via
    // setArea instead of 'den' — inflating that area's walk count (and thus
    // its walks-gated unlocks, e.g. park's "2 walks in neighborhood") every
    // time the freely-repeatable den is visited.
    // v18 Task 1.4: the optional second argument carries per-walk facts worth
    // a lifetime tally. `dusk` is the walk's own duskActive — NOT the raw
    // duskMode the player ticked — because a solo walk only actually turns
    // dusk when the glow collar is equipped, and Night Eyes ("Complete 5 dusk
    // walks") must count walks that were really dark, not walks that were
    // merely requested dark. Defaulted so every pre-v18 call site
    // (completeWalk() / completeWalk(areaId)) keeps behaving exactly as
    // before, incrementing nothing new.
    // `countArea` false (her birthday visit to a place she has not opened,
    // src/birthday.js) leaves that place's walk count as it was.
    /** @param {string} [areaId] @param {WalkOpts} [opts] @returns {void} */
    completeWalk(areaId = state.area, { dusk = false, countArea = true } = /** @type {WalkOpts} */ ({})) {
      if (countArea !== false) state.walks[areaId] += 1;
      // A walk on her home land: the first camp walk has happened.
      if (areaId === state.clanPick.mine) state.tutorial.camp = true;
      if (dusk && state.duskWalks < DUSK_WALKS_MAX) state.duskWalks += 1;
      // R1: every scar fades one step on any completed walk, den too.
      for (const key of Object.keys(state.scars)) {
        const left = fadeScars(state.scars[key]);
        if (left.length > 0) state.scars[key] = left;
        else delete state.scars[key];
      }
      state.scarredIntruders = state.scarredIntruders
        .map((e) => ({ id: e.id, scars: fadeScars(e.scars) }))
        .filter((e) => e.scars.length > 0);
      save();
    },
    // recordGreet(name, breed, walkStamp) — the ONLY place a greet count ever
    // moves. The lastWalk guard below is once-per-cat-per-walk and it is
    // load-bearing: this path persists to a backend whose record_friend_greet
    // validates the caller's identity and nothing else, so the client-side
    // cap is what stops greet farming. v18's Charmer moves the RUNGS a count
    // lands on and has no reach in here — the accrual lines are untouched.
    /** @param {string} name @param {string} breed @param {string} walkStamp @returns {'met' | 'friend' | 'best' | null} */
    recordGreet(name, breed, walkStamp) {
      const f = state.friends[name] ?? (state.friends[name] = { breed, greets: 0, lastWalk: null });
      if (f.lastWalk === walkStamp) return null;
      f.lastWalk = walkStamp;
      f.greets += 1;
      save();
      // Named off the shared rung table rather than the literals 1/3/6 this
      // used to carry, so it can never disagree with friendLevel below. Still
      // exact equality, i.e. still "this greet landed exactly on a rung";
      // the in-walk toast does not read this return, it uses straycats.js's
      // friendRungCrossed(before, after), which reports the highest rung a
      // step crossed and so also copes with a mid-ladder Charmer unlock.
      const rungs = friendRungs(hasSkill(state, 'charmer'));
      if (f.greets === rungs.met) return 'met';
      if (f.greets === rungs.friend) return 'friend';
      if (f.greets === rungs.best) return 'best';
      return null;
    },
    // friendLevel(name) → 'none' | 'met' | 'friend' | 'best'. v18 CF-4: this
    // hardcoded the base 1/3/6, so a Charmer player got the "BEST friend 💕"
    // toast at four greets while this — and therefore the home-base roster
    // icon (ui/homebase.js) and the best-friend gift roll (game/walk.js) —
    // still said ♥ for the same cat. It now reads the same rung table the
    // toast does.
    /** @param {string} name @returns {FriendLevel} */
    friendLevel(name) {
      const g = state.friends[name]?.greets ?? 0;
      const rungs = friendRungs(hasSkill(state, 'charmer'));
      return g >= rungs.best ? 'best' : g >= rungs.friend ? 'friend' : g >= rungs.met ? 'met' : 'none';
    },
    /** @param {number} points @returns {boolean} */
    recordWalkScore(points) {
      if (points > state.bestWalk) {
        const hadBest = state.bestWalk > 0; state.bestWalk = points; // the first walk has nothing to beat: recorded, not announced
        save();
        return hadBest;
      }
      return false;
    },
    // Start over keeps a copy of what it erases. A save with no lifetime
    // points (a second Start over in a row) never replaces a kept copy.
    /** @returns {void} */
    reset() {
      const raw = readRaw(storage);
      if (raw && !(readBackup(storage, 'reset') && summarizeSaveForPreview(parseOrNull(raw)).lifetimePoints === 0)) {
        writeBackup(storage, 'reset', raw);
      }
      keepMain = false;
      state = defaultState(); adoptCatStats(state); adoptCatRanks(state, true);
      save();
    },
    /** @param {string | null} name @returns {void} */
    setPetName(name) {
      state.petName = name;
      save();
    },
    // recordSighting(type) — increments the journal count for a known
    // critter type; unrecognized types (typos, future-removed types, or a
    // hostile caller) are silently ignored rather than polluting
    // state.journal with keys sanitizeState would strip on next load.
    /** @param {string} type @returns {void} */
    recordSighting(type) {
      if (!JOURNAL_TYPES.includes(type)) return;
      // A crash breadcrumb for the pages that are missions, rides and finds (the animals come first in the list and would crowd the trail out).
      if (!CRITTER_TYPES.includes(type)) crumb(`see:${type}`);
      state.journal[type] = (state.journal[type] ?? 0) + 1;
      save();
    },
    // A new place story's one write, saved when `apply` says it changed something (the lazy host hands in src/placestory/change.js).
    savePlaceStory(/** @type {(s: State) => boolean} */ apply) { const changed = apply(state); if (changed) save(); return changed; },
    // winFairGame(game) — one of the Fairground's three games won (src/fairgames.js).
    // Its journal page counts one more; the FIRST win ever gives its prize:
    // owned from now on (rebuilt from the page on every load), and put on if
    // she wears nothing in that slot. Returns { first, prize, worn }: `prize`
    // is the accessory id on a first win, else null.
    /** @param {string} game @returns {FairWinResult} */
    winFairGame(game) {
      if (!FAIR_GAME_IDS.includes(game)) return { first: false, prize: null, worn: false };
      const page = gameJournalId(game);
      const before = state.journal[page];
      const first = !(Number.isFinite(before) && before > 0);
      state.journal[page] = (first ? 0 : before) + 1;
      const id = FAIR_PRIZES[game];
      let worn = false;
      if (!state.unlocked.accessories.includes(id)) state.unlocked.accessories.push(id);
      if (first) {
        const { slot } = CATALOG.accessories[id];
        if (state.equipped[slot] == null) { state.equipped[slot] = id; worn = true; }
      }
      save();
      return { first, prize: first ? id : null, worn };
    },
    // recordFoundWear(id) — a found outfit picked up on a walk (src/foundwear/).
    // Owned from now on: kept in foundWear (rebuilt into owned on every load)
    // and in unlocked.accessories, in one save(). Never put on. True when she
    // did not own it before; a shop or prize id, or junk, is false and writes
    // nothing.
    /** @param {unknown} id @returns {boolean} */
    recordFoundWear(id) {
      if (typeof id !== 'string' || !Object.hasOwn(CATALOG.accessories, id) || !CATALOG.accessories[id].find) return false;
      const isNew = !state.unlocked.accessories.includes(id);
      const inRecord = state.foundWear.includes(id);
      if (!isNew && inRecord) return false;
      if (!inRecord) state.foundWear.push(id);
      if (isNew) state.unlocked.accessories.push(id);
      save();
      return isNew;
    },
    ...holidayApi(() => state, () => save(), HOLIDAY_AREAS, CATALOG.accessories), // earnHolidayPiece, recordHolidayFind, recordWinterSparks (src/foundwear/holidayapi.js)
    // recordFeat(type) — v18. Bumps the lifetime tally for one discovery
    // type by one. Its PRIMARY caller is pay() in discoveries.js, the single
    // funnel every award() / awardOnce() in the game already passes through.
    // Deliberately not scattered across the ~45 award call sites — one hook
    // point means a new award type becomes a lifetime counter for free and
    // no call site can forget to tally.
    //
    // Awards routed through pay() inherit the discovery log's per-walk
    // repeat caps (awardOnce is once per key per walk, recordGreet's
    // lastWalk guard is once per cat per walk), so those feats cannot be
    // farmed by holding one key down.
    //
    // Four tallies are NOT inside pay(): the feats.perch tally in
    // game/interactions.js and the feats.race tally in main.js, both of
    // which count something no award type means on its own. Neither gets the
    // cap for free — each must gate itself on its neighbouring awardOnce()
    // returning non-zero, which is exactly the same per-walk dedup. An
    // ungated call here IS farmable: the first version of the perch tally
    // fired on every landing, so re-climbing one perch 100 times bought two
    // traversal abilities (fixed at the v18 final review; test/
    // interactions.test.js' "the perch tally is not farmable" drives the real
    // doPounceOrClimb 100 times to hold that shut). If you add another
    // out-of-band tally that buys something cheap to repeat, gate it the
    // same way.
    //
    // The other two, feats.cross and feats.leap (Rooftops step 5, ruling
    // R11, via traversallive.js traversalTally), are deliberately NOT gated:
    // practice is the point (Tightrope Tail and Long Leap are earned by
    // walking 20 crossings and landing 15 leaps, the same plank twenty times
    // if she likes), nothing is paid for them, and a crossing or a leap takes
    // seconds of the child's own play, so there is nothing to farm.
    //
    // Unknown types are ignored rather than stored: state.feats' key
    // vocabulary is exactly AWARDS' keys, so anything else would just be
    // dropped again by sanitizeFeats on the next load.
    /** @param {unknown} type @param {boolean} [again] @param {string} [key] @returns {void} */
    recordFeat(type, again, key) {
      if (typeof type !== 'string' || !FEAT_TYPES.has(type)) { if (type === 'errand') { growSeam.feat?.(state, type, again, key); save(); } return; } // an errand grows stats, saved tally or not
      const cur = asFiniteNonNegInt(state.feats[type], 0);
      if (cur >= FEAT_COUNT_MAX) return;
      state.feats[type] = cur + 1; growSeam.feat?.(state, type, again, key); // cat stats grow from the same stream (src/catstats/grow.js)
      save();
    },
    // recordSkillUnlocks(ids) → the ids NEWLY added to state.skills, in catalog
    // order (v18 Task 1.4). The one writer is writeSkills (src/skillwrites.js).
    /** @param {unknown} ids @returns {string[]} */
    recordSkillUnlocks(ids) {
      const added = writeSkills(state, ids);
      if (added.length > 0) save();
      return added;
    },
    // ---------------------------------------------------------------------
    // v18 Task 3.2 — Gift Paws. Three tiny methods over state.gifts.
    //
    // They live here rather than in gifts.js for the same reason every other
    // save mutation does: this module owns `state` and is the only thing
    // that calls save(). gifts.js is the world/render half and never writes.
    //
    // The list is the SAVE's list, not the walk's: a gift left in the park
    // is still there next week, and the same gift is visible on every walk
    // in that area until something finds it.
    // ---------------------------------------------------------------------

    // giftsIn(area) → the gifts stashed in one area, as fresh objects the
    // caller may keep. Returns [] for an unknown area (including 'den') and
    // for a state whose gifts field somehow isn't an array.
    /** @param {unknown} area @returns {Gift[]} */
    giftsIn(area) {
      if (typeof area !== 'string' || !Array.isArray(state.gifts)) return [];
      return state.gifts.filter((g) => g?.area === area).map((g) => ({ area: g.area, spot: g.spot }));
    },

    // leaveGift(area, spot) → bool. False (and no write) when the area id is
    // unknown, the spot id is missing/oversized, a gift is already stashed
    // at that spot, or the cap is full — so the caller can gate its toast
    // and its award on "a gift was actually left".
    //
    // The same validation as sanitizeGifts, applied on the way IN as well as
    // on the way out: a field that is only cleaned at load time spends the
    // rest of the session dirty.
    /** @param {unknown} area @param {unknown} spot @returns {boolean} */
    leaveGift(area, spot) {
      if (typeof area !== 'string' || !KNOWN_AREA_IDS.has(area)) return false;
      if (typeof spot !== 'string' || spot.length === 0 || spot.length > 40) return false;
      if (!Array.isArray(state.gifts)) state.gifts = [];
      if (state.gifts.length >= GIFTS_MAX) return false;
      if (state.gifts.some((g) => g?.area === area && g?.spot === spot)) return false;
      state.gifts.push({ area, spot });
      save();
      return true;
    },

    // claimGift(area, spot) → bool — a visitor found it; the gift is gone.
    // False when there was nothing there, so the finder's award can be
    // gated on an actual find and a double call (two frames inside the
    // proximity radius) cannot pay twice.
    /** @param {unknown} area @param {unknown} spot @returns {boolean} */
    claimGift(area, spot) {
      if (!Array.isArray(state.gifts)) return false;
      const i = state.gifts.findIndex((g) => g?.area === area && g?.spot === spot);
      if (i < 0) return false;
      state.gifts.splice(i, 1);
      save();
      return true;
    },
    // ---------------------------------------------------------------------
    // v21 Stream 3b — private marks. Three methods over state.marks, shaped
    // like giftsIn/leaveGift/claimGift: this module owns `state` and is the
    // only thing that calls save(); marks.js is the pure rules half. Each
    // validates on the way IN (marks.js refuses a bad area or mark) and saves
    // only when something changed, returning whether it did.
    //
    // marksIn(area) → the area's marks, oldest to newest, as fresh objects a
    // caller may sort or edit without touching the save.
    /** @param {unknown} area @returns {Mark[]} */
    marksIn(area) {
      if (typeof area !== 'string' || !MARK_AREAS.includes(area)) return [];
      const list = state.marks?.[area];
      return Array.isArray(list) ? list.map((m) => ({ ...m })) : [];
    },

    // addMark(area, mark) → bool. See marks.addMark: a re-mark refreshes, the
    // oldest beyond the cap falls off, nothing else is ever removed.
    /** @param {string} area @param {Mark} mark @returns {boolean} */
    addMark(area, mark) {
      const r = addMarkTo(state.marks, area, mark);
      if (!r.changed) return false;
      state.marks = r.marks;
      save();
      return true;
    },

    // contestMark(area, key) → bool. Flags a mark contested; never deletes one.
    /** @param {string} area @param {string} key @returns {boolean} */
    contestMark(area, key) {
      const r = contestMarkIn(state.marks, area, key);
      if (!r.changed) return false;
      state.marks = r.marks;
      save();
      return true;
    },

    // ---------------------------------------------------------------------
    // v20 Ruffled Fur — the persisted grudge. Three tiny methods over
    // state.grudges, shaped exactly like the giftsIn/leaveGift/claimGift
    // trio above and here for the same reason: this module owns `state` and
    // is the only thing that calls save(). enemies.js is the rules half and
    // never writes.
    //
    // Every one of them returns a boolean that means "the save actually
    // changed", so the call site can gate its toast, its award and its
    // name-tag repaint on a real transition. That is the v18 feats.perch
    // lesson (interactions.test.js:255): a tally sitting NEXT TO an award
    // rather than BEHIND it is farmable. Nothing here pays points, but the
    // reconciliation beat does, and it must gate on forgiveGrudge's return.
    // ---------------------------------------------------------------------

    // hasGrudge(name) → bool. Delegates to enemies.bearsGrudge so the live
    // save and a loose payload answer the same question the same way.
    /** @param {unknown} name @returns {boolean} */
    hasGrudge(name) {
      return bearsGrudge(state, name);
    },

    // grudgeNames() → a fresh array of the names this save is cross with,
    // for the home-base roster. Fresh (like giftsIn) so a caller may sort or
    // splice it without reaching into the save.
    /** @returns {string[]} */
    grudgeNames() {
      return Array.isArray(state.grudges) ? state.grudges.slice() : [];
    },

    // recordGrudge(name) → bool — this cat is now cross with you. False (and
    // no write) for an unusable name, a cat that is ALREADY cross, or a full
    // table, so a second call for the same cat is a no-op and the rupture
    // beat cannot double-fire.
    //
    // The same validation as sanitizeGrudges, applied on the way IN as well
    // as on the way out: a field that is only cleaned at load time spends
    // the rest of the session dirty.
    //
    // No eligibility rules live here. The strays-only rule (never the family
    // pets or ghost visitors) and D5 (a `friend`/`best` cat is immune) are
    // decided by enemies.shouldTurnHostile at the greet site; this method is
    // the writer, not the judge.
    /** @param {unknown} name @returns {boolean} */
    recordGrudge(name) {
      if (!isGrudgeName(name)) return false;
      if (!Array.isArray(state.grudges)) state.grudges = [];
      if (state.grudges.length >= GRUDGES_MAX) return false;
      if (state.grudges.includes(name)) return false;
      state.grudges.push(name);
      save();
      return true;
    },

    // forgiveGrudge(name) → bool — the gift landed; the grudge is gone. False
    // when there was nothing to forgive, so the reconciliation award cannot
    // pay twice (two frames inside the offer radius, or a second gift to a
    // cat that already softened) and the caller knows whether to repaint the
    // name tag.
    /** @param {string} name @returns {boolean} */
    forgiveGrudge(name) {
      if (!Array.isArray(state.grudges)) return false;
      const i = state.grudges.indexOf(name);
      if (i < 0) return false;
      state.grudges.splice(i, 1);
      save();
      return true;
    },

    // recordGolden(id) → bool — records a newly found golden mouse. Returns
    // false (no-op) for an id that doesn't match GOLD_ID_PATTERN or one
    // already recorded, so callers can gate a "new find" toast on the
    // return value.
    /** @param {unknown} id @returns {boolean} */
    recordGolden(id) {
      if (typeof id !== 'string' || !GOLD_ID_PATTERN.test(id) || state.golden.includes(id)) return false;
      state.golden.push(id);
      save();
      return true;
    },
    // recordStreakWalk(todayStr) → { count, bonus } — todayStr is a
    // YYYY-MM-DD string from the caller's local walk-completion clock.
    // Same day as last recorded walk: streak count unchanged, bonus 0 (no
    // double-dipping same-day walks). Exactly one UTC calendar day after
    // the last recorded date: streak continues, count+1. Anything else
    // (first ever walk, or a gap): streak resets to 1. bonus is
    // min(5*count, 25), awarded only when the day actually changed — the
    // caller is responsible for adding bonus to points so it can show the
    // toast itself rather than this module reaching into addPoints.
    /** @param {string} todayStr @returns {{ count: number, bonus: number }} */
    recordStreakWalk(todayStr) {
      const { last, count } = state.streak;
      if (last === todayStr) {
        return { count, bonus: 0 };
      }
      const consecutive = last != null && (ymdToUTCms(todayStr) - ymdToUTCms(last) === 86400000);
      const newCount = consecutive ? count + 1 : 1;
      const bonus = Math.min(5 * newCount, 25);
      state.streak = { last: todayStr, count: newCount };
      save();
      return { count: newCount, bonus };
    },
    // setKittenStage(n) — clamps to 0..3 and is monotonic: a lower/equal
    // stage than the current one is ignored, so a stale or out-of-order
    // call (e.g. two quest branches racing) can never regress growth.
    /** @param {unknown} n @returns {void} */
    setKittenStage(n) {
      const v = asFiniteNonNegInt(n, undefined);
      if (v === undefined) return;
      const bounded = Math.min(3, v);
      if (bounded > state.kitten.stage) {
        state.kitten.stage = bounded;
        save();
      }
    },
    // recordRace(dateStr, areaId, ms) → { isBest } — dateStr/areaId identify
    // TODAY's course (race.js's raceCourse derives the actual 5 waypoints
    // from exactly this date+area pair), so a new date OR a new area means a
    // genuinely different course, not a comparison against an old one — the
    // stored best resets outright. Same date+area: keep whichever ms is
    // smaller (faster), same "is this actually better" logic as
    // recordWalkScore's > check, just inverted (lower is better for a timer).
    /** @param {string} dateStr @param {string} areaId @param {number} ms @returns {{ isBest: boolean }} */
    recordRace(dateStr, areaId, ms) {
      const r = state.race;
      if (r.date === dateStr && r.area === areaId && r.bestMs != null && r.bestMs <= ms) {
        return { isBest: false };
      }
      state.race = { date: dateStr, area: areaId, bestMs: ms };
      save();
      return { isBest: true };
    },
      ...colonyApi(ctx),

      ...payloadApi(ctx),

    standDown() { keepMain = true; }, // another tab saved this cat (src/othertab.js): this one writes nothing more
    // True once after an Undo that changed this device's cat id or secret: the
    // page reads both at boot, so the caller reloads. Then false.
    /** @returns {boolean} */
    takeKeyChanged() {
      const was = keyChanged;
      keyChanged = false;
      return was;
    },
    // The one-time gentle line after a retired cat was equipped, then null.
    /** @returns {string | null} */
    takeFarewell() {
      const line = pendingFarewell;
      pendingFarewell = null;
      return line;
    },
  };
  return api;
}
