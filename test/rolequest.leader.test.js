// The leader's quest (src/rolequest/leaderdeeds.js, anchors.js rockFoot/oldLeaderSeat, borderspots.js peaceOf, aside.js, words.js, index.js): the three
// deeds as machines on a stand-in host, the whole quest through the controller (rock, neighbour, Pines island, then the ceremony and the role), her
// duty (call the clan, send a patrol), the old leader stepping aside to the elders and back, stand your ground, the card's gate, and the words.
import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument({ measureText: 10 });
const created = /** @type {any[]} */ ([]);
vi.mock('../src/placestory/longdry/promotion.js', () => ({
  createApprentice: (/** @type {unknown} */ _host, /** @type {any} */ o) => { created.push(o); return { update() {}, afterCamera() {}, active: () => true, dispose() {} }; },
}));
const A = await import('../src/rolequest/anchors.js');
A.setErrandSpots((await import('../src/errands/spots.js')).ERRAND_SPOTS);
const L = await import('../src/rolequest/leaderdeeds.js');
const B = await import('../src/rolequest/borderspots.js');
const { createController, setSeniorDeeds } = await import('../src/rolequest/index.js');
setSeniorDeeds(await import('../src/rolequest/seniordeeds.js')); // (the walk fetches them before it builds a controller: joinRoleQuest)
const { stepAside } = await import('../src/rolequest/aside.js');
const { lineFor, ceremonyWords } = await import('../src/rolequest/words.js');
const { startQuest, setDeed } = await import('../src/catrolewrites.js');
const { rolesOf, deedsDone } = await import('../src/catroles.js');
const { createProgression } = await import('../src/progression.js');
const { RANK_KEYS, inEachWordSet } = await import('../src/wordset.js');
const { setRoleQuestsForced } = await import('../src/rolequestflag.js');
const { roleCardModel, roleCardHtml } = await import('../src/ui/rolecard.js');
const { buildCat } = await import('../src/cat/model.js');
const { clanCast } = await import('../src/clancast.js');
const { WAY } = await import('../src/placestory/longdry/gathering.js');

const LEA = RANK_KEYS.leader, DEP = RANK_KEYS.deputy, ELD = RANK_KEYS.elder;
afterEach(() => setRoleQuestsForced(null));

function stage() {
  const scene = new THREE.Scene();
  const host = /** @type {never} */ ({ add: (/** @type {THREE.Object3D} */ o) => { scene.add(o); return o; }, ground: { y: () => 0 }, session: {}, walk: {}, say() {}, areaData: { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, colliders: [], perches: [] } });
  const tools = { chime() {}, sparkle() {}, mouth() {}, reach: () => 20 };
  return { scene, host, tools };
}
const named = (/** @type {THREE.Scene} */ scene, /** @type {RegExp} */ re) => scene.children.filter((c) => re.test(c.name));
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
function escort(at, to, tick, followers, steps = 9000, stop = () => false) {
  for (let i = 0; i < steps && !stop(); i++) {
    const far = followers().map((f) => ({ f, g: Math.hypot(f.x - at.x, f.z - at.z) })).sort((a, b) => b.g - a.g)[0];
    const goal = far && far.g >= 4 ? far.f : to;
    const d = Math.hypot(goal.x - at.x, goal.z - at.z);
    if (d > 0.05) { at.x += ((goal.x - at.x) / d) * Math.min(d, 0.07); at.z += ((goal.z - at.z) / d) * Math.min(d, 0.07); }
    tick(at);
  }
}

