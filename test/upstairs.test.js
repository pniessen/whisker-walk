// The den's Upstairs, room 1 (paw sink B, ?upstairs=1): the save (no new key, a wider den record), buying, placing,
// the merge's refund, the switch off, the shop's spots, the words, the layouts and the budget.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { sanitizeSave, createProgression, freshStateKeys, CATALOG } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { memoryStorage } from './helpers/storage.js';
import { DEN_ITEMS, DEN_SPOTS, canPlaceDen, denForSale } from '../src/den.js';
import { PLAYROOM_SPOTS, PLAYROOM_ITEMS, ROOM_ITEMS, ROOM_PRICES } from '../src/denrooms.js';
import { sanitizeDen, DEN_OWNED_MAX } from '../src/denrecord.js';
import { setUpstairsForced, upstairsOn, UPSTAIRS_DEFAULT_ON } from '../src/upstairsflag.js';
import { CART_DEN_ITEMS } from '../src/cart.js';
import { shopFor } from '../src/ui/denroomshop.js';
import { renderDenShopHtml } from '../src/ui/denshop.js';
import { upWord } from '../src/upstairswords.js';
import { withOffWords, bannedLeaks } from './helpers/offwords.js';
import { build as buildDen } from '../src/world/den.js';
import { DEN_UP_DOOR, DEN_UP_HOP } from '../src/world/denupdoor.js';
import * as up from '../src/world/upstairs.js';
import * as room from '../src/world/playroom.js';
import { PLAYROOM_LOOKS } from '../src/world/playroomlooks.js';
import { mergeStaticProps } from '../src/render/mergeprops.js';
import { STAND_OFF } from '../src/dencats.js';
import { SAVE_FORMAT } from '../src/saveformat.js';
import saveKeys from './fixtures/save-keys.json';

afterEach(() => setUpstairsForced(null));
useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });

const CART = Object.keys(CART_DEN_ITEMS)[0];
const PIECES = Object.keys(PLAYROOM_ITEMS);
const prog = (state = {}) => {
  const p = createProgression(memoryStorage());
  Object.assign(p.state, sanitizeSave({ ...p.state, ...state }));
  return p;
};

describe('the switch', () => {
  it('is off by default and read at call time', () => {
    expect(UPSTAIRS_DEFAULT_ON).toBe(false);
    expect(upstairsOn()).toBe(false);
    setUpstairsForced(true);
    expect(upstairsOn()).toBe(true);
  });
  it('off: the den is drawn as before (the door adds nothing) and its door goes nowhere', () => {
    const count = (s) => { let n = 0; s.traverse((o) => { if (o.isMesh) n++; }); return n; };
    const off = new THREE.Scene();
    const area = buildDen(off);
    setUpstairsForced(true);
    const on = new THREE.Scene();
    buildDen(on);
    expect(count(on) - count(off)).toBe(2); // the sign and the light under the door, only with the switch on
    setUpstairsForced(false);
    const hops = [];
    const life = area.life({ hop: (o) => { hops.push(o); return 'walked'; } });
    life.update(0.016, 1, { x: DEN_UP_DOOR.x, z: -8 });
    expect(hops).toEqual([]);
  });
  it('off: nothing upstairs is sold, and the den shop shows none of it', () => {
    const p = prog({ points: 5000 });
    expect(denForSale('room1', [])).toBe(false);
    expect(p.buyDenItem('room1')).toBe(false);
    expect(p.state.points).toBe(5000);
    const { items, spots } = shopFor('playroom', ['room1']);
    expect(spots).toBe(DEN_SPOTS);
    for (const id of [...Object.keys(ROOM_ITEMS), ...PIECES]) expect(Object.hasOwn(items, id)).toBe(false);
    const html = renderDenShopHtml({ points: 5000, den: { owned: [], placed: {} } }, items, spots, { tab: 'shop' });
    for (const it of [...Object.values(ROOM_ITEMS), ...Object.values(PLAYROOM_ITEMS)]) expect(html).not.toContain(it.name);
  });
  it('off: a save that owns the room keeps it (the switch hides, never deletes)', () => {
    const den = sanitizeDen({ owned: ['room1', 'ballpit'], placed: { 'p1-a': 'ballpit' } });
    expect(den).toEqual({ owned: ['room1', 'ballpit'], placed: { 'p1-a': 'ballpit' } });
  });
});

