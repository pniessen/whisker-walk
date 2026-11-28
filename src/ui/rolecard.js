// "My role" (milestone 2 of "choose your cat's role"): the card in the Menu that shows what
// her made cat is now, what the next step needs, and the special roles she may pick; the name
// list for a name ending; and the card that greets each earned step. A lazy module: the home
// base loads it when the card (or a step card) is first wanted, so none of it is start-up.
//
// Pure model + pure escaped HTML + one click handler. It reads the save through customcats.js
// and writes it only through progression.setCatRole / markRoleSeen, which never touch walks,
// paws or goals. Every role word comes from rankWord(id) (the set in use says it), every other
// word from rolelines.js, so the family's words and the everyday words both work.
import { escapeHtml } from '../escapehtml.js';
import { ownRecord, ownRole, roleFacts } from '../customcats.js';
import { PICK_ROLES, ROLE_RULES, STEPS, earnedRank, nextStep, walksToGo, shownName, effectiveRole } from '../catrole.js';
import { rankShown, rankWord, wordRule, words } from '../wordset.js';
// phrase() under another name: these ids are added by rolelines.js (a lazy module), so the scan that wants every
// phrase( id in the start-up table (test/clanphrases.test.js) does not apply; test/catrole2.test.js checks each one.
import { phrase as lineFor } from '../clanphrases.js';
import { seedFromCode } from '../rng.js';
import '../rolelines.js'; // registers the card's lines

export const ROLE_PAGE = 6; // names on a page of the list
const cap = (w) => (typeof w === 'string' && w ? w[0].toUpperCase() + w.slice(1) : '');

// Why a special role is not open yet, in the order she can fix it: walks, a home group, a friend.
function lockOf(id, facts) {
  const rule = ROLE_RULES.picks[id];
  const toGo = walksToGo(id, facts.walks);
  if (toGo > 0) return { kind: 'walks', toGo };
  if (rule.homeGroup && !facts.homeGroup) return { kind: 'home' };
  if (rule.adopted && !facts.adopted) return { kind: 'pair' };
  return null;
}

// The names a stem can give her cat now (position in the closed list, with the name it makes
// for her role): the list rotated by her cat's id so each cat starts somewhere of her own, a
// page at a time, her current one first. Empty in a set whose cats keep their own names.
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

// The card's facts for the save, or null when she is walking a ready-made cat (no role).
export function roleCardModel(state, page = 0) {
  const rec = ownRecord(state);
  if (!rec) return null;
  const { cat, stored, walks } = rec;
  const facts = roleFacts(state, walks);
  const role = effectiveRole(stored, walks);
  const earned = earnedRank(walks);
  const nx = nextStep(walks);
  return {
    catId: cat.id,
    name: cat.name,
    shown: shownName(cat.name, role, stored.stem),
    role,
    word: rankWord(role),
    earnedWord: rankWord(earned),
    next: nx ? { word: rankWord(nx.role), toGo: nx.toGo } : null,
    picks: PICK_ROLES.filter((id) => rankShown(id) === id).map((id) => {
      const lock = lockOf(id, facts);
      return { id, word: rankWord(id), chosen: role === id, lock };
    }),
    hasPick: stored.pick !== null && rankShown(stored.pick) === stored.pick,
    names: stemNames(cat.id, role, cat.name, stored, page),
  };
}

function pickHtml(p) {
  const status = p.chosen ? lineFor('role.ui.chosen')
    : !p.lock ? lineFor('role.ui.pick')
      : p.lock.kind === 'walks' ? lineFor('role.ui.walks', p.lock.toGo)
        : p.lock.kind === 'home' ? lineFor('role.ui.needHome') : lineFor('role.ui.needPair', lineFor('menu.myCats'));
  const attrs = p.lock ? ' aria-disabled="true"' : ` data-role-pick="${escapeHtml(p.id)}"`;
  return `<button type="button" class="role-pick${p.chosen ? ' chosen' : ''}${p.lock ? ' locked' : ''}"${attrs}${p.chosen ? ' aria-pressed="true"' : ''}>`
    + `<b>${escapeHtml(cap(p.word))}</b><small>${escapeHtml(status)}</small></button>`;
}

