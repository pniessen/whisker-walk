// "My role" (milestone 2 of "choose your cat's role"): the card in the Menu that shows what
// her cat is now, what the next step needs, and the special roles her made cat may pick; the name
// list for a name ending; and the card that greets each earned step. A ready-made cat has the
// first two only, once ranks come from deeds (catranks.js). A lazy module: the home
// base loads it when the card (or a step card) is first wanted, so none of it is start-up.
//
// Pure model + pure escaped HTML + one click handler. It reads the save through customcats.js
// and writes it only through progression.setCatRole / markRoleSeen, which never touch walks,
// paws or goals. Every role word comes from rankWord(id) (the set in use says it), every other
// word from rolelines.js, so the family's words and the everyday words both work.
import { escapeHtml } from '../escapehtml.js';
import { ownRecord, ownRole, roleFacts } from '../customcats.js';
import { PICK_ROLES, ROLE_RULES, STEPS, earnedRank, nextStep, walksToGo, shownName, effectiveRole, pickableRoles, sanitizeCatRole, catWalks, totalWalks } from '../catrole.js';
import { chooseRole, startQuest } from '../catrolewrites.js';
import { rankStep } from '../catranks.js';
import { rolesOf, roleOn } from '../catroles.js';
import { longDryOn } from '../longdryflag.js';
import { roleQuestsOn } from '../rolequestflag.js';
import { rankShown, rankWord, wordRule, words, RANK_KEYS } from '../wordset.js';
// phrase() under another name: these ids are added by rolelines.js (a lazy module), so the scan that wants every
// phrase( id in the start-up table (test/clanphrases.test.js) does not apply; test/catrole2.test.js checks each one.
import { phrase as lineFor } from '../clanphrases.js';
import { seedFromCode } from '../rng.js';
import '../rolelines.js'; // registers the card's lines

export const ROLE_PAGE = 6; // names on a page of the list
const cap = (/** @type {unknown} */ w) => (typeof w === 'string' && w ? w[0].toUpperCase() + w.slice(1) : '');

// Why a special role is not open yet, in the order she can fix it: walks, a home group, a friend.
/** @param {string} id @param {import('../types/save.js').RoleFacts} facts @returns {import('../types/ui-hud.js').RoleLock | null} */
function lockOf(id, facts) {
  const rule = /** @type {Readonly<Record<string, { walks: number, homeGroup?: boolean, adopted?: boolean }>>} */ (ROLE_RULES.picks)[id];
  const toGo = walksToGo(id, facts.walks);
  if (toGo > 0) return { kind: 'walks', toGo };
  if (rule.homeGroup && !facts.homeGroup) return { kind: 'home' };
  if (rule.adopted && !facts.adopted) return { kind: 'pair' };
  return null;
}

// The names a stem can give her cat now (position in the closed list, with the name it makes
// for her role): the list rotated by her cat's id so each cat starts somewhere of her own, a
// page at a time, her current one first. Empty in a set whose cats keep their own names.
/** @param {unknown} catId @param {string | null} role @param {string} name @param {{ stem: number | null }} stored @param {number} [page] */
export function stemNames(catId, role, name, stored, page = 0) {
  if (wordRule('storedNames') || wordRule('noStarNames')) return null;
  const n = words().PREFIXES.length;
  const start = seedFromCode(typeof catId === 'string' ? catId : '') % n;
  const all = [];
  for (let i = 0; i < n; i++) {
    const stem = (start + i) % n;
    const text = shownName(name, role, stem);
    if (text !== name) all.push({ stem, text });
  }
  const pages = Math.max(1, Math.ceil(all.length / ROLE_PAGE));
  const at = ((Number.isInteger(page) ? page : 0) % pages + pages) % pages;
  let chunk = all.slice(at * ROLE_PAGE, at * ROLE_PAGE + ROLE_PAGE);
  if (stored.stem !== null && !chunk.some((c) => c.stem === stored.stem)) {
    const cur = all.find((c) => c.stem === stored.stem);
    if (cur) chunk = [cur, ...chunk.slice(0, ROLE_PAGE - 1)];
  }
  return { list: chunk.map((c) => ({ ...c, chosen: c.stem === stored.stem })), more: pages > 1, keepChosen: stored.stem === null };
}

