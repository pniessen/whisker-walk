// Choose your cat's role, milestone 2: the My role card, the step cards, the name list, the tag's
// group, the role goal row, the clan cats' lines and the partner's role on the wire.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { nextStep, stepDue, walkStep, ROLE_GOAL, SAY_ROLES, shownName, PICK_ROLES } from '../src/catrole.js';
import { setLongDryForced } from '../src/longdryflag.js';
import { setRoleQuestsForced } from '../src/rolequestflag.js';
import { earnRole } from '../src/catrolewrites.js';
import { ownRoleStep, ownPickable, roleField, ownRole } from '../src/customcats.js';
import { createProgression, sanitizeSave } from '../src/progression.js';
import { rankWord, wordRule } from '../src/wordset.js';
import { phrase } from '../src/clanphrases.js';
import { ROLE_UI } from '../src/rolelines.js';
import { roleCardModel, roleCardHtml, stepCard, stemNames, click, setRole, ROLE_PAGE } from '../src/ui/rolecard.js';
import { attachOwnTag, ownTagSub } from '../src/game/owntag.js';
import { createGoals, goalRows } from '../src/goals.js';
import { roleGoalFor, attachRoleGoal, clanCatSays, hasRoleWalk } from '../src/game/rolewalk.js';
import { createRemoteCats } from '../src/remotecats.js';
import { memoryStorage } from './helpers/storage.js';
import { withOffWords, bannedIn, offWords } from './helpers/offwords.js';
import { DEFAULT_LOOK } from '../src/customcats.js';
import * as on from '../src/clanwords.js';

const LOOK = DEFAULT_LOOK;
// This file is the walk-count rule, in force while the Long Dry is off; rank by deeds is test/catranks.test.js.
beforeEach(() => setLongDryForced(false));
afterEach(() => setLongDryForced(null));
const made = (walks = 0, over = {}) => {
  const p = createProgression(memoryStorage());
  const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: LOOK });
  p.state.equipped.custom = id;
  p.state.walks.park = walks;
  Object.assign(p.state, over);
  return { p, id };
};
const withDoc = (fn) => {
  const prev = globalThis.document;
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({ font: '' }, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } }) }) };
  try { return fn(); } finally { if (prev === undefined) delete globalThis.document; else globalThis.document = prev; }
};

describe('the next step and the cards', () => {
  it('nextStep counts the walks left and ends at the warrior', () => {
    expect(nextStep(0)).toEqual({ role: 'apprentice', toGo: 3 });
    expect(nextStep(2)).toEqual({ role: 'apprentice', toGo: 1 });
    expect(nextStep(3)).toEqual({ role: 'warrior', toGo: 7 });
    expect(nextStep(10)).toBeNull();
    expect(nextStep(NaN)).toEqual({ role: 'apprentice', toGo: 3 });
  });
  it('stepDue: the highest earned step above the one seen, once', () => {
    expect(stepDue({ born: 0, pick: null, stem: null, seen: 0 }, walkStep(2))).toBe(0);
    expect(stepDue({ born: 0, pick: null, stem: null, seen: 0 }, walkStep(3))).toBe(1);
    expect(stepDue({ born: 0, pick: null, stem: null, seen: 1 }, walkStep(3))).toBe(0);
    expect(stepDue({ born: 0, pick: null, stem: null, seen: 1 }, walkStep(10))).toBe(2);
    expect(stepDue(undefined, walkStep(200))).toBe(2); // a veteran sees one card for the step she is on
    expect(stepDue({ born: 0, pick: null, stem: null, seen: 2 }, walkStep(200))).toBe(0);
  });
  it('markRoleSeen records the step once, never lowers it, and ignores junk', () => {
    const { p, id } = made(10);
    expect(ownRoleStep(p.state)).toEqual({ id, step: 2 });
    expect(p.markRoleSeen(id, 2)).toBe(true);
    expect(ownRoleStep(p.state)).toBeNull();
    expect(p.markRoleSeen(id, 1)).toBe(false);
    expect(p.markRoleSeen(id, 7)).toBe(false);
    expect(p.markRoleSeen('nope', 1)).toBe(false);
    expect(p.state.customCats[0].catRole.seen).toBe(2);
    expect(sanitizeSave(JSON.parse(JSON.stringify(p.state))).customCats[0].catRole.seen).toBe(2);
  });
  it('a ready-made cat has no step card and no picks', () => {
    const p = createProgression(memoryStorage());
    p.state.walks.park = 50;
    expect(ownRoleStep(p.state)).toBeNull();
    expect(ownPickable(p.state)).toEqual([]);
    expect(roleCardModel(p.state)).toBeNull();
    expect(roleCardHtml(null)).toBe('');
    expect(roleField(p.state)).toEqual({});
  });
  it('the step card names the new step and the cat, in either set', () => {
    const { p } = made(3);
    expect(stepCard(p.state, 1)).toEqual({ title: 'Apprentice', line: 'Pickles has grown a step!', ok: 'Yay!' });
    expect(stepCard(p.state, 0)).toBeNull();
    expect(stepCard(p.state, 3)).toBeNull();
    withOffWords(() => expect(stepCard(p.state, 2).title).toBe('Ranger'));
  });
});

