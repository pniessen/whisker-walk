// The Old House story, "Drawings from Strange Corners" (src/placestory/house/): where everything is and whether she can get there, the spot check, the
// look-alike corners, the old cat on her cushion, and a bot that plays the whole story through on real walks.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument, anything } from './helpers/walkharness.js';
import { canvasStub, budgetOf, trianglesOf } from './helpers/growriver.js';
import { floodTraversal } from './helpers/traversalflood.js';
import { bannedIn, withOffWords } from './helpers/offwords.js';
import * as S from '../src/placestory/house/spots.js';
import { WORDS } from '../src/placestory/house/words.js';
import { PICTURES, paintPicture } from '../src/placestory/house/pictures.js';
import { buildHouseThings } from '../src/placestory/house/things.js';
import { createDrawingCard, cardPlace } from '../src/placestory/house/card.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { STORY_CARDS } from '../src/placestory/cards.js';
import { STORY_TEXT } from '../src/ui/storycardwords.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { writePlaceStory } from '../src/placestory/change.js';
import { mergePlaceStories } from '../src/placestory/merge.js';
import { cleanRecord } from '../src/placestory/save.js';
import { CATALOG } from '../src/progression.js';
import { buildCat } from '../src/cat/model.js';
import { viewForward } from '../src/catcam.js';
import { mulberry32 } from '../src/rng.js';

// A solo walk's seed comes from Math.random, and whether she dreams on it comes from the seed. A test that counts walks sets its own source here (null: the game's).
const walkSeeds = vi.hoisted(() => ({ source: /** @type {(() => number) | null} */ (null), drawn: 0 }));
vi.mock('../src/game/walkresume.js', async (importOriginal) => {
  const real = /** @type {typeof import('../src/game/walkresume.js')} */ (await importOriginal());
  return { ...real, newWalkSeed: () => { if (!walkSeeds.source) return real.newWalkSeed(); walkSeeds.drawn += 1; return real.newWalkSeed(walkSeeds.source); } };
});

vi.stubGlobal('document', canvasStub);
const { houseMovesArea } = await import('../src/world/housemoves.js');
const { isWalkableAt } = await import('../src/player.js');
const { BASE_ABILITIES } = await import('../src/traversal.js');
const { HOUSE_KITTEN_HOME, HOUSE_DOORWAYS, HOUSE_STAIRS } = await import('../src/world/houseplan.js');
const J = await import('../src/jobs/places/housedata.js');
vi.unstubAllGlobals();

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const deg = Math.PI / 180;
const turned = (face, a) => ({ x: face[0] * Math.cos(a) - face[1] * Math.sin(a), z: face[0] * Math.sin(a) + face[1] * Math.cos(a) });

describe('the spot check', () => {
  const spot = S.CORNERS[0].spot;
  const paws = (off, y = spot.y) => ({ x: spot.x + off, y, z: spot.z });
  const way = (a) => turned(spot.face, a * deg);
  it('passes at 1.1 m and 44 degrees; fails at 1.4 m, at 50 degrees and at the wrong height', () => {
    expect(S.onSpot(spot, paws(1.1), way(44))).toBe(true);
    expect(S.onSpot(spot, paws(1.1), way(-44))).toBe(true);
    expect(S.onSpot(spot, paws(1.4), way(0))).toBe(false);
    expect(S.onSpot(spot, paws(0), way(50))).toBe(false);
    expect(S.onSpot(spot, paws(0, spot.y + 0.6), way(0))).toBe(false);
    expect(S.onSpot(spot, paws(0, spot.y + 0.4), way(0))).toBe(true);
  });
  it('tries the cat and the camera, and the closer one counts', () => {
    expect(S.onSpot(spot, paws(0), way(180), way(10))).toBe(true);
    expect(S.onSpot(spot, paws(0), way(10), way(180))).toBe(true);
    expect(S.onSpot(spot, paws(0), way(180), way(90))).toBe(false);
    expect(S.onSpot(spot, paws(0), way(180), null)).toBe(false);
  });
  it('facingOf is the way a cat group looks, and yawOf its inverse', () => {
    for (const yaw of [0, 1, -2, 3]) {
      const f = S.facingOf(yaw);
      expect(S.yawOf(f.x, f.z)).toBeCloseTo(yaw, 6);
      const v = viewForward(yaw);
      expect([v.x, v.z]).toEqual([expect.closeTo(f.x, 9), expect.closeTo(f.z, 9)]);
    }
  });
});

