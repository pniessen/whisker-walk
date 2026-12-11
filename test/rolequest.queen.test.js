// The queen's quest (src/rolequest/queendeeds.js, anchors.js, look.js, words.js, index.js): the three deeds as machines on a stand-in host, the whole
// quest end to end through the controller (three deeds, then the ceremony, then the role is hers), her duty, her moss collar (colour only), her gentle
// paws, the words in both sets, and that nothing of it shows without ?rolequests=1.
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
const D = await import('../src/rolequest/queendeeds.js');
const { createController } = await import('../src/rolequest/index.js');
const { mossCollar } = await import('../src/rolequest/look.js');
const { lineFor, ceremonyWords } = await import('../src/rolequest/words.js');
const { startQuest, setDeed, setRoleOn } = await import('../src/catrolewrites.js');
const { rolesOf, deedsDone } = await import('../src/catroles.js');
const { createProgression } = await import('../src/progression.js');
const { RANK_KEYS, inEachWordSet } = await import('../src/wordset.js');
const { setRoleQuestsForced } = await import('../src/rolequestflag.js');
const { roleCardModel } = await import('../src/ui/rolecard.js');
const { buildCat } = await import('../src/cat/model.js');

const QUE = RANK_KEYS.queen;
afterEach(() => setRoleQuestsForced(null));

function stage() {
  const scene = new THREE.Scene();
  const noise = { chime: 0, sparkle: 0, mouth: /** @type {[boolean, string | undefined][]} */ ([]) };
  const host = /** @type {never} */ ({ add: (/** @type {THREE.Object3D} */ o) => { scene.add(o); return o; }, ground: { y: () => 0 }, session: {}, walk: {}, areaData: { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, colliders: [], perches: [] } });
  const tools = { chime: () => { noise.chime++; }, sparkle: () => { noise.sparkle++; }, mouth: (/** @type {boolean} */ on, /** @type {string} */ kind) => { noise.mouth.push([on, kind]); }, reach: () => 20 };
  return { scene, noise, host, tools };
}
const kitsIn = (/** @type {THREE.Scene} */ scene) => scene.children.filter((c) => /^rq:little\d$/.test(c.name));
/** Walk `at` toward `to` 0.07 m a step, but only while every follower is within 4 m (else back toward the furthest one), until she is within 1 m of `to` or the steps run out. @param {{x:number,z:number}} at @param {{x:number,z:number}} to @param {(at: {x:number,z:number}) => unknown} tick @param {() => THREE.Vector3[]} followers */
function escort(at, to, tick, followers, steps = 9000, stop = () => false) {
  for (let i = 0; i < steps && !stop(); i++) {
    const far = followers().map((f) => ({ f, g: Math.hypot(f.x - at.x, f.z - at.z) })).sort((a, b) => b.g - a.g)[0];
    const goal = far && far.g >= 4 ? far.f : to;
    const d = Math.hypot(goal.x - at.x, goal.z - at.z);
    if (d > 0.05) { at.x += ((goal.x - at.x) / d) * Math.min(d, 0.07); at.z += ((goal.z - at.z) / d) * Math.min(d, 0.07); }
    tick(at);
  }
}