describe('picking a role', () => {
  it('a pick needs its walks and its group facts; nothing else changes', () => {
    const { p, id } = made(19, { clanPick: { mine: 'woods', partner: null, partnerId: null } });
    expect(setRole(p, p.state, id, 'queen')).toBe(false); // one walk short
    p.state.walks.park = 20;
    const before = JSON.stringify({ w: p.state.walks, pts: p.state.points, g: p.state.golden });
    expect(setRole(p, p.state, id, 'queen')).toBe(true);
    expect(JSON.stringify({ w: p.state.walks, pts: p.state.points, g: p.state.golden })).toBe(before);
    expect(ownRole(p.state).role).toBe('queen');
    expect(setRole(p, p.state, id, 'leader')).toBe(false); // walks and home group, but no friend yet
    expect(setRole(p, p.state, id, 'warrior')).toBe(false); // not a pick
    expect(setRole(p, p.state, id, '__proto__')).toBe(false);
    expect(setRole(p, p.state, id, null)).toBe(true); // back to the earned step
    expect(ownRole(p.state).role).toBe('warrior');
    expect(p.state.customCats[0]).not.toHaveProperty('catRole'); // default again: the save is as it was
  });
  it('the deputy and the leader wait for a home group (and a friend)', () => {
    const { p, id } = made(40);
    expect(ownPickable(p.state)).toEqual(['medicine', 'queen', 'elder']);
    p.state.clanPick.mine = 'woods';
    expect(ownPickable(p.state)).toEqual(['medicine', 'queen', 'deputy', 'elder']);
    p.state.clan.adopted = true;
    expect(ownPickable(p.state)).toEqual([...PICK_ROLES]);
    expect(setRole(p, p.state, id, 'leader')).toBe(true);
  });
  it('a stored pick is kept even when the facts change later', () => {
    const { p, id } = made(40, { clanPick: { mine: 'woods', partner: null, partnerId: null } });
    expect(setRole(p, p.state, id, 'deputy')).toBe(true);
    p.state.clanPick.mine = null;
    expect(ownRole(p.state).role).toBe('deputy');
    expect(setRole(p, p.state, id, 'deputy')).toBe(false); // no change
  });
  it('with role quests on, no walk-count pick is taken for any of the five, and a held role still switches', () => {
    setRoleQuestsForced(true);
    try {
      const { p, id } = made(40, { clanPick: { mine: 'woods', partner: null, partnerId: null } });
      p.state.clan.adopted = true; // every walk and group fact holds: the walk count alone would offer all five
      expect(ownPickable(p.state)).toEqual([]);
      for (const role of PICK_ROLES) expect(setRole(p, p.state, id, role)).toBe(false);
      expect(ownRole(p.state).role).toBe('warrior');
      // a role she holds from a finished quest (earnRole is what the quest's ceremony writes): worn, taken off, worn again
      expect(earnRole(p.state, id, 'elder')).toBe(true);
      expect(ownRole(p.state).role).toBe('elder');
      expect(setRole(p, p.state, id, null)).toBe(true);
      expect(ownRole(p.state).role).toBe('warrior');
      expect(setRole(p, p.state, id, 'elder')).toBe(true);
      expect(ownRole(p.state).role).toBe('elder');
      expect(setRole(p, p.state, id, 'leader')).toBe(false); // not held, not offered
    } finally { setRoleQuestsForced(null); }
  });
  it('a stem is a position in the closed list; junk is refused', () => {
    const { p, id } = made(0);
    expect(p.setCatRole(id, { stem: 3 })).toBe(true);
    expect(ownRole(p.state).name).toBe(shownName('Pickles', 'kit', 3));
    for (const bad of [-1, 99, 1.5, '3', NaN, {}]) expect(p.setCatRole(id, { stem: bad })).toBe(false);
    expect(p.setCatRole(id, { stem: null })).toBe(true);
    expect(ownRole(p.state).name).toBe('Pickles');
    expect(p.setCatRole(id, null)).toBe(false);
    expect(p.setCatRole('mine9', { stem: 1 })).toBe(false);
  });
  it('the typed name is never touched by a stem', () => {
    const { p, id } = made(10);
    p.setCatRole(id, { stem: 2 });
    expect(p.state.customCats[0].name).toBe('Pickles');
  });
});

