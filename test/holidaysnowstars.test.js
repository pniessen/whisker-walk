// Winter Lights' snow-stars (src/world/holidayfinds.js, src/foundwear/holidayapi.js): one snow-star a walk in the Winter Lights window, on
// spots of its own, never moving the Christmas and Hanukkah finds; every three kept give the first of the four Winter Lights pieces she
// does not own. The lit places (Light the Lights) give the same four: a piece is hers once, whichever way it came, and nothing is said
// twice. The save gains one key, `holidayFinds.snowstar<year>` (a whole number up to 12); `winter<year>`, the lit places' map, is as it was.
import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { memoryStorage } from './helpers/storage.js';
import { bannedIn, withOffWords } from './helpers/offwords.js';

stubCanvasDocument({ measureText: 10 });

const hf = await import('../src/world/holidayfinds.js');
hf.bind(hf.NEEDS.map((k) => THREE[k]));
const { planHolidayFinds, createHolidayFinds, holidayFinds, WALK_KEY, WINTER_WALK_KEY, HOLIDAY_FIND_KINDS } = hf;
const { HOLIDAY_FIND_SPOTS, HOLIDAY_STAR_SPOTS } = await import('../src/world/holidayspots.js');
const { createProgression, sanitizeSave } = await import('../src/progression.js');
const { sanitizeHolidayFinds, mergeHolidayFinds, SNOWSTARS_MAX, snowstarKey } = await import('../src/foundwear/holidaywear.js');
const { MERGE_RULES } = await import('../src/catmerge.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const W = await import('../src/game/winterlights.js');
const { setHolidayOverride } = await import('../src/holidays.js');
const { phrase } = await import('../src/clanphrases.js');

const XMAS = { christmas: true, hanukkah: false, night: 0 };
const BOTH = { christmas: true, hanukkah: true, night: 3 };
const WINTER = { christmas: false, hanukkah: false, night: 0 };
const PIECES = ['lanterncharm', 'snowcap', 'lightscarf', 'startopper'];
const day = (m, d, y = 2026) => new Date(y, m - 1, d, 12);
const DEC = day(12, 10);
const fresh = (storage = memoryStorage()) => createProgression(storage);
const owned = (p) => PIECES.filter((id) => p.state.unlocked.accessories.includes(id));
const stars = (p, n, now = DEC) => Array.from({ length: n }, () => p.recordHolidayFind('winter', now));
const light = (p, places, now = DEC) => places.map((a) => p.recordWinterSparks(a, 3, now));

setHolidayOverride(null);
afterEach(() => setHolidayOverride(null));

describe('which walks have a snow-star', () => {
  const plan = (set, winter, seed = 12345, extra = {}) => planHolidayFinds({ areaId: 'park', set, winter, seed, ...extra });
  it('Winter Lights adds one snow-star on a spot of its own, and never moves the Christmas or Hanukkah finds', () => {
    expect(HOLIDAY_FIND_KINDS.snowstar).toBe('winter');
    for (const place of Object.keys(HOLIDAY_FIND_SPOTS)) {
      for (let seed = 1; seed < 60; seed++) {
        for (const set of [XMAS, BOTH]) {
          const without = planHolidayFinds({ areaId: place, set, seed: seed * 7919 });
          const withStar = planHolidayFinds({ areaId: place, set, winter: true, seed: seed * 7919 });
          expect(withStar.slice(0, 2)).toEqual(without);
          expect(withStar.length).toBe(3);
          expect(withStar[2]).toMatchObject({ kind: 'snowstar', holiday: 'winter' });
          expect(HOLIDAY_STAR_SPOTS[place]).toContainEqual([withStar[2].x, withStar[2].z]);
          expect(new Set(withStar.map((f) => f.id)).size).toBe(3);
        }
      }
    }
  });
  it('Winter Lights alone (a family that keeps neither, or after Christmas) gives one snow-star', () => {
    expect(plan(WINTER, true).map((f) => f.kind)).toEqual(['snowstar']);
    expect(plan(null, true).map((f) => f.kind)).toEqual(['snowstar']);
    expect(plan(WINTER, false)).toEqual([]);
  });
  it('none in the den, on the guided first walk, without a seed, or in a place with no finds', () => {
    expect(plan(WINTER, true, 5, { isDen: true })).toEqual([]);
    expect(plan(WINTER, true, 5, { lessonKind: 'first' })).toEqual([]);
    expect(plan(WINTER, true, NaN)).toEqual([]);
    expect(planHolidayFinds({ areaId: 'moon', set: WINTER, winter: true, seed: 5 })).toEqual([]);
  });
  it('the same seed puts the snow-star on the same spot (both devices of a room); other walks use the other spots', () => {
    expect(plan(BOTH, true, 99)).toEqual(plan(BOTH, true, 99));
    const seen = new Set();
    for (let seed = 1; seed < 200; seed++) seen.add(plan(WINTER, true, seed * 104729)[0].id);
    expect(seen.size).toBe(HOLIDAY_STAR_SPOTS.park.length);
  });
  it('the walk reads the clock and the Settings choice: the snow-star alone after Christmas, none when Off or outside the window', () => {
    const late = holidayFinds(new THREE.Scene(), { areaId: 'park', seed: 5, now: day(12, 28) });
    expect(late.finds.map((f) => f.kind)).toEqual(['snowstar']);
    late.dispose();
    const jan = holidayFinds(new THREE.Scene(), { areaId: 'house', seed: 5, pick: 'christmas', now: day(1, 3, 2027) });
    expect(jan.finds.map((f) => f.kind)).toEqual(['snowstar']);
    jan.dispose();
    expect(holidayFinds(new THREE.Scene(), { areaId: 'park', seed: 5, pick: 'off', now: day(12, 28) })).toBe(null);
    expect(holidayFinds(new THREE.Scene(), { areaId: 'park', seed: 5, now: day(1, 8, 2027) })).toBe(null);
  });
  it('a snow-star is a small glowing group with a twinkle, and is picked up like the others', () => {
    const scene = new THREE.Scene();
    const live = createHolidayFinds(scene, { plan: planHolidayFinds({ areaId: 'farm', set: WINTER, winter: true, seed: 4242 }) });
    const [f] = live.finds;
    const meshes = f.group.children.filter((o) => o !== f.twinkle);
    expect(meshes.length).toBe(1); // one glow mesh, no solid
    expect(meshes[0].material.isMeshBasicMaterial).toBe(true);
    const g = meshes[0].geometry;
    expect((g.index ? g.index.count : g.attributes.position.count) / 3).toBeLessThan(200);
    const a = live.update(0.016, 1, { x: f.x + 0.3, z: f.z, pawsY: 0, camera: null, remotes: null, busy: false });
    expect(a.find).toBe(f);
    live.dispose();
    expect(scene.children.filter((c) => c.userData.holidayFind).length).toBe(0);
  });
});

describe('where the snow-stars stand', () => {
  const PLACES = Object.keys(HOLIDAY_STAR_SPOTS);
  it('the same places as the other finds, three spots each', () => {
    expect([...PLACES].sort()).toEqual(Object.keys(HOLIDAY_FIND_SPOTS).sort());
    for (const list of Object.values(HOLIDAY_STAR_SPOTS)) expect(list.length).toBe(3);
  });
  const made = {};
  const load = (place) => (made[place] ??= (async () => {
      await import('./helpers/jobtools.js');
      if (place === 'house') await (await import('../src/world/housestages.js')).loadHouseStages();
      const pack = await (await import('../src/world/areas.js')).AREA_LOADERS[place]();
      const scene = new THREE.Scene();
      const area = pack.world.build(scene, { wind: null, gateEnds: [] });
      const tools = {
        scene,
        decor: await import('../src/world/holidaydecor.js'),
        walk: (await import('../src/player.js')).isWalkableAt,
        flood: (await import('./helpers/flood.js')).floodFrom,
        rules: await import('../src/foundwear/rules.js'),
        outfits: (await import('../src/foundwear/spots/index.js')).FIND_SPOTS,
        mice: (await import('../src/goldmice.js')).GOLD_MICE,
        ground: (await import('../src/ground.js')).groundOf(area),
      };
      return { area, tools };
    })());
    const dist = (x, z, p) => Math.hypot(x - p.x, z - p.z);

    it('every place: on the ground, reached on foot with no skill, 15 m from the spawn, clear of colliders, collectibles, mice, outfit and holiday finds', () => eachRow(PLACES, String, async (place) => {
      const { area, tools } = await load(place);
      const { walk, flood, rules, outfits, mice } = tools;
      const reach = flood(area, area.spawn, (x, z) => walk(area, x, z));
      for (const [x, z] of HOLIDAY_STAR_SPOTS[place]) {
        const tag = `${place} ${x},${z}`;
        expect(dist(x, z, area.spawn), tag).toBeGreaterThanOrEqual(rules.SPAWN_CLEAR);
        expect(walk(area, x, z), `${tag} walkable`).toBe(true);
        expect(reach.reachesWithin(x, z, rules.PICKUP.r), `${tag} reached`).toBe(true);
        for (const c of area.colliders) expect(dist(x, z, c), `${tag} collider ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.5);
        for (const c of area.collectibles ?? []) expect(dist(x, z, c), `${tag} collectible ${c.id}`).toBeGreaterThanOrEqual(2);
        for (const m of mice[place] ?? []) expect(dist(x, z, m), `${tag} mouse ${m.id}`).toBeGreaterThanOrEqual(2);
        for (const s of outfits[place] ?? []) expect(dist(x, z, s), `${tag} outfit find ${s.id}`).toBeGreaterThanOrEqual(2);
        for (const [hx, hz] of HOLIDAY_FIND_SPOTS[place]) expect(Math.hypot(x - hx, z - hz), `${tag} holiday find ${hx},${hz}`).toBeGreaterThanOrEqual(3);
      }
    }, { after: () => setHolidayOverride(null) }), 600_000);

    it('every place: nothing of the holiday decor is within 1.8 m at the star\'s height, on any day or Settings choice', () => eachRow(PLACES, String, async (place) => {
      const { area, tools } = await load(place);
      const v = new THREE.Vector3();
      for (const pick of ['auto', 'christmas', 'hanukkah']) {
        for (const now of [day(12, 6), day(12, 20), day(1, 3, 2027)]) {
          const scene = new THREE.Scene();
          tools.decor.dress(place, scene, area, { pick, now });
          scene.updateMatrixWorld(true);
          const near = [];
          scene.traverse((m) => {
            if (!m.isMesh) return;
            const p = m.geometry.attributes.position;
            for (let i = 0; i < p.count; i++) {
              v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
              for (const [x, z] of HOLIDAY_STAR_SPOTS[place]) {
                const y = tools.ground.y(x, z);
                if (v.y > y - 0.2 && v.y < y + 1.3 && Math.hypot(v.x - x, v.z - z) < 1.8) near.push(`${x},${z} ${pick} ${now.getDate()}`);
              }
            }
          });
          expect([...new Set(near)]).toEqual([]);
        }
      }
    }, { after: () => setHolidayOverride(null) }), 600_000);

    it('every place: stands in the open: nothing of the place itself (a bench, a crop, a prop) is within 1 m of it at its height', () => eachRow(PLACES, String, async (place) => {
      const { area, tools } = await load(place);
      const { scene, ground } = tools;
      scene.updateMatrixWorld(true);
      const tri = new THREE.Triangle(), box = new THREE.Box3(), one = new THREE.Matrix4(), world = new THREE.Matrix4();
      const boxes = HOLIDAY_STAR_SPOTS[place].map(([x, z]) => {
        const y = ground.y(x, z);
        return [`${x},${z}`, new THREE.Box3(new THREE.Vector3(x - 1, y + 0.4, z - 1), new THREE.Vector3(x + 1, y + 1.2, z + 1))];
      });
      const hits = new Set();
      scene.traverse((m) => {
        if (!m.isMesh) return;
        const p = m.geometry.attributes.position, index = m.geometry.index;
        box.setFromBufferAttribute(p);
        for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k++) {
          if (m.isInstancedMesh) { m.getMatrixAt(k, one); world.multiplyMatrices(m.matrixWorld, one); } else world.copy(m.matrixWorld);
          const whole = box.clone().applyMatrix4(world);
          const near = boxes.filter(([, b]) => b.intersectsBox(whole));
          if (!near.length) continue;
          for (let i = 0; i < (index ? index.count : p.count); i += 3) {
            [tri.a, tri.b, tri.c].forEach((v, c) => v.fromBufferAttribute(p, index ? index.getX(i + c) : i + c).applyMatrix4(world));
            for (const [tag, b] of near) if (b.intersectsTriangle(tri)) hits.add(`${tag} ${m.name || m.geometry.type}`);
          }
        }
      });
      expect([...hits]).toEqual([]);
    }, { after: () => setHolidayOverride(null) }), 600_000);

    it('every place: walking to a snow-star starts no job and no errand, and no job or story thing lies on it', () => eachRow(PLACES, String, async (place) => {
      const { area, tools } = await load(place);
      const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
      const { NOTICE_R, troubleAnchor } = await import('../src/jobs/notice.js');
      const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
      const { TOUCH_R } = await import('../src/errands/race.js');
      const { PERSON_R } = await import('../src/errands/lendpaw.js');
      const { jobPoints } = await import('./helpers/errandjobspots.js');
      await loadPlace(place);
      const stories = { neighborhood: '../src/placestory/neighborhood/layout.js', market: '../src/placestory/market/layout.js', house: '../src/placestory/house/spots.js' };
      // every { x, z } anywhere inside a recipe or a story's layout (the house's LOOKS are only where she turns her head)
      const points = (o, out = [], seen = new Set()) => {
        if (!o || typeof o !== 'object' || seen.has(o)) return out;
        seen.add(o);
        if (typeof o.x === 'number' && typeof o.z === 'number') out.push(o);
        for (const [k, val] of Object.entries(o)) if (k !== 'LOOKS') points(val, out, seen);
        return out;
      };
      const story = stories[place] ? points({ ...(await import(stories[place])) }) : [];
      const recipes = RECIPES_BY_PLACE[place] ?? [];
      const jobThings = points([...recipes]);
      const hand = await jobPoints(place, area);
      expect(recipes.length).toBeGreaterThan(0);
      for (const [x, z] of HOLIDAY_STAR_SPOTS[place]) {
        const tag = `${place} ${x},${z}`;
        for (const r of recipes) {
          const a = troubleAnchor(r);
          if (a) expect(dist(x, z, a), `${tag} trouble ${r.id}`).toBeGreaterThan((r.noticeR ?? NOTICE_R) + 1);
        }
        for (const p of jobThings) expect(dist(x, z, p), `${tag} job thing ${p.x},${p.z}`).toBeGreaterThanOrEqual(3);
        for (const [kind, e] of Object.entries(ERRAND_SPOTS[place])) {
          const r = kind === 'lend' && e.deeds.includes('greet') ? PERSON_R : TOUCH_R;
          expect(dist(x, z, e), `${tag} errand ${kind}`).toBeGreaterThan(r + 1.5);
        }
        for (const j of hand) expect(dist(x, z, j), `${tag} ${j.name}`).toBeGreaterThan(j.reach + 1);
        for (const p of story) expect(dist(x, z, p), `${tag} story ${p.x},${p.z}`).toBeGreaterThanOrEqual(2);
      }
    }, { after: () => setHolidayOverride(null) }), 600_000);
});

describe('the counter and the four pieces', () => {
  it('twelve snow-stars give the four pieces, one every three, in order, never put on, and no paws', () => {
    const p = fresh();
    const points = p.state.points;
    const equipped = JSON.stringify(p.state.equipped);
    const got = [];
    for (let i = 1; i <= 12; i++) {
      const r = p.recordHolidayFind('winter', day(12, 5 + i));
      expect(r.count).toBe(i);
      expect(r.earned).toBe(i % 3 === 0);
      if (r.earned) got.push(r.piece);
      expect(r.done).toBe(i === 12);
    }
    expect(got).toEqual(PIECES);
    expect(owned(p)).toEqual(PIECES);
    expect(p.state.holidays.winter2026).toBe(0b1111);
    expect(p.state.holidayFinds).toEqual({ snowstar2026: 12 });
    expect(p.recordHolidayFind('winter', day(12, 30))).toEqual({ count: 12, done: true, earned: false, piece: null, next: null });
    expect(p.state.points).toBe(points);
    expect(JSON.stringify(p.state.equipped)).toBe(equipped);
  });
  it('the window runs into January: a find on 6 Jan counts for the winter that began in December; 7 Jan has none', () => {
    const p = fresh();
    expect(p.recordHolidayFind('winter', day(1, 6, 2027))).toMatchObject({ count: 1, next: 'lanterncharm' });
    expect(p.state.holidayFinds).toEqual({ snowstar2026: 1 });
    expect(p.recordHolidayFind('winter', day(1, 7, 2027))).toBe(null);
    expect(p.recordHolidayFind('winter', day(11, 30))).toBe(null);
    expect(snowstarKey(2026)).toBe('snowstar2026');
  });
  it('snow-stars count apart from Christmas and Hanukkah', () => {
    const p = fresh();
    for (let i = 0; i < 3; i++) { p.recordHolidayFind('christmas', DEC); p.recordHolidayFind('winter', DEC); }
    expect(p.state.holidayFinds).toEqual({ christmas2026: 3, snowstar2026: 3 });
    expect(owned(p)).toEqual(['lanterncharm']);
    expect(p.state.unlocked.accessories.includes('littlegoldstar')).toBe(true);
  });
  it('nothing is missed: a later winter carries on from the pieces she has, and those stay hers', () => {
    const storage = memoryStorage();
    const p = fresh(storage);
    stars(p, 7, day(12, 20));
    expect(owned(p)).toEqual(['lanterncharm', 'snowcap']);
    const q = fresh(storage); // a reload, and next December
    expect(q.state.holidayFinds).toEqual({ snowstar2026: 7 });
    expect(owned(q)).toEqual(['lanterncharm', 'snowcap']);
    const later = stars(q, 8, day(12, 10, 2027));
    expect(later[2]).toMatchObject({ count: 3, earned: true, piece: 'lightscarf', next: 'startopper', done: false });
    expect(later[5]).toMatchObject({ count: 6, earned: true, piece: 'startopper', next: null, done: true });
    expect(later[6]).toEqual({ count: 6, done: true, earned: false, piece: null, next: null });
    expect(owned(q)).toEqual(PIECES);
    expect(q.state.holidays).toEqual({ winter2026: 0b0011, winter2027: 0b1100 });
    expect(q.state.holidayFinds).toEqual({ snowstar2026: 7, snowstar2027: 6 });
  });
});

describe('both ways together', () => {
  it('a piece from snow-stars is not given or said again by the lit places', () => {
    const p = fresh();
    stars(p, 3);
    expect(owned(p)).toEqual(['lanterncharm']);
    const log = createDiscoveryLog(p);
    log.startWalk();
    const t = W.startWinterLights({ areaId: 'farm', progression: p, log, pick: 'auto', now: DEC });
    for (const type of ['farmjob', 'fairgame', 'marketjob']) W.markSpark(log, { type, key: type });
    expect(t.finish()).toEqual({ lit: 3, newPieces: [], full: true });
    expect(t.lines()).toEqual([phrase('winter.lit', 3)]); // no second Lantern Charm
    expect(p.state.holidayFinds).toEqual({ snowstar2026: 3, winter2026: { farm: 3 } });
    expect(p.state.unlocked.accessories.filter((id) => id === 'lanterncharm')).toHaveLength(1);
    // the third place lit still gives the Snow Cap, the lit places' second piece
    expect(light(p, ['park', 'market']).map((r) => r.newPieces)).toEqual([[], [1]]);
    expect(owned(p)).toEqual(['lanterncharm', 'snowcap']);
  });
  it('snow-stars skip the pieces the lit places gave, and stop when all four are hers', () => {
    const p = fresh();
    light(p, ['park', 'farm', 'market']);
    expect(owned(p)).toEqual(['lanterncharm', 'snowcap']);
    const r = stars(p, 7);
    expect(r[0]).toMatchObject({ next: 'lightscarf' });
    expect(r[2]).toMatchObject({ count: 3, earned: true, piece: 'lightscarf', next: 'startopper', done: false });
    expect(r[5]).toMatchObject({ count: 6, earned: true, piece: 'startopper', next: null, done: true });
    expect(r[6]).toEqual({ count: 6, done: true, earned: false, piece: null, next: null });
    expect(p.state.holidayFinds).toEqual({ winter2026: { park: 3, farm: 3, market: 3 }, snowstar2026: 6 });
    // the sixth and tenth places later say nothing new
    const more = light(p, ['house', 'neighborhood', 'moon', 'reef', 'moor', 'pines', 'gorge']);
    expect(more.flatMap((m) => m.newPieces)).toEqual([]);
  });
  it('with all four from the lit places a snow-star writes nothing and says it is just for fun', () => {
    const p = fresh();
    light(p, ['park', 'farm', 'market', 'house', 'neighborhood', 'moon', 'reef', 'moor', 'pines', 'gorge']);
    expect(owned(p)).toEqual(PIECES);
    const before = JSON.stringify(p.state.holidayFinds);
    expect(stars(p, 1)[0]).toEqual({ count: 0, done: true, earned: false, piece: null, next: null });
    expect(JSON.stringify(p.state.holidayFinds)).toBe(before);
  });
  it('the lit places map is never touched by a snow-star, and sparks never touch the snow-star count', () => {
    const p = fresh();
    light(p, ['park']);
    stars(p, 2);
    expect(p.state.holidayFinds.winter2026).toEqual({ park: 3 });
    p.recordWinterSparks('farm', 1, DEC);
    expect(p.state.holidayFinds).toEqual({ winter2026: { park: 3, farm: 1 }, snowstar2026: 2 });
  });
});

describe('what a snow-star does in a walk (handle)', () => {
  const logOf = () => { const marks = new Map(); return { count: (k) => marks.get(k) ?? 0, mark: (k) => marks.set(k, 1) }; };
  function setup(set = BOTH) {
    const progression = fresh();
    const log = logOf();
    const toasts = [];
    const sounds = [];
    const live = createHolidayFinds(new THREE.Scene(), { plan: planHolidayFinds({ areaId: 'park', set, winter: true, seed: 77 }) });
    const ctx = { progression, log, hud: { toast: (t) => toasts.push(t) }, audio: { fanfare: () => sounds.push('fanfare') }, fx: null, cat: { position: { x: 0, y: 0, z: 0 } }, now: DEC };
    return { progression, log, toasts, sounds, live, ctx };
  }
  const star = (live) => live.finds.find((f) => f.kind === 'snowstar');
  it('a snow-star and a Christmas or Hanukkah find on the same walk both count, each once', () => {
    const { progression, live, ctx, toasts, log } = setup();
    const other = live.finds.find((f) => f.holiday !== 'winter');
    live.handle({ find: other, by: 'me', petName: null }, ctx);
    live.handle({ find: star(live), by: 'me', petName: null }, ctx);
    expect(toasts[1]).toBe(`A sparkly snow-star! That is 1 of 3 for the ${phrase('wear.lanterncharm.name')}. ❄️`);
    expect(progression.state.holidayFinds).toEqual({ [`${other.holiday}2026`]: 1, snowstar2026: 1 });
    expect([log.count(WALK_KEY), log.count(WINTER_WALK_KEY)]).toEqual([1, 1]);
  });
  it('a snow-star is no spark for the lit places; an ornament or a dreidel still is', () => {
    const { live, ctx, log } = setup();
    live.handle({ find: star(live), by: 'me', petName: null }, ctx);
    expect(log.count('winter-spark-find')).toBe(0);
    live.handle({ find: live.finds[0], by: 'me', petName: null }, ctx);
    expect(log.count('winter-spark-find')).toBe(1);
  });
  it('one snow-star counts a walk (a walk picked up again does not count it twice, and it stays off the ground)', () => {
    const { progression, live, ctx, log } = setup(WINTER);
    live.handle({ find: star(live), by: 'me', petName: null }, ctx);
    const again = createHolidayFinds(new THREE.Scene(), { plan: planHolidayFinds({ areaId: 'park', set: WINTER, winter: true, seed: 77 }) });
    again.restore(log);
    expect(again.finds[0].taken).toBe(true);
    expect(again.handle({ find: again.finds[0], by: 'me', petName: null }, ctx)).toBe(false);
    expect(progression.state.holidayFinds).toEqual({ snowstar2026: 1 });
  });
  it('the third gives the next piece with the fanfare and names it; the twelfth says all four; then it is just for fun', () => {
    const { progression, ctx, toasts, sounds } = setup(WINTER);
    const walk = () => {
      const live = createHolidayFinds(new THREE.Scene(), { plan: planHolidayFinds({ areaId: 'park', set: WINTER, winter: true, seed: 77 }) });
      live.handle({ find: live.finds[0], by: 'me', petName: null }, { ...ctx, log: logOf() });
    };
    for (let i = 0; i < 3; i++) walk();
    expect(sounds).toEqual(['fanfare']);
    expect(toasts[2]).toBe(`That is three! The ${phrase('wear.lanterncharm.name')} is yours for keeps, and more snow-stars are out there. ⭐`);
    walk();
    expect(toasts[3]).toBe(`A sparkly snow-star! That is 1 of 3 for the ${phrase('wear.snowcap.name')}. ❄️`);
    for (let i = 0; i < 8; i++) walk();
    expect(sounds.length).toBe(4);
    expect(toasts[11]).toBe(`That is three! The ${phrase('wear.startopper.name')} is yours for keeps. That is all four Winter Lights pieces! ⭐`);
    walk();
    expect(toasts[12]).toBe(phrase('holiday.find.kept'));
    expect(owned(progression)).toEqual(PIECES);
  });
  it('a partner reaching it counts for her too', () => {
    const { progression, live, ctx, toasts } = setup(WINTER);
    live.handle({ find: star(live), by: 'partner', petName: 'Pip' }, ctx);
    expect(toasts[0]).toMatch(/^Pip found one, and it counts for you both\. A sparkly snow-star!/);
    expect(progression.state.holidayFinds).toEqual({ snowstar2026: 1 });
  });
});

describe('the one new save key: holidayFinds.snowstar<year>', () => {
  // a save as the build before the snow-stars writes it: the lit places' map, the errand counts and the earned bits
  const TODAY = { version: 4, holidayFinds: { winter2026: { park: 3, farm: 1 }, christmas2026: 2, hanukkah2026: 1 }, holidays: { winter2026: 1 } };
  it('a save written before it loads unchanged, and so does an old save with no holiday keys at all', () => {
    const out = sanitizeSave(structuredClone(TODAY));
    expect(out.holidayFinds).toEqual(TODAY.holidayFinds);
    expect(out.holidays).toEqual(TODAY.holidays);
    expect(out.unlocked.accessories).toContain('lanterncharm');
    const storage = memoryStorage();
    const p = fresh(storage);
    p.replaceFromPayload(sanitizeSave(structuredClone(TODAY)));
    expect(fresh(storage).state.holidayFinds).toEqual(TODAY.holidayFinds);
    const old = sanitizeSave({ version: 4 });
    expect(old.holidayFinds).toEqual({});
    expect(old.holidays).toEqual({});
  });
  it('is a whole number up to twelve; anything else is dropped', () => {
    expect(SNOWSTARS_MAX).toBe(12);
    expect(sanitizeHolidayFinds({ snowstar2026: 7, snowstar2027: 40 })).toEqual({ snowstar2026: 7, snowstar2027: 12 });
    expect(sanitizeHolidayFinds({ snowstar2026: 0, snowstar2027: -1, snowstar2028: 1.5, snowstar2029: 'x', snowstar2030: { park: 3 }, snowstar20: 2, snowstar2031x: 2, snowstars2026: 2 })).toEqual({});
    // and the lit places' key is still a map only
    expect(sanitizeHolidayFinds({ winter2026: 7 })).toEqual({});
  });
  it('round trips through a save beside the map, and the pieces it earned are kept', () => {
    const storage = memoryStorage();
    const p = fresh(storage);
    light(p, ['park']);
    stars(p, 6);
    const q = fresh(storage);
    expect(q.state.holidayFinds).toEqual({ winter2026: { park: 3 }, snowstar2026: 6 });
    expect(owned(q)).toEqual(['lanterncharm', 'snowcap', 'lightscarf']);
    const out = sanitizeSave(JSON.parse(JSON.stringify(sanitizeSave({ version: 4, holidayFinds: q.state.holidayFinds, holidays: q.state.holidays }))));
    expect(out.holidayFinds).toEqual(q.state.holidayFinds);
    expect(out.holidays).toEqual(q.state.holidays);
  });
  it('across devices the larger count is kept, beside the map\'s own merge, in the cat merge and a cloud load', () => {
    const a = { snowstar2026: 4, winter2026: { park: 3 } };
    const b = { snowstar2026: 9, winter2026: { farm: 2 } };
    const both = { snowstar2026: 9, winter2026: { park: 3, farm: 2 } };
    expect(mergeHolidayFinds(a, b)).toEqual(both);
    expect(mergeHolidayFinds(b, a)).toEqual(both);
    expect(mergeHolidayFinds(a, {})).toEqual(a);
    expect(MERGE_RULES.holidayFinds({ L: { holidayFinds: a }, C: { holidayFinds: b } })).toEqual(both);
    const p = fresh();
    stars(p, 4);
    p.replaceFromPayload(sanitizeSave({ version: 4, holidayFinds: { snowstar2026: 2 } }));
    expect(p.state.holidayFinds).toEqual({ snowstar2026: 4 });
    expect(owned(p)).toEqual(['lanterncharm']);
  });
});

describe('the words', () => {
  const lines = () => [phrase('holiday.find.snowstar', 2, phrase('wear.snowcap.name')), phrase('holiday.find.done.winter', phrase('wear.snowcap.name')), phrase('holiday.find.done.winterall', phrase('wear.startopper.name'))];
  it('plain, the same in the everyday set, nothing banned, no countdown, no money, no star of David', () => {
    const a = lines();
    expect(withOffWords(lines)).toEqual(a);
    for (const t of a) {
      expect(bannedIn(t), t).toBe(null);
      expect(t).not.toMatch(/undefined|✡|🔯|\bdays? left\b|\bhurry\b|\blast chance\b|\bmissed\b|\$|\bbuy\b|paw|point/i);
    }
  });
});
