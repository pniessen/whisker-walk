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
import { bearsGrudge, isGrudgeName } from './enemies.js';
import { addMark as addMarkTo, contestMark as contestMarkIn, MARK_AREAS } from './marks.js';
import { GIFTS_MAX, GRUDGES_MAX, KNOWN_AREA_IDS } from './progcatalogue.js';

/** @param {ProgCtx} ctx */
export function giftsApi(ctx) {
  const { save } = ctx;
  return {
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
      if (typeof area !== 'string' || !Array.isArray(ctx.state.gifts)) return [];
      return ctx.state.gifts.filter((g) => g?.area === area).map((g) => ({ area: g.area, spot: g.spot }));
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
      if (!Array.isArray(ctx.state.gifts)) ctx.state.gifts = [];
      if (ctx.state.gifts.length >= GIFTS_MAX) return false;
      if (ctx.state.gifts.some((g) => g?.area === area && g?.spot === spot)) return false;
      ctx.state.gifts.push({ area, spot });
      save();
      return true;
    },

    // canLeaveGift() → bool: the save has room for one more gift (the prompt offers "leave a gift" only then).
    /** @returns {boolean} */
    canLeaveGift() { return !Array.isArray(ctx.state.gifts) || ctx.state.gifts.length < GIFTS_MAX; },

    // claimGift(area, spot) → bool — a visitor found it; the gift is gone.
    // False when there was nothing there, so the finder's award can be
    // gated on an actual find and a double call (two frames inside the
    // proximity radius) cannot pay twice.
    /** @param {unknown} area @param {unknown} spot @returns {boolean} */
    claimGift(area, spot) {
      if (!Array.isArray(ctx.state.gifts)) return false;
      const i = ctx.state.gifts.findIndex((g) => g?.area === area && g?.spot === spot);
      if (i < 0) return false;
      ctx.state.gifts.splice(i, 1);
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
      const list = /** @type {Record<string, Mark[] | undefined> | undefined} */ (ctx.state.marks)?.[area];
      return Array.isArray(list) ? list.map((m) => ({ ...m })) : [];
    },

    // addMark(area, mark) → bool. See marks.addMark: a re-mark refreshes, the
    // oldest beyond the cap falls off, nothing else is ever removed.
    /** @param {string} area @param {Mark} mark @returns {boolean} */
    addMark(area, mark) {
      const r = addMarkTo(ctx.state.marks, area, mark);
      if (!r.changed) return false;
      ctx.state.marks = r.marks;
      save();
      return true;
    },

    // contestMark(area, key) → bool. Flags a mark contested; never deletes one.
    /** @param {string} area @param {string} key @returns {boolean} */
    contestMark(area, key) {
      const r = contestMarkIn(ctx.state.marks, area, key);
      if (!r.changed) return false;
      ctx.state.marks = r.marks;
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
      return bearsGrudge(ctx.state, name);
    },

    // grudgeNames() → a fresh array of the names this save is cross with,
    // for the home-base roster. Fresh (like giftsIn) so a caller may sort or
    // splice it without reaching into the save.
    /** @returns {string[]} */
    grudgeNames() {
      return Array.isArray(ctx.state.grudges) ? ctx.state.grudges.slice() : [];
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
      if (!Array.isArray(ctx.state.grudges)) ctx.state.grudges = [];
      if (ctx.state.grudges.length >= GRUDGES_MAX) return false;
      if (ctx.state.grudges.includes(name)) return false;
      ctx.state.grudges.push(name);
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
      if (!Array.isArray(ctx.state.grudges)) return false;
      const i = ctx.state.grudges.indexOf(name);
      if (i < 0) return false;
      ctx.state.grudges.splice(i, 1);
      save();
      return true;
    },
  };
}