describe('the corners', () => {
  it('each has a look-alike corner, of the same height, where meowing is wrong', () => {
    expect(S.CORNERS).toHaveLength(5);
    for (const c of S.CORNERS) {
      expect(c.like.y, c.id).toBe(c.spot.y);
      expect(S.onSpot(c.spot, c.like, { x: c.like.face[0], z: c.like.face[1] }), c.id).toBe(false);
      expect(Math.hypot(c.like.x - c.spot.x, c.like.z - c.spot.z), c.id).toBeGreaterThan(S.SPOT.near);
    }
  });
  it('none is within greeting reach of Old Thimble, and each drawing is its own picture', () => {
    for (const c of [...S.CORNERS, ...S.NAPS]) expect(Math.hypot(c.spot.x - S.CAT_AT.x, c.spot.z - S.CAT_AT.z), c.id).toBeGreaterThan(S.SPOT.greet + S.SPOT.near);
    const ids = [...S.CORNERS.map((c) => c.id), 'torn', ...S.NAPS.map((c) => c.id)];
    expect(Object.keys(PICTURES).sort()).toEqual([...ids].sort());
    const calls = [];
    const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => { t[k] = v; return true; } });
    for (const id of ids) {
      calls.length = 0;
      paintPicture(g, id);
      expect(calls.length, id).toBeGreaterThan(10);
      expect(calls.flat().filter((v) => typeof v === 'number').every(Number.isFinite), id).toBe(true);
    }
  });
  it('a merged or stale slot is put right by the flags', () => {
    expect(S.cleanSlot(1, 0)).toBe(1);
    expect(S.cleanSlot(1, 1)).toBe(0);
    expect(S.cleanSlot(2, 1)).toBe(2);
    expect(S.cleanSlot(3, 0)).toBe(0);
    expect(S.cleanSlot(S.TORN, 31)).toBe(S.TORN);
    expect(S.cleanSlot(S.TORN, 31 | S.BIT.passage)).toBe(0);
    expect(S.cleanSlot(S.NAP_SLOT, 31)).toBe(0);
    expect(S.cleanSlot(S.NAP_SLOT + 2, 63)).toBe(S.NAP_SLOT + 2);
  });
  it('a hint names an unfound thing, or nothing', () => {
    expect(S.hintFor(() => 0, [], () => 0)).toBe('hall');
    const all = () => 1;
    const gold = S.GOLD.map((g) => g.id);
    expect(S.hintFor(all, gold, () => 0.5)).toBeNull();
    expect(S.hintFor(all, gold.filter((g) => g !== 'gm-house-3'), () => 0.99)).toBe('cellar');
    expect(S.hintFor((k) => (k === 'house-find-window' ? 0 : 1), gold, () => 0)).toBe('attic');
  });
});

// A phone held upright (390 x 844, the walk's 70 degree view) sees about 18 degrees to each side. What a drawing shows to settle it must be in that.
describe('on a phone held upright', () => {
  const HALF = Math.atan(Math.tan(35 * deg) * (390 / 844)) / deg;
  const BACK = 4.5; // the follow camera's distance behind her
  // degrees off the middle of the view of a thing in the house, seen from a spot facing its way
  const off = (spot, face, thing) => {
    const dx = thing.x - (spot.x - face[0] * BACK), dz = thing.z - (spot.z - face[1] * BACK);
    return Math.abs(Math.atan2(dx * -face[1] + dz * face[0], dx * face[0] + dz * face[1])) / deg;
  };
  const colours = (id) => new Set(PICTURES[id].map((s) => s[1]));
  const high = S.CORNERS.find((c) => c.id === 'high').spot;
  const barrels = S.CORNERS.find((c) => c.id === 'barrels').spot;

  it('from the bookcase top the globe is well inside the view (it was at its very edge facing due south), the desk and rug too', () => {
    const globe = { x: -5.2, z: 10.9 };
    expect(off(high, [0, 1], globe)).toBeGreaterThan(HALF - 1);
    for (const thing of [globe, { x: -9, z: 11.55 }, { x: -9.2, z: 7.2 }, { x: -9, z: 10.5 }]) expect(off(high, high.face, thing)).toBeLessThan(HALF - 4);
    // a child who faces due south, as the room runs, is still right
    expect(S.onSpot(high, high, { x: 0, z: 1 })).toBe(true);
  });
  it('the barrels drawing shows the boxes ahead, and not the lamp that stands behind her', () => {
    expect(off(barrels, barrels.face, { x: 28.95, z: -0.85 })).toBeLessThan(HALF - 4); // the crates
    expect((21.6 - barrels.x) * barrels.face[0]).toBeLessThan(0); // the cellar lantern is behind her
    expect(colours('barrels').has('#f2b632')).toBe(false); // no lamp light in it
  });
  it('the drawing card stands above the put-it-away prompt, and smaller on a short screen', () => {
    const upright = cardPlace(true, 844);
    expect(upright.row).toBe(false);
    expect(upright.bottom).toContain('298px'); // the touch prompt: 222 px up and up to 68 px tall
    expect(cardPlace(false, 900).bottom).toContain('196px'); // with a keyboard, over a hint: 128 px up
    expect(cardPlace(true, 390)).toMatchObject({ row: true, bottom: expect.stringContaining('164px') });
    const made = [];
    const el = () => { const e = { style: {}, children: [], appendChild: (c) => e.children.push(c), remove() {} }; made.push(e); return e; };
    const doc = { body: { ...el(), classList: { contains: (n) => n === 'touch-mode' } }, defaultView: { innerHeight: 844 }, createElement: el, getElementById: () => null };
    const card = createDrawingCard(doc);
    card.open('chair');
    const root = doc.body.children[0];
    expect(root.style.bottom).toBe(upright.bottom);
    expect(root.style.top).toBeUndefined();
    card.close();
  });
});

