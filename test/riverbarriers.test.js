import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// NO INVISIBLE BARRIERS IN THE WATER (a playtester, 2026-12-07: "mysterious barriers" while swimming in a river).
//
// A cat with Sea Legs is never pushed by the water, so what can stop her in open water is a collider, the area's
// bounds, or the ground's edge slide. This probe asks the game's own collision pass (playermove.js collidePass and
// the ground's slide, the same calls player.update makes) whether a short step between two wet points is allowed,
// over every drawn water of every area that has one, built the way the browser builds it (bigger areas on). It also
// checks the colliders the walk adds later (rests, flaps, gates, border posts), that every bank can be climbed
// out of, that the drawn water is the declared water, and it pins the one kind of block that is left: the area's edge
// where a river or lake runs on past the bounds.
stubCanvasDocument({ pointerLock: true });
const { setGrow } = await import('../src/grow.js');
const { waterClearance, deckDistance, shorePieces } = await import('../src/world/water.js');
const { collidePass, CAT_RADIUS } = await import('../src/playermove.js');
const { propsFor } = await import('../src/propsets.js');
const { createRests } = await import('../src/rests.js');
const { createPushThroughs } = await import('../src/pushthrough.js');
const { addBorderDressing } = await import('../src/world/borderpost.js');
const { addGatewayDressing } = await import('../src/world/gateway.js');

const IDS = ['park', 'seaside', 'docks', 'woods', 'river', 'moor', 'pines', 'gorge', 'farm', 'fair', 'lighthouse', 'greenhouse'];
/** @type {Record<string, any>} */
const built = {};

beforeAll(async () => {
  setGrow(true);
  for (const id of IDS) {
    const scene = new THREE.Scene();
    const mod = await import(`../src/world/${id}.js`);
    const area = mod.build(scene);
    built[id] = { scene, area };
  }
}, 120000);
afterAll(() => setGrow(null));

// Would the walk leave a cat at (x, z) where it is? (the collider push, the water pass off, the bounds clamp)
const scratch = { position: new THREE.Vector3() };
const still = new THREE.Vector3();
function holds(area, x, z) {
  scratch.position.set(x, 0, z);
  collidePass(scratch, still, 0, area.colliders, area.bounds, area.waters, [], false);
  return Math.hypot(scratch.position.x - x, scratch.position.z - z) < 1e-6;
}
// The ground's edge slide, for the areas with height.
function steps(area, x, z, tx, tz) {
  if (!area.ground || area.ground.flat) return true;
  const p = new THREE.Vector3(tx, 0, tz);
  return !area.ground.slide(x, z, p);
}
const wet = (waters, x, z, depth) => waterClearance(waters, x, z) < -depth && deckDistance(waters, x, z) > depth;

describe('a swimmer is never stopped in open water', () => {
  for (const id of IDS) {
    it(`${id}: every short step between two wet points inside the bounds is allowed`, () => {
      const { area } = built[id];
      const b = area.bounds;
      const stopped = [];
      for (let x = b.minX + 0.5; x < b.maxX - 0.5; x += 0.5) {
        for (let z = b.minZ + 0.5; z < b.maxZ - 0.5; z += 0.5) {
          if (!wet(area.waters, x, z, 0.4)) continue;
          for (let k = 0; k < 8; k++) {
            const tx = x + 0.3 * Math.cos((k * Math.PI) / 4), tz = z + 0.3 * Math.sin((k * Math.PI) / 4);
            if (tx < b.minX || tx > b.maxX || tz < b.minZ || tz > b.maxZ || !wet(area.waters, tx, tz, 0.4)) continue;
            if (!holds(area, tx, tz) || !steps(area, x, z, tx, tz)) {
              const hit = area.colliders.filter((/** @type {any} */ c) => Math.hypot(tx - c.x, tz - c.z) < c.r + CAT_RADIUS);
              stopped.push(`${id} (${tx.toFixed(2)}, ${tz.toFixed(2)}) ${hit.map((/** @type {any} */ c) => `collider (${c.x}, ${c.z}) r ${c.r}`).join('; ') || 'the ground edge'}`);
            }
          }
        }
      }
      expect(stopped.slice(0, 12)).toEqual([]);
    });
  }
});

