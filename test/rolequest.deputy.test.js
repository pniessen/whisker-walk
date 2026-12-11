// The deputy's quest (src/rolequest/deputydeeds.js, borderspots.js, aside.js, look.js, words.js, index.js): the three deeds as machines on a stand-in
// host, the whole quest end to end through the controller (three deeds, then the ceremony, then the role is hers), her duty (sending a patrol), her
// shoulder scar (only with a free scar place), the camp's own deputy stepping aside and back, her sharp patrol, the words in both sets, and that
// nothing of it shows without ?rolequests=1.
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
const D = await import('../src/rolequest/deputydeeds.js');
const B = await import('../src/rolequest/borderspots.js');
const { createController, setSeniorDeeds } = await import('../src/rolequest/index.js');
setSeniorDeeds(await import('../src/rolequest/seniordeeds.js')); // (the walk fetches them before it builds a controller: joinRoleQuest)
const { stepAside } = await import('../src/rolequest/aside.js');
const { deputyScar, deputyMarkFits } = await import('../src/rolequest/look.js');
const { lineFor, ceremonyWords } = await import('../src/rolequest/words.js');
const { startQuest, setDeed } = await import('../src/catrolewrites.js');
const { rolesOf, deedsDone } = await import('../src/catroles.js');
const { createProgression } = await import('../src/progression.js');
const { RANK_KEYS, inEachWordSet } = await import('../src/wordset.js');
const { setRoleQuestsForced } = await import('../src/rolequestflag.js');
const { roleCardModel } = await import('../src/ui/rolecard.js');
const { buildCat } = await import('../src/cat/model.js');
const { clanCast } = await import('../src/clancast.js');
const { routePoint } = await import('../src/intruders.js');

const DEP = RANK_KEYS.deputy;
afterEach(() => setRoleQuestsForced(null));

function stage() {
  const scene = new THREE.Scene();
  const noise = { chime: 0, sparkle: 0 };
  const host = /** @type {never} */ ({ add: (/** @type {THREE.Object3D} */ o) => { scene.add(o); return o; }, ground: { y: () => 0 }, session: {}, walk: {}, areaData: { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, colliders: [], perches: [] } });
  const tools = { chime: () => { noise.chime++; }, sparkle: () => { noise.sparkle++; }, mouth() {}, reach: () => 20 };
  return { scene, noise, host, tools };
}
const named = (/** @type {THREE.Scene} */ scene, /** @type {RegExp} */ re) => scene.children.filter((c) => re.test(c.name));
/** Walk `at` toward `to` 0.07 m a step (back toward the furthest follower while one is 4 m behind) until within 1 m of `to`, or `stop`. */
function escort(at, to, tick, followers, steps = 9000, stop = () => false) {
  for (let i = 0; i < steps && !stop(); i++) {
    const far = followers().map((f) => ({ f, g: Math.hypot(f.x - at.x, f.z - at.z) })).sort((a, b) => b.g - a.g)[0];
    const goal = far && far.g >= 4 ? far.f : to;
    const d = Math.hypot(goal.x - at.x, goal.z - at.z);
    if (d > 0.05) { at.x += ((goal.x - at.x) / d) * Math.min(d, 0.07); at.z += ((goal.z - at.z) / d) * Math.min(d, 0.07); }
    tick(at);
  }
}
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;