describe('the My role card', () => {
  it('shows the role now, the next step and the special roles with what each needs', () => {
    const { p } = made(1);
    const m = roleCardModel(p.state);
    expect(m.word).toBe(rankWord('kit'));
    expect(m.next).toEqual({ word: rankWord('apprentice'), toGo: 2 });
    expect(m.picks.map((x) => x.id)).toEqual([...PICK_ROLES]);
    expect(m.picks.every((x) => x.lock && x.lock.kind === 'walks')).toBe(true);
    const html = roleCardHtml(m);
    expect(html).toContain('Next step:');
    expect(html).toContain('2 more walks');
    expect(html).toContain('19 more walks'); // medicine and queen need 20 and she has 1
    expect(html).toContain('29 more walks'); // the elder and the leader need 30
  });
  it('open picks are buttons with a pick id; locked ones are not', () => {
    const { p } = made(30, { clanPick: { mine: 'woods', partner: null, partnerId: null } });
    const html = roleCardHtml(roleCardModel(p.state));
    for (const id of ['medicine', 'queen', 'deputy', 'elder']) expect(html).toContain(`data-role-pick="${id}"`);
    expect(html).not.toContain('data-role-pick="leader"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('Link up with a friend in');
    expect(html).toContain(phrase('role.ui.grown'));
  });
  it('an unlocked home group line uses each set\'s own word', () => {
    const { p } = made(30);
    expect(roleCardHtml(roleCardModel(p.state))).toContain(on.PHRASES['role.ui.needHome']);
    withOffWords(() => {
      expect(roleCardHtml(roleCardModel(p.state))).toContain('Choose a home group in Settings first');
    });
  });
  it('everyday: every role shows as itself, in its own words, no name list, no series word', () => {
    const { p } = made(40, { clanPick: { mine: 'woods', partner: null, partnerId: null } });
    withOffWords(() => {
      const m = roleCardModel(p.state);
      expect(m.picks.map((x) => x.id)).toEqual(['medicine', 'queen', 'deputy', 'elder', 'leader']);
      expect(m.picks.map((x) => x.word)).toEqual(['doc', 'kitten keeper', 'patrol lead', 'wise cat', 'first cat']);
      expect(m.names).toBeNull();
      const html = roleCardHtml(m);
      expect(bannedIn(html.replace(/<[^>]+>/g, ' '))).toBeNull();
      for (const f of Object.values(ROLE_UI)) {
        const text = typeof f === 'function' ? f('A', 3, 'B') : f;
        expect(bannedIn(String(text)), String(text)).toBeNull();
      }
    });
  });
  it('escapes a hostile cat name', () => {
    const { p } = made(0);
    p.state.customCats[0].name = '<img src=x onerror=1>';
    const html = roleCardHtml(roleCardModel(p.state));
    expect(html).not.toContain('<img');
  });
  it('taps: a pick, going back, a name, keeping her own, more names', () => {
    const { p, id } = made(30);
    let renders = 0; let changes = 0;
    const ui = { page: 0 };
    const tap = (attr, val = '') => {
      const el = { hasAttribute: (a) => a === attr, getAttribute: () => val };
      return click({ target: { closest: () => el } }, { progression: p, state: p.state, ui, render: () => { renders += 1; }, changed: () => { changes += 1; } });
    };
    expect(tap('data-role-pick', 'elder')).toBe(true);
    expect(ownRole(p.state).role).toBe('elder');
    expect(p.state.catRoles[id]).toEqual({ held: ['elder'], on: 'elder', quest: null, deeds: {} });
    expect(p.state.customCats[0].catRole?.pick ?? null).toBeNull(); // a pick writes held and on, never catRole.pick
    expect(changes).toBe(1);
    expect(tap('data-role-back')).toBe(true);
    expect(ownRole(p.state).role).toBe('warrior');
    expect(p.state.catRoles[id].held).toEqual(['elder']); // going back keeps what she earned
    expect(tap('data-role-on', 'elder')).toBe(true); // and the held role is a switch
    expect(ownRole(p.state).role).toBe('elder');
    expect(tap('data-role-back')).toBe(true);
    const first = stemNames(id, 'warrior', 'Pickles', { stem: null }).list[0];
    expect(tap('data-role-stem', String(first.stem))).toBe(true);
    expect(ownRole(p.state).name).toBe(first.text);
    expect(tap('data-role-keep')).toBe(true);
    expect(ownRole(p.state).name).toBe('Pickles');
    expect(tap('data-role-more')).toBe(true);
    expect(ui.page).toBe(1);
    expect(renders).toBe(7);
    expect(click({ target: { closest: () => null } }, { progression: p, state: p.state, ui, render() {} })).toBe(false);
  });
});

describe('the name list', () => {
  it('is a closed list of the game\'s own names, a page at a time, her cat\'s own start', () => {
    const a = stemNames('mine1', 'kit', 'Pickles', { stem: null });
    expect(a.list).toHaveLength(ROLE_PAGE);
    expect(a.more).toBe(true);
    const names = a.list.map((x) => x.text);
    expect(new Set(names).size).toBe(ROLE_PAGE);
    expect(names).not.toContain('Pickles');
    const b = stemNames('mine1', 'kit', 'Pickles', { stem: null }, 1);
    expect(b.list.map((x) => x.text)).not.toEqual(names);
    expect(stemNames('mine1', 'kit', 'Pickles', { stem: null }, -1).list.length).toBeGreaterThan(0); // wraps, never throws
    expect(stemNames('mine2', 'kit', 'Pickles', { stem: null }).list[0].stem).not.toBe(a.list[0].stem);
  });
  it('shows the chosen name first even when it is on another page', () => {
    const all = stemNames('mine1', 'kit', 'Pickles', { stem: null }, 0).list.concat(stemNames('mine1', 'kit', 'Pickles', { stem: null }, 1).list);
    const far = all[ROLE_PAGE + 1];
    const page0 = stemNames('mine1', 'kit', 'Pickles', { stem: far.stem }, 0);
    expect(page0.list[0]).toMatchObject({ stem: far.stem, chosen: true });
    expect(page0.list).toHaveLength(ROLE_PAGE);
    expect(page0.keepChosen).toBe(false);
  });
  it('is not offered where cats keep their own names', () => {
    withOffWords(() => {
      expect(wordRule('storedNames')).toBe(true);
      expect(stemNames('mine1', 'kit', 'Pickles', { stem: null })).toBeNull();
    });
  });
  it('never makes a published character\'s name', () => {
    const { PREFIXES, DENIED_NAMES } = on;
    for (const role of ['kit', 'apprentice', 'warrior', 'leader', 'elder']) {
      for (let s = 0; s < PREFIXES.length; s++) expect(DENIED_NAMES.has(shownName('Pickles', role, s))).toBe(false);
    }
  });
});

describe('the tag\'s second line', () => {
  const state = (over) => ({ edition: 'canon', walks: { park: 10 }, equipped: { cat: 'tabby', custom: 'mine1' }, customCats: [{ id: 'mine1', name: 'Pickles', personality: 'keenNose', look: LOOK }], clanPick: { mine: null }, clan: { word: 0, name: null, adopted: false }, ...over });
  it('the role word alone until she has a home group, then "<role> of <group>"', () => {
    expect(ownTagSub(state(), 'warrior')).toBe(rankWord('warrior'));
    const s = state({ clanPick: { mine: 'woods' } });
    expect(ownTagSub(s, 'warrior')).toBe(phrase('tag.rankOfGroup', rankWord('warrior'), phrase('group.name', on.HOMAGE_PREFIXES.woods)));
    withOffWords(() => expect(ownTagSub(s, 'warrior')).toBe(phrase('tag.rankOfGroup', rankWord('warrior'), phrase('group.name', offWords.HOMAGE_PREFIXES.woods))));
  });
  it('a leader\'s line names her own colony', () => {
    const s = state({ clanPick: { mine: 'woods' }, clan: { word: 2, name: null, adopted: true } });
    expect(ownTagSub(s, 'leader')).toContain(phrase('group.name', on.PREFIXES[2]));
    expect(ownTagSub(s, 'leader')).not.toContain(phrase('group.name', on.HOMAGE_PREFIXES.woods));
  });
  it('the real tag carries it', () => {
    withDoc(() => {
      const g = new THREE.Group();
      const tag = attachOwnTag(g, state({ clanPick: { mine: 'woods' } }));
      expect(tag.userData.sub).toContain(rankWord('warrior'));
      expect(tag.userData.sub).toContain(phrase('group.name', on.HOMAGE_PREFIXES.woods));
    });
  });
});

describe('the role goal row and the camp\'s lines', () => {
  const area = { collectibles: [1, 2, 3, 4], scenics: [1, 2, 3] };
  it('every role with lines has a goal on a type the game already counts', () => {
    const types = new Set(['collectible', 'scenic', 'friend']);
    for (const r of SAY_ROLES) { expect(types.has(ROLE_GOAL[r].type)).toBe(true); expect(hasRoleWalk(r)).toBe(true); }
    expect(hasRoleWalk('warrior')).toBe(false);
    expect(roleGoalFor('warrior', area)).toBeNull();
  });
  it('the row counts beside the three, pays on its own, and never touches the jackpot', () => {
    const g = createGoals(() => 0);
    expect(attachRoleGoal(g, 'leader', area)).toBe(true);
    expect(attachRoleGoal(g, 'leader', area)).toBe(false);
    expect(g.goals).toHaveLength(3);
    expect(goalRows(g)).toHaveLength(4);
    expect(goalRows(null)).toBeNull();
    let bonus = null; let jackpot = false;
    for (let i = 0; i < 3; i++) { const res = g.note('friend'); if (res.bonus) bonus = res.bonus; if (res.jackpot) jackpot = true; }
    expect(bonus.id).toBe('role-leader');
    expect(bonus.done).toBe(true);
    expect(g.note('friend').bonus).toBeUndefined(); // once
    // finishing the three alone is still the jackpot
    for (const goal of g.goals) for (let i = 0; i < goal.target; i++) { if (g.note(goal.type).jackpot) jackpot = true; }
    expect(jackpot).toBe(true);
  });
  it('an area that cannot finish it offers no row', () => {
    expect(roleGoalFor('kit', { collectibles: [1] })).toBeNull();
    expect(roleGoalFor('apprentice', { scenics: [], collectibles: [] })).toBeNull();
    expect(roleGoalFor('medicine', { goalTypes: ['photo'] })).toBeNull();
    expect(roleGoalFor('kit', area).text).toBe(phrase('role.goal.kit'));
    expect(attachRoleGoal(null, 'kit', area)).toBe(false);
  });
  it('the goal line uses the set\'s words', () => {
    expect(roleGoalFor('medicine', area).text).toBe('Find three herbs');
    withOffWords(() => expect(roleGoalFor('medicine', area).text).toBe('Find three plants'));
  });
  it('a clan cat says one line, the same for the same cat, none to a warrior', () => {
    const a = clanCatSays('queen', 'moss-1', 'Mossy');
    expect(a).toMatch(/^Mossy: /);
    expect(clanCatSays('queen', 'moss-1', 'Mossy')).toBe(a);
    expect(clanCatSays('warrior', 'moss-1', 'Mossy')).toBeNull();
    expect(clanCatSays('kit', undefined, 'Mossy')).toMatch(/^Mossy: /);
  });
});

describe('the partner\'s role on the wire', () => {
  const rooms = (state) => roleField(state);
  it('a made cat sends its role id; a ready-made cat and old builds send none', () => {
    const { p } = made(10);
    expect(rooms(p.state)).toEqual({ role: 'warrior' });
    expect(roleField({})).toEqual({});
  });
  const remote = (role) => withDoc(() => {
    const remotes = createRemoteCats(new THREE.Scene());
    const e = remotes.upsert({ playerId: 'p1', petName: 'Buddy', breed: 'tabby', accessories: {}, ...(role === undefined ? {} : { role }) });
    return { e, remotes, sub: e.tag?.userData?.sub, top: e.tag?.userData?.top };
  });
  it('the partner\'s tag shows her role word, the leader on top; unknown or absent shows the plain tag', () => {
    expect(remote('elder').sub).toBe(rankWord('elder'));
    expect(remote('leader').top).toBe(true);
    for (const bad of [undefined, null, 'chief', '__proto__', 7, {}]) {
      const r = remote(bad);
      expect(r.sub).toBeUndefined();
      expect(r.e.role).toBeNull();
    }
  });
  it('a changed role rebuilds the tag', () => {
    withDoc(() => {
      const remotes = createRemoteCats(new THREE.Scene());
      const base = { playerId: 'p1', petName: 'Buddy', breed: 'tabby', accessories: {} };
      const a = remotes.upsert({ ...base, role: 'kit' });
      expect(remotes.upsert({ ...base, role: 'kit' })).toBe(a);
      const b = remotes.upsert({ ...base, role: 'warrior' });
      expect(b).not.toBe(a);
      expect(b.tag.userData.sub).toBe(rankWord('warrior'));
    });
  });
  it('the everyday words show the neutral rank for the same id', () => {
    withOffWords(() => expect(remote('kit').sub).toBe('kitten'));
  });
});

describe('the card\'s switch between held roles', () => {
  const heldState = (p, id, roles) => { p.state.catRoles = { ...p.state.catRoles, [id]: roles }; };
  const html = (p) => roleCardHtml(roleCardModel(p.state));
  it('a made cat lists her held roles first as switches, then the roles still to pick', () => {
    const { p, id } = made(40, { clanPick: { mine: 'woods', partner: null, partnerId: null } });
    heldState(p, id, { held: ['queen', 'elder'], on: 'queen', quest: null, deeds: {} });
    const m = roleCardModel(p.state);
    expect(m.picks.map((x) => [x.id, x.held, x.chosen])).toEqual([['queen', true, true], ['elder', true, false], ['medicine', false, false], ['deputy', false, false], ['leader', false, false]]);
    expect(m.hasPick).toBe(true);
    const h = html(p);
    expect(h).toContain('data-role-on="elder"');
    expect(h).not.toContain('data-role-pick="elder"');
    expect(h).toContain('data-role-pick="medicine"');
    expect(h).toContain(phrase('role.ui.switch'));
    expect(h).toContain('data-role-back="1"');
  });
  it('switching writes only `on`; held, quest and deeds stay', () => {
    const { p, id } = made(40);
    heldState(p, id, { held: ['queen', 'elder'], on: 'queen', quest: 'medicine', deeds: { medicine: 3 } });
    expect(setRole(p, p.state, id, 'elder')).toBe(true);
    expect(p.state.catRoles[id]).toEqual({ held: ['queen', 'elder'], on: 'elder', quest: 'medicine', deeds: { medicine: 3 } });
    expect(ownRole(p.state).role).toBe('elder');
    expect(setRole(p, p.state, id, 'elder')).toBe(false); // no change, no write
    expect(setRole(p, p.state, id, 'leader')).toBe(false); // not held
    expect(setRole(p, p.state, id, null)).toBe(true);
    expect(ownRole(p.state).role).toBe('warrior');
  });
  it('a ready-made cat has the switch too', () => {
    setLongDryForced(true); // ranks come from deeds, so a ready-made cat has a card
    const p = createProgression(memoryStorage());
    p.state.equipped = { ...p.state.equipped, custom: null };
    p.state.catRoles = { [p.state.equipped.cat]: { held: ['medicine'], on: null, quest: null, deeds: {} } };
    p.state.catRanks = { [p.state.equipped.cat]: 2 };
    const m = roleCardModel(p.state);
    expect(m).not.toBeNull();
    expect(m.picks.map((x) => x.id)).toEqual(['medicine']);
    expect(roleCardHtml(m)).toContain('data-role-on="medicine"');
    expect(setRole(p, p.state, p.state.equipped.cat, 'medicine')).toBe(true);
    expect(roleCardModel(p.state).word).toBe(rankWord('medicine'));
  });
  it('in both word sets every held role has its own word', () => {
    const { p, id } = made(40);
    heldState(p, id, { held: ['queen', 'deputy'], on: 'deputy', quest: null, deeds: {} });
    withOffWords(() => {
      expect(roleCardModel(p.state).word).toBe('patrol lead');
      expect(html(p).toLowerCase()).toContain('kitten keeper');
      expect(bannedIn(html(p).replace(/<[^>]+>/g, ' '))).toBeNull();
    });
    expect(roleCardModel(p.state).word).toBe(rankWord('deputy'));
  });
  it('a hostile held id is never drawn into the page', () => {
    const { p, id } = made(40);
    heldState(p, id, { held: ['<img src=x>'], on: '<img src=x>', quest: null, deeds: {} });
    expect(html(p)).not.toContain('<img');
  });
});