// What the walk adds to the live list after the build (src/game/walkprops.js, walkbuild.js).
// A prop standing on a deck over the water is drawn (a gate frame on the pier or a bridge); the Docks' promenade railing runs on
// into the canal on purpose, to a last post in the water (R20, src/gateways.js).
const DRAWN_IN_WATER = [{ area: 'docks', x: 35, why: 'the promenade gate railing runs out to a last post in the canal (R20)' }];
describe('the colliders the walk adds later stand clear of open water', () => {
  for (const id of IDS) {
    it(`${id}: rests, flaps, gates and border posts`, () => {
      const { scene, area } = built[id];
      const props = propsFor(id);
      const rests = createRests(scene, props.rests, {});
      rests.add(area.rests);
      const lists = [rests.colliders, createPushThroughs(scene, props.flaps, {}).colliders, addGatewayDressing(scene, id, {}).colliders, addBorderDressing(scene, id, {}).colliders];
      const blocking = [];
      for (const c of lists.flat()) {
        if (waterClearance(area.waters, c.x, c.z) >= c.r + CAT_RADIUS) continue; // does not reach the water
        if (deckDistance(area.waters, c.x, c.z) < 1) continue; // beside a deck: a post or gate frame on the pier or a bridge
        if (DRAWN_IN_WATER.some((d) => d.area === id && d.x === c.x)) continue;
        blocking.push(`${id} (${c.x}, ${c.z}) r ${c.r}`);
      }
      expect(blocking).toEqual([]);
    });
  }
});

describe('every bank can be climbed out of', () => {
  for (const id of IDS) {
    it(`${id}: at least nine in ten of each water's bank is open`, () => {
      const { area } = built[id];
      const b = area.bounds;
      /** @type {Map<string, { tot: number, ok: number }>} */
      const per = new Map();
      for (const p of shorePieces(area.waters)) {
        const len = Math.hypot(p.bx - p.ax, p.bz - p.az);
        const n = Math.max(1, Math.floor(len));
        const ux = (p.bx - p.ax) / len, uz = (p.bz - p.az) / len;
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          const x = p.ax + (p.bx - p.ax) * t, z = p.az + (p.bz - p.az) * t;
          if (x < b.minX + 1 || x > b.maxX - 1 || z < b.minZ + 1 || z > b.maxZ - 1) continue;
          let seen = false, ok = false;
          for (const s of [1, -1]) {
            const nx = -uz * s, nz = ux * s;
            if (!(waterClearance(area.waters, x + nx * 0.8, z + nz * 0.8) > 0.3) || !(waterClearance(area.waters, x - nx * 0.5, z - nz * 0.5) < -0.3)) continue;
            seen = true;
            if (deckDistance(area.waters, x + nx * 0.8, z + nz * 0.8) <= 0 || (holds(area, x + nx * 0.8, z + nz * 0.8) && holds(area, x - nx * 0.5, z - nz * 0.5) && holds(area, x + nx * 0.15, z + nz * 0.15))) ok = true;
          }
          if (!seen) continue;
          const r = per.get(p.id) ?? { tot: 0, ok: 0 };
          r.tot++;
          if (ok) r.ok++;
          per.set(p.id, r);
        }
      }
      const closed = [...per].filter(([, r]) => r.ok / r.tot < 0.9).map(([k, r]) => `${id} ${k} ${r.ok}/${r.tot}`);
      expect(closed).toEqual([]);
    });
  }
});

