// Fight moves and scars: createProgression's clan-fight methods (src/progression.js spreads them in).
/** @typedef {import('./types/save.js').ScarSite} ScarSite */
/** @typedef {import('./types/save.js').RenderedScar} RenderedScar */
/** @typedef {import('./types/save.js').ProgCtx} ProgCtx */
import { CATALOG } from './progcatalogue.js';
import { FIGHTS_WON_MAX } from './progsanitize.js';
import { FIGHT_MOVE_IDS, moveById, earnedMoves } from './fightmoves.js';
import { SCAR_SITES, addScar, isCastId, renderScars, SCARRED_INTRUDERS_MAX } from './scars.js';

/** @param {ProgCtx} ctx */
export function fightsApi(ctx) {
  const { save } = ctx;
  return {
    // A won clan fight: count it and add the moves that count has earned.
    // Returns the newly unlocked move ids, catalogue order.
    /** @returns {string[]} */
    recordFightWon() {
      ctx.state.fightsWon = Math.min(FIGHTS_WON_MAX, ctx.state.fightsWon + 1);
      const earned = earnedMoves(ctx.state.fightsWon);
      const fresh = FIGHT_MOVE_IDS.filter((id) => earned.includes(id) && !ctx.state.fightMoves.includes(id));
      if (fresh.length > 0) ctx.state.fightMoves = FIGHT_MOVE_IDS.filter((id) => ctx.state.fightMoves.includes(id) || fresh.includes(id));
      save();
      return fresh;
    },
    /** @returns {string[]} */
    ownedMoves() {
      return FIGHT_MOVE_IDS.filter((id) => ctx.state.fightMoves.includes(id));
    },
    // Only the two priced moves can be bought (R16).
    /** @param {unknown} id @returns {boolean} */
    canBuyMove(id) {
      const m = moveById(id);
      if (!m || m.price === null || ctx.state.fightMoves.includes(m.id)) return false;
      return ctx.state.points >= m.price;
    },
    /** @param {unknown} id @returns {boolean} */
    buyMove(id) {
      if (!ctx.api.canBuyMove(id)) return false;
      const m = /** @type {{ id: string, price: number }} */ (moveById(id));
      ctx.state.points -= m.price;
      ctx.state.fightMoves = FIGHT_MOVE_IDS.filter((x) => ctx.state.fightMoves.includes(x) || x === m.id);
      save();
      return true;
    },
    // Moves granted silently on load, returned once (R18). Taking them saves
    // the state that holds them, so the next load adds (and toasts) nothing.
    /** @returns {string[]} */
    takeNewMoves() {
      const out = ctx.pendingMoves;
      ctx.pendingMoves = [];
      if (out.length > 0) save();
      return out;
    },
    // A cat the player can scar: a preset except hagrid, or an existing custom cat.
    /** @param {unknown} key @param {ScarSite} site @returns {boolean} */
    scarCat(key, site) {
      if (typeof key !== 'string' || !SCAR_SITES.includes(site)) return false;
      const ok = (Object.hasOwn(CATALOG.cats, key) && key !== 'hagrid') || ctx.state.customCats.some((c) => c.id === key);
      if (!ok) return false;
      ctx.state.scars[key] = addScar(ctx.state.scars[key], site);
      save();
      return true;
    },
    /** @param {unknown} key @returns {RenderedScar[]} */
    catScars(key) {
      if (typeof key !== 'string' || !Object.hasOwn(ctx.state.scars, key)) return [];
      return renderScars(ctx.state.scars[key], key);
    },
    /** @param {string} castId @param {ScarSite} site @returns {boolean} */
    scarIntruder(castId, site) {
      if (!isCastId(castId) || !SCAR_SITES.includes(site)) return false;
      const at = ctx.state.scarredIntruders.findIndex((e) => e.id === castId);
      const prev = at >= 0 ? ctx.state.scarredIntruders.splice(at, 1)[0].scars : [];
      ctx.state.scarredIntruders.push({ id: castId, scars: addScar(prev, site) });
      while (ctx.state.scarredIntruders.length > SCARRED_INTRUDERS_MAX) ctx.state.scarredIntruders.shift();
      save();
      return true;
    },
    /** @param {string} castId @returns {RenderedScar[]} */
    intruderScars(castId) {
      const e = ctx.state.scarredIntruders.find((x) => x.id === castId);
      return e ? renderScars(e.scars, castId) : [];
    },
  };
}