function namesHtml(m) {
  if (!m.names || !m.names.list.length) return '';
  const chips = m.names.list.map((c) => `<button type="button" class="role-name${c.chosen ? ' chosen' : ''}" data-role-stem="${c.stem}"${c.chosen ? ' aria-pressed="true"' : ''}>${escapeHtml(c.text)}</button>`).join('');
  return `<h3>${escapeHtml(lineFor('role.ui.names'))}</h3><p class="role-hint">${escapeHtml(lineFor('role.ui.namesHint'))}</p>
    <div class="role-names">${chips}</div>
    <div class="role-names-more"><button type="button" class="role-name${m.names.keepChosen ? ' chosen' : ''}" data-role-keep="1"${m.names.keepChosen ? ' aria-pressed="true"' : ''}>${escapeHtml(lineFor('role.ui.keepName'))}</button>`
    + `${m.names.more ? `<button type="button" class="role-name" data-role-more="1">${escapeHtml(lineFor('role.ui.moreNames'))}</button>` : ''}</div>`;
}

// The card's body (pure, escaped). `m` is roleCardModel's, or null for a ready-made cat.
export function roleCardHtml(m) {
  if (!m) return '';
  const next = m.next ? lineFor('role.ui.next', m.next.word, m.next.toGo) : lineFor('role.ui.grown');
  return `<section class="role-card" aria-labelledby="role-title"><h2 id="role-title">🎖️ ${escapeHtml(lineFor('role.ui.title'))}</h2>
    <p class="role-now"><b>${escapeHtml(m.shown)}</b> · ${escapeHtml(lineFor('role.ui.now', m.word))}</p>
    <p class="role-next">${escapeHtml(next)}</p>
    <h3>${escapeHtml(lineFor('role.ui.picks'))}</h3><p class="role-hint">${escapeHtml(lineFor('role.ui.pickHint'))}</p>
    <div class="role-picks">${m.picks.map(pickHtml).join('')}</div>
    ${m.hasPick ? `<button type="button" class="role-back" data-role-back="1">${escapeHtml(lineFor('role.ui.back', m.earnedWord))}</button>` : ''}
    ${namesHtml(m)}
  </section>`;
}

// The card for an earned step (1 apprentice, 2 warrior): { title, line, ok } as plain text (the
// home base sets it with textContent), or null when the step is not one.
export function stepCard(state, step) {
  const me = ownRole(state);
  if (!me || !Number.isInteger(step) || step < 1 || step >= STEPS.length) return null;
  return { title: cap(rankWord(STEPS[step])), line: lineFor('role.up.line', me.name), ok: lineFor('role.up.ok') };
}

// A tap inside the card. `api` = { progression, state, ui, render }; ui.page is the name list's page.
// true when it was one of the card's.
export function click(e, api) {
  const t = e.target?.closest?.('[data-role-pick],[data-role-back],[data-role-stem],[data-role-keep],[data-role-more]');
  if (!t) return false;
  const m = roleCardModel(api.state, api.ui.page);
  if (!m) return true;
  const set = (change) => { if (api.progression.setCatRole(m.catId, change)) api.changed?.(); api.render(); };
  if (t.hasAttribute('data-role-pick')) set({ pick: t.getAttribute('data-role-pick') });
  else if (t.hasAttribute('data-role-back')) set({ pick: null });
  else if (t.hasAttribute('data-role-stem')) set({ stem: Number(t.getAttribute('data-role-stem')) });
  else if (t.hasAttribute('data-role-keep')) set({ stem: null });
  else if (t.hasAttribute('data-role-more')) { api.ui.page += 1; api.render(); }
  return true;
}