// The deed that brings the next rank, from where the Long Dry stands in this save: her prologue
// makes a kit an apprentice, the ceremony makes the cat who walks it a warrior. Once the story has
// no such deed left, the next one is a trial still to be designed. null for a warrior.
/** @param {Partial<import('../types/save.js').State> | null | undefined} state @param {number} step */
export function nextDeed(state, step) {
  if (step >= 2) return null;
  const saga = state?.placeStories?.longdry;
  if (saga?.done === 1 || /** @type {number} */ (saga?.step) >= 4) return { word: rankWord(STEPS[step + 1]), deed: 'later' };
  if (step === 0 && !(/** @type {number} */ (saga?.step) > 0)) return { word: rankWord(STEPS[1]), deed: 'prologue' };
  return { word: rankWord(STEPS[2]), deed: 'ceremony' };
}

// What the next step needs: a deed while the Long Dry is on, else walks (a made cat only).
/** @param {Partial<import('../types/save.js').State> | null | undefined} state @param {number} step @param {number} [walks] @returns {import('../types/ui-hud.js').RoleNext | null} */
function nextFor(state, step, walks) {
  if (longDryOn()) return nextDeed(state, step);
  const nx = nextStep(walks);
  return nx ? { word: rankWord(nx.role), toGo: nx.toGo } : null;
}

// The roles a cat has earned, as switch buttons: the one she wears is `chosen`. A held role the set cannot show is left out
// (it stays in the save). Every owned cat has them, ready-made or made.
/** @param {Partial<import('../types/save.js').State> | null | undefined} state @param {string} id @param {string | null} role @returns {import('../types/ui-hud.js').RolePick[]} */
function heldPicks(state, id, role) {
  return rolesOf(state, id).held.filter((r) => rankShown(r) === r).map((r) => ({ id: r, word: rankWord(r), chosen: role === r, lock: null, held: true }));
}

// The roles with a quest, while the quests are on (?rolequests=1; src/rolequestflag.js): the medicine cat, the elder, the queen, the deputy and the leader (who also needs the deputy held and the Long Dry finished). A quest needs her
// to be a warrior and to have a home group picked; once open it says how far she is. `lock` says what is missing, else she may start.
/** @type {readonly string[]} */
const QUEST_ROLES = [RANK_KEYS.medicine, RANK_KEYS.elder, RANK_KEYS.queen, RANK_KEYS.deputy, RANK_KEYS.leader];
/** @param {Partial<import('../types/save.js').State> | null | undefined} state @param {string} id @param {number} step @param {string} name @param {readonly string[]} held @returns {import('../types/ui-hud.js').RolePick[]} */
function questRows(state, id, step, name, held) {
  if (!roleQuestsOn()) return [];
  return QUEST_ROLES.filter((r) => rankShown(r) === r && !held.includes(r)).map((r) => {
    const rec = rolesOf(state, id);
    const lock = /** @type {import('../types/ui-hud.js').RoleLock | null} */ (step < 2 ? { kind: 'rank', name } : typeof state?.clanPick?.mine !== 'string' ? { kind: 'home' }
      : r === RANK_KEYS.leader && !held.includes(RANK_KEYS.deputy) ? { kind: 'before' }
        : r === RANK_KEYS.leader && state?.placeStories?.longdry?.done !== 1 ? { kind: 'story' } : null);
    const done = (rec.deeds[r] ?? 0).toString(2).replaceAll('0', '').length;
    return { id: r, word: rankWord(r), chosen: false, lock, held: false, quest: rec.quest === r ? { done, ceremony: (rec.deeds[r] ?? 0) === 7 } : true };
  });
}

// The card of a ready-made cat: her rank and the next step. null while she has none.
/** @param {Partial<import('../types/save.js').State> | null | undefined} state @returns {import('../types/ui-hud.js').RoleCardModel | null} */
function readyModel(state) {
  const me = ownRole(state);
  if (!me) return null;
  const step = rankStep(state, me.id);
  const earned = earnedRank(step);
  const picks = [...heldPicks(state, me.id, me.role), ...questRows(state, me.id, step, me.name, rolesOf(state, me.id).held)];
  return { catId: me.id, name: me.name, shown: me.name, role: me.role, word: rankWord(me.role), earnedWord: rankWord(earned), next: nextFor(state, step), picks, hasPick: picks.some((p) => p.chosen), names: null };
}