describe('getting there, with no skills', () => {
  let area;
  let flood;
  let home;
  beforeAll(() => {
    area = houseMovesArea();
    flood = floodTraversal(area, { abilities: BASE_ABILITIES });
    home = flood.regionAt(area.spawn.x, area.spawn.z);
  });
  const reach = (p, what) => {
    const r = flood.regionAt(p.x, p.z, p.y);
    expect(r, what).toBeGreaterThanOrEqual(0);
    expect(flood.reachable(home).has(r), what).toBe(true);
    expect(area.ground.y(p.x, p.z), what).toBeCloseTo(p.y, 1);
    expect(isWalkableAt(area, p.x, p.z), what).toBe(true);
  };
  it('every drawing spot, its look-alike, her cushion and both little doors', () => {
    for (const c of S.CORNERS) { reach(c.spot, c.id); reach(c.like, `${c.id} like`); }
    for (const c of S.NAPS) reach(c.spot, c.id);
    for (const [id, d] of Object.entries(S.DOORS)) {
      reach({ ...d.step, y: d.y }, `${id} step`);
      reach({ ...d.land, y: d.y }, `${id} land`);
      expect(Math.hypot(d.land.x - d.step.x, d.land.z - d.step.z), id).toBeGreaterThan(S.DOOR.through);
    }
    reach({ x: S.CAT_AT.x - 0.9, z: S.CAT_AT.z + 0.6, y: 0 }, 'beside her');
  });
  it('the cushion is off Mochi’s circle, her job routes and the robin’s way, and blocks no stair or doorway', () => {
    const c = S.CAT_AT;
    const clear = S.SEAT.r + 0.5;
    expect(Math.hypot(c.x - HOUSE_KITTEN_HOME.x, c.z - HOUSE_KITTEN_HOME.z)).toBeGreaterThan(3 + clear);
    const seg = (a, b) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(c.x - a.x - dx * t, c.z - a.z - dz * t);
    };
    const ways = [J.ROUTE_STAIR, J.ROUTE_UP, J.ROUTE_DOWN, [J.ROBIN_AT, ...J.ROBIN_WAY, J.ROBIN_HOME], [J.SPAWN, J.STAIR_FOOT]];
    for (const way of ways) {
      const pts = way.map((p, i) => (way.sides ? J.routeTarget(way, i) : p));
      for (let i = 1; i < pts.length; i++) expect(seg(pts[i - 1], pts[i])).toBeGreaterThan(clear);
    }
    for (const d of HOUSE_DOORWAYS) expect(Math.hypot(c.x - d.x, c.z - d.z), d.id).toBeGreaterThan(d.width / 2 + clear);
    const main = HOUSE_STAIRS.find((s) => s.id === 'main');
    expect(c.x - S.SEAT.r).toBeGreaterThan(main.width / 2 + 0.7);
    // with her there, the same places are still reached on foot
    const shut = { ...houseMovesArea() };
    shut.colliders = [...shut.colliders, { x: c.x, z: c.z, r: S.SEAT.r }];
    const walkable = floodTraversal(shut, { abilities: BASE_ABILITIES });
    expect(walkable.regionAt(shut.spawn.x, shut.spawn.z)).toBeGreaterThanOrEqual(0);
    for (const p of [{ x: 0, z: 2.6 }, { x: 4.6, z: 7 }, { x: -4.6, z: 7 }]) expect(isWalkableAt(shut, p.x, p.z)).toBe(true);
  });
});

