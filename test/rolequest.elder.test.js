// The elder's quest (src/rolequest/elderdeeds.js, anchors.js, look.js, words.js, index.js): the three deeds as machines on a stand-in host,
// the whole quest end to end through the controller (three deeds, then the ceremony, then the role is hers), her grey muzzle (colour only),
// the words in both sets, and that nothing of it shows without ?rolequests=1.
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
const D = await import('../src/rolequest/elderdeeds.js');
const { createController } = await import('../src/rolequest/index.js');
const { greyMuzzle } = await import('../src/rolequest/look.js');
const { lineFor, ceremonyWords, storyFor } = await import('../src/rolequest/words.js');
const { startQuest, setDeed, setRoleOn } = await import('../src/catrolewrites.js');
const { rolesOf, deedsDone } = await import('../src/catroles.js');
const { createProgression } = await import('../src/progression.js');
const { RANK_KEYS, inEachWordSet } = await import('../src/wordset.js');
const { setRoleQuestsForced } = await import('../src/rolequestflag.js');
const { roleCardModel } = await import('../src/ui/rolecard.js');
const { buildCat } = await import('../src/cat/model.js');

const ELD = RANK_KEYS.elder;
afterEach(() => setRoleQuestsForced(null));

function stage() {
  const scene = new THREE.Scene();
  const noise = { chime: 0, sparkle: 0, mouth: /** @type {[boolean, string | undefined][]} */ ([]) };
  const host = /** @type {never} */ ({ add: (/** @type {THREE.Object3D} */ o) => { scene.add(o); return o; }, ground: { y: () => 0 }, session: {}, walk: {}, areaData: { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, colliders: [], perches: [] } });
  const tools = { chime: () => { noise.chime++; }, sparkle: () => { noise.sparkle++; }, mouth: (/** @type {boolean} */ on, /** @type {string} */ kind) => { noise.mouth.push([on, kind]); }, reach: () => 20 };
  return { scene, noise, host, tools };
}
/** @param {import('../src/rolequest/deeds.js').Deed} deed @param {{x:number,z:number}} at @param {number} secs */
const stay = (deed, at, secs) => { let r = null; for (let t = 0; t < secs; t += 0.05) r = deed.update(0.05, at) ?? r; return r; };
/** walk from a to b at `pace` m/s, one 0.05 s step at a time, and keep going `after` s once there */
function walk(deed, a, b, pace, after = 0) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / (pace * 0.05));
  let r = null;
  for (let i = 1; i <= n; i++) r = deed.update(0.05, { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }) ?? r;
  return stay(deed, b, after) ?? r;
}

