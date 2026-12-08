// What the player chose: settings, the clan, the first walk and its hints, and the place (src/progression.js spreads them in).
/** @typedef {import('./types/save.js').TutorialFirst} TutorialFirst */
/** @typedef {import('./types/save.js').ProgCtx} ProgCtx */
import { CATALOG } from './progcatalogue.js';
import { TUTORIAL_FIRST, TOLD_VISITS_MAX, TUTORIAL_GIFT } from './progsanitize.js';
import { isClanId, pickableClans } from './clanhomes.js';
import { isPlayerId } from './colony.js';
import { isStrayName } from './straynames.js';
import { areaShown } from './edition.js';
import { HINT_IDS, HINT_COUNT_MAX } from './hints.js';

/** @param {ProgCtx} ctx */
export function choicesApi(ctx) {
  const { save } = ctx;
  return {
    /** @param {string} mode @returns {void} */
    setMapMode(mode) {
      if (mode === 'north' || mode === 'turn') {
        ctx.state.mapMode = mode;
        save();
      }
    },
    // The words this save reads in: 'on' or 'off'. Anything else is refused.
    /** @param {string} id @returns {boolean} */
    setWordSet(id) {
      if (id !== 'on' && id !== 'off') return false;
      if (ctx.state.wordSet !== id) {
        ctx.state.wordSet = id;
        save();
      }
      return true;
    },
    // Only a pickable clan. Touches clanPick.mine and nothing else.
    /** @param {string} id @returns {boolean} */
    setClanPick(id) {
      if (!pickableClans().includes(id)) return false;
      if (ctx.state.clanPick.mine !== id) {
        ctx.state.clanPick.mine = id;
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
      const first = ctx.state.clanPick.mine === null;
      if (!ctx.api.setClanPick(id)) return false;
      if (!first) return 'changed';
      if (Object.hasOwn(CATALOG.areas, id) && areaShown(/** @type {Record<string, { name: string }>} */ (CATALOG.areas)[id])) {
        if (!ctx.state.unlocked.areas.includes(id)) ctx.state.unlocked.areas.push(id);
        ctx.state.area = id;
        save();
      }
      return 'first';
    },
    // ---- The guided first walk and the hints (state.tutorial) ---------------
    // A hint went up: one more on its count (never past HINT_COUNT_MAX).
    /** @param {string} id @returns {number} */
    countHint(id) {
      if (!HINT_IDS.includes(id)) return 0;
      const n = Math.min(HINT_COUNT_MAX, (ctx.state.tutorial.hints[id] ?? 0) + 1);
      if (ctx.state.tutorial.hints[id] !== n) {
        ctx.state.tutorial.hints[id] = n;
        save();
      }
      return n;
    },
    // She did the thing without being told: that hint is never needed.
    /** @param {string} id @returns {void} */
    knowHint(id) {
      if (!HINT_IDS.includes(id) || ctx.state.tutorial.hints[id] === HINT_COUNT_MAX) return;
      ctx.state.tutorial.hints[id] = HINT_COUNT_MAX;
      save();
    },
    // Where the guided first walk stands (TUTORIAL_FIRST). For the guided
    // walk itself (step 3 of the build): 'part' when left half way, 'done' at
    // its finish, 'skipped', and null again for "Play the first walk again".
    /** @param {TutorialFirst} v @returns {boolean} */
    setTutorialFirst(v) {
      if (!TUTORIAL_FIRST.includes(v) || ctx.state.tutorial.first === v) return false;
      ctx.state.tutorial.first = v;
      save();
      return true;
    },
    // The guide cat of the guided first walk, by name (a stray's): the home
    // line of a walk left half way says who is waiting.
    /** @param {string} name @returns {boolean} */
    setTutorialGuide(name) {
      if (!isStrayName(name) || ctx.state.tutorial.guide === name) return false;
      ctx.state.tutorial.guide = name;
      save();
      return true;
    },
    // The finish gift: TUTORIAL_GIFT points, once per save. Returns the
    // points given (0 the second time, so a replay gives no second gift).
    /** @returns {number} */
    giveTutorialGift() {
      if (ctx.state.tutorial.gift === true) return 0;
      ctx.state.tutorial.gift = true;
      ctx.state.points += TUTORIAL_GIFT;
      ctx.state.lifetimePoints += TUTORIAL_GIFT;
      save();
      return TUTORIAL_GIFT;
    },
    // The first camp walk has been shown (or skipped): never again.
    /** @returns {boolean} */
    setTutorialCamp() {
      if (ctx.state.tutorial.camp === true) return false;
      ctx.state.tutorial.camp = true;
      save();
      return true;
    },
    // The home line pointed at a thing to wear on this visit (nextthing.js
    // rule 8): counted per thing, so after three visits it stops saying so.
    /** @param {unknown} thing @returns {void} */
    noteTold(thing) {
      if (typeof thing !== 'string' || !Object.hasOwn(CATALOG.accessories, thing)) return;
      const t = ctx.state.tutorial.told;
      ctx.state.tutorial.told = t.thing === thing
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
      const cur = ctx.state.clanPick;
      if (cur.partnerId !== partnerId) {
        ctx.state.clanPick = { ...cur, partner: pick, partnerId };
      } else if (pick && cur.partner !== pick) {
        ctx.state.clanPick = { ...cur, partner: pick };
      } else {
        return false;
      }
      save();
      return true;
    },
    // A place behind a switch that is off cannot be chosen; refusing leaves state.area alone.
    /** @param {string} id @returns {void} */
    setArea(id) {
      if (ctx.api.isUnlocked('areas', id) && areaShown(/** @type {Record<string, { name: string }>} */ (CATALOG.areas)[id])) {
        ctx.state.area = id;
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
      if (ctx.api.isUnlocked('areas', id)) {
        ctx.api.setArea(id);
        outcome = 'set';
      } else if (ctx.api.buy('areas', id)) {
        ctx.api.setArea(id);
        outcome = 'bought';
      }
      return ctx.state.area === id ? outcome : false;
    },
  };
}