describe('its things', () => {
  it('Old Thimble is a full cat with nothing on, casting no shadow; the rest is small', () => {
    const things = buildHouseThings(() => 0);
    const cat = budgetOf([things.cat], { castsFromBox: () => true, isTransparentMat: () => false });
    const props = budgetOf(things.all.filter((o) => o !== things.cat), { castsFromBox: () => true, isTransparentMat: (m) => m.transparent });
    if (process.env.BUDGET_LOG) console.log('old cat', JSON.stringify(cat), 'story props', JSON.stringify(props));
    expect(cat.casters).toBe(0);
    expect(cat.triangles).toBeGreaterThan(trianglesOf(buildCat('tabby', undefined, { simple: true })));
    expect(cat.triangles).toBeLessThanOrEqual(9600);
    expect(cat.meshes).toBeLessThanOrEqual(29);
    expect(props.casters).toBe(0);
    expect(props.triangles).toBeLessThanOrEqual(1000);
    expect(props.meshes).toBeLessThanOrEqual(6); // 29 + 6: the house's mesh figure may grow by 35 at most
    for (const o of things.all) expect(o.userData).toMatchObject({ houseDetail: true });
  });
  it('freeing her frees nothing another cat uses', () => {
    const own = (o) => { const set = new Set(); o.traverse((m) => { if (m.geometry) set.add(m.geometry); for (const x of [m.material].flat()) if (x) set.add(x); }); return set; };
    const old = own(buildHouseThings(() => 0).cat);
    const player = own(buildCat('tabby'));
    expect([...old].filter((x) => player.has(x))).toEqual([]);
  });
});

describe('words, card and reward', () => {
  it('the usual house card no longer promises her; the story’s cards do', () => {
    expect(STORY_TEXT.house.ch.intro.join(' ')).not.toMatch(/old house cat/i);
    const c = STORY_CARDS.house;
    expect(c.preview).toBe('The old house cat has found a drawing of this house. Walk up to her in the hall.');
    for (const lines of [c.soFar(rec({ step: 1 })), c.done]) {
      expect(lines.join(' ')).toMatch(/hall/);
      expect(lines.join(' ')).toMatch(/hint/);
    }
  });
  it('says nothing from the series, and is plain', () => {
    withOffWords(() => {
      const texts = Object.values(WORDS).map((w) => (typeof w === 'function' ? w('cellar') : w));
      expect(texts.flatMap((t) => bannedIn(t) ?? []).filter(Boolean)).toEqual([]);
    });
  });
  it('the blue ribbon is a thing to wear, owned with its keepsake', () => {
    expect(CATALOG.accessories.blueribbon).toMatchObject({ name: 'Blue Ribbon', slot: 'collar', price: 0, prize: true, story: 'house' });
    const state = { placeStories: {}, unlocked: { accessories: [] } };
    writePlaceStory(state, 'house', { keeps: 1 });
    expect(state.unlocked.accessories).toContain('blueribbon');
    expect(buildCat('tabby', { collar: 'blueribbon' })).toBeTruthy();
    expect(PLACE_STORIES.house.quiet).toBeUndefined();
  });
  it('two devices keep every corner either found', () => {
    const a = { house: rec({ step: 2, flags: 0b11, slot: [3] }) };
    const b = { house: rec({ step: 1, flags: 0b100000000, slot: [2] }) };
    const out = mergePlaceStories(a, b, undefined, false).house;
    expect(out.flags).toBe(0b100000011);
    expect(S.cleanSlot(out.slot[0], out.flags)).toBe(out.slot[0] === 3 ? 3 : 0);
  });
});