describe('the elder deeds', () => {
  it('every place: the stories: sit still beside the elder and the kits come and sit; moving about starts the hearing over', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const me = A.sitSpot(place);
    const d = D.storiesDeed(host, place, tools);
    expect(d.target()).toEqual(me);
    expect(stay(d, { x: me.x + 30, z: me.z }, 1)).toBeNull(); // (far off: nothing starts)
    expect(scene.children.length).toBe(0);
    expect(stay(d, me, 2)).toBeNull();
    expect(scene.children.length).toBe(2); // the two kits
    stay(d, { x: me.x + 4, z: me.z }, 0.5); // she walks off: the hearing starts over
    expect(stay(d, me, 3)).toBeNull();
    expect(stay(d, me, 2)).toBe('done');
    d.dispose();
    expect(scene.children.length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: the old path: an apprentice follows her to the scenic spot', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, scene } = stage();
    const start = A.apprenticeStart(place), end = A.pathEnd(place);
    const d = D.pathDeed(host, place, tools);
    expect(scene.children.length).toBe(1);
    // she walks on only while the apprentice is close behind her (it calls when left far behind)
    const who = scene.children[0].position;
    const at = { ...start };
    let r = null;
    for (let i = 0; i < 4000 && r !== 'done'; i++) {
      const ahead = Math.hypot(end.x - at.x, end.z - at.z);
      if (ahead > 0.05 && Math.hypot(who.x - at.x, who.z - at.z) < 4) { at.x += ((end.x - at.x) / ahead) * Math.min(ahead, 0.07); at.z += ((end.z - at.z) / ahead) * Math.min(ahead, 0.07); }
      r = d.update(0.05, { x: at.x, z: at.z });
    }
    expect(r).toBe('done');
    d.dispose();
    expect(scene.children.length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
  it('every place: fresh-kill: creep up softly, take the mouse, bring it to the elders; rushing sends it off', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const { host, tools, noise, scene } = stage();
    const spot = A.preySpot(place).at, to = A.sitSpot(place);
    const d = D.freshKillDeed(host, place, tools);
    expect(scene.children.length).toBe(1);
    const far = { x: spot.x + 8, z: spot.z };
    expect(walk(d, far, { x: spot.x + 2.5, z: spot.z }, 6)).toBeNull(); // rushing in: it bolts
    stay(d, { x: spot.x + 12, z: spot.z }, 4); // she backs off: it hides, then comes home
    walk(d, { x: spot.x + 12, z: spot.z }, { x: spot.x + 2, z: spot.z }, 1); // creeping
    expect(walk(d, { x: spot.x + 2, z: spot.z }, spot, 0.8, 0.2)).toBeNull();
    expect(noise.mouth.at(-1)).toEqual([true, 'mouse']);
    expect(d.target()).toEqual(to);
    expect(walk(d, spot, to, 3)).toBe('done');
    expect(noise.mouth.at(-1)[0]).toBe(false);
    d.dispose();
    expect(scene.children.length).toBe(0);
  }, { after: () => setRoleQuestsForced(null) }), 600000);
});

/** a made cat in a clan's home, a warrior, whose open quest is the elder's; and a stand-in host over her save */
function walkOf(place = 'woods') {
  const p = createProgression(memoryStorage());
  const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
  p.state.clanPick = { ...(p.state.clanPick ?? {}), mine: place };
  p.state.equipped.custom = id; // (she walks her made cat)
  startQuest(p.state, id, ELD);
  const { host, tools, scene, noise } = stage();
  const cat = buildCat('tabby', undefined, { simple: true });
  const said = /** @type {string[]} */ ([]), awards = /** @type {string[][]} */ ([]);
  const log = { award: (/** @type {string} */ t, /** @type {string} */ k) => { awards.push([t, k]); return 1; }, awardOnce: (/** @type {string} */ t, /** @type {string} */ k) => { awards.push([t, k]); return 1; } };
  Object.assign(host, { cat, progression: p, say: (/** @type {string} */ l) => said.push(l), walk: { log, seed: 3 }, session: { fx: { burst() {} }, clanCats: { list: [] } } });
  return { p, id, host, said, awards, cat, scene, noise, tools };
}

describe('the elder quest end to end', () => {
  it('three deeds, then the ceremony, then the role is hers and worn', async () => {
    const place = 'woods';
    const { p, id, host, said, awards, scene } = walkOf(place);
    const note = vi.fn();
    const ctl = createController(host, place, { note });
    const seat = A.elderSeat(place), me = A.sitSpot(place);
    const step = (/** @type {{x:number,z:number}} */ at, secs) => { for (let t = 0; t < secs; t += 0.05) ctl.update(0.05, at, t); };
    const asked = { x: seat.x + 1.5, z: seat.z + 1 };
    // far from the elder: nothing asked
    step({ x: seat.x + 40, z: seat.z }, 1);
    expect(said).toEqual([]);
    // by the elder: she asks, and sitting still beside her is the first deed
    step(asked, 0.2);
    expect(said.length).toBe(1);
    expect(ctl.activeDeed()).toBeTruthy();
    step(me, 9);
    expect(deedsDone(p.state, id, ELD)).toBe(1);
    // the old path: she walks on from where she was asked, first past the apprentice, then to the spot (it follows while she is close)
    step(asked, 0.2);
    expect(said.length).toBe(2);
    const at = { ...A.apprenticeStart(place) };
    const end = A.pathEnd(place);
    for (let i = 0; i < 6000 && deedsDone(p.state, id, ELD) < 3; i++) {
      const who = scene.getObjectByName('rq:follower')?.position;
      const ahead = Math.hypot(end.x - at.x, end.z - at.z);
      const gap = who ? Math.hypot(who.x - at.x, who.z - at.z) : 0;
      // on while it is close behind her; back toward it when it is left (it follows her footprints, all of them)
      const to = gap < 4 ? end : who ?? end, d = gap < 4 ? ahead : gap;
      if (d > 0.05) { at.x += ((to.x - at.x) / d) * Math.min(d, 0.07); at.z += ((to.z - at.z) / d) * Math.min(d, 0.07); }
      step(at, 0.05);
    }
    expect(deedsDone(p.state, id, ELD)).toBe(3);
    // fresh-kill
    step(asked, 0.2);
    expect(said.length).toBe(3);
    const prey = A.preySpot(place).at;
    const crawl = (/** @type {{x:number,z:number}} */ from, /** @type {{x:number,z:number}} */ to, /** @type {number} */ pace) => {
      const n = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / (pace * 0.05));
      for (let i = 1; i <= n; i++) ctl.update(0.05, { x: from.x + ((to.x - from.x) * i) / n, z: from.z + ((to.z - from.z) * i) / n }, i);
    };
    crawl({ x: prey.x + 6, z: prey.z }, prey, 1); // creeping in (1 m/s): the mouse stays, and is taken
    crawl(prey, me, 3); // and brought to the elders
    expect(deedsDone(p.state, id, ELD)).toBe(7);
    // the ceremony waits a moment, then is played, and the role is hers from its start
    expect(created.length).toBe(0);
    step(me, 8);
    await new Promise((r) => setTimeout(r, 20));
    expect(created.length).toBe(1);
    expect(rolesOf(p.state, id)).toEqual({ held: [ELD], on: ELD, quest: null, deeds: {} });
    expect(awards.map((a) => a[1])).toEqual(expect.arrayContaining(['place-job:rolequest-wise0:heart', 'place-job:rolequest-wise1:agility', 'place-job:rolequest-wise2:stealth', 'rolequest-ceremony-wise']));
    expect(note).not.toHaveBeenCalled();
    ctl.dispose();
    expect(scene.children.length).toBe(0);
  }, 60_000);

  it('once she wears the role: greeted, asked for a story, tells it, and gets a share of fresh-kill; her muzzle is grey', () => {
    const place = 'woods';
    const { p, id, host, said, awards, cat } = walkOf(place);
    p.state.catRoles[id] = { held: [ELD], on: ELD, quest: null, deeds: {} };
    host.session.clanCats.list = [{ name: 'Fern', group: { position: new THREE.Vector3(0, 0, 0) } }];
    const head = cat.userData.parts.head;
    const before = head.children.filter((c) => c.isMesh).map((c) => c.material.color?.getHex());
    const ctl = createController(host, place, { note() {} });
    const after = head.children.filter((c) => c.isMesh).map((c) => c.material.color?.getHex());
    expect(after).not.toEqual(before);
    const step = (/** @type {{x:number,z:number}} */ at, secs) => { for (let t = 0; t < secs; t += 0.05) ctl.update(0.05, at, t); };
    step({ x: 0.5, z: 0 }, 9);
    expect(said.some((l) => l.includes('Fern'))).toBe(true);
    expect(said.length).toBe(2); // the greeting, and "would you tell us a story"
    step(A.sitSpot(place), 7);
    expect(awards).toContainEqual(['errand', 'errand-lend']);
    expect(awards).toContainEqual(['gift', 'rolequest-wise-share']);
    ctl.dispose();
    expect(head.children.filter((c) => c.isMesh).map((c) => c.material.color?.getHex())).toEqual(before);
  });
});