// The card's facts for the save, or null when the cat she walks has no role.
/** @param {Partial<import('../types/save.js').State> | null | undefined} state @param {number} [page] @returns {import('../types/ui-hud.js').RoleCardModel | null} */
export function roleCardModel(state, page = 0) {
  const rec = ownRecord(state);
  if (!rec) return readyModel(state);
  const { cat, stored, walks, step } = rec;
  const facts = roleFacts(state, walks);
  const on = roleOn(state, cat.id);
  const held = rolesOf(state, cat.id).held;
  const role = effectiveRole(on, step);
  const earned = earnedRank(step);
  return {
    catId: cat.id,
    name: cat.name,
    shown: shownName(cat.name, role, stored.stem),
    role,
    word: rankWord(role),
    earnedWord: rankWord(earned),
    next: nextFor(state, step, walks),
    picks: [...heldPicks(state, cat.id, role), ...questRows(state, cat.id, step, cat.name, held), ...PICK_ROLES.filter((id) => rankShown(id) === id && !held.includes(id) && !(roleQuestsOn() && QUEST_ROLES.includes(id))).map((id) => ({ id, word: rankWord(id), chosen: false, lock: lockOf(id, facts), held: false }))],
    hasPick: roleOn(state, cat.id) !== null,
    names: stemNames(cat.id, role, cat.name, stored, page),
  };
}

const questStatus = (/** @type {import('../types/ui-hud.js').RoleQuest} */ q) => (q === true ? lineFor('role.ui.quest') : q.ceremony ? lineFor('role.ui.questCeremony') : q.done ? lineFor('role.ui.questOn', q.done) : lineFor('role.ui.quest'));
function pickHtml(/** @type {import('../types/ui-hud.js').RolePick} */ p) {
  const status = p.chosen ? lineFor('role.ui.chosen')
    : p.held ? lineFor('role.ui.switch')
      : p.quest && !p.lock ? questStatus(p.quest)
        : p.lock?.kind === 'rank' ? lineFor('role.ui.openWhen', rankWord(RANK_KEYS.warrior), p.lock.name)
          : !p.lock ? lineFor('role.ui.pick')
      : p.lock.kind === 'walks' ? lineFor('role.ui.walks', p.lock.toGo)
        : p.lock.kind === 'home' ? lineFor('role.ui.needHome') : p.lock.kind === 'before' ? lineFor('role.ui.needDeputy', rankWord(RANK_KEYS.deputy)) : p.lock.kind === 'story' ? lineFor('role.ui.needStory') : lineFor('role.ui.needPair', lineFor('menu.myCats'));
  const attrs = p.lock ? ' aria-disabled="true"' : ` data-role-${p.held ? 'on' : p.quest ? 'quest' : 'pick'}="${escapeHtml(p.id)}"`;
  return `<button type="button" class="role-pick${p.chosen ? ' chosen' : ''}${p.lock ? ' locked' : ''}"${attrs}${p.chosen ? ' aria-pressed="true"' : ''}>`
    + `<b>${escapeHtml(cap(p.word))}</b><small>${escapeHtml(status)}</small></button>`;
}

function namesHtml(/** @type {import('../types/ui-hud.js').RoleCardModel} */ m) {
  if (!m.names || !m.names.list.length) return '';
  const chips = m.names.list.map((c) => `<button type="button" class="role-name${c.chosen ? ' chosen' : ''}" data-role-stem="${c.stem}"${c.chosen ? ' aria-pressed="true"' : ''}>${escapeHtml(c.text)}</button>`).join('');
  return `<h3>${escapeHtml(lineFor('role.ui.names'))}</h3><p class="role-hint">${escapeHtml(lineFor('role.ui.namesHint'))}</p>
    <div class="role-names">${chips}</div>
    <div class="role-names-more"><button type="button" class="role-name${m.names.keepChosen ? ' chosen' : ''}" data-role-keep="1"${m.names.keepChosen ? ' aria-pressed="true"' : ''}>${escapeHtml(lineFor('role.ui.keepName'))}</button>`
    + `${m.names.more ? `<button type="button" class="role-name" data-role-more="1">${escapeHtml(lineFor('role.ui.moreNames'))}</button>` : ''}</div>`;
}

const nextLine = (/** @type {import('../types/ui-hud.js').RoleCardModel} */ m) => {
  if (!m.next) return lineFor(m.picks.length ? 'role.ui.grown' : 'role.ui.grownReady');
  return m.next.deed ? lineFor(`role.ui.deed.${m.next.deed}`, m.next.word) : lineFor('role.ui.next', m.next.word, m.next.toGo);
};