describe('the story on real walks', () => {
  beforeAll(() => areas.ensureAll(['house']));
  beforeEach(async () => {
    globalThis.document = fakeDocument();
    document.body.ownerDocument = document; // (a skill learned at a walk's end shows its card)
    await loadPlaceStory('house', false);
  });
  afterEach(() => { delete globalThis.document; walkSeeds.source = null; });

  // a walk in the house with a stand-in player (the view's yaw) and the sounds, lines and levels noted
  function atHouse(save = () => {}) {
    const view = { yaw: 0 };
    const player = anything({ forward: () => viewForward(view.yaw), setViewYaw: (v) => { view.yaw = v; } });
    const h = walkHarness({ player, save: (p) => { p.state.unlocked.areas.push('house'); p.setArea('house'); save(p); } });
    return { ...h, view };
  }
  function play(h, opts = {}) {
    h.w.startWalk({ areaOverride: 'house', ...opts });
    const session = h.getSession();
    expect(session.story).toBeTruthy();
    const host = session.story.host;
    const said = [];
    const meows = [];
    const purrs = [];
    host.walk.hud.toast = (t, _p, o) => { said.push(t); o?.onShown?.(); };
    host.walk.audio = anything({ meow: (...a) => meows.push(a), purr: (...a) => purrs.push(a) });
    const cat = session.cat;
    let t = 0;
    const run = (secs = 0.05, dt = 0.05) => { for (let s = 0; s < secs - 1e-9; s += dt) { t += dt; session.story.update(dt, t, cat.position); } };
    const put = (p, face, camYaw = null) => {
      cat.position.set(p.x, p.y, p.z);
      cat.rotation.y = face ? S.yawOf(face[0], face[1]) : cat.rotation.y;
      h.view.yaw = camYaw ?? cat.rotation.y;
      session.perched = null;
      run();
    };
    const offer = () => { let line = null; session.story.offer({ cat }, (l) => { line = l; }); return line; };
    const state = () => h.progression.state.placeStories.house ?? rec();
    const old = () => session.scene.getObjectByName('housestory:oldcat');
    const besideHer = () => put({ x: S.CAT_AT.x - 1, y: 0, z: S.CAT_AT.z + 0.4 }, [1, 0]);
    const takeDrawing = () => { besideHer(); expect(offer()).toBe(WORDS.look); session.story.interact(); expect(offer()).toBe(WORDS.away); session.story.interact(); };
    const meowAt = (s) => { put(s, s.face); session.story.meow(cat.position); };
    return { session, host, said, meows, purrs, run, put, offer, state, old, besideHer, takeDrawing, meowAt, cat };
  }
  // the house's wall sections that stand between the camera and the cat
  function wallsBetween(session, camera) {
    const head = session.cat.position.clone().add(new THREE.Vector3(0, 0.35, 0));
    const ray = new THREE.Raycaster(camera.position, head.clone().sub(camera.position).normalize(), 0.05, camera.position.distanceTo(head) - 0.3);
    session.scene.updateMatrixWorld(true);
    const walls = [];
    session.scene.traverse((o) => { if (o.isMesh && o.visible && /wall/i.test(o.name)) walls.push(o); });
    expect(walls.length).toBeGreaterThan(10);
    return ray.intersectObjects(walls, false).map((hit) => hit.object.name);
  }
  const solveAll = (g) => { for (const c of S.CORNERS) { g.takeDrawing(); g.meowAt(c.spot); } };

  it('gives one hint a walk when walked up to, and offers the drawing only beside her', () => {
    const h = atHouse();
    const g = play(h);
    expect(g.old()).toBeTruthy();
    expect(g.session.areaData.colliders.some((c) => c.oldCat)).toBe(true);
    g.put({ x: -9, y: 0, z: 7 });
    expect(g.said).toEqual([]);
    expect(g.offer()).toBeNull();
    g.session.story.interact();
    expect(h.progression.state.placeStories.house).toBeUndefined();
    g.besideHer();
    expect(g.said).toHaveLength(1);
    expect(g.said[0]).toMatch(/Old Thimble turns her ears: something .* still waiting/);
    g.put({ x: -9, y: 0, z: 7 });
    g.besideHer();
    expect(g.said).toHaveLength(1);
    h.w.endWalk();
    expect(g.old()).toBeUndefined();
    expect(g.session.areaData.colliders.some((c) => c.oldCat)).toBe(false);
  }, 90_000);

  it('purrs when there is nothing left to find', () => {
    const h = atHouse((p) => { for (const x of S.GOLD) p.recordGolden(x.id); });
    const g = play(h);
    g.host.walk.log.count = () => 1;
    g.besideHer();
    expect(g.said).toEqual([WORDS.purr]);
    expect(g.purrs.length).toBe(1);
    h.w.endWalk();
  }, 90_000);

  it('a wrong meow sends the drawing back with a mew and a line; two misses turn her head, and she stays put', () => {
    const h = atHouse();
    const g = play(h);
    g.takeDrawing();
    expect(g.state().slot[0]).toBe(1);
    g.said.length = 0;
    g.meowAt(S.CORNERS[0].like);
    expect(g.state().slot[0]).toBe(0);
    expect(g.state().flags).toBe(0);
    expect(g.said).toEqual([WORDS.wrong]);
    g.run(1);
    expect(g.meows.at(-1)[0]).toBeGreaterThan(0.5); // loud, with no falling off with distance: heard on every floor
    // a meow with no drawing in mind is no guess
    g.meowAt(S.CORNERS[0].spot);
    expect(g.state().flags).toBe(0);
    g.takeDrawing();
    g.meowAt(S.CORNERS[0].like);
    expect(g.session.story.host).toBeTruthy();
    g.put({ x: -9, y: 0, z: 7 });
    g.run(4);
    const old = g.old();
    expect(old.position.x).toBe(S.CAT_AT.x);
    expect(old.position.z).toBe(S.CAT_AT.z);
    const want = S.yawOf(S.LOOKS.library.x - S.CAT_AT.x, S.LOOKS.library.z - S.CAT_AT.z);
    expect(old.rotation.y).toBeCloseTo(want, 1);
    h.w.endWalk();
  }, 90_000);

  it('a meow by her is a greeting, a meow during a job is the job’s, and the camera’s facing alone is enough', () => {
    const h = atHouse();
    const g = play(h);
    g.takeDrawing();
    g.said.length = 0;
    g.besideHer();
    g.session.story.meow(g.cat.position);
    expect(g.purrs.length).toBeGreaterThan(0);
    g.session.job = { active: true, dispose() {}, update() {} };
    g.meowAt(S.CORNERS[0].like);
    g.session.job = null;
    expect(g.state().slot[0]).toBe(1);
    expect(g.said.filter((l) => l === WORDS.wrong)).toEqual([]);
    const s = S.CORNERS[0].spot;
    g.put(s, [1, 0], S.yawOf(s.face[0], s.face[1]));
    g.session.story.meow(g.cat.position);
    expect(g.state().flags).toBe(1);
    h.w.endWalk();
  }, 90_000);

  it('a right meow during a job is answered in the world, with no words and no step: the old cat looks up and chirps, and it counts once the job is over', () => {
    const h = atHouse();
    const g = play(h);
    g.takeDrawing();
    g.said.length = 0;
    const spot = S.CORNERS[0].spot;
    const old = g.old();
    const off = (yaw) => Math.abs(Math.atan2(Math.sin(old.rotation.y - yaw), Math.cos(old.rotation.y - yaw)));
    g.session.job = { active: true, dispose() {}, update() {} };
    g.put({ x: -9, y: 0, z: 7 });
    g.run(10); // (her one hint of the walk has worn off: she is settled)
    expect(off(S.CAT_YAW)).toBeLessThan(0.05);
    const before = g.meows.length;
    g.meowAt(S.CORNERS[0].like); // the wrong place: nothing, as ever
    g.run(1.5);
    expect(g.meows.length).toBe(before);
    g.meowAt(spot);
    g.run(1.5);
    expect(g.meows.length).toBe(before + 1);
    expect(g.meows.at(-1)[1]).toBeGreaterThan(1); // not the low mew of a wrong guess
    g.run(1); // (she turns at her own slow pace)
    const want = S.yawOf(spot.x - S.CAT_AT.x, spot.z - S.CAT_AT.z);
    expect(off(want)).toBeLessThan(0.1); // turned her way
    expect(g.said).toEqual([]);
    expect(g.state().flags).toBe(0);
    expect(g.state().slot[0]).toBe(1); // the drawing is still in hand
    g.run(5);
    expect(off(S.CAT_YAW)).toBeLessThan(0.05); // and she settles again
    g.session.job = null;
    g.meowAt(spot);
    expect(g.state().flags).toBe(1);
    h.w.endWalk();
  }, 90_000);

  it('the drawing closes by the buttons and by walking away; a meow that closes it is no guess', () => {
    const h = atHouse();
    const g = play(h);
    const show = () => { g.besideHer(); g.session.story.interact(); expect(g.offer()).toBe(WORDS.away); };
    show();
    g.session.story.meow(g.cat.position);
    expect(g.offer()).toBe(WORDS.look);
    show();
    expect(g.session.story.jump()).toBe(true);
    expect(g.session.story.jump()).toBe(false);
    show();
    g.put({ x: -9, y: 0, z: 7 });
    g.besideHer();
    expect(g.offer()).toBe(WORDS.look);
    expect(g.state().slot[0]).toBe(1);
    h.w.endWalk();
  }, 90_000);

  it('a bot plays it through: five corners, the torn drawing, the latch, the passage both ways, the ribbon', () => {
    const h = atHouse();
    const g = play(h);
    g.said.length = 0;
    const paid = [];
    g.host.walk.log.awardOnce = (type, key) => { paid.push([type, key]); return 25; };
    solveAll(g);
    expect(g.state()).toMatchObject({ step: 5, done: 0, flags: 31 });
    expect(g.state().slot[0]).toBe(0);
    expect(g.session.scene.getObjectByName('housestory:marks:cellar').visible).toBeDefined();

    g.takeDrawing();
    expect(g.state().slot[0]).toBe(S.TORN);
    const K = S.DOORS.kitchen;
    const A = S.DOORS.attic;
    const atDoor = (d) => g.put({ ...d.step, y: d.y }, [-d.out[0], -d.out[1]]);
    // before the latch: the kitchen door will not open, and walking into either goes nowhere
    atDoor(K);
    g.run(1.5);
    expect(g.cat.position.x).toBeCloseTo(K.step.x, 5);
    expect(g.offer()).toBe(WORDS.latched);
    g.session.story.interact();
    expect(g.said.at(-1)).toBe(WORDS.stuck);
    atDoor(A);
    expect(g.offer()).toBeNull();
    g.session.story.meow(g.cat.position); // no wrong-meow rule here
    g.run(1.5);
    expect(g.said.at(-1)).toBe(WORDS.below);
    expect(g.offer()).toBe(WORDS.lift);
    g.session.story.interact();
    expect(g.state()).toMatchObject({ step: 6, done: 1, flags: 63, keeps: 1 });
    expect(paid).toEqual([['quest', 'placestory-house']]);
    expect(h.progression.state.unlocked.accessories).toContain('blueribbon');
    expect(g.said.at(-1)).toBe(WORDS.done);
    g.run(1);
    expect(g.cat.position.y).toBeCloseTo(4.2, 5); // she is standing right there: it waits until she steps away

    g.put({ x: -19, y: 4.2, z: -9 });
    // a job shuts it
    g.session.job = { active: true, dispose() {}, update() {} };
    atDoor(A);
    g.run(1.5);
    expect(g.cat.position.y).toBeCloseTo(4.2, 5);
    g.session.job = null;
    g.put({ x: -19, y: 4.2, z: -9 });
    atDoor(A);
    g.run(1);
    expect([g.cat.position.x, g.cat.position.y, g.cat.position.z]).toEqual([K.land.x, 0, K.land.z]);
    expect(g.session.areaLife.drawing.current).toBe('ground');
    expect(wallsBetween(g.session, h.camera)).toEqual([]);
    expect(S.facingOf(g.cat.rotation.y).x).toBeCloseTo(K.out[0], 6);
    g.run(1);
    expect(g.cat.position.y).toBe(0);
    atDoor(K);
    g.run(1);
    expect([g.cat.position.x, g.cat.position.z]).toEqual([A.land.x, A.land.z]);
    expect(g.cat.position.y).toBeCloseTo(4.2, 5);
    expect(g.session.areaLife.drawing.current).toBe('attic');
    expect(wallsBetween(g.session, h.camera)).toEqual([]);
    h.w.endWalk();
  }, 90_000);

  it('hides her with the ground floor: from the attic, the wing and back', () => {
    const h = atHouse();
    const g = play(h);
    const camera = h.camera;
    const settle = (x, y, z, back = 4) => {
      g.cat.position.set(x, y, z);
      camera.position.set(x, y + 3, z + back);
      g.session.areaLife.settle(g.cat.position, camera);
      g.run();
    };
    const shown = () => ['housestory:oldcat', 'housestory:cushion'].map((n) => g.session.scene.getObjectByName(n).visible);
    settle(0, 0, 9);
    expect(shown()).toEqual([true, true]);
    settle(-19, 4.2, -10, -4); // looking south at the attic door
    expect(shown()).toEqual([false, false]);
    expect(g.session.scene.getObjectByName('housestory:door:attic').visible).toBe(true);
    settle(20, 0, 7); // in the living room, beyond the parlour
    expect(shown()).toEqual([false, false]);
    settle(13, 0, 7); // at the parlour's east door: the hall's furniture steps back, and so does she
    expect(g.session.areaLife.drawing.near.size).toBeGreaterThan(0);
    expect(shown()).toEqual([false, false]);
    settle(0, 0, 9);
    expect(shown()).toEqual([true, true]);
    h.w.endWalk();
  }, 90_000);

  it('a walk begun again keeps the corners, marks, passage and the drawing in hand; the next walk is unharmed', () => {
    const h = atHouse((p) => p.savePlaceStory((s) => writePlaceStory(s, 'house', { step: 2, flags: 3, slot: [0, 3] })));
    const g = play(h);
    expect(g.state().slot[0]).toBe(3);
    expect(g.session.scene.getObjectByName('housestory:marks:ground').visible).toBe(true);
    expect(g.session.scene.getObjectByName('housestory:marks:attic').visible).toBe(false);
    g.meowAt(S.CORNERS[2].spot); // the drawing in hand: no need to look again
    expect(g.state().flags).toBe(7);
    h.w.endWalk();
    const again = play(h);
    expect(again.state().flags).toBe(7);
    expect(again.old()).toBeTruthy();
    let meshes = 0;
    again.session.cat.traverse((o) => { if (o.isMesh) meshes += 1; });
    expect(meshes).toBeGreaterThan(20);
    again.takeDrawing();
    expect(again.state().slot[0]).toBe(4);
    h.w.endWalk();
  }, 90_000);

  it('once done, she dreams on about every second walk; waking her shows it, and finding it earns a purr', () => {
    const done = (p) => p.savePlaceStory((s) => writePlaceStory(s, 'house', { step: 6, done: true, flags: 63, keeps: 1 }));
    const h = atHouse(done);
    walkSeeds.source = mulberry32(6); // the same walks every run, so no luck in the count (8 of these 16 dream)
    walkSeeds.drawn = 0;
    let dreams = 0;
    const walks = 16;
    for (let i = 0; i < walks; i++) {
      const g = play(h);
      if (g.session.story.host) {
        g.besideHer();
        if (g.offer() === WORDS.wake) dreams += 1;
      }
      h.w.endWalk();
    }
    expect(walkSeeds.drawn).toBe(walks); // (every walk's seed was ours)
    expect(dreams).toBeGreaterThanOrEqual(3);
    expect(dreams).toBeLessThanOrEqual(13);
    // a walk with a dream
    let g = null;
    for (let i = 0; i < 20 && !g; i++) {
      const next = play(h);
      next.besideHer();
      if (next.offer() === WORDS.wake) g = next;
      else h.w.endWalk();
    }
    expect(g.said).toEqual([]); // no hint while she sleeps
    g.session.story.interact();
    expect(g.state().slot[0]).toBe(S.NAP_SLOT);
    g.session.story.interact();
    g.purrs.length = 0;
    g.meowAt(S.NAPS[0].spot);
    expect(g.state().flags & S.BIT.nap(0)).toBeTruthy();
    expect(g.purrs.length).toBe(1);
    g.besideHer();
    expect(g.offer()).toBeNull();
    h.w.endWalk();
  }, 180_000);

  it('a second cat on the screen: Old Thimble goes and the doors stay shut until the walk is solo again', async () => {
    const { coop } = await import('../src/coopseam.js');
    const h = atHouse((p) => p.savePlaceStory((s) => writePlaceStory(s, 'house', { step: 6, done: true, flags: 63, keeps: 1 })));
    const g = play(h);
    expect(g.old().visible).toBe(true);
    coop.two = true;
    try {
      g.run();
      expect(g.old().visible).toBe(false);
      expect(g.session.scene.getObjectByName('housestory:cushion')).toBeTruthy();
    } finally { coop.two = false; }
    g.run();
    expect(g.old().visible).toBe(true);
    h.w.endWalk();
  }, 90_000);

  it('is not there in a room', () => {
    const h = atHouse();
    h.w.startWalk({ areaOverride: 'house', roomSeed: 1234 });
    expect(h.getSession().story).toBeNull();
    expect(h.getSession().scene.getObjectByName('housestory:oldcat')).toBeUndefined();
    h.w.endWalk();
  }, 90_000);
});