describe('her grey muzzle', () => {
  it('is colour only: no triangle, no mesh is added, and it comes off again', () => {
    for (const simple of [true, false]) {
      const cat = buildCat('tabby', undefined, { simple, style: { base: 0x8a6a45, belly: 0xd2b98e, accent: 0x5a4129, scale: 1 } });
      const head = cat.userData.parts.head;
      const tris = () => { let n = 0; head.traverse((o) => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return n; };
      const meshes = () => { let n = 0; head.traverse((o) => { if (o.isMesh) n++; }); return n; };
      const t0 = tris(), m0 = meshes();
      const colours = () => head.children.filter((c) => c.isMesh).map((c) => [c.material.color.getHex(), c.geometry.getAttribute('color')?.array.slice(0, 600).join(',')]).flat();
      const was = colours();
      const off = greyMuzzle(head);
      expect(tris()).toBe(t0);
      expect(meshes()).toBe(m0);
      expect(colours()).not.toEqual(was);
      off(); off();
      expect(colours()).toEqual(was);
    }
  });
});

describe('the elder words', () => {
  const who = { mentor: 'Old Moss', name: 'Pip' };
  const all = () => [
    ...[['rq.el.ask.0', 'M'], ['rq.el.ask.1', 'M'], ['rq.el.ask.2', 'M'], ['rq.el.done.0'], ['rq.el.done.1'], ['rq.el.done.2', 'M'], ['rq.el.award'], ['rq.el.hello', 'F'], ['rq.el.guest', 'F'], ['rq.el.duty.ask', 'F'], ['rq.el.share', 'F']].map(([id, ...a]) => lineFor(id, ...a)),
    ...A.CLAN_PLACES.flatMap((t) => [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => storyFor(t, n)), ...[who, { mentor: 'Old Moss', name: null }].flatMap((w) => Object.values(ceremonyWords(t, w, 'el')))]),
  ];
  it('every line is a real, short sentence in each set, and names the role by the set in use', () => {
    const sets = inEachWordSet(() => { const l = all(); for (const s of l) { expect(s.length).toBeGreaterThan(3); expect(s.length).toBeLessThan(180); expect(s).not.toMatch(/undefined|\[object|rq\./); } return lineFor('rq.el.award'); });
    expect(new Set(sets).size).toBe(sets.length);
  });
  it('the everyday set says nothing only the family may say, and calls her a wise cat', () => {
    withOffWords(() => { for (const l of all()) expect(bannedIn(l), l).toBeNull(); expect(lineFor('rq.el.award')).toContain('wise cat'); });
  });
  it('eight different stories', () => { expect(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((n) => storyFor('woods', n))).size).toBe(8); });
});

