// The world map remembers and invites (wave 2, slice S4: life/memory.js, life/invite.js, life/figures.js): what each place
// remembers of the save, where it stands, who gets the one invitation, the pace and the rest of its movement, and the
// triangle allowances. Nothing is ever written to the save.
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { PLAZA_R } from '../src/worldwalk/graph.js';
import { createWorldScene } from '../src/worldwalk/scene.js';
import { boardScene } from '../src/worldwalk/boardstyle.js';
import { createMemory, drawMarks, layOut, marksFor } from '../src/worldwalk/life/memory.js';
import { createInvite, invitesFor, CALM_S, QUIET_MAX } from '../src/worldwalk/life/invite.js';
import { INVITE_ANGLES, MEMORY_ANGLES, ROAD_GAP, SPOT_R, freeSpots, frontSpot, roadAngles } from '../src/worldwalk/life/figures.js';
import * as pointer from '../src/nextjob/pointer.js';
import { JOB_SET } from '../src/jobs/jobset.js';
import { setJobsForced } from '../src/jobs/jobflag.js';
import { HAYLOFT } from '../src/placestory/mochi/next.js';
import { CLAN_COLOURS } from '../src/clancast.js';
import { setRaftForced } from '../src/raftflag.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';
import { readSource } from './helpers/readsrc.js';
import { MAP_TRI_ALLOWANCE } from './helpers/mapallowance.js';

beforeAll(() => { setTele(true); setTreehouse(true); setJungle(true); setJobsForced(true); });
afterAll(() => { setTele(null); setTreehouse(null); setJungle(null); setJobsForced(null); setRaftForced(null); });

