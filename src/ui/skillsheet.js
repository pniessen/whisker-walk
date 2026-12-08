// The Skills sheet's page and its fighting moves: pure HTML, drawn only when the sheet is open, so they live in the
// lazy sheet kit (sheetkit.js) rather than start-up. Moved out of hometabs.js, which keeps what the home screen draws.
import { FIGHT_MOVES } from '../fightmoves.js';
import { SKILL_FAMILIES, SKILLS, hasSkill, skillProgress, skillShown, trialReady } from '../skills.js';
import { levelProgress } from '../catstats/milestones.js';
import { statHelpHtml } from '../catstats/card.js';
import '../trialreadywords.js';
import { escapeHtml } from '../escapehtml.js';
import { phrase } from '../clanphrases.js';
import { safeCount } from './hometabs.js';

// ---------------------------------------------------------------------------
// Skills panel
//
// A read-only view over existing save state: it awards nothing, writes
// nothing, and mutates no field. Everything it shows comes from
// skills.js's hasSkill/skillProgress, so the tab can never disagree with the
// gate an ability actually checks.
// ---------------------------------------------------------------------------


// One ability as a `.card`, deliberately reusing the shop's card/card-name/
// card-sub/tag classes so the Skills tab reads as the same game as the
// accessory shop rather than a second design system.
//
// LOCKED CARDS SHOW THE FEAT IN FULL. The challenge text is the content of
// this wave — a card that hid "Tip over 25 things" behind a "???" would
// leave the player with nothing to aim at.
function skillCard(/** @type {unknown} */ state, /** @type {typeof SKILLS[number]} */ skill) {
  const earned = hasSkill(state, skill.id);
  // skillProgress returns null only for an unknown id, and we're iterating
  // the catalog — but a missing entry must still not throw on a render path.
  const { have: rawHave, need: rawNeed, stat } = skillProgress(state, skill.id) ?? {};
  const need = safeCount(rawNeed);
  const asks = skillShown(state, skill.id)?.feat ?? skill.feat; // converted: the stat's star
  // `have` is returned RAW by the catalog and may exceed `need`. Today that
  // can't reach a locked card (have >= need is exactly what makes hasSkill
  // true, and only locked cards print the fraction), but the clamp stays as
  // a guard: it costs nothing and it is what stops a future predicate change
  // from putting "27/25" under a half-full bar.
  // Stars come with a decimal ("2.4 of 3"); counts are whole.
  const have = Math.min(stat && typeof rawHave === 'number' && rawHave > 0 ? rawHave : safeCount(rawHave), need);
  // need === 0 would be a catalog authoring mistake, not a live case; guard
  // anyway so it renders as a full bar instead of a NaN width.
  const pct = need > 0 ? Math.round((stat ? levelProgress(have, need) : have / need) * 100) : 100;

  // The fraction is only shown while the ability is still locked, because
  // "how far to go" is the only thing it answers. An earned card that also
  // printed a count could contradict itself — state.skills is authoritative
  // once written (the spec forbids revoking an earned ability), so a card
  // can legitimately be earned while its counter reads lower than the
  // threshold: a later threshold RAISE, or a save whose skills list
  // outlived a feats reset. "Reach 10 vantage perches — 0/10 · Earned ✅" is
  // the shape that bug takes, and dropping the fraction removes it outright
  // rather than papering over it with a clamp that would print a number the
  // save does not actually hold.
  const status = earned
    ? `<div class="skill-feat">${escapeHtml(asks)}</div>
       <div class="tag on">Earned ✅</div>`
    : `<div class="skill-feat">${escapeHtml(asks)} — ${stat ? `now ★${escapeHtml(String(have))}` : `${have}/${need}`}</div>
       <div class="skill-bar" role="progressbar" aria-valuemin="0"
        aria-valuemax="${need}" aria-valuenow="${have}"><span style="width:${pct}%"></span></div>${trialReady(state, skill.id) ? `
       <div class="skill-feat">${escapeHtml(phrase('skills.trialready'))}</div>` : ''}`;

  return `<div class="card skill-card ${earned ? 'selected' : 'locked'}" data-skill="${escapeHtml(skill.id)}">
    <div class="card-name">${escapeHtml(skill.name)}</div>
    <div class="card-sub">${escapeHtml(skill.effect)}</div>
    ${status}
  </div>`;
}

// renderSkillsHtml(state) → HTML string for the Skills panel body.
//
// `state` may be anything at all — a brand-new save with no `skills`/`feats`
// keys, or a hostile cloud payload — because every read goes through
// skills.js, which never throws and coerces a missing counter to 0. A new
// save therefore renders every ability in the catalog locked at 0 (eleven as
// v18 shipped, twelve since Sea Legs came back in v20), which is the
// correct first-run screen, not an error case.
export function renderSkillsHtml(/** @type {unknown} */ state) {
  const earnedCount = SKILLS.filter((s) => hasSkill(state, s.id)).length;
  const sections = SKILL_FAMILIES.map((fam) => {
    const members = SKILLS.filter((s) => s.family === fam.id);
    // A family with no members can only happen mid-edit of the catalog;
    // emit nothing rather than a stray empty heading.
    if (!members.length) return '';
    return `<div class="skill-family">
      <h3>${escapeHtml(fam.emoji)} ${escapeHtml(fam.name)}</h3>
      <div class="cards">${members.map((s) => skillCard(state, s)).join('')}</div>
    </div>`;
  }).join('');
  return `${statHelpHtml()}${sections}
    <div class="skills-footer">🐾 Abilities earned: ${earnedCount}/${SKILLS.length}</div>`;
}

// ---------------------------------------------------------------------------
// Fighting moves (end of the Skills sheet, Clan Edition only; homebase decides)
//
// `owned` is progression.ownedMoves(); `canBuy(id)` is progression.canBuyMove.
// Pure and total: any state or options render, a throwing canBuy counts as no.
// ---------------------------------------------------------------------------
export function renderFightMovesHtml(/** @type {{ fightsWon?: unknown } | null | undefined} */ state, /** @type {{ owned?: string[], canBuy?: (id: string) => unknown } | null | undefined} */ opts) {
  const won = Number(state && state.fightsWon);
  const fightsWon = Number.isFinite(won) && won > 0 ? Math.floor(won) : 0;
  const owned = opts && Array.isArray(opts.owned) ? opts.owned : [];
  const canBuy = opts && typeof opts.canBuy === 'function' ? opts.canBuy : () => false;
  const rows = FIGHT_MOVES.map((m) => {
    const when = m.when === null ? 'Use it on any move.' : `Use it when ${m.when}.`;
    let status;
    if (owned.includes(m.id)) {
      status = '<span class="fmove-owned">✓</span>';
    } else {
      const n = Math.max(1, m.earnAt - fightsWon);
      status = `<span class="fmove-need">Win ${n} more ${n === 1 ? 'fight' : 'fights'} to learn it</span>`;
      if (m.price !== null) {
        let ok = false;
        try { ok = canBuy(m.id) === true; } catch { ok = false; }
        status += ` <button type="button" class="fmove-buy" data-buy-move="${escapeHtml(m.id)}"${ok ? '' : ' disabled'}>Learn now — ${m.price} 🐾</button>`;
      }
    }
    return `<li class="fmove"><span class="fmove-name">${escapeHtml(m.name)}</span>
      <span class="fmove-when">${escapeHtml(when)}</span> ${status}</li>`;
  }).join('');
  return `<section class="fight-moves-list"><h3>Fighting moves 🐾</h3>
    <p class="skills-intro">Win fights to learn moves. Two can be learned early with paw points.</p>
    <ul>${rows}</ul></section>`;
}