describe('the save: the den record, no new key', () => {
  it('adds no top-level key and leaves the format alone (HQ numbers it at merge)', () => {
    expect([...freshStateKeys()].sort()).toEqual([...saveKeys.formats[String(SAVE_FORMAT)]].sort());
    expect(Object.keys(sanitizeSave({}).den).sort()).toEqual(['owned', 'placed']);
  });
  it('keeps the room, its pieces and its spots', () => {
    const den = { owned: ['room1', ...PIECES, CART], placed: { 'p1-a': 'ballpit', 'p1-b': 'climbwall', 'p1-c': CART, 'p1-d': 'tunnelmaze', 'p1-e': 'ropebridge', 'p1-f': 'toymobile' } };
    expect(sanitizeSave({ den }).den).toEqual(den);
  });
  it('drops a piece placed in a room the save does not own', () => {
    expect(sanitizeDen({ owned: ['ballpit', CART], placed: { 'p1-a': 'ballpit', 'p1-b': CART } })).toEqual({ owned: ['ballpit', CART], placed: {} });
  });
  it('drops a room piece on a den spot, a den piece on a room spot, and a room placed anywhere', () => {
    const d = sanitizeDen({ owned: ['room1', 'ballpit', 'rug'], placed: { 'rug-spot': 'ballpit', 'p1-a': 'rug', center: 'room1', 'p1-b': 'room1', window: 'rug' } });
    expect(d.placed).toEqual({ window: 'rug' });
  });
  it('drops unknown room spots and ids, and caps owned (64 here, 128 since the den style packs)', () => {
    expect(DEN_OWNED_MAX).toBe(128);
    expect(sanitizeDen({ owned: ['room1', 'room9'], placed: { 'p9-a': 'room1', 'p1-z': 'room1' } })).toEqual({ owned: ['room1'], placed: {} });
    const all = Object.keys(DEN_ITEMS);
    expect(all.length).toBeGreaterThan(32); // the Upstairs passed the old cap of 32
    expect(all.length).toBeLessThanOrEqual(DEN_OWNED_MAX);
    expect(sanitizeDen({ owned: all, placed: {} }).owned).toEqual(all);
  });
  it('the prices are the owner\'s: the room 800, its six pieces 80 to 160 (720 in all)', () => {
    expect(ROOM_ITEMS.room1.price).toBe(800);
    expect(ROOM_PRICES).toEqual({ room1: 800, room2: 1600, room3: 2400 });
    const prices = Object.values(PLAYROOM_ITEMS).map((i) => i.price);
    expect(prices.length).toBe(6);
    expect(Math.min(...prices)).toBe(80);
    expect(Math.max(...prices)).toBe(160);
    expect(prices.reduce((a, b) => a + b, 0)).toBe(720);
  });
});

describe('buying and placing (switch on)', () => {
  it('the room first, then its pieces, which stand only in it', () => {
    setUpstairsForced(true);
    const p = prog({ points: 1200 });
    expect(p.buyDenItem('ballpit')).toBe(false); // not before the room
    expect(p.buyDenItem('room1')).toBe(true);
    expect(p.state.points).toBe(400);
    expect(p.buyDenItem('room1')).toBe(false); // once
    expect(p.placeDenItem('p1-a', 'room1')).toBe(false); // a room is never placed
    expect(p.buyDenItem('ballpit')).toBe(true);
    expect(p.state.points).toBe(240);
    expect(p.placeDenItem('rug-spot', 'ballpit')).toBe(false);
    expect(p.placeDenItem('p1-a', 'ballpit')).toBe(true);
    expect(p.placeDenItem('p1-b', 'ballpit')).toBe(true); // moved, not copied
    expect(p.state.den.placed).toEqual({ 'p1-b': 'ballpit' });
  });
  it('a cart piece may stand upstairs, a den piece may not', () => {
    setUpstairsForced(true);
    const owned = ['room1', CART, 'rug'];
    expect(canPlaceDen('p1-a', CART, owned)).toBe(true);
    expect(canPlaceDen('p1-a', 'rug', owned)).toBe(false);
    expect(canPlaceDen('rug-spot', CART, owned)).toBe(true);
    expect(canPlaceDen('p1-a', CART, [CART])).toBe(false); // the room is not hers
  });
});