// The special roles and the name list (a made cat only).
function picksHtml(/** @type {import('../types/ui-hud.js').RoleCardModel} */ m) {
  if (!m.picks.length) return '';
  return `<h3>${escapeHtml(lineFor('role.ui.picks'))}</h3><p class="role-hint">${escapeHtml(lineFor('role.ui.pickHint'))}</p>
    <div class="role-picks">${m.picks.map(pickHtml).join('')}</div>
    ${m.hasPick ? `<button type="button" class="role-back" data-role-back="1">${escapeHtml(lineFor('role.ui.back', m.earnedWord))}</button>` : ''}
    ${namesHtml(m)}`;
}

// The card's body (pure, escaped). `m` is roleCardModel's, or null for a cat with no role.
export function roleCardHtml(/** @type {import('../types/ui-hud.js').RoleCardModel | null} */ m) {
  if (!m) return '';
  return `<section class="role-card" aria-labelledby="role-title"><h2 id="role-title">🎖️ ${escapeHtml(lineFor('role.ui.title'))}</h2>
    <p class="role-now">${m.shown ? `<b>${escapeHtml(m.shown)}</b> · ` : ''}${escapeHtml(lineFor('role.ui.now', m.word))}</p>
    <p class="role-next">${escapeHtml(nextLine(m))}</p>
    ${picksHtml(m)}
  </section>`;
}

// The card for an earned step (1 apprentice, 2 warrior): { title, line, ok } as plain text (the
// home base sets it with textContent), or null when the step is not one.
/** @param {Partial<import('../types/save.js').State> | null | undefined} state @param {number} step */
export function stepCard(state, step) {
  const me = ownRole(state);
  if (!me || !Number.isInteger(step) || step < 1 || step >= STEPS.length) return null;
  return { title: cap(rankWord(STEPS[step])), line: lineFor('role.up.line', me.name || lineFor('role.up.yourCat')), ok: lineFor('role.up.ok') };
}

// A role for a cat (null: back to her rank): a role she holds is worn, one she may be offered now is earned and worn.
// -> true when it changed (and was saved).
/** @param {ReturnType<typeof import('../progression.js').createProgression>} progression @param {import('../types/save.js').State} state @param {string} catId @param {string | null} role */
export function setRole(progression, state, catId, role) {
  const rec = state.customCats.find((c) => c.id === catId);
  const offered = rec ? pickableRoles(roleFacts(state, catWalks(totalWalks(state.walks), sanitizeCatRole(rec.catRole)))) : [];
  return progression.savePlaceStory((s) => chooseRole(s, catId, role, offered));
}

// A tap inside the card. `api` = { progression, state, ui, render }; ui.page is the name list's page.
// true when it was one of the card's.
/** @param {{ target?: { closest?: (selectors: string) => Element | null } | null }} e @param {{ progression: ReturnType<typeof import('../progression.js').createProgression>, state: import('../types/save.js').State, ui: { page: number }, render: () => void, changed?: () => void }} api */
export function click(e, api) {
  const t = e.target?.closest?.('[data-role-pick],[data-role-on],[data-role-quest],[data-role-back],[data-role-stem],[data-role-keep],[data-role-more]');
  if (!t) return false;
  const m = roleCardModel(api.state, api.ui.page);
  if (!m) return true;
  const set = (/** @type {{ stem: number | null }} */ change) => { if (api.progression.setCatRole(m.catId, change)) api.changed?.(); api.render(); };
  const wear = (/** @type {string | null} */ on) => { if (setRole(api.progression, api.state, m.catId, on)) api.changed?.(); api.render(); };
  if (t.hasAttribute('data-role-quest')) { const role = t.getAttribute('data-role-quest'); if (api.progression.savePlaceStory((s) => startQuest(s, m.catId, /** @type {string} */ (role)))) api.changed?.(); api.render(); }
  else if (t.hasAttribute('data-role-on')) wear(t.getAttribute('data-role-on'));
  else if (t.hasAttribute('data-role-pick')) wear(t.getAttribute('data-role-pick'));
  else if (t.hasAttribute('data-role-back')) wear(null);
  else if (t.hasAttribute('data-role-stem')) set({ stem: Number(t.getAttribute('data-role-stem')) });
  else if (t.hasAttribute('data-role-keep')) set({ stem: null });
  else if (t.hasAttribute('data-role-more')) { api.ui.page += 1; api.render(); }
  return true;
}