describe('without ?rolequests=1', () => {
  it('the elder is the walk-count pick it was, not a quest', () => {
    setRoleQuestsForced(false);
    const p = createProgression(memoryStorage());
    p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
    p.state.totalWalks = 40;
    expect(roleCardModel(p.state).picks.find((r) => r.id === ELD)?.quest).toBeUndefined();
    setRoleQuestsForced(true);
    const on = roleCardModel(p.state).picks.find((r) => r.id === ELD);
    expect(on.quest).toBeTruthy();
    expect(roleCardModel(p.state).picks.filter((r) => r.id === ELD).length).toBe(1);
  });
  it('a held elder switches on and off like any role, and keeps her record', () => {
    const p = createProgression(memoryStorage());
    const id = p.createCustomCat({ name: 'Pickles', personality: 'keenNose', look: { coat: 'ginger', marks: 'black', pattern: 'solid', fur: 'short', eyes: 'green', size: 1 } });
    startQuest(p.state, id, ELD);
    for (const b of [0, 1, 2]) setDeed(p.state, id, ELD, b);
    p.state.catRoles[id] = { held: [ELD], on: ELD, quest: null, deeds: {} };
    expect(setRoleOn(p.state, id, null)).toBe(true);
    expect(rolesOf(p.state, id).held).toEqual([ELD]);
  });
});