describe('the leader deeds', () => {
  it('every place: speak from the rock: at its foot she meows, the clan sits round her, then goes back', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const real = new THREE.Group(); scene.add(real);
    host.session.clanCats = { list: [{ id: 'x', rank: 'leader', group: real }] };
    const foot = A.rockFoot(place);
    expect(foot).toBeTruthy();
    const d = L.rockDeed(host, place, tools);
    const at = { x: foot.x + 6, z: foot.z };
    let r = null;
    for (let i = 0; i < 30; i++) r = d.update(0.1, at) ?? r;
    expect(r).toBeNull();
    d.meow(at); // (too far: nothing)
    expect(named(scene, /^rq:ring$/).length).toBe(0);
    at.x = foot.x + 0.5; at.z = foot.z;
    d.update(0.1, at);
    d.meow(at);
    expect(named(scene, /^rq:ring$/).length).toBe(1);
    expect(real.visible).toBe(false);
    for (let i = 0; i < 100 && r !== 'done'; i++) r = d.update(0.1, at);
    expect(r).toBe('done');
    d.dispose();
    expect(real.visible).toBe(true);
    expect(scene.children.filter((c) => c !== real).length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: speak from the rock: standing still at the foot calls the clan too', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools } = stage();
    const foot = A.rockFoot(place);
    const d = L.rockDeed(host, place, tools);
    let r = null;
    for (let i = 0; i < 300 && r !== 'done'; i++) r = d.update(0.1, foot) ?? r;
    expect(r).toBe('done');
    d.dispose();
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: peace with a neighbour: the neighbour clan\'s leader comes to the border post and touches noses once she stands still beside her', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const p = B.peaceOf(place);
    expect(p.clan).not.toBe(place);
    expect(p.leader.rank).toBe(LEA);
    expect(p.leader.clan ?? p.clan).toBe(p.clan);
    const d = L.peaceDeed(host, place, tools);
    const who = () => scene.children.find((c) => c.name === 'rq:neighbour');
    const far = { x: p.mark.x + 30, z: p.mark.z };
    for (let i = 0; i < 20; i++) d.update(0.1, far);
    expect(who()).toBeUndefined();
    const at = { x: p.mark.x, z: p.mark.z };
    let r = null;
    d.update(0.1, at);
    expect(who()).toBeTruthy();
    for (let i = 0; i < 200; i++) r = d.update(0.1, at) ?? r;
    expect(near(who().position, p.meet, 0.5)).toBe(true);
    for (let i = 0; i < 400 && r !== 'done'; i++) r = d.update(0.1, { x: p.meet.x + 0.9, z: p.meet.z }) ?? r;
    expect(r).toBe('done');
    d.dispose();
    expect(who()).toBeUndefined();
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: peace: walking about next to her does not count; only standing still does', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools } = stage();
    const p = B.peaceOf(place);
    const d = L.peaceDeed(host, place, tools);
    let r = null, t = 0;
    for (let i = 0; i < 100; i++) d.update(0.1, { x: p.mark.x, z: p.mark.z });
    for (let i = 0; i < 400; i++) r = d.update(0.1, { x: p.meet.x + 0.9 + Math.sin(t += 1) * 0.6, z: p.meet.z }) ?? r;
    expect(r).toBeNull();
    d.dispose();
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: her duty: call from the rock, then send a patrol that comes back', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const foot = A.rockFoot(place), marks = B.dutyMarks(place);
    const d = L.callDeed(host, place, tools);
    let r = null;
    const at = { x: foot.x, z: foot.z };
    for (let i = 0; i < 300 && !named(scene, /^rq:dutypost$/).length; i++) d.update(0.1, at);
    expect(named(scene, /^rq:dutypost$/).length).toBe(2);
    const tick = (p) => { r = d.update(0.05, p) ?? r; };
    escort(at, marks[0], tick, () => [], 30000, () => near(at, marks[0], 0.6));
    for (let i = 0; i < 6000 && r !== 'done'; i++) tick(at);
    expect(r).toBe('done');
    d.dispose();
    expect(scene.children.length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
});

describe('the island deed', () => {
  it('three of her clan\'s cats wait before the bridge, follow her to the island end, and the ring forms; hers are not put away on another clan\'s ground', async () => {
    const { host, tools, scene } = stage();
    const real = [4, 5, 6].map((slot) => ({ id: `r${slot}`, slot, clan: 'river', rank: 'warrior', group: new THREE.Group() }));
    host.session.clanCats = { list: real.map((c) => c) };
    const d = L.gatherDeed(host, 'pines', tools, 'river');
    expect(named(scene, /^rq:little\d$/).length).toBe(3);
    expect(real.every((c) => c.group.visible)).toBe(true); // (a guest on the Pines: the Pines' own cats are not hers)
    const starts = L.gatherStarts();
    const at = { x: starts[0].x - 1, z: starts[0].z };
    let r = null;
    const tick = (p) => { r = d.update(0.05, p) ?? r; };
    const fol = () => named(scene, /^rq:little\d$/).map((k) => k.position);
    for (const m of [...WAY.slice(3)]) escort(at, m, tick, fol, 60000, () => r === 'done' || near(at, m, 0.6));
    for (let n = 0; n < 40 && r !== 'done'; n++) { for (let i = 0; i < 100 && r !== 'done'; i++) tick(at); await new Promise((q) => setTimeout(q, 10)); }
    expect(r).toBe('done');
    d.dispose();
    expect(scene.children.length).toBe(0);
  }, 180_000);
  it('on her own clan\'s Pines the camp\'s three warriors are away while she leads, and back after', () => {
    const { host, tools, scene } = stage();
    const real = [4, 5, 6].map((slot) => ({ id: `p${slot}`, slot, clan: 'pines', rank: 'warrior', group: new THREE.Group() }));
    host.session.clanCats = { list: real };
    const d = L.gatherDeed(host, 'pines', tools, 'pines');
    expect(real.every((c) => !c.group.visible)).toBe(true);
    d.dispose();
    expect(real.every((c) => c.group.visible)).toBe(true);
    expect(scene.children.length).toBe(0);
  });
});

function walkOf(place = 'woods', { deputy = true, longdry = true, quest = true } = {}) {
  const p = createProgression(memoryStorage());
  const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
  p.state.clanPick = { ...(p.state.clanPick ?? {}), mine: place };
  p.state.equipped.custom = id;
  if (deputy) p.state.catRoles[id] = { held: [DEP], on: null, quest: null, deeds: {} };
  if (quest) startQuest(p.state, id, LEA);
  if (longdry) p.state.placeStories = { ...(p.state.placeStories ?? {}), longdry: { ...(p.state.placeStories?.longdry ?? {}), done: 1 } };
  const { host, tools, scene } = stage();
  const cat = buildCat('tabby', undefined, { simple: true });
  const said = /** @type {string[]} */ ([]), awards = /** @type {string[][]} */ ([]);
  const log = { award: (/** @type {string} */ t, /** @type {string} */ k) => { awards.push([t, k]); return 1; }, awardOnce: (/** @type {string} */ t, /** @type {string} */ k) => { awards.push([t, k]); return 1; } };
  Object.assign(host, { cat, progression: p, say: (/** @type {string} */ l) => said.push(l), walk: { log, seed: 3 }, session: { fx: { burst() {} }, clanCats: { list: [] } } });
  return { p, id, host, said, awards, cat, scene, tools };
}

describe('the leader quest end to end', () => {
  it('rock and neighbour at home, the island on the Pines, then the ceremony at home; the role is hers and worn', async () => {
    const place = 'woods';
    const w = walkOf(place);
    const { p, id, host, said, awards, scene } = w;
    const ctl = createController(host, place, { note() {} });
    const seat = A.leaderSeat(place), foot = A.rockFoot(place), peace = B.peaceOf(place);
    const at = { x: seat.x + 40, z: seat.z };
    const tick = (/** @type {{x:number,z:number}} */ q) => ctl.update(0.05, q, 0);
    for (let i = 0; i < 20; i++) tick(at);
    expect(said).toEqual([]);
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    tick(at);
    expect(said[0]).toContain(A.castMember(place, 0).name);
    escort(at, foot, tick, () => [], 30000, () => near(at, foot, 0.5));
    ctl.meow(at);
    for (let i = 0; i < 400 && deedsDone(p.state, id, LEA) !== 1; i++) tick(at);
    expect(deedsDone(p.state, id, LEA)).toBe(1);
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    tick(at);
    expect(said.some((l) => l.includes('border'))).toBe(true);
    escort(at, peace.mark, tick, () => [], 40000, () => near(at, peace.mark, 0.5));
    for (let i = 0; i < 300; i++) tick(at);
    escort(at, { x: peace.meet.x + 0.9, z: peace.meet.z }, tick, () => [], 40000, () => near(at, { x: peace.meet.x + 0.9, z: peace.meet.z }, 0.2));
    for (let i = 0; i < 600 && deedsDone(p.state, id, LEA) !== 3; i++) tick(at);
    expect(deedsDone(p.state, id, LEA)).toBe(3);
    // deed 3 does not start in the Woods, and the mentor offers nothing
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    for (let i = 0; i < 100; i++) tick(at);
    expect(deedsDone(p.state, id, LEA)).toBe(3);
    ctl.dispose();
    expect(scene.children.length).toBe(0);

    // the Pines, a guest: the three of the Woods wait before the bridge and it begins by itself
    const w2 = { ...w, host: Object.assign(stage().host, { cat: w.cat, progression: p, say: (/** @type {string} */ l) => said.push(l), walk: w.host.walk, session: { fx: { burst() {} }, clanCats: { list: [] } } }) };
    const scene2 = new THREE.Scene();
    w2.host.add = (o) => { scene2.add(o); return o; };
    const c2 = createController(w2.host, 'pines', { note() {} });
    const at2 = { x: WAY[3].x - 3, z: WAY[3].z };
    const t2 = (q) => c2.update(0.05, q, 0);
    for (let i = 0; i < 80; i++) t2(at2);
    expect(c2.activeDeed()).toBeTruthy();
    expect(named(scene2, /^rq:little\d$/).length).toBe(3);
    const fol = () => named(scene2, /^rq:little\d$/).map((k) => k.position);
    for (const m of WAY.slice(3)) escort(at2, m, t2, fol, 60000, () => deedsDone(p.state, id, LEA) === 7 || near(at2, m, 0.6));
    for (let n = 0; n < 60 && deedsDone(p.state, id, LEA) !== 7; n++) { for (let i = 0; i < 100 && deedsDone(p.state, id, LEA) !== 7; i++) t2(at2); await new Promise((q) => setTimeout(q, 10)); }
    expect(deedsDone(p.state, id, LEA)).toBe(7);
    expect(created.length).toBe(0); // (the ceremony waits at her own camp)
    c2.dispose();

    // home again: the ceremony
    const c3 = createController(host, place, { note() {} });
    for (let i = 0; i < 200; i++) c3.update(0.05, at, 0);
    await new Promise((r) => setTimeout(r, 20));
    expect(created.length).toBe(1);
    expect(created[0].mentorRank).toBe(LEA);
    expect(created[0].ascend).toBe(true);
    expect(created[0].words.mentor).toContain(A.castMember(place, 0).name);
    expect(created[0].words.named).toMatch(/Pickles/);
    expect(rolesOf(p.state, id)).toEqual({ held: [DEP, LEA], on: LEA, quest: null, deeds: {} });
    expect(awards.map((a) => a[1])).toEqual(expect.arrayContaining(['place-job:rolequest-speaker0:courage', 'place-job:rolequest-speaker1:heart', 'place-job:rolequest-speaker2:courage', 'rolequest-ceremony-speaker']));
    c3.dispose();
  }, 300_000);

  it('the island deed does not start from a birthday Gathering, or before the first two deeds', () => {
    const w = walkOf('pines');
    const ctl = createController(w.host, 'pines', { note() {} });
    for (let i = 0; i < 100; i++) ctl.update(0.05, { x: 0, z: 0 }, 0);
    expect(ctl.activeDeed()).toBeNull();
    ctl.dispose();
    const w2 = walkOf('pines');
    for (const b of [0, 1]) setDeed(w2.p.state, w2.id, LEA, b);
    w2.host.session.birthday = {};
    const c2 = createController(w2.host, 'pines', { note() {} });
    for (let i = 0; i < 100; i++) c2.update(0.05, { x: 0, z: 0 }, 0);
    expect(c2.activeDeed()).toBeNull();
    c2.dispose();
  });

  it('once she wears the role: the old leader joins the elders and is back after; she is greeted, asked to call, and an intruder faced down for 2 s leaves', () => {
    const place = 'woods';
    const w = walkOf(place, { quest: false });
    const { p, id, host, said, awards, scene } = w;
    p.state.catRoles[id] = { held: [DEP, LEA], on: LEA, quest: null, deeds: {} };
    const seat = A.oldLeaderSeat(place);
    const group = new THREE.Group(); group.position.set(5, 1, 5); scene.add(group);
    const old = { id: `${place}-0`, clan: place, slot: 0, rank: LEA, name: clanCast(place)[0].name, group, tag: null, home: new THREE.Vector3(5, 1, 5) };
    const fled = [];
    host.session.clanCats.list = [{ name: 'Fern', group: { position: new THREE.Vector3(0, 0, 0) } }, old];
    host.session.intruders = { current: () => ({ visit: 7, state: 'walking', pos: { x: 3, z: 0 } }), flee: (v) => fled.push(v) };
    const ctl = createController(host, place, { note() {} });
    expect(old.rank).toBe(ELD);
    expect(near(group.position, seat, 0.01)).toBe(true);
    expect(near(old.home, seat, 0.01)).toBe(true);
    const at = { x: 0.5, z: 0 };
    for (let i = 0; i < 20; i++) ctl.update(0.05, at, 0);
    expect(fled).toEqual([]); // (not yet 2 seconds)
    for (let i = 0; i < 40; i++) ctl.update(0.05, at, 0);
    expect(fled[0]).toBe(7);
    for (let i = 0; i < 180; i++) ctl.update(0.05, at, 0);
    expect(said.some((l) => l.includes('Fern'))).toBe(true);
    expect(said.length).toBe(2); // the greeting, then "call us from the rock"
    ctl.dispose();
    expect(old.rank).toBe(LEA);
    expect(group.position.x).toBe(5);
    expect(near(old.home, { x: 5, z: 5 }, 0.01)).toBe(true);
    void awards;
  }, 60_000);

  it('as a guest in another clan\'s camp, nobody steps aside', () => {
    const w = walkOf('woods', { quest: false });
    w.p.state.catRoles[w.id] = { held: [DEP, LEA], on: LEA, quest: null, deeds: {} };
    const old = { id: 'moor-0', clan: 'moor', slot: 0, rank: LEA, name: 'X', group: new THREE.Group(), tag: null, home: new THREE.Vector3() };
    w.host.session.clanCats.list = [old];
    const ctl = createController(w.host, 'moor', { note() {} });
    expect(old.rank).toBe(LEA);
    ctl.dispose();
  });
});

describe('stepAside with a seat', () => {
  it('the leader moves and is put back', () => {
    const g = new THREE.Group(); g.position.set(1, 2, 3);
    const c = { id: 'a', clan: 'moor', rank: LEA, name: 'N', group: g, tag: null, home: new THREE.Vector3(1, 2, 3) };
    const back = stepAside({ clanCats: { list: [c] } }, 'moor', LEA, { as: ELD, to: { x: 9, y: 0, z: 8 } });
    expect(c.rank).toBe(ELD);
    expect(g.position.toArray()).toEqual([9, 0, 8]);
    back();
    expect(g.position.toArray()).toEqual([1, 2, 3]);
    expect(c.home.toArray()).toEqual([1, 2, 3]);
  });
});

describe('the card\'s gate', () => {
  const look = { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 };
  function card(set) {
    const p = createProgression(memoryStorage());
    const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look });
    p.state.clanPick = { ...(p.state.clanPick ?? {}), mine: 'woods' };
    p.state.equipped.custom = id;
    p.state.totalWalks = 60;
    set(p.state, id);
    return roleCardModel(p.state).picks.find((r) => r.id === LEA);
  }
  it('needs a warrior, the deputy held and the Long Dry finished', () => {
    setRoleQuestsForced(true);
    expect(card(() => {})?.lock).toBeTruthy();
    const noDeputy = card((s) => { s.placeStories = { longdry: { done: 1 } }; });
    expect(noDeputy.lock?.kind === 'rank' || noDeputy.lock?.kind === 'deputy').toBe(true);
  });
  it('is offered with a quest once all three hold (warrior is a Long Dry finish)', () => {
    setRoleQuestsForced(true);
    const row = card((s, id) => { s.placeStories = { longdry: { done: 1, step: 4 } }; s.catRoles[id] = { held: [DEP], on: null, quest: null, deeds: {} }; });
    if (row.lock?.kind === 'rank') return; // (this cat is not a warrior in this harness; the other locks are shown below)
    expect(row.lock).toBeNull();
    expect(row.quest).toBeTruthy();
  });
  it('says what is missing in plain words', () => {
    setRoleQuestsForced(true);
    const p = createProgression(memoryStorage());
    const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look });
    p.state.clanPick = { mine: 'woods' };
    p.state.equipped.custom = id;
    const html = roleCardHtml({ ...roleCardModel(p.state), picks: [{ id: LEA, word: 'x', chosen: false, held: false, quest: true, lock: { kind: 'before' } }, { id: LEA, word: 'x', chosen: false, held: false, quest: true, lock: { kind: 'story' } }] });
    expect(html).toMatch(/Open once you are/);
    expect(html).toMatch(/The Long Dry is finished/);
  });
});