const ids = Object.keys(CATALOG.areas);
const base = (o = {}) => /** @type {any} */ ({ edition: 'canon', points: 5000, area: 'neighborhood', walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' }, jobs: { done: {}, last: {}, album: {} }, placeStories: {}, ...o });
/** Every story told and every recipe job done: the most the map can remember. */
const everything = (o = {}) => base({
  jobs: { done: Object.fromEntries(JOB_SET.filter((r) => r.source === 'recipe').map((r) => [r.id, 1])), last: {}, album: {} },
  placeStories: { ...Object.fromEntries(['neighborhood', 'fair', 'house', 'lighthouse', 'docks', 'roofs', 'park', 'seaside', 'market'].map((p) => [p, { step: 9, done: 1 }])), longdry: { step: 9, done: 1 }, mochi: { flags: HAYLOFT.done } },
  reef: { step: 7 }, treehouse: { step: 7 }, jungle: { step: 7 }, moon: { step: 8 }, crystal: { step: 7 }, snowville: { step: 7 }, ...o,
});
const stopOf = (m, id) => m.stops.find((s) => s.id === id);
const kinds = (state, id) => marksFor(state, CATALOG, stopOf(walkMapModel(state, CATALOG), id)).map((x) => x.kind);
const fake = () => ({ domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} });
function sceneFor(state, make = createWorldScene) {
  const model = walkMapModel(state, CATALOG);
  const scene = make({ createRenderer: () => /** @type {any} */ (fake()) });
  scene.resize(800, 450);
  scene.setModel(model);
  const added = [];
  const api = scene.api, add = api.add, remove = api.remove;
  api.add = (o) => { added.push(o); add(o); };
  api.remove = (o) => { added.splice(added.indexOf(o), 1); remove(o); };
  return { model, scene, api, added, named: (n) => added.find((o) => o.name === n) };
}
const ctxFor = (api, o = {}) => /** @type {any} */ ({ scene: api, reduced: () => false, lite: false, redraw: vi.fn(), ...o });
const trisOf = (o) => { let n = 0; o.traverse((m) => { n += (m.geometry?.getAttribute('position')?.count ?? 0) / 3; }); return n; };

describe('what a place remembers', () => {
  it('nothing at a fresh place, and nothing at a shut one', () => {
    expect(kinds(base(), 'park')).toEqual([]);
    const shut = everything({ unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, points: 0 });
    const m = walkMapModel(shut, CATALOG);
    for (const s of m.stops.filter((x) => !x.open)) expect(marksFor(shut, CATALOG, s), s.id).toEqual([]);
  });
  it('a ribbon per finished job, five at most, and a lantern for a finished story', () => {
    const one = base({ jobs: { done: { 'park-picnic': 2 }, album: {} } });
    expect(marksFor(one, CATALOG, stopOf(walkMapModel(one, CATALOG), 'park'))).toEqual([{ kind: 'ribbons', n: 1 }]);
    expect(kinds(base({ placeStories: { park: { step: 3, done: 1 } } }), 'park')).toEqual(['lantern']);
    expect(kinds(base({ moon: { step: 8 } }), 'moon')).toContain('lantern');
    expect(kinds(base({ moon: { step: 2 } }), 'moon')).not.toContain('lantern');
  });
  it('the kitten: the Woods\' lost one, and at the Farm once Mochi has done the Hayloft', () => {
    expect(kinds(base({ jobs: { done: { 'woods-kitten': 1 }, album: {} } }), 'woods')).toContain('kitten');
    expect(kinds(base({ kitten: { stage: 3 } }), 'farm')).not.toContain('kitten'); // (home in the den is not a Farm memory)
    expect(kinds(base({ placeStories: { mochi: { flags: HAYLOFT.done } } }), 'farm')).toContain('kitten');
  });
  it('a complete place flies her group\'s colour, or a gold paw without one', () => {
    const flag = (s) => marksFor(s, CATALOG, stopOf(walkMapModel(s, CATALOG), 'park')).find((x) => x.kind === 'flag');
    expect(flag(everything()).colour).toBeNull();
    expect(flag(everything({ clanPick: { mine: 'river' } })).colour).toBe(CLAN_COLOURS.river);
    expect(flag(everything({ clanPick: { mine: '__proto__' } })).colour).toBeNull();
    expect(flag(base())).toBeUndefined();
  });
  it('the Seaside can be complete while its raft story is switched off', () => {
    setRaftForced(false);
    const done = Object.fromEntries(JOB_SET.filter((r) => r.place === 'seaside' && r.source === 'recipe').map((r) => [r.id, 1]));
    expect(kinds(base({ jobs: { done, album: {} } }), 'seaside')).toContain('flag');
    setRaftForced(true);
    expect(kinds(base({ jobs: { done, album: {} } }), 'seaside')).not.toContain('flag');
    setRaftForced(null);
  });
  it('reads the save and writes nothing', () => {
    const state = everything({ clanPick: { mine: 'woods' } });
    const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    const was = JSON.stringify(state);
    freeze(state);
    const m = walkMapModel(state, CATALOG);
    drawMarks(layOut(m, state, CATALOG));
    invitesFor(m, state, { pointer });
    expect(JSON.stringify(state)).toBe(was);
    for (const f of ['memory.js', 'invite.js', 'figures.js']) expect(readSource(`src/worldwalk/life/${f}`), f).not.toMatch(/localStorage|setItem|\bsave\(/);
  });
});

describe('where things stand', () => {
  it('on the plaza, off every road\'s way in, no two on one spot, and every mark finds room', () => {
    const state = everything();
    const m = walkMapModel(state, CATALOG);
    const list = layOut(m, state, CATALOG);
    for (const s of m.stops) {
      const mine = list.filter((x) => x.place === s.id);
      expect(mine.length, s.id).toBe(marksFor(state, CATALOG, s).length);
      expect(new Set(mine.map((x) => x.a)).size, s.id).toBe(mine.length);
      const roads = roadAngles(s, m.links);
      for (const x of mine) {
        expect(Math.hypot(x.x - s.x, x.z - s.z)).toBeCloseTo(SPOT_R, 6);
        expect(SPOT_R).toBeLessThan(PLAZA_R);
        for (const r of roads) expect(Math.abs(Math.atan2(Math.sin(x.a - r), Math.cos(x.a - r))), s.id).toBeGreaterThanOrEqual(ROAD_GAP);
      }
      // the waiting cat's spot: apart from every mark and every road
      const taken = freeSpots(s, m.links, MEMORY_ANGLES).slice(0, mine.filter((x) => x.kind !== 'flag').length).map((x) => x.a); // (unfinished: no flag)
      const front = frontSpot(s, m.links, taken);
      for (const a of [...roads, ...taken]) expect(Math.abs(Math.atan2(Math.sin(front.a - a), Math.cos(front.a - a))), `${s.id} front`).toBeGreaterThanOrEqual(ROAD_GAP);
    }
    for (const a of INVITE_ANGLES.slice(0, 3)) expect(MEMORY_ANGLES).not.toContain(a); // (the front is the waiting cat's)
  });
});

describe('the memory in the picture', () => {
  it('rebuilds only when what is remembered changes, lights with the windows, and stays within its allowance', () => {
    const r = sceneFor(everything({ clanPick: { mine: null } }));
    const f = createMemory(ctxFor(r.api));
    const body = r.named('map:memory'), glass = r.named('map:memory-glow');
    expect(body.visible).toBe(false);
    expect(f.tick).toBeUndefined();
    f.update(r.model, everything());
    expect(body.visible && glass.visible).toBe(true);
    expect(glass.material).toBe(r.api.glowMat);
    const geometry = body.geometry;
    f.update(walkMapModel(everything(), CATALOG), everything());
    expect(body.geometry).toBe(geometry);
    const tris = trisOf(body) + trisOf(glass);
    expect(tris).toBeGreaterThan(500);
    expect(tris).toBeLessThanOrEqual(MAP_TRI_ALLOWANCE.MEMORY);
    // five ribbons and every kind of mark on every place: still within it
    const most = r.model.stops.flatMap((s) => ['flag', 'lantern', 'ribbons'].map((kind) => ({ kind, colour: null, n: 5, place: s.id, a: 0, x: s.x, y: s.h, z: s.z })));
    const d = drawMarks(/** @type {any} */ (most));
    expect(d.soup.tris + d.glow.tris).toBeLessThanOrEqual(MAP_TRI_ALLOWANCE.MEMORY);
    f.update(r.model, base());
    expect(body.visible || glass.visible).toBe(false);
    f.dispose();
    expect(r.added).toEqual([]);
    r.scene.dispose();
  });
  it('adds nothing under the board style, and the gem stays', () => {
    const r = sceneFor(everything(), boardScene(null));
    const setCue = vi.spyOn(r.api, 'setCue');
    expect(createMemory(ctxFor(r.api))).toEqual({});
    expect(createInvite(ctxFor(r.api))).toEqual({});
    expect(setCue).not.toHaveBeenCalled();
    expect(r.added).toEqual([]);
    r.scene.dispose();
  });
});

describe('the invitations', () => {
  it('the map model marks the one new place she could open (the bird\'s)', () => {
    const s = base({ points: 120, walks: { neighborhood: 6, park: 3 }, unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park'] } });
    const m = walkMapModel(s, CATALOG);
    expect(m.stops.filter((x) => x.next).map((x) => x.id)).toEqual([m.wm.next.areaId]);
  });
  const owned = ['neighborhood', 'park', 'docks', 'seaside', 'woods'];
  const mid = (o = {}) => base({ points: 120, walks: { neighborhood: 6, park: 3, docks: 2, woods: 1, seaside: 2 }, unlocked: { cats: ['tabby'], accessories: [], areas: owned }, jobs: { done: { 'park-picnic': 2 }, album: {} }, ...o });

  it('one cat at the home screen\'s next place, at most two quiet signs elsewhere, a bird at the new place', () => {
    const s = mid(), m = walkMapModel(s, CATALOG);
    const who = invitesFor(m, s, { pointer });
    expect(who.cat).toBe(pointer.nextOpen(s, CATALOG, s.area).place);
    expect(who.quiet.length).toBe(QUIET_MAX);
    expect(who.quiet).not.toContain(who.cat);
    expect(new Set(who.quiet).size).toBe(who.quiet.length);
    expect(who.bird).toBe(m.stops.find((x) => x.next)?.id ?? null);
    expect(who.bird).not.toBeNull();
  });
  it('with jobs off, before the chunk comes or in the unfinished lesson: the bird alone', () => {
    const s = mid(), m = walkMapModel(s, CATALOG);
    for (const o of [{ pointer, jobs: false }, { pointer: null }]) expect(invitesFor(m, s, o)).toMatchObject({ cat: null, quiet: [] });
    expect(invitesFor(m, s, { pointer, jobs: false }).bird).not.toBeNull();
    const lesson = mid({ tutorial: { first: 'part' } });
    expect(invitesFor(m, lesson, { pointer })).toMatchObject({ cat: null, quiet: [] });
  });
  it('nothing at a complete place', () => {
    const s = everything(), m = walkMapModel(s, CATALOG);
    const who = invitesFor(m, s, { pointer });
    for (const id of [who.cat, who.bird, ...who.quiet].filter(Boolean)) expect(marksFor(s, CATALOG, stopOf(m, /** @type {string} */ (id))).map((x) => x.kind), id).not.toContain('flag');
    const stub = /** @type {any} */ ({ nextOpen: () => ({ place: 'park' }), placesNow: () => [{ place: 'park', story: null, open: ['x'], done: 0 }] });
    expect(invitesFor(m, s, { pointer: stub })).toMatchObject({ cat: null, quiet: [] });
  });
  it('placesNow keeps nextOpen\'s order: today\'s place first', () => {
    const s = mid({ area: 'docks' });
    const list = pointer.placesNow(s, CATALOG, 'docks');
    expect(list[0].place).toBe('docks');
    expect(list.map((p) => p.place).sort()).toEqual([...owned].sort());
  });

  const start = async (o = {}, state = mid()) => {
    const r = sceneFor(state);
    const ctx = ctxFor(r.api, o);
    const f = createInvite(ctx, { loadPointer: async () => pointer });
    f.update(r.model, state);
    await new Promise((done) => setTimeout(done, 0));
    return { ...r, ctx, f, cat: r.named('map:waiting-cat'), flyer: r.named('map:bird'), signs: r.named('map:signs') };
  };
  const run = (f, from, secs) => { let n = 0; for (let i = 0; i < secs * 60; i++) if (f.tick(1 / 60, from + i / 60)) n++; return n; };
  const places = (r) => JSON.stringify([r.flyer, r.cat].map((g) => { const out = []; g.traverse((o) => out.push(o.position.toArray(), o.rotation.toArray())); return out; }));

  it('hides the gem, shows them within the allowance, and draws again when the pointer arrives', async () => {
    const r = await start();
    expect(r.scene.cueShown).toBe(false);
    expect(r.cat.visible && r.flyer.visible && r.signs.visible).toBe(true);
    expect(r.ctx.redraw).toHaveBeenCalled();
    expect(trisOf(r.cat) + trisOf(r.flyer) + trisOf(r.signs)).toBeLessThanOrEqual(MAP_TRI_ALLOWANCE.INVITE);
    const geo = () => { const out = []; for (const g of [r.cat, r.flyer, r.signs]) g.traverse((o) => { if (o.geometry) out.push(o.geometry.uuid, o.geometry.getAttribute('position').version); }); return out; };
    const was = geo();
    run(r.f, 1, 5);
    expect(geo()).toEqual(was); // (nothing is rebuilt while it moves)
    r.f.dispose();
    expect(r.added).toEqual([]);
    expect(r.scene.cueShown).toBe(true);
  });
  it('moves about 30 times a second (15 on a slow device), then rests after a minute until a hand touches the map', async () => {
    for (const [lite, lo, hi] of [[false, 200, 305], [true, 110, 155]]) {
      const r = await start({ lite });
      const n = run(r.f, 0, 10);
      expect(n, `lite ${lite}`).toBeGreaterThanOrEqual(lo);
      expect(n, `lite ${lite}`).toBeLessThanOrEqual(hi);
      expect(run(r.f, CALM_S + 1, 1)).toBeLessThanOrEqual(1); // (the one frame that puts them to rest)
      expect(run(r.f, CALM_S + 3, 5)).toBe(0);
      r.f.intents([{ zoom: 1 }]);
      expect(run(r.f, CALM_S + 9, 2)).toBeGreaterThan(10);
    }
  });
  it('a tap or a key on the map wakes them too', async () => {
    const root = new EventTarget();
    const r = await start({ root });
    run(r.f, 0, 1);
    for (const [k, at] of [['pointerdown', 100], ['keydown', 300]]) {
      run(r.f, at, 1);
      expect(run(r.f, at + 2, 2), `${k} before`).toBe(0);
      root.dispatchEvent(new Event(k));
      expect(run(r.f, at + 5, 2), k).toBeGreaterThan(10);
    }
    r.f.dispose();
  });
  it('is still under reduced motion', async () => {
    const r = await start({ reduced: () => true });
    const was = places(r);
    expect(run(r.f, 0, 10)).toBe(0);
    expect(places(r)).toBe(was);
  });
  it('is put away when the map is zoomed far out', async () => {
    const r = await start();
    r.scene.setOverview(true);
    for (let i = 0; i < 600; i++) r.scene.step(1 / 60);
    expect(r.f.tick(1 / 60, 1)).toBe(true);
    expect(r.cat.visible || r.flyer.visible || r.signs.visible).toBe(false);
    expect(run(r.f, 2, 3)).toBe(0);
    r.scene.setOverview(false);
    for (let i = 0; i < 600; i++) r.scene.step(1 / 60);
    expect(r.f.tick(1 / 60, 6)).toBe(true);
    expect(r.cat.visible).toBe(true);
  });
  it('a pointer that cannot be fetched leaves the bird, and is tried again at the next update', async () => {
    const s = mid(), r = sceneFor(s);
    const load = vi.fn(async () => { throw new Error('offline'); });
    const f = createInvite(ctxFor(r.api), { loadPointer: load });
    f.update(r.model, s);
    await new Promise((done) => setTimeout(done, 0));
    expect(r.named('map:waiting-cat').visible).toBe(false);
    expect(r.named('map:bird').visible).toBe(true);
    f.update(r.model, s);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