describe('the merge', () => {
  const base = sanitizeSave({ points: 1000 });
  const bought = (extra = {}) => sanitizeSave({ ...base, points: 200, den: { owned: ['room1'], placed: {} }, ...extra });
  it('gives a room both devices bought since the base back once', () => {
    const m = mergeSaves({ local: bought(), cloud: bought(), base }).save;
    expect(m.den.owned).toEqual(['room1']);
    expect(m.points).toBe(200); // 1000 + (-800) + (-800) + 800: paid once
  });
  it('charges a room one device bought once, and keeps it', () => {
    const m = mergeSaves({ local: bought(), cloud: base, base }).save;
    expect(m.points).toBe(200);
    expect(m.den.owned).toEqual(['room1']);
  });
  // (the refund is catmerge.js's PAID list now, for every den piece: test/catmerge.paws.test.js)
  it('refunds pieces too, never a thing the base already had', () => {
    // At 0 paws on every side, the merged paws are the refund alone.
    const refund = (had, l, c) => mergeSaves({ local: sanitizeSave({ den: { owned: l, placed: {} } }), cloud: sanitizeSave({ den: { owned: c, placed: {} } }), base: sanitizeSave({ den: { owned: had, placed: {} } }) }).save.points;
    expect(refund([], ['room1', 'ballpit'], ['room1', 'ballpit'])).toBe(960);
    expect(refund(['room1'], ['room1', 'ballpit'], ['room1'])).toBe(0);
    expect(refund([], ['rug'], ['rug'])).toBe(DEN_ITEMS.rug.price); // the den's own pieces too, now (Opus audit 2026-12-09)
  });
  it('the placed pieces upstairs come through the merge', () => {
    const local = bought({ den: { owned: ['room1', 'ballpit'], placed: { 'p1-a': 'ballpit' } } });
    const m = mergeSaves({ local, cloud: base, base }).save;
    expect(sanitizeSave(m).den).toEqual({ owned: ['room1', 'ballpit'], placed: { 'p1-a': 'ballpit' } });
  });
});

describe('the den shop, by where she stands', () => {
  it('in the Playroom: its six spots, its six pieces and the cart\'s; downstairs: the den\'s', () => {
    setUpstairsForced(true);
    const upstairs = shopFor('playroom', ['room1']);
    expect(upstairs.spots.map((s) => s.id)).toEqual(PLAYROOM_SPOTS.map((s) => s.id));
    expect(Object.keys(upstairs.items).sort()).toEqual([...PIECES, ...Object.keys(CART_DEN_ITEMS)].sort());
    const den = shopFor('den', ['room1']);
    expect(den.spots).toBe(DEN_SPOTS);
    expect(Object.keys(den.items).some((id) => PIECES.includes(id) || id === 'room1')).toBe(false);
    const html = renderDenShopHtml({ points: 500, den: { owned: ['room1', 'ballpit'], placed: { 'p1-a': 'ballpit' } } }, upstairs.items, upstairs.spots, { tab: 'things' });
    expect(html).toContain('Upstairs, back left');
    expect(html).toContain('dp-plan'); // the Playroom has a plan of its own
  });
});

describe('the words, in both sets', () => {
  it('names the rooms in the set in use, and the everyday set says no banned word', () => {
    expect(upWord('room1')).toMatch(/Den$/); // the family's set (the test default)
    const off = withOffWords(() => ['room1', 'room2', 'room3', 'upstairs'].map((k) => upWord(k)));
    expect(off).toEqual(['the Playroom', 'the Sun Porch', 'the Loft', 'Upstairs']);
    expect(withOffWords(() => bannedLeaks({ room: upWord('room1'), ask: upWord('ask', upWord('room1'), 800), card: upWord('buyName', upWord('room3')) }))).toEqual([]);
    expect(upWord('jar', 620, 800)).toBe('620 / 800 🐾');
    expect(upWord('jar', 5000, 800)).toBe('800 / 800 🐾');
  });
});

