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
import { DEN_ITEMS, canPlaceDen, denForSale, getItemSync } from './den.js'; import { ALL_DEN_SPOT_IDS } from './denrecord.js'; import { cartOpen } from './cart.js';
import { totalWalks, sanitizeCatRole, isDefaultRole, STEPS } from './catrole.js';
import { seenRank } from './catranks.js';
import { sanitizeLook, CUSTOM_IDS, CUSTOM_MAX, CUSTOM_BASE, MORE_SLOTS_PRICE, CUSTOM_PERSONALITIES } from './customcats.js';
import { wornNow, canSaveOutfit, nextOutfitId, OUTFIT_SLOTS } from './outfits.js';
import { bumpUsage } from './usage.js';
import { validPetName } from './net.js';
import { latestMilestoneUpTo, milestoneIndex, styleFor, prizeFor, prizesWonBy } from './visits.js';
import { VISITS_MAX, CATALOG } from './progcatalogue.js';

/** @param {import('./types/save.js').Equipped} e @returns {Record<string, unknown>} */
const slotsOf = (e) => /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (e));


/** @param {ProgCtx} ctx */
export function catsApi(ctx) {
  const { save } = ctx;
  return {
    // buyDenItem(id) → bool — mirrors buy() above but against DEN_ITEMS/
    // state.den.owned instead of CATALOG/state.unlocked: known id, not
    // already owned, enough points. Kept separate from buy() rather than
    // folded into CATALOG/kind because den furniture has no `requires` gate
    // and owned is a flat array, not a per-kind bucket under `unlocked`.
    /** @param {string} id @returns {boolean} */
    buyDenItem(id) {
      const item = getItemSync(id);
      if (!item || ctx.state.den.owned.includes(id) || ctx.state.points < item.price || !cartOpen(item.cart) || !denForSale(id, ctx.state.den.owned)) return false;
      ctx.state.points -= item.price;
      ctx.state.den.owned.push(id);
      save();
      return true;
    },
    // The den cats' wishes (src/denwishrules.js): applyDenWishes(change) runs the change (grant a wish, hold a feast; it spends the paws) on the state and saves when it says true.
    applyDenWishes(/** @type {(s: typeof ctx.state) => boolean} */ change) { const ok = !!change(ctx.state); if (ok) save(); return ok; },
    // placeDenItem(spotId, itemId) → bool — itemId may be null to clear the
    // spot. Validates spotId is a known DEN_SPOTS id and (when not clearing)
    // itemId is a known DEN_ITEMS id the player actually owns. DECISION: a
    // single piece of furniture exists once, so placing an owned item at a
    // spot first removes it from any other spot it currently occupies —
    // there's only one Sunbeam Rug, it can't be in two places in the den at
    // the same time.
    /** @param {string} spotId @param {string | null} itemId @returns {boolean} */
    placeDenItem(spotId, itemId) {
      if (!ALL_DEN_SPOT_IDS.has(spotId)) return false;
      if (itemId === null) {
        delete ctx.state.den.placed[spotId];
        save();
        return true;
      }
      if (typeof itemId !== 'string' || !canPlaceDen(spotId, itemId, ctx.state.den.owned)) return false; // (an Upstairs piece only in its room: den.js)
      for (const s of Object.keys(ctx.state.den.placed)) {
        if (ctx.state.den.placed[s] === itemId) delete ctx.state.den.placed[s];
      }
      ctx.state.den.placed[spotId] = itemId;
      save();
      return true;
    },
    // true when it equipped (a ready-made pick also ends a custom choice).
    /** @param {string} id @returns {boolean} */
    equipCat(id) {
      if (!ctx.api.isUnlocked('cats', id)) return false;
      ctx.state.equipped.cat = id;
      ctx.state.equipped.custom = null;
      save();
      return true;
    },
    // Cat builder. A custom cat is a name, a personality (one of the six
    // CUSTOM_PERSONALITIES) and a look; ids come from CUSTOM_IDS in order.
    /** @param {CustomCatInput} [input] @returns {string | null} */
    createCustomCat({ name, personality, look } = /** @type {CustomCatInput} */ ({})) {
      if (ctx.state.customCats.length >= ctx.api.catSlots()) return null;
      if (!validPetName(name) || !Object.hasOwn(CUSTOM_PERSONALITIES, /** @type {string} */ (personality))) return null;
      const id = CUSTOM_IDS.slice(0, ctx.api.catSlots()).find((i) => !ctx.state.customCats.some((c) => c.id === i));
      if (!id) return null;
      const born = totalWalks(ctx.state.walks); // her own walks (catrole.js) count from here
      ctx.state.customCats.push({ id, name: /** @type {string} */ (name), personality: /** @type {string} */ (personality), look: sanitizeLook(look), ...(born > 0 && { catRole: { born, pick: null, stem: null, seen: 0 } }) });
      // A new cat on a reused id starts clean (R17); editing keeps scars.
      delete ctx.state.scars[id]; delete ctx.state.catStats[id]; delete ctx.state.catRanks[id]; delete ctx.state.catRoles[id];
      save();
      return id;
    },
    // 3 slots, or 5 once slots 4 and 5 are bought (one purchase, both slots).
    /** @returns {number} */
    catSlots() {
      return ctx.state.moreCatSlots ? CUSTOM_MAX : CUSTOM_BASE;
    },
    /** @returns {boolean} */
    canBuyMoreSlots() {
      return !ctx.state.moreCatSlots && ctx.state.points >= MORE_SLOTS_PRICE;
    },
    /** @returns {boolean} */
    buyMoreSlots() {
      if (!ctx.api.canBuyMoreSlots()) return false;
      ctx.state.points -= MORE_SLOTS_PRICE;
      ctx.state.moreCatSlots = true;
      save();
      return true;
    },
    /** @param {string} id @param {CustomCatInput} [input] @returns {boolean} */
    updateCustomCat(id, { name, personality, look } = /** @type {CustomCatInput} */ ({})) {
      const cat = ctx.state.customCats.find((c) => c.id === id);
      if (!cat) return false;
      if (!validPetName(name) || !Object.hasOwn(CUSTOM_PERSONALITIES, /** @type {string} */ (personality))) return false;
      cat.name = /** @type {string} */ (name);
      cat.personality = /** @type {string} */ (personality);
      cat.look = sanitizeLook(look);
      save();
      return true;
    },
    // A made cat's name stem (catrole.js): a position in the closed name list, or null to clear it. A key left out stays. The
    // special roles she holds are written by the My role card (src/catrolewrites.js, through savePlaceStory). No walks, no paws.
    // -> true when the cat's stem changed.
    /** @param {string} id @param {{ stem?: number | null }} [change] @returns {boolean} */
    setCatRole(id, change = {}) {
      const cat = ctx.state.customCats.find((c) => c.id === id);
      if (!cat || !change || typeof change !== 'object' || !Object.hasOwn(change, 'stem')) return false;
      const cur = sanitizeCatRole(cat.catRole);
      const clean = sanitizeCatRole({ ...cur, stem: change.stem });
      if (clean.stem === cur.stem || clean.stem !== change.stem) return false;
      if (isDefaultRole(clean)) delete cat.catRole; else cat.catRole = clean;
      save();
      return true;
    },
    // The card for a step was shown (1 apprentice, 2 warrior): she does not see it again. Never lowers.
    /** @param {string} id @param {number} step @returns {boolean} */
    markRoleSeen(id, step) {
      const cat = ctx.state.customCats.find((c) => c.id === id);
      if (!cat || !Number.isInteger(step) || step < 1 || step >= STEPS.length) return !cat && seenRank(id, step); // (a ready-made cat's card, src/catranks.js)
      const cur = sanitizeCatRole(cat.catRole);
      if (cur.seen >= step) return false;
      cat.catRole = { ...cur, seen: step };
      save();
      return true;
    },
    // Dress up's "Remove other cats": every cat she made goes except the one she
    // is walking as (equipped.custom), so she is never left without one. Walking
    // a ready-made cat, all of hers go (that cat stays; equipped.cat is always a
    // preset). Sleeping cats go too, their scars with them. → how many went.
    // No new save key: the merge reads the base to tell this from a cat the
    // other device has not seen yet (src/catmerge.js).
    /** @returns {number} */
    removeOtherCats() {
      const keep = ctx.state.equipped.custom;
      const gone = ctx.state.customCats.filter((c) => c.id !== keep);
      const slept = ctx.state.sleepingCats.length;
      if (!gone.length && !slept) return 0;
      ctx.state.customCats = ctx.state.customCats.filter((c) => c.id === keep);
      ctx.state.sleepingCats = [];
      for (const c of gone) { delete ctx.state.scars[c.id]; delete ctx.state.catStats[c.id]; delete ctx.state.catRanks[c.id]; delete ctx.state.catRoles[c.id]; }
      save();
      return gone.length + slept;
    },
    /** @param {string} id @returns {boolean} */
    equipCustom(id) {
      if (!ctx.state.customCats.some((c) => c.id === id)) return false;
      ctx.state.equipped.custom = id;
      save();
      return true;
    },
    /** @param {string} id @returns {void} */
    equipAccessory(id) {
      const item = CATALOG.accessories[id];
      if (item && ctx.api.isUnlocked('accessories', id)) {
        slotsOf(ctx.state.equipped)[item.slot] = id;
        save();
      }
    },
    // recordVisit() → { visits, milestone }. Called once per page load. In
    // order, all in one save(): wear a prize left pending by a tab closed
    // before the tap; count the visit; and if the latest milestone at or
    // below it has not been celebrated, mark it seen, grant every prize up to
    // it (a skipped milestone is still granted, but only the latest is
    // celebrated) and either wear the new prize now (style B) or hold it for
    // the tap (A, C). Past prize 10 the milestone shows an owned prize again
    // (isNew false): nothing is granted, worn or held.
    // milestone: null | { visit, index, style, prize: { id, name, slot, isNew } }.
    /** @returns {VisitResult} */
    recordVisit() {
      const wearNow = (/** @type {string} */ id) => {
        const item = CATALOG.accessories[id];
        if (item && ctx.state.unlocked.accessories.includes(id)) slotsOf(ctx.state.equipped)[item.slot] = id;
      };
      if (ctx.state.visitPrizePending !== null) {
        wearNow(ctx.state.visitPrizePending);
        ctx.state.visitPrizePending = null;
      }
      ctx.state.visits = Math.min(VISITS_MAX, ctx.state.visits + 1);
      const visits = ctx.state.visits;
      const m = latestMilestoneUpTo(visits);
      if (m <= ctx.state.visitPrizesSeen) {
        save();
        return { visits, milestone: null };
      }
      ctx.state.visitPrizesSeen = m;
      for (const id of prizesWonBy(m)) if (!ctx.state.unlocked.accessories.includes(id)) ctx.state.unlocked.accessories.push(id);
      const index = milestoneIndex(m);
      const style = styleFor(index);
      const { id, isNew } = prizeFor(index);
      if (isNew) {
        if (style === 'B') wearNow(id);
        else ctx.state.visitPrizePending = id;
      }
      save();
      const { slot } = CATALOG.accessories[id];
      const name = CATALOG.accessories[id].name;
      return { visits, milestone: { visit: m, index, style, prize: { id, name, slot, isNew } } };
    },
    // wearPendingVisitPrize() → the prize id put on, or null when none was
    // pending. The tap on the present in styles A and C.
    /** @returns {string | null} */
    wearPendingVisitPrize() {
      const id = ctx.state.visitPrizePending;
      if (id === null) return null;
      ctx.state.visitPrizePending = null;
      ctx.api.equipAccessory(id);
      save();
      return id;
    },
    /** @param {string} slot @returns {void} */
    unequip(slot) {
      slotsOf(ctx.state.equipped)[slot] = null;
      save();
    },
    // Every worn accessory off, in one save (Dress up's Remove all accessories).
    /** @returns {void} */
    unequipAll() {
      for (const slot of OUTFIT_SLOTS) slotsOf(ctx.state.equipped)[slot] = null;
      save();
    },
    // Saved outfits (src/outfits.js). saveOutfit() keeps what the cat has on
    // now → the new outfit's id, or null when there is nothing on, it is
    // already saved, or all five are used.
    /** @returns {string | null} */
    saveOutfit() {
      const wear = wornNow(ctx.state.equipped, CATALOG);
      if (canSaveOutfit(ctx.state.outfits, wear) !== 'ok') return null;
      const id = nextOutfitId(ctx.state.outfits);
      if (!id) return null;
      ctx.state.outfits.push({ id, wear });
      save();
      return id;
    },
    // wearOutfit(id) puts the whole outfit on: every slot becomes the
    // outfit's item, or bare. An item she no longer owns (traded away) is
    // left off; the outfit keeps it for when she has it again. → true when
    // the outfit exists.
    /** @param {string} id @returns {boolean} */
    wearOutfit(id) {
      const outfit = ctx.state.outfits.find((o) => o.id === id);
      if (!outfit) return false;
      for (const slot of OUTFIT_SLOTS) {
        const item = /** @type {Record<string, string | null | undefined>} */ (outfit.wear)[slot];
        slotsOf(ctx.state.equipped)[slot] = item && ctx.state.unlocked.accessories.includes(item) ? item : null;
      }
      save();
      return true;
    },
    // One more open of a home screen (src/usage.js). Unknown ids are ignored.
    /** @param {string} id @returns {boolean} */
    noteUse(id) {
      const next = bumpUsage(ctx.state.usage, id, ctx.state.visits);
      if (next === ctx.state.usage) return false;
      ctx.state.usage = next;
      save();
      return true;
    },
    /** @param {string} id @returns {boolean} */
    deleteOutfit(id) {
      const i = ctx.state.outfits.findIndex((o) => o.id === id);
      if (i < 0) return false;
      ctx.state.outfits.splice(i, 1);
      save();
      return true;
    },
  };
}