// The drawn water is the declared water: a mesh with no footprint would be water the cat walks through, a footprint with
// no mesh would be an invisible lake. (The Lighthouse's tide pools are drawn by the tide's own dressing.)
const DRAWN_ELSEWHERE = new Set(['lighthouse:pool-1', 'lighthouse:pool-2', 'lighthouse:pool-3', 'lighthouse:pool-4', 'lighthouse:pool-5', 'lighthouse:pool-6']);
describe('the drawn water is the water the game knows', () => {
  for (const id of IDS) {
    it(`${id}: each water mesh sits exactly on its footprint`, () => {
      const { scene, area } = built[id];
      scene.updateMatrixWorld(true);
      const problems = [];
      const seen = new Set();
      scene.traverse((o) => {
        if (!o.name?.startsWith('water:')) return;
        const wid = o.name.slice(6);
        seen.add(wid);
        const w = area.waters.find((/** @type {any} */ x) => x.id === wid);
        if (!w) { problems.push(`${id} ${wid}: drawn with no footprint`); return; }
        const bb = new THREE.Box3().setFromObject(o);
        const want = w.kind === 'circle' ? [w.x - w.r, w.x + w.r, w.z - w.r, w.z + w.r] : [w.minX, w.maxX, w.minZ, w.maxZ];
        const got = [bb.min.x, bb.max.x, bb.min.z, bb.max.z];
        if (got.some((v, i) => Math.abs(v - want[i]) > 0.05)) problems.push(`${id} ${wid}: mesh ${got.map((v) => v.toFixed(2))} footprint ${want}`);
      });
      for (const w of area.waters) if (!seen.has(w.id) && !DRAWN_ELSEWHERE.has(`${id}:${w.id}`)) problems.push(`${id} ${w.id}: a footprint with no drawn water`);
      expect(problems).toEqual([]);
    });
  }
});

// THE AREA'S EDGE IN OPEN WATER. A river or lake that runs on past an area's bounds is drawn on under the hills (tens of
// metres further), but a swimmer is held at the bounds. That is the one block in the water that nothing draws; it is
// listed here so a new one cannot appear without somebody deciding it should (a prop across the water, or the bounds moved).
// Each entry is `area edge water`.
const OPEN_WATER_EDGES = [
  'seaside maxX sea', 'seaside minZ sea', 'seaside maxZ sea',
  'docks minX canal', 'docks maxX canal',
  'woods minX lake', 'woods minX river-west', 'woods minZ lake', 'woods minZ river-north',
  'river minX river-west', 'river maxX lake', 'river maxX river-east', 'river minZ lake',
  'moor minX lake', 'moor maxZ lake', 'moor maxZ river-south',
  'pines minX mire-west', 'pines maxX lake', 'pines minZ mire-north', 'pines maxZ lake',
  'gorge minZ stream', 'gorge maxZ stream',
  'lighthouse minX sea-west', 'lighthouse maxX sea', 'lighthouse minZ sea-west', 'lighthouse minZ sea', 'lighthouse maxZ sea-west', 'lighthouse maxZ sea',
];
describe('where open water meets the area edge', () => {
  it('is the list we know about', () => {
    const found = new Set();
    for (const id of IDS) {
      const { area } = built[id];
      const b = area.bounds;
      for (const [edge, fixed, axis] of /** @type {const} */ ([['minX', b.minX, 'x'], ['maxX', b.maxX, 'x'], ['minZ', b.minZ, 'z'], ['maxZ', b.maxZ, 'z']])) {
        const [lo, hi] = axis === 'x' ? [b.minZ, b.maxZ] : [b.minX, b.maxX];
        const inward = edge.startsWith('min') ? 0.7 : -0.7;
        for (let s = lo; s <= hi; s += 0.25) {
          const x = axis === 'x' ? fixed : s, z = axis === 'x' ? s : fixed;
          const ix = axis === 'x' ? x + inward : x, iz = axis === 'z' ? z + inward : z;
          if (!wet(area.waters, x, z, 0.3) || !wet(area.waters, ix, iz, 0.3)) continue;
          for (const w of area.waters) if (waterClearance([w], x, z) < -0.3) found.add(`${id} ${edge} ${w.id}`);
        }
      }
    }
    const known = new Set(OPEN_WATER_EDGES);
    expect([...found].filter((k) => !known.has(k))).toEqual([]);
    expect([...known].filter((k) => !found.has(k))).toEqual([]);
  });
});