// ---- the places' plans -------------------------------------------------------
const CAT_R = 0.35;
const inBounds = (bd, x, z, m = 0) => x >= bd.minX + m && x <= bd.maxX - m && z >= bd.minZ + m && z <= bd.maxZ - m;
function floodJoined(area) {
  const STEP = 0.25;
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1;
  const nz = Math.round((maxZ - minZ) / STEP) + 1;
  const ok = (x, z) => area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R);
  const seen = new Set();
  const key = (i, j) => i * nz + j;
  const stack = [[Math.round((area.spawn.x - minX) / STEP), Math.round((area.spawn.z - minZ) / STEP)]];
  let open = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (ok(minX + i * STEP, minZ + j * STEP)) open++;
  seen.add(key(...stack[0]));
  while (stack.length) {
    const [i, j] = stack.pop();
    for (const [a, c] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (a < 0 || c < 0 || a >= nx || c >= nz || seen.has(key(a, c)) || !ok(minX + a * STEP, minZ + c * STEP)) continue;
      seen.add(key(a, c));
      stack.push([a, c]);
    }
  }
  const reaches = (x, z, r) => [...seen].some((k) => Math.hypot(minX + Math.floor(k / nz) * STEP - x, minZ + (k % nz) * STEP - z) <= r);
  return { open, joined: seen.size, reaches };
}
const widest = () => {
  const [id] = Object.entries(PLAYROOM_LOOKS).sort((a, b) => b[1].r - a[1].r)[0];
  return Object.fromEntries(PLAYROOM_SPOTS.map((s) => [s.id, id]));
};