describe('the deputy deeds', () => {
  it('the "mark me" signs (the border and the duty) hold still with reduced motion (the switch or the device), and bob without it', () => {
    const signsAt = (/** @type {typeof D.markDeed} */ deed, /** @type {boolean} */ reducedMotion) => {
      const { host, tools, scene } = stage();
      Object.assign(host, { reducedMotion });
      const d = deed(host, 'woods', tools);
      const signs = scene.children.filter((c) => c.position.y === 1.1);
      expect(signs.length).toBeGreaterThanOrEqual(2);
      return [0.3, 1.1].map((dt) => { d.update(dt, { x: 500, z: 500 }); return signs.map((g) => [g.position.toArray(), g.scale.toArray(), g.rotation.y]); });
    };
    for (const deed of [D.markDeed, D.sendDeed]) {
      const [a, b] = signsAt(deed, false);
      expect(a).not.toEqual(b);
      const [c, e] = signsAt(deed, true);
      expect(c).toEqual(e);
      vi.stubGlobal('matchMedia', () => ({ matches: true }));
      const [f, g] = signsAt(deed, false);
      vi.stubGlobal('matchMedia', undefined); // (not unstubAllGlobals: the file's canvas document stays)
      expect(f).toEqual(g);
    }
  });
  it('every place: the border marks: three, apart, on the border; each is marked by walking up to it', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const marks = B.borderMarks(place);
    expect(marks.length).toBe(3);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(Math.hypot(marks[i].x - marks[j].x, marks[i].z - marks[j].z)).toBeGreaterThanOrEqual(12);
    const d = D.markDeed(host, place, tools);
    expect(named(scene, /^rq:post$/).length).toBe(3);
    let r = null;
    const at = { x: marks[0].x + 8, z: marks[0].z };
    for (const m of marks) { escort(at, m, (p) => { r = d.update(0.05, p) ?? r; }, () => [], 20000, () => near(at, m, 0.5)); }
    expect(r).toBe('done');
    d.dispose();
    expect(scene.children.length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: the patrol: two warriors follow her round the three marks and home; the camp\'s real ones are away and come back', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const marks = B.borderMarks(place), door = A.homeSpot(place);
    const real = [4, 5].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
    host.session.clanCats = { list: real.map((g, i) => ({ id: `c${i}`, slot: i + 4, rank: 'warrior', group: g })) };
    const d = D.patrolDeed(host, place, tools);
    expect(real.every((g) => !g.visible)).toBe(true);
    expect(named(scene, /^rq:little\d$/).length).toBe(2);
    let r = null;
    const at = { x: door.x, z: door.z };
    const tick = (p) => { r = d.update(0.05, p) ?? r; };
    const fol = () => named(scene, /^rq:little\d$/).map((k) => k.position);
    for (const m of [...marks, door]) escort(at, m, tick, fol, 40000, () => r === 'done' || near(at, m, 0.6));
    escort(at, door, tick, fol, 40000, () => r === 'done');
    expect(r).toBe('done');
    d.dispose();
    expect(named(scene, /^rq:little\d$/).length).toBe(0);
    expect(real.every((g) => g.visible)).toBe(true);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: the stranger: a neighbour cat walks in on the route, and bolts out to the border when she runs at it; no fight', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const s = B.strangerOf(place);
    expect(s.clan).not.toBe(place);
    expect(s.member.clan).toBe(s.clan);
    const d = D.strangerDeed(host, place, tools);
    const who = () => scene.children.find((c) => c.name === 'rq:stranger');
    expect(who()).toBeTruthy();
    const hold = routePoint(s.route, s.hold);
    const far = { x: hold.x + 40, z: hold.z };
    for (let i = 0; i < 400; i++) d.update(0.1, far); // (she is far: it walks in and waits; nothing is lost)
    expect(d.target()).toBeTruthy();
    expect(near(who().position, hold, 3)).toBe(true);
    let r = null;
    const at = { x: hold.x + 2, z: hold.z };
    for (let i = 0; i < 400 && r !== 'done'; i++) r = d.update(0.1, at);
    expect(r).toBe('done');
    const start = routePoint(s.route, 0);
    expect(near(who().position, start, 2)).toBe(true);
    d.dispose();
    expect(who()).toBeUndefined();
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: the duty: walk to a border post; two warriors go there, look round, and come back to her', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const marks = B.dutyMarks(place);
    expect(marks.length).toBe(2);
    const d = D.sendDeed(host, place, tools);
    expect(named(scene, /^rq:dutypost$/).length).toBe(2);
    const at = { x: marks[0].x + 8, z: marks[0].z };
    let r = null;
    const tick = (p) => { r = d.update(0.05, p) ?? r; };
    escort(at, marks[0], tick, () => [], 20000, () => near(at, marks[0], 0.6));
    expect(named(scene, /^rq:patrol\d$/).length).toBe(2);
    for (let i = 0; i < 6000 && r !== 'done'; i++) tick(at); // (she waits where she stands; they come to her)
    expect(r).toBe('done');
    d.dispose();
    expect(scene.children.length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
});

function walkOf(place = 'woods', look = { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 }) {
  const p = createProgression(memoryStorage());
  const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look });
  p.state.clanPick = { ...(p.state.clanPick ?? {}), mine: place };
  p.state.equipped.custom = id;
  startQuest(p.state, id, DEP);
  const { host, tools, scene, noise } = stage();
  const cat = buildCat('tabby', undefined, { simple: true });
  const said = /** @type {string[]} */ ([]), awards = /** @type {string[][]} */ ([]);
  const log = { award: (/** @type {string} */ t, /** @type {string} */ k) => { awards.push([t, k]); return 1; }, awardOnce: (/** @type {string} */ t, /** @type {string} */ k) => { awards.push([t, k]); return 1; } };
  Object.assign(host, { cat, progression: p, say: (/** @type {string} */ l) => said.push(l), walk: { log, seed: 3 }, session: { fx: { burst() {} }, clanCats: { list: [] } } });
  return { p, id, host, said, awards, cat, scene, noise, tools };
}

describe('the deputy quest end to end', () => {
  it('three deeds, then the ceremony, then the role is hers and worn', async () => {
    const place = 'woods';
    const { p, id, host, said, awards, scene } = walkOf(place);
    const note = vi.fn();
    const ctl = createController(host, place, { note });
    const seat = A.leaderSeat(place), door = A.homeSpot(place), marks = B.borderMarks(place), s = B.strangerOf(place);
    const at = { x: seat.x + 40, z: seat.z };
    const tick = (/** @type {{x:number,z:number}} */ p0) => ctl.update(0.05, p0, 0);
    for (let i = 0; i < 20; i++) tick(at);
    expect(said).toEqual([]);
    // deed 1: the three posts
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    tick(at);
    expect(said.length).toBe(1);
    expect(said[0]).toContain(A.castMember(place, 0).name);
    for (const m of marks) escort(at, m, tick, () => [], 30000, () => near(at, m, 0.5));
    expect(deedsDone(p.state, id, DEP)).toBe(1);
    // deed 2: lead two warriors round and home
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    tick(at);
    expect(said.length).toBe(2);
    const fol = () => named(scene, /^rq:little\d$/).map((k) => k.position);
    for (const m of [door, ...marks, door]) escort(at, m, tick, fol, 60000, () => deedsDone(p.state, id, DEP) === 3 || near(at, m, 0.6));
    escort(at, door, tick, fol, 60000, () => deedsDone(p.state, id, DEP) === 3);
    expect(deedsDone(p.state, id, DEP)).toBe(3);
    // deed 3: the stranger
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    tick(at);
    expect(said.length).toBe(3);
    const hold = routePoint(s.route, s.hold);
    escort(at, { x: hold.x, z: hold.z }, tick, () => [], 60000, () => near(at, hold, 2));
    for (let i = 0; i < 400 && deedsDone(p.state, id, DEP) !== 7; i++) tick(at);
    expect(deedsDone(p.state, id, DEP)).toBe(7);
    // the ceremony waits a moment, then is played, and the role is hers from its start
    expect(created.length).toBe(0);
    for (let i = 0; i < 200; i++) tick(at);
    await new Promise((r) => setTimeout(r, 20));
    expect(created.length).toBe(1);
    expect(created[0].words.mentor).toContain(A.castMember(place, 0).name);
    expect(created[0].mentorRank).toBe(RANK_KEYS.leader); // (the leader comes down from the rock and touches noses)
    expect(rolesOf(p.state, id)).toEqual({ held: [DEP], on: DEP, quest: null, deeds: {} });
    expect(awards.map((a) => a[1])).toEqual(expect.arrayContaining(['place-job:rolequest-patrol0:senses', 'place-job:rolequest-patrol1:courage', 'place-job:rolequest-patrol2:courage', 'rolequest-ceremony-patrol']));
    expect(note).not.toHaveBeenCalled();
    ctl.dispose();
    expect(scene.children.length).toBe(0);
  }, 180_000);

  it('once she wears the role: greeted, asked to send a patrol, two finds; her scar, her sharp patrol and the stepped-aside deputy are all put back on dispose', () => {
    const place = 'woods';
    const { p, id, host, said, awards, cat, scene } = walkOf(place);
    p.state.catRoles[id] = { held: [DEP], on: DEP, quest: null, deeds: {} };
    const deputy = { id: `${place}-9`, clan: place, slot: 9, rank: DEP, name: clanCast(place)[9].name, group: new THREE.Group(), tag: null };
    host.session.clanCats.list = [{ name: 'Fern', group: { position: new THREE.Vector3(0, 0, 0) } }, deputy];
    const ctl = createController(host, place, { note() {} });
    expect(cat.userData.parts.deputyMark).toBeTruthy();
    expect(cat.userData.sharpPatrol).toBe(true);
    expect(deputy.rank).toBe(RANK_KEYS.warrior);
    const at = { x: 0.5, z: 0 };
    const tick = (/** @type {{x:number,z:number}} */ p0) => ctl.update(0.05, p0, 0);
    for (let i = 0; i < 180; i++) tick(at);
    expect(said.some((l) => l.includes('Fern'))).toBe(true);
    expect(said.length).toBe(2); // the greeting, and "tell us where you need us"
    const post = B.dutyMarks(place)[0];
    at.x = post.x + 8; at.z = post.z;
    escort(at, post, tick, () => [], 20000, () => near(at, post, 0.6));
    for (let i = 0; i < 6000 && !awards.some((a) => a[1] === 'errand-brave'); i++) tick(at);
    expect(awards.filter((a) => a[1] === 'errand-brave').length).toBe(2); // (a sharp patrol brings back two finds)
    ctl.dispose();
    expect(cat.userData.parts.deputyMark).toBeUndefined();
    expect(cat.userData.sharpPatrol).toBeUndefined();
    expect(deputy.rank).toBe(DEP);
    expect(scene.children.length).toBe(0);
  }, 60_000);

  it('no free scar place, no mark: a look with three builder scars keeps its three', () => {
    const full = { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1, scar: 'nose', moreScars: ['brow', 'cheek'] };
    const { p, id, host, cat } = walkOf('woods', full);
    p.state.catRoles[id] = { held: [DEP], on: DEP, quest: null, deeds: {} };
    const ctl = createController(host, 'woods', { note() {} });
    expect(cat.userData.parts.deputyMark).toBeUndefined();
    ctl.dispose();
  });
});

describe('her shoulder scar', () => {
  const style = { base: 0x8a6a45, belly: 0xd2b98e, accent: 0x5a4129, scale: 1 };
  it('fits only while a look has fewer than three builder scars', () => {
    expect(deputyMarkFits(null)).toBe(true);
    expect(deputyMarkFits({})).toBe(true);
    expect(deputyMarkFits({ scar: 'nose', moreScars: ['brow'] })).toBe(true);
    expect(deputyMarkFits({ scar: 'nose', moreScars: ['brow', 'cheek'] })).toBe(false);
  });
  it('is one small mesh of its own, at most 8 triangles and 10 vertices, that rides the body, and comes off again', () => {
    for (const simple of [true, false]) for (const breed of ['tabby', 'mainecoon']) {
      const cat = buildCat(breed, undefined, { simple, style });
      const count = () => { let n = 0; cat.traverse((o) => { if (o.isMesh) n++; }); return n; };
      const n0 = count();
      const off = deputyScar(cat, null);
      const mesh = cat.userData.parts.deputyMark;
      expect(mesh, `${breed} simple=${simple}`).toBeTruthy();
      expect(count()).toBe(n0 + 1);
      expect(mesh.geometry.index.count / 3).toBeLessThanOrEqual(8);
      expect(mesh.geometry.attributes.position.count).toBeLessThanOrEqual(10);
      expect(deputyScar(cat, null)).toBeTypeOf('function'); // (a second one is not drawn)
      expect(count()).toBe(n0 + 1);
      off(); off();
      expect(cat.userData.parts.deputyMark).toBeUndefined();
      expect(count()).toBe(n0);
    }
  });
  it('leaves the fight scars and the builder marks alone', async () => {
    const { setCatScars } = await import('../src/cat/scarmesh.js');
    const cat = buildCat('tabby', undefined, { simple: true, style: { ...style, scarMark: 'nose' } });
    await cat.userData.markReady;
    setCatScars(cat, [{ site: 'shoulder', stage: 'full', side: 'r' }]);
    const marks = cat.userData.parts.marks, scars = cat.userData.parts.scars;
    expect(marks && scars).toBeTruthy();
    const off = deputyScar(cat, { scar: 'nose' });
    expect(cat.userData.parts.marks).toBe(marks);
    expect(cat.userData.parts.scars).toBe(scars);
    off();
    expect(cat.userData.parts.marks).toBe(marks);
    expect(cat.userData.parts.scars).toBe(scars);
  });
});

describe('the clan\'s own deputy', () => {
  it('is a warrior with a warrior\'s tag while she wears the role, and is the deputy again after', () => {
    const place = 'moor';
    const old = new THREE.Sprite();
    old.scale.set(2, 1, 1);
    const group = new THREE.Group();
    group.add(old);
    const cat = { id: `${place}-9`, clan: place, slot: 9, rank: DEP, name: clanCast(place)[9].name, group, tag: old };
    const back = stepAside({ clanCats: { list: [cat] } }, place, DEP);
    expect(cat.rank).toBe(RANK_KEYS.warrior);
    expect(cat.tag).not.toBe(old);
    expect(cat.tag.scale.x).toBe(2);
    back();
    expect(cat.rank).toBe(DEP);
    expect(cat.tag).toBe(old);
    expect(old.parent).toBe(group);
    expect(stepAside({ clanCats: { list: [] } }, place, DEP)).toBeTypeOf('function'); // (no deputy shown on a small device: nothing to do)
  });
});

describe('the deputy words', () => {
  const who = { mentor: 'Old Moss', name: 'Pip' };
  const all = () => [
    ...[['rq.de.ask.0', 'M'], ['rq.de.ask.1', 'M'], ['rq.de.ask.2', 'M'], ['rq.de.done.0'], ['rq.de.done.1'], ['rq.de.done.2', 'M'], ['rq.de.award'], ['rq.de.hello', 'F'], ['rq.de.guest', 'F'], ['rq.de.duty.ask', 'F'], ['rq.de.duty.done'], ['rq.de.duty.more']].map(([id, ...a]) => lineFor(id, ...a)),
    ...A.CLAN_PLACES.flatMap((t) => [who, { mentor: 'Old Moss', name: null }].flatMap((w) => Object.values(ceremonyWords(t, w, 'de')))),
  ];
  it('every line is a real, short sentence in each set, and names the role by the set in use', () => {
    const sets = inEachWordSet(() => { const l = all(); for (const s of l) { expect(s.length).toBeGreaterThan(3); expect(s.length).toBeLessThan(180); expect(s).not.toMatch(/undefined|\[object|rq\./); } return lineFor('rq.de.award'); });
    expect(new Set(sets).size).toBe(sets.length);
  });
  it('the everyday set says nothing only the family may say, and calls her a patrol lead', () => {
    withOffWords(() => { for (const l of all()) expect(bannedIn(l), l).toBeNull(); expect(lineFor('rq.de.award')).toContain('patrol lead'); expect(ceremonyWords('woods', who, 'de').named).toContain('patrol lead'); });
  });
});

describe('without ?rolequests=1', () => {
  it('the deputy is the walk-count pick it was, not a quest', () => {
    setRoleQuestsForced(false);
    const p = createProgression(memoryStorage());
    p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
    p.state.totalWalks = 40;
    expect(roleCardModel(p.state).picks.find((r) => r.id === DEP)?.quest).toBeUndefined();
    setRoleQuestsForced(true);
    expect(roleCardModel(p.state).picks.find((r) => r.id === DEP).quest).toBeTruthy();
    expect(roleCardModel(p.state).picks.filter((r) => r.id === DEP).length).toBe(1);
  });
  it('a held deputy keeps her record and the deeds are bits of one number', () => {
    const p = createProgression(memoryStorage());
    const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
    startQuest(p.state, id, DEP);
    for (const b of [0, 1, 2]) setDeed(p.state, id, DEP, b);
    expect(deedsDone(p.state, id, DEP)).toBe(7);
  });
});
