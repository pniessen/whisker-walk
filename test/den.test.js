import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { setCartForced, setCartWeekForced } from '../src/cart.js';
import { DEN_ITEMS, DEN_SPOTS, DEN_HOMES, DEN_CAMERA_WEDGE, clearsCamera } from '../src/den.js';
import {
  BASE_CLIMB_BUDGET, PERCH_KINDS, SURE_CLAWS_ID,
  canReach, perchKind, visiblePerches,
} from '../src/climbing.js';
import { createProgression } from '../src/progression.js';
import { DEN_OWNED_MAX } from '../src/denrecord.js';
import { PLAYROOM_SPOTS } from '../src/denrooms.js';
import { setUpstairsForced } from '../src/upstairsflag.js';
import { setDenPacksForced } from '../src/denpackflag.js'; import { setNewshopForced } from '../src/shophook.js';
import { STYLE_SPOT } from '../src/denpacks.js';
// The den's own pieces: not the Travelling Cart's (test/cart.test.js) nor the Upstairs' rooms and room pieces (test/upstairs.test.js), which have ladders of their own.
// (a style pack's 40 pieces are swapped in like the cart's, and its paper and floor stand on their own pseudo-spots, not an anchor)
const downstairs = (/** @type {{ cart?: number, room?: boolean, forRoom?: string, pack?: string, shop?: string }} */ i) => i.cart === undefined && !i.room && !i.forRoom && !i.pack && !i.shop; // (the bigger shop's rows have their own ladder and share the den's spots: test/shopwearfit.test.js)
import { stubCanvasDocument } from './helpers/canvas.js';

// Must be installed before the world module imports.
stubCanvasDocument();

const { build, DEN_FIXTURES } = await import('../src/world/den.js');
const dustMod = await import('../src/world/dendust.js');

// The six pieces and the six anchor ids v17 shipped. Spelled out as literals
// rather than sliced off the live tables: their job is to fail loudly if
// somebody renames or drops one, because every id here is persisted in a real
// save (state.den.owned / state.den.placed) and progression.js's sanitizeDen
// silently discards an id the catalog no longer knows.
const V17_ITEMS = {
  rug: { name: 'Sunbeam Rug', price: 30 },
  cattree: { name: 'Deluxe Cat Tree', price: 60 },
  fishtank: { name: 'Bubbling Fish Tank', price: 45 },
  bed: { name: 'Donut Bed', price: 25 },
  lamp: { name: 'Warm Lamp', price: 20 },
  scratcher: { name: 'Scratching Post', price: 20 },
};
const V17_SPOTS = ['rug-spot', 'corner-a', 'corner-b', 'window', 'shelf', 'center'];

const buildDen = (placed = {}) => build(new THREE.Scene(), { placed });

// The widest collider any catalog piece contributes. Used by the walkability
// proof below, which fills EVERY anchor spot with something this wide.
const WIDEST_R = 0.62;

describe('DEN_ITEMS', () => {
  it('still carries all six v17 pieces, unchanged — the catalog is append-only', () => {
    for (const [id, entry] of Object.entries(V17_ITEMS)) {
      expect(DEN_ITEMS[id], `v17 item ${id} was removed or renamed`).toEqual(entry);
    }
  });

  it('prices every piece on the shipped ladder (15-60 paw points)', () => {
    for (const [id, item] of Object.entries(DEN_ITEMS).filter(([, i]) => downstairs(i))) { // (the cart's and the Upstairs' pieces have their own ladders)
      expect(typeof item.name, id).toBe('string');
      expect(item.name.length, id).toBeGreaterThan(0);
      expect(Number.isInteger(item.price), id).toBe(true);
      expect(item.price, id).toBeGreaterThanOrEqual(15);
      expect(item.price, id).toBeLessThanOrEqual(60);
    }
    // the cat tree stays the statement piece
    const dearest = Math.max(...Object.values(DEN_ITEMS).filter(downstairs).map((i) => i.price));
    expect(DEN_ITEMS.cattree.price).toBe(dearest);
  });

  it('stays inside the save\'s DEN_OWNED_MAX (src/denrecord.js; 64 since the Upstairs) — a save can own the lot', () => {
    expect(Object.keys(DEN_ITEMS).length).toBeLessThanOrEqual(DEN_OWNED_MAX);
  });

  it('is buyable end to end for every id, new ones included', () => {
    for (const [id, item] of Object.entries(DEN_ITEMS)) {
      const p = createProgression({ getItem: () => null, setItem: () => {} });
      p.state.points = item.price;
      setCartForced(item.cart !== undefined); setCartWeekForced(item.cart === undefined ? null : item.cart + 1);
      setUpstairsForced(!!(item.room || item.forRoom)); // the Upstairs' rows are sold only with ?upstairs=1
      setDenPacksForced(!!item.pack); // the style packs' rows are sold only with ?denpacks=1
      setNewshopForced(!!item.shop); // the bigger shop's rows only with ?newshop=1
      if (item.forRoom) p.state.den.owned.push(item.forRoom); // a room's piece only once the room is hers
      expect(p.buyDenItem(id), id).toBe(true);
      expect(p.state.den.owned, id).toContain(id);
      // a room is never placed; a room's piece stands on its room's spots; everything else on the den's
      expect(p.placeDenItem(item.forRoom ? PLAYROOM_SPOTS[0].id : item.surface ? STYLE_SPOT[item.surface] : DEN_SPOTS[0].id, id), id).toBe(!item.room);
    }
    setCartForced(null); setCartWeekForced(null); setUpstairsForced(null); setDenPacksForced(null); setNewshopForced(null);
  });
});