describe('the Playroom\'s plan', () => {
  it('six spots, 2 m apart, inside the room, clear of the nap spots and the way out', () => {
    expect(PLAYROOM_SPOTS.length).toBe(6);
    for (const a of PLAYROOM_SPOTS) {
      expect(inBounds(room.PLAYROOM_BOUNDS, a.x, a.z, 1.3), a.id).toBe(true);
      for (const b of PLAYROOM_SPOTS) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id}-${b.id}`).toBeGreaterThanOrEqual(2);
      for (const n of room.PLAYROOM_NAPS) expect(Math.hypot(a.x - n.x, a.z - n.z)).toBeGreaterThanOrEqual(2);
    }
    expect(room.PLAYROOM_NAPS.length).toBe(2);
  });
  it('nothing tall in the camera wedge: every spot holds its tallest piece north of it', () => {
    const w = room.PLAYROOM_CAMERA_WEDGE;
    const r = Math.max(...Object.values(PLAYROOM_LOOKS).map((l) => l.r));
    for (const s of PLAYROOM_SPOTS) expect(Math.abs(s.x - room.PLAYROOM_SPAWN.x) - r > w.halfWidth || s.z + r < w.minZ, s.id).toBe(true);
  });
  it('with the widest piece in every spot the room is one walkable floor, and the way out and both naps are reached', () => {
    const area = room.build(new THREE.Scene(), { placed: widest() });
    expect(area.colliders.length).toBe(6);
    const f = floodJoined(area);
    expect(f.joined).toBe(f.open);
    expect(f.reaches(room.PLAYROOM_EXIT.x, room.PLAYROOM_EXIT.z, room.PLAYROOM_EXIT.r)).toBe(true);
    for (const n of room.PLAYROOM_NAPS) expect(f.reaches(n.x, n.z, 0.6)).toBe(true);
  });
  it('the den shop places a piece live, as the den does: added, moved, cleared, colliders kept in step', () => {
    const scene = new THREE.Scene();
    const area = room.build(scene);
    const n = scene.children.length;
    const put = area.furniture.place('p1-a', 'ballpit');
    expect(put.added?.parent).toBe(scene);
    expect(area.furniture.at('p1-a')).toBe('ballpit');
    expect(area.colliders.length).toBe(1);
    expect(area.furniture.place('p1-a', 'ballpit').added).toBeNull(); // the same piece again: nothing
    expect(area.furniture.place('rug-spot', 'ballpit').added).toBeNull(); // not a Playroom spot
    expect(area.furniture.place('p1-b', 'rug').added).toBeNull(); // a den piece is not built up here
    const off = area.furniture.place('p1-a', null);
    expect(off.removed?.parent).toBeNull();
    expect(area.colliders.length).toBe(0);
    expect(scene.children.length).toBe(n);
  });
  it('arrivals land 2 m inside the bounds (where the walk keeps them) and outside every walk-on circle', () => {
    const deep = (bd, a) => inBounds(bd, a.x, a.z, 2);
    expect(deep(up.UP_BOUNDS, DEN_UP_HOP.arrive) && deep(up.UP_BOUNDS, room.PLAYROOM_EXIT_HOP.arrive) && deep(room.PLAYROOM_BOUNDS, up.UP_ROOM_HOP.arrive)).toBe(true);
    expect(deep({ minX: -8, maxX: 8, minZ: -8, maxZ: 8 }, up.UP_DOWN_HOP.arrive)).toBe(true);
    const arrive = up.UP_ROOM_HOP.arrive;
    expect(arrive).toMatchObject(room.PLAYROOM_SPAWN);
    expect(Math.hypot(arrive.x - room.PLAYROOM_EXIT.x, arrive.z - room.PLAYROOM_EXIT.z)).toBeGreaterThan(room.PLAYROOM_EXIT.r + 1);
    const back = room.PLAYROOM_EXIT_HOP.arrive;
    expect(inBounds(up.UP_BOUNDS, back.x, back.z)).toBe(true);
    for (const c of [...up.UP_DOORS, up.UP_STAIR]) expect(Math.hypot(back.x - c.x, back.z - c.z)).toBeGreaterThan(c.r + 0.5);
    const den = DEN_UP_HOP.arrive;
    expect(inBounds(up.UP_BOUNDS, den.x, den.z)).toBe(true);
    expect(den).toMatchObject(up.UP_SPAWN);
    const down = up.UP_DOWN_HOP.arrive;
    expect(Math.hypot(down.x - DEN_UP_DOOR.x, down.z - DEN_UP_DOOR.z)).toBeGreaterThan(DEN_UP_DOOR.r + 1);
  });
  it('the nap rule: two tamed cats in turn by her walk count, none without a colony', () => {
    expect(room.nappers({})).toEqual([]);
    const colony = { cats: ['Biscuit', 'Moss', 'Pebble'].map((name, i) => ({ name, tamedBy: 'pl-a', tamedWalk: `walk-${1000 + i}` })) };
    const names = (walks) => room.nappers({ colony, walks }).map((n) => n.cat.name);
    expect(names({ park: 0 })).toEqual(['Biscuit', 'Moss']);
    expect(names({ park: 1 })).toEqual(['Moss', 'Pebble']);
    expect(names({ park: 1, den: 1 })).toEqual(['Pebble', 'Biscuit']);
    expect(room.nappers({ colony: { cats: [colony.cats[0]] }, walks: {} }).length).toBe(1);
    // and the walk builds them asleep on the cushions
    const area = room.build(new THREE.Scene());
    const plan = area.hideaway({ colony, walks: { park: 0 } }, CATALOG);
    expect(plan.map((c) => [c.name, c.moment.act])).toEqual([['Biscuit', 'nap'], ['Moss', 'nap']]);
    plan.forEach((c, i) => { // each lies on its cushion: STAND_OFF in from its home (dencats.js)
      const len = Math.hypot(c.home.x, c.home.z);
      expect(c.home.x - (c.home.x / len) * STAND_OFF).toBeCloseTo(room.PLAYROOM_NAPS[i].x, 5);
      expect(c.home.z - (c.home.z / len) * STAND_OFF).toBeCloseTo(room.PLAYROOM_NAPS[i].z, 5);
      expect(inBounds(room.PLAYROOM_BOUNDS, c.home.x, c.home.z)).toBe(true);
    });
  });
});

describe('the landing\'s plan', () => {
  it('three doors in order in the north wall, all reachable; the first can be bought, the others show their price', () => {
    expect(up.UP_DOORS.map((d) => d.id)).toEqual(['room1', 'room2', 'room3']);
    const area = up.build(new THREE.Scene());
    const f = floodJoined(area);
    expect(f.joined).toBe(f.open);
    for (const c of [...up.UP_DOORS, up.UP_STAIR]) expect(f.reaches(c.x, c.z, c.r), c.id ?? 'stair').toBe(true);
    expect(up.doorSign('room2', { points: 620 }).lines[1]).toBe('620 / 1,600 🐾');
    expect(up.doorSign('room1', { points: 400 }).fill).toBe(0.5);
    expect(up.doorSign('room1', { points: 0, den: { owned: ['room1'] } }).fill).toBe(1);
  });
  it('the first door: a prompt only with the paws and the switch, and in only once she owns it', () => {
    setUpstairsForced(true);
    const area = up.build(new THREE.Scene());
    const p = prog({ points: 799 });
    const hops = [];
    const life = area.life({ progression: p, hop: (o) => { hops.push(o.hopPlan.to); return new Promise(() => {}); } });
    const atDoor = { x: up.UP_DOORS[0].x, z: up.UP_BOUNDS.minZ };
    expect(life.promptAt(atDoor)).toBeNull();
    p.state.points = 800;
    expect(life.promptAt(atDoor)).toMatch(/800/);
    life.interact(); // no page: nothing is bought without the card's Yes
    expect(p.state.den.owned).not.toContain('room1');
    life.update(0.016, 1, atDoor);
    expect(hops).toEqual([]); // shut
    expect(p.buyDenItem('room1')).toBe(true);
    expect(life.promptAt(atDoor)).toBeNull();
    life.update(0.6, 2, atDoor);
    expect(hops).toEqual(['playroom']);
  });
});

// ---- the budget -------------------------------------------------------------
function stats(scene) {
  let meshes = 0, casters = 0, triangles = 0;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const g = o.geometry;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (!o.userData.noCast && !(o.material?.transparent)) casters++;
  });
  return { meshes, casters, triangles: Math.round(triangles) };
}
// Measured 2026-12-07 in node (no canvas, so a sign is a plain board), built -> merged:
//   the landing                 112 -> 55 meshes, 77 -> 32 casters, 2,220 triangles
//   the Playroom, empty          77 -> 19 meshes, 48 -> 16 casters, 1,108 triangles
//   the Playroom, six pieces    136 -> 50 meshes, 107 -> 47 casters, 4,520 triangles
// Ceilings at about +20%. Each is its own place (one in memory at a time), so each row stands against the den's own
// 185 merged meshes / 110 casters, and all of them far under the design's 30,000 triangles for the whole Upstairs.
const SIX = Object.fromEntries(PLAYROOM_SPOTS.map((s, i) => [s.id, PIECES[i]]));
const BUDGET = [
  ['the landing', (scene) => up.build(scene), { built: 135, merged: 66, casters: 40, triangles: 2700 }],
  ['the Playroom, empty', (scene) => room.build(scene), { built: 92, merged: 23, casters: 20, triangles: 1350 }],
  ['the Playroom, six pieces', (scene) => room.build(scene, { placed: SIX }), { built: 165, merged: 60, casters: 57, triangles: 5500 }],
];
describe('the Upstairs\' budget', () => {
  for (const [name, make, ceiling] of BUDGET) {
    it(`${name}: at most ${ceiling.built} meshes built, ${ceiling.merged} merged (${ceiling.casters} casters), ${ceiling.triangles} triangles`, () => {
      setUpstairsForced(true);
      const scene = new THREE.Scene();
      make(scene);
      const before = stats(scene);
      mergeStaticProps(scene);
      const after = stats(scene);
      expect(before.meshes).toBeLessThanOrEqual(ceiling.built);
      expect(before.triangles).toBeLessThanOrEqual(ceiling.triangles);
      expect(after.meshes).toBeLessThanOrEqual(ceiling.merged);
      expect(after.casters).toBeLessThanOrEqual(ceiling.casters);
      expect(after.triangles).toBe(before.triangles); // merging never adds or drops a triangle
    });
  }
  it('the six pieces cost the room at most 6,000 triangles', () => {
    const empty = new THREE.Scene(); room.build(empty);
    const full = new THREE.Scene(); room.build(full, { placed: SIX });
    expect(stats(full).triangles - stats(empty).triangles).toBeLessThanOrEqual(6000);
  });
});