describe('the queen deeds', () => {
  it('every place: the wanderer: find the kit at the far path and lead it home to the den', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const far = A.pathEnd(place), door = A.homeSpot(place);
    const d = D.wanderDeed(host, place, tools);
    expect(kitsIn(scene).length).toBe(1);
    expect(d.target()).toEqual(A.pathEnd(place) && { x: far.x, z: far.z }); // (hers to find first)
    const at = { x: far.x + 1, z: far.z };
    let r = null;
    const tick = (/** @type {any} */ p) => { r = d.update(0.05, p) ?? r; };
    escort(at, door, tick, () => kitsIn(scene).map((k) => k.position), 9000, () => r === 'done');
    expect(r).toBe('done');
    d.dispose();
    expect(kitsIn(scene).length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: the nest: three bundles of moss, one at a time, to the den; a bundle in the mouth each way', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, noise, scene } = stage();
    const patch = A.mossSpot(place), nest = A.storeSpots(place);
    const d = D.nestDeed(host, place, tools);
    expect(scene.children.length).toBe(3);
    const at = { x: patch.x + 6, z: patch.z };
    let r = null;
    const tick = (/** @type {any} */ p) => { r = d.update(0.05, p) ?? r; };
    for (let n = 0; n < 3; n++) {
      escort(at, patch, tick, () => [], 4000, () => noise.mouth.length === n * 2 + 1);
      expect(noise.mouth.at(-1)).toEqual([true, 'moss']);
      expect(r).toBeNull();
      expect(d.target()).toEqual(nest[n]);
      escort(at, nest[n], tick, () => [], 9000, () => noise.mouth.length === n * 2 + 2);
      expect(noise.mouth.at(-1)[0]).toBe(false);
    }
    expect(r).toBe('done');
    d.dispose();
    expect(scene.children.length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: hide and seek: find both hiding kits, lead both home; the real kits are put away meanwhile and come back', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const hides = A.hideSpots(place), door = A.homeSpot(place);
    const real = [2, 3].map(() => { const g = new THREE.Group(); g.visible = true; scene.add(g); return g; });
    host.session.clanCats = { list: real.map((g, i) => ({ id: `c${i}`, slot: i + 2, rank: 'kit', group: g })) };
    const d = D.hideDeed(host, place, tools);
    expect(real.every((g) => !g.visible)).toBe(true);
    expect(kitsIn(scene).length).toBe(2);
    const at = { x: hides[0].x + 3, z: hides[0].z };
    d.update(0.05, at);
    expect(scene.children.filter((c) => c.name === 'rq:littleglint').some((g) => g.visible)).toBe(true); // (the nose reaches 20 m here: the near one shows)
    let r = null;
    const tick = (/** @type {any} */ p) => { r = d.update(0.05, p) ?? r; };
    escort(at, hides[0], tick, () => [], 4000, () => Math.hypot(at.x - hides[0].x, at.z - hides[0].z) < 0.9);
    expect(d.target()).toEqual(hides[1]); // the first is found: the second is still to find
    escort(at, hides[1], tick, () => [], 6000, () => Math.hypot(at.x - hides[1].x, at.z - hides[1].z) < 0.9);
    escort(at, door, tick, () => kitsIn(scene).map((k) => k.position), 12000, () => r === 'done');
    expect(r).toBe('done');
    d.dispose();
    expect(kitsIn(scene).length).toBe(0);
    expect(real.every((g) => g.visible)).toBe(true);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: the duty: both kits follow her out to the sunny spot and back to the den', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const far = A.pathEnd(place), door = A.homeSpot(place);
    const d = D.mindDeed(host, place, tools);
    expect(kitsIn(scene).length).toBe(2);
    const at = { x: door.x, z: door.z };
    let r = null, outFar = false;
    const tick = (/** @type {any} */ p) => { r = d.update(0.05, p) ?? r; outFar ||= Math.hypot(p.x - far.x, p.z - far.z) < 1; };
    escort(at, far, tick, () => kitsIn(scene).map((k) => k.position), 12000, () => outFar && Math.hypot(at.x - far.x, at.z - far.z) < 1);
    expect(r).toBeNull();
    escort(at, door, tick, () => kitsIn(scene).map((k) => k.position), 12000, () => r === 'done');
    expect(r).toBe('done');
    d.dispose();
    expect(kitsIn(scene).length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('the "find me" signs hold still with reduced motion (the switch or the device), and bob without it', () => {
    const signsAt = (/** @type {boolean} */ reducedMotion) => {
      const { host, tools, scene } = stage();
      Object.assign(host, { reducedMotion });
      const d = D.hideDeed(host, 'woods', tools);
      const signs = scene.children.filter((c) => c.name === 'rq:littleglint');
      expect(signs.length).toBe(2);
      return [0.3, 1.1].map((dt) => { d.update(dt, { x: 500, z: 500 }); return signs.map((g) => [g.position.toArray(), g.scale.toArray(), g.rotation.y]); });
    };
    const [a, b] = signsAt(false);
    expect(a).not.toEqual(b);
    const [c, e] = signsAt(true);
    expect(c).toEqual(e);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const [f, g] = signsAt(false);
    vi.stubGlobal('matchMedia', undefined); // (not unstubAllGlobals: the file's canvas document stays)
    expect(f).toEqual(g);
  });
});

/** a made cat in a clan's home, a warrior, whose open quest is the queen's; and a stand-in host over her save */
function walkOf(place = 'woods') {
  const p = createProgression(memoryStorage());
  const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
  p.state.clanPick = { ...(p.state.clanPick ?? {}), mine: place };
  p.state.equipped.custom = id; // (she walks her made cat)
  startQuest(p.state, id, QUE);
  const { host, tools, scene, noise } = stage();
  const cat = buildCat('tabby', undefined, { simple: true });
  const said = /** @type {string[]} */ ([]), awards = /** @type {string[][]} */ ([]);
  const log = { award: (/** @type {string} */ t, /** @type {string} */ k) => { awards.push([t, k]); return 1; }, awardOnce: (/** @type {string} */ t, /** @type {string} */ k) => { awards.push([t, k]); return 1; } };
  Object.assign(host, { cat, progression: p, say: (/** @type {string} */ l) => said.push(l), walk: { log, seed: 3 }, session: { fx: { burst() {} }, clanCats: { list: [] } } });
  return { p, id, host, said, awards, cat, scene, noise, tools };
}

describe('the queen quest end to end', () => {
  it('three deeds, then the ceremony, then the role is hers and worn', async () => {
    const place = 'woods';
    const { p, id, host, said, awards, scene } = walkOf(place);
    const note = vi.fn();
    const ctl = createController(host, place, { note });
    const seat = A.elderSeat(place), far = A.pathEnd(place), door = A.homeSpot(place), patch = A.mossSpot(place), nest = A.storeSpots(place), hides = A.hideSpots(place);
    const at = { x: seat.x + 40, z: seat.z };
    const tick = (/** @type {{x:number,z:number}} */ p0) => ctl.update(0.05, p0, 0);
    const kits = () => kitsIn(scene).map((k) => k.position);
    // far from the old cat: nothing asked
    for (let i = 0; i < 20; i++) tick(at);
    expect(said).toEqual([]);
    // deed 1: she asks, the wanderer is led home
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    tick(at);
    expect(said.length).toBe(1);
    expect(ctl.activeDeed()).toBeTruthy();
    escort(at, far, tick, () => [], 4000, () => Math.hypot(at.x - far.x, at.z - far.z) < 1);
    escort(at, door, tick, kits, 12000, () => deedsDone(p.state, id, QUE) === 1);
    expect(deedsDone(p.state, id, QUE)).toBe(1);
    // deed 2: moss
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    tick(at);
    expect(said.length).toBe(2);
    for (let n = 0; n < 3; n++) {
      escort(at, patch, tick, () => [], 12000, () => Math.hypot(at.x - patch.x, at.z - patch.z) < 0.4);
      escort(at, nest[n], tick, () => [], 12000, () => Math.hypot(at.x - nest[n].x, at.z - nest[n].z) < 0.4);
    }
    expect(deedsDone(p.state, id, QUE)).toBe(3);
    // deed 3: hide and seek
    at.x = seat.x + 1.5; at.z = seat.z + 1;
    tick(at);
    expect(said.length).toBe(3);
    for (const h of hides) escort(at, h, tick, () => [], 12000, () => Math.hypot(at.x - h.x, at.z - h.z) < 0.9);
    escort(at, door, tick, kits, 12000, () => deedsDone(p.state, id, QUE) === 7);
    expect(deedsDone(p.state, id, QUE)).toBe(7);
    // the ceremony waits a moment, then is played, and the role is hers from its start
    expect(created.length).toBe(0);
    for (let i = 0; i < 200; i++) tick(at);
    await new Promise((r) => setTimeout(r, 20));
    expect(created.length).toBe(1);
    expect(rolesOf(p.state, id)).toEqual({ held: [QUE], on: QUE, quest: null, deeds: {} });
    expect(awards.map((a) => a[1])).toEqual(expect.arrayContaining(['place-job:rolequest-keeper0:heart', 'place-job:rolequest-keeper1:heart', 'place-job:rolequest-keeper2:senses', 'rolequest-ceremony-keeper']));
    expect(note).not.toHaveBeenCalled();
    ctl.dispose();
    expect(scene.children.length).toBe(0);
  }, 120_000);

  it('once she wears the role: greeted, asked to mind the kits, walks them out and back; her chest is moss and her paws gentle; all off again on dispose', () => {
    const place = 'woods';
    const { p, id, host, said, awards, cat, scene } = walkOf(place);
    p.state.catRoles[id] = { held: [QUE], on: QUE, quest: null, deeds: {} };
    host.session.clanCats.list = [{ name: 'Fern', group: { position: new THREE.Vector3(0, 0, 0) } }];
    const body = cat.userData.parts.body;
    const before = Array.from(body.geometry.getAttribute('color').array);
    const ctl = createController(host, place, { note() {} });
    expect(Array.from(body.geometry.getAttribute('color').array)).not.toEqual(before);
    expect(cat.userData.gentle).toBe(true);
    const at = { x: 0.5, z: 0 };
    const tick = (/** @type {{x:number,z:number}} */ p0) => ctl.update(0.05, p0, 0);
    for (let i = 0; i < 180; i++) tick(at);
    expect(said.some((l) => l.includes('Fern'))).toBe(true);
    expect(said.length).toBe(2); // the greeting, and "would you take them for a walk"
    const far = A.pathEnd(place), door = A.homeSpot(place), kits = () => kitsIn(scene).map((k) => k.position);
    expect(kits().length).toBe(2);
    at.x = door.x; at.z = door.z;
    let out = false;
    escort(at, far, (q) => { tick(q); out ||= Math.hypot(q.x - far.x, q.z - far.z) < 1; }, kits, 12000, () => out && Math.hypot(at.x - far.x, at.z - far.z) < 1);
    escort(at, door, tick, kits, 12000, () => awards.some((a) => a[1] === 'errand-lend'));
    expect(awards).toContainEqual(['errand', 'errand-lend']);
    ctl.dispose();
    expect(Array.from(body.geometry.getAttribute('color').array)).toEqual(before);
    expect(cat.userData.gentle).toBeUndefined();
    expect(kitsIn(scene).length).toBe(0);
  }, 60_000);

  it('a neck thing she wears keeps the neck: no moss collar over it', () => {
    const { p, id, host, cat } = walkOf('woods');
    p.state.catRoles[id] = { held: [QUE], on: QUE, quest: null, deeds: {} };
    p.state.equipped.neck = 'bell';
    const before = Array.from(cat.userData.parts.body.geometry.getAttribute('color').array);
    const ctl = createController(host, 'woods', { note() {} });
    expect(Array.from(cat.userData.parts.body.geometry.getAttribute('color').array)).toEqual(before);
    ctl.dispose();
  });
});

describe('her moss collar', () => {
  it('is colour only: no triangle, no mesh is added, and it comes off again', () => {
    for (const simple of [true, false]) {
      const cat = buildCat('tabby', undefined, { simple, style: { base: 0x8a6a45, belly: 0xd2b98e, accent: 0x5a4129, scale: 1 } });
      const body = cat.userData.parts.body;
      const count = () => { let n = 0, t = 0; cat.traverse((o) => { if (o.isMesh) { n++; t += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } }); return [n, t]; };
      const was = Array.from(body.geometry.getAttribute('color').array), c0 = count();
      const off = mossCollar(body);
      expect(count()).toEqual(c0);
      expect(Array.from(body.geometry.getAttribute('color').array)).not.toEqual(was);
      off(); off();
      expect(Array.from(body.geometry.getAttribute('color').array)).toEqual(was);
    }
  });
});

describe('the queen words', () => {
  const who = { mentor: 'Old Moss', name: 'Pip' };
  const all = () => [
    ...[['rq.qu.ask.0', 'M'], ['rq.qu.ask.1', 'M'], ['rq.qu.ask.2', 'M'], ['rq.qu.done.0'], ['rq.qu.done.1'], ['rq.qu.done.2', 'M'], ['rq.qu.award'], ['rq.qu.hello', 'F'], ['rq.qu.guest', 'F'], ['rq.qu.duty.ask', 'F'], ['rq.qu.duty.done']].map(([id, ...a]) => lineFor(id, ...a)),
    ...A.CLAN_PLACES.flatMap((t) => [who, { mentor: 'Old Moss', name: null }].flatMap((w) => Object.values(ceremonyWords(t, w, 'qu')))),
  ];
  it('every line is a real, short sentence in each set, and names the role by the set in use', () => {
    const sets = inEachWordSet(() => { const l = all(); for (const s of l) { expect(s.length).toBeGreaterThan(3); expect(s.length).toBeLessThan(180); expect(s).not.toMatch(/undefined|\[object|rq\./); } return lineFor('rq.qu.award'); });
    expect(new Set(sets).size).toBe(sets.length);
  });
  it('the everyday set says nothing only the family may say, and calls her a kitten keeper', () => {
    withOffWords(() => { for (const l of all()) expect(bannedIn(l), l).toBeNull(); expect(lineFor('rq.qu.award')).toContain('kitten keeper'); expect(ceremonyWords('woods', who, 'qu').named).toContain('kitten keeper'); });
  });
});

describe('without ?rolequests=1', () => {
  it('the queen is the walk-count pick it was, not a quest', () => {
    setRoleQuestsForced(false);
    const p = createProgression(memoryStorage());
    p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
    p.state.totalWalks = 40;
    expect(roleCardModel(p.state).picks.find((r) => r.id === QUE)?.quest).toBeUndefined();
    setRoleQuestsForced(true);
    const on = roleCardModel(p.state).picks.find((r) => r.id === QUE);
    expect(on.quest).toBeTruthy();
    expect(roleCardModel(p.state).picks.filter((r) => r.id === QUE).length).toBe(1);
  });
  it('a held queen switches on and off like any role, and keeps her record', () => {
    const p = createProgression(memoryStorage());
    const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
    startQuest(p.state, id, QUE);
    for (const b of [0, 1, 2]) setDeed(p.state, id, QUE, b);
    p.state.catRoles[id] = { held: [QUE], on: QUE, quest: null, deeds: {} };
    expect(setRoleOn(p.state, id, null)).toBe(true);
    expect(rolesOf(p.state, id).held).toEqual([QUE]);
  });
});