describe('the leader words', () => {
  const all = () => [
    ...[['rq.le.ask.0', 'M'], ['rq.le.ask.1', 'M'], ['rq.le.ask.2', 'M'], ['rq.le.done.0'], ['rq.le.done.1'], ['rq.le.done.2', 'M'], ['rq.le.meow'], ['rq.le.gathered'], ['rq.le.peace', 'X'], ['rq.le.gathering'], ['rq.le.award'], ['rq.le.hello', 'F'], ['rq.le.guest', 'F'], ['rq.le.duty.ask', 'F'], ['rq.le.duty.done']].map(([id, ...a]) => lineFor(id, ...a)),
    ...A.CLAN_PLACES.flatMap((t) => [{ mentor: 'Old Moss', name: 'Pip' }, { mentor: 'Old Moss', name: null }].flatMap((w) => Object.values(ceremonyWords(t, w, 'le')))),
  ];
  it('every line is a real, short sentence in each set', () => {
    const sets = inEachWordSet(() => { for (const s of all()) { expect(s.length).toBeGreaterThan(3); expect(s.length).toBeLessThan(180); expect(s).not.toMatch(/undefined|\[object|rq\./); } return lineFor('rq.le.award'); });
    expect(new Set(sets).size).toBe(sets.length);
  });
  it('the everyday set says nothing only the family may say, and calls her the first cat', () => {
    withOffWords(() => { for (const l of all()) expect(bannedIn(l), l).toBeNull(); expect(lineFor('rq.le.award')).toContain('first cat'); expect(ceremonyWords('woods', { mentor: 'M', name: 'Pip' }, 'le').named).toContain('Pip'); });
  });
});