describe('DEN_SPOTS', () => {
  it('still carries all six v17 anchor ids — placed keys are persisted too', () => {
    const ids = DEN_SPOTS.map((s) => s.id);
    for (const id of V17_SPOTS) expect(ids, `v17 spot ${id} was removed`).toContain(id);
    expect(new Set(ids).size).toBe(DEN_SPOTS.length);
  });

  it('has an anchor for every catalog piece, so nothing is unplaceable', () => {
    // (the cart's pieces are swapped in, not added: a spot holds one at a time)
    expect(DEN_SPOTS.length).toBeGreaterThanOrEqual(Object.values(DEN_ITEMS).filter(downstairs).length);
    // (and the Playroom has a spot for each of its own pieces)
    expect(PLAYROOM_SPOTS.length).toBeGreaterThanOrEqual(Object.values(DEN_ITEMS).filter((i) => i.forRoom === 'room1').length);
  });

  it('every spot has a numeric position inside the 16x16 room (bounds ±8)', () => {
    for (const spot of DEN_SPOTS) {
      expect(typeof spot.x).toBe('number');
      expect(typeof spot.z).toBe('number');
      expect(Math.abs(spot.x)).toBeLessThanOrEqual(8);
      expect(Math.abs(spot.z)).toBeLessThanOrEqual(8);
    }
  });

  it('every spot is at least 1.5 units clear of the walls', () => {
    for (const spot of DEN_SPOTS) {
      expect(8 - Math.abs(spot.x)).toBeGreaterThanOrEqual(1.5);
      expect(8 - Math.abs(spot.z)).toBeGreaterThanOrEqual(1.5);
    }
  });

  it('every pair of spots is at least 2 units apart', () => {
    for (let i = 0; i < DEN_SPOTS.length; i++) {
      for (let j = i + 1; j < DEN_SPOTS.length; j++) {
        const a = DEN_SPOTS[i];
        const b2 = DEN_SPOTS[j];
        expect(Math.hypot(a.x - b2.x, a.z - b2.z)).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

// v21 Stream 2 (final review C1): the colony's tamed cats live at DEN_HOMES,
// one per cat, 24 of them so two siblings' full solo colonies fit. The first
// twelve are the furniture anchors; the twelve after them are cat-only.
describe('DEN_HOMES', () => {
  const extra = DEN_HOMES.slice(DEN_SPOTS.length);
  const area = buildDen({});
  // dencats.js stands a cat 0.9 toward the room centre from its home.
  const standOff = (h) => {
    const len = Math.hypot(h.x, h.z);
    return len < 0.01 ? { x: h.x, z: h.z + 0.9 } : { x: h.x - (h.x / len) * 0.9, z: h.z - (h.z / len) * 0.9 };
  };

  it('is the twelve anchors, unchanged and in order, then twelve cat-only homes', () => {
    expect(DEN_HOMES).toHaveLength(24);
    expect(DEN_HOMES.slice(0, DEN_SPOTS.length)).toEqual(DEN_SPOTS);
    expect(extra).toHaveLength(12);
    expect(new Set(DEN_HOMES.map((h) => h.id)).size).toBe(24);
  });
  it('a cat-only home can never hold furniture', () => {
    const p = createProgression({ getItem: () => null, setItem: () => {} });
    p.state.points = DEN_ITEMS.rug.price;
    expect(p.buyDenItem('rug')).toBe(true);
    expect(p.placeDenItem(DEN_SPOTS[0].id, 'rug')).toBe(true);
    for (const h of extra) expect(p.placeDenItem(h.id, 'rug'), h.id).toBe(false);
  });
  it('every cat-only home is inside the room, 1.5 clear of the walls, and 1.8 from every other home', () => {
    for (const h of extra) {
      expect(8 - Math.abs(h.x), h.id).toBeGreaterThanOrEqual(1.5);
      expect(8 - Math.abs(h.z), h.id).toBeGreaterThanOrEqual(1.5);
      for (const o of DEN_HOMES) {
        if (o === h) continue;
        expect(Math.hypot(h.x - o.x, h.z - o.z), `${h.id} vs ${o.id}`).toBeGreaterThanOrEqual(1.8);
      }
    }
  });
  it('every cat-only home is clear of the den\'s fixed props', () => {
    for (const h of extra) {
      for (const c of area.colliders) expect(Math.hypot(h.x - c.x, h.z - c.z) - c.r, `${h.id} vs collider`).toBeGreaterThanOrEqual(1.2);
      for (const b of area.boxes) expect(Math.hypot(h.x - b.x, h.z - b.z), `${h.id} vs box`).toBeGreaterThanOrEqual(1.8);
      for (const t of area.tippables) expect(Math.hypot(h.x - t.x, h.z - t.z), `${h.id} vs ${t.kind}`).toBeGreaterThanOrEqual(1.5);
      for (const f of area.perches) expect(Math.hypot(h.x - f.x, h.z - f.z), `${h.id} vs perch`).toBeGreaterThanOrEqual(1.5);
    }
  });
  it('a cat at any home stands outside the opening shot', () => {
    for (const h of DEN_HOMES) {
      const at = standOff(h);
      expect(clearsCamera(at.x, at.z, 0.5, 0.8), h.id).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// THE OPEN FOURTH WALL.
//
// The den's south side is a knee-high rail so the follow camera can see in,
// and the volume in front of it has to stay clear for the same reason (see
// DEN_CAMERA_WEDGE). These are the tests that stop a future prop from
// re-closing it: a tall thing in the wedge is exactly as fatal as a wall.
// ---------------------------------------------------------------------------
describe('the camera wedge', () => {
  it('clearsCamera lets anything short through and stops anything tall in the wedge', () => {
    expect(clearsCamera(0, 8, 0.5, 0.4)).toBe(true);   // a rug at the open wall
    expect(clearsCamera(0, 8, 0.5, 1.6)).toBe(false);  // a cat tree there
    expect(clearsCamera(-6, 8.7, 1.1, 1.9)).toBe(true); // the fireplace, off to one side
    expect(clearsCamera(0, 2, 0.5, 1.6)).toBe(true);   // in front of the cat, not behind it
  });

  it('no anchor spot could hold a tall piece inside the wedge', () => {
    const tallest = 1.6; // the cat tree, and any spot may hold it
    for (const spot of DEN_SPOTS) {
      expect(clearsCamera(spot.x, spot.z, WIDEST_R, tallest), spot.id).toBe(true);
    }
  });

  it('no fixed furnishing stands inside the wedge', () => {
    for (const f of DEN_FIXTURES) {
      const r = Math.max(0, ...f.colliders.map((c) => c.r));
      expect(clearsCamera(f.x, f.z, r, f.h), f.id).toBe(true);
    }
  });

  it('leaves the spawn and the camera behind it in the clear', () => {
    const area = buildDen(fullHouse());
    expect(area.spawn).toEqual({ x: 0, z: 4 });
    // the camera lands ~4.4 further +z than the cat (catcam.cameraOffset):
    // that point must still be inside the room's own footprint, not past it
    expect(area.spawn.z + 4.4).toBeLessThan(9);
  });
});

// ---------------------------------------------------------------------------
// SAVES. state.den.placed is live player data: a save written before this
// change must still place its furniture, and an id from a future build must
// not take the room down with it.
// ---------------------------------------------------------------------------
describe('the den world — saves', () => {
  it('builds an empty den (nothing bought yet)', () => {
    const area = buildDen();
    expect(area.name).toBe('Your Den');
    expect(area.bounds).toEqual({ minX: -8, maxX: 8, minZ: -8, maxZ: 8 });
    expect(Array.isArray(area.perches)).toBe(true);
  });

  it('places a v17-only save exactly as it did before: same spots, same colliders', () => {
    const legacy = {
      'rug-spot': 'rug', 'corner-a': 'cattree', 'corner-b': 'fishtank',
      window: 'bed', shelf: 'lamp', center: 'scratcher',
    };
    const area = buildDen(legacy);
    // the three v17 pieces that carry colliders, at their own anchor spots
    for (const [spotId, r] of [['corner-a', 0.5], ['corner-b', 0.5], ['center', 0.3]]) {
      const spot = DEN_SPOTS.find((s) => s.id === spotId);
      expect(
        area.colliders.some((c) => c.x === spot.x && c.z === spot.z && c.r === r),
        spotId,
      ).toBe(true);
    }
    // and the cat tree perch v17 shipped, unchanged
    const tree = DEN_SPOTS.find((s) => s.id === 'corner-a');
    expect(area.perches).toContainEqual({
      x: tree.x, z: tree.z, y: 1.6, kind: 'furniture',
      label: 'top of the cat tree', vantage: true,
    });
  });

  it('drops an id the catalog does not know and builds the rest of the room', () => {
    const empty = buildDen();
    const withGhostId = buildDen({ 'rug-spot': 'jetpack', center: 'cattree' });
    // the unknown id contributed nothing...
    expect(withGhostId.colliders).toHaveLength(empty.colliders.length + 1);
    // ...and the known one beside it still built
    expect(withGhostId.perches.some((p) => p.label === 'top of the cat tree')).toBe(true);
  });

  it('survives a placed record holding a spot id that no longer exists', () => {
    expect(() => buildDen({ 'a-spot-from-the-future': 'rug' })).not.toThrow();
  });

  it('builds every catalog id without throwing, at every anchor spot', () => {
    for (const id of Object.keys(DEN_ITEMS)) {
      for (const spot of DEN_SPOTS) {
        expect(() => buildDen({ [spot.id]: id }), `${id} @ ${spot.id}`).not.toThrow();
      }
    }
  });

  it('is deterministic — two builds of the same save agree on every number', () => {
    const placed = fullHouse();
    const a = buildDen(placed);
    const c = buildDen(placed);
    expect(a.colliders).toEqual(c.colliders);
    expect(a.perches).toEqual(c.perches);
    expect(a.boxes).toEqual(c.boxes);
    expect(a.tippables).toEqual(c.tippables);
  });
});

// One of everything, spread over the anchors, plus the widest piece in every
// leftover spot — the worst case the room ever has to survive.
function fullHouse() {
  const ids = Object.keys(DEN_ITEMS);
  const placed = {};
  DEN_SPOTS.forEach((spot, i) => { placed[spot.id] = ids[i % ids.length]; });
  return placed;
}

describe('the den world — the room', () => {
  const area = buildDen(fullHouse());

  it('declares no water of any kind', () => {
    expect(area.puddles).toEqual([]);
    expect(area.waters).toBeUndefined();
  });

  // v1.2: the hemisphere fill's ground term (game/walk.js). Indoors it is
  // doing something slightly different from the outdoor areas — there is no
  // sky over the den — so what it really buys is warm timber light under the
  // furniture, which is most of what makes a room read as a room. The den is
  // also the one area walk.js builds down a different code path, so a missing
  // bounce here would fall through to the default and go unnoticed.
  it('bounces its own floorboards', () => {
    expect(area.groundBounce).toBe(0x9a7048);
  });

  it('has no POIs, collectibles or scenics — the den is not a walk area', () => {
    expect(area.pois).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.scenics).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
  });

  it('ships tippables, all indoor kinds and all clear of the anchor spots', () => {
    expect(area.tippables.length).toBeGreaterThanOrEqual(3);
    for (const t of area.tippables) {
      expect(['bin', 'pot', 'can']).toContain(t.kind);
      expect(Math.abs(t.x)).toBeLessThanOrEqual(8);
      expect(Math.abs(t.z)).toBeLessThanOrEqual(8);
      for (const spot of DEN_SPOTS) {
        expect(Math.hypot(t.x - spot.x, t.z - spot.z), `${t.kind} vs ${spot.id}`)
          .toBeGreaterThanOrEqual(1.5);
      }
    }
  });

  it('ships more than one hide spot, and a bought tunnel adds another', () => {
    const base = buildDen();
    expect(base.boxes.length).toBeGreaterThanOrEqual(2);
    // avatar.js keys "if I fits, I sits" on the boxes ARRAY INDEX, so the
    // fixed ones must stay first and in order when a tunnel is bought
    const withTunnel = buildDen({ center: 'tunnel' });
    expect(withTunnel.boxes.slice(0, base.boxes.length)).toEqual(base.boxes);
    expect(withTunnel.boxes).toContainEqual({ x: 0, z: 0 });
  });

  it('gives every collider a finite centre and a positive radius', () => {
    for (const c of area.colliders) {
      expect(Number.isFinite(c.x) && Number.isFinite(c.z)).toBe(true);
      expect(c.r).toBeGreaterThan(0);
      expect(c.r).toBeLessThanOrEqual(WIDEST_R);
    }
  });
});

// ---------------------------------------------------------------------------
// PERCHES.
// ---------------------------------------------------------------------------
describe('the den world — perches', () => {
  const area = buildDen(fullHouse());
  const withClaws = { skills: [SURE_CLAWS_ID] };

  it('gives every perch a kind from the closed vocabulary and a sane height', () => {
    for (const p of area.perches) {
      expect(PERCH_KINDS, `${p.label ?? p.y}`).toContain(p.kind);
      expect(perchKind(p)).toBe(p.kind); // i.e. none of them normalise to 'prop'
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThanOrEqual(2.0);
    }
  });

  it('keeps every perch inside bounds — a perched cat is clamped like any other', () => {
    // player.js clamps x/z to bounds AFTER interactions.js writes the perch
    // position, so a perch outside the box leaves the cat hovering beside it.
    for (const p of area.perches) {
      expect(Math.abs(p.x), `perch ${p.label ?? p.y}`).toBeLessThanOrEqual(8);
      expect(Math.abs(p.z), `perch ${p.label ?? p.y}`).toBeLessThanOrEqual(8);
    }
  });

  it('labels every vantage perch and leaves every gated one unlabelled', () => {
    for (const p of area.perches) {
      if (p.vantage) {
        expect(typeof p.label, 'a vantage perch needs a label to log').toBe('string');
        expect(p.requires, 'a gated perch must never be a vantage').toBeUndefined();
      }
      if (p.requires) {
        expect(p.requires).toBe(SURE_CLAWS_ID);
        expect(p.label).toBeUndefined();
        expect(p.vantage).toBeUndefined();
      }
    }
    const labels = area.perches.filter((p) => p.label).map((p) => p.label);
    expect(new Set(labels).size, 'vantage labels are award keys — keep them unique')
      .toBe(labels.length);
  });

  it('hides every gated perch from a cat without Sure Claws, and shows them with it', () => {
    const gated = area.perches.filter((p) => p.requires);
    expect(gated.length).toBeGreaterThan(0);
    const without = visiblePerches(area.perches, null);
    expect(without).toHaveLength(area.perches.length - gated.length);
    for (const p of gated) expect(without).not.toContain(p);
    expect(visiblePerches(area.perches, withClaws)).toHaveLength(area.perches.length);
  });

  it('ships the fixed perches an empty den has, gated ones included', () => {
    const empty = buildDen();
    const labels = empty.perches.filter((p) => p.label).map((p) => p.label).sort();
    expect(labels).toEqual(['sunny windowsill', 'top of the bookcase']);
    expect(empty.perches.filter((p) => p.requires)).toHaveLength(1); // the mantel
  });

  // The chain: the bookcase top is deliberately above the 1.6 climb budget,
  // so it is only reachable via the wall ledge. If either height moves this
  // fails, which is the point.
  it('puts the bookcase top out of reach from the floor and in reach from the ledge', () => {
    const empty = buildDen();
    const ledge = empty.perches.find((p) => p.y === 1.1 && !p.label);
    const top = empty.perches.find((p) => p.label === 'top of the bookcase');
    expect(ledge && top).toBeTruthy();
    // standing on the floor right under the bookcase: the top is not reachable
    expect(canReach(top, { x: top.x + 0.5, z: top.z }, 0, BASE_CLIMB_BUDGET)).toBe(false);
    // the ledge is
    expect(canReach(ledge, { x: ledge.x + 0.4, z: ledge.z + 0.3 }, 0, BASE_CLIMB_BUDGET)).toBe(true);
    // and from the ledge, so is the top
    expect(canReach(top, { x: ledge.x, z: ledge.z }, ledge.y, BASE_CLIMB_BUDGET)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// WALKABILITY.
//
// The den is 16x16 with up to twelve pieces of furniture in it — far tighter
// than any outdoor area — so reachability is proved by flood fill from the
// spawn rather than by a ring scan, which happily reports a spot as reachable
// while it sits behind a wall of colliders. Same shape as the flood fill in
// test/water.test.js, at a finer step for a much smaller room.
// ---------------------------------------------------------------------------
const CAT_RADIUS = 0.35;
const STEP = 0.25;

function standable(area, x, z) {
  if (x < area.bounds.minX || x > area.bounds.maxX) return false;
  if (z < area.bounds.minZ || z > area.bounds.maxZ) return false;
  return area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS);
}

function walkable(area) {
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1;
  const nz = Math.round((maxZ - minZ) / STEP) + 1;
  const at = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  const seen = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      open[at(i, j)] = standable(area, minX + i * STEP, minZ + j * STEP) ? 1 : 0;
    }
  }
  const stack = [];
  const si = Math.round((area.spawn.x - minX) / STEP);
  const sj = Math.round((area.spawn.z - minZ) / STEP);
  if (open[at(si, sj)]) { seen[at(si, sj)] = 1; stack.push([si, sj]); }
  while (stack.length) {
    const [i, j] = stack.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, c = j + dj;
      if (a < 0 || c < 0 || a >= nx || c >= nz) continue;
      if (open[at(a, c)] && !seen[at(a, c)]) { seen[at(a, c)] = 1; stack.push([a, c]); }
    }
  }
  return {
    spawnOpen: open[at(si, sj)] === 1,
    open: open.reduce((s, v) => s + v, 0),
    joined: seen.reduce((s, v) => s + v, 0),
    // is anywhere within `range` of (x, z) both standable and joined to spawn?
    reaches(x, z, range) {
      const span = Math.ceil(range / STEP);
      const ci = Math.round((x - minX) / STEP);
      const cj = Math.round((z - minZ) / STEP);
      for (let i = ci - span; i <= ci + span; i++) {
        for (let j = cj - span; j <= cj + span; j++) {
          if (i < 0 || j < 0 || i >= nx || j >= nz || !seen[at(i, j)]) continue;
          if (Math.hypot(minX + i * STEP - x, minZ + j * STEP - z) <= range) return true;
        }
      }
      return false;
    },
  };
}

// DEN-3: dust drifting in the window light (src/world/dendust.js).
describe('the den world — dust in the window light', () => {
  const { denDustPlan, shaftDepth, DUST } = dustMod;
  const dustOf = (scene) => scene.children.filter((o) => o.isPoints);
  const live = (ctx) => {
    const scene = new THREE.Scene();
    const area = build(scene, { placed: {} });
    const before = scene.children.length;
    const life = area.life({ scene, ...ctx });
    return { scene, life, added: scene.children.slice(before) };
  };

  it('plans the same motes for the same seed', () => {
    const a = denDustPlan();
    const b = denDustPlan();
    expect(Array.from(a.base)).toEqual(Array.from(b.base));
    expect(Array.from(a.phase)).toEqual(Array.from(b.phase));
  });

  it('keeps every mote inside the light cone and above the floor, drift included', () => {
    const { n, base } = denDustPlan();
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]];
      expect(shaftDepth(x, y, z), `mote ${i}`).toBeLessThanOrEqual(0.8 + 1e-6);
      expect(y - DUST.amp, `mote ${i} floor`).toBeGreaterThan(0.05);
    }
  });

  it('caps the count: at most 60, LOW at most 30', () => {
    expect(DUST.count).toBeLessThanOrEqual(60);
    expect(DUST.low).toBeLessThanOrEqual(30);
    const full = live({ reducedMotion: false });
    const low = live({ tier: { name: 'low' } });
    expect(dustOf(full.scene)[0].geometry.attributes.position.count).toBe(DUST.count);
    expect(dustOf(low.scene)[0].geometry.attributes.position.count).toBe(DUST.low);
  });

  it('adds one Points object and no mesh or light, and takes it away again', () => {
    const { scene, life, added } = live({});
    expect(added).toHaveLength(1);
    expect(added[0].isPoints).toBe(true);
    expect(added[0].isMesh || added[0].isLight).toBeFalsy();
    expect(added[0].userData.noCast).toBe(true);
    life.dispose();
    expect(dustOf(scene)).toHaveLength(0);
  });

  it('adds nothing at dusk', () => {
    expect(live({ dusk: true }).added).toHaveLength(0);
  });

  it('gives reduced motion the same frame every time', () => {
    const frame = (times) => {
      const { scene, life } = live({ reducedMotion: true });
      for (const t of times) life.update(0.016, t, { x: 0, z: 4 });
      return Array.from(dustOf(scene)[0].geometry.attributes.position.array);
    };
    expect(frame([])).toEqual(frame([1, 50, 999]));
  });

  it('drifts when motion is not reduced', () => {
    const { scene, life } = live({ reducedMotion: false });
    const p = dustOf(scene)[0].geometry.attributes.position;
    const first = Array.from(p.array);
    life.update(0.016, 20, { x: 0, z: 4 });
    expect(Array.from(p.array)).not.toEqual(first);
  });
});

describe('the den world — the cat can still walk around it', () => {
  for (const [name, placed] of [
    ['empty', {}],
    ['a v17 save', { 'corner-a': 'cattree', 'corner-b': 'fishtank', center: 'scratcher' }],
    ['every anchor filled', fullHouse()],
    ['every anchor holding the widest piece there is', Object.fromEntries(
      DEN_SPOTS.map((s) => [s.id, 'dresser']),
    )],
  ]) {
    describe(name, () => {
      const area = buildDen(placed);
      const nav = walkable(area);

      it('has a standable spawn', () => {
        expect(nav.spawnOpen).toBe(true);
      });

      it('leaves the floor one connected piece — no walled-off pockets of note', () => {
        // a few cells can legitimately be stranded in a corner behind a prop;
        // losing a tenth of the room to them would not be legitimate.
        expect(nav.joined / nav.open).toBeGreaterThan(0.9);
      });

      it('leaves every anchor spot approachable from the spawn', () => {
        for (const spot of DEN_SPOTS) {
          // 1.4 = the widest collider (0.62) + the cat's radius (0.35) with
          // room to spare: the cat has to be able to get NEXT TO its furniture
          expect(nav.reaches(spot.x, spot.z, 1.4), `${name}: ${spot.id}`).toBe(true);
        }
      });

      it('leaves every tippable and every hide spot approachable', () => {
        for (const t of area.tippables) {
          expect(nav.reaches(t.x, t.z, 1.3), `${name}: tippable ${t.kind}`).toBe(true);
        }
        for (const bx of area.boxes) {
          expect(nav.reaches(bx.x, bx.z, 0.3), `${name}: box ${bx.x},${bx.z}`).toBe(true);
        }
      });

      it('leaves every visible perch climbable from somewhere the cat can stand', () => {
        for (const p of visiblePerches(area.perches, { skills: [SURE_CLAWS_ID] })) {
          // reachLow/reachHigh from climbing.js: a perch has to be within
          // reach of a standable cell, OR of another perch that is (the
          // bookcase top is the one chain in the room).
          const reach = p.y > 1 ? BASE_CLIMB_BUDGET.reachHigh : BASE_CLIMB_BUDGET.reachLow;
          const direct = p.y <= BASE_CLIMB_BUDGET.climb && nav.reaches(p.x, p.z, reach - 0.05);
          const viaChain = area.perches.some((q) => q !== p
            && q.y < p.y
            && p.y - q.y <= BASE_CLIMB_BUDGET.climb
            && Math.hypot(p.x - q.x, p.z - q.z) < reach
            && nav.reaches(q.x, q.z, (q.y > 1 ? BASE_CLIMB_BUDGET.reachHigh : BASE_CLIMB_BUDGET.reachLow) - 0.05));
          expect(direct || viaChain, `${name}: perch ${p.label ?? `${p.x},${p.z},${p.y}`}`).toBe(true);
        }
      });
    });
  }
});
